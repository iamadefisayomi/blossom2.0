import "server-only"
import { siteUrl } from "@/lib/stripe"
import { adminClient } from "@/lib/supabase/admin"
import type { Role } from "@/lib/types"
import { templates } from "./index"
import { sendEmail } from "./send"

/**
 * Sign-up and password emails. Supabase makes the one-time links; we send them
 * ourselves so they look like Blossom and come from Blossom's address.
 */
const link = (token: string, type: "signup" | "recovery") => `${siteUrl()}/auth/confirm?${new URLSearchParams({ token_hash: token, type })}`
const first = (name?: string | null) => name?.trim().split(/\s+/)[0] || "there"

async function nameFor(email: string) {
  const { data } = await adminClient().from("profiles").select("full_name").eq("email", email.toLowerCase()).maybeSingle()
  return first(data?.full_name)
}

/** Creates the account and sends its confirmation link. `sent` is false if Gmail refused the message. */
export async function signUpByEmail(d: { email: string; password: string; full_name: string; role: Role }): Promise<{ sent: boolean } | { error: string }> {
  const admin = adminClient().auth.admin
  const { data, error } = await admin.generateLink({ type: "signup", email: d.email, password: d.password, options: { data: { full_name: d.full_name, role: d.role } } })
  if (error) {
    if (error.code !== "email_exists" && error.code !== "user_already_exists") return { error: error.message }
    // The screen says the same as for a new account; only the inbox's owner learns it exists.
    await sendEmail(d.email, templates.alreadyRegistered({ name: await nameFor(d.email), signInUrl: `${siteUrl()}/login`, resetUrl: `${siteUrl()}/forgot-password` }))
    return { sent: true }
  }
  // Signing up again before confirming: the newest password is the one that counts.
  if (Date.now() - new Date(data.user.created_at).getTime() > 30_000) await admin.updateUserById(data.user.id, { password: d.password })
  return { sent: await sendEmail(d.email, templates.confirmEmail({ name: first(d.full_name), url: link(data.properties.hashed_token, "signup") })) }
}

/** Sends a reset link if the account exists. Returns false only when the message couldn't be sent. */
export async function sendPasswordReset(email: string) {
  const { data, error } = await adminClient().auth.admin.generateLink({ type: "recovery", email })
  if (error) return error.code === "user_not_found"
  return sendEmail(email, templates.resetPassword({ name: await nameFor(email), url: link(data.properties.hashed_token, "recovery") }))
}
