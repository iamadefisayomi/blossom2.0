import type { Metadata } from "next"
import Link from "next/link"
import { FileText } from "lucide-react"
import { EmptyState, PageHeader, Panel, PanelTitle, Pill, Stat, type Tone } from "@/components/blossom/ui"
import { InvoiceForm } from "@/components/enterprise/forms"
import { requireEmployer } from "@/lib/enterprise"
import { date, money } from "@/lib/format"

export const metadata: Metadata = { title: "Financials & invoices" }
const TONE: Record<string, Tone> = { draft: "grey", issued: "amber", paid: "green", overdue: "red" }

export default async function InvoicesPage() {
  const { supabase, employer } = await requireEmployer()
  const [{ data: invoices }, { data: open }] = await Promise.all([
    supabase.from("invoices").select("*").eq("employer_id", employer.id).order("period_start", { ascending: false }),
    supabase.from("vouchers").select("amount_cents, copay_cents").eq("employer_id", employer.id).is("invoice_id", null),
  ])
  const inv = invoices ?? []
  const today = new Date().toISOString().slice(0, 10)
  const status = (i: (typeof inv)[number]) => (i.status === "issued" && i.due_at && i.due_at < today ? "overdue" : i.status)
  const unbilled = (open ?? []).reduce((n, v) => n + v.amount_cents - v.copay_cents, 0)
  const prevMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)
  const month = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, "0")}`

  return (
    <div className="space-y-6">
      <PageHeader title="Financials & invoices" description="Monthly billing for employer-funded care, net of employee copays." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat tone="teal" label="Paid this year" value={money(inv.filter((i) => i.status === "paid").reduce((n, i) => n + Number(i.amount_cents), 0), { decimals: false })} />
        <Stat tone="sky" label="Outstanding" value={money(inv.filter((i) => i.status === "issued").reduce((n, i) => n + Number(i.amount_cents), 0), { decimals: false })} hint={`${inv.filter((i) => status(i) === "overdue").length} overdue`} />
        <Stat dark label="Not yet invoiced" value={money(unbilled, { decimals: false })} hint={`${(open ?? []).length} care vouchers`} />
      </div>
      <Panel>
        <PanelTitle icon={<FileText />} aside={<InvoiceForm month={month} />}>Invoices</PanelTitle>
        {inv.length === 0 ? (
          <EmptyState title="No invoices yet">Invoices bundle a month&apos;s completed care vouchers.</EmptyState>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground uppercase">
              <tr><th className="px-4 py-3">Invoice</th><th className="px-4 py-3">Period</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {inv.map((i) => (
                <tr key={i.id} className="hover:bg-muted/50">
                  <td className="px-4 py-3"><Link href={`/enterprise/invoices/${i.id}`} className="font-semibold text-primary hover:underline">{i.number}</Link></td>
                  <td className="px-4 py-3">{date(i.period_start)} – {date(i.period_end)}</td>
                  <td className="px-4 py-3">{i.due_at ? date(i.due_at) : "—"}</td>
                  <td className="px-4 py-3"><Pill tone={TONE[status(i)]} dot>{status(i)}</Pill></td>
                  <td className="px-4 py-3 text-right font-semibold">{money(Number(i.amount_cents))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  )
}
