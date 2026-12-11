"use client"
import { useActionState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { saveContact } from "@/app/(parent)/actions"

export function ContactForm() {
  const [state, action, pending] = useActionState(saveContact, undefined)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state?.ok) form.current?.reset()
  }, [state])
  return (
    <form ref={form} action={action} className="grid gap-3 rounded-xl bg-muted p-4 sm:grid-cols-2">
      <Input name="name" aria-label="Name" placeholder="Name" required className="bg-white" />
      <Input name="relation" aria-label="Relationship" placeholder="Relationship (Father, Pediatrician…)" required className="bg-white" />
      <Input name="phone" aria-label="Phone" placeholder="Phone" type="tel" className="bg-white" />
      <Input name="note" aria-label="Note" placeholder="Note (e.g. downtown office, 30 min away)" className="bg-white" />
      <label className="flex items-center gap-2 text-sm"><Checkbox name="authorized_pickup" /> Authorized for pickup</label>
      <label className="flex items-center gap-2 text-sm"><Checkbox name="escalation" defaultChecked /> Emergency escalation contact</label>
      {state?.error && <p className="text-sm text-destructive sm:col-span-2">{state.error}</p>}
      <Button type="submit" disabled={pending} className="h-10 rounded-full sm:col-span-2">
        Add contact
      </Button>
    </form>
  )
}
