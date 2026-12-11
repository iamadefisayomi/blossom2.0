import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { syncPayoutAccount } from "@/lib/payments"
import { isStripeConfigured, siteUrl, stripe } from "@/lib/stripe"

/** Caregivers land here after filling in their payout details at Stripe. */
export async function GET() {
  const user = await getCurrentUser()
  if (!user || user.profile.role !== "caregiver") return NextResponse.redirect(`${siteUrl()}/login`)
  const { data } = await user.supabase.from("payout_accounts").select("stripe_account_id").eq("caregiver_id", user.id).maybeSingle()
  if (data && isStripeConfigured()) {
    try {
      await syncPayoutAccount(await stripe().accounts.retrieve(data.stripe_account_id))
    } catch (e) {
      console.error("payout account check failed", e)
    }
  }
  return NextResponse.redirect(`${siteUrl()}/caregiver/payouts`)
}
