import type { Metadata } from "next"
import Link from "next/link"
import { Panel, Pill } from "@/components/blossom/ui"
import { AreaMap } from "@/components/map/area-map"
import { DispatchForm } from "@/components/parent/dispatch-form"
import { MATCH_RADIUS_KM } from "@/lib/constants"
import { requireUser } from "@/lib/auth"
import { ageLabel, localToday } from "@/lib/format"

export const metadata: Metadata = { title: "Emergency care" }

export default async function EmergencyPage() {
  const { supabase, id, profile } = await requireUser(["parent"])
  const [{ data: kids }, { data: members }, { data: settings }] = await Promise.all([
    supabase.from("children").select("id, first_name, birth_date").eq("parent_id", id).order("birth_date"),
    supabase.from("care_circle_members").select("tier, caregiver:caregivers(id, profile:profiles!caregivers_id_fkey(full_name, neighbourhood, lat, lng))").eq("parent_id", id).order("priority"),
    supabase.from("circle_settings").select("max_rate_cents, home_address").eq("parent_id", id).maybeSingle(),
  ])
  const tiers = [1, 2, 3].map((tier) => ({
    tier,
    names: (members ?? [])
      .filter((m) => m.tier === tier)
      .map((m) => (m.caregiver as unknown as { profile: { full_name: string } }).profile.full_name),
  }))

  const circle = (members ?? []).map((m) => (m.caregiver as unknown as { id: string; profile: { full_name: string; neighbourhood: string | null; lat: number | null; lng: number | null } }))
  const home = profile.neighbourhood && profile.lat != null && profile.lng != null ? { lat: profile.lat, lng: profile.lng } : null

  return (
    <div className="mx-auto max-w-4xl">
      <Panel className="p-6 md:p-8">
        <div className="mb-6 space-y-2 border-b border-border pb-6">
          <div className="flex flex-wrap gap-2">
            <Pill tone="coral" dot>Fast help</Pill>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary md:text-3xl">Get emergency care</h1>
          <p className="text-muted-foreground">One request goes to the people you trust first, then to verified caregivers nearby.</p>
        </div>
        {home ? (
          <div className="mb-6">
            <AreaMap
              label="Map of your Care Circle and the emergency alert area"
              className="h-56"
              zoom={12}
              points={[
                ...circle.flatMap((c) => (c.profile.lat == null || c.profile.lng == null ? [] : [{ id: c.id, lat: c.profile.lat, lng: c.profile.lng, label: c.profile.full_name, badge: c.profile.full_name.split(" ")[0], detail: c.profile.neighbourhood ?? undefined }])),
                { id: "home", ...home, label: "Your neighbourhood", detail: profile.neighbourhood ?? undefined, tone: "home" as const, radiusKm: 3 },
              ]}
            />
            <p className="mt-2 text-xs text-muted-foreground">Your circle is asked first. If no one can come, we ask verified caregivers within {MATCH_RADIUS_KM} km.</p>
          </div>
        ) : (
          <p className="mb-6 rounded-2xl bg-sun-soft p-4 text-sm text-[#8a5300]">
            <Link href="/settings" className="font-semibold underline">Set your neighbourhood</Link> first, so we only alert caregivers who can reach you.
          </p>
        )}
        <DispatchForm
          kids={(kids ?? []).map((k) => ({ id: k.id, label: `${k.first_name} (${ageLabel(k.birth_date)})` }))}
          tiers={tiers}
          today={localToday()}
          address={settings?.home_address ?? ""}
          maxRate={(settings?.max_rate_cents ?? 3500) / 100}
        />
      </Panel>
    </div>
  )
}
