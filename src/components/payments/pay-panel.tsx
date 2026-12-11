import { CreditCard, ExternalLink, Lock } from "lucide-react"
import { Panel, PanelTitle, Pill } from "@/components/blossom/ui"
import { PayBookingButton } from "@/components/payments/action-button"
import { date, money } from "@/lib/format"
import { isStripeConfigured } from "@/lib/stripe"
import type { Bill } from "@/lib/types"

const BADGE = {
  paid: <Pill tone="green" dot>Paid</Pill>,
  processing: <Pill tone="sky" dot>Processing</Pill>,
  refunded: <Pill tone="grey" dot>Refunded</Pill>,
}

/** What a family owes for one completed booking, with the button to pay it. */
export function PayPanel({ bill, bookingId }: { bill: Bill; bookingId: string }) {
  const due = bill.due_cents > 0 && !bill.payment_status
  return (
    <Panel className={due ? "ring-2 ring-coral/50" : undefined}>
      <PanelTitle icon={<CreditCard />} aside={bill.payment_status ? BADGE[bill.payment_status] : due ? <Pill tone="amber" dot>To pay</Pill> : undefined}>
        Payment
      </PanelTitle>
      <div className="flex items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground">{bill.employer_cents > 0 ? "Your share" : "Session total"}</p>
        <p className="text-3xl font-bold text-primary">{money(bill.due_cents)}</p>
      </div>
      {bill.employer_cents > 0 && <p className="mt-1 text-sm text-mint-foreground">Your employer covers the other {money(bill.employer_cents)}.</p>}
      {due &&
        (isStripeConfigured() ? (
          <>
            <PayBookingButton bookingId={bookingId} className="mt-4 h-12 w-full bg-gradient-brand text-white">Pay {money(bill.due_cents)}</PayBookingButton>
            <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
              <Lock className="mt-0.5 size-3.5 shrink-0" /> You pay on Stripe&apos;s secure page. Blossom never sees your card number.
            </p>
          </>
        ) : (
          <p className="mt-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground">
            Online card payment isn&apos;t switched on yet. Please pay your caregiver directly for now.
          </p>
        ))}
      {bill.paid_at && (
        <p className="mt-3 text-sm text-muted-foreground">
          {bill.payment_status === "refunded" ? "Refunded. Originally paid" : "Paid"} {date(bill.paid_at)}
        </p>
      )}
      {bill.receipt_url && (
        <a href={bill.receipt_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-rust hover:underline">
          Card receipt <ExternalLink className="size-3.5" />
        </a>
      )}
    </Panel>
  )
}
