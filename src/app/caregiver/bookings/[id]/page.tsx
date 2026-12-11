import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, Camera, FileText, LogOut, MapPin, Navigation, Phone, ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel, PanelTitle, PersonAvatar, Pill, STATUS_TONE } from "@/components/blossom/ui"
import { RequestActions } from "@/components/caregiver/offer-actions"
import { CheckoutForm, EnRouteButton, HandoffForm, IncidentForm, UpdateForm } from "@/components/caregiver/session-forms"
import { LiveRefresh } from "@/components/shared/live-refresh"
import { Timeline } from "@/components/shared/timeline"
import { feeCents, PLATFORM_FEE_PERCENT } from "@/lib/stripe"
import { requireUser } from "@/lib/auth"
import { ageLabel, bookingHours, bookingTotalCents, dateTime, money, rate, SCENARIO_LABEL, STATUS_LABEL, time } from "@/lib/format"
import { BOOKING_COLUMNS, type Booking, type Child, type FamilyContact, type SessionEvent } from "@/lib/types"

export const metadata: Metadata = { title: "Session" }

export default async function CaregiverBookingPage({ params }: PageProps<"/caregiver/bookings/[id]">) {
  const { id: bookingId } = await params
  const { supabase, id, profile } = await requireUser(["caregiver"])
  const { data } = await supabase.from("bookings").select(BOOKING_COLUMNS).eq("id", bookingId).eq("caregiver_id", id).maybeSingle()
  if (!data) notFound()
  const b = data as Booking

  const [{ data: parent }, { data: phone }, { data: kidLinks }, { data: events }, { data: addressData }] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url, neighbourhood").eq("id", b.parent_id).single(),
    supabase.rpc("contact_phone", { p_profile: b.parent_id }),
    supabase.from("booking_children").select("child_id").eq("booking_id", b.id),
    supabase.from("session_events").select("*").eq("booking_id", b.id).order("occurred_at"),
    supabase.rpc("booking_address", { p_booking: b.id }),
  ])
  // Passport details are only readable once the handoff has unlocked sharing (RLS).
  const childIds = (kidLinks ?? []).map((k) => k.child_id)
  const [{ data: kids }, { data: contacts }] = await Promise.all([
    childIds.length ? supabase.from("children").select("*").in("id", childIds) : Promise.resolve({ data: [] }),
    supabase.from("family_contacts").select("*").eq("parent_id", b.parent_id),
  ])
  const address = addressData as string | null
  const children = (kids ?? []) as Child[]
  const isLive = b.status === "active"
  const parentName = parent?.full_name ?? "Family"

  return (
    <div className="space-y-6">
      <LiveRefresh table="session_events" filter={`booking_id=eq.${b.id}`} />
      <div className="rounded-2xl bg-primary p-6 text-primary-foreground">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Pill tone={isLive ? "coral" : STATUS_TONE[b.status]} dot>{STATUS_LABEL[b.status]}</Pill>
              {b.kind === "emergency" && <Pill tone="grey">{SCENARIO_LABEL[b.disruption ?? "standard"]}</Pill>}
              <Pill tone="grey" className="font-mono">#{b.code}</Pill>
            </div>
            <h1 className="text-2xl font-bold md:text-3xl">{parentName}</h1>
            <p className="flex flex-wrap items-center gap-2 text-primary-foreground/80">
              {dateTime(b.starts_at, { weekday: "long" })} – {time(b.ends_at)} <MapPin className="size-4" /> {address ?? `${parent?.neighbourhood ?? "Nearby"} (exact address after you accept)`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {phone && (
              <Button asChild variant="secondary" className="h-11 rounded-full">
                <a href={`tel:${phone}`}><Phone /> Call {parentName.split(" ")[0]}</a>
              </Button>
            )}
            {address && ["confirmed", "en_route"].includes(b.status) && (
              <Button asChild variant="secondary" className="h-11 rounded-full">
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer"><Navigation /> Directions</a>
              </Button>
            )}
            {b.status === "confirmed" && <EnRouteButton bookingId={b.id} />}
            {b.status === "requested" && <RequestActions bookingId={b.id} />}
          </div>
        </div>
        {(b.status === "confirmed" || b.status === "en_route") && (
          <div className="mt-6 border-t border-white/15 pt-5">
            <HandoffForm bookingId={b.id} />
            <p className="mt-2 text-sm text-primary-foreground/70">Ask the parent for their 4-digit PIN at the door. It starts the session and unlocks the Child Passport.</p>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          {isLive && (
            <Panel>
              <PanelTitle icon={<Camera />}>Post an update</PanelTitle>
              <UpdateForm bookingId={b.id} />
            </Panel>
          )}
          <Panel>
            <PanelTitle>Session log</PanelTitle>
            <Timeline events={(events ?? []) as SessionEvent[]} authorNames={{ [id]: profile.full_name, [b.parent_id]: parentName }} />
          </Panel>
          {isLive && (
            <div className="grid gap-6 md:grid-cols-2">
              <Panel>
                <PanelTitle icon={<ShieldAlert />}>Incident report</PanelTitle>
                <IncidentForm bookingId={b.id} kids={children.map((c) => ({ id: c.id, name: c.first_name }))} />
              </Panel>
              <Panel>
                <PanelTitle icon={<LogOut />}>End of session</PanelTitle>
                <CheckoutForm bookingId={b.id} />
              </Panel>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <Panel>
            <PanelTitle icon={<FileText />}>Child Passport</PanelTitle>
            {children.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {isLive ? "No children on this booking." : `${childIds.length} child${childIds.length === 1 ? "" : "ren"}. Full details unlock after the doorstep PIN handoff.`}
              </p>
            ) : (
              <div className="space-y-3">
                {children.map((k) => (
                  <div key={k.id} className="rounded-xl bg-muted p-4 text-sm">
                    <div className="flex items-center gap-3">
                      <PersonAvatar name={k.first_name} src={k.photo_path} tone="coral" />
                      <p className="flex-1 font-semibold text-primary">
                        {k.first_name} <span className="font-normal text-muted-foreground">• {ageLabel(k.birth_date)}</span>
                      </p>
                      {k.allergy_severe && <Pill tone="red"><AlertTriangle className="size-3" /> Severe allergy</Pill>}
                    </div>
                    {k.allergies && <p className="mt-2 font-medium text-destructive">{k.allergies}</p>}
                    {k.medical_notes && <p className="mt-1">{k.medical_notes}</p>}
                    {k.sleep_routine && <p className="mt-1"><b>Sleep:</b> {k.sleep_routine}</p>}
                    {k.comfort_items && <p className="mt-1"><b>Comfort:</b> {k.comfort_items}</p>}
                    {k.feeding_notes && <p className="mt-1"><b>Feeding:</b> {k.feeding_notes}</p>}
                    {k.household_rules && <p className="mt-1"><b>House rules:</b> {k.household_rules}</p>}
                  </div>
                ))}
              </div>
            )}
          </Panel>
          {(contacts ?? []).length > 0 && (
            <Panel>
              <PanelTitle>Emergency contacts & pickup</PanelTitle>
              <ul className="space-y-2 text-sm">
                {((contacts ?? []) as FamilyContact[]).map((c) => (
                  <li key={c.id} className="flex justify-between gap-2 rounded-lg bg-muted px-3 py-2">
                    <span>
                      <b>{c.name}</b> • {c.relation}
                      {c.authorized_pickup && <span className="ml-1 text-mint-foreground">(pickup)</span>}
                    </span>
                    {c.phone && <a href={`tel:${c.phone}`} className="font-medium text-primary">{c.phone}</a>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel>
            <PanelTitle aside={<Link href="/caregiver/payouts" className="text-sm font-semibold text-rust hover:underline">Payouts</Link>}>Earnings</PanelTitle>
            <p className="flex justify-between text-sm"><span className="text-muted-foreground">Rate</span> {rate(b.hourly_rate_cents)}</p>
            <p className="mt-1 flex justify-between text-sm"><span className="text-muted-foreground">Hours</span> {bookingHours(b)}</p>
            <p className="mt-1 flex justify-between text-sm"><span className="text-muted-foreground">Cost to the family</span> {money(bookingTotalCents(b))}</p>
            <p className="mt-1 flex justify-between text-sm"><span className="text-muted-foreground">Blossom fee ({PLATFORM_FEE_PERCENT}%)</span> −{money(feeCents(bookingTotalCents(b)))}</p>
            <p className="mt-3 flex justify-between border-t border-border pt-3 text-lg font-bold text-primary"><span>You keep</span> {money(bookingTotalCents(b) - feeCents(bookingTotalCents(b)))}</p>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
