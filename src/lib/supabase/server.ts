import "server-only"
import { io } from "next/cache"
import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"
import { SUPABASE_KEY, SUPABASE_URL, assertSupabaseEnv } from "./env"

/** Supabase client bound to the signed-in user's cookies. RLS applies. */
export async function createClient() {
  // Read cookies first: it marks the render as per-request before anything else runs.
  const cookieStore = await cookies()
  // Supabase reads the clock (token expiry) and the network from here on: mark it as request-time IO.
  await io()
  assertSupabaseEnv()
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  })
}
