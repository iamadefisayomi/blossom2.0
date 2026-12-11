import type { Metadata } from "next"
import Link from "next/link"
import { BadgeCheck, EyeOff, Search, Star, Users } from "lucide-react"
import { Input } from "@/components/ui/input"
import { EmptyState, PageHeader, Panel, PersonAvatar, Pill, Stat } from "@/components/blossom/ui"
import { AreaMap } from "@/components/map/area-map"
import { requireUser } from "@/lib/auth"
import { CREDENTIAL_LABEL } from "@/lib/constants"
import { isoDateFromNow, money } from "@/lib/format"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Caregiver directory" }

type Row = {
  id: string
  kind: string
  hourly_rate_cents: number
  rating: number
  review_count: number
  available: boolean
  rece_number: string | null
  profile: { full_name: string; avatar_url: string | null; neighbourhood: string | null; lat: number | null; lng: number | null } | null
  credentials: { type: string; status: string; expires_on: string | null }[]
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "visible", label: "Visible to families" },
  { key: "hidden", label: "Not visible yet" },
  { key: "agency", label: "Agencies" },
] as const

export default async function OpsCaregivers({ searchParams }: PageProps<"/ops/caregivers">) {
  const { supabase } = await requireUser(["ops_admin"])
  const sp = await searchParams
  const filter = typeof sp.f === "string" ? sp.f : "all"
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : ""
  const today = isoDateFromNow(0)

  const { data } = await supabase
    .from("caregivers")
    .select("id, kind, hourly_rate_cents, rating, review_count, available, rece_number, profile:profiles!caregivers_id_fkey(full_name, avatar_url, neighbourhood, lat, lng), credentials(type, status, expires_on)")
    .order("created_at", { ascending: false })
    .limit(500)
  const all = ((data ?? []) as unknown as Row[]).map((c) => {
    const ok = (types: string[]) => c.credentials.some((x) => types.includes(x.type) && x.status === "verified" && (!x.expires_on || x.expires_on >= today))
    return { ...c, vetted: ok(["vsc"]) && ok(["first_aid", "cpr"]), pending: c.credentials.filter((x) => x.status === "pending").length }
  })
  const rows = all
    .filter((c) => (filter === "visible" ? c.vetted : filter === "hidden" ? !c.vetted : filter === "agency" ? c.kind === "agency" : true))
    .filter((c) => !q || (c.profile?.full_name ?? "").toLowerCase().includes(q) || (c.profile?.neighbourhood ?? "").toLowerCase().includes(q))

  return (
    <div className="space-y-6">
      <PageHeader title="Caregiver directory" description="Everyone on the platform, with their verification status at a glance." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat tone="teal" label="Caregivers" value={all.length} icon={<Users />} />
        <Stat tone="green" label="Visible to families" value={all.filter((c) => c.vetted).length} icon={<BadgeCheck />} progress={all.length ? (all.filter((c) => c.vetted).length / all.length) * 100 : 0} />
        <Stat tone="coral" label="Awaiting documents or review" value={all.filter((c) => !c.vetted).length} icon={<EyeOff />} />
      </div>

      <Panel>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <nav className="flex flex-wrap gap-1 rounded-3xl bg-secondary/70 p-1">
            {FILTERS.map((f) => (
              <Link
                key={f.key}
                href={{ pathname: "/ops/caregivers", query: { f: f.key, ...(q ? { q } : {}) } }}
                className={cn("rounded-full px-4 py-1.5 text-sm font-medium transition-all", filter === f.key ? "bg-gradient-brand text-white shadow" : "text-foreground/75 hover:text-primary")}
              >
                {f.label}
              </Link>
            ))}
          </nav>
          <form className="relative w-full max-w-xs">
            <input type="hidden" name="f" value={filter} />
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" aria-label="Search caregivers" defaultValue={q} placeholder="Search name or neighbourhood" className="h-10 rounded-full pl-9" />
          </form>
        </div>

        <AreaMap
          className="mb-5 h-72"
          label="Map of caregivers by neighbourhood"
          points={rows.flatMap((c) => (c.profile?.lat == null || c.profile.lng == null ? [] : [{ id: c.id, lat: c.profile.lat, lng: c.profile.lng, label: c.profile.full_name, badge: c.profile.full_name.split(" ")[0], detail: `${c.profile.neighbourhood ?? ""} · ${c.vetted ? "Visible" : "Hidden"}`, tone: c.vetted ? ("care" as const) : ("muted" as const) }]))}
        />
        {rows.length === 0 ? (
          <EmptyState icon={<Users />} title="No caregivers match">Try another filter or search.</EmptyState>
        ) : (
          <div className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((c) => (
              <div key={c.id} className={cn("lift rounded-2xl p-4 ring-1", c.vetted ? "bg-white ring-black/5" : "bg-peach/25 ring-peach")}>
                <div className="flex items-start gap-3">
                  <PersonAvatar name={c.profile?.full_name ?? "Caregiver"} src={c.profile?.avatar_url} className="size-12" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-primary">{c.profile?.full_name ?? "Unnamed"}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.profile?.neighbourhood ?? "No location"} · {c.kind === "agency" ? "Agency" : "Independent"} · {money(c.hourly_rate_cents)}/h
                    </p>
                  </div>
                  {c.vetted ? <Pill tone="teal" dot>Visible</Pill> : <Pill tone="amber" dot>Hidden</Pill>}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.credentials.length === 0 && <span className="text-xs text-muted-foreground">No documents uploaded</span>}
                  {c.credentials.map((x, i) => (
                    <Pill key={i} tone={x.status === "verified" ? "green" : x.status === "pending" ? "amber" : x.status === "flagged" || x.status === "rejected" ? "red" : "grey"}>
                      {CREDENTIAL_LABEL[x.type as keyof typeof CREDENTIAL_LABEL] ?? x.type}
                    </Pill>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Star className="size-3.5 fill-sun text-sun" /> {Number(c.rating).toFixed(2)} ({c.review_count})</span>
                  {c.pending > 0 ? (
                    <Link href={{ pathname: "/ops", query: { queue: "pending", q: c.profile?.full_name ?? "" } }} className="font-semibold text-rust hover:underline">
                      Review {c.pending} pending →
                    </Link>
                  ) : (
                    <span>{c.available ? "Accepting bookings" : "Paused"}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}
