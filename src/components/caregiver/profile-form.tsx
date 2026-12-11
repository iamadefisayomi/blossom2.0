"use client"
import { useActionState, useEffect } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Field } from "@/components/blossom/ui"
import { saveCaregiverProfile } from "@/app/caregiver/actions"
import { LANGUAGES, PHILOSOPHIES } from "@/lib/constants"
import type { Caregiver } from "@/lib/types"

export function CaregiverProfileForm({ cg }: { cg: Caregiver }) {
  const [state, action, pending] = useActionState(saveCaregiverProfile, undefined)
  useEffect(() => {
    if (state?.ok) toast.success("Profile saved")
    if (state?.error) toast.error(state.error)
  }, [state])
  return (
    <form action={action} className="grid gap-5">
      <label className="flex items-center justify-between rounded-xl bg-muted p-4">
        <span>
          <span className="block font-semibold text-primary">Accepting bookings</span>
          <span className="text-sm text-muted-foreground">Turn off to pause new requests and dispatches</span>
        </span>
        <Switch name="available" defaultChecked={cg.available} />
      </label>
      <Field label="Headline"><Input name="headline" defaultValue={cg.headline ?? ""} placeholder="Bilingual early childhood educator" maxLength={80} /></Field>
      <Field label="About you"><Textarea name="bio" defaultValue={cg.bio ?? ""} rows={5} maxLength={3000} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Hourly rate (CAD)"><Input name="hourly_rate" type="number" min={15} max={150} step={0.5} defaultValue={cg.hourly_rate_cents / 100} /></Field>
        <Field label="Years of experience"><Input name="years_experience" type="number" min={0} max={60} defaultValue={cg.years_experience} /></Field>
        <Field label="RECE number" hint="College of ECE, if registered"><Input name="rece_number" defaultValue={cg.rece_number ?? ""} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium"><Checkbox name="infant_experience" defaultChecked={cg.infant_experience} /> I have experience caring for infants under 18 months</label>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Languages</legend>
        <div className="flex flex-wrap gap-3">
          {LANGUAGES.map((l) => (
            <label key={l} className="flex items-center gap-1.5 text-sm"><Checkbox name="languages" value={l} defaultChecked={cg.languages.includes(l)} /> {l}</label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Care philosophy</legend>
        <div className="flex flex-wrap gap-3">
          {PHILOSOPHIES.map((p) => (
            <label key={p} className="flex items-center gap-1.5 text-sm"><Checkbox name="philosophies" value={p} defaultChecked={cg.philosophies.includes(p)} /> {p}</label>
          ))}
        </div>
      </fieldset>
      <Field label="Specialties" hint="Comma separated"><Input name="specialties" defaultValue={cg.specialties.join(", ")} placeholder="Toddler language, outdoor play, sleep training" /></Field>
      <Button type="submit" disabled={pending} className="h-11 rounded-full">Save profile</Button>
    </form>
  )
}
