import "server-only"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { SUPABASE_URL } from "./env"

let client: SupabaseClient | undefined

/**
 * Service-role client: bypasses row-level security. Only for work no signed-in
 * user may do themselves (recording Stripe payments and payouts). Check who the
 * caller is before using it.
 */
export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!SUPABASE_URL || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set")
  client ??= createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } })
  return client
}
