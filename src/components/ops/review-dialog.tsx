"use client"
import { useState } from "react"
import { Check, Eye, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field } from "@/components/blossom/ui"
import { reviewCredential } from "@/app/ops/actions"
import { useFormAction } from "@/hooks/use-form-action"

export function ReviewDialog({ credential, docUrl }: { credential: { id: string; title: string; caregiver: string; status: string }; docUrl?: string }) {
  const [open, setOpen] = useState(false)
  const [, action, pending] = useFormAction(reviewCredential, () => {
    toast.success("Review saved")
    setOpen(false)
  })
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="rounded-full" variant={credential.status === "pending" ? "default" : "secondary"}>
          {credential.status === "pending" ? "Review" : "Audit"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{credential.title}</DialogTitle>
          <DialogDescription>{credential.caregiver}</DialogDescription>
        </DialogHeader>
        {docUrl ? (
          <Button asChild variant="secondary" className="rounded-full">
            <a href={docUrl} target="_blank" rel="noreferrer"><Eye /> Open document</a>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">No document attached.</p>
        )}
        <form action={action} className="grid gap-4">
          <input type="hidden" name="id" value={credential.id} />
          <Field label="Note to caregiver"><Textarea name="note" rows={2} placeholder="Optional" /></Field>
          <Field label="Risk score (0 – 1)"><Input name="risk" type="number" step="0.01" min={0} max={1} defaultValue="0.02" /></Field>
          <div className="flex flex-wrap gap-2">
            <Button name="status" value="verified" disabled={pending} className="rounded-full"><Check /> Verify</Button>
            <Button name="status" value="renewal_sent" variant="secondary" disabled={pending} className="rounded-full">Request renewal</Button>
            <Button name="status" value="flagged" variant="secondary" disabled={pending} className="rounded-full">Flag</Button>
            <Button name="status" value="rejected" variant="destructive" disabled={pending} className="rounded-full"><X /> Reject</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
