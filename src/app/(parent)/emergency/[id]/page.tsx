import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { Radio, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel, PersonAvatar, Pill } from "@/components/blossom/ui"
import { Elapsed } from "@/components/shared/elapsed"
import { LiveRefresh } from "@/components/shared/live-refresh"
import { cancelDispatch } from "@/app/(parent)/actions"
import { requireUser } from "@/lib/auth"
import { advanceDispatch } from "@/lib/dispatch"
import { dateTime, money, SCENARIO_LABEL, time } from "@/lib/format"

const TIER_NAME = ["", "Primary circle", "On-call backup", "Agency safety net", "Open network"]

export const metadata: Metadata = { title: "Emergency request" }

export default async function DispatchPage({ params }: PageProps<"/emergency/[id]">) {
  const { id: dispatchId } = await params
  const { supabase, id } = await requireUser(["parent"])

  // Escalate tiers if their windows have passed (idempotent).
  await advanceDispatch(supabase, dispatchId)
  const [{ data: d }, { data: address }] = await Promise.all([
    supabase.from("dispatches").select("id, scenario, starts_at, ends_at, max_rate_cents, status, current_tier, booking_id, created_at").eq("id", dispatchId).eq("parent_id", id).maybeSingle(),
    supabase.rpc("dispatch_address", { p_dispatch: dispatchId }),
  ])
  if (!d) notFound()
  if (d.status === "matched" && d.booking_id) redirect(`/bookings/${d.booking_id}`)

  const { data: offers } = await supabase
    .from("dispatch_offers")
    .select("id, tier, status, sent_at, responded_at, caregiver:caregivers(hourly_rate_cents, profile:profiles!caregivers_id_fkey(full_name, avatar_url))")
    .eq("dispatch_id", dispatchId)
    .order("tier")
    .order("sent_at")
  type O = { id: string; tier: number; status: string; caregiver: { hourly_rate_cents: number; profile: { full_name: string; avatar_url: string | null } } }
  const list = (offers ?? []) as unknown as O[]
  const live = d.status === "broadcasting"

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <LiveRefresh table="dispatches" filter={`id=eq.${d.id}`} pollMs={live ? 15_000 : undefined} />
      <div className="overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Pill tone="coral" dot>
              {live ? "Broadcasting" : d.status === "cancelled" ? "Cancelled" : "Expired"} • {SCENARIO_LABEL[d.scenario]}
            </Pill>
            <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
              {live ? "Finding care for you now…" : d.status === "cancelled" ? "Dispatch cancelled" : "No one could take this request"}
            </h1>
            <p className="text-primary-foreground/80">
              {dateTime(d.starts_at, { weekday: "long" })} – {time(d.ends_at)} • {address as string | null} • cap {money(d.max_rate_cents)}/hr
            </p>
          </div>
          {live && (
            <div className="rounded-2xl bg-white/10 p-4 text-center">
              <p className="eyebrow text-primary-foreground/70">Elapsed</p>
              <p className="text-3xl font-bold">
                <Elapsed since={d.created_at} />
              </p>
            </div>
          )}
        </div>
        {live && (
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[1, 2, 3, 4].map((t) => (
              <div key={t} className={`rounded-xl p-3 text-sm ${t <= d.current_tier ? "bg-coral text-coral-foreground" : "bg-white/10 text-primary-foreground/60"}`}>
                <p className="font-bold">Tier {t}</p>
                <p className="text-xs">{TIER_NAME[t]}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <Panel>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-primary">
          <Radio className="size-5 text-rust" /> Caregivers alerted ({list.length})
        </h2>
        {list.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Nobody could be alerted. There may be no verified caregivers within 60 km at or below your rate cap right now. Try a higher cap, or add people to your circle.{" "}
            <Link href="/circle" className="font-semibold text-primary underline">Review your circle</Link>
          </p>
        )}
        <ul className="divide-y divide-border">
          {list.map((o) => (
            <li key={o.id} className="flex items-center gap-3 py-3">
              <PersonAvatar name={o.caregiver.profile.full_name} src={o.caregiver.profile.avatar_url} />
              <div className="flex-1">
                <p className="font-semibold text-primary">{o.caregiver.profile.full_name}</p>
                <p className="text-sm text-muted-foreground">
                  Tier {o.tier} • {TIER_NAME[o.tier]} • {money(o.caregiver.hourly_rate_cents)}/hr
                </p>
              </div>
              <Pill tone={o.status === "pending" ? "amber" : o.status === "accepted" ? "green" : "grey"} dot>
                {o.status === "pending" ? "Alerted" : o.status}
              </Pill>
            </li>
          ))}
        </ul>
      </Panel>

      {live && (
        <form action={cancelDispatch.bind(null, d.id)} className="flex justify-end">
          <Button variant="destructive" className="h-10 rounded-full px-5">
            <X /> Cancel request
          </Button>
        </form>
      )}
    </div>
  )
}
