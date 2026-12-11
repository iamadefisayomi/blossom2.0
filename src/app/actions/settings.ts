"use server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { requireUser } from "@/lib/auth"
import { notifyPasswordChanged } from "@/emails/notify"
import { NEIGHBOURHOODS } from "@/lib/constants"
import { rateLimit } from "@/lib/rate-limit"

export async function saveSettings(_: unknown, form: FormData) {
  const { supabase, id } = await requireUser()
  const parsed = z
    .object({
      full_name: z.string().trim().min(2, "Enter your name").max(120),
      phone: z.string().trim().max(30).optional(),
      neighbourhood: z.string().optional(),
      avatar_url: z.string().optional(),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const place = NEIGHBOURHOODS.find((n) => n.name === parsed.data.neighbourhood)
  const avatar = parsed.data.avatar_url
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      ...(place ? { neighbourhood: place.name, city: place.city, lat: place.lat, lng: place.lng, province: place.province } : {}),
      ...(avatar && avatar.startsWith(`public/avatar/${id}/`) ? { avatar_url: avatar } : {}),
    })
    .eq("id", id)
  if (error) return { error: error.message }
  revalidatePath("/", "layout")
  return { ok: true }
}

export type PasswordState = { ok?: boolean; error?: string } | undefined

/** Change password after re-checking the current one. */
export async function changePassword(_: PasswordState, form: FormData): Promise<PasswordState> {
  const { supabase, id, email } = await requireUser()
  const parsed = z
    .object({ current: z.string().min(1, "Enter your current password"), password: z.string().min(8, "Use at least 8 characters").max(72), confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "The new passwords don't match.", path: ["confirm"] })
    .refine((v) => v.password !== v.current, { message: "Choose a password you haven't used here before.", path: ["password"] })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  if (!(await rateLimit("change-password", 5, 15 * 60_000, id)).ok) return { error: "Too many attempts. Try again in a few minutes." }

  const check = await supabase.auth.signInWithPassword({ email, password: parsed.data.current })
  if (check.error) return { error: "Your current password isn't right." }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { error: error.message }
  notifyPasswordChanged(id)
  return { ok: true }
}

/** End every session for this account (all devices), then go to sign-in. */
export async function signOutEverywhere() {
  const { supabase } = await requireUser()
  await supabase.auth.signOut({ scope: "global" })
  redirect("/login")
}
