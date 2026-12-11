import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import { notifyEmergencyOffers } from "@/emails/notify"
import { isMailConfigured } from "@/emails/send"
import { adminClient } from "@/lib/supabase/admin"

async function offerIds(dispatchId: string) {
  const { data } = await adminClient().from("dispatch_offers").select("id").eq("dispatch_id", dispatchId)
  return (data ?? []).map((o) => o.id as string)
}

/** Emails everyone a new emergency request has just been offered to. */
export async function alertNewDispatch(dispatchId: string) {
  if (isMailConfigured()) notifyEmergencyOffers(await offerIds(dispatchId))
}

/**
 * Moves an emergency request to its next group of caregivers if their time is
 * up, and emails the ones added. `supabase` is the signed-in user's client: the
 * database checks they are part of this request.
 */
export async function advanceDispatch(supabase: SupabaseClient, dispatchId: string) {
  if (!isMailConfigured()) {
    await supabase.rpc("advance_dispatch", { p_dispatch: dispatchId })
    return
  }
  const before = new Set(await offerIds(dispatchId))
  const { error } = await supabase.rpc("advance_dispatch", { p_dispatch: dispatchId })
  if (!error) notifyEmergencyOffers((await offerIds(dispatchId)).filter((id) => !before.has(id)))
}
