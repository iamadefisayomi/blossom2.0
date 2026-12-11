import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, CreditCard } from "lucide-react"
import { LogoMark } from "@/components/blossom/logo"
import { PrintButton } from "@/components/shared/print-button"
import { PayInvoiceButton } from "@/components/payments/action-button"
import { PaymentNotice } from "@/components/payments/payment-notice"
import { isStripeConfigured } from "@/lib/stripe"
import { requireEmployer } from "@/lib/enterprise"
import { date, money, SCENARIO_LABEL } from "@/lib/format"

export const metadata: Metadata = { title: "Invoice" }

export default async function InvoicePage({ params, searchParams }: PageProps<"/enterprise/invoices/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  const { supabase, employer } = await requireEmployer()
  const { data: inv } = await supabase.from("invoices").select("*").eq("id", id).eq("employer_id", employer.id).maybeSingle()
  if (!inv) notFound()
  const { data: vouchers } = await supabase.from("vouchers").select("*, employee:employees(full_name, department)").eq("invoice_id", id).order("created_at")
  const gross = (vouchers ?? []).reduce((n, v) => n + v.amount_cents, 0)
  const copay = (vouchers ?? []).reduce((n, v) => n + v.copay_cents, 0)

  return (
    <div className="mx-auto max-w-[8.5in] space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link href="/enterprise/invoices" className="flex items-center gap-1 text-sm font-semibold text-primary"><ArrowLeft className="size-4" /> Invoices</Link>
        <div className="flex gap-2">
          {inv.status !== "paid" && isStripeConfigured() && <PayInvoiceButton invoiceId={inv.id}><CreditCard /> Pay {money(Number(inv.amount_cents))}</PayInvoiceButton>}
          <PrintButton />
        </div>
      </div>
      <div className="no-print space-y-3">
        <PaymentNotice result={typeof sp.payment === "string" ? sp.payment : undefined} paid={inv.status === "paid"} />
        {inv.status !== "paid" && (
          <p className="rounded-2xl bg-sky-soft px-4 py-3 text-sm text-primary">
            {isStripeConfigured() ? "Pay securely by card, or send a cheque or bank transfer and quote the invoice number." : `Please pay by cheque or bank transfer and quote ${inv.number}.`} We mark the invoice paid when the money arrives.
          </p>
        )}
      </div>
      <article className="space-y-8 overflow-x-auto bg-white p-5 sm:p-10 ring-1 ring-border print:p-0 print:ring-0">
        <header className="flex justify-between border-b-2 border-primary pb-6">
          <div className="flex items-center gap-3">
            <LogoMark className="size-12" />
            <div><p className="text-xl font-bold text-primary">Blossom Child Care</p><p className="text-sm text-muted-foreground">Employer backup care invoice</p></div>
          </div>
          <div className="text-right text-sm">
            <h1 className="text-lg font-bold">{inv.number}</h1>
            <p>Issued {inv.issued_at ? date(inv.issued_at) : "—"}</p>
            <p>Due {inv.due_at ? date(inv.due_at) : "—"}</p>
            <p className="mt-1 font-semibold uppercase text-rust">{inv.status}</p>
          </div>
        </header>
        <section className="text-sm">
          <p className="eyebrow">Bill to</p>
          <p className="text-base font-semibold">{employer.name}</p>
          <p className="text-muted-foreground">{employer.hq_city}{employer.business_number && ` • BN ${employer.business_number}`}</p>
          <p className="mt-2">Service period {date(inv.period_start, { timeZone: "UTC" })} – {date(inv.period_end, { timeZone: "UTC" })}</p>
        </section>
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs text-muted-foreground uppercase">
            <tr><th className="py-2">Voucher</th><th className="py-2">Employee</th><th className="py-2">Reason</th><th className="py-2 text-right">Hours</th><th className="py-2 text-right">Care</th><th className="py-2 text-right">Copay</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(vouchers ?? []).map((v) => (
              <tr key={v.id}>
                <td className="py-2 font-mono">{v.code}</td>
                <td className="py-2">{(v.employee as { full_name: string } | null)?.full_name}</td>
                <td className="py-2">{SCENARIO_LABEL[v.reason] ?? v.reason}</td>
                <td className="py-2 text-right">{v.hours}</td>
                <td className="py-2 text-right">{money(v.amount_cents)}</td>
                <td className="py-2 text-right">−{money(v.copay_cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto w-72 space-y-1 text-sm">
          <div className="flex justify-between"><dt>Care delivered</dt><dd>{money(gross)}</dd></div>
          <div className="flex justify-between"><dt>Employee copays</dt><dd>−{money(copay)}</dd></div>
          <div className="flex justify-between border-t-2 border-primary pt-2 text-lg font-bold text-primary"><dt>Amount due</dt><dd>{money(Number(inv.amount_cents))}</dd></div>
        </dl>
      </article>
    </div>
  )
}
