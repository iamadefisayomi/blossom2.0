import type { Metadata } from "next"
import Link from "next/link"
import { BarChart3, Calculator, CalendarCheck, FileSpreadsheet, Receipt, Snowflake, SlidersHorizontal, Users, Wallet } from "lucide-react"
import { EmptyState, PageHeader, Panel, PanelTitle, PersonAvatar, Pill, Stat, STATUS_TONE } from "@/components/blossom/ui"
import { requireEmployer } from "@/lib/enterprise"
import { dateTime, money, SCENARIO_LABEL, STATUS_LABEL } from "@/lib/format"

export const metadata: Metadata = { title: "Employer dashboard" }

export default async function EnterpriseDashboard() {
  const { supabase, employer } = await requireEmployer()
  const yearStart = `${new Date().getFullYear()}-01-01`
  const [{ data: employees }, { data: vouchers }, { data: bookings }] = await Promise.all([
    supabase.from("employees").select("id, full_name, department, hub, status, allotment_days, used_days").eq("employer_id", employer.id),
    supabase.from("vouchers").select("amount_cents, copay_cents, hours, reason, created_at").eq("employer_id", employer.id).gte("created_at", yearStart),
    supabase.from("bookings").select("id, code, status, kind, disruption, starts_at, employee_id").not("employee_id", "is", null).order("starts_at", { ascending: false }).limit(8),
  ])
  const emps = employees ?? []
  const vs = vouchers ?? []
  const enrolled = emps.filter((e) => e.status !== "pending" && e.status !== "suspended")
  const spend = vs.reduce((n, v) => n + v.amount_cents - v.copay_cents, 0)
  const hours = vs.reduce((n, v) => n + Number(v.hours), 0)
  const allotted = emps.reduce((n, e) => n + Number(e.allotment_days), 0)
  const used = emps.reduce((n, e) => n + Number(e.used_days), 0)
  const byName = Object.fromEntries(emps.map((e) => [e.id, e]))

  const depts = [...new Set(emps.map((e) => e.department))].map((d) => {
    const list = emps.filter((e) => e.department === d)
    const a = list.reduce((n, e) => n + Number(e.allotment_days), 0)
    const u = list.reduce((n, e) => n + Number(e.used_days), 0)
    return { name: d, people: list.length, allotted: a, used: u, pct: a ? (u / a) * 100 : 0 }
  }).sort((a, b) => b.used - a.used)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enterprise family care & business continuity"
        description={`Backup care funded by ${employer.name} for employees across Canadian hubs.`}
        actions={
          <Link href="/enterprise/allotments#relief" className="inline-flex h-11 items-center gap-2 rounded-full bg-rust px-5 text-sm font-semibold text-white hover:bg-rust/90">
            <Snowflake className="size-4" /> Deploy emergency credits
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat tone="teal" label="Hours of care funded" value={hours.toFixed(0)} unit="hrs" icon={<CalendarCheck />} hint={`${vs.length} care days this year`} />
        <Stat tone="sky" label="Utilization rate" value={`${allotted ? ((used / allotted) * 100).toFixed(1) : 0}%`} icon={<BarChart3 />} progress={allotted ? (used / allotted) * 100 : 0} hint={`${used} of ${allotted} days`} />
        <Stat tone="coral" label="Subsidized spend" value={money(spend, { decimals: false })} icon={<Wallet />} hint={`of ${money(employer.pool_budget_cents, { decimals: false })} pool`} progress={employer.pool_budget_cents ? (spend / employer.pool_budget_cents) * 100 : 0} />
        <Stat tone="sun" label="Enrolled employees" value={enrolled.length} icon={<Users />} hint={`${emps.filter((e) => e.status === "pending").length} invited, not yet joined`} />
        <Stat dark label="Employee copays" value={money(vs.reduce((n, v) => n + v.copay_cents, 0), { decimals: false })} hint="Recovered via payroll" icon={<Receipt />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <Panel>
          <PanelTitle aside={<Pill tone="grey">Days used / allotted</Pill>}>Care utilization by department</PanelTitle>
          {depts.length === 0 ? (
            <EmptyState icon={<Users />} title="No employees yet">
              <Link href="/enterprise/roster" className="font-semibold text-primary underline">Add your roster</Link> to start funding care.
            </EmptyState>
          ) : (
            <div className="space-y-5">
              {depts.map((d, i) => (
                <div key={d.name}>
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-primary">{d.name} <span className="font-normal text-muted-foreground">({d.people} people)</span></span>
                    <span><b>{d.used}</b> / {d.allotted} days ({d.pct.toFixed(1)}%)</span>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, d.pct)}%`, background: ["#183b32", "#a0401c", "#42655b", "#6eab8c"][i % 4] }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <PanelTitle>Administrative quick actions</PanelTitle>
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: "/enterprise/allotments", icon: SlidersHorizontal, t: "Adjust allotments", d: "Tier day limits & pool" },
              { href: "/enterprise/allotments#relief", icon: Snowflake, t: "Emergency snow bonus", d: "+ contingency days", hot: true },
              { href: "/enterprise/invoices", icon: Calculator, t: "Payroll & invoices", d: "Copay and monthly billing" },
              { href: "/enterprise/compliance", icon: FileSpreadsheet, t: "Audit ledger", d: "Voucher-level records" },
            ].map(({ href, icon: Icon, t, d, hot }) => (
              <Link key={t} href={href} className={`rounded-xl p-4 ${hot ? "bg-peach/50" : "bg-muted"} hover:ring-1 hover:ring-primary/20`}>
                <Icon className={`size-5 ${hot ? "text-rust" : "text-primary"}`} />
                <p className={`mt-3 font-semibold ${hot ? "text-rust" : "text-primary"}`}>{t}</p>
                <p className="text-xs text-muted-foreground">{d}</p>
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelTitle aside={<Pill tone="green" dot>Live care engine</Pill>}>Recent sponsored care</PanelTitle>
        {(bookings ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">Employer-funded emergency bookings will appear here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left text-xs text-muted-foreground uppercase">
                <tr><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Reason</th><th className="px-4 py-3">When</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(bookings ?? []).map((b) => {
                  const e = byName[b.employee_id!]
                  return (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <PersonAvatar name={e?.full_name ?? "?"} className="size-8" />
                          <span><b className="text-primary">{e?.full_name}</b><br /><span className="text-xs text-muted-foreground">{e?.department} • {e?.hub}</span></span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><Pill tone="coral">{SCENARIO_LABEL[b.disruption ?? "standard"]}</Pill></td>
                      <td className="px-4 py-3">{dateTime(b.starts_at)}</td>
                      <td className="px-4 py-3"><Pill tone={STATUS_TONE[b.status]} dot>{STATUS_LABEL[b.status]}</Pill></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted-foreground">Children&apos;s details are never shared with employers, only the employee, date and reason.</p>
      </Panel>
    </div>
  )
}
