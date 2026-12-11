import { cache } from "react"
import { HOME_CITY, PROVINCE_ZONE } from "@/lib/constants"

export const DEFAULT_ZONE = PROVINCE_ZONE[HOME_CITY.province]

/** The clock for a person: their province's once they've set a location, otherwise Truro's. */
export function zoneFor(p?: { neighbourhood?: string | null; province?: string | null } | null) {
  return (p?.neighbourhood && PROVINCE_ZONE[p.province ?? ""]) || DEFAULT_ZONE
}

// One value per page request. requireUser() sets it from the signed-in person's
// profile, so server pages show local times without passing a zone everywhere.
// Browser components and server actions don't share it: pass the zone there.
const requestZone = cache(() => ({ value: DEFAULT_ZONE }))
export function setRequestZone(zone: string) {
  requestZone().value = zone
}
export const currentZone = () => requestZone().value

export function money(cents: number | null | undefined, opts: { decimals?: boolean } = {}) {
  const v = (cents ?? 0) / 100
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: opts.decimals === false ? 0 : 2,
    maximumFractionDigits: opts.decimals === false ? 0 : 2,
  }).format(v)
}

export function rate(cents: number) {
  return `${money(cents, { decimals: cents % 100 !== 0 })}/hr`
}

export function dateTime(iso: string | Date, opts: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: currentZone(),
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...opts,
  }).format(new Date(iso))
}

export function date(iso: string | Date, opts: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: currentZone(), year: "numeric", month: "short", day: "numeric", ...opts }).format(
    new Date(iso),
  )
}

export function time(iso: string | Date, zone = currentZone()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(new Date(iso))
}

export function hoursBetween(a: string, b: string) {
  return Math.max(0, (new Date(b).getTime() - new Date(a).getTime()) / 3_600_000)
}

/** Billed hours: actual handoff→checkout when known, otherwise the schedule. */
export function bookingHours(b: { starts_at: string; ends_at: string; handoff_at?: string | null; checkout_at?: string | null }) {
  return Math.round(hoursBetween(b.handoff_at ?? b.starts_at, b.checkout_at ?? b.ends_at) * 100) / 100
}

export function bookingTotalCents(b: Parameters<typeof bookingHours>[0] & { hourly_rate_cents: number }) {
  return Math.round(bookingHours(b) * b.hourly_rate_cents)
}

export function ageInMonths(birth: string, at = new Date()) {
  const d = new Date(birth)
  return (at.getFullYear() - d.getFullYear()) * 12 + (at.getMonth() - d.getMonth()) - (at.getDate() < d.getDate() ? 1 : 0)
}

export function ageLabel(birth: string) {
  const m = ageInMonths(birth)
  if (m < 24) return `${m} mo`
  const y = m / 12
  return `${Number.isInteger(Math.round(y * 2) / 2) ? Math.round(y) : (Math.round(y * 2) / 2).toFixed(1)} yrs`
}

export function ageBracket(birth: string) {
  const m = ageInMonths(birth)
  if (m < 18) return "Infant"
  if (m < 36) return "Toddler"
  if (m < 72) return "Preschool"
  return "School age"
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("")
}

export const SCENARIO_LABEL: Record<string, string> = {
  snow_day: "Snow day / closure",
  work_emergency: "Work emergency",
  caregiver_sick: "Caregiver sickness",
  extended: "Extended / late",
  standard: "Planned care",
}

export const STATUS_LABEL: Record<string, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  en_route: "En route",
  active: "Session active",
  completed: "Completed",
  cancelled: "Cancelled",
}

/** Great-circle distance in km. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

/** Minutes a time zone is ahead of UTC at a given instant. */
function offsetMinutes(at: Date, zone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"))
  return Math.round((asUTC - at.getTime()) / 60000)
}

/** "2026-12-14" + "08:30" on the clock in `zone` → ISO instant. */
export function zonedToISO(day: string, hhmm: string, zone: string) {
  const [y, m, d] = day.split("-").map(Number)
  const [hh, mm] = hhmm.split(":").map(Number)
  const naive = Date.UTC(y, m - 1, d, hh, mm)
  // Look the offset up twice: the first guess can land on the wrong side of a clock change.
  const guess = naive - offsetMinutes(new Date(naive), zone) * 60_000
  return new Date(naive - offsetMinutes(new Date(guess), zone) * 60_000).toISOString()
}

/** Today's date on the local clock, as YYYY-MM-DD. */
export function localToday(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000)
  return new Intl.DateTimeFormat("en-CA", { timeZone: currentZone(), year: "numeric", month: "2-digit", day: "2-digit" }).format(d)
}

/** ISO date (YYYY-MM-DD, UTC) `days` from now. */
export function isoDateFromNow(days = 0) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)
}

export function nowMs() {
  return Date.now()
}

/** "Good morning" / "Good afternoon" / "Good evening" on the local clock. */
export function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-CA", { timeZone: currentZone(), hour: "numeric", hourCycle: "h23" }).format(new Date()))
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"
}

/** Relative wording such as "in 2 days", "in 3 hours", "5 min ago". */
export function relative(iso: string, from = Date.now()) {
  const diff = new Date(iso).getTime() - from
  const abs = Math.abs(diff)
  const rtf = new Intl.RelativeTimeFormat("en-CA", { numeric: "auto" })
  if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), "minute")
  if (abs < 86_400_000) return rtf.format(Math.round(diff / 3_600_000), "hour")
  return rtf.format(Math.round(diff / 86_400_000), "day")
}
