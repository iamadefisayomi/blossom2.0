export type Role = "parent" | "caregiver" | "employer_admin" | "ops_admin"

export type Profile = {
  id: string
  role: Role
  full_name: string
  avatar_url: string | null
  neighbourhood: string | null
  city: string | null
  province: string | null
  lat: number | null
  lng: number | null
  employer_id: string | null
}

/** Columns of `profiles` the API may read (email and phone are hidden). */
export const PROFILE_COLUMNS = "id, role, full_name, avatar_url, neighbourhood, city, province, lat, lng, employer_id"

export type Caregiver = {
  id: string
  kind: "independent" | "agency"
  headline: string | null
  bio: string | null
  hourly_rate_cents: number
  years_experience: number
  infant_experience: boolean
  languages: string[]
  philosophies: string[]
  specialties: string[]
  rece_number: string | null
  rating: number
  review_count: number
  repeat_families: number
  available: boolean
  insured_amount_cents: number | null
}

export type CredentialType = "vsc" | "first_aid" | "cpr" | "rece" | "gov_id" | "other"
export type CredentialStatus = "pending" | "verified" | "renewal_sent" | "flagged" | "rejected"

export type Credential = {
  id: string
  caregiver_id: string
  type: CredentialType
  title: string
  issuer: string | null
  reference: string | null
  issued_on: string | null
  expires_on: string | null
  status: CredentialStatus
  risk_score: number | null
  document_path: string | null
  review_note: string | null
  reviewed_at: string | null
  created_at: string
}

export type Child = {
  id: string
  parent_id: string
  first_name: string
  last_name: string | null
  birth_date: string
  photo_path: string | null
  allergies: string | null
  allergy_severe: boolean
  medical_notes: string | null
  sleep_routine: string | null
  comfort_items: string | null
  household_rules: string | null
  feeding_notes: string | null
}

export type FamilyContact = {
  id: string
  name: string
  relation: string
  phone: string | null
  note: string | null
  authorized_pickup: boolean
  escalation_order: number | null
}

export type BookingStatus = "requested" | "confirmed" | "en_route" | "active" | "completed" | "cancelled"
export type Scenario = "snow_day" | "work_emergency" | "caregiver_sick" | "extended"

export type Booking = {
  id: string
  code: string
  parent_id: string
  caregiver_id: string
  kind: "standard" | "emergency"
  status: BookingStatus
  starts_at: string
  ends_at: string
  hourly_rate_cents: number
  notes: string | null
  disruption: Scenario | null
  handoff_at: string | null
  checkout_at: string | null
  employee_id: string | null
  created_at: string
}

/** Columns of `bookings` the API may read. The door PIN and street address are left out: see my_handoff_pin() and booking_address(). */
export const BOOKING_COLUMNS =
  "id, code, parent_id, caregiver_id, kind, status, starts_at, ends_at, hourly_rate_cents, notes, disruption, handoff_at, checkout_at, employee_id, created_at"

export type PaymentStatus = "pending" | "processing" | "paid" | "failed" | "cancelled" | "refunded"
export type Payment = {
  id: string
  payer_id: string
  booking_id: string | null
  invoice_id: string | null
  amount_cents: number
  fee_bps: number
  currency: string
  status: PaymentStatus
  stripe_session_id: string | null
  stripe_payment_intent_id: string | null
  receipt_url: string | null
  created_at: string
  paid_at: string | null
  refunded_at: string | null
}

/** One row of my_booking_bills(): a completed booking and what the family owes for it. */
export type Bill = {
  booking_id: string
  due_cents: number
  employer_cents: number
  payment_status: "processing" | "paid" | "refunded" | null
  paid_at: string | null
  receipt_url: string | null
}

export type Transfer = {
  id: string
  payment_id: string
  booking_id: string
  caregiver_id: string
  amount_cents: number
  fee_cents: number
  status: "waiting" | "sent" | "reversed"
  created_at: string
  sent_at: string | null
}

export type Review = { id: string; booking_id: string; author_name: string; rating: number; body: string | null; created_at: string }

export type EventKind = "handoff" | "meal" | "nap" | "activity" | "milestone" | "incident" | "note" | "checkout"

export type SessionEvent = {
  id: string
  booking_id: string
  author_id: string
  kind: EventKind
  title: string
  body: string | null
  photo_path: string | null
  occurred_at: string
}

export type Message = {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  attachment_path: string | null
  created_at: string
}
