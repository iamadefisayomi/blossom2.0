"use client"
import { useActionState, useRef, useState, useTransition } from "react"
import { AlertTriangle, Car, KeyRound, LogOut, Send } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Uploader } from "@/components/shared/uploader"
import { checkout, confirmHandoff, logIncident, markEnRoute, postUpdate } from "@/app/caregiver/actions"
import { useFormAction } from "@/hooks/use-form-action"

function useResettingAction(action: Parameters<typeof useFormAction>[0], okMessage: string) {
  const ref = useRef<HTMLFormElement>(null)
  const [key, setKey] = useState(0)
  const [, formAction, pending] = useFormAction(action, () => {
    ref.current?.reset()
    setKey((k) => k + 1)
    toast.success(okMessage)
  })
  return { ref, key, formAction, pending }
}

export function EnRouteButton({ bookingId }: { bookingId: string }) {
  const [pending, start] = useTransition()
  return (
    <Button variant="secondary" disabled={pending} className="h-11 rounded-full" onClick={() => start(() => markEnRoute(bookingId))}>
      <Car /> I&apos;m on my way
    </Button>
  )
}

export function HandoffForm({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState(confirmHandoff, undefined)
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="booking_id" value={bookingId} />
      <label className="grid gap-1.5">
        <span className="eyebrow text-primary-foreground/70">Family&apos;s door PIN</span>
        <Input name="pin" inputMode="numeric" pattern="\d{4}" maxLength={4} required placeholder="••••" className="h-12 w-36 bg-white text-center font-mono text-2xl tracking-[0.4em] text-primary" />
      </label>
      <Button type="submit" disabled={pending} className="h-12 rounded-full bg-coral px-6 font-semibold text-coral-foreground hover:bg-coral/90">
        <KeyRound /> Start session
      </Button>
      {state?.error && <p className="w-full text-sm text-coral">{state.error}</p>}
    </form>
  )
}

export function UpdateForm({ bookingId }: { bookingId: string }) {
  const { ref, key, formAction, pending } = useResettingAction(postUpdate, "Update posted")
  return (
    <form ref={ref} action={formAction} className="grid gap-3">
      <input type="hidden" name="booking_id" value={bookingId} />
      <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
        <select name="kind" className="h-10 rounded-lg border border-input bg-white px-3 text-sm" aria-label="Update type">
          <option value="activity">Activity</option>
          <option value="meal">Meal / snack</option>
          <option value="nap">Nap</option>
          <option value="milestone">Milestone</option>
          <option value="note">Note</option>
        </select>
        <Input name="title" aria-label="Title" placeholder="Outdoor nature walk" required maxLength={120} />
      </div>
      <Textarea name="body" aria-label="What happened" placeholder="What happened? Parents see this straight away." rows={3} maxLength={2000} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Uploader key={key} kind="session_photo" refs={{ booking_id: bookingId }} name="photo_path" label="Add photo" />
        <Button type="submit" disabled={pending} className="h-10 rounded-full px-5">
          <Send /> Post update
        </Button>
      </div>
    </form>
  )
}

export function IncidentForm({ bookingId, kids }: { bookingId: string; kids: { id: string; name: string }[] }) {
  const { ref, formAction, pending } = useResettingAction(logIncident, "Incident logged and parent notified")
  return (
    <form ref={ref} action={formAction} className="grid gap-3">
      <input type="hidden" name="booking_id" value={bookingId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <select name="severity" className="h-10 rounded-lg border border-input bg-white px-3 text-sm" aria-label="Severity">
          <option value="minor">Minor (scrape, bump)</option>
          <option value="major">Major (needs medical attention)</option>
          <option value="critical">Critical (emergency services called)</option>
        </select>
        <select name="child_id" className="h-10 rounded-lg border border-input bg-white px-3 text-sm" aria-label="Child">
          <option value="">Which child?</option>
          {kids.map((k) => (
            <option key={k.id} value={k.id}>{k.name}</option>
          ))}
        </select>
      </div>
      <Input name="summary" aria-label="What happened, in a few words" placeholder="Scraped knee during park play" required />
      <Textarea name="details" aria-label="Details" placeholder="What happened and what first aid you gave" rows={3} />
      <Button type="submit" variant="destructive" disabled={pending} className="h-10 rounded-full">
        <AlertTriangle /> Log incident & notify parent
      </Button>
    </form>
  )
}

export function CheckoutForm({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState(checkout, undefined)
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="booking_id" value={bookingId} />
      <Textarea name="summary" aria-label="Daily debrief" placeholder="Daily debrief: how the day went, anything parents should know" rows={3} />
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={pending} className="h-11 rounded-full">
        <LogOut /> Check out & end session
      </Button>
    </form>
  )
}
