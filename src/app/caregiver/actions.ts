"use server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { notifyBookingAnswered, notifyIncident, notifySessionFinished } from "@/emails/notify"
import { requireUser } from "@/lib/auth"
import { LANGUAGES, PHILOSOPHIES } from "@/lib/constants"

const uuid = z.uuid()
const opt = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? v.trim() : null)

async function caregiver() {
  return requireUser(["caregiver"])
}

export async function acceptOffer(offerId: string) {
  const { supabase } = await caregiver()
  const { data, error } = await supabase.rpc("accept_dispatch_offer", { p_offer: uuid.parse(offerId) })
  if (error) return { error: error.message }
  notifyBookingAnswered(data as string)
  redirect(`/caregiver/bookings/${data}`)
}

export async function declineOffer(offerId: string) {
  const { supabase, id } = await caregiver()
  await supabase.from("dispatch_offers").update({ status: "declined", responded_at: new Date().toISOString() }).eq("id", uuid.parse(offerId)).eq("caregiver_id", id)
  revalidatePath("/caregiver")
}

export async function respondToBooking(bookingId: string, accept: boolean) {
  const { supabase, id } = await caregiver()
  const { data: changed, error } = await supabase
    .from("bookings")
    .update({ status: accept ? "confirmed" : "cancelled" })
    .eq("id", uuid.parse(bookingId))
    .eq("caregiver_id", id)
    .eq("status", "requested")
    .select("id")
  if (error) return { error: error.message }
  if (changed.length) notifyBookingAnswered(bookingId)
  revalidatePath(`/caregiver/bookings/${bookingId}`)
  revalidatePath("/caregiver")
  return { ok: true }
}

export async function markEnRoute(bookingId: string) {
  const { supabase, id } = await caregiver()
  await supabase.from("bookings").update({ status: "en_route" }).eq("id", uuid.parse(bookingId)).eq("caregiver_id", id).eq("status", "confirmed")
  revalidatePath(`/caregiver/bookings/${bookingId}`)
}

export async function confirmHandoff(_: unknown, form: FormData) {
  const { supabase } = await caregiver()
  const bookingId = uuid.parse(form.get("booking_id"))
  const pin = String(form.get("pin") ?? "").replace(/\D/g, "")
  if (pin.length !== 4) return { error: "Enter the family's 4-digit PIN." }
  const { data, error } = await supabase.rpc("verify_handoff", { p_booking: bookingId, p_pin: pin })
  if (error) return { error: error.message }
  if (data === "locked") return { error: "Too many wrong PINs. Wait 15 minutes, or ask the family to check the PIN in their app." }
  if (data !== "ok") return { error: "That PIN isn't right. Ask the family to read it out again." }
  revalidatePath(`/caregiver/bookings/${bookingId}`)
  return { ok: true }
}

export async function postUpdate(_: unknown, form: FormData) {
  const { supabase, id } = await caregiver()
  const parsed = z
    .object({
      booking_id: uuid,
      kind: z.enum(["meal", "nap", "activity", "milestone", "note"]),
      title: z.string().trim().min(2, "Add a short title").max(120),
      body: z.string().trim().max(2000).optional(),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const photo = opt(form.get("photo_path"))
  if (photo && !photo.startsWith(`private/session_photo/${id}/`)) return { error: "Invalid photo" }
  const { error } = await supabase.from("session_events").insert({ ...parsed.data, body: parsed.data.body || null, author_id: id, photo_path: photo })
  if (error) return { error: error.message }
  revalidatePath(`/caregiver/bookings/${parsed.data.booking_id}`)
  return { ok: true }
}

export async function logIncident(_: unknown, form: FormData) {
  const { supabase, id } = await caregiver()
  const parsed = z
    .object({
      booking_id: uuid,
      child_id: uuid.optional().or(z.literal("")),
      severity: z.enum(["minor", "major", "critical"]),
      summary: z.string().trim().min(4, "Describe what happened").max(200),
      details: z.string().trim().max(4000).optional(),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const { booking_id, child_id, severity, summary, details } = parsed.data
  const { error } = await supabase.from("incidents").insert({ booking_id, caregiver_id: id, child_id: child_id || null, severity, summary, details: details || null })
  if (error) return { error: error.message }
  notifyIncident(booking_id, severity)
  await supabase.from("session_events").insert({ booking_id, author_id: id, kind: "incident", title: `${severity[0].toUpperCase()}${severity.slice(1)} incident: ${summary}`, body: details || null })
  revalidatePath(`/caregiver/bookings/${booking_id}`)
  return { ok: true }
}

export async function checkout(_: unknown, form: FormData) {
  const { supabase } = await caregiver()
  const bookingId = uuid.parse(form.get("booking_id"))
  const { error } = await supabase.rpc("checkout_session", { p_booking: bookingId, p_summary: String(form.get("summary") ?? "").slice(0, 2000) })
  if (error) return { error: error.message }
  notifySessionFinished(bookingId)
  revalidatePath(`/caregiver/bookings/${bookingId}`)
  return { ok: true }
}

export async function saveCredential(_: unknown, form: FormData) {
  const { supabase, id } = await caregiver()
  const parsed = z
    .object({
      type: z.enum(["vsc", "first_aid", "cpr", "rece", "gov_id", "other"]),
      title: z.string().trim().min(2, "Name the credential"),
      issuer: z.string().trim().optional(),
      reference: z.string().trim().optional(),
      issued_on: z.string().optional(),
      expires_on: z.string().optional(),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const doc = opt(form.get("document_path"))
  if (!doc) return { error: "Attach a scan or photo of the document." }
  if (!doc.startsWith(`private/credential_doc/${id}/`)) return { error: "Invalid document" }
  const d = parsed.data
  const { error } = await supabase.from("credentials").insert({
    caregiver_id: id,
    type: d.type,
    title: d.title,
    issuer: d.issuer || null,
    reference: d.reference || null,
    issued_on: d.issued_on || null,
    expires_on: d.expires_on || null,
    document_path: doc,
  })
  if (error) return { error: error.message }
  revalidatePath("/caregiver/credentials")
  return { ok: true }
}

export async function saveCaregiverProfile(_: unknown, form: FormData) {
  const { supabase, id } = await caregiver()
  const parsed = z
    .object({
      headline: z.string().trim().max(80).optional(),
      bio: z.string().trim().max(3000).optional(),
      hourly_rate: z.coerce.number().min(15, "Minimum $15/hr").max(150),
      years_experience: z.coerce.number().int().min(0).max(60),
      rece_number: z.string().trim().max(20).optional(),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const pick = (k: string, allowed: string[]) => form.getAll(k).map(String).filter((v) => allowed.includes(v))
  const d = parsed.data
  const { error } = await supabase
    .from("caregivers")
    .update({
      headline: d.headline || null,
      bio: d.bio || null,
      hourly_rate_cents: Math.round(d.hourly_rate * 100),
      years_experience: d.years_experience,
      rece_number: d.rece_number || null,
      infant_experience: form.get("infant_experience") === "on",
      available: form.get("available") === "on",
      languages: pick("languages", LANGUAGES).length ? pick("languages", LANGUAGES) : ["English"],
      philosophies: pick("philosophies", PHILOSOPHIES),
      specialties: String(form.get("specialties") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8),
    })
    .eq("id", id)
  if (error) return { error: error.message }
  revalidatePath("/caregiver", "layout")
  return { ok: true }
}
