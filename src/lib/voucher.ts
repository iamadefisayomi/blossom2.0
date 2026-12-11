import "server-only"
import { createHash } from "node:crypto"
import type { SupabaseClient } from "@supabase/supabase-js"

/** Loads a voucher and the facts that back it, as the employer admin sees them (RLS). */
export async function loadVoucherDossier(supabase: SupabaseClient, voucherId: string, employerId: string) {
  const { data: v } = await supabase
    .from("vouchers")
    .select("*, employee:employees(full_name, title, department, hub, email), employer:employers(name, business_number, hq_city)")
    .eq("id", voucherId)
    .eq("employer_id", employerId)
    .maybeSingle()
  if (!v) return null
  const { data: booking } = v.booking_id
    ? await supabase.from("bookings").select("code, starts_at, ends_at, handoff_at, checkout_at, hourly_rate_cents, caregiver_id, disruption").eq("id", v.booking_id).maybeSingle()
    : { data: null }
  const { data: caregiver } = booking
    ? await supabase.from("caregivers").select("rece_number, profile:profiles!caregivers_id_fkey(full_name), credentials(type, title, issuer, expires_on, status)").eq("id", booking.caregiver_id).maybeSingle()
    : { data: null }

  const cg = caregiver as unknown as { rece_number: string | null; profile: { full_name: string }; credentials: { type: string; title: string; issuer: string | null; expires_on: string | null; status: string }[] } | null
  const emp = v.employee as { full_name: string; title: string | null; department: string; hub: string }
  const er = v.employer as { name: string; business_number: string | null; hq_city: string | null }

  const packet = {
    "@context": ["https://schema.org", { blossom: "https://schema.blossom.care/enterprise/v1#" }],
    "@type": ["blossom:CareVoucher"],
    "@id": `urn:uuid:${v.id}`,
    voucherIdentifier: v.code,
    dateCreated: v.created_at,
    auditStatus: v.audited ? "Audited" : "Open",
    employerSponsor: { "@type": "Organization", legalName: er.name, businessNumber: er.business_number ?? undefined, address: er.hq_city ?? undefined },
    employeeBeneficiary: { "@type": "Person", name: emp.full_name, jobTitle: emp.title ?? undefined, department: emp.department, workplaceHub: emp.hub },
    disruptionReason: v.reason,
    careSession: booking
      ? {
          bookingReference: booking.code,
          scheduledStart: booking.starts_at,
          scheduledEnd: booking.ends_at,
          doorstepHandoff: booking.handoff_at,
          checkout: booking.checkout_at,
          hourlyRateCAD: booking.hourly_rate_cents / 100,
        }
      : null,
    caregiverCredentials: cg
      ? {
          "@type": "Person",
          name: cg.profile.full_name,
          receRegistration: cg.rece_number ?? undefined,
          verifiedCredentials: cg.credentials.filter((c) => c.status === "verified").map((c) => ({ type: c.type, title: c.title, issuer: c.issuer, validUntil: c.expires_on })),
        }
      : null,
    financials: { currency: "CAD", hours: Number(v.hours), careAmount: v.amount_cents / 100, employeeCopay: v.copay_cents / 100, employerFunded: (v.amount_cents - v.copay_cents) / 100 },
  }
  const digest = createHash("sha256").update(JSON.stringify(packet)).digest("hex")
  return { voucher: v, booking, caregiver: cg, employee: emp, employer: er, packet: { ...packet, contentDigest: { algorithm: "SHA-256", value: digest } }, digest }
}
