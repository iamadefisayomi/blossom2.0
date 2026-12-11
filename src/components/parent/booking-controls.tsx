"use client"
import { useRef, useTransition } from "react"
import { Send } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cancelBooking, postParentNote } from "@/app/(parent)/actions"

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const [pending, start] = useTransition()
  return (
    <Button
      variant="destructive"
      className="h-10 rounded-full px-4"
      disabled={pending}
      onClick={() => {
        if (!confirm("Cancel this booking?")) return
        start(async () => {
          const r = await cancelBooking(bookingId)
          if (r?.error) toast.error(r.error)
          else toast.success("Booking cancelled")
        })
      }}
    >
      Cancel booking
    </Button>
  )
}

export function ParentNoteForm({ bookingId, caregiverFirstName }: { bookingId: string; caregiverFirstName: string }) {
  const [pending, start] = useTransition()
  const ref = useRef<HTMLInputElement>(null)
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        const body = ref.current?.value ?? ""
        if (!body.trim()) return
        start(async () => {
          const r = await postParentNote(bookingId, body)
          if (r?.error) toast.error(r.error)
          else if (ref.current) ref.current.value = ""
        })
      }}
    >
      <Input ref={ref} aria-label={`Note to ${caregiverFirstName}`} placeholder={`Quick note to ${caregiverFirstName}…`} className="h-11 rounded-full px-4" maxLength={1000} />
      <Button type="submit" disabled={pending} className="h-11 rounded-full bg-coral px-5 font-semibold text-coral-foreground hover:bg-coral/90">
        <Send /> Send
      </Button>
    </form>
  )
}
