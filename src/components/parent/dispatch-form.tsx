"use client"
import { useActionState, useState } from "react"
import { DollarSign, ShieldCheck, Zap } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { startDispatch } from "@/app/(parent)/actions"
import { cn } from "@/lib/utils"

const SCENARIOS = [
  { value: "snow_day", label: "Snow day / closure", emoji: "❄️" },
  { value: "work_emergency", label: "Work emergency", emoji: "🚨" },
  { value: "caregiver_sick", label: "Caregiver sickness", emoji: "🤒" },
  { value: "extended", label: "Extended / late", emoji: "🕒" },
]

export function DispatchForm({
  kids,
  tiers,
  today,
  address,
  maxRate,
}: {
  kids: { id: string; label: string }[]
  tiers: { tier: number; names: string[] }[]
  today: string
  address: string
  maxRate: number
}) {
  const [state, action, pending] = useActionState(startDispatch, undefined)
  const [scenario, setScenario] = useState("snow_day")
  const [selected, setSelected] = useState<string[]>(kids.map((k) => k.id))
  const total = tiers.reduce((n, t) => n + t.names.length, 0)

  return (
    <form action={action} className="space-y-6">
      <fieldset>
        <legend className="eyebrow mb-3 flex w-full justify-between">
          What happened?
        </legend>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {SCENARIOS.map((s) => (
            <label
              key={s.value}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 p-4 text-center text-sm font-medium transition-colors",
                scenario === s.value ? "border-rust bg-peach/40 text-primary" : "border-border bg-muted hover:border-rust/40",
              )}
            >
              <input type="radio" name="scenario" value={s.value} checked={scenario === s.value} onChange={() => setScenario(s.value)} className="sr-only" />
              <span className="text-2xl" aria-hidden>{s.emoji}</span>
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 rounded-xl bg-muted p-5 md:grid-cols-2">
        <div>
          <p className="eyebrow mb-2">Children needing care</p>
          <div className="flex flex-wrap gap-2">
            {kids.map((k) => {
              const on = selected.includes(k.id)
              return (
                <label key={k.id} className={cn("cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium", on ? "bg-white text-primary shadow-sm ring-1 ring-primary/20" : "bg-transparent text-muted-foreground ring-1 ring-border")}>
                  <input
                    type="checkbox"
                    name="children"
                    value={k.id}
                    checked={on}
                    onChange={() => setSelected((s) => (on ? s.filter((x) => x !== k.id) : [...s, k.id]))}
                    className="sr-only"
                  />
                  {on ? "✓ " : ""}
                  {k.label}
                </label>
              )
            })}
            {kids.length === 0 && <p className="text-sm text-muted-foreground">Add your children in the Child Passport first.</p>}
          </div>
        </div>
        <div className="grid gap-2">
          <p className="eyebrow">Time window & location</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.3fr_1fr_1fr] [&>:first-child]:col-span-2 sm:[&>:first-child]:col-span-1">
            <Input type="date" name="day" defaultValue={today} min={today} required className="bg-white" aria-label="Date" />
            <Input type="time" name="start" defaultValue="08:00" required className="bg-white" aria-label="Start" />
            <Input type="time" name="end" defaultValue="16:30" required className="bg-white" aria-label="End" />
          </div>
          <Input name="address" defaultValue={address} placeholder="Care address" required className="bg-white" aria-label="Address" />
        </div>
      </div>

      <div>
        <p className="eyebrow mb-2 flex justify-between">
          Who we ask, in order
        </p>
        <ol className="divide-y divide-border rounded-xl ring-1 ring-border">
          {tiers.map((t) => (
            <li key={t.tier} className="flex gap-3 p-4">
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white", t.tier === 2 ? "bg-coral" : "bg-primary")}>{t.tier}</span>
              <div className="flex-1 text-sm">
                <p className="font-semibold text-primary">
                  {t.tier === 1 ? "Primary circle" : t.tier === 2 ? "On-call standby" : "Agency backup fleet"}
                  {t.names.length > 0 && <span className="font-normal"> ({t.names.join(", ")})</span>}
                </p>
                <p className="text-muted-foreground">
                  {t.names.length === 0 ? "Nobody in this tier, so it is skipped." : t.tier === 1 ? "Asked straight away. The first to accept is booked." : "Asked if the group above doesn't answer."}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-muted p-4">
        <DollarSign className="size-5 text-primary" />
        <div className="flex-1 text-sm">
          <p className="font-semibold text-primary">Budget cap</p>
          <p className="text-muted-foreground">Caregivers above this rate are never offered the request.</p>
        </div>
        <label className="flex items-center gap-1 font-bold text-primary">
          $<Input name="max_rate" type="number" min={15} max={100} defaultValue={maxRate} className="h-10 w-20 bg-white font-bold" />
          /hr
        </label>
      </div>

      <p className="flex items-start gap-3 rounded-xl p-4 text-sm ring-1 ring-border">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
        <span>
          <b>Child Passport attached.</b> The matched caregiver sees routines, allergies and emergency contacts only after the doorstep PIN handoff, and access
          expires automatically.
        </span>
      </p>

      {state?.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col items-end gap-2">
        <Button type="submit" disabled={pending || selected.length === 0} className="h-12 w-full rounded-full bg-rust text-base font-semibold text-white hover:bg-rust/90 md:w-auto md:px-8">
          <Zap /> {pending ? "Sending…" : total ? `Ask ${total} caregiver${total === 1 ? "" : "s"} and the local network` : "Ask caregivers near me"}
        </Button>
        <p className="text-xs text-muted-foreground">You can cancel until someone accepts.</p>
      </div>
    </form>
  )
}
