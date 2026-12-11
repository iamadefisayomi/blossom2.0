/**
 * Runs every migration in an in-memory Postgres (PGlite) with small stand-ins
 * for Supabase's auth schema and roles, then checks the money and permission
 * rules as each kind of user. Nothing here touches the real project.
 *
 *   npm run test:db
 */
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { before, test } from "node:test"
import { PGlite } from "@electric-sql/pglite"
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto"

const db = new PGlite({ extensions: { pgcrypto } })
const U = {
  parent: "00000000-0000-4000-8000-000000000001",
  other: "00000000-0000-4000-8000-000000000002",
  cg: "00000000-0000-4000-8000-000000000003",
  unvetted: "00000000-0000-4000-8000-000000000004",
  boss: "00000000-0000-4000-8000-000000000005",
  ops: "00000000-0000-4000-8000-000000000006",
}
type Row = Record<string, never> & { [k: string]: unknown }

/** Run SQL the way the API would: as `authenticated` with this user's id. */
async function as(user: string | null, sql: string, params: unknown[] = []): Promise<Row[]> {
  await db.exec("begin")
  try {
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""])
    await db.exec(`set local role ${user ? "authenticated" : "anon"}`)
    const r = await db.query<Row>(sql, params)
    await db.exec("commit")
    return r.rows
  } catch (e) {
    await db.exec("rollback")
    throw e
  }
}
const admin = async (sql: string, params: unknown[] = []) => (await db.query<Row>(sql, params)).rows
const denied = (p: Promise<unknown>, re = /permission denied|row-level security/) => assert.rejects(p, re)

let seq = 0
async function booking(status: string, { hours = 8, rate = 3000, startsIn = 24, employee = null as string | null, cg = U.cg } = {}) {
  seq++
  const [b] = await admin(
    `insert into bookings (parent_id, caregiver_id, status, starts_at, ends_at, hourly_rate_cents, handoff_pin, employee_id)
     values ($1,$2,$3, now() + make_interval(hours => $4), now() + make_interval(hours => $5), $6, '1234', $7) returning id`,
    [U.parent, cg, status, startsIn + seq * 100, startsIn + seq * 100 + hours, rate, employee],
  )
  return b.id as string
}

before(async () => {
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create publication supabase_realtime;`)
  const dir = "supabase/migrations"
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(`${dir}/${f}`, "utf8"))
  const people: [string, string, string][] = [
    [U.parent, "parent", "Sarah Jenkins"], [U.other, "parent", "Omar Aziz"], [U.cg, "caregiver", "Claire Tremblay"],
    [U.unvetted, "caregiver", "New Person"], [U.boss, "employer_admin", "Elena Rostova"], [U.ops, "parent", "Jordan Okafor"],
  ]
  for (const [id, role, name] of people)
    await admin("insert into auth.users values ($1, $2, $3)", [id, `${id.slice(-1)}@example.com`, JSON.stringify({ role, full_name: name })])
  await admin("update profiles set role = 'ops_admin' where id = $1", [U.ops])
  await admin("insert into credentials (caregiver_id, type, title, status) values ($1,'vsc','VSC','verified'), ($1,'first_aid','First aid','verified')", [U.cg])
  await admin("update profiles set lat = 45.3657, lng = -63.2865, neighbourhood = 'Downtown Truro' where id = any($1)", [[U.parent, U.cg]])
  await admin("update caregivers set rating = 5, review_count = 3, hourly_rate_cents = 3000 where id = $1", [U.cg])
})

test("sign-up can't create an operations admin", async () => {
  const id = "00000000-0000-4000-8000-00000000000a"
  await admin("insert into auth.users values ($1, 'x@example.com', $2)", [id, JSON.stringify({ role: "ops_admin" })])
  assert.equal((await admin("select role from profiles where id = $1", [id]))[0].role, "parent")
  await denied(as(id, "update profiles set role = 'ops_admin' where id = $1", [id]))
})

test("signed-out visitors can't read any table", async () => {
  const tables = await admin("select tablename from pg_tables where schemaname = 'public'")
  for (const t of tables) await denied(as(null, `select * from public.${t.tablename} limit 1`))
})

test("every table has row-level security on", async () => {
  assert.deepEqual(await admin("select tablename from pg_tables where schemaname = 'public' and not rowsecurity"), [])
})

test("booking requests: price, code and status come from the database", async () => {
  const [b] = await as(U.parent, `insert into bookings (parent_id, caregiver_id, starts_at, ends_at, hourly_rate_cents)
    values ($1,$2, now() + interval '9 days', now() + interval '9 days 4 hours', 1) returning id, status, hourly_rate_cents`, [U.parent, U.cg])
  assert.equal(b.hourly_rate_cents, 3000)
  assert.equal(b.status, "requested")
  const bad = (cg: string, from: string, to: string) =>
    as(U.parent, `insert into bookings (parent_id, caregiver_id, starts_at, ends_at, hourly_rate_cents) values ($1,$2, now() + $3::interval, now() + $4::interval, 1)`, [U.parent, cg, from, to])
  await assert.rejects(bad(U.unvetted, "1 day", "2 days"), /not taking bookings/)
  await assert.rejects(bad(U.cg, "-2 days", "-1 day"), /already passed/)
  await assert.rejects(bad(U.cg, "1 day", "4 days"), /24 hours/)
})

test("caregivers can't see the door PIN, change the bill, or double-book", async () => {
  const id = await booking("requested")
  await denied(as(U.cg, "select handoff_pin from bookings where id = $1", [id]))
  await denied(as(U.cg, "select * from bookings where id = $1", [id]))
  await denied(as(U.cg, "update bookings set ends_at = ends_at + interval '5 hours' where id = $1", [id]))
  await denied(as(U.cg, "update bookings set hourly_rate_cents = 9900 where id = $1", [id]))
  assert.equal((await as(U.cg, "select my_handoff_pin($1) p", [id]))[0].p, null)
  assert.equal((await as(U.other, "select my_handoff_pin($1) p", [id]))[0].p, null)
  assert.equal((await as(U.parent, "select my_handoff_pin($1) p", [id]))[0].p, "1234")
  const [b] = await admin("select starts_at, ends_at from bookings where id = $1", [id])
  await admin("insert into bookings (parent_id, caregiver_id, status, starts_at, ends_at, hourly_rate_cents) values ($1,$2,'confirmed',$3,$4,3000)", [U.other, U.cg, b.starts_at, b.ends_at])
  await assert.rejects(as(U.cg, "update bookings set status = 'confirmed' where id = $1", [id]), /already have a booking/)
})

test("a street address reaches the caregiver only once the booking is confirmed", async () => {
  const id = await booking("requested")
  await admin("update bookings set address = '1 Elm St' where id = $1", [id])
  const see = async (u: string) => (await as(u, "select booking_address($1) a", [id]))[0].a
  await denied(as(U.cg, "select address from bookings where id = $1", [id]))
  assert.equal(await see(U.parent), "1 Elm St")
  assert.equal(await see(U.cg), null)
  await admin("update bookings set status = 'confirmed' where id = $1", [id])
  assert.equal(await see(U.cg), "1 Elm St")
  assert.equal(await see(U.other), null)
  await denied(as(U.cg, "select address from dispatches"))
})

test("parents can cancel before the day, but never confirm or undo a session", async () => {
  const id = await booking("requested")
  await assert.rejects(as(U.parent, "update bookings set status = 'confirmed' where id = $1", [id]), /no longer be cancelled/)
  await as(U.parent, "update bookings set status = 'cancelled' where id = $1", [id])
  const done = await booking("completed")
  await assert.rejects(as(U.parent, "update bookings set status = 'cancelled' where id = $1", [done]), /no longer be cancelled/)
})

test("door PIN locks after five wrong guesses", async () => {
  const id = await booking("confirmed")
  const guess = async (pin: string) => (await as(U.cg, "select verify_handoff($1, $2) r", [id, pin]))[0].r
  for (let i = 0; i < 4; i++) assert.equal(await guess("0000"), "wrong")
  assert.equal(await guess("0000"), "locked")
  assert.equal(await guess("1234"), "locked")
  await admin("update handoff_attempts set locked_until = now() - interval '1 minute' where booking_id = $1", [id])
  assert.equal(await guess("1234"), "ok")
  assert.equal((await admin("select status from bookings where id = $1", [id]))[0].status, "active")
  await assert.rejects(as(U.other, "select verify_handoff($1, '1234')", [id]), /not your booking/)
})

test("caregivers can't edit their own rating", async () => {
  await denied(as(U.cg, "update caregivers set rating = 5, review_count = 999 where id = $1", [U.cg]))
  await as(U.cg, "update caregivers set headline = 'Hi' where id = $1", [U.cg])
})

test("reviews: one per completed booking, by the family, and the average moves", async () => {
  const id = await booking("completed")
  const open = await booking("confirmed")
  const review = (user: string, b: string, stars = 1) => as(user, "insert into reviews (booking_id, parent_id, rating, body) values ($1,$2,$3,'ok')", [b, user, stars])
  await assert.rejects(review(U.other, id), /only completed bookings/)
  await assert.rejects(review(U.parent, open), /only completed bookings/)
  await review(U.parent, id)
  await assert.rejects(review(U.parent, id), /duplicate key/)
  const [c] = await admin("select rating, review_count from caregivers where id = $1", [U.cg])
  assert.equal(Number(c.rating), 4)
  assert.equal(c.review_count, 4)
  assert.equal((await as(U.other, "select author_name from reviews"))[0].author_name, "Sarah J.")
})

test("users can't write money records or call money functions", async () => {
  const id = await booking("completed")
  await denied(as(U.parent, "insert into payments (payer_id, booking_id, amount_cents, status) values ($1,$2,50,'paid')", [U.parent, id]))
  await denied(as(U.parent, "select open_booking_payment($1,$2,0)", [U.parent, id]))
  await denied(as(U.parent, "select settle_payment($1,'','','')", [id]))
  await denied(as(U.parent, "select refund_payment($1)", [id]))
  await denied(as(U.cg, "update payout_accounts set payouts_enabled = true"))
  for (const t of ["billing_customers", "stripe_events", "handoff_attempts"]) await denied(as(U.ops, `select * from ${t}`))
})

test("family payment: right amount, paid once, caregiver's share queued", async () => {
  const id = await booking("completed", { hours: 8, rate: 3000 })
  await assert.rejects(admin("select open_booking_payment($1,$2,1000)", [U.other, id]), /not your booking/)
  const [p] = await admin("select * from open_booking_payment($1,$2,1000)", [U.parent, id])
  assert.equal(p.amount_cents, 24000)
  const [again] = await admin("select * from open_booking_payment($1,$2,1000)", [U.parent, id])
  assert.equal(again.id, p.id)
  assert.equal((await admin("select settle_payment($1,'pi_1','ch_1','https://r') s", [p.id]))[0].s, true)
  assert.equal((await admin("select settle_payment($1,'pi_1','ch_1','https://r') s", [p.id]))[0].s, false)
  const t = await admin("select amount_cents, fee_cents, status from transfers where payment_id = $1", [p.id])
  assert.deepEqual(t, [{ amount_cents: 21600, fee_cents: 2400, status: "waiting" }])
  await assert.rejects(admin("select open_booking_payment($1,$2,0)", [U.parent, id]), /already paid/)
  assert.equal((await as(U.parent, "select id from payments where id = $1", [p.id])).length, 1)
  assert.equal((await as(U.other, "select id from payments where id = $1", [p.id])).length, 0)
  assert.equal((await as(U.cg, "select id from transfers where payment_id = $1", [p.id])).length, 1)
  await admin("select refund_payment($1)", [p.id])
  assert.equal((await admin("select status from transfers where payment_id = $1", [p.id]))[0].status, "reversed")
})

test("unfinished bookings can't be paid", async () => {
  const id = await booking("confirmed")
  await assert.rejects(admin("select open_booking_payment($1,$2,0)", [U.parent, id]), /not finished/)
})

test("employer-funded care: family pays the copay, the invoice covers the rest", async () => {
  await as(U.boss, "select create_employer('Maple','Toronto','',100000)")
  const [{ employer_id: emp }] = await admin("select employer_id from profiles where id = $1", [U.boss])
  const [e] = await as(U.boss, "insert into employees (employer_id, full_name, email) values ($1,'Sarah Jenkins','1@example.com') returning id", [emp])
  await denied(as(U.boss, "update employees set profile_id = $1 where id = $2", [U.other, e.id]))
  const id = await booking("active", { hours: 4, rate: 2500, employee: e.id as string, startsIn: -400 - (seq + 1) * 100 })
  await admin("update bookings set handoff_at = now() - interval '4 hours' where id = $1", [id])
  await as(U.cg, "select checkout_session($1, 'Great day')", [id])
  const [p] = await admin("select * from open_booking_payment($1,$2,1000)", [U.parent, id])
  assert.equal(p.amount_cents, 1500)
  const [bill] = await as(U.parent, "select due_cents, employer_cents, payment_status from my_booking_bills() where booking_id = $1", [id])
  assert.deepEqual(bill, { due_cents: 1500, employer_cents: 8500, payment_status: null })
  assert.equal((await as(U.other, "select * from my_booking_bills()")).length, 0)

  await denied(as(U.boss, "insert into invoices (employer_id, number, period_start, period_end, amount_cents) values ($1,'X','2026-01-01','2026-01-31',1)", [emp]))
  await denied(as(U.boss, "update vouchers set amount_cents = 1"))
  const [{ inv }] = await as(U.boss, "select generate_invoice((now() at time zone 'America/Halifax')::date) inv")
  await assert.rejects(as(U.boss, "select generate_invoice((now() at time zone 'America/Halifax')::date)"), /No uninvoiced/)
  await denied(as(U.boss, "update invoices set status = 'paid' where id = $1", [inv]))
  await assert.rejects(as(U.boss, "select mark_invoice_paid($1)", [inv]), /operations only/)
  await assert.rejects(admin("select open_invoice_payment($1,$2,0)", [U.parent, inv]), /not your invoice/)
  const [ip] = await admin("select * from open_invoice_payment($1,$2,1000)", [U.boss, inv])
  assert.equal(ip.amount_cents, 8500)
  await admin("select settle_payment($1,'pi_2','ch_2',null)", [ip.id])
  assert.equal((await as(U.boss, "select status from invoices where id = $1", [inv]))[0].status, "paid")
  assert.deepEqual(await admin("select amount_cents, fee_cents from transfers where payment_id = $1", [ip.id]), [{ amount_cents: 7650, fee_cents: 850 }])
  await admin("select refund_payment($1)", [ip.id])
  assert.equal((await as(U.boss, "select status from invoices where id = $1", [inv]))[0].status, "issued")
  await as(U.ops, "select mark_invoice_paid($1)", [inv])
  assert.equal((await as(U.ops, "select status from invoices where id = $1", [inv]))[0].status, "paid")
})

test("emergency dispatch: only people involved can touch it, first accept books", async () => {
  const [kid] = await as(U.parent, "insert into children (parent_id, first_name, birth_date) values ($1,'Leo','2024-05-01') returning id", [U.parent])
  await as(U.parent, "insert into care_circle_members (parent_id, caregiver_id) values ($1,$2)", [U.parent, U.cg])
  const [{ d }] = await as(U.parent, "select start_dispatch('snow_day', now() + interval '90 days', now() + interval '90 days 8 hours', '1 Elm St', 3500, array[$1]::uuid[]) d", [kid.id])
  await assert.rejects(as(U.other, "select advance_dispatch($1)", [d]), /not your request/)
  await as(U.cg, "select advance_dispatch($1)", [d])
  const [o] = await as(U.cg, "select id from dispatch_offers where dispatch_id = $1", [d])
  const [{ b }] = await as(U.cg, "select accept_dispatch_offer($1) b", [o.id])
  assert.equal((await as(U.parent, "select status from bookings where id = $1", [b]))[0].status, "confirmed")
  // children stay private until the PIN is entered
  assert.equal((await as(U.cg, "select id from children")).length >= 1, (await admin("select 1 from passport_shares where caregiver_id = $1 and expires_at > now()", [U.cg])).length > 0)
})

test("emergency alerts stay local: Truro families don't alert Toronto caregivers", async () => {
  await admin("delete from care_circle_members")
  const start = () => as(U.parent, "select start_dispatch('snow_day', now() + interval '200 days', now() + interval '200 days 8 hours', '1 Elm St', 3500, array(select id from children where parent_id = $1)) d", [U.parent])
  const alerted = async () => {
    const [{ d }] = await start()
    await as(U.parent, "select advance_dispatch($1)", [d]) // empty tiers are skipped at once
    return (await admin("select count(*)::int n from dispatch_offers where dispatch_id = $1", [d]))[0].n
  }
  assert.equal(await alerted(), 1)
  await admin("update profiles set lat = 43.6629, lng = -79.3335 where id = $1", [U.cg])
  assert.equal(await alerted(), 0)
  await admin("update profiles set lat = 45.3763, lng = -63.2485 where id = $1", [U.cg])
})

test("files can only be registered under your own folder", async () => {
  const reg = (path: string, pub: boolean) => as(U.other, "insert into files (owner_id, kind, path, is_public) values ($1,'avatar',$2,$3)", [U.other, path, pub])
  await denied(reg(`private/child_photo/${U.parent}/a.jpg`, false))
  await denied(reg(`private/child_photo/${U.other}/a.jpg`, true))
  await reg(`public/avatar/${U.other}/a.jpg`, true)
})

test("parents can't close incidents", async () => {
  const id = await booking("active")
  await as(U.cg, "insert into incidents (booking_id, caregiver_id, summary) values ($1,$2,'Scraped knee')", [id, U.cg])
  await assert.rejects(as(U.parent, "update incidents set closed_at = now() where booking_id = $1", [id]), /only operations/)
  await as(U.parent, "update incidents set parent_acknowledged_at = now() where booking_id = $1", [id])
  await as(U.ops, "update incidents set closed_at = now() where booking_id = $1", [id])
})
