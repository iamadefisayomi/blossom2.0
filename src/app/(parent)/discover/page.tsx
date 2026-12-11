import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BadgeCheck, CircleCheck, Languages, MapPin, Scale, ShieldCheck, SlidersHorizontal, Star, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, PageHeader, Panel, PersonAvatar, Pill } from "@/components/blossom/ui"
import { AreaMap } from "@/components/map/area-map"
import { CircleButton } from "@/components/parent/circle-button"
import { requireUser } from "@/lib/auth"
import { ageBracket, ageLabel } from "@/lib/format"
import { LANGUAGES, MATCH_RADIUS_KM, PHILOSOPHIES } from "@/lib/constants"
import { rankCaregivers, type MatchCandidate } from "@/lib/matching"
import type { MapPoint } from "@/lib/map"
import type { Child } from "@/lib/types"

export const metadata: Metadata = { title: "Discover care" }

const selectCls = "h-11 min-w-0 flex-1 rounded-full border border-border bg-white px-4 text-sm font-medium text-primary sm:flex-none"

export default async function DiscoverPage({ searchParams }: PageProps<"/discover">) {
  const { supabase, id, profile } = await requireUser(["parent"])
  const sp = await searchParams
  const lang = typeof sp.lang === "string" ? sp.lang : ""
  const philosophy = typeof sp.philosophy === "string" ? sp.philosophy : ""
  const max = typeof sp.max === "string" && Number(sp.max) > 0 ? Number(sp.max) : null

  const [{ data: children }, { data: circle }, { data: caregivers }] = await Promise.all([
    supabase.from("children").select("id, first_name, birth_date").eq("parent_id", id).order("birth_date"),
    supabase.from("care_circle_members").select("caregiver_id").eq("parent_id", id),
    supabase
      .from("caregivers")
      .select("*, profile:profiles!caregivers_id_fkey(full_name, avatar_url, neighbourhood, lat, lng), credentials(type, title, issuer, status, expires_on)")
      .eq("available", true)
      .limit(200),
  ])

  const kids = (children ?? []) as Pick<Child, "id" | "first_name" | "birth_date">[]
  const home = profile.neighbourhood && profile.lat != null && profile.lng != null ? { lat: profile.lat, lng: profile.lng } : null
  const matches = rankCaregivers((caregivers ?? []) as unknown as MatchCandidate[], {
    home,
    childBirthDates: kids.map((k) => k.birth_date),
    languages: lang ? [lang] : [],
    philosophy: philosophy || null,
    maxRateCents: max ? max * 100 : null,
    circleIds: new Set((circle ?? []).map((c) => c.caregiver_id)),
  })
  const hasInfant = kids.some((k) => ageBracket(k.birth_date) === "Infant")
  const filtered = Boolean(lang || philosophy || max)

  const points: MapPoint[] = matches.flatMap(({ caregiver: c, distanceKm }) =>
    c.profile.lat == null || c.profile.lng == null
      ? []
      : [{
          id: c.id,
          lat: c.profile.lat,
          lng: c.profile.lng,
          label: c.profile.full_name,
          badge: `$${Math.round(c.hourly_rate_cents / 100)}`,
          detail: [c.profile.neighbourhood, distanceKm != null && `${distanceKm} km away`].filter(Boolean).join(" · "),
          href: `/caregivers/${c.id}`,
        }],
  )
  if (home) points.push({ id: "home", ...home, label: "Your neighbourhood", detail: profile.neighbourhood ?? undefined, tone: "home", radiusKm: 1 })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find care near you"
        description={
          <>
            {profile.neighbourhood ? <>Near <b className="text-primary">{profile.neighbourhood}, {profile.city}</b></> : "Set your neighbourhood to see who's close"}
            {" · "}
            <Link href="/settings" className="font-semibold text-rust hover:underline">{profile.neighbourhood ? "Change" : "Set it now"}</Link>
            <span className="mt-1 block">
              {kids.length ? `For ${kids.map((k) => `${k.first_name} (${ageLabel(k.birth_date)})`).join(", ")}` : <Link href="/passport/new" className="font-semibold text-rust hover:underline">Add your children for better matches</Link>}
            </span>
          </>
        }
        actions={
          <Button asChild className="h-11 rounded-full bg-gradient-sunset px-5 font-semibold text-white">
            <Link href="/emergency"><Zap /> Need care today?</Link>
          </Button>
        }
      />

      <form className="flex flex-wrap items-center gap-2" aria-label="Filter caregivers">
        <select name="lang" defaultValue={lang} className={selectCls} aria-label="Language">
          <option value="">Any language</option>
          {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select name="philosophy" defaultValue={philosophy} className={selectCls} aria-label="Care style">
          <option value="">Any care style</option>
          {PHILOSOPHIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select name="max" defaultValue={max ?? ""} className={selectCls} aria-label="Maximum rate">
          <option value="">Any rate</option>
          {[22, 25, 28, 30, 35, 40].map((r) => <option key={r} value={r}>Up to ${r}/hr</option>)}
        </select>
        <Button type="submit" className="h-11 rounded-full px-5"><SlidersHorizontal /> Apply</Button>
        {filtered && <Link href="/discover" className="px-2 text-sm font-semibold text-rust hover:underline">Clear</Link>}
      </form>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="order-2 min-w-0 space-y-4 lg:order-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
            <span><b className="text-primary">{matches.length} verified caregiver{matches.length === 1 ? "" : "s"}</b>{home && ` within ${MATCH_RADIUS_KM} km or in your circle`}</span>
            <Pill tone="green"><CircleCheck className="size-3.5" /> Police check</Pill>
            <Pill tone="green"><CircleCheck className="size-3.5" /> First aid / CPR</Pill>
            {hasInfant && <Pill tone="green"><CircleCheck className="size-3.5" /> Infant experience</Pill>}
          </div>

          {matches.length === 0 && (
            <EmptyState icon={<MapPin />} title={filtered ? "No one matches those filters" : "No caregivers near you yet"} action={filtered ? <Link href="/discover" className="font-semibold text-rust hover:underline">Clear filters</Link> : undefined}>
              {filtered
                ? "Try a higher rate or any language."
                : `We only show verified caregivers within ${MATCH_RADIUS_KM} km${hasInfant ? " who have infant experience" : ""}. New ones appear here as soon as they pass their checks.`}
            </EmptyState>
          )}

          {matches.map(({ caregiver: cg, score, distanceKm, inCircle }) => (
            <article key={cg.id} className="lift relative rounded-3xl bg-white p-4 ring-1 ring-black/[0.06] sm:p-5">
              <div className="flex gap-4">
                <PersonAvatar name={cg.profile.full_name} src={cg.profile.avatar_url} className="size-16 rounded-2xl sm:size-24 [&>*]:rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg leading-tight font-semibold text-primary">
                        {/* The whole card opens the profile; buttons sit above it. */}
                        <Link href={`/caregivers/${cg.id}`} className="after:absolute after:inset-0 after:rounded-3xl">{cg.profile.full_name}</Link>
                      </h2>
                      {cg.headline && <p className="truncate text-sm text-muted-foreground">{cg.headline}</p>}
                    </div>
                    <p className="shrink-0 text-right leading-none"><span className="text-2xl font-bold text-primary">${(cg.hourly_rate_cents / 100).toFixed(cg.hourly_rate_cents % 100 ? 2 : 0)}</span><span className="text-xs text-muted-foreground">/hr</span></p>
                  </div>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><Star className="size-4 fill-sun text-sun" /> {cg.review_count ? <><b className="text-foreground">{Number(cg.rating).toFixed(1)}</b> ({cg.review_count})</> : "New"}</span>
                    <span className="flex items-center gap-1"><MapPin className="size-4 text-coral" /> {cg.profile.neighbourhood ?? "Nearby"}{distanceKm != null && ` · ${distanceKm} km`}</span>
                    {cg.languages.length > 1 && <span className="flex items-center gap-1"><Languages className="size-4 text-lilac" /> {cg.languages.join(", ")}</span>}
                  </p>
                </div>
              </div>
              {cg.bio && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-foreground/80">{cg.bio}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Pill tone="dark">{score}% match</Pill>
                {inCircle && <Pill tone="coral">In your circle</Pill>}
                {cg.kind === "agency" && <Pill tone="lilac">Agency</Pill>}
                {cg.rece_number && <Pill tone="teal"><BadgeCheck className="size-3.5" /> Early childhood educator</Pill>}
                {cg.repeat_families > 0 && <Pill>{cg.repeat_families} repeat families</Pill>}
                <span className="relative z-10 ml-auto flex flex-wrap gap-2 pt-2 sm:pt-0">
                  <CircleButton caregiverId={cg.id} inCircle={inCircle} />
                  <Button asChild className="h-10 rounded-full bg-coral px-5 font-semibold text-coral-foreground hover:bg-coral/90">
                    <Link href={`/caregivers/${cg.id}#book`}>Book <ArrowRight /></Link>
                  </Button>
                </span>
              </div>
            </article>
          ))}
        </div>

        <aside className="order-1 space-y-5 lg:order-2">
          <div className="lg:sticky lg:top-24">
            <AreaMap points={points} label="Map of caregivers near you" className="h-64 rounded-3xl lg:h-[440px]" />
            <p className="mt-2 text-xs text-muted-foreground">Pins show neighbourhoods, never home addresses.</p>
            <Panel className="mt-5 hidden lg:block">
              <h2 className="flex items-center gap-2 font-semibold text-primary"><Scale className="size-4 text-rust" /> How matching works</h2>
              <ol className="mt-3 space-y-3 text-sm text-muted-foreground">
                <li><b className="text-primary">Safety first.</b> A current police check and first aid, both reviewed by a person. Infants only go to caregivers with infant experience.</li>
                <li><b className="text-primary">Then fit.</b> Distance, language, care style, ratings and repeat families set the order.</li>
              </ol>
              <Link href="/legal/safety" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-rust hover:underline"><ShieldCheck className="size-4" /> Our safety checks</Link>
            </Panel>
          </div>
        </aside>
      </div>
    </div>
  )
}
