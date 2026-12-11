import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { BadgeCheck, BookOpen, Languages, MapPin, MessageCircle, MessageSquareHeart, ShieldCheck, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel, PanelTitle, PersonAvatar, Pill } from "@/components/blossom/ui"
import { CircleButton } from "@/components/parent/circle-button"
import { AreaMap } from "@/components/map/area-map"
import { ReviewList } from "@/components/reviews/reviews"
import { BookingForm } from "@/components/parent/booking-form"
import { openConversation } from "@/app/(parent)/actions"
import { requireUser } from "@/lib/auth"
import { ageLabel, date, distanceKm, localToday } from "@/lib/format"
import { CREDENTIAL_LABEL } from "@/lib/constants"
import type { Caregiver, Credential, Review } from "@/lib/types"

export const metadata: Metadata = { title: "Caregiver profile" }

export default async function CaregiverProfilePage({ params }: PageProps<"/caregivers/[id]">) {
  const { id: cgId } = await params
  const { supabase, id, profile } = await requireUser(["parent"])

  const [{ data: cg }, { data: kids }, { data: member }, { data: settings }, { data: reviews }] = await Promise.all([
    supabase
      .from("caregivers")
      .select("*, profile:profiles!caregivers_id_fkey(full_name, avatar_url, neighbourhood, city, lat, lng), credentials(type, title, issuer, status, expires_on, reference)")
      .eq("id", cgId)
      .maybeSingle(),
    supabase.from("children").select("id, first_name, birth_date").eq("parent_id", id).order("birth_date"),
    supabase.from("care_circle_members").select("id, tier").eq("parent_id", id).eq("caregiver_id", cgId).maybeSingle(),
    supabase.from("circle_settings").select("home_address").eq("parent_id", id).maybeSingle(),
    supabase.from("reviews").select("id, rating, body, author_name, created_at").eq("caregiver_id", cgId).order("created_at", { ascending: false }).limit(20),
  ])
  if (!cg) notFound()
  const c = cg as Caregiver & {
    profile: { full_name: string; avatar_url: string | null; neighbourhood: string | null; city: string | null; lat: number | null; lng: number | null }
    credentials: Pick<Credential, "type" | "title" | "issuer" | "status" | "expires_on" | "reference">[]
  }
  const verified = c.credentials.filter((x) => x.status === "verified")
  const spot = c.profile.lat != null && c.profile.lng != null ? { lat: c.profile.lat, lng: c.profile.lng } : null
  const home = profile.neighbourhood && profile.lat != null && profile.lng != null ? { lat: profile.lat, lng: profile.lng } : null
  const km = spot && home ? distanceKm(home, spot) : null
  const message = openConversation.bind(null, c.id)

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        <Panel className="flex flex-col gap-5 sm:flex-row">
          <PersonAvatar name={c.profile.full_name} src={c.profile.avatar_url} className="size-28 rounded-3xl [&>*]:rounded-3xl" />
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold tracking-tight text-primary">{c.profile.full_name}</h1>
              {c.rece_number && <Pill tone="green">ECE #{c.rece_number}</Pill>}
              {c.kind === "agency" && <Pill tone="coral">Licensed agency</Pill>}
            </div>
            {c.headline && <p className="text-lg text-muted-foreground">{c.headline}</p>}
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <Star className="size-4 fill-coral text-coral" /> <b>{Number(c.rating).toFixed(2)}</b>
              <span className="text-muted-foreground">({c.review_count} reviews)</span>•<span>{c.years_experience} yrs experience</span>•
              <span>{c.profile.neighbourhood ?? c.profile.city}</span>
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <CircleButton caregiverId={c.id} inCircle={Boolean(member)} />
              <form action={message}>
                <Button variant="secondary" className="h-10 rounded-full px-4">
                  <MessageCircle /> Message
                </Button>
              </form>
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelTitle icon={<BookOpen />}>About</PanelTitle>
          <p className="leading-7 whitespace-pre-line text-foreground/85">{c.bio || "This caregiver hasn't written a bio yet."}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="eyebrow">Languages</p>
              <p className="mt-1 flex items-center gap-1.5 font-medium"><Languages className="size-4" /> {c.languages.join(", ")}</p>
            </div>
            <div>
              <p className="eyebrow">Philosophy</p>
              <p className="mt-1 font-medium">{c.philosophies.join(", ") || "—"}</p>
            </div>
            <div>
              <p className="eyebrow">Specialties</p>
              <p className="mt-1 font-medium">{[...new Set([...(c.infant_experience ? ["Infants"] : []), ...c.specialties])].join(", ") || "—"}</p>
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelTitle icon={<ShieldCheck />} aside={<Pill tone="green">Reviewed by Blossom</Pill>}>
            Verified credentials
          </PanelTitle>
          {verified.length === 0 && <p className="text-sm text-muted-foreground">No verified credentials yet.</p>}
          <ul className="divide-y divide-border">
            {verified.map((v) => (
              <li key={v.title} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="flex items-center gap-3">
                  <BadgeCheck className="size-5 text-mint-foreground" />
                  <span>
                    <span className="block font-semibold text-primary">{v.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {CREDENTIAL_LABEL[v.type]} {v.issuer ? `• ${v.issuer}` : ""}
                    </span>
                  </span>
                </span>
                <span className="text-sm text-muted-foreground">{v.expires_on ? `Valid until ${date(v.expires_on)}` : "No expiry"}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {spot && (
          <Panel>
            <PanelTitle icon={<MapPin />} aside={km != null && <Pill tone="teal">{km < 1 ? "Under 1 km away" : `About ${Math.round(km)} km away`}</Pill>}>
              Where {c.profile.full_name.split(" ")[0]} is based
            </PanelTitle>
            <AreaMap
              label={`Map showing ${c.profile.neighbourhood ?? "the caregiver's area"}`}
              className="h-64"
              points={[
                { id: c.id, ...spot, label: c.profile.full_name, badge: c.profile.full_name.split(" ")[0], detail: c.profile.neighbourhood ?? undefined, radiusKm: 1.5 },
                ...(home ? [{ id: "home", ...home, label: "Your neighbourhood", detail: profile.neighbourhood ?? undefined, tone: "home" as const }] : []),
              ]}
            />
            <p className="mt-2 text-xs text-muted-foreground">The shaded area is {c.profile.neighbourhood ?? "approximate"}, not a home address.</p>
          </Panel>
        )}

        <Panel>
          <PanelTitle icon={<MessageSquareHeart />}>Reviews from families</PanelTitle>
          <ReviewList reviews={(reviews ?? []) as Review[]} empty="Families can leave a review after a completed session." />
        </Panel>
      </div>

      <aside id="book" className="scroll-mt-24">
        <Panel className="sticky top-24">
          <PanelTitle>Request a booking</PanelTitle>
          <p className="mb-4 text-sm text-muted-foreground">
            {c.profile.full_name.split(" ")[0]} will confirm in the app. You pay after the session, only for the hours of care.
          </p>
          <BookingForm
            caregiverId={c.id}
            rateCents={c.hourly_rate_cents}
            kids={(kids ?? []).map((k) => ({ id: k.id, label: `${k.first_name} (${ageLabel(k.birth_date)})` }))}
            defaultDay={localToday(1)}
            defaultAddress={settings?.home_address ?? ""}
          />
          {(kids ?? []).length === 0 && (
            <Button asChild variant="link" className="mt-2 px-0">
              <Link href="/passport/new">Add a child →</Link>
            </Button>
          )}
        </Panel>
      </aside>
    </div>
  )
}
