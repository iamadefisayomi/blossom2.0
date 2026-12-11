"use client"
import { useActionState } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field } from "@/components/blossom/ui"
import { Uploader } from "@/components/shared/uploader"
import { saveChild } from "@/app/(parent)/actions"
import { fileUrl } from "@/lib/files"
import type { Child } from "@/lib/types"

export function ChildForm({ child }: { child?: Child }) {
  const [state, action, pending] = useActionState(saveChild, undefined)
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="id" value={child?.id ?? ""} />
      {child && (
        <Field label="Photo" hint="Stored privately. Only caregivers with an active passport share can see it.">
          <Uploader kind="child_photo" refs={{ child_id: child.id }} name="photo_path" defaultPath={child.photo_path} previewUrl={fileUrl(child.photo_path)} />
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="First name">
          <Input name="first_name" defaultValue={child?.first_name} required />
        </Field>
        <Field label="Last name">
          <Input name="last_name" defaultValue={child?.last_name ?? ""} />
        </Field>
        <Field label="Birth date">
          <Input type="date" name="birth_date" defaultValue={child?.birth_date} required />
        </Field>
      </div>
      <div className="grid gap-3 rounded-xl bg-destructive/5 p-4">
        <Field label="Allergies">
          <Textarea name="allergies" defaultValue={child?.allergies ?? ""} placeholder="e.g. Severe peanut allergy. EpiPen in the kitchen drawer." rows={2} />
        </Field>
        <label className="flex items-center gap-2 text-sm font-medium text-destructive">
          <Checkbox name="allergy_severe" defaultChecked={child?.allergy_severe} /> Anaphylaxis risk: show as a severe alert
        </label>
      </div>
      <Field label="Medical notes">
        <Textarea name="medical_notes" defaultValue={child?.medical_notes ?? ""} rows={2} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sleep & nap routine">
          <Textarea name="sleep_routine" defaultValue={child?.sleep_routine ?? ""} placeholder="Nap 1:00–2:30 PM, white noise on 'rain'" rows={3} />
        </Field>
        <Field label="Comfort items">
          <Textarea name="comfort_items" defaultValue={child?.comfort_items ?? ""} placeholder="Blue knitted bunny" rows={3} />
        </Field>
        <Field label="Feeding">
          <Textarea name="feeding_notes" defaultValue={child?.feeding_notes ?? ""} placeholder="Oat milk preferred; 180 ml bottle at 10:00" rows={3} />
        </Field>
        <Field label="Household focus & limits">
          <Textarea name="household_rules" defaultValue={child?.household_rules ?? ""} placeholder="No screens. Outdoor time encouraged." rows={3} />
        </Field>
      </div>
      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={pending} className="h-11 rounded-full">
        {pending ? "Saving…" : child ? "Save passport" : "Add child"}
      </Button>
    </form>
  )
}
