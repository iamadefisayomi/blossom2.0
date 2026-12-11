import { CheckCircle2, Clock, XCircle } from "lucide-react"

/** The message after coming back from Stripe. It reports the recorded status, not just what the address says. */
export function PaymentNotice({ result, paid }: { result?: string; paid: boolean }) {
  if (!result) return null
  const n = paid
    ? { icon: CheckCircle2, cls: "bg-mint/50 text-mint-foreground", text: "Payment received. Thank you! A receipt is on its way to your email." }
    : result === "cancelled"
      ? { icon: XCircle, cls: "bg-sun-soft text-[#8a5300]", text: "Payment not completed. Nothing was charged, and you can pay whenever you're ready." }
      : { icon: Clock, cls: "bg-sky-soft text-[#1d5fb4]", text: "Your payment is being confirmed. Bank payments can take a few days. You don't need to pay again." }
  return (
    <p role="status" className={`flex animate-fade-in items-center gap-3 rounded-2xl px-5 py-4 text-sm font-medium ${n.cls}`}>
      <n.icon className="size-5 shrink-0" /> {n.text}
    </p>
  )
}
