import "server-only"
import Stripe from "stripe"

let client: Stripe | undefined

/** Payments are switched on by setting STRIPE_SECRET_KEY; until then the app explains that they're not. */
export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set")
  client ??= new Stripe(key, { appInfo: { name: "Blossom Child Care" }, maxNetworkRetries: 2 })
  return client
}

/** Blossom's share of each payment, in percent. Taken from the caregiver's payout. */
export const PLATFORM_FEE_PERCENT = (() => {
  const n = Number(process.env.PLATFORM_FEE_PERCENT ?? 10)
  return Number.isFinite(n) && n >= 0 && n <= 50 ? n : 10
})()
export const PLATFORM_FEE_BPS = Math.round(PLATFORM_FEE_PERCENT * 100)

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "")

/** Blossom's share of an amount, rounded down the same way the database does it. */
export const feeCents = (cents: number) => Math.floor((cents * PLATFORM_FEE_BPS) / 10_000)
