import type { Metadata } from "next"
import Link from "next/link"
import { AlertTriangle, BadgeCheck, CalendarClock, DollarSign, Siren, Star, Timer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DateTile, EmptyState, PageHeader, Panel, PanelTitle, Pill, Stat, STATUS_TONE } from "@/components/blossom/ui"
import { OfferActions, RequestActions } from "@/components/caregiver/offer-actions"
import { LiveRefresh } from "@/components/shared/live-refresh"
import { requireUser } from "@/lib/auth"
import { advanceDispatch } from "@/lib/dispatch"
import { bookingHours, bookingTotalCents, dateTime, money, SCENARIO_LABEL, STATUS_LABEL, time } from "@/lib/format"
import { BOOKING_COLUMNS, type Booking } from "@/lib/types"

export const metadata: Metadata = { title: "Today" }

export default async function CaregiverHome() {
  const { supabase, id, profile } = await requireUser(["caregiver"])
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()

  const [{ data: me }, { data: vetted }, { data: offers }, { data: bookings }] = await Promise.all([
    supabase.from("caregivers").select("rating, review_count, hourly_rate_cents, available, bio").eq("id", id).single(),
    supabase.rpc("is_vetted", { cg: id }),
    supabase
      .from("dispatch_offers")
      .select("id, tier, sent_at, dispatch:dispatches(id, scenario, starts_at, ends_at, max_rate_cents, child_ids, status, parent_id)")
      .eq("caregiver_id", id)
      .eq("status", "pending")
      .order("sent_at", { ascending: false }),
    supabase.from("bookings").select(BOOKING_COLUMNS).eq("caregiver_id", id).neq("status", "cancelled").order("starts_at"),
  ])
  // let offer windows escalate / expire
  await Promise.all((offers ?? []).map((o) => advanceDispatch(supabase, (o.dispatch as unknown as { id: string }).id)))
  const { data: parents } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, neighbourhood")
    .in("id", [...new Set([...(bookings ?? []).map((b) => b.parent_id), ...(offers ?? []).map((o) => (o.dispatch as unknown as { parent_id: string }).parent_id)])])
  const parentName = Object.fromEntries((parents ?? []).map((p) => [p.id, p]))

  const all = (bookings ?? []) as Booking[]
  const live = all.filter((b) => ["requested", "confirmed", "en_route", "active"].includes(b.status))
  const month = all.filter((b) => b.status === "completed" && b.starts_at >= monthStart)
  type Offer = { id: string; tier: number; dispatch: { id: string; scenario: string; starts_at: string; ends_at: string; max_rate_cents: number; child_ids: string[]; status: string; parent_id: string } }
  const openOffers = ((offers ?? []) as unknown as Offer[]).filter((o) => o.dispatch.status === "broadcasting")

  return (
    <div className="space-y-6">
      <LiveRefresh pollMs={20_000} />
      <PageHeader title={`Hi ${profile.full_name.split(" ")[0] || "there"}`} description="Your requests, sessions and verification status." />

      {!vetted && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-peach/60 p-5">
          <AlertTriangle className="size-6 text-rust" />
          <div className="flex-1">
            <p className="font-semibold text-primary">You&apos;re not visible to families yet</p>
            <p className="text-sm text-foreground/80">
              Families only see caregivers with a verified police Vulnerable Sector Check and a current first aid / CPR certificate. Upload both for review.
            </p>
          </div>
          <Button asChild className="rounded-full">
            <Link href="/caregiver/credentials">Upload credentials</Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="teal" label="Earned this month" value={money(month.reduce((n, b) => n + bookingTotalCents(b), 0), { decimals: false })} icon={<DollarSign />} />
        <Stat tone="sky" label="Hours this month" value={month.reduce((n, b) => n + bookingHours(b), 0).toFixed(1)} unit="hrs" icon={<Timer />} />
        <Stat tone="coral" label="Rating" value={Number(me?.rating ?? 0).toFixed(2)} hint={`${me?.review_count ?? 0} reviews`} icon={<Star />} />
        <Stat dark label="Status" value={vetted ? "Verified" : "In review"} hint={me?.available ? "Accepting bookings" : "Paused"} icon={<BadgeCheck />} />
      </div>

      {openOffers.length > 0 && (
        <Panel className="ring-2 ring-coral">
          <PanelTitle icon={<Siren />} aside={<Pill tone="coral" dot>Live</Pill>}>
            Emergency requests
          </PanelTitle>
          <div className="space-y-3">
            {openOffers.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-peach/40 p-4">
                <div>
                  <p className="font-semibold text-primary">
                    {SCENARIO_LABEL[o.dispatch.scenario]} • {parentName[o.dispatch.parent_id]?.full_name ?? "A family"} • {o.dispatch.child_ids.length} child
                    {o.dispatch.child_ids.length === 1 ? "" : "ren"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {dateTime(o.dispatch.starts_at, { weekday: "short" })} – {time(o.dispatch.ends_at)} • {parentName[o.dispatch.parent_id]?.neighbourhood ?? "Near you"} • Tier {o.tier}
                  </p>
                </div>
                <OfferActions offerId={o.id} />
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">The first caregiver to accept is booked at their usual rate. You see the exact address once you accept.</p>
        </Panel>
      )}

      <Panel>
        <PanelTitle icon={<CalendarClock />}>Upcoming & live</PanelTitle>
        {live.length === 0 ? (
          <EmptyState title="Nothing scheduled">New booking requests and dispatches show up here.</EmptyState>
        ) : (
          <div className="divide-y divide-border">
            {live.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center gap-4 py-3">
                <DateTile at={b.starts_at} />
                <Link href={`/caregiver/bookings/${b.id}`} className="min-w-40 flex-1">
                  <p className="font-semibold text-primary hover:underline">{parentName[b.parent_id]?.full_name ?? "Family"}</p>
                  <p className="text-sm text-muted-foreground">
                    {dateTime(b.starts_at, { weekday: "short" })} – {time(b.ends_at)} • #{b.code}
                  </p>
                </Link>
                {b.kind === "emergency" && <Pill tone="coral">{SCENARIO_LABEL[b.disruption ?? "standard"]}</Pill>}
                <Pill tone={STATUS_TONE[b.status]} dot>{STATUS_LABEL[b.status]}</Pill>
                <span className="w-20 text-right font-semibold">{money(bookingTotalCents(b))}</span>
                {b.status === "requested" ? (
                  <RequestActions bookingId={b.id} />
                ) : (
                  <Button asChild variant="secondary" className="h-10 rounded-full">
                    <Link href={`/caregiver/bookings/${b.id}`}>Open</Link>
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}
