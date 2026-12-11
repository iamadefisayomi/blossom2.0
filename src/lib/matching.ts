import { ageInMonths, distanceKm } from "@/lib/format"
import { MATCH_RADIUS_KM } from "@/lib/constants"
import type { Caregiver, Credential } from "@/lib/types"

export type MatchCandidate = Caregiver & {
  profile: { full_name: string; avatar_url: string | null; neighbourhood: string | null; lat: number | null; lng: number | null }
  credentials: Pick<Credential, "type" | "title" | "issuer" | "status" | "expires_on">[]
}

export type MatchInput = {
  home: { lat: number; lng: number } | null
  childBirthDates: string[]
  languages: string[]
  philosophy: string | null
  maxRateCents: number | null
  circleIds: Set<string>
}

export type Match = {
  caregiver: MatchCandidate
  score: number
  distanceKm: number | null
  reasons: string[]
  inCircle: boolean
}

function validCred(c: MatchCandidate["credentials"][number], today: string) {
  return c.status === "verified" && (!c.expires_on || c.expires_on >= today)
}

/**
 * MATCH-001. Hard requirements are a gate: a caregiver who fails any of them
 * is never shown. Soft preferences only change the order.
 *   hard: verified police VSC, verified first aid/CPR, available, within
 *         budget, within reach of home, infant experience when a child is under 18 months
 *   soft: language, care philosophy, distance, rating, repeat families,
 *         already in the family's Care Circle
 */
export function rankCaregivers(candidates: MatchCandidate[], input: MatchInput): Match[] {
  const today = new Date().toISOString().slice(0, 10)
  const hasInfant = input.childBirthDates.some((b) => ageInMonths(b) < 18)

  const matches: Match[] = []
  for (const cg of candidates) {
    const creds = cg.credentials.filter((c) => validCred(c, today))
    const vsc = creds.find((c) => c.type === "vsc")
    const firstAid = creds.find((c) => c.type === "first_aid" || c.type === "cpr")
    if (!vsc || !firstAid || !cg.available) continue
    if (input.maxRateCents && cg.hourly_rate_cents > input.maxRateCents) continue
    if (hasInfant && !cg.infant_experience) continue

    let km: number | null = null
    if (input.home && cg.profile.lat != null && cg.profile.lng != null) {
      km = Math.round(distanceKm(input.home, { lat: cg.profile.lat, lng: cg.profile.lng }) * 10) / 10
      // Someone in another city can't do a school run. Circle members were picked by the family, so they stay.
      if (km > MATCH_RADIUS_KM && !input.circleIds.has(cg.id)) continue
    }

    const reasons: string[] = []
    let score = 70
    reasons.push("VSC verified")
    reasons.push(firstAid.type === "cpr" ? "CPR certified" : "First aid certified")
    if (hasInfant) reasons.push("Infant experience")

    const spoken = input.languages.filter((l) => cg.languages.some((x) => x.toLowerCase() === l.toLowerCase()))
    if (input.languages.length && spoken.length) {
      score += 8
      reasons.push(spoken.join(" / "))
    }
    if (input.philosophy && cg.philosophies.some((p) => p.toLowerCase() === input.philosophy!.toLowerCase())) {
      score += 6
      reasons.push(input.philosophy)
    }

    if (km != null) {
      score += km < 2 ? 10 : km < 5 ? 6 : km < 10 ? 2 : 0
      reasons.push(`${km} km away`)
    }

    score += Math.max(0, Math.min(8, (Number(cg.rating) - 4) * 8))
    score += Math.min(4, cg.repeat_families / 2)
    const inCircle = input.circleIds.has(cg.id)
    if (inCircle) score += 4

    matches.push({ caregiver: cg, score: Math.min(99, Math.round(score)), distanceKm: km, reasons, inCircle })
  }
  return matches.sort((a, b) => b.score - a.score)
}
