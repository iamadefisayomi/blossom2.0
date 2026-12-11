import "server-only"
import { after } from "next/server"
import { bookingHours, bookingTotalCents, date, dateTime, money, SCENARIO_LABEL, time, zoneFor } from "@/lib/format"
import { isStripeConfigured, siteUrl } from "@/lib/stripe"
import { adminClient } from "@/lib/supabase/admin"
import type { Role } from "@/lib/types"
import { templates } from "./index"
import { isMailConfigured, sendEmail } from "./send"
import type { Email } from "./layout"

/**
 * Who gets which email, and when. Call these after the action has succeeded:
 * they run once the person has their response, and never break the action.
 */
type Person = { id: string; role: Role; email: string | null; full_name: string; neighbourhood: string | null; province: string | null }

const url = (path: string) => `${siteUrl()}${path}`
const first = (name: string) => name.trim().split(/\s+/)[0] || "there"
/** "Sarah J.": enough to recognise, without spreading full names around inboxes. */
const short = (name: string) => {
  const [a, b] = name.trim().split(/\s+/)
  return b ? `${a} ${b[0]}.` : a || "A family"
}

function later(what: string, work: () => Promise<unknown>) {
  after(async () => {
    if (!isMailConfigured()) return
    try {
      await work()
    } catch (e) {
      console.error(`notification "${what}" failed:`, e instanceof Error ? e.message : e)
    }
  })
}

async function people(ids: string[]) {
  const { data, error } = await adminClient().from("profiles").select("id, role, email, full_name, neighbourhood, province").in("id", [...new Set(ids)])
  if (error) throw new Error(error.message)
  return new Map((data as Person[]).map((p) => [p.id, p]))
}
const deliver = (to: Person | undefined, email: Email) => (to?.email ? sendEmail(to.email, email) : Promise.resolve(false))
const span = (a: string, b: string, zone: string) => `${dateTime(a, { weekday: "long", timeZone: zone })} to ${time(b, zone)}`

async function loadBooking(id: string) {
  const { data, error } = await adminClient()
    .from("bookings")
    .select("id, code, kind, status, parent_id, caregiver_id, starts_at, ends_at, handoff_at, checkout_at, hourly_rate_cents, booking_children(child_id)")
    .eq("id", id)
    .single()
  if (error) throw new Error(error.message)
  const who = await people([data.parent_id, data.caregiver_id])
  const parent = who.get(data.parent_id)
  const caregiver = who.get(data.caregiver_id)
  // The care happens where the family lives, so everyone gets the family's local time.
  return { b: data, parent, caregiver, when: span(data.starts_at, data.ends_at, zoneFor(parent)), children: (data.booking_children as unknown[]).length }
}

// ── accounts ──────────────────────────────────────────────────
export const notifyWelcome = (userId: string) =>
  later("welcome", async () => {
    const p = (await people([userId])).get(userId)
    if (!p) return
    const start = { parent: "/settings", caregiver: "/caregiver/profile", employer_admin: "/enterprise-setup", ops_admin: "/ops" }[p.role]
    await deliver(p, templates.welcome({ name: first(p.full_name), role: p.role, url: url(start) }))
  })

export const notifyPasswordChanged = (userId: string) =>
  later("password changed", async () => {
    const p = (await people([userId])).get(userId)
    if (p) await deliver(p, templates.passwordChanged({ name: first(p.full_name), when: dateTime(new Date(), { timeZone: zoneFor(p) }), resetUrl: url("/forgot-password") }))
  })

// ── bookings ──────────────────────────────────────────────────
export const notifyBookingRequested = (bookingId: string) =>
  later("booking requested", async () => {
    const { b, parent, caregiver, when, children } = await loadBooking(bookingId)
    if (!parent || !caregiver) return
    await deliver(
      caregiver,
      templates.bookingRequested({ name: first(caregiver.full_name), family: short(parent.full_name), area: parent.neighbourhood ?? "Near you", children, worth: money(bookingTotalCents(b)), code: b.code, when, url: url(`/caregiver/bookings/${b.id}`) }),
    )
  })

export const notifyBookingAnswered = (bookingId: string) =>
  later("booking answered", async () => {
    const { b, parent, caregiver, when } = await loadBooking(bookingId)
    if (!parent || !caregiver) return
    const d = { name: first(parent.full_name), caregiver: first(caregiver.full_name), code: b.code, when, url: url(`/bookings/${b.id}`) }
    await deliver(parent, b.status === "cancelled" ? templates.bookingDeclined({ ...d, searchUrl: url("/discover") }) : templates.bookingConfirmed({ ...d, emergency: b.kind === "emergency" }))
  })

export const notifyBookingCancelled = (bookingId: string) =>
  later("booking cancelled", async () => {
    const { b, parent, caregiver, when } = await loadBooking(bookingId)
    if (parent && caregiver) await deliver(caregiver, templates.bookingCancelled({ name: first(caregiver.full_name), family: short(parent.full_name), code: b.code, when, url: url("/caregiver") }))
  })

export const notifySessionFinished = (bookingId: string) =>
  later("session finished", async () => {
    const { b, parent, caregiver, when } = await loadBooking(bookingId)
    if (!parent || !caregiver) return
    const { data: due } = await adminClient().rpc("booking_amount_due", { p_booking: b.id })
    const total = bookingTotalCents(b)
    const own = typeof due === "number" ? due : total
    await deliver(
      parent,
      templates.sessionFinished({
        name: first(parent.full_name),
        caregiver: first(caregiver.full_name),
        hours: String(bookingHours(b)),
        due: own > 0 ? money(own) : null,
        employerShare: total > own ? money(total - own) : null,
        canPay: isStripeConfigured(),
        code: b.code,
        when,
        url: url(`/bookings/${b.id}`),
      }),
    )
  })

export const notifyIncident = (bookingId: string, severity: "minor" | "major" | "critical") =>
  later("incident", async () => {
    const { b, parent, caregiver } = await loadBooking(bookingId)
    if (parent && caregiver) await deliver(parent, templates.incidentReported({ name: first(parent.full_name), caregiver: first(caregiver.full_name), severity, when: time(new Date(), zoneFor(parent)), url: url(`/bookings/${b.id}`) }))
  })

export const notifyReview = (bookingId: string, stars: number) =>
  later("review", async () => {
    const { parent, caregiver } = await loadBooking(bookingId)
    if (parent && caregiver) await deliver(caregiver, templates.newReview({ name: first(caregiver.full_name), author: short(parent.full_name), stars, url: url("/caregiver") }))
  })

export const notifyCredential = (credentialId: string) =>
  later("document reviewed", async () => {
    const { data } = await adminClient().from("credentials").select("title, status, review_note, caregiver_id").eq("id", credentialId).single()
    // Other statuses are internal to the review team.
    if (!data || !["verified", "rejected"].includes(data.status)) return
    const p = (await people([data.caregiver_id])).get(data.caregiver_id)
    if (p) await deliver(p, templates.credentialReviewed({ name: first(p.full_name), title: data.title, approved: data.status === "verified", note: data.review_note, url: url("/caregiver/credentials") }))
  })

/** Tells caregivers about emergency offers. `offerIds` are the ones just created. */
export const notifyEmergencyOffers = (offerIds: string[]) => {
  if (!offerIds.length) return
  later("emergency alert", async () => {
    const { data } = await adminClient()
      .from("dispatch_offers")
      .select("caregiver_id, status, dispatch:dispatches(parent_id, scenario, starts_at, ends_at, child_ids, status)")
      .in("id", offerIds)
      .eq("status", "pending")
    type Offer = { caregiver_id: string; dispatch: { parent_id: string; scenario: string; starts_at: string; ends_at: string; child_ids: string[]; status: string } }
    const offers = ((data ?? []) as unknown as Offer[]).filter((o) => o.dispatch.status === "broadcasting")
    if (!offers.length) return
    const who = await people(offers.flatMap((o) => [o.caregiver_id, o.dispatch.parent_id]))
    await Promise.all(
      offers.map((o) => {
        const p = who.get(o.caregiver_id)
        const family = who.get(o.dispatch.parent_id)
        if (!p) return false
        return deliver(
          p,
          templates.emergencyAlert({
            name: first(p.full_name),
            reasonForCare: SCENARIO_LABEL[o.dispatch.scenario] ?? "Urgent care",
            when: span(o.dispatch.starts_at, o.dispatch.ends_at, zoneFor(family)),
            area: family?.neighbourhood ?? "you",
            children: o.dispatch.child_ids.length,
            url: url("/caregiver"),
          }),
        )
      }),
    )
  })
}

// ── money ─────────────────────────────────────────────────────
type PaymentRow = { payer_id: string; amount_cents: number; booking: { id: string; code: string; caregiver_id: string } | null; invoice: { id: string; number: string } | null }
async function loadPayment(id: string) {
  const { data, error } = await adminClient().from("payments").select("payer_id, amount_cents, booking:bookings(id, code, caregiver_id), invoice:invoices(id, number)").eq("id", id).single()
  if (error) throw new Error(error.message)
  const p = data as unknown as PaymentRow
  const who = await people([p.payer_id, ...(p.booking ? [p.booking.caregiver_id] : [])])
  return {
    payer: who.get(p.payer_id),
    amount: money(p.amount_cents),
    what: p.booking ? `childcare with ${first(who.get(p.booking.caregiver_id)?.full_name ?? "your caregiver")}` : "employer-funded care",
    reference: p.booking?.code ?? p.invoice?.number ?? "",
    url: url(p.booking ? `/tax/receipts/${p.booking.id}` : `/enterprise/invoices/${p.invoice?.id}`),
  }
}

export const notifyPaid = (paymentId: string) =>
  later("payment received", async () => {
    const p = await loadPayment(paymentId)
    if (p.payer) await deliver(p.payer, templates.paymentReceived({ ...p, name: first(p.payer.full_name), when: date(new Date(), { timeZone: zoneFor(p.payer) }) }))
  })

export const notifyRefunded = (paymentId: string) =>
  later("refund", async () => {
    const p = await loadPayment(paymentId)
    if (p.payer) await deliver(p.payer, templates.paymentRefunded({ ...p, name: first(p.payer.full_name) }))
  })

export const notifyPayout = (transferId: string) =>
  later("payout", async () => {
    const { data } = await adminClient().from("transfers").select("caregiver_id, amount_cents, fee_cents, booking:bookings(code)").eq("id", transferId).single()
    if (!data) return
    const p = (await people([data.caregiver_id])).get(data.caregiver_id)
    if (p) await deliver(p, templates.payoutSent({ name: first(p.full_name), amount: money(data.amount_cents), fee: money(data.fee_cents), booking: (data.booking as unknown as { code: string }).code, url: url("/caregiver/payouts") }))
  })

export const notifyInvoice = (invoiceId: string, userId: string) =>
  later("invoice", async () => {
    const { data } = await adminClient().from("invoices").select("number, amount_cents, period_start, period_end, due_at, employer:employers(name)").eq("id", invoiceId).single()
    const p = (await people([userId])).get(userId)
    if (!data || !p) return
    const day = (d: string) => date(d, { timeZone: "UTC" })
    await deliver(
      p,
      templates.invoiceReady({
        name: first(p.full_name),
        company: (data.employer as unknown as { name: string }).name,
        number: data.number,
        amount: money(Number(data.amount_cents)),
        period: `${day(data.period_start)} to ${day(data.period_end)}`,
        due: data.due_at ? day(data.due_at) : "on receipt",
        url: url(`/enterprise/invoices/${invoiceId}`),
      }),
    )
  })
