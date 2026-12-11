# Blossom Child Care

Verified childcare marketplace for Canadian families, built from the Blossom Stitch designs (`design/`).

**Stack:** Next.js 16.5 (App Router, Turbopack, Cache Components) • React 19.3 • Tailwind CSS 4 • shadcn/ui (Radix, Nova) • Supabase (Postgres, Auth, Realtime, RLS) • Bunny Storage + CDN

## What's in it

| Area | Routes | Stitch screens |
| --- | --- | --- |
| Public | `/`, `/how-it-works`, `/for-caregivers`, `/for-employers`, `/help`, sign in/up, forgot & reset password | — |
| Parent | `/home` dashboard, `/discover` matching engine, `/caregivers/[id]` profile and booking, `/bookings/[id]` live session timeline with doorstep PIN/QR, `/circle` Care Circle tiers and guardrails, `/emergency` cascading snow-day dispatch, `/passport` Child Passport, `/messages` realtime chat, `/tax` line 21400 summary and printable receipts | 01 to 14 |
| Caregiver | `/caregiver` dispatch offers and requests, `/caregiver/bookings/[id]` session console (PIN handoff, updates with photos, incidents, checkout), `/caregiver/earnings`, `/caregiver/credentials`, `/caregiver/profile` | — |
| Trust & safety | `/ops` credential review queue, `/ops/caregivers` directory, incident log, compliance KPIs | 04 |
| Employer | `/enterprise` dashboard, `/analytics` workforce continuity, `/allotments` policy engine and snow-day relief, `/roster` eligibility and dependents, `/invoices`, `/compliance` voucher audit ledger, voucher dossier, JSON-LD packet, quarterly certificate | 15 to 26 |

Security lives in the database: every table has row-level security, and state changes such as the PIN handoff, accepting a dispatch, checkout, credential review and employer creation go through `SECURITY DEFINER` functions that check the caller. Parents can't set prices or confirm their own bookings. Caregivers can't verify their own credentials. Children's passport data is readable by a caregiver only from handoff until shortly after checkout. Phone numbers and emails aren't exposed through the API.

## Security & performance

- Security headers on every response: a Content Security Policy, frame blocking, nosniff, a strict referrer policy, a permissions policy, and HSTS in production.
- Rate limits on sign-in, sign-up, password reset, uploads and messages. The store is in memory, so swap in Redis if you run several servers.
- Uploads are checked by their actual file bytes, not just the type the browser reports. Private files are served with a sandboxing CSP.
- Marketing pages are prerendered as static pages. Signed-in pages stream in behind loading skeletons. The hero image is served through `next/image` as AVIF or WebP.
- Animations are turned off for anyone who has "reduce motion" set on their device.

## Setup

1. **Install:** `npm install` (Node 22.18 or later)
2. **Supabase:** create a project, then copy `.env.example` to `.env.local` and fill in the URL, publishable key and service role key.
3. **Database:** `npx supabase login`, then `npm run db:link` and `npm run db:push`. This applies both files in `supabase/migrations/`. You can also paste them into the SQL editor in order: `…_init.sql`, then `…_api_grants.sql`. The second one is required on new Supabase projects, which no longer give the API access to new tables automatically.
4. **Auth URLs:** in Supabase → Authentication → URL configuration, set the Site URL and add `<site>/auth/confirm` as a redirect URL.
5. **Bunny:** create a Storage Zone and a Pull Zone linked to it. Put the zone name, its password (API key), region and pull-zone URL in `.env.local`. Only `public/...` files (profile photos) are served straight from the CDN. Everything under `private/...` (children, session photos, credential documents, attachments) streams through `/api/files` after an access check.
6. **Demo data (optional):** `npm run seed` creates demo accounts and data matching the designs (password `Blossom-demo-2026`). Use it in a development project only.
7. **Run:** `npm run dev` and open http://localhost:3000

### Making an operations admin
Sign-up can't grant `ops_admin`. Run this in the SQL editor: `update profiles set role = 'ops_admin' where email = 'you@company.ca';`

## Scripts
`dev` • `build` • `start` • `lint` • `typecheck` • `db:link` • `db:push` • `seed`

## Not included yet
- **Payments and payouts.** Totals and receipts are calculated, but no card is charged. Stripe Connect would fit here.
- **Push, SMS and voice alerts** for dispatch. Offers appear live in the caregiver app; hook `dispatch_offers` inserts to a provider such as Twilio or OneSignal.
- **Maps and live GPS** (the radius map and route screens). Distance uses neighbourhood coordinates.
- **Real background-check integrations.** Credentials are uploaded and reviewed by a person in `/ops`.
