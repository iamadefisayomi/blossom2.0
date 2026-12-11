import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, CheckCircle2, Clock, FileText, KeyRound, MapPin, MessageCircle, MessageSquareHeart, Phone, ShieldCheck, Workflow } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Eyebrow, Panel, PanelTitle, PersonAvatar, Pill, STATUS_TONE } from "@/components/blossom/ui"
import { CancelBookingButton, ParentNoteForm } from "@/components/parent/booking-controls"
import { PayPanel } from "@/components/payments/pay-panel"
import { PaymentNotice } from "@/components/payments/payment-notice"
import { ReviewForm } from "@/components/reviews/review-form"
import { Stars } from "@/components/reviews/reviews"
import { LiveRefresh } from "@/components/shared/live-refresh"
import { Timeline } from "@/components/shared/timeline"
import { acknowledgeIncident, openConversation } from "@/app/(parent)/actions"
import { requireUser } from "@/lib/auth"
import { ageLabel, bookingHours, bookingTotalCents, date, dateTime, money, rate, SCENARIO_LABEL, STATUS_LABEL, time } from "@/lib/format"
import { qrSvg } from "@/lib/qr"
import { BOOKING_COLUMNS, type Bill, type Booking, type Child, type Review, type SessionEvent } from "@/lib/types"

export const metadata: Metadata = { title: "Booking" }

export default async function BookingPage({ params, searchParams }: PageProps<"/bookings/[id]">) {
  const [{ id: bookingId }, sp] = await Promise.all([params, searchParams])
  const { supabase, id, profile } = await requireUser(["parent"])

  const { data: b } = await supabase
    .from("bookings")
    .select(`${BOOKING_COLUMNS}, caregiver:caregivers!bookings_caregiver_id_fkey(rece_number, rating, review_count, years_experience, profile:profiles!caregivers_id_fkey(full_name, avatar_url))`)
    .eq("id", bookingId)
    .eq("parent_id", id)
    .maybeSingle()
  if (!b) notFound()
  const booking = b as unknown as Booking & {
    caregiver: { rece_number: string | null; rating: number; review_count: number; years_experience: number; profile: { full_name: string; avatar_url: string | null } }
  }

  const awaitingHandoff = booking.status === "confirmed" || booking.status === "en_route"
  const completed = booking.status === "completed"
  const none = Promise.resolve({ data: null })
  const [{ data: kidsRows }, { data: events }, { data: incidents }, { data: phone }, { data: credentials }, { data: address }, { data: pin }, { data: bills }, { data: review }] = await Promise.all([
    supabase.from("booking_children").select("child:children(id, first_name, last_name, birth_date, allergies, allergy_severe, sleep_routine, feeding_notes)").eq("booking_id", bookingId),
    supabase.from("session_events").select("*").eq("booking_id", bookingId).order("occurred_at"),
    supabase.from("incidents").select("*").eq("booking_id", bookingId).order("created_at"),
    supabase.rpc("contact_phone", { p_profile: booking.caregiver_id }),
    supabase.from("credentials").select("title").eq("caregiver_id", booking.caregiver_id).eq("status", "verified").neq("type", "gov_id"),
    supabase.rpc("booking_address", { p_booking: bookingId }),
    awaitingHandoff ? supabase.rpc("my_handoff_pin", { p_booking: bookingId }) : none,
    completed ? supabase.rpc("my_booking_bills") : none,
    completed ? supabase.from("reviews").select("id, rating, body, author_name, created_at").eq("booking_id", bookingId).maybeSingle<Review>() : none,
  ])
  const bill = ((bills ?? []) as Bill[]).find((x) => x.booking_id === bookingId)
  const kids = (kidsRows ?? []).map((r) => r.child as unknown as Child).filter(Boolean)
  const cg = booking.caregiver
  const name = cg.profile.full_name
  const first = name.split(" ")[0]
  const isLive = booking.status === "active"
  const qr = awaitingHandoff && pin ? await qrSvg(`blossom:handoff:${booking.code}:${pin}`) : null
  const message = openConversation.bind(null, booking.caregiver_id)
  const names = { [booking.caregiver_id]: name, [id]: profile.full_name }

  return (
    <div className="space-y-6">
      <LiveRefresh table="session_events" filter={`booking_id=eq.${booking.id}`} pollMs={isLive || awaitingHandoff || booking.status === "requested" ? 30_000 : undefined} />

      <PaymentNotice result={typeof sp.payment === "string" ? sp.payment : undefined} paid={bill?.payment_status === "paid"} />

      <div className={isLive ? "rounded-2xl bg-primary p-5 text-primary-foreground" : "rounded-2xl bg-gradient-to-br from-peach/50 to-mint/30 p-6 ring-1 ring-black/5"}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Pill tone={isLive ? "coral" : STATUS_TONE[booking.status]} dot>
                {STATUS_LABEL[booking.status]}
              </Pill>
              {booking.kind === "emergency" && <Pill tone="grey">{SCENARIO_LABEL[booking.disruption ?? "standard"]} backup</Pill>}
              <Pill tone="grey" className="font-mono">Booking #{booking.code}</Pill>
            </div>
            <h1 className={`text-2xl font-bold tracking-tight md:text-4xl ${isLive ? "" : "text-primary"}`}>
              {booking.status === "requested" && `Waiting for ${first} to confirm`}
              {awaitingHandoff && `Help is on the way, ${profile.full_name.split(" ")[0]}.`}
              {isLive && `${first} is with ${kids.map((k) => k.first_name).join(" & ")}`}
              {booking.status === "completed" && "Session complete"}
              {booking.status === "cancelled" && "Booking cancelled"}
            </h1>
            <p className={isLive ? "text-primary-foreground/80" : "text-muted-foreground"}>
              {dateTime(booking.starts_at, { weekday: "long" })} – {time(booking.ends_at)} • {address as string | null}
            </p>
          </div>
          {awaitingHandoff && (
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="eyebrow text-rust">Starts</p>
              <p className="text-3xl font-bold text-primary">{time(booking.starts_at)}</p>
              <p className="text-xs text-muted-foreground">{date(booking.starts_at)}</p>
            </div>
          )}
          {isLive && booking.handoff_at && (
            <Pill tone="coral" dot>Started {time(booking.handoff_at)}</Pill>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-6">
          <Panel className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <PersonAvatar name={name} src={cg.profile.avatar_url} className="size-16" />
              <div className="flex-1">
                <p className="flex flex-wrap items-center gap-2 text-xl font-semibold text-primary">
                  {name} {cg.rece_number && <Pill tone="green">ECE</Pill>}
                </p>
                <p className="text-sm text-muted-foreground">
                  {cg.rece_number ? `ECE #${cg.rece_number} • ` : ""}
                  {cg.years_experience} yrs experience • ★ {Number(cg.rating).toFixed(2)} ({cg.review_count})
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {(credentials ?? []).map((c) => (
                <Pill key={c.title} className="bg-muted text-foreground/80">
                  <ShieldCheck className="size-3.5 text-mint-foreground" /> {c.title}
                </Pill>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {phone ? (
                <Button asChild className="h-11 rounded-full">
                  <a href={`tel:${phone}`}>
                    <Phone /> Call {first}
                  </a>
                </Button>
              ) : (
                <Button disabled className="h-11 rounded-full">
                  <Phone /> No phone on file
                </Button>
              )}
              <form action={message}>
                <Button variant="secondary" className="h-11 w-full rounded-full">
                  <MessageCircle /> Live chat
                </Button>
              </form>
              {(booking.status === "requested" || booking.status === "confirmed") && <CancelBookingButton bookingId={booking.id} />}
            </div>
          </Panel>

          <Panel>
            <PanelTitle icon={<Workflow />} aside={<Pill tone="grey">CARE-003</Pill>}>
              Care session log
            </PanelTitle>
            <Timeline events={(events ?? []) as SessionEvent[]} authorNames={names} />
            {(isLive || awaitingHandoff) && (
              <div className="mt-6 space-y-2">
                <ParentNoteForm bookingId={booking.id} caregiverFirstName={first} />
                <p className="text-center text-xs text-muted-foreground">Notes are saved to the session log for safety records.</p>
              </div>
            )}
          </Panel>

          {completed && (
            <Panel>
              <PanelTitle icon={<MessageSquareHeart />}>{review ? "Your review" : `Review ${first}`}</PanelTitle>
              {review ? (
                <div className="space-y-2">
                  <Stars value={review.rating} />
                  {review.body && <p className="text-sm leading-relaxed">{review.body}</p>}
                  <p className="text-xs text-muted-foreground">Posted {date(review.created_at)} as {review.author_name}. Thank you for helping other families.</p>
                </div>
              ) : (
                <ReviewForm bookingId={booking.id} name={first} />
              )}
            </Panel>
          )}

          {(incidents ?? []).length > 0 && (
            <Panel>
              <PanelTitle icon={<AlertTriangle />}>Incident reports</PanelTitle>
              <div className="space-y-3">
                {incidents!.map((inc) => (
                  <div key={inc.id} className="rounded-xl bg-muted p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="eyebrow text-rust">{inc.severity} incident</p>
                      <span className="text-xs text-muted-foreground">{dateTime(inc.created_at)}</span>
                    </div>
                    <p className="mt-1 font-semibold text-primary">{inc.summary}</p>
                    {inc.details && <p className="mt-1 text-sm text-foreground/80">{inc.details}</p>}
                    {inc.parent_acknowledged_at ? (
                      <p className="mt-2 flex items-center gap-1.5 text-sm text-mint-foreground">
                        <CheckCircle2 className="size-4" /> You acknowledged this at {time(inc.parent_acknowledged_at)}
                      </p>
                    ) : (
                      <form action={acknowledgeIncident.bind(null, inc.id, booking.id)} className="mt-3">
                        <Button className="h-9 rounded-full">Acknowledge</Button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>

        <aside className="space-y-6">
          {awaitingHandoff && qr && (
            <Panel dark className="flex items-center gap-5">
              <div className="size-28 shrink-0 rounded-xl bg-white p-2.5 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
              <div className="space-y-2">
                <p className="eyebrow text-primary-foreground/70">Doorstep handoff PIN</p>
                <p className="flex items-center gap-2 font-mono text-4xl font-bold tracking-[0.3em]">
                  <KeyRound className="size-6 text-mint" />
                  {pin as string}
                </p>
                <p className="text-sm text-primary-foreground/75">
                  Share this code with {first} at the door. It starts the session and unlocks the Child Passport.
                </p>
              </div>
            </Panel>
          )}

          <Panel>
            <PanelTitle icon={<FileText />} aside={<Link href="/passport" className="text-sm font-semibold text-primary">Edit</Link>}>
              Child Passport
            </PanelTitle>
            <div className="space-y-3">
              {kids.map((k) => (
                <div key={k.id} className="rounded-xl bg-muted p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-primary">
                      {k.first_name} {k.last_name} <span className="font-normal text-muted-foreground">• {ageLabel(k.birth_date)}</span>
                    </p>
                    {k.allergy_severe && <Pill tone="red"><AlertTriangle className="size-3" /> Severe allergy</Pill>}
                  </div>
                  {k.allergies && <p className="mt-2 text-sm font-medium text-destructive">{k.allergies}</p>}
                  {k.sleep_routine && <p className="mt-1 text-sm text-muted-foreground">Sleep: {k.sleep_routine}</p>}
                  {k.feeding_notes && <p className="mt-1 text-sm text-muted-foreground">Feeding: {k.feeding_notes}</p>}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {first} can see this only from handoff until two hours after the booking ends.
            </p>
          </Panel>

          {bill && <PayPanel bill={bill} bookingId={booking.id} />}

          <Panel>
            <PanelTitle aside={<Pill tone="grey">CAD</Pill>}>Session & cost</PanelTitle>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground"><Clock className="size-4" /> Service window</dt>
                <dd className="text-right font-medium">{time(booking.starts_at)} – {time(booking.ends_at)} ({bookingHours(booking)} hrs)</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground"><MapPin className="size-4" /> Location</dt>
                <dd className="text-right font-medium">{(address as string | null) ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Agreed rate</dt>
                <dd className="font-medium">{rate(booking.hourly_rate_cents)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
              <div>
                <p className="text-lg font-semibold text-primary">{completed ? "Cost of care" : "Estimated total"}</p>
                <Eyebrow>{bookingHours(booking)} hrs × {rate(booking.hourly_rate_cents)}</Eyebrow>
              </div>
              <p className="text-2xl font-bold text-primary">{money(bookingTotalCents(booking))}</p>
            </div>
            {booking.status === "completed" && (
              <Button asChild variant="secondary" className="mt-4 h-10 w-full rounded-full">
                <Link href={`/tax/receipts/${booking.id}`}>
                  <FileText /> Childcare expense receipt
                </Link>
              </Button>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  )
}
