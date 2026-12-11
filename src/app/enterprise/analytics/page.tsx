import type { Metadata } from "next"
import { Activity, BarChart3, Building, Clock, CloudSnow, HandCoins, MapPin, PiggyBank, TrendingUp } from "lucide-react"
import { EmptyState, PageHeader, Panel, PanelTitle, Pill, Stat } from "@/components/blossom/ui"
import { requireEmployer } from "@/lib/enterprise"
import { money, nowMs, SCENARIO_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Workforce analytics" }

/** Loaded hourly cost used to value hours of work protected. Shown on the page as an assumption. */
const LOADED_HOURLY_CENTS = 8000
const WEEKS = 16

const REASON_STYLE: Record<string, { bar: string; dot: string }> = {
  snow_day: { bar: "bg-sky", dot: "bg-sky" },
  caregiver_sick: { bar: "bg-coral", dot: "bg-coral" },
  work_emergency: { bar: "bg-lilac", dot: "bg-lilac" },
  extended: { bar: "bg-sun", dot: "bg-sun" },
}
const reasonStyle = (r: string) => REASON_STYLE[r] ?? { bar: "bg-teal", dot: "bg-teal" }

type Voucher = { hours: number; amount_cents: number; copay_cents: number; reason: string | null; hub: string | null; created_at: string; employee_id: string | null }

export default async function AnalyticsPage() {
  const { supabase, employer } = await requireEmployer()
  const since = new Date(nowMs() - 365 * 86_400_000).toISOString()
  const [{ data: vRows }, { data: employees }] = await Promise.all([
    supabase.from("vouchers").select("hours, amount_cents, copay_cents, reason, hub, created_at, employee_id").eq("employer_id", employer.id).gte("created_at", since),
    supabase.from("employees").select("id, department, hub, status, allotment_days, used_days").eq("employer_id", employer.id),
  ])
  const vs = (vRows ?? []) as Voucher[]
  const emps = employees ?? []
  const empById = Object.fromEntries(emps.map((e) => [e.id, e]))

  const hours = vs.reduce((n, v) => n + Number(v.hours), 0)
  const invested = vs.reduce((n, v) => n + v.amount_cents - v.copay_cents, 0)
  const preserved = Math.round(hours * LOADED_HOURLY_CENTS)
  const roi = invested ? preserved / invested : 0

  // Weekly volume by reason (oldest → newest).
  const weekMs = 7 * 86_400_000
  const end = nowMs()
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const from = end - (WEEKS - i) * weekMs
    const list = vs.filter((v) => {
      const t = new Date(v.created_at).getTime()
      return t >= from && t < from + weekMs
    })
    const byReason: Record<string, number> = {}
    list.forEach((v) => (byReason[v.reason ?? "other"] = (byReason[v.reason ?? "other"] ?? 0) + 1))
    return { from, total: list.length, byReason }
  })
  const peak = weeks.reduce((a, b) => (b.total > a.total ? b : a), weeks[0])
  const maxWeek = Math.max(1, peak.total)

  const reasons = Object.entries(
    vs.reduce<Record<string, { n: number; hours: number }>>((acc, v) => {
      const r = v.reason ?? "other"
      acc[r] ??= { n: 0, hours: 0 }
      acc[r].n++
      acc[r].hours += Number(v.hours)
      return acc
    }, {}),
  ).sort((a, b) => b[1].n - a[1].n)

  const departments = [...new Set(emps.map((e) => e.department))].map((d) => {
    const people = emps.filter((e) => e.department === d)
    const ids = new Set(people.map((p) => p.id))
    const dv = vs.filter((v) => v.employee_id && ids.has(v.employee_id))
    const allotted = people.reduce((n, p) => n + Number(p.allotment_days), 0)
    const used = people.reduce((n, p) => n + Number(p.used_days), 0)
    return {
      name: d,
      people: people.length,
      users: new Set(dv.map((v) => v.employee_id)).size,
      hours: dv.reduce((n, v) => n + Number(v.hours), 0),
      spend: dv.reduce((n, v) => n + v.amount_cents - v.copay_cents, 0),
      utilization: allotted ? (used / allotted) * 100 : 0,
      exhausted: people.filter((p) => p.status === "exhausted").length,
    }
  }).sort((a, b) => b.hours - a.hours)

  const hubs = Object.entries(
    vs.reduce<Record<string, number>>((acc, v) => {
      const h = v.hub ?? (v.employee_id ? empById[v.employee_id]?.hub : null) ?? "Unassigned"
      acc[h] = (acc[h] ?? 0) + Number(v.hours)
      return acc
    }, {}),
  ).sort((a, b) => b[1] - a[1])
  const hubMax = Math.max(1, ...hubs.map(([, h]) => h))

  const fmtWeek = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { month: "short", day: "numeric" })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<Pill tone="sky" dot>Last 12 months</Pill>}
        title="Workforce continuity & utilization"
        description={`How backup care at ${employer.name} keeps people working through closures, sick days and emergencies.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="teal" label="Productive hours protected" value={hours.toFixed(0)} unit="hrs" icon={<Clock />} hint={`${(hours / 7.5).toFixed(1)} full working days`} />
        <Stat tone="sky" label="Salary value preserved" value={money(preserved, { decimals: false })} icon={<PiggyBank />} hint={`At an assumed ${money(LOADED_HOURLY_CENTS, { decimals: false })}/h loaded cost`} />
        <Stat tone="coral" label="Subsidy invested" value={money(invested, { decimals: false })} icon={<HandCoins />} hint={`${vs.length} sponsored care days, after copays`} />
        <Stat dark label="Program ROI" value={`${roi.toFixed(2)}×`} icon={<TrendingUp />} hint={invested ? `Every $1 protected ${money(Math.round(roi * 100))} of work` : "Appears after the first sponsored day"} />
      </div>

      <Panel>
        <PanelTitle
          icon={<CloudSnow />}
          aside={
            <div className="flex flex-wrap gap-3 text-xs">
              {Object.keys(REASON_STYLE).map((r) => (
                <span key={r} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-full", reasonStyle(r).dot)} />{SCENARIO_LABEL[r]}</span>
              ))}
            </div>
          }
        >
          Weekly dispatch volume
        </PanelTitle>
        {vs.length === 0 ? (
          <EmptyState icon={<Activity />} title="No sponsored care yet">Weekly patterns appear once employees start using their care days.</EmptyState>
        ) : (
          <>
            {peak.total > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-r from-sky-soft via-lilac-soft/60 to-transparent p-4">
                <span className="grid size-11 place-items-center rounded-xl bg-gradient-sky text-white"><CloudSnow className="size-5" /></span>
                <p className="flex-1 text-sm">
                  <b className="text-primary">Peak week of {fmtWeek(peak.from)}</b>: {peak.total} sponsored care day{peak.total === 1 ? "" : "s"}
                  {Object.keys(peak.byReason).length > 0 && <>, mostly {SCENARIO_LABEL[Object.entries(peak.byReason).sort((a, b) => b[1] - a[1])[0][0]]?.toLowerCase() ?? "other reasons"}</>}.
                </p>
              </div>
            )}
            <div className="flex h-60 items-end gap-1.5 md:gap-2.5" role="img" aria-label={`Stacked bar chart of sponsored care days per week for the last ${WEEKS} weeks`}>
              {weeks.map((w, i) => (
                <div key={w.from} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[11px] font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100">{w.total}</span>
                  <div
                    className="flex w-full origin-bottom animate-[pop_0.6s_cubic-bezier(0.34,1.56,0.64,1)_both] flex-col-reverse overflow-hidden rounded-t-lg bg-secondary"
                    style={{ height: `${Math.max(3, (w.total / maxWeek) * 100)}%`, animationDelay: `${i * 40}ms` }}
                  >
                    {Object.entries(w.byReason).map(([r, n]) => (
                      <div key={r} className={reasonStyle(r).bar} style={{ height: `${(n / w.total) * 100}%` }} title={`${SCENARIO_LABEL[r] ?? r}: ${n}`} />
                    ))}
                  </div>
                  <span className={cn("text-[10px] text-muted-foreground", i % 3 !== 0 && "invisible md:visible md:opacity-0 md:group-hover:opacity-100")}>{fmtWeek(w.from)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        <Panel>
          <PanelTitle icon={<BarChart3 />} aside={<Pill tone="grey">n = {vs.length}</Pill>}>Why people needed care</PanelTitle>
          {reasons.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            <ul className="space-y-5">
              {reasons.map(([r, x]) => {
                const pct = (x.n / vs.length) * 100
                return (
                  <li key={r}>
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2 font-semibold text-primary"><span className={cn("size-2.5 rounded-full", reasonStyle(r).dot)} />{SCENARIO_LABEL[r] ?? r}</span>
                      <span className="font-semibold">{pct.toFixed(0)}%</span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary">
                      <div className={cn("h-full origin-left animate-grow-x rounded-full", reasonStyle(r).bar)} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{x.n} care days · {x.hours.toFixed(0)} hours</p>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelTitle icon={<Building />}>Departmental continuity</PanelTitle>
          {departments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add employees to your roster to see department-level impact.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground uppercase">
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3">Department</th>
                    <th className="py-2 pr-3 text-right">Parents using</th>
                    <th className="py-2 pr-3 text-right">Hours protected</th>
                    <th className="py-2 pr-3 text-right">Spend</th>
                    <th className="py-2">Utilization</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {departments.map((d, i) => (
                    <tr key={d.name} className="transition-colors hover:bg-muted/60">
                      <td className="py-3 pr-3">
                        <span className="flex items-center gap-2.5">
                          <span className={cn("size-8 shrink-0 rounded-lg", ["bg-gradient-brand", "bg-gradient-sky", "bg-gradient-sunset", "bg-gradient-sun", "bg-gradient-teal"][i % 5])} />
                          <span><b className="text-primary">{d.name}</b><span className="block text-xs text-muted-foreground">{d.people} people{d.exhausted ? ` · ${d.exhausted} out of days` : ""}</span></span>
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-right">{d.users} / {d.people}</td>
                      <td className="py-3 pr-3 text-right font-semibold text-primary">{d.hours.toFixed(0)} h</td>
                      <td className="py-3 pr-3 text-right">{money(d.spend, { decimals: false })}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-secondary">
                            <div className={cn("h-full origin-left animate-grow-x rounded-full", d.utilization > 85 ? "bg-coral" : "bg-teal")} style={{ width: `${Math.min(100, d.utilization)}%` }} />
                          </div>
                          <span className="text-xs font-semibold">{d.utilization.toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-4 text-xs text-muted-foreground">Over 85% utilization means a team may run out of care days before year-end. Consider a bonus grant from Benefit allotments.</p>
        </Panel>
      </div>

      <Panel>
        <PanelTitle icon={<MapPin />}>Hours protected by hub</PanelTitle>
        {hubs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No data yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {hubs.map(([h, n], i) => (
              <div key={h} className={cn("lift rounded-2xl p-4", ["bg-mint/50", "bg-sky-soft", "bg-peach/60", "bg-lilac-soft", "bg-sun-soft"][i % 5])}>
                <p className="text-sm font-semibold text-primary">{h}</p>
                <p className="mt-1 text-2xl font-bold text-primary">{n.toFixed(0)}<span className="ml-1 text-sm font-medium text-primary/60">hrs</span></p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/70">
                  <div className="h-full origin-left animate-grow-x rounded-full bg-primary" style={{ width: `${(n / hubMax) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}
