"use client"
import { useActionState, useEffect, useRef, useState } from "react"
import { Check, Eye, EyeOff, KeyRound, Loader2, LogOut, MapPin, Phone, Save, User } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/blossom/ui"
import { Uploader } from "@/components/shared/uploader"
import { changePassword, saveSettings, signOutEverywhere } from "@/app/actions/settings"
import { CITIES } from "@/lib/constants"
import { fileUrl } from "@/lib/files"
import { cn } from "@/lib/utils"

const inputCls = "h-11 rounded-xl bg-white"

function IconInput({ icon: Icon, ...props }: React.ComponentProps<typeof Input> & { icon: typeof User }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input {...props} className={cn(inputCls, "pl-10", props.className)} />
    </div>
  )
}

/** Toast once per result object, not on every render. */
function useResultToast(state: { ok?: boolean; error?: string } | undefined, okMessage: string, onOk?: () => void) {
  const last = useRef<unknown>(undefined)
  useEffect(() => {
    if (!state || state === last.current) return
    last.current = state
    if (state.error) toast.error(state.error)
    if (state.ok) {
      toast.success(okMessage)
      onOk?.()
    }
  }, [state, okMessage, onOk])
}

export function ProfileForm({
  profile,
  phone,
}: {
  profile: { full_name: string; neighbourhood: string | null; avatar_url: string | null }
  phone: string | null
}) {
  const [state, action, pending] = useActionState(saveSettings, undefined)
  const [dirty, setDirty] = useState(false)
  useResultToast(state, "Profile saved")

  return (
    <form action={action} onChange={() => setDirty(true)} className="grid gap-5">
      <Field label="Profile photo" hint="A clear, friendly photo helps families and caregivers recognise you. JPG, PNG or WebP, up to 10 MB.">
        <Uploader kind="avatar" name="avatar_url" defaultPath={profile.avatar_url} previewUrl={fileUrl(profile.avatar_url)} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name">
          <IconInput icon={User} name="full_name" defaultValue={profile.full_name} required maxLength={120} autoComplete="name" />
        </Field>
        <Field label="Phone" hint="Only shared with people you have a booking with.">
          <IconInput icon={Phone} name="phone" type="tel" defaultValue={phone ?? ""} autoComplete="tel" placeholder="902-555-0100" />
        </Field>
      </div>
      <Field label="Neighbourhood" hint="Used to measure distance in matching. We never show your exact address.">
        <div className="relative">
          <MapPin className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <select name="neighbourhood" defaultValue={profile.neighbourhood ?? ""} className="h-11 w-full appearance-none rounded-xl border border-input bg-white pr-3 pl-10 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
            <option value="">Select your neighbourhood…</option>
            {CITIES.map((c) => (
              <optgroup key={c.city} label={`${c.city}, ${c.province}`}>
                {c.places.map((n) => (
                  <option key={n.name} value={n.name}>{n.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </Field>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
        {state?.ok && !dirty && (
          <span className="flex animate-fade-in items-center gap-1 text-sm font-medium text-teal">
            <Check className="size-4" /> All changes saved
          </span>
        )}
        <Button type="submit" disabled={pending} className="h-11 rounded-full px-6" onClick={() => setDirty(false)}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />}
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  )
}

function Secret({ name, label, autoComplete }: { name: string; label: string; autoComplete: string }) {
  const [show, setShow] = useState(false)
  return (
    <Field label={label}>
      <div className="relative">
        <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required maxLength={72} className={cn(inputCls, "pr-11 pl-10")} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-primary">
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </Field>
  )
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined)
  const form = useRef<HTMLFormElement>(null)
  useResultToast(state, "Password updated", () => form.current?.reset())
  return (
    <form ref={form} action={action} className="grid gap-4">
      <Secret name="current" label="Current password" autoComplete="current-password" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Secret name="password" label="New password" autoComplete="new-password" />
        <Secret name="confirm" label="Confirm new password" autoComplete="new-password" />
      </div>
      <p className="text-xs text-muted-foreground">At least 8 characters. A short phrase is easier to remember and harder to guess.</p>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending} variant="secondary" className="h-11 rounded-full px-6">
          {pending ? <Loader2 className="animate-spin" /> : <KeyRound />}
          {pending ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  )
}

export function SignOutEverywhere() {
  const [pending, setPending] = useState(false)
  return (
    <form action={signOutEverywhere} onSubmit={() => setPending(true)}>
      <Button type="submit" variant="outline" disabled={pending} className="h-11 rounded-full border-berry/30 px-5 text-berry hover:bg-berry-soft hover:text-berry">
        {pending ? <Loader2 className="animate-spin" /> : <LogOut />} Sign out of all devices
      </Button>
    </form>
  )
}
