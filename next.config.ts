import { networkInterfaces } from "node:os"
import type { NextConfig } from "next"

const isDev = process.env.NODE_ENV !== "production"
// Served over https? (The live site is; `next start` on your own machine isn't.)
const isHttps = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://")
// This computer's own Wi-Fi/LAN addresses, so a phone on the same network can
// load the dev site. Without this Next.js blocks its scripts and no button works.
const lanAddresses = isDev
  ? Object.values(networkInterfaces()).flatMap((list) => (list ?? []).filter((a) => a.family === "IPv4" && !a.internal).map((a) => a.address))
  : []
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const cdn = (process.env.NEXT_PUBLIC_BUNNY_CDN_URL ?? process.env.BUNNY_CDN_URL ?? "").replace(/\/$/, "")
const tiles = new URL((process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png").replace("{s}", "a")).hostname
const supabaseWs = supabase.replace(/^https:/, "wss:")

/**
 * Content Security Policy. Static (no per-request nonce) so prerendered and
 * partially prerendered pages keep working; scripts still only load from this
 * origin, the app can't be framed, and network calls are limited to Supabase.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${cdn ? ` ${cdn}` : ""} https://${tiles}`,
  "font-src 'self'",
  `connect-src 'self'${supabase ? ` ${supabase} ${supabaseWs}` : ""}${isDev ? " ws:" : ""}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  // Stripe's hosted pages: the app sends people there to pay or set up payouts.
  "form-action 'self' https://checkout.stripe.com https://connect.stripe.com",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  ...(isHttps && !isDev ? ["upgrade-insecure-requests"] : []),
].join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()" },
  ...(isDev || !isHttps ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
]

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: lanAddresses,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: cdn ? [new URL(`${cdn}/public/**`)] : [],
  },
  experimental: {
    // Tree-shake icon and helper barrels so pages ship only what they use.
    optimizePackageImports: ["lucide-react", "radix-ui"],
    // Signed-in pages are per-user and render on request, so only check
    // "instant navigation" where a segment opts in with `export const instant`.
    instantInsights: { validationLevel: "manual-warning" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ]
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
