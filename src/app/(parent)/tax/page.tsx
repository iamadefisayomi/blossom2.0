import type { Metadata } from "next"
import Link from "next/link"
import { Download, FileCheck2, Landmark, Receipt, ShieldCheck, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, PageHeader, Panel, PanelTitle, PersonAvatar, Pill, Stat } from "@/components/blossom/ui"
import { PrintButton } from "@/components/shared/print-button"
import { requireUser } from "@/lib/auth"
import { bookingHours, bookingTotalCents, date, money, rate, SCENARIO_LABEL } from "@/lib/format"
import { summarizeYear, type TaxBooking } from "@/lib/tax"
import { BOOKING_COLUMNS, type Bill, type Child } from "@/lib/types"

export const metadata: Metadata = { title: "Tax & receipts" }

export default async function TaxPage({ searchParams }: PageProps<"/tax">) {
  const { supabase, id, profile } = await requireUser(["parent"])
  const sp = await searchParams
  const thisYear = new Date().getFullYear()
  const year = Number(sp.year) >= 2020 && Number(sp.year) <= thisYear ? Number(sp.year) : thisYear

  const [{ data: bookings }, { data: kids }, { data: billRows }] = await Promise.all([
    supabase
      .from("bookings")
      .select(`${BOOKING_COLUMNS}, booking_children(child_id), caregiver:caregivers!bookings_caregiver_id_fkey(id, rece_number, profile:profiles!caregivers_id_fkey(full_name, avatar_url))`)
      .eq("parent_id", id)
      .eq("status", "completed")
      .gte("starts_at", `${year}-01-01`)
      .lt("starts_at", `${year + 1}-01-02`) // a day over: the year is checked again on the local clock
      .order("starts_at", { ascending: false }),
    supabase.from("children").select("*").eq("parent_id", id),
    supabase.rpc("my_booking_bills"),
  ])
  const bills = (billRows ?? []) as Bill[]
  const due = Object.fromEntries(bills.map((b) => [b.booking_id, b]))
  const s = summarizeYear((bookings ?? []) as unknown as TaxBooking[], (kids ?? []) as Child[], year, bills)
  const kidName = Object.fromEntries((kids ?? []).map((k) => [k.id, k.first_name]))

  return (
    <div className="space-y-6">
        <PageHeader
          eyebrow={<Pill tone="grey"><Landmark className="size-3.5" /> Income Tax Act s.63 • Line 21400</Pill>}
          title={`${year} child care expense summary`}
          description={`Your own child care costs in ${year} (anything your employer covered is left out), organised for line 21400 and Form T778. ${profile.full_name}.`}
          actions={
            <>
              <form className="no-print">
                <select name="year" defaultValue={year} className="h-10 rounded-full border border-border bg-white px-4 text-sm" aria-label="Tax year">
                  {[thisYear, thisYear - 1, thisYear - 2].map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
                <Button type="submit" variant="secondary" className="ml-2 h-10 rounded-full">View</Button>
              </form>
              <PrintButton label="Print statement" />
            </>
          }
        />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="teal" label="Your cost" value={money(s.total)} hint={`${s.bookings.length} completed sessions`} icon={<Receipt />} />
        <Stat tone="sky" label="Claimable on line 21400" value={money(s.claimable)} hint="After per-child CRA limits" icon={<FileCheck2 />} />
        <Stat tone="coral" label="Annual limit for your children" value={money(s.limitTotal, { decimals: false })} hint="$8,000 under 7 • $5,000 age 7–16" icon={<ShieldCheck />} />
        <Stat dark label="Remaining headroom" value={money(Math.max(0, s.limitTotal - s.claimable), { decimals: false })} hint="Before the statutory ceilings" progress={s.limitTotal ? (s.claimable / s.limitTotal) * 100 : 0} />
      </div>

      {s.childRows.length > 0 && (
        <Panel>
          <PanelTitle icon={<Users />}>Child-specific allocation</PanelTitle>
          <div className="grid gap-4 md:grid-cols-2">
            {s.childRows.map((r) => (
              <div key={r.child.id} className="rounded-xl bg-muted p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-primary">
                    {r.child.first_name} {r.child.last_name} <span className="text-sm font-normal text-muted-foreground">• {r.bracket}</span>
                  </p>
                  <Pill tone="green">{money(r.paid)}</Pill>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${r.limit ? Math.min(100, (r.paid / r.limit) * 100) : 0}%` }} />
                </div>
                <p className="mt-2 flex justify-between text-xs text-muted-foreground">
                  <span>CRA ceiling {money(r.limit, { decimals: false })}</span>
                  <span>{money(Math.max(0, r.limit - r.paid))} headroom</span>
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Sessions covering several children are split evenly between them. The spouse or partner with the lower net income usually claims; check the CRA
            guidance or ask your tax professional.
          </p>
        </Panel>
      )}

      {s.caregivers.length > 0 && (
        <Panel>
          <PanelTitle icon={<ShieldCheck />}>Your providers</PanelTitle>
          <div className="grid gap-4 md:grid-cols-3">
            {s.caregivers.map((c) => (
              <div key={c.id} className="rounded-xl p-4 ring-1 ring-border">
                <div className="flex items-center gap-3">
                  <PersonAvatar name={c.name} src={c.avatar} />
                  <div>
                    <p className="font-semibold text-primary">{c.name}</p>
                    {c.rece && <p className="text-xs font-semibold text-rust">ECE #{c.rece}</p>}
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-muted p-3 text-center text-xs">
                  <div><dt className="text-muted-foreground">Sessions</dt><dd className="text-base font-bold">{c.sessions}</dd></div>
                  <div><dt className="text-muted-foreground">Hours</dt><dd className="text-base font-bold">{c.hours.toFixed(1)}</dd></div>
                  <div><dt className="text-muted-foreground">Paid</dt><dd className="text-base font-bold">{money(c.cents, { decimals: false })}</dd></div>
                </dl>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Form T778 asks for an individual provider&apos;s social insurance number. Blossom doesn&apos;t store SINs, so ask your caregiver for it directly.
          </p>
        </Panel>
      )}

      <Panel>
        <PanelTitle icon={<Receipt />}>Session receipts</PanelTitle>
        {s.bookings.length === 0 ? (
          <EmptyState title={`No completed sessions in ${year}`}>Receipts appear here when a session is checked out.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left text-xs text-muted-foreground uppercase">
                <tr>
                  <th className="px-3 py-3">Session</th>
                  <th className="px-3 py-3">Educator</th>
                  <th className="px-3 py-3">Children</th>
                  <th className="px-3 py-3">Hours & rate</th>
                  <th className="px-3 py-3 text-right">Amount</th>
                  <th className="no-print px-3 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {s.bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-3 py-3">
                      <p className="font-semibold">#{b.code}</p>
                      <p className="text-xs text-muted-foreground">{date(b.starts_at)} • {SCENARIO_LABEL[b.disruption ?? "standard"]}</p>
                    </td>
                    <td className="px-3 py-3">
                      {b.caregiver.profile.full_name}
                      {b.caregiver.rece_number && <p className="text-xs text-muted-foreground">ECE #{b.caregiver.rece_number}</p>}
                    </td>
                    <td className="px-3 py-3">{b.booking_children.map((c) => kidName[c.child_id]).filter(Boolean).join(", ")}</td>
                    <td className="px-3 py-3">{bookingHours(b)} hrs @ {rate(b.hourly_rate_cents)}</td>
                    <td className="px-3 py-3 text-right font-semibold">{money(due[b.id]?.due_cents ?? bookingTotalCents(b))}</td>
                    <td className="no-print px-3 py-3 text-right">
                      <Link href={`/tax/receipts/${b.id}`} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                        Receipt <Download className="size-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
