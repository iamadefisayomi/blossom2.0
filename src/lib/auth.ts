import "server-only"
import { cache } from "react"
import { redirect } from "next/navigation"
import { setRequestZone, zoneFor } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"
import { PROFILE_COLUMNS, type Profile, type Role } from "@/lib/types"

export function homeFor(role: Role) {
  switch (role) {
    case "caregiver":
      return "/caregiver"
    case "employer_admin":
      return "/enterprise"
    case "ops_admin":
      return "/ops"
    default:
      return "/home"
  }
}

/** The signed-in user and their profile, or null. Deduplicated per request. */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (!claims?.sub) return null
  const { data: profile, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", claims.sub).maybeSingle<Profile>()
  // Signed in but the profile can't be read: fail loudly instead of bouncing
  // between /login and the dashboard (the proxy sends signed-in users home).
  if (error) throw new Error(`Couldn't load your profile (${error.code ?? "unknown"}). Check the database grants migration has been applied.`)
  if (!profile) return null
  return { id: claims.sub as string, email: (claims.email as string | undefined) ?? "", profile, supabase }
})

/** Use at the top of every protected page, layout and server action. */
export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  setRequestZone(zoneFor(user.profile))
  if (roles && !roles.includes(user.profile.role)) redirect(homeFor(user.profile.role))
  return user
}
