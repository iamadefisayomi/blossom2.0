import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/stripe"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/areas", "/how-it-works", "/pricing", "/for-caregivers", "/for-employers", "/help", "/signup", "/login", "/legal/safety", "/legal/compliance", "/legal/privacy", "/legal/terms"].map((path) => ({
    url: `${siteUrl()}${path}`,
    priority: path === "" ? 1 : path === "/areas" ? 0.9 : path.startsWith("/legal") ? 0.3 : 0.7,
  }))
}
