import type { Metadata } from "next"
import { Banknote, CircleDollarSign, Clock, CreditCard, FileText, TriangleAlert } from "lucide-react"
import { EmptyState, PageHeader, Panel, PanelTitle, Pill, Stat, type Tone } from "@/components/blossom/ui"
import { MarkPaidButton, RefundButton } from "@/components/payments/action-button"
import { requireUser } from "@/lib/auth"
import { date, dateTime, money } from "@/lib/format"
import { isStripeConfigured, PLATFORM_FEE_PERCENT } from "@/lib/stripe"
import type { Payment, Transfer } from "@/lib/types"

export const metadata: Metadata = { title: "Payments" }

const TONE: Record<string, Tone> = { paid: "green", processing: "sky", pending: "grey", failed: "red", cancelled: "grey", refunded: "amber" }
type Row = Pick<Payment, "id" | "amount_cents" | "status" | "created_at" | "paid_at"> & {
  payer: { full_name: string } | null
  booking: { code: string } | null
  invoice: { number: string } | null
}

export default async function OpsPayments() {
  const { supabase } = await requireUser(["ops_admin"])
  const [{ data: p }, { data: t }, { data: inv }] = await Promise.all([
    supabase
      .from("payments")
      .select("id, amount_cents, status, created_at, paid_at, payer:profiles!payments_payer_id_fkey(full_name), booking:bookings(code), invoice:invoices(number)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("transfers").select("id, amount_cents, fee_cents, status").limit(1000),
    supabase.from("invoices").select("id, number, amount_cents, due_at, employer:employers(name)").neq("status", "paid").order("due_at").limit(100),
  ])
  const payments = (p ?? []) as unknown as Row[]
  const transfers = (t ?? []) as Pick<Transfer, "id" | "amount_cents" | "fee_cents" | "status">[]
  const unpaid = (inv ?? []) as unknown as { id: string; number: string; amount_cents: number; due_at: string | null; employer: { name: string } | null }[]
  const sum = (list: { amount_cents: number }[]) => list.reduce((n, x) => n + Number(x.amount_cents), 0)
  const live = transfers.filter((x) => x.status !== "reversed")

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" description={`Money in, caregiver payouts and employer invoices. Blossom's fee is ${PLATFORM_FEE_PERCENT}%.`} />

      {!isStripeConfigured() && (
        <p className="flex items-start gap-3 rounded-2xl bg-sun-soft p-4 text-sm text-[#8a5300]">
          <TriangleAlert className="size-5 shrink-0" /> Stripe isn&apos;t connected, so families can&apos;t pay by card yet. Add the Stripe keys described in the README to switch it on.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="teal" label="Paid by card" value={money(sum(payments.filter((x) => x.status === "paid")))} icon={<CreditCard />} hint="Latest 100 payments" />
        <Stat dark label="Blossom fees" value={money(live.reduce((n, x) => n + x.fee_cents, 0))} icon={<CircleDollarSign />} hint="Before Stripe's own charges" />
        <Stat tone="sky" label="Sent to caregivers" value={money(sum(transfers.filter((x) => x.status === "sent")))} icon={<Banknote />} />
        <Stat tone="sun" label="Payouts waiting" value={money(sum(transfers.filter((x) => x.status === "waiting")))} icon={<Clock />} hint="Bank not connected yet, or retrying" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel className="min-w-0">
          <PanelTitle icon={<CreditCard />}>Card payments</PanelTitle>
          {payments.length === 0 ? (
            <EmptyState icon={<CreditCard />} title="No card payments yet" />
          ) : (
            <ul className="divide-y divide-border">
              {payments.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-40 flex-1">
                    <p className="font-semibold text-primary">{x.payer?.full_name ?? "Former member"}</p>
                    <p className="text-xs text-muted-foreground">{x.booking ? `Booking ${x.booking.code}` : `Invoice ${x.invoice?.number ?? ""}`} · {dateTime(x.paid_at ?? x.created_at)}</p>
                  </div>
                  <Pill tone={TONE[x.status]} dot className="capitalize">{x.status === "pending" ? "Not finished" : x.status}</Pill>
                  <p className="w-24 text-right font-semibold">{money(x.amount_cents)}</p>
                  {x.status === "paid" && <RefundButton paymentId={x.id} amount={money(x.amount_cents)} />}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel className="min-w-0">
          <PanelTitle icon={<FileText />}>Unpaid employer invoices</PanelTitle>
          {unpaid.length === 0 ? (
            <EmptyState icon={<FileText />} title="All invoices are paid" />
          ) : (
            <ul className="divide-y divide-border">
              {unpaid.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-32 flex-1">
                    <p className="font-semibold text-primary">{i.employer?.name ?? "Employer"}</p>
                    <p className="text-xs text-muted-foreground">{i.number}{i.due_at && ` · due ${date(i.due_at)}`}</p>
                  </div>
                  <p className="font-semibold">{money(Number(i.amount_cents))}</p>
                  <MarkPaidButton invoiceId={i.id} number={i.number} />
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted-foreground">Invoices paid by card pay caregivers automatically. If one is paid by cheque or transfer, pay its caregivers by hand.</p>
        </Panel>
      </div>
    </div>
  )
}
