"use client"
import { useActionState } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field } from "@/components/blossom/ui"
import { requestBooking } from "@/app/(parent)/actions"

export function BookingForm({
  caregiverId,
  rateCents,
  kids,
  defaultDay,
  defaultAddress,
}: {
  caregiverId: string
  rateCents: number
  kids: { id: string; label: string }[]
  defaultDay: string
  defaultAddress: string
}) {
  const [state, action, pending] = useActionState(requestBooking, undefined)
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="caregiver_id" value={caregiverId} />
      <Field label="Date">
        <Input type="date" name="day" defaultValue={defaultDay} min={defaultDay} required className="h-11" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="From">
          <Input type="time" name="start" defaultValue="08:30" required className="h-11" />
        </Field>
        <Field label="Until">
          <Input type="time" name="end" defaultValue="16:30" required className="h-11" />
        </Field>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Children</legend>
        {kids.length === 0 && <p className="text-sm text-muted-foreground">Add your children in the Child Passport first.</p>}
        {kids.map((k, i) => (
          <label key={k.id} className="flex items-center gap-2 text-sm">
            <Checkbox name="children" value={k.id} defaultChecked={i < 3} /> {k.label}
          </label>
        ))}
      </fieldset>
      <Field label="Care address">
        <Input name="address" defaultValue={defaultAddress} required className="h-11" />
      </Field>
      <Field label="Notes for the caregiver" hint="Routines and allergies come from the Child Passport automatically.">
        <Textarea name="notes" rows={3} />
      </Field>
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={pending || kids.length === 0} className="h-12 rounded-full bg-coral text-base font-semibold text-coral-foreground hover:bg-coral/90">
        {pending ? "Sending request…" : `Request booking · $${(rateCents / 100).toFixed(2)}/hr`}
      </Button>
    </form>
  )
}
