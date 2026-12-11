import "server-only"
import { headers } from "next/headers"

/**
 * Small fixed-window rate limiter kept in memory per server instance.
 * It blunts brute-force and spam from one client; Supabase Auth applies its
 * own limits too. For multi-instance deployments, swap the Map for a shared
 * store (e.g. Upstash Redis) behind the same function.
 */
const buckets = new Map<string, { count: number; reset: number }>()

export async function clientKey() {
  const h = await headers()
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim()
}

export async function rateLimit(scope: string, limit: number, windowMs: number, key?: string) {
  const id = `${scope}:${key ?? (await clientKey())}`
  const now = Date.now()
  const b = buckets.get(id)
  if (!b || b.reset <= now) {
    buckets.set(id, { count: 1, reset: now + windowMs })
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k)
    return { ok: true, retryAfter: 0 }
  }
  b.count++
  return b.count > limit ? { ok: false, retryAfter: Math.ceil((b.reset - now) / 1000) } : { ok: true, retryAfter: 0 }
}
