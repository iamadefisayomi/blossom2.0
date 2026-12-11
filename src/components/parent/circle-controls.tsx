"use client"
import { useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { moveCircleMember, removeFromCircle, saveCircleSettings } from "@/app/(parent)/actions"

export function TierSelect({ memberId, tier }: { memberId: string; tier: number }) {
  const [pending, start] = useTransition()
  return (
    <select
      aria-label="Circle tier"
      defaultValue={tier}
      disabled={pending}
      onChange={(e) => start(() => moveCircleMember(memberId, Number(e.target.value)))}
      className="h-9 rounded-full border border-border bg-white px-3 text-sm"
    >
      <option value={1}>Primary</option>
      <option value={2}>On-call backup</option>
      <option value={3}>Agency safety net</option>
    </select>
  )
}

export function RemoveMember({ memberId }: { memberId: string }) {
  const [pending, start] = useTransition()
  return (
    <Button variant="ghost" size="sm" disabled={pending} onClick={() => start(() => removeFromCircle(memberId))}>
      Remove
    </Button>
  )
}

export function GuardrailsForm({ settings }: { settings: { max_rate_cents: number; auto_confirm: boolean; voice_call: boolean; home_address: string | null } }) {
  const [pending, start] = useTransition()
  return (
    <form
      className="space-y-4 text-sm"
      action={(fd) =>
        start(async () => {
          const r = await saveCircleSettings(fd)
          if (r?.error) toast.error(r.error)
          else toast.success("Guardrails saved")
        })
      }
    >
      <label className="flex items-center justify-between gap-3">
        <span>
          <span className="block font-semibold text-primary">Max rate cap</span>
          <span className="text-muted-foreground">Dispatch never offers above this</span>
        </span>
        <span className="flex items-center gap-1 text-lg font-bold text-primary">
          $
          <Input name="max_rate" type="number" min={15} max={100} step={1} defaultValue={settings.max_rate_cents / 100} className="h-10 w-20 text-lg font-bold" />
          /hr
        </span>
      </label>
      <label className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <span>
          <span className="block font-semibold text-primary">Instant auto-confirmation</span>
          <span className="text-muted-foreground">First vetted caregiver to accept is booked</span>
        </span>
        <Switch name="auto_confirm" defaultChecked={settings.auto_confirm} />
      </label>
      <label className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <span>
          <span className="block font-semibold text-primary">Voice call fallback</span>
          <span className="text-muted-foreground">Call me if unfilled after 10 min</span>
        </span>
        <Switch name="voice_call" defaultChecked={settings.voice_call} />
      </label>
      <label className="grid gap-1.5 border-t border-border pt-4">
        <span className="font-semibold text-primary">Home address for dispatch</span>
        <Input name="home_address" defaultValue={settings.home_address ?? ""} placeholder="Street address, Truro" className="h-10" />
      </label>
      <Button type="submit" disabled={pending} className="h-10 w-full rounded-full">
        Save guardrails
      </Button>
    </form>
  )
}
