"use client"
import { useTransition } from "react"
import { Check, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { acceptOffer, declineOffer, respondToBooking } from "@/app/caregiver/actions"

export function OfferActions({ offerId }: { offerId: string }) {
  const [pending, start] = useTransition()
  return (
    <div className="flex gap-2">
      <Button
        disabled={pending}
        className="h-10 rounded-full bg-coral px-5 font-semibold text-coral-foreground hover:bg-coral/90"
        onClick={() =>
          start(async () => {
            const r = await acceptOffer(offerId)
            if (r?.error) toast.error(r.error)
          })
        }
      >
        <Check /> Accept
      </Button>
      <Button variant="secondary" disabled={pending} className="h-10 rounded-full" onClick={() => start(() => declineOffer(offerId))}>
        <X /> Decline
      </Button>
    </div>
  )
}

export function RequestActions({ bookingId }: { bookingId: string }) {
  const [pending, start] = useTransition()
  const respond = (accept: boolean) =>
    start(async () => {
      const r = await respondToBooking(bookingId, accept)
      if (r?.error) toast.error(r.error)
      else toast.success(accept ? "Booking confirmed" : "Request declined")
    })
  return (
    <div className="flex gap-2">
      <Button disabled={pending} className="h-10 rounded-full px-5" onClick={() => respond(true)}>
        <Check /> Confirm
      </Button>
      <Button variant="secondary" disabled={pending} className="h-10 rounded-full" onClick={() => respond(false)}>
        Decline
      </Button>
    </div>
  )
}
