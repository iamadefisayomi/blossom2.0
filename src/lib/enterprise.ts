import "server-only"
import { redirect } from "next/navigation"
import { requireUser } from "@/lib/auth"

export type Employer = {
  id: string
  name: string
  hq_city: string | null
  business_number: string | null
  pool_budget_cents: number
  standard_days: number
  executive_days: number
  parental_days: number
  copay_cents: number
}

/** Employer admin + their employer, or redirect to onboarding. */
export async function requireEmployer() {
  const user = await requireUser(["employer_admin"])
  if (!user.profile.employer_id) redirect("/enterprise-setup")
  const { data } = await user.supabase.from("employers").select("*").eq("id", user.profile.employer_id).single<Employer>()
  if (!data) redirect("/enterprise-setup")
  return { ...user, employer: data }
}

export const TIER_LABEL: Record<string, string> = { standard: "Standard", executive: "Executive care", parental: "Parental return flex" }
