import type { Metadata } from "next"
import Link from "next/link"
import { Award, FileJson, Filter, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, PageHeader, Panel, PanelTitle, Pill, Stat } from "@/components/blossom/ui"
import { requireEmployer } from "@/lib/enterprise"
import { date, money, SCENARIO_LABEL } from "@/lib/format"

export const metadata: Metadata = { title: "Trust & compliance" }
const sel = "h-10 rounded-full border border-border bg-white px-4 text-sm"

function currentQuarter() {
  const d = new Date()
  return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`
}

export default async function CompliancePage({ searchParams }: PageProps<"/enterprise/compliance">) {
  const { supabase, employer } = await requireEmployer()
  const sp = await searchParams
  const hub = typeof sp.hub === "string" ? sp.hub : ""
  const reason = typeof sp.reason === "string" ? sp.reason : ""
  const audit = typeof sp.audit === "string" ? sp.audit : ""

  const { data } = await supabase
    .from("vouchers")
    .select("*, employee:employees(full_name, department)")
    .eq("employer_id", employer.id)
    .order("created_at", { ascending: false })
    .limit(1000)
  const all = data ?? []
  const rows = all.filter((v) => (!hub || v.hub === hub) && (!reason || v.reason === reason) && (!audit || String(v.audited) === audit))
  const hubs = [...new Set(all.map((v) => v.hub).filter(Boolean))] as string[]
  const reasons = [...new Set(all.map((v) => v.reason))]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trust & compliance: audit ledger"
        description="Every employer-funded care day becomes a voucher you can trace to the booking, hours, credentials and copay."
        actions={
          <Button asChild className="h-11 rounded-full px-5">
            <Link href={`/enterprise/compliance/certificate?quarter=${currentQuarter()}`}><Award /> Quarterly audit certificate</Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat tone="teal" label="Vouchers" value={all.length} />
        <Stat tone="sky" label="Audited" value={`${all.length ? ((all.filter((v) => v.audited).length / all.length) * 100).toFixed(1) : 0}%`} progress={all.length ? (all.filter((v) => v.audited).length / all.length) * 100 : 0} />
        <Stat tone="coral" label="Employer-funded" value={money(all.reduce((n, v) => n + v.amount_cents - v.copay_cents, 0), { decimals: false })} />
        <Stat dark label="Caregivers" value="100%" hint="VSC + first aid verified at dispatch" icon={<ShieldCheck />} />
      </div>
      <Panel className="py-4">
        <form className="flex flex-wrap items-center gap-2">
          <Filter className="size-4 text-muted-foreground" />
          <select name="hub" defaultValue={hub} className={sel} aria-label="Hub"><option value="">All hubs</option>{hubs.map((h) => <option key={h}>{h}</option>)}</select>
          <select name="reason" defaultValue={reason} className={sel} aria-label="Reason"><option value="">All disruption reasons</option>{reasons.map((r) => <option key={r} value={r}>{SCENARIO_LABEL[r] ?? r}</option>)}</select>
          <select name="audit" defaultValue={audit} className={sel} aria-label="Audit status"><option value="">Any audit status</option><option value="true">Audited</option><option value="false">Not audited</option></select>
          <button className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Apply</button>
        </form>
      </Panel>
      <Panel className="p-0 md:p-0">
        <div className="p-5"><PanelTitle className="mb-0" icon={<FileJson />}>Voucher ledger ({rows.length})</PanelTitle></div>
        {rows.length === 0 ? (
          <div className="p-5"><EmptyState title="No vouchers match">Vouchers are created when an employer-funded session is checked out.</EmptyState></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left text-xs text-muted-foreground uppercase">
                <tr><th className="px-5 py-3">Voucher</th><th className="px-3 py-3">Employee</th><th className="px-3 py-3">Hub</th><th className="px-3 py-3">Reason</th><th className="px-3 py-3 text-right">Hours</th><th className="px-3 py-3 text-right">Funded</th><th className="px-3 py-3">Audit</th><th className="px-5 py-3" /></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((v) => (
                  <tr key={v.id}>
                    <td className="px-5 py-3"><p className="font-mono font-semibold">{v.code}</p><p className="text-xs text-muted-foreground">{date(v.created_at)}</p></td>
                    <td className="px-3 py-3">{(v.employee as { full_name: string } | null)?.full_name}<p className="text-xs text-muted-foreground">{(v.employee as { department: string } | null)?.department}</p></td>
                    <td className="px-3 py-3">{v.hub}</td>
                    <td className="px-3 py-3"><Pill tone="coral">{SCENARIO_LABEL[v.reason] ?? v.reason}</Pill></td>
                    <td className="px-3 py-3 text-right">{v.hours}</td>
                    <td className="px-3 py-3 text-right font-semibold">{money(v.amount_cents - v.copay_cents)}</td>
                    <td className="px-3 py-3"><Pill tone={v.audited ? "green" : "amber"} dot>{v.audited ? "Sealed" : "Open"}</Pill></td>
                    <td className="px-5 py-3 text-right"><Link href={`/enterprise/compliance/vouchers/${v.id}`} className="font-semibold text-primary hover:underline">Details</Link></td>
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
