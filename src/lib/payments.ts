import "server-only"
import type Stripe from "stripe"
import { notifyPaid, notifyPayout, notifyRefunded } from "@/emails/notify"
import { PLATFORM_FEE_BPS, siteUrl, stripe } from "@/lib/stripe"
import { adminClient } from "@/lib/supabase/admin"
import type { Payment } from "@/lib/types"

/**
 * Money flow ("separate charges and transfers"):
 *   1. The family (or employer) pays Blossom on Stripe's hosted checkout page.
 *      Card details never touch this app.
 *   2. A signed Stripe webhook confirms it; settle_payment() marks it paid and
 *      queues the caregiver's share.
 *   3. The share goes to the caregiver's Stripe Express account, at once if
 *      they've set up payouts, otherwise as soon as they do.
 * Every step can safely run twice.
 */

type Payer = { id: string; email: string; name: string }

async function customerFor(payer: Payer) {
  const db = adminClient()
  const { data } = await db.from("billing_customers").select("stripe_customer_id").eq("profile_id", payer.id).maybeSingle()
  if (data) return data.stripe_customer_id as string
  const customer = await stripe().customers.create(
    { email: payer.email || undefined, name: payer.name || undefined, metadata: { profile_id: payer.id } },
    { idempotencyKey: `customer_${payer.id}` },
  )
  const { error } = await db.from("billing_customers").upsert({ profile_id: payer.id, stripe_customer_id: customer.id }, { onConflict: "profile_id" })
  if (error) throw new Error(error.message)
  return customer.id
}

/** Opens (or re-opens) a Stripe checkout page and returns its address. The database decides the amount. */
export async function startCheckout(
  payer: Payer,
  target: { booking: string } | { invoice: string },
  text: { name: string; description: string; back: string },
): Promise<{ url: string } | { error: string }> {
  const db = adminClient()
  const { data, error } =
    "booking" in target
      ? await db.rpc("open_booking_payment", { p_payer: payer.id, p_booking: target.booking, p_fee_bps: PLATFORM_FEE_BPS })
      : await db.rpc("open_invoice_payment", { p_payer: payer.id, p_invoice: target.invoice, p_fee_bps: PLATFORM_FEE_BPS })
  if (error) return { error: `${error.message[0].toUpperCase()}${error.message.slice(1)}.` }
  const payment = data as Payment

  // Reuse a page that's still open for the same amount; close anything else so nobody can pay twice.
  if (payment.stripe_session_id) {
    const old = await stripe().checkout.sessions.retrieve(payment.stripe_session_id)
    if (old.status === "complete") {
      await applyCheckout(old)
      return { error: "This payment has already gone through. Refresh the page to see it." }
    }
    if (old.status === "open") {
      if (old.amount_total === payment.amount_cents && old.url) return { url: old.url }
      await stripe().checkout.sessions.expire(old.id)
    }
  }

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer: await customerFor(payer),
    client_reference_id: payment.id,
    line_items: [
      {
        quantity: 1,
        price_data: { currency: payment.currency, unit_amount: payment.amount_cents, product_data: { name: text.name, description: text.description } },
      },
    ],
    metadata: { payment_id: payment.id },
    payment_intent_data: { transfer_group: payment.id, metadata: { payment_id: payment.id }, description: text.name },
    success_url: `${siteUrl()}/api/stripe/return?payment=${payment.id}`,
    cancel_url: `${siteUrl()}${text.back}?payment=cancelled`,
  })
  const saved = await db.from("payments").update({ stripe_session_id: session.id }).eq("id", payment.id).eq("status", "pending")
  if (saved.error || !session.url) return { error: "We couldn't open the payment page. Please try again." }
  return { url: session.url }
}

/** Brings our record in line with a checkout page's result. */
export async function applyCheckout(session: Stripe.Checkout.Session) {
  const db = adminClient()
  const { data } = await db.from("payments").select("*").eq("stripe_session_id", session.id).maybeSingle<Payment>()
  if (!data) return // not one of ours, or replaced by a newer page
  if (session.payment_status === "paid") {
    if (session.amount_total !== data.amount_cents) throw new Error(`payment ${data.id}: paid ${session.amount_total}, expected ${data.amount_cents}`)
    const intentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id
    if (!intentId) throw new Error(`payment ${data.id}: no payment intent`)
    const intent = await stripe().paymentIntents.retrieve(intentId, { expand: ["latest_charge"] })
    const charge = intent.latest_charge as Stripe.Charge | null
    const { data: newlyPaid, error } = await db.rpc("settle_payment", { p_payment: data.id, p_intent: intentId, p_charge: charge?.id ?? null, p_receipt: charge?.receipt_url ?? null })
    if (error) throw new Error(error.message)
    if (newlyPaid) notifyPaid(data.id)
    await sendWaitingTransfers({ paymentId: data.id })
  } else if (session.status === "complete") {
    // Bank debits confirm days later.
    await db.from("payments").update({ status: "processing" }).eq("id", data.id).eq("status", "pending")
  } else if (session.status === "expired") {
    await db.from("payments").update({ status: "cancelled" }).eq("id", data.id).eq("status", "pending")
  }
}

/** Sends caregivers the shares that are waiting, for those whose payouts are set up. */
export async function sendWaitingTransfers(filter: { paymentId: string } | { caregiverId: string }) {
  const db = adminClient()
  let q = db.from("transfers").select("id, amount_cents, caregiver_id, payment:payments!inner(id, currency, status, stripe_charge_id)").eq("status", "waiting").eq("payment.status", "paid")
  q = "paymentId" in filter ? q.eq("payment_id", filter.paymentId) : q.eq("caregiver_id", filter.caregiverId)
  const { data } = await q.limit(500)
  const waiting = (data ?? []) as unknown as { id: string; amount_cents: number; caregiver_id: string; payment: { id: string; currency: string; stripe_charge_id: string | null } }[]
  if (!waiting.length) return
  const { data: accounts } = await db
    .from("payout_accounts")
    .select("caregiver_id, stripe_account_id")
    .eq("payouts_enabled", true)
    .in("caregiver_id", [...new Set(waiting.map((t) => t.caregiver_id))])
  const account = new Map((accounts ?? []).map((a) => [a.caregiver_id as string, a.stripe_account_id as string]))
  for (const t of waiting) {
    const destination = account.get(t.caregiver_id)
    if (!destination) continue
    try {
      const sent = await stripe().transfers.create(
        {
          amount: t.amount_cents,
          currency: t.payment.currency,
          destination,
          transfer_group: t.payment.id,
          // Ties the transfer to this charge, so it never draws on other funds.
          ...(t.payment.stripe_charge_id ? { source_transaction: t.payment.stripe_charge_id } : {}),
          metadata: { transfer_id: t.id },
        },
        { idempotencyKey: `transfer_${t.id}` },
      )
      await db.from("transfers").update({ status: "sent", stripe_transfer_id: sent.id, sent_at: new Date().toISOString() }).eq("id", t.id)
      notifyPayout(t.id)
    } catch (e) {
      // Stays "waiting": retried on the next payment or account update.
      console.error(`transfer ${t.id} failed`, e instanceof Error ? e.message : e)
    }
  }
}

/** After a full refund at Stripe: take back caregiver shares already sent and update our records. */
export async function applyRefund(paymentId: string) {
  const db = adminClient()
  const { data } = await db.from("transfers").select("id, stripe_transfer_id").eq("payment_id", paymentId).eq("status", "sent")
  for (const t of data ?? []) {
    if (t.stripe_transfer_id) await stripe().transfers.createReversal(t.stripe_transfer_id, {}, { idempotencyKey: `reversal_${t.id}` })
  }
  const { data: before } = await db.from("payments").select("status").eq("id", paymentId).maybeSingle()
  const { error } = await db.rpc("refund_payment", { p_payment: paymentId })
  if (error) throw new Error(error.message)
  if (before?.status === "paid") notifyRefunded(paymentId)
}

/** Copies a caregiver's payout status from Stripe, then sends anything that was waiting for it. */
export async function syncPayoutAccount(account: Stripe.Account) {
  const { data } = await adminClient()
    .from("payout_accounts")
    .update({ details_submitted: account.details_submitted ?? false, payouts_enabled: Boolean(account.payouts_enabled), updated_at: new Date().toISOString() })
    .eq("stripe_account_id", account.id)
    .select("caregiver_id")
    .maybeSingle()
  if (data && account.payouts_enabled) await sendWaitingTransfers({ caregiverId: data.caregiver_id as string })
}

/** The webhook's dispatcher. Throwing makes Stripe try again later. */
export async function handleStripeEvent(event: Stripe.Event) {
  const db = adminClient()
  const { data: seen } = await db.from("stripe_events").select("id").eq("id", event.id).maybeSingle()
  if (seen) return
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.expired":
      await applyCheckout(event.data.object)
      break
    case "checkout.session.async_payment_failed":
      await db.from("payments").update({ status: "failed" }).eq("stripe_session_id", event.data.object.id).in("status", ["pending", "processing"])
      break
    case "charge.refunded": {
      const charge = event.data.object
      const intent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id
      if (!charge.refunded || !intent) break // partial refunds are handled by hand
      const { data } = await db.from("payments").select("id").eq("stripe_payment_intent_id", intent).maybeSingle()
      if (data) await applyRefund(data.id as string)
      break
    }
    case "account.updated":
      await syncPayoutAccount(event.data.object)
      break
  }
  // Recorded last: if anything above failed, the retry must not be skipped.
  await db.from("stripe_events").upsert({ id: event.id, type: event.type }, { onConflict: "id", ignoreDuplicates: true })
}
