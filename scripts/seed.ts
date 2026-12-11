/**
 * Demo data for Blossom, matching the Stitch designs.
 *
 *   npm run seed
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
 * Creates demo accounts (all with the password below). Run it against a
 * development project only, and delete these users before going live.
 */
import { createClient } from "@supabase/supabase-js"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local")
  process.exit(1)
}
const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
const PASSWORD = process.env.SEED_PASSWORD ?? "Blossom-demo-2026"

function must<T>(r: { data: T; error: { message: string } | null }, what: string): NonNullable<T> {
  if (r.error) throw new Error(`${what}: ${r.error.message}`)
  return r.data as NonNullable<T>
}

async function user(email: string, full_name: string, role: string) {
  const existing = await db.from("profiles").select("id").eq("email", email).maybeSingle()
  if (existing.data) return existing.data.id as string
  const { data, error } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name, role } })
  if (error) throw new Error(`create ${email}: ${error.message}`)
  return data.user.id
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
const daysAgo = (d: number, hour = 8) => {
  const t = new Date(Date.now() - d * 86_400_000)
  t.setUTCHours(hour + 5, 0, 0, 0) // ~Toronto local hour
  return t
}
const addHours = (d: Date, h: number) => new Date(d.getTime() + h * 3_600_000).toISOString()
const isoDate = (offsetDays: number) => new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10)

async function main() {
  console.log("Seeding Blossom demo data…")

  // ── people ──────────────────────────────────────────────
  const sarah = await user("sarah.parent@example.com", "Sarah Jenkins", "parent")
  const ops = await user("ops@example.com", "Jordan Okafor", "parent")
  const hr = await user("elena.hr@example.com", "Elena Rostova", "employer_admin")

  const caregivers = [
    { email: "claire@example.com", name: "Claire Tremblay", hood: "Leslieville", lat: 43.6629, lng: -79.3335, rate: 2800, years: 6, rece: "94218", infant: true, langs: ["English", "French"], phil: ["Play-based", "Montessori"], spec: ["Toddler language", "Sensory play"], headline: "Bilingual early childhood educator", bio: "Registered Early Childhood Educator with 6 years in infant sensory play and toddler language development. Former daycare lead in Riverdale.", rating: 4.98, reviews: 42, repeat: 5 },
    { email: "marcus@example.com", name: "Marcus Vance", hood: "Riverdale", lat: 43.6697, lng: -79.3527, rate: 2500, years: 3, rece: null, infant: true, langs: ["English"], phil: ["Forest school / nature"], spec: ["Outdoor play", "Gross motor"], headline: "Outdoor play specialist", bio: "Former forest-school instructor. Great with toddlers who need big outdoor days: physical exploration, gross-motor milestones and nature play.", rating: 4.9, reviews: 19, repeat: 3 },
    { email: "amina@example.com", name: "Amina Nour", hood: "Danforth / Greektown", lat: 43.6784, lng: -79.3489, rate: 3000, years: 8, rece: "88142", infant: true, langs: ["English", "French", "Arabic"], phil: ["Play-based"], spec: ["Infants", "Sleep routines"], headline: "Bilingual infant specialist", bio: "Infant specialist with eight years of newborn and infant care. Calm, routine-driven, and happy to follow your sleep plan to the minute.", rating: 4.95, reviews: 31, repeat: 4 },
    { email: "sophie@example.com", name: "Sophie Martin", hood: "The Beaches", lat: 43.6716, lng: -79.2966, rate: 3400, years: 10, rece: "104205", infant: true, langs: ["English", "French"], phil: ["Reggio Emilia"], spec: ["Pediatric first aid instructor"], headline: "Registered nurse & pediatric first aid instructor", bio: "Registered practical nurse who teaches pediatric first aid. Ideal for children with allergies or medical needs.", rating: 5.0, reviews: 6, repeat: 2 },
    { email: "maple.agency@example.com", name: "Maple Nanny Agency", hood: "Leaside", lat: 43.7047, lng: -79.3664, rate: 3500, years: 15, rece: null, infant: true, langs: ["English", "French", "Tagalog"], phil: ["Play-based"], spec: ["Guaranteed substitution", "Multi-caregiver"], headline: "Licensed agency: elite roster", bio: "Licensed Ontario agency with dual-caregiver redundancy. If your assigned nanny is delayed, an on-call specialist is dispatched within 40 minutes.", rating: 5.0, reviews: 118, repeat: 40, agency: true },
    { email: "ananya@example.com", name: "Ananya Sharma", hood: "Annex", lat: 43.6703, lng: -79.4072, rate: 2700, years: 5, rece: "88143", infant: false, langs: ["English", "Punjabi"], phil: ["Montessori"], spec: ["Weekend backup"], headline: "Montessori toddler educator", bio: "Montessori-certified toddler educator who loves practical-life activities and weekend backup care.", rating: 4.87, reviews: 22, repeat: 2 },
    { email: "david.applicant@example.com", name: "David O'Connor", hood: "Etobicoke", lat: 43.6205, lng: -79.5132, rate: 2400, years: 2, rece: null, infant: false, langs: ["English"], phil: [], spec: [], headline: "New applicant", bio: "Recently moved to Toronto; awaiting verification.", rating: 0, reviews: 0, repeat: 0, pending: true },
  ]

  const cg: Record<string, string> = {}
  for (const c of caregivers) {
    const id = await user(c.email, c.name, "caregiver")
    cg[c.name] = id
    must(await db.from("profiles").update({ neighbourhood: c.hood, city: "Toronto", province: "ON", lat: c.lat, lng: c.lng, phone: "416-555-0" + String(100 + Object.keys(cg).length) }).eq("id", id), "caregiver profile")
    must(
      await db
        .from("caregivers")
        .update({
          kind: c.agency ? "agency" : "independent",
          headline: c.headline,
          bio: c.bio,
          hourly_rate_cents: c.rate,
          years_experience: c.years,
          infant_experience: c.infant,
          languages: c.langs,
          philosophies: c.phil,
          specialties: c.spec,
          rece_number: c.rece,
          rating: c.rating,
          review_count: c.reviews,
          repeat_families: c.repeat,
          insured_amount_cents: c.agency ? 500_000_000 : null,
        })
        .eq("id", id),
      "caregiver",
    )
    await db.from("credentials").delete().eq("caregiver_id", id)
    if (c.pending) {
      must(await db.from("credentials").insert([
        { caregiver_id: id, type: "gov_id", title: "Ontario driver's licence", issuer: "ServiceOntario", status: "pending" },
        { caregiver_id: id, type: "vsc", title: "Police Vulnerable Sector Check", issuer: "Toronto Police Service", reference: "TPS-2026-1182", status: "pending" },
      ], { defaultToNull: false }), "pending creds")
    } else {
      must(await db.from("credentials").insert([
        { caregiver_id: id, type: "vsc", title: "Police Vulnerable Sector Check", issuer: "Toronto Police Service", reference: `TPS-2025-${Math.floor(1000 + Math.random() * 8999)}`, issued_on: isoDate(-400), expires_on: c.name === "Ananya Sharma" ? isoDate(20) : isoDate(700), status: "verified", risk_score: 0.02, reviewed_at: hoursAgo(9000) },
        { caregiver_id: id, type: "cpr", title: "Red Cross Standard First Aid & CPR-C", issuer: "Canadian Red Cross", issued_on: isoDate(-300), expires_on: isoDate(800), status: "verified", risk_score: 0.01, reviewed_at: hoursAgo(7000) },
        { caregiver_id: id, type: "gov_id", title: "Government photo ID", issuer: "ServiceOntario", status: "verified", reviewed_at: hoursAgo(9000) },
        ...(c.rece ? [{ caregiver_id: id, type: "rece", title: `RECE #${c.rece}`, issuer: "College of Early Childhood Educators", status: "verified", reviewed_at: hoursAgo(9000) }] : []),
      ], { defaultToNull: false }), "creds")
    }
  }

  // ── ops + employer ──────────────────────────────────────
  must(await db.from("profiles").update({ role: "ops_admin" }).eq("id", ops), "ops role")
  const found = await db.from("employers").select("id").eq("name", "Maplewood Technologies").maybeSingle()
  const employer = found.data ?? must(await db.from("employers").insert({ name: "Maplewood Technologies", hq_city: "Toronto, ON", business_number: "80234 1120 RC0001", pool_budget_cents: 35_000_000 }).select("id").single(), "employer")
  must(await db.from("profiles").update({ employer_id: employer.id }).eq("id", hr), "hr employer")

  // ── Sarah's family ──────────────────────────────────────
  must(await db.from("profiles").update({ neighbourhood: "The Beaches", city: "Toronto", province: "ON", lat: 43.6716, lng: -79.2966, phone: "416-555-0192" }).eq("id", sarah), "sarah")
  await db.from("children").delete().eq("parent_id", sarah)
  const kids = must(
    await db
      .from("children")
      .insert([
        { parent_id: sarah, first_name: "Leo", last_name: "Jenkins", birth_date: isoDate(-912), allergies: "Severe peanut and tree nut allergy (anaphylaxis). Dual EpiPens on the kitchen counter magnetic rack, marked with a red cross. No shared baking.", allergy_severe: true, medical_notes: "Dairy-sensitive digestion; oat milk preferred.", sleep_routine: "Nap 1:00–2:30 PM. White noise machine on 'Rain', medium volume. Self-settles within 10 minutes if curtains are drawn.", comfort_items: "Blue knitted bunny (at the foot of the crib)", household_rules: "Zero screens. 30 minutes of quiet picture books before nap. Outdoor stroller walks encouraged in dry weather.", feeding_notes: "Sliced apples and oat biscuits for snack." },
        { parent_id: sarah, first_name: "Maya", last_name: "Jenkins", birth_date: isoDate(-335), allergies: null, allergy_severe: false, medical_notes: null, household_rules: null, sleep_routine: "Naps 10:00–11:30 AM and 2:00 PM in the sleep sack; Dohm white noise at 45 dB.", comfort_items: "Sheepskin rug for tummy time", feeding_notes: "180 ml breast-milk bottle at 10:00, ready in the fridge drawer." },
      ], { defaultToNull: false })
      .select("id, first_name"),
    "children",
  )
  const leo = kids.find((k) => k.first_name === "Leo")!.id
  const maya = kids.find((k) => k.first_name === "Maya")!.id
  await db.from("family_contacts").delete().eq("parent_id", sarah)
  must(await db.from("family_contacts").insert([
    { parent_id: sarah, name: "Sarah Jenkins", relation: "Mother (primary)", phone: "416-555-0192", note: "Working from home (den)", authorized_pickup: true, escalation_order: 1 },
    { parent_id: sarah, name: "David Jenkins", relation: "Father", phone: "416-555-0184", note: "Downtown office (30 min away)", authorized_pickup: true, escalation_order: 2 },
    { parent_id: sarah, name: "Dr. Aris Thorne", relation: "Pediatrician", phone: "416-864-6060", note: "St. Michael's Clinic", authorized_pickup: false, escalation_order: null },
    { parent_id: sarah, name: "Grandma Eleanor", relation: "Grandmother", phone: "416-555-0131", note: null, authorized_pickup: true, escalation_order: 3 },
  ], { defaultToNull: false }), "contacts")
  must(await db.from("circle_settings").upsert({ parent_id: sarah, max_rate_cents: 3500, auto_confirm: true, voice_call: true, home_address: "142 Glen Stewart Cres, Toronto, ON" }), "settings")
  await db.from("care_circle_members").delete().eq("parent_id", sarah)
  must(await db.from("care_circle_members").insert([
    { parent_id: sarah, caregiver_id: cg["Claire Tremblay"], tier: 1, priority: 1 },
    { parent_id: sarah, caregiver_id: cg["Marcus Vance"], tier: 1, priority: 2 },
    { parent_id: sarah, caregiver_id: cg["Amina Nour"], tier: 2, priority: 1 },
    { parent_id: sarah, caregiver_id: cg["Sophie Martin"], tier: 2, priority: 2 },
    { parent_id: sarah, caregiver_id: cg["Maple Nanny Agency"], tier: 3, priority: 1 },
  ], { defaultToNull: false }), "circle")

  // ── employees ───────────────────────────────────────────
  await db.from("employees").delete().eq("employer_id", employer.id)
  const staff = [
    ["Sarah Jenkins", "sarah.parent@example.com", "Staff Infrastructure Engineer", "Engineering", "Toronto HQ", "standard", 10, 0],
    ["Marcus Liu", "marcus.liu@example.com", "Principal Engineer", "Engineering", "Toronto HQ", "executive", 15, 4],
    ["Priya Nair", "priya.nair@example.com", "Senior Product Manager", "Product & UX", "Waterloo Hub", "standard", 10, 0],
    ["Alex Chen", "alex.chen@example.com", "Director, Core Engineering", "Engineering", "Toronto HQ", "executive", 15, 15],
    ["Chloe Tremblay", "chloe.t@example.com", "Senior Legal Counsel", "Legal & Policy", "Remote, Ontario", "parental", 20, 2],
    ["Devon Adebayo", "devon.a@example.com", "Staff Product Designer", "Product & UX", "Toronto HQ", "standard", 10, 5],
    ["Emilie Leblanc", "emilie.l@example.com", "Enterprise Account Executive", "Sales", "Montreal", "standard", 10, 1],
  ] as const
  const emps = must(
    await db
      .from("employees")
      .insert(staff.map(([full_name, email, title, department, hub, tier, allot, used]) => ({ employer_id: employer.id, full_name, email, title, department, hub, tier, allotment_days: allot, used_days: used, status: used >= allot ? "exhausted" : "active" })), { defaultToNull: false })
      .select("id, full_name, hub"),
    "employees",
  )
  const empId = (n: string) => emps.find((e) => e.full_name === n)!.id
  must(await db.from("employee_dependents").insert([
    { employee_id: empId("Sarah Jenkins"), name: "Maya", birth_date: isoDate(-335), verified: true },
    { employee_id: empId("Sarah Jenkins"), name: "Leo", birth_date: isoDate(-912), verified: true },
    { employee_id: empId("Alex Chen"), name: "Sophie", birth_date: isoDate(-6 * 365), verified: true },
    { employee_id: empId("Priya Nair"), name: "Ananya", birth_date: isoDate(-120), verified: false },
    { employee_id: empId("Devon Adebayo"), name: "Kiran", birth_date: isoDate(-6 * 365), verified: true },
  ], { defaultToNull: false }), "dependents")

  // ── bookings: history (for tax), one live session, one upcoming request ──
  await db.from("bookings").delete().eq("parent_id", sarah)
  const history: [string, number, number, string | null][] = [
    ["Claire Tremblay", 60, 8.5, "snow_day"],
    ["Ananya Sharma", 75, 6, null],
    ["Marcus Vance", 85, 5, "work_emergency"],
    ["Claire Tremblay", 95, 8, null],
    ["Claire Tremblay", 120, 7.5, null],
    ["Amina Nour", 140, 8, "snow_day"],
  ]
  const rates: Record<string, number> = Object.fromEntries(caregivers.map((c) => [c.name, c.rate]))
  for (const [name, ago, hrs, disruption] of history) {
    const start = daysAgo(ago)
    const b = must(
      await db
        .from("bookings")
        .insert({ parent_id: sarah, caregiver_id: cg[name], kind: disruption ? "emergency" : "standard", status: "completed", starts_at: start.toISOString(), ends_at: addHours(start, hrs), handoff_at: start.toISOString(), checkout_at: addHours(start, hrs), hourly_rate_cents: rates[name], address: "142 Glen Stewart Cres, Toronto", disruption, employee_id: disruption ? empId("Sarah Jenkins") : null })
        .select("id")
        .single(),
      "history booking",
    )
    must(await db.from("booking_children").insert(name === "Ananya Sharma" ? [{ booking_id: b.id, child_id: maya }] : name === "Marcus Vance" ? [{ booking_id: b.id, child_id: leo }] : [{ booking_id: b.id, child_id: leo }, { booking_id: b.id, child_id: maya }], { defaultToNull: false }), "bc")
    if (disruption) {
      must(await db.from("vouchers").insert({ employer_id: employer.id, employee_id: empId("Sarah Jenkins"), booking_id: b.id, hours: hrs, amount_cents: Math.round(hrs * rates[name]), copay_cents: 1500, reason: disruption, hub: "Toronto HQ", audited: ago > 80, created_at: addHours(start, hrs) }), "voucher")
    }
  }
  must(await db.from("employees").update({ used_days: 3 }).eq("id", empId("Sarah Jenkins")), "sarah used")
  // extra vouchers for other employees
  const others: [string, string, number][] = [["Marcus Liu", "snow_day", 8], ["Devon Adebayo", "snow_day", 8], ["Alex Chen", "caregiver_sick", 7.5], ["Emilie Leblanc", "work_emergency", 6.5], ["Chloe Tremblay", "extended", 4]]
  for (const [n, reason, hrs] of others) {
    must(await db.from("vouchers").insert({ employer_id: employer.id, employee_id: empId(n), hours: hrs, amount_cents: Math.round(hrs * 3200), copay_cents: 1500, reason, hub: emps.find((e) => e.full_name === n)!.hub, audited: reason !== "extended", created_at: hoursAgo(24 * (5 + hrs)) }), "voucher2")
  }

  // live session today with Claire
  const liveStart = new Date(Date.now() - 3.5 * 3_600_000)
  const live = must(
    await db
      .from("bookings")
      .insert({ parent_id: sarah, caregiver_id: cg["Claire Tremblay"], kind: "emergency", status: "active", starts_at: liveStart.toISOString(), ends_at: addHours(liveStart, 8.5), handoff_at: liveStart.toISOString(), hourly_rate_cents: 2800, address: "142 Glen Stewart Cres, Toronto", disruption: "snow_day", employee_id: empId("Sarah Jenkins") })
      .select("id")
      .single(),
    "live booking",
  )
  must(await db.from("booking_children").insert([{ booking_id: live.id, child_id: leo }, { booking_id: live.id, child_id: maya }], { defaultToNull: false }), "live kids")
  must(await db.from("passport_shares").insert({ parent_id: sarah, caregiver_id: cg["Claire Tremblay"], booking_id: live.id, expires_at: addHours(liveStart, 10.5) }), "share")
  const ev = (h: number, kind: string, title: string, body: string) => ({ booking_id: live.id, author_id: cg["Claire Tremblay"], kind, title, body, occurred_at: addHours(liveStart, h) })
  must(await db.from("session_events").insert([
    ev(0, "handoff", "Doorstep handoff confirmed", "PIN verified at the front foyer. Leo and Maya greeted Claire with excitement. Routine guidelines verified."),
    ev(0.75, "meal", "Morning nutrition & hydration", "Sliced Gala apples and oat biscuits with water. Both finished their portions."),
    ev(2, "activity", "Outdoor nature walk", "Double-stroller walk to the Glen Stewart Park trails. Spotted red squirrels; both children bundled in windbreakers."),
    ev(3.25, "milestone", "Snow play & fine motor", "Leo built a tiny snow sculpture with pine cones, great grip and focus. Maya enjoyed watching from the stroller."),
  ], { defaultToNull: false }), "events")

  // upcoming request with Marcus
  const next = daysAgo(-2)
  const req = must(await db.from("bookings").insert({ parent_id: sarah, caregiver_id: cg["Marcus Vance"], status: "requested", starts_at: next.toISOString(), ends_at: addHours(next, 8), hourly_rate_cents: 2500, address: "142 Glen Stewart Cres, Toronto", notes: "Leo would love a long outdoor walk if it's dry." }).select("id").single(), "request")
  must(await db.from("booking_children").insert({ booking_id: req.id, child_id: leo }), "req kid")

  // conversation
  const conv = must(await db.from("conversations").upsert({ parent_id: sarah, caregiver_id: cg["Claire Tremblay"] }, { onConflict: "parent_id,caregiver_id" }).select("id").single(), "conv")
  await db.from("messages").delete().eq("conversation_id", conv.id)
  must(await db.from("messages").insert([
    { conversation_id: conv.id, sender_id: cg["Claire Tremblay"], body: "Morning settling went smoothly! Leo picked out 'The Snowy Day' right away, and Maya enjoyed tummy time on the sheepskin rug.", created_at: addHours(liveStart, 0.6) },
    { conversation_id: conv.id, sender_id: sarah, body: "Wonderful, thank you Claire! Maya's 10:00 bottle is in the fridge drawer, and Leo has extra mittens in the hallway cubby.", created_at: addHours(liveStart, 0.65) },
    { conversation_id: conv.id, sender_id: cg["Claire Tremblay"], body: "Bottle finished (180 ml, right on schedule)! Gearing Leo up for outdoor snow play now in his waterproof gear.", created_at: addHours(liveStart, 2) },
  ], { defaultToNull: false }), "messages")

  // a closed incident for the ops log
  const last = must(await db.from("bookings").select("id").eq("parent_id", sarah).eq("status", "completed").order("starts_at", { ascending: false }).limit(1).single(), "last")
  await db.from("incidents").delete().eq("booking_id", last.id)
  must(await db.from("incidents").insert({ booking_id: last.id, caregiver_id: cg["Claire Tremblay"], child_id: leo, severity: "minor", summary: "Scraped knee during outdoor park play", details: "Minor tumble on cedar mulch near the swings. Cleaned with saline, antiseptic wipe and a bandage. Leo went straight back to playing.", parent_acknowledged_at: hoursAgo(24 * 60 - 1), closed_at: hoursAgo(24 * 59) }), "incident")

  console.log(`
Done. Sign in at /login with password "${PASSWORD}":
  Parent              sarah.parent@example.com
  Caregiver           claire@example.com   (also marcus@, amina@, sophie@, ananya@, maple.agency@)
  New applicant       david.applicant@example.com
  Employer admin      elena.hr@example.com
  Trust & safety ops  ops@example.com`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
