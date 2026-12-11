"use server"
import { redirect } from "next/navigation"
import { after } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { homeFor } from "@/lib/auth"
import type { Role } from "@/lib/types"
import { rateLimit } from "@/lib/rate-limit"
import { sendPasswordReset, signUpByEmail } from "@/emails/account-links"
import { notifyPasswordChanged } from "@/emails/notify"
import { isMailConfigured, isRealAddress } from "@/emails/send"

const SLOW_DOWN = "Too many attempts. Please wait a few minutes and try again."
const origin = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"

export type AuthState = { error?: string; message?: string } | undefined

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : ""
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : null
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ email: z.email(), password: z.string().min(1) })
    .safeParse({ email: form.get("email"), password: form.get("password") })
  if (!parsed.success) return { error: "Enter your email and password." }
  if (!(await rateLimit("signin", 10, 10 * 60_000)).ok || !(await rateLimit("signin-email", 8, 10 * 60_000, parsed.data.email.toLowerCase())).ok)
    return { error: SLOW_DOWN }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  // Same message for unknown email and wrong password, so accounts can't be probed.
  if (error) return { error: error.message === "Email not confirmed" ? "Confirm your email first. Check your inbox for the link." : "That email and password don't match." }
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single<{ role: Role }>()
  redirect(safeNext(form.get("next")) ?? homeFor(profile?.role ?? "parent"))
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({
      full_name: z.string().trim().min(2, "Enter your full name"),
      email: z.email("Enter a valid email"),
      password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"),
      role: z.enum(["parent", "caregiver", "employer_admin"]),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" }

  if (!(await rateLimit("signup", 5, 60 * 60_000)).ok) return { error: SLOW_DOWN }
  const { full_name, email, password, role } = parsed.data
  if (!isRealAddress(email)) return { error: "Use an email address you can receive mail at." }
  // Also limited per address, so nobody's inbox can be flooded.
  if (!(await rateLimit("signup-email", 3, 60 * 60_000, email.toLowerCase())).ok) return { error: SLOW_DOWN }
  const supabase = await createClient()
  if (isMailConfigured()) {
    const result = await signUpByEmail({ full_name, email, password, role })
    if ("error" in result) return { error: result.error }
    // If Gmail is down, Supabase sends its plain version instead.
    if (!result.sent) {
      const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${origin()}/auth/confirm` } })
      if (error) return { error: "Your account was created, but we couldn't send the confirmation email. Please try again in a few minutes." }
    }
    return { message: "Check your inbox to confirm your email, then sign in." }
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name, role }, emailRedirectTo: `${origin()}/auth/confirm` },
  })
  if (error) return { error: error.message }
  if (!data.session) return { message: "Check your inbox to confirm your email, then sign in." }
  redirect(role === "caregiver" ? "/caregiver/profile" : homeFor(role))
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}

export async function requestPasswordReset(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z.email().safeParse(form.get("email"))
  if (!parsed.success) return { error: "Enter a valid email." }
  if (!(await rateLimit("reset", 5, 30 * 60_000)).ok) return { error: SLOW_DOWN }
  const email = parsed.data
  if (!(await rateLimit("reset-email", 3, 30 * 60_000, email.toLowerCase())).ok) return { error: SLOW_DOWN }
  const supabase = await createClient()
  // Sent after the reply, so neither the answer nor its speed shows whether the account exists.
  after(async () => {
    try {
      if (isMailConfigured() && (await sendPasswordReset(email))) return
      await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/auth/confirm?next=/reset-password` })
    } catch (e) {
      console.error("password reset email failed:", e instanceof Error ? e.message : e)
    }
  })
  return { message: "If an account exists for that email, a reset link is on its way. It expires in 1 hour." }
}

export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ password: z.string().min(8, "Use at least 8 characters").max(72), confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "The passwords don't match." })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" }
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  if (!claims?.claims?.sub) return { error: "Your reset link has expired. Request a new one." }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { error: error.message }
  notifyPasswordChanged(claims.claims.sub)
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", claims.claims.sub).single<{ role: Role }>()
  redirect(homeFor(profile?.role ?? "parent"))
}
