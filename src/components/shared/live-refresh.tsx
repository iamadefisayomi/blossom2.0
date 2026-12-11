"use client"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { getBrowserClient } from "@/lib/supabase/client"

/**
 * Re-renders the server page when rows change (Supabase Realtime, which
 * respects RLS), plus an optional polling fallback.
 */
export function LiveRefresh({ table, filter, pollMs }: { table?: string; filter?: string; pollMs?: number }) {
  const router = useRouter()
  useEffect(() => {
    const supabase = getBrowserClient()
    const channel = table
      ? supabase
          .channel(`live:${table}:${filter ?? "all"}`)
          .on("postgres_changes", { event: "*", schema: "public", table, filter }, () => router.refresh())
          .subscribe()
      : null
    const timer = pollMs ? setInterval(() => router.refresh(), pollMs) : null
    return () => {
      if (channel) supabase.removeChannel(channel)
      if (timer) clearInterval(timer)
    }
  }, [router, table, filter, pollMs])
  return null
}
