import { cn } from "@/lib/utils"

/**
 * Illustrated people with a deliberately wide range of skin tones and hair.
 * Used as avatar fallbacks and in marketing illustrations, so every page
 * reflects the families Blossom serves. Deterministic per seed (a name or id).
 */

export const SKIN = ["#fbe0cc", "#f3c9a2", "#e0ac69", "#c68642", "#9a6235", "#6b4024", "#4a2c1a"] as const
const HAIR_COLOR = ["#1c120d", "#2e1c12", "#4a2c1a", "#7a4a2a", "#b0703a", "#d8b26e", "#262626"] as const
const BG = ["#b1f0ce", "#ffdbcf", "#dcecff", "#fff1cc", "#ece5ff", "#ffe1eb", "#d2f5ef"] as const
const OUTFIT = ["#fe875d", "#2f7de1", "#0f9b8e", "#7c5cdb", "#f5a524", "#d94677", "#183b32"] as const
export const HAIR_STYLES = ["short", "afro", "long", "bun", "curly", "buzz", "hijab", "locs"] as const
export type HairStyle = (typeof HAIR_STYLES)[number]

function hash(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return h >>> 0
}

export type FaceTraits = { skin: string; hairColor: string; hair: HairStyle; bg: string; outfit: string; accent: string }

export function traitsFor(seed: string): FaceTraits {
  const h = hash(seed || "blossom")
  const pick = <T,>(arr: readonly T[], shift: number) => arr[(h >>> shift) % arr.length]
  const hair = pick(HAIR_STYLES, 7)
  const skin = pick(SKIN, 0)
  // Light blond/auburn hair reads oddly on the deepest skin tones in this flat style; keep it natural.
  const darkSkin = SKIN.indexOf(skin as (typeof SKIN)[number]) >= 4
  const hairColor = darkSkin ? HAIR_COLOR[(h >>> 13) % 3] : pick(HAIR_COLOR, 13)
  return { skin, hairColor, hair, bg: pick(BG, 17), outfit: pick(OUTFIT, 21), accent: pick(OUTFIT, 25) }
}

const HEAD = { cx: 32, cy: 28, rx: 11, ry: 12.5 }
const CAP = "M20.5 27 C20 16 26 13 32 13 C39 13 44.5 17 43.5 27 C41 21 37 19 32 19 C26.5 19 23 22 20.5 27 Z"

function HairBack({ t }: { t: FaceTraits }) {
  switch (t.hair) {
    case "afro":
      return <circle cx="32" cy="24" r="16" fill={t.hairColor} />
    case "long":
      return <path d="M19 28 C18 13 25 11 32 11 C40 11 46.5 14 45 28 L46.5 47 C41 49.5 23 49.5 17.5 47 Z" fill={t.hairColor} />
    case "locs":
      return (
        <g fill={t.hairColor}>
          {[18.5, 22, 25.5, 38.5, 42, 45.5].map((x, i) => (
            <rect key={x} x={x - 1.8} y="20" width="3.6" height={i % 2 ? 26 : 22} rx="1.8" />
          ))}
        </g>
      )
    default:
      return null
  }
}

function HairFront({ t }: { t: FaceTraits }) {
  switch (t.hair) {
    case "short":
      return <path d={CAP} fill={t.hairColor} />
    case "afro":
      return <path d="M20 27 C19 18 25 15 32 15 C39 15 45 18 44 27 C41 22 37 20.5 32 20.5 C27 20.5 23 22 20 27 Z" fill={t.hairColor} />
    case "long":
      return <path d="M20.5 28 C20 16 26 13 32 13 C39 13 44.5 16.5 43.5 28 C40 21 35 18.5 28 19.5 C25 20 22.5 23 20.5 28 Z" fill={t.hairColor} />
    case "bun":
      return (
        <g fill={t.hairColor}>
          <circle cx="32" cy="10.5" r="5.5" />
          <path d={CAP} />
        </g>
      )
    case "curly":
      return (
        <g fill={t.hairColor}>
          {[[21.5, 24], [23.5, 18], [28, 14.5], [33.5, 13.5], [39, 15.5], [42.5, 20], [43, 25.5]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="5" />
          ))}
        </g>
      )
    case "buzz":
      return <path d="M21 25 C21 17 26 15 32 15 C38 15 43 17 43 25 C40 21 36 20 32 20 C28 20 24 21 21 25 Z" fill={t.hairColor} opacity="0.9" />
    case "locs":
      return <path d="M20 26 C20 16 26 13 32 13 C38 13 44 16 44 26 C41 21 37 19.5 32 19.5 C27 19.5 23 21 20 26 Z" fill={t.hairColor} />
    default:
      return null
  }
}

/** One illustrated person (head and shoulders). */
export function Face({ seed, traits, className, title, ring = true }: { seed?: string; traits?: Partial<FaceTraits>; className?: string; title?: string; ring?: boolean }) {
  const t = { ...traitsFor(seed ?? title ?? ""), ...traits }
  const hijab = t.hair === "hijab"
  return (
    <svg viewBox="0 0 64 64" className={cn("block", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {ring && <circle cx="32" cy="32" r="32" fill={t.bg} />}
      <g clipPath={ring ? "url(#blossom-face-clip)" : undefined}>
        <defs>
          <clipPath id="blossom-face-clip">
            <circle cx="32" cy="32" r="32" />
          </clipPath>
        </defs>
        <HairBack t={t} />
        <path d="M9 66 C9 51 19 44.5 32 44.5 C45 44.5 55 51 55 66 Z" fill={t.outfit} />
        <path d="M27 44.8 Q32 49.5 37 44.8" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" />
        {hijab ? (
          <path d="M18.5 30 C18.5 16 25 12 32 12 C39 12 45.5 16 45.5 30 C45.5 40 41 46 32 47.5 C23 46 18.5 40 18.5 30 Z" fill={t.accent} />
        ) : (
          <rect x="28" y="35" width="8" height="10" rx="3" fill={t.skin} />
        )}
        <ellipse {...HEAD} {...(hijab ? { rx: 9.2, ry: 11 } : {})} fill={t.skin} />
        {!hijab && <ellipse cx="20.6" cy="29.5" rx="1.8" ry="2.6" fill={t.skin} />}
        {!hijab && <ellipse cx="43.4" cy="29.5" rx="1.8" ry="2.6" fill={t.skin} />}
        <HairFront t={t} />
        <circle cx="27.6" cy="28.4" r="1.35" fill="#1c120d" />
        <circle cx="36.4" cy="28.4" r="1.35" fill="#1c120d" />
        <circle cx="25.4" cy="32.4" r="2" fill="#ff6b8a" opacity="0.22" />
        <circle cx="38.6" cy="32.4" r="2" fill="#ff6b8a" opacity="0.22" />
        <path d="M28.6 33.4 Q32 36.6 35.4 33.4" fill="none" stroke="#1c120d" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** Overlapping row of faces, e.g. "families who trust us". */
export function FaceStack({ seeds, size = "size-10", className }: { seeds: string[]; size?: string; className?: string }) {
  return (
    <div className={cn("flex -space-x-3", className)}>
      {seeds.map((s) => (
        <span key={s} className={cn("inline-block rounded-full ring-[3px] ring-white", size)}>
          <Face seed={s} className="size-full" />
        </span>
      ))}
    </div>
  )
}

/** Curated, diverse cast for illustrations (fictional people). */
export const CAST: Record<string, Partial<FaceTraits>> = {
  amara: { skin: SKIN[5], hair: "afro", hairColor: "#1c120d", bg: "#ffdbcf", outfit: "#0f9b8e" },
  wei: { skin: SKIN[1], hair: "bun", hairColor: "#1c120d", bg: "#dcecff", outfit: "#fe875d" },
  priya: { skin: SKIN[3], hair: "long", hairColor: "#1c120d", bg: "#fff1cc", outfit: "#7c5cdb" },
  noah: { skin: SKIN[0], hair: "short", hairColor: "#b0703a", bg: "#b1f0ce", outfit: "#2f7de1" },
  fatima: { skin: SKIN[2], hair: "hijab", accent: "#d94677", bg: "#ece5ff", outfit: "#183b32" },
  kofi: { skin: SKIN[6], hair: "buzz", hairColor: "#1c120d", bg: "#d2f5ef", outfit: "#f5a524" },
  sofia: { skin: SKIN[2], hair: "curly", hairColor: "#4a2c1a", bg: "#ffe1eb", outfit: "#2f7de1" },
  jamal: { skin: SKIN[4], hair: "locs", hairColor: "#1c120d", bg: "#dcecff", outfit: "#d94677" },
  maya: { skin: SKIN[1], hair: "long", hairColor: "#d8b26e", bg: "#d2f5ef", outfit: "#fe875d" },
  tala: { skin: SKIN[3], hair: "bun", hairColor: "#2e1c12", bg: "#b1f0ce", outfit: "#7c5cdb" },
}

export function CastFace({ name, className, title }: { name: keyof typeof CAST; className?: string; title?: string }) {
  return <Face traits={{ ...traitsFor(name), ...CAST[name] }} className={className} title={title} />
}
