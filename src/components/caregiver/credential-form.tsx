"use client"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/blossom/ui"
import { Uploader } from "@/components/shared/uploader"
import { saveCredential } from "@/app/caregiver/actions"
import { useFormAction } from "@/hooks/use-form-action"
import { CREDENTIAL_TYPES } from "@/lib/constants"

export function CredentialForm() {
  const ref = useRef<HTMLFormElement>(null)
  const [key, setKey] = useState(0)
  const [, action, pending] = useFormAction(saveCredential, () => {
    ref.current?.reset()
    setKey((k) => k + 1)
    toast.success("Submitted for review")
  })
  return (
    <form ref={ref} action={action} className="grid gap-4">
      <Field label="Type">
        <select name="type" className="h-10 rounded-lg border border-input bg-white px-3 text-sm">
          {CREDENTIAL_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </Field>
      <Field label="Name on certificate">
        <Input name="title" placeholder="Red Cross Standard First Aid & CPR-C" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Issuing body"><Input name="issuer" placeholder="Truro Police Service" /></Field>
        <Field label="Reference / certificate #"><Input name="reference" /></Field>
        <Field label="Issued"><Input type="date" name="issued_on" /></Field>
        <Field label="Expires"><Input type="date" name="expires_on" /></Field>
      </div>
      <Field label="Document" hint="PDF or photo. Stored privately and seen only by the Blossom review team.">
        <Uploader key={key} kind="credential_doc" name="document_path" accept="application/pdf,image/jpeg,image/png,image/webp" label="Attach document" />
      </Field>
      <Button type="submit" disabled={pending} className="h-11 rounded-full">Submit for review</Button>
    </form>
  )
}
