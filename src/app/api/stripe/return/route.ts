import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getCurrentUser } from "@/lib/auth"
import { applyCheckout } from "@/lib/payments"
import { isStripeConfigured, siteUrl, stripe } from "@/lib/stripe"
import type { Payment } from "@/lib/types"

/**
 * Where Stripe sends people after paying. Asks Stripe for the result straight
 * away, so the page is right even if the webhook hasn't arrived yet. The
 * address alone proves nothing: only Stripe's answer marks a payment paid.
 */
export async function GET(request: NextRequest) {
  const go = (path: string) => NextResponse.redirect(`${siteUrl()}${path}`)
  const id = z.uuid().safeParse(request.nextUrl.searchParams.get("payment"))
  const user = await getCurrentUser()
  if (!user) return go("/login")
  if (!id.success || !isStripeConfigured()) return go("/")

  const read = () => user.supabase.from("payments").select("id, status, booking_id, invoice_id, stripe_session_id").eq("id", id.data).eq("payer_id", user.id).maybeSingle<Payment>()
  let { data: payment } = await read()
  if (!payment) return go("/")
  if (payment.status === "pending" && payment.stripe_session_id) {
    try {
      await applyCheckout(await stripe().checkout.sessions.retrieve(payment.stripe_session_id))
      payment = (await read()).data ?? payment
    } catch (e) {
      console.error("payment return check failed", e) // the webhook will catch up
    }
  }
  const result = payment.status === "paid" ? "success" : "processing"
  return go(payment.booking_id ? `/bookings/${payment.booking_id}?payment=${result}` : `/enterprise/invoices/${payment.invoice_id}?payment=${result}`)
}
