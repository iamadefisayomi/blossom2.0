"use client"
import { useTransition, type ReactNode } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { markInvoicePaid, openPayoutDashboard, payBooking, payInvoice, refundPayment, setUpPayouts } from "@/app/actions/payments"
import { cn } from "@/lib/utils"

type Result = { error?: string; ok?: boolean } | undefined

function ActionButton({ run, busy, confirm: question, done, variant, className, children }: {
  run: () => Promise<Result>
  busy: string
  confirm?: string
  done?: string
  variant?: "default" | "secondary" | "destructive"
  className?: string
  children: ReactNode
}) {
  const [pending, start] = useTransition()
  return (
    <Button
      variant={variant}
      disabled={pending}
      className={cn("h-11 rounded-full px-5 font-semibold", className)}
      onClick={() => {
        if (question && !window.confirm(question)) return
        start(async () => {
          const r = await run()
          if (r?.error) toast.error(r.error)
          else if (r?.ok && done) toast.success(done)
        })
      }}
    >
      {pending && <Loader2 className="animate-spin" />}
      {pending ? busy : children}
    </Button>
  )
}

export function PayBookingButton({ bookingId, className, children }: { bookingId: string; className?: string; children: ReactNode }) {
  return <ActionButton run={() => payBooking(bookingId)} busy="Opening secure payment…" className={className}>{children}</ActionButton>
}
export function PayInvoiceButton({ invoiceId, children }: { invoiceId: string; children: ReactNode }) {
  return <ActionButton run={() => payInvoice(invoiceId)} busy="Opening secure payment…">{children}</ActionButton>
}
export function PayoutSetupButton({ children }: { children: ReactNode }) {
  return <ActionButton run={() => setUpPayouts()} busy="Opening Stripe…">{children}</ActionButton>
}
export function PayoutDashboardButton() {
  return <ActionButton run={() => openPayoutDashboard()} busy="Opening Stripe…" variant="secondary">Manage bank details</ActionButton>
}
export function RefundButton({ paymentId, amount }: { paymentId: string; amount: string }) {
  return (
    <ActionButton run={() => refundPayment(paymentId)} busy="Refunding…" variant="destructive" className="h-8 px-3 text-xs" done="Refund sent" confirm={`Refund ${amount} in full? The caregiver's share is taken back too. This can't be undone.`}>
      Refund
    </ActionButton>
  )
}
export function MarkPaidButton({ invoiceId, number }: { invoiceId: string; number: string }) {
  return (
    <ActionButton run={() => markInvoicePaid(invoiceId)} busy="Saving…" variant="secondary" className="h-8 px-3 text-xs" done="Invoice marked paid" confirm={`Mark ${number} as paid by cheque or bank transfer? Only do this once the money has arrived. Caregivers on it must then be paid by hand.`}>
      Mark paid offline
    </ActionButton>
  )
}
