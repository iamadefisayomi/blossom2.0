import type { Metadata } from "next"
import Link from "next/link"
import { CalendarCheck, DollarSign, Landmark, Repeat, Siren, Timer, TrendingUp, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, PageHeader, Panel, PanelTitle, PersonAvatar, Pill, Stat } from "@/components/blossom/ui"
import { PLATFORM_FEE_PERCENT } from "@/lib/stripe"
import { requireUser } from "@/lib/auth"
import { bookingHours, bookingTotalCents, currentZone, date, money, SCENARIO_LABEL } from "@/lib/format"
import { BOOKING_COLUMNS, type Booking } from "@/lib/types"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Earnings" }

const BAR = ["bg-gradient-brand", "bg-gradient-teal", "bg-gradient-sky", "bg-gradient-to-t from-lilac to-berry", "bg-gradient-sunset", "bg-gradient-sun"]

function monthKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: currentZone(), year: "numeric", month: "2-digit" }).format(new Date(iso))
}

export default async function EarningsPage() {
  const { supabase, id } = await requireUser(["caregiver"])
  const year = new Date().getFullYear()
  const { data } = await supabase
    .from("bookings")
    .select(BOOKING_COLUMNS)
    .eq("caregiver_id", id)
    .eq("status", "completed")
    .gte("starts_at", `${year - 1}-07-01`)
    .order("starts_at", { ascending: false })
  const done = (data ?? []) as Booking[]
  const { data: parents } = await supabase.from("profiles").select("id, full_name, avatar_url").in("id", [...new Set(done.map((b) => b.parent_id))])
  const parent = Object.fromEntries((parents ?? []).map((p) => [p.id, p]))

  // Last 6 months, oldest first.
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() - (5 - i))
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    const list = done.filter((b) => monthKey(b.starts_at) === key)
    return {
      key,
      label: d.toLocaleString("en-CA", { month: "short" }),
      cents: list.reduce((n, b) => n + bookingTotalCents(b), 0),
      hours: list.reduce((n, b) => n + bookingHours(b), 0),
      count: list.length,
    }
  })
  const max = Math.max(1, ...months.map((m) => m.cents))
  const thisYear = done.filter((b) => b.starts_at >= `${year}-01-01`)
  const ytd = thisYear.reduce((n, b) => n + bookingTotalCents(b), 0)
  const ytdHours = thisYear.reduce((n, b) => n + bookingHours(b), 0)
  const emergencies = thisYear.filter((b) => b.kind === "emergency").length
  const current = months[5]
  const prev = months[4]
  const change = prev.cents ? ((current.cents - prev.cents) / prev.cents) * 100 : null

  const families = Object.entries(
    thisYear.reduce<Record<string, { cents: number; sessions: number }>>((acc, b) => {
      acc[b.parent_id] ??= { cents: 0, sessions: 0 }
      acc[b.parent_id].cents += bookingTotalCents(b)
      acc[b.parent_id].sessions++
      return acc
    }, {}),
  ).sort((a, b) => b[1].cents - a[1].cents)

  return (
    <div className="space-y-6">
      <PageHeader title="Earnings" description={`The value of your completed sessions, before the ${PLATFORM_FEE_PERCENT}% Blossom fee and taxes.`}
        actions={<Button asChild className="h-11 rounded-full px-5"><Link href="/caregiver/payouts"><Landmark /> Payouts</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat dark label={`Earned in ${year}`} value={money(ytd, { decimals: false })} icon={<Wallet />} hint={`${thisYear.length} sessions`} />
        <Stat
          tone="teal"
          label="This month"
          value={money(current.cents, { decimals: false })}
          icon={<TrendingUp />}
          hint={change == null ? "First month on record" : <span className={change >= 0 ? "text-teal" : "text-berry"}>{change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(0)}% vs last month</span>}
        />
        <Stat tone="sky" label="Hours worked" value={ytdHours.toFixed(1)} unit="hrs" icon={<Timer />} hint={`Average ${thisYear.length ? (ytdHours / thisYear.length).toFixed(1) : 0} h per session`} />
        <Stat tone="coral" label="Emergency sessions" value={emergencies} icon={<Siren />} hint="Snow days, sick days and urgent cover" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <PanelTitle icon={<DollarSign />} aside={<Pill tone="grey">Last 6 months</Pill>}>Monthly earnings</PanelTitle>
          <div className="flex h-64 items-end gap-3 md:gap-5" role="img" aria-label="Bar chart of monthly earnings for the last six months">
            {months.map((m, i) => (
              <div key={m.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-xs font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100">{money(m.cents, { decimals: false })}</span>
                <div
                  className={cn("w-full origin-bottom animate-[pop_0.7s_cubic-bezier(0.34,1.56,0.64,1)_both] rounded-t-xl shadow-sm transition-transform group-hover:scale-y-105", BAR[i])}
                  style={{ height: `${Math.max(4, (m.cents / max) * 100)}%`, animationDelay: `${i * 80}ms` }}
                />
                <span className={cn("text-xs font-medium", i === 5 ? "text-primary" : "text-muted-foreground")}>{m.label}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelTitle icon={<Repeat />}>Families this year</PanelTitle>
          {families.length === 0 ? (
            <EmptyState icon={<CalendarCheck />} title="No completed sessions yet">Your earnings appear here after each checkout.</EmptyState>
          ) : (
            <ul className="space-y-3">
              {families.slice(0, 6).map(([pid, f]) => (
                <li key={pid} className="flex items-center gap-3">
                  <PersonAvatar name={parent[pid]?.full_name ?? "Family"} src={parent[pid]?.avatar_url} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-primary">{parent[pid]?.full_name ?? "Family"}</p>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div className="h-full origin-left animate-grow-x rounded-full bg-gradient-sunset" style={{ width: `${(f.cents / (families[0][1].cents || 1)) * 100}%` }} />
                    </div>
                  </div>
                  <span className="text-right text-sm"><b className="text-primary">{money(f.cents, { decimals: false })}</b><span className="block text-xs text-muted-foreground">{f.sessions} sessions</span></span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel>
        <PanelTitle icon={<CalendarCheck />}>Recent sessions</PanelTitle>
        {done.length === 0 ? (
          <p className="text-sm text-muted-foreground">No completed sessions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground uppercase">
                <tr className="border-b border-border"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Family</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4 text-right">Hours</th><th className="py-2 pr-4 text-right">Rate</th><th className="py-2 text-right">Earned</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {done.slice(0, 15).map((b) => (
                  <tr key={b.id} className="transition-colors hover:bg-muted/60">
                    <td className="py-3 pr-4 whitespace-nowrap"><Link href={`/caregiver/bookings/${b.id}`} className="font-medium text-primary hover:underline">{date(b.starts_at)}</Link></td>
                    <td className="py-3 pr-4">{parent[b.parent_id]?.full_name ?? "Family"}</td>
                    <td className="py-3 pr-4">{b.kind === "emergency" ? <Pill tone="coral">{SCENARIO_LABEL[b.disruption ?? "standard"]}</Pill> : <Pill tone="sky">Standard</Pill>}</td>
                    <td className="py-3 pr-4 text-right">{bookingHours(b).toFixed(1)}</td>
                    <td className="py-3 pr-4 text-right">{money(b.hourly_rate_cents)}</td>
                    <td className="py-3 text-right font-semibold text-primary">{money(bookingTotalCents(b))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          As an independent caregiver you report this as self-employment income. Keep this page with your records. What has been sent to your bank is on the Payouts page.
        </p>
      </Panel>
    </div>
  )
}
