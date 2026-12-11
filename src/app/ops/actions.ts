"use server"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { notifyCredential } from "@/emails/notify"
import { requireUser } from "@/lib/auth"

export async function reviewCredential(_: unknown, form: FormData) {
  const { supabase } = await requireUser(["ops_admin"])
  const parsed = z
    .object({
      id: z.uuid(),
      status: z.enum(["verified", "rejected", "flagged", "renewal_sent", "pending"]),
      note: z.string().trim().max(500).optional(),
      risk: z.coerce.number().min(0).max(1).optional(),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const { id, status, note, risk } = parsed.data
  const { error } = await supabase.rpc("review_credential", { p_id: id, p_status: status, p_note: note || null, p_risk: risk ?? null })
  if (error) return { error: error.message }
  notifyCredential(id)
  revalidatePath("/ops")
  return { ok: true }
}

export async function closeIncident(incidentId: string) {
  const { supabase } = await requireUser(["ops_admin"])
  await supabase.from("incidents").update({ closed_at: new Date().toISOString() }).eq("id", z.uuid().parse(incidentId))
  revalidatePath("/ops")
}
