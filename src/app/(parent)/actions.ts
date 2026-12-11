"use server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { notifyBookingCancelled, notifyBookingRequested, notifyReview } from "@/emails/notify"
import { requireUser } from "@/lib/auth"
import { alertNewDispatch } from "@/lib/dispatch"
import { zonedToISO, zoneFor } from "@/lib/format"

const uuid = z.uuid()
const opt = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? v.trim() : null)

async function parent() {
  return requireUser(["parent"])
}

// ── Care Circle ────────────────────────────────────────────────
export async function addToCircle(caregiverId: string, tier: 1 | 2 | 3 = 1) {
  const { supabase, id } = await parent()
  const cg = uuid.parse(caregiverId)
  const { count } = await supabase.from("care_circle_members").select("id", { count: "exact", head: true }).eq("parent_id", id).eq("tier", tier)
  const { error } = await supabase
    .from("care_circle_members")
    .upsert({ parent_id: id, caregiver_id: cg, tier, priority: (count ?? 0) + 1 }, { onConflict: "parent_id,caregiver_id" })
  if (error) return { error: error.message }
  revalidatePath("/circle")
  revalidatePath("/discover")
  return { ok: true }
}

export async function moveCircleMember(memberId: string, tier: number) {
  const { supabase, id } = await parent()
  const t = z.number().int().min(1).max(3).parse(tier)
  await supabase.from("care_circle_members").update({ tier: t }).eq("id", uuid.parse(memberId)).eq("parent_id", id)
  revalidatePath("/circle")
}

export async function removeFromCircle(memberId: string) {
  const { supabase, id } = await parent()
  await supabase.from("care_circle_members").delete().eq("id", uuid.parse(memberId)).eq("parent_id", id)
  revalidatePath("/circle")
}

export async function saveCircleSettings(form: FormData) {
  const { supabase, id } = await parent()
  const max = Math.round(Number(form.get("max_rate")) * 100)
  if (!Number.isFinite(max) || max < 1500 || max > 10000) return { error: "Set a cap between $15 and $100 per hour." }
  const { error } = await supabase.from("circle_settings").upsert({
    parent_id: id,
    max_rate_cents: max,
    auto_confirm: form.get("auto_confirm") === "on",
    voice_call: form.get("voice_call") === "on",
    home_address: opt(form.get("home_address")),
  })
  if (error) return { error: error.message }
  revalidatePath("/circle")
  return { ok: true }
}

// ── Bookings ───────────────────────────────────────────────────
export async function requestBooking(_: unknown, form: FormData) {
  const { supabase, id, profile } = await parent()
  const parsed = z
    .object({
      caregiver_id: uuid,
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
      start: z.string().regex(/^\d{2}:\d{2}$/, "Pick a start time"),
      end: z.string().regex(/^\d{2}:\d{2}$/, "Pick an end time"),
      address: z.string().trim().min(5, "Add the care address"),
      notes: z.string().max(2000).optional(),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const children = form.getAll("children").map(String).filter((c) => uuid.safeParse(c).success)
  if (!children.length) return { error: "Choose at least one child." }

  const { caregiver_id, day, start, end, address, notes } = parsed.data
  const zone = zoneFor(profile)
  const starts_at = zonedToISO(day, start, zone)
  const ends_at = zonedToISO(day, end, zone)
  if (new Date(ends_at) <= new Date(starts_at)) return { error: "End time must be after the start time." }
  if (new Date(starts_at) < new Date()) return { error: "That time has already passed." }

  // hourly rate, status and code are set by the database, not the client
  const { data: booking, error } = await supabase
    .from("bookings")
    .insert({ parent_id: id, caregiver_id, starts_at, ends_at, address, notes: notes || null, hourly_rate_cents: 1 })
    .select("id")
    .single()
  if (error) return { error: error.message }
  const { error: e2 } = await supabase.from("booking_children").insert(children.map((child_id) => ({ booking_id: booking.id, child_id })))
  if (e2) return { error: e2.message }
  await supabase.from("conversations").upsert({ parent_id: id, caregiver_id }, { onConflict: "parent_id,caregiver_id", ignoreDuplicates: true })
  notifyBookingRequested(booking.id)
  redirect(`/bookings/${booking.id}`)
}

export async function cancelBooking(bookingId: string) {
  const { supabase, id } = await parent()
  const { data: changed, error } = await supabase
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", uuid.parse(bookingId))
    .eq("parent_id", id)
    .in("status", ["requested", "confirmed"])
    .select("id")
  if (error) return { error: error.message }
  if (changed.length) notifyBookingCancelled(bookingId)
  revalidatePath(`/bookings/${bookingId}`)
  revalidatePath("/bookings")
  return { ok: true }
}

export async function submitReview(_: unknown, form: FormData) {
  const { supabase, id } = await parent()
  const parsed = z
    .object({ booking_id: uuid, rating: z.coerce.number().int().min(1, "Choose a star rating").max(5), body: z.string().trim().max(1500).optional() })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const { booking_id, rating, body } = parsed.data
  const { error } = await supabase.from("reviews").insert({ booking_id, parent_id: id, rating, body: body || null })
  if (error) return { error: error.code === "23505" ? "You've already reviewed this booking." : error.message }
  notifyReview(booking_id, rating)
  revalidatePath(`/bookings/${booking_id}`)
  return { ok: true }
}

export async function postParentNote(bookingId: string, body: string) {
  const { supabase, id } = await parent()
  const text = z.string().trim().min(1).max(1000).parse(body)
  const { error } = await supabase
    .from("session_events")
    .insert({ booking_id: uuid.parse(bookingId), author_id: id, kind: "note", title: "Note from parent", body: text })
  if (error) return { error: error.message }
  revalidatePath(`/bookings/${bookingId}`)
  return { ok: true }
}

export async function acknowledgeIncident(incidentId: string, bookingId: string) {
  const { supabase } = await parent()
  await supabase.from("incidents").update({ parent_acknowledged_at: new Date().toISOString() }).eq("id", uuid.parse(incidentId))
  revalidatePath(`/bookings/${bookingId}`)
}

// ── Emergency dispatch (SAFE-002) ──────────────────────────────
export async function startDispatch(_: unknown, form: FormData) {
  const { supabase, profile } = await parent()
  const parsed = z
    .object({
      scenario: z.enum(["snow_day", "work_emergency", "caregiver_sick", "extended"]),
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      start: z.string().regex(/^\d{2}:\d{2}$/),
      end: z.string().regex(/^\d{2}:\d{2}$/),
      address: z.string().trim().min(5, "Add the care address"),
      max_rate: z.coerce.number().min(15).max(100),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" }
  const children = form.getAll("children").map(String).filter((c) => uuid.safeParse(c).success)
  if (!children.length) return { error: "Choose the children who need care." }
  const { scenario, day, start, end, address, max_rate } = parsed.data
  if (!profile.neighbourhood) return { error: "Set your neighbourhood in Settings first, so we only alert caregivers near you." }
  const zone = zoneFor(profile)
  const starts = zonedToISO(day, start, zone)
  const ends = zonedToISO(day, end, zone)
  if (new Date(ends) <= new Date(starts)) return { error: "End time must be after the start time." }
  if (new Date(ends) <= new Date()) return { error: "That time has already passed." }

  const { data, error } = await supabase.rpc("start_dispatch", {
    p_scenario: scenario,
    p_starts: starts,
    p_ends: ends,
    p_address: address,
    p_max_rate: Math.round(max_rate * 100),
    p_children: children,
  })
  if (error) return { error: error.message }
  await alertNewDispatch(data as string)
  redirect(`/emergency/${data}`)
}

export async function cancelDispatch(dispatchId: string) {
  const { supabase, id } = await parent()
  await supabase.from("dispatches").update({ status: "cancelled" }).eq("id", uuid.parse(dispatchId)).eq("parent_id", id)
  revalidatePath(`/emergency/${dispatchId}`)
}

// ── Child Passport (CARE-001) ──────────────────────────────────
export async function saveChild(_: unknown, form: FormData) {
  const { supabase, id } = await parent()
  const parsed = z
    .object({
      id: uuid.optional().or(z.literal("")),
      first_name: z.string().trim().min(1, "Add a first name"),
      last_name: z.string().trim().optional(),
      birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Add a birth date"),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const row = {
    parent_id: id,
    first_name: parsed.data.first_name,
    last_name: parsed.data.last_name || null,
    birth_date: parsed.data.birth_date,
    allergies: opt(form.get("allergies")),
    allergy_severe: form.get("allergy_severe") === "on",
    medical_notes: opt(form.get("medical_notes")),
    sleep_routine: opt(form.get("sleep_routine")),
    comfort_items: opt(form.get("comfort_items")),
    household_rules: opt(form.get("household_rules")),
    feeding_notes: opt(form.get("feeding_notes")),
    photo_path: opt(form.get("photo_path")),
  }
  const childId = parsed.data.id || null
  const { data, error } = childId
    ? await supabase.from("children").update(row).eq("id", childId).eq("parent_id", id).select("id").single()
    : await supabase.from("children").insert(row).select("id").single()
  if (error) return { error: error.message }
  revalidatePath("/passport")
  redirect(`/passport?child=${data.id}`)
}

export async function deleteChild(childId: string) {
  const { supabase, id } = await parent()
  await supabase.from("children").delete().eq("id", uuid.parse(childId)).eq("parent_id", id)
  revalidatePath("/passport")
  redirect("/passport")
}

export async function saveContact(_: unknown, form: FormData) {
  const { supabase, id } = await parent()
  const parsed = z
    .object({ name: z.string().trim().min(1, "Add a name"), relation: z.string().trim().min(1, "Add the relationship") })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const { error } = await supabase.from("family_contacts").insert({
    parent_id: id,
    ...parsed.data,
    phone: opt(form.get("phone")),
    note: opt(form.get("note")),
    authorized_pickup: form.get("authorized_pickup") === "on",
    escalation_order: form.get("escalation") === "on" ? 1 : null,
  })
  if (error) return { error: error.message }
  revalidatePath("/passport")
  return { ok: true }
}

export async function deleteContact(contactId: string) {
  const { supabase, id } = await parent()
  await supabase.from("family_contacts").delete().eq("id", uuid.parse(contactId)).eq("parent_id", id)
  revalidatePath("/passport")
}

export async function revokeShare(shareId: string) {
  const { supabase, id } = await parent()
  await supabase.from("passport_shares").update({ revoked_at: new Date().toISOString() }).eq("id", uuid.parse(shareId)).eq("parent_id", id)
  revalidatePath("/passport")
}

// ── Messaging ──────────────────────────────────────────────────
export async function openConversation(caregiverId: string) {
  const { supabase, id } = await parent()
  const cg = uuid.parse(caregiverId)
  await supabase.from("conversations").upsert({ parent_id: id, caregiver_id: cg }, { onConflict: "parent_id,caregiver_id", ignoreDuplicates: true })
  const { data } = await supabase.from("conversations").select("id").eq("parent_id", id).eq("caregiver_id", cg).single()
  redirect(`/messages/${data!.id}`)
}
