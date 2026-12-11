import { ageInMonths, bookingHours, bookingTotalCents, date } from "@/lib/format"
import { CRA_LIMIT_7_TO_16, CRA_LIMIT_UNDER_7 } from "@/lib/constants"
import type { Bill, Booking, Child } from "@/lib/types"

export type TaxBooking = Booking & {
  caregiver: { id: string; rece_number: string | null; profile: { full_name: string; avatar_url: string | null } }
  booking_children: { child_id: string }[]
}

/** Annual child care expense summary (line 21400, Form T778 inputs). */
export function summarizeYear(bookings: TaxBooking[], children: Child[], year: number, bills: Bill[] = []) {
  // A family can only claim what it pays itself, so leave out an employer's share and refunds.
  const bill = new Map(bills.map((b) => [b.booking_id, b]))
  const yearEnd = new Date(Date.UTC(year, 11, 31))
  const done = bookings.filter((b) => b.status === "completed" && Number(date(b.starts_at, { month: undefined, day: undefined })) === year)

  const perChild = new Map<string, number>()
  const perCaregiver = new Map<string, { name: string; avatar: string | null; rece: string | null; sessions: number; hours: number; cents: number }>()
  let total = 0
  for (const b of done) {
    const own = bill.get(b.id)
    const cents = own?.payment_status === "refunded" ? 0 : (own?.due_cents ?? bookingTotalCents(b))
    total += cents
    const kids = b.booking_children.map((x) => x.child_id)
    kids.forEach((k) => perChild.set(k, (perChild.get(k) ?? 0) + Math.round(cents / Math.max(1, kids.length))))
    const c = perCaregiver.get(b.caregiver.id) ?? { name: b.caregiver.profile.full_name, avatar: b.caregiver.profile.avatar_url, rece: b.caregiver.rece_number, sessions: 0, hours: 0, cents: 0 }
    c.sessions += 1
    c.hours += bookingHours(b)
    c.cents += cents
    perCaregiver.set(b.caregiver.id, c)
  }

  const childRows = children
    .map((ch) => {
      const months = ageInMonths(ch.birth_date, yearEnd)
      const limit = months < 84 ? CRA_LIMIT_UNDER_7 : months < 204 ? CRA_LIMIT_7_TO_16 : 0
      const paid = perChild.get(ch.id) ?? 0
      return { child: ch, paid, limit, claimable: Math.min(paid, limit), bracket: months < 84 ? "Under 7" : months < 204 ? "Age 7–16" : "Not eligible" }
    })
    .filter((r) => r.paid > 0 || r.limit > 0)

  return {
    bookings: done,
    total,
    claimable: childRows.reduce((n, r) => n + r.claimable, 0),
    limitTotal: childRows.reduce((n, r) => n + r.limit, 0),
    childRows,
    caregivers: [...perCaregiver.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.cents - a.cents),
  }
}
