import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, CreditCard, FileText, Landmark, Lock, ReceiptText, Sparkles, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DateTile, EmptyState, PageHeader, Panel, PanelTitle, Pill, Stat, type Tone } from "@/components/blossom/ui"
import { PayBookingButton } from "@/components/payments/action-button"
import { requireUser } from "@/lib/auth"
import { bookingHours, date, money } from "@/lib/format"
import { isStripeConfigured } from "@/lib/stripe"
import { BOOKING_COLUMNS, type Bill, type Booking } from "@/lib/types"

export const metadata: Metadata = { title: "Payments" }

type Row = Booking & { caregiver: { profile: { full_name: string } } | null }
const STATE: Record<string, { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "green" },
  processing: { label: "Processing", tone: "sky" },
  refunded: { label: "Refunded", tone: "grey" },
}

export default async function PaymentsPage() {
  const { supabase, id } = await requireUser(["parent"])
  const [{ data: billRows }, { data }] = await Promise.all([
    supabase.rpc("my_booking_bills"),
    supabase
      .from("bookings")
      .select(`${BOOKING_COLUMNS}, caregiver:caregivers!bookings_caregiver_id_fkey(profile:profiles!caregivers_id_fkey(full_name))`)
      .eq("parent_id", id)
      .eq("status", "completed")
      .order("starts_at", { ascending: false }),
  ])
  const bills = new Map(((billRows ?? []) as Bill[]).map((b) => [b.booking_id, b]))
  const rows = ((data ?? []) as unknown as Row[]).flatMap((b) => {
    const bill = bills.get(b.id)
    return bill ? [{ b, bill }] : []
  })
  const owing = rows.filter((r) => !r.bill.payment_status && r.bill.due_cents > 0)
  const settled = rows.filter((r) => !owing.includes(r))
  const ready = isStripeConfigured()
  const year = new Date().getFullYear()
  const sum = (list: typeof rows, pick: (b: Bill) => number) => list.reduce((n, r) => n + pick(r.bill), 0)
  const paidThisYear = rows.filter((r) => r.bill.payment_status === "paid" && r.bill.paid_at && new Date(r.bill.paid_at).getFullYear() === year)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="What you owe, what you've paid, and receipts for tax time."
        actions={
          <Button asChild variant="secondary" className="h-11 rounded-full px-5">
            <Link href="/tax"><Landmark /> Tax summary</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat dark label="To pay" value={money(sum(owing, (b) => b.due_cents))} icon={<Wallet />} hint={owing.length ? `${owing.length} completed session${owing.length === 1 ? "" : "s"}` : "You're all caught up"} />
        <Stat tone="teal" label={`Paid by card in ${year}`} value={money(sum(paidThisYear, (b) => b.due_cents))} icon={<CreditCard />} hint={`${paidThisYear.length} payment${paidThisYear.length === 1 ? "" : "s"}`} />
        <Stat tone="sun" label="Covered by your employer" value={money(sum(rows, (b) => b.employer_cents))} icon={<Sparkles />} hint="Backup care benefit, all time" />
      </div>

      <Panel>
        <PanelTitle icon={<Wallet />}>Waiting for payment</PanelTitle>
        {!ready && owing.length > 0 && (
          <p className="mb-4 rounded-2xl bg-sky-soft px-4 py-3 text-sm text-primary">
            Online card payment isn&apos;t switched on yet. These are the amounts for each session; please pay your caregiver directly for now.
          </p>
        )}
        {owing.length === 0 ? (
          <EmptyState icon={<Sparkles />} title="Nothing to pay">You&apos;re only charged after a session is checked out.</EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {owing.map(({ b, bill }) => (
              <li key={b.id} className="flex flex-wrap items-center gap-4 py-3">
                <DateTile at={b.starts_at} />
                <div className="min-w-40 flex-1">
                  <Link href={`/bookings/${b.id}`} className="font-semibold text-primary hover:underline">{b.caregiver?.profile.full_name ?? "Caregiver"}</Link>
                  <p className="text-sm text-muted-foreground">
                    {bookingHours(b)} hrs · #{b.code}
                    {bill.employer_cents > 0 && ` · employer covers ${money(bill.employer_cents)}`}
                  </p>
                </div>
                <p className="text-lg font-bold text-primary">{money(bill.due_cents)}</p>
                {ready && <PayBookingButton bookingId={b.id}>Pay</PayBookingButton>}
              </li>
            ))}
          </ul>
        )}
        {ready && (
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="size-3.5 shrink-0" /> Payments open on Stripe&apos;s secure page. Blossom never sees your card number.
          </p>
        )}
      </Panel>

      {settled.length > 0 && (
        <Panel>
          <PanelTitle icon={<ReceiptText />}>History</PanelTitle>
          <ul className="divide-y divide-border">
            {settled.map(({ b, bill }) => {
              const state = STATE[bill.payment_status ?? ""] ?? { label: "Fully covered", tone: "grey" as const }
              return (
                <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-40 flex-1">
                    <Link href={`/bookings/${b.id}`} className="font-semibold text-primary hover:underline">{b.caregiver?.profile.full_name ?? "Caregiver"}</Link>
                    <p className="text-sm text-muted-foreground">{date(b.starts_at)} · #{b.code}</p>
                  </div>
                  <Pill tone={state.tone} dot>{state.label}</Pill>
                  <p className="w-24 text-right font-semibold">{money(bill.due_cents)}</p>
                  <Link href={`/tax/receipts/${b.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-rust hover:underline">
                    <FileText className="size-4" /> Receipt
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>
      )}

      <Link href="/pricing" className="inline-flex items-center gap-1 text-sm font-semibold text-rust hover:underline">
        How payments work <ArrowRight className="size-4" />
      </Link>
    </div>
  )
}
