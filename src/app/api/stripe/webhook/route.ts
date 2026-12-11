import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { handleStripeEvent } from "@/lib/payments"
import { isStripeConfigured, stripe } from "@/lib/stripe"

/**
 * Stripe calls this after every payment, refund and payout-account change.
 * The signature proves the request came from Stripe. Two secrets are allowed
 * because platform events and connected-account events use separate endpoints.
 */
export async function POST(request: Request) {
  const secrets = [process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_CONNECT_WEBHOOK_SECRET].filter(Boolean) as string[]
  if (!isStripeConfigured() || !secrets.length) return NextResponse.json({ error: "Payments are not configured" }, { status: 503 })
  const signature = request.headers.get("stripe-signature")
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 })

  const body = await request.text()
  let event: Stripe.Event | undefined
  for (const secret of secrets) {
    try {
      event = stripe().webhooks.constructEvent(body, signature, secret)
      break
    } catch {
      // try the next secret
    }
  }
  if (!event) return NextResponse.json({ error: "Invalid signature" }, { status: 400 })

  try {
    await handleStripeEvent(event)
  } catch (e) {
    console.error(`stripe event ${event.id} (${event.type}) failed`, e)
    return NextResponse.json({ error: "Not processed, please retry" }, { status: 500 })
  }
  return NextResponse.json({ received: true })
}
