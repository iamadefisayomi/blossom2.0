"use server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { requireUser } from "@/lib/auth"
import { requireEmployer } from "@/lib/enterprise"
import { date } from "@/lib/format"
import { applyRefund, startCheckout } from "@/lib/payments"
import { rateLimit } from "@/lib/rate-limit"
import { isStripeConfigured, siteUrl, stripe } from "@/lib/stripe"
import { adminClient } from "@/lib/supabase/admin"
import type { Payment } from "@/lib/types"

const uuid = z.uuid()
const NOT_READY = "Card payments aren't switched on yet. Please try again later."
const FAILED = "Stripe didn't respond as expected. Nothing was charged. Please try again."

/** Runs a Stripe step and turns failures into a message. `redirect` must stay outside (it works by throwing). */
async function attempt(what: string, fn: () => Promise<{ url: string } | { error: string }>) {
  try {
    return await fn()
  } catch (e) {
    console.error(`${what} failed`, e)
    return { error: FAILED }
  }
}

export async function payBooking(bookingId: string) {
  const user = await requireUser(["parent"])
  const id = uuid.parse(bookingId)
  if (!isStripeConfigured()) return { error: NOT_READY }
  if (!(await rateLimit("pay", 10, 10 * 60_000, user.id)).ok) return { error: "Too many attempts. Wait a few minutes and try again." }
  const { data: b } = await user.supabase
    .from("bookings")
    .select("code, starts_at, caregiver:caregivers!bookings_caregiver_id_fkey(profile:profiles!caregivers_id_fkey(full_name))")
    .eq("id", id)
    .eq("parent_id", user.id)
    .maybeSingle()
  if (!b) return { error: "We couldn't find that booking." }
  const name = (b.caregiver as unknown as { profile: { full_name: string } }).profile.full_name
  const r = await attempt("checkout", () =>
    startCheckout({ id: user.id, email: user.email, name: user.profile.full_name }, { booking: id }, {
      name: `Childcare with ${name}`,
      description: `Booking ${b.code}, ${date(b.starts_at)}`,
      back: `/bookings/${id}`,
    }),
  )
  if ("error" in r) return r
  redirect(r.url)
}

export async function payInvoice(invoiceId: string) {
  const user = await requireEmployer()
  const id = uuid.parse(invoiceId)
  if (!isStripeConfigured()) return { error: NOT_READY }
  if (!(await rateLimit("pay", 10, 10 * 60_000, user.id)).ok) return { error: "Too many attempts. Wait a few minutes and try again." }
  const { data: inv } = await user.supabase.from("invoices").select("number, period_start, period_end").eq("id", id).eq("employer_id", user.employer.id).maybeSingle()
  if (!inv) return { error: "We couldn't find that invoice." }
  const r = await attempt("invoice checkout", () =>
    startCheckout({ id: user.id, email: user.email, name: user.employer.name }, { invoice: id }, {
      name: `Blossom invoice ${inv.number}`,
      description: `Employer-funded care, ${date(inv.period_start, { timeZone: "UTC" })} to ${date(inv.period_end, { timeZone: "UTC" })}`,
      back: `/enterprise/invoices/${id}`,
    }),
  )
  if ("error" in r) return r
  redirect(r.url)
}

/** Creates the caregiver's Stripe Express account if needed and opens Stripe's own setup form. */
export async function setUpPayouts() {
  const user = await requireUser(["caregiver"])
  if (!isStripeConfigured()) return { error: NOT_READY }
  if (!(await rateLimit("payout-setup", 10, 10 * 60_000, user.id)).ok) return { error: "Too many attempts. Wait a few minutes and try again." }
  const r = await attempt("payout setup", async () => {
    const { data } = await user.supabase.from("payout_accounts").select("stripe_account_id").eq("caregiver_id", user.id).maybeSingle()
    let account = data?.stripe_account_id as string | undefined
    if (!account) {
      const created = await stripe().accounts.create(
        {
          type: "express",
          country: "CA",
          email: user.email || undefined,
          capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
          business_profile: { mcc: "8351", product_description: "Childcare booked through Blossom" },
          metadata: { profile_id: user.id },
        },
        { idempotencyKey: `account_${user.id}` },
      )
      account = created.id
      const { error } = await adminClient().from("payout_accounts").upsert({ caregiver_id: user.id, stripe_account_id: account }, { onConflict: "caregiver_id" })
      if (error) throw new Error(error.message)
    }
    const link = await stripe().accountLinks.create({
      account,
      type: "account_onboarding",
      refresh_url: `${siteUrl()}/caregiver/payouts?setup=expired`,
      return_url: `${siteUrl()}/api/stripe/account-return`,
    })
    return { url: link.url }
  })
  if ("error" in r) return r
  redirect(r.url)
}

/** Stripe's own dashboard, where caregivers change bank details and see deposits. */
export async function openPayoutDashboard() {
  const user = await requireUser(["caregiver"])
  if (!isStripeConfigured()) return { error: NOT_READY }
  const { data } = await user.supabase.from("payout_accounts").select("stripe_account_id").eq("caregiver_id", user.id).maybeSingle()
  if (!data) return { error: "Set up payouts first." }
  const r = await attempt("payout dashboard", async () => ({ url: (await stripe().accounts.createLoginLink(data.stripe_account_id)).url }))
  if ("error" in r) return r
  redirect(r.url)
}

/** Operations: give the whole payment back and recover the caregiver's share. */
export async function refundPayment(paymentId: string) {
  const { supabase } = await requireUser(["ops_admin"])
  const id = uuid.parse(paymentId)
  if (!isStripeConfigured()) return { error: NOT_READY }
  const { data: p } = await supabase.from("payments").select("id, status, stripe_payment_intent_id").eq("id", id).maybeSingle<Payment>()
  if (!p || p.status !== "paid" || !p.stripe_payment_intent_id) return { error: "Only paid payments can be refunded." }
  try {
    await stripe().refunds.create({ payment_intent: p.stripe_payment_intent_id }, { idempotencyKey: `refund_${p.id}` })
    await applyRefund(p.id)
  } catch (e) {
    console.error("refund failed", e)
    return { error: "The refund didn't finish. Check this payment in Stripe before trying again." }
  }
  revalidatePath("/ops/payments")
  return { ok: true }
}

/** Operations: record an invoice that was paid by cheque or bank transfer. */
export async function markInvoicePaid(invoiceId: string) {
  const { supabase } = await requireUser(["ops_admin"])
  const id = uuid.parse(invoiceId)
  // Close any open card page first so the invoice can't be paid twice.
  const { data: open } = await supabase.from("payments").select("stripe_session_id").eq("invoice_id", id).eq("status", "pending").maybeSingle()
  if (open?.stripe_session_id && isStripeConfigured()) {
    try {
      await stripe().checkout.sessions.expire(open.stripe_session_id)
    } catch {
      const s = await stripe().checkout.sessions.retrieve(open.stripe_session_id).catch(() => null)
      if (s?.status === "complete") return { error: "This invoice was just paid by card." }
    }
  }
  const { error } = await supabase.rpc("mark_invoice_paid", { p_invoice: id })
  if (error) return { error: error.message }
  revalidatePath("/ops/payments")
  return { ok: true }
}
