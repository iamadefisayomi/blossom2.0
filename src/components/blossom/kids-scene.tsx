import type { ReactNode } from "react"
import { SKIN } from "@/components/blossom/people"

/**
 * Animated playground illustration for the home and auth pages (pure SVG + CSS).
 * Hidden from screen readers: where it carries meaning, wrap it in a role="img" with a label.
 * Every animated <g> sits inside a translated <g>, so it moves around its own local origin.
 * The global reduced-motion rule in globals.css stops all of it.
 */

const INK = "#2b1a12"
type Hair = "puffs" | "bob" | "curly" | "short"

const CAP = "M-27 0 C-30 -24 -15 -31 0 -31 C15 -31 30 -24 27 0 C22 -13 11 -17 0 -17 C-11 -17 -22 -13 -27 0 Z"

/** A big cartoon head centred on 0,0. */
function Head({ skin, hair, hairColor, bow, blinkDelay = 0 }: { skin: string; hair: Hair; hairColor: string; bow?: string; blinkDelay?: number }) {
  return (
    <g>
      {hair === "puffs" && (
        <g fill={hairColor}>
          <circle cx="-23" cy="-21" r="13" />
          <circle cx="23" cy="-21" r="13" />
        </g>
      )}
      {hair === "bob" && <path d="M-30 18 C-35 -20 -20 -32 0 -32 C20 -32 35 -20 30 18 C22 25 -22 25 -30 18 Z" fill={hairColor} />}
      <circle cx="-26" cy="3" r="5" fill={skin} />
      <circle cx="26" cy="3" r="5" fill={skin} />
      <ellipse rx="26" ry="25" fill={skin} />
      {hair === "curly" ? (
        <g fill={hairColor}>
          {[[-24, -9], [-20, -19], [-11, -26], [0, -28], [11, -26], [20, -19], [24, -9]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="9" />
          ))}
        </g>
      ) : (
        <path d={CAP} fill={hairColor} />
      )}
      {bow && (
        <g fill={bow}>
          <circle cx="-15" cy="-15" r="3.5" />
          <circle cx="15" cy="-15" r="3.5" />
        </g>
      )}
      <g transform="translate(0 2)">
        <g className="animate-blink" style={{ animationDelay: `${blinkDelay}s` }} fill={INK}>
          <circle cx="-9.5" r="3.2" />
          <circle cx="9.5" r="3.2" />
          <circle cx="-8.4" cy="-1.1" r="1" fill="#fff" />
          <circle cx="10.6" cy="-1.1" r="1" fill="#fff" />
        </g>
      </g>
      <circle cx="-16" cy="9" r="4.5" fill="#ff5c7a" opacity="0.28" />
      <circle cx="16" cy="9" r="4.5" fill="#ff5c7a" opacity="0.28" />
      <path d="M-7 9 Q0 19 7 9 Z" fill="#8c2f2a" stroke="#8c2f2a" strokeWidth="1.5" strokeLinejoin="round" />
    </g>
  )
}

/** Rounded limb from one point to another. */
function Limb({ d, color, width = 10 }: { d: string; color: string; width?: number }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
}

function Cloud({ x, y, scale = 1, delay = 0 }: { x: number; y: number; scale?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="animate-drift" style={{ animationDelay: `${delay}s` }} fill="#fff" opacity="0.92">
        <circle cx="-22" r="14" />
        <circle cy="-8" r="19" />
        <circle cx="22" r="14" />
        <rect x="-36" y="-2" width="72" height="16" rx="8" />
      </g>
    </g>
  )
}

function Flower({ x, y, color, delay }: { x: number; y: number; color: string; delay: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="animate-sway" style={{ animationDelay: `${delay}s` }}>
        <path d="M0 0 V-16" stroke="#2f8f6f" strokeWidth="2.5" strokeLinecap="round" />
        <g transform="translate(0 -19)" fill={color}>
          <circle cy="-4.5" r="4" />
          <circle cx="4.5" r="4" />
          <circle cy="4.5" r="4" />
          <circle cx="-4.5" r="4" />
          <circle r="3" fill="#fff1cc" />
        </g>
      </g>
    </g>
  )
}

function Balloon({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g>
      <path d={`M0 0 Q${x / 2 + 5} ${y / 2} ${x} ${y + 24}`} fill="none" stroke="#fff" strokeWidth="1.5" />
      <path d={`M${x - 4} ${y + 27} L${x} ${y + 21} L${x + 4} ${y + 27} Z`} fill={color} />
      <ellipse cx={x} cy={y} rx="18" ry="22" fill={color} />
      <ellipse cx={x - 6} cy={y - 8} rx="4" ry="6.5" fill="#fff" opacity="0.4" />
    </g>
  )
}

function At({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}>{children}</g>
}

export function KidsScene({ className }: { className?: string }) {
  const [, light, tan, , brown, , deep] = SKIN
  return (
    <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice" overflow="visible" aria-hidden className={className}>
      {/* sky */}
      <At x={318} y={118}>
        <g className="animate-[spin_40s_linear_infinite]" stroke="#f5a524" strokeWidth="5" strokeLinecap="round">
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d="M0 -39 V-47" transform={`rotate(${i * 36})`} />
          ))}
        </g>
        <circle r="30" fill="#ffc64d" />
      </At>
      <Cloud x={245} y={175} scale={0.8} />
      <Cloud x={215} y={95} scale={0.6} delay={-5} />

      {/* hills: drawn far past the viewBox so wide, short crops stay filled */}
      <path d="M-500 400 H-60 Q60 330 190 385 T440 365 Q520 350 900 400 V900 H-500 Z" fill="#a9e2bf" />
      {/* house, only visible in crops wider than the viewBox */}
      <At x={482} y={408}>
        <rect x="18" y="-92" width="13" height="30" fill="#a0401c" />
        <rect x="-38" y="-52" width="76" height="70" fill="#fff1cc" />
        <path d="M-50 -48 L0 -92 L50 -48 Z" fill="#d94677" strokeLinejoin="round" stroke="#d94677" strokeWidth="4" />
        <path d="M-11 18 V-12 A11 11 0 0 1 11 -12 V18 Z" fill="#0f9b8e" />
        <rect x="-30" y="-36" width="14" height="14" rx="3" fill="#a8dcff" />
        <rect x="16" y="-36" width="14" height="14" rx="3" fill="#a8dcff" />
      </At>
      <path d="M-500 430 H-40 Q110 400 230 425 T460 415 H900 V900 H-500 Z" fill="#6cc795" />

      {/* tree */}
      <path d="M50 442 Q60 330 52 190 H80 Q76 330 92 442 Z" fill="#8a5a3c" />
      <g fill="#2f8f6f">
        <circle cx="10" cy="140" r="46" />
        <circle cx="62" cy="100" r="56" />
        <circle cx="122" cy="132" r="42" />
        <circle cx="66" cy="160" r="40" />
      </g>
      <g fill="#48ab86">
        <circle cx="48" cy="86" r="30" />
        <circle cx="112" cy="122" r="20" />
      </g>
      <g fill="#fe875d">
        <circle cx="28" cy="132" r="6" />
        <circle cx="88" cy="142" r="6" />
        <circle cx="84" cy="80" r="6" />
        <circle cx="136" cy="140" r="6" />
      </g>

      {/* kid on the swing */}
      <At x={150} y={186}>
        <g className="animate-swing">
          <path d="M-34 -8 V160 M34 -8 V160" stroke="#f7e3c4" strokeWidth="3" />
          <Limb d="M-9 152 V188" color={deep} width={11} />
          <Limb d="M9 152 V188" color={deep} width={11} />
          <ellipse cx="-11" cy="194" rx="9" ry="6" fill="#fff" />
          <ellipse cx="11" cy="194" rx="9" ry="6" fill="#fff" />
          <rect x="-42" y="157" width="84" height="8" rx="4" fill="#a0401c" />
          <path d="M-16 112 Q0 106 16 112 L24 160 Q0 167 -24 160 Z" fill="#f5a524" />
          <Limb d="M-14 117 L-33 104" color={deep} />
          <Limb d="M14 117 L33 104" color={deep} />
          <At x={0} y={86}>
            <Head skin={deep} hair="puffs" hairColor="#1c120d" bow="#d94677" />
          </At>
        </g>
      </At>

      {/* branch sits over the rope ends */}
      <path d="M66 205 Q120 170 208 184" fill="none" stroke="#8a5a3c" strokeWidth="12" strokeLinecap="round" />

      {/* kid jumping for joy */}
      <At x={264} y={458}>
        <g className="animate-hop-shadow"><ellipse rx="26" ry="5" fill="#183b32" opacity="0.2" /></g>
        <g className="animate-hop">
          <Limb d="M-9 -44 L-13 -8" color={light} width={11} />
          <Limb d="M9 -44 L13 -8" color={light} width={11} />
          <ellipse cx="-15" cy="-4" rx="10" ry="6" fill="#d94677" />
          <ellipse cx="15" cy="-4" rx="10" ry="6" fill="#d94677" />
          <Limb d="M-13 -80 L-35 -106" color={light} />
          <Limb d="M13 -80 L35 -106" color={light} />
          <path d="M-16 -86 Q0 -92 16 -86 L17 -52 H-17 Z" fill="#2f7de1" />
          <path d="M-17 -60 H17 L20 -34 H2 L0 -44 L-2 -34 H-20 Z" fill="#183b32" />
          <path d="M-16.5 -74 H16.5" stroke="#fff" strokeWidth="5" />
          <At x={0} y={-112}>
            <Head skin={light} hair="short" hairColor="#7a4a2a" blinkDelay={-1.4} />
          </At>
        </g>
      </At>

      {/* kid with balloons */}
      <At x={334} y={474}>
        <ellipse rx="26" ry="5" fill="#183b32" opacity="0.2" />
        <At x={27} y={-92}>
          <g className="animate-sway">
            <Balloon x={-50} y={-118} color="#7c5cdb" />
            <Balloon x={-14} y={-104} color="#fe875d" />
            <Balloon x={-33} y={-148} color="#d94677" />
          </g>
        </At>
        <Limb d="M-8 -38 V-8" color={tan} width={11} />
        <Limb d="M8 -38 V-8" color={tan} width={11} />
        <ellipse cx="-10" cy="-4" rx="9" ry="6" fill="#7c5cdb" />
        <ellipse cx="10" cy="-4" rx="9" ry="6" fill="#7c5cdb" />
        <Limb d="M13 -70 L27 -92" color={tan} />
        <Limb d="M-13 -70 L-24 -50" color={tan} />
        <path d="M-14 -78 Q0 -84 14 -78 L26 -32 Q0 -24 -26 -32 Z" fill="#fe875d" />
        <g fill="#fff" opacity="0.75">
          <circle cx="-9" cy="-44" r="2.5" /><circle cx="4" cy="-52" r="2.5" /><circle cx="13" cy="-40" r="2.5" /><circle cx="-4" cy="-64" r="2.5" />
        </g>
        <g transform="translate(0 -102) scale(0.95)">
          <g className="animate-nod"><Head skin={tan} hair="bob" hairColor="#2e1c12" blinkDelay={-2.6} /></g>
        </g>
      </At>

      {/* toddler and a bouncing ball */}
      <At x={78} y={478}>
        <ellipse cx="4" rx="40" ry="6" fill="#183b32" opacity="0.2" />
        <path d="M-15 -42 Q0 -48 15 -42 L20 -6 Q0 2 -20 -6 Z" fill="#7c5cdb" />
        <Limb d="M-12 -7 L-26 -5" color="#5b3fc0" width={13} />
        <Limb d="M12 -7 L26 -5" color="#5b3fc0" width={13} />
        <circle cx="-34" cy="-7" r="7" fill="#fff" />
        <circle cx="34" cy="-7" r="7" fill="#fff" />
        <Limb d="M-12 -36 L-24 -22" color={brown} width={9} />
        <g transform="translate(12 -36)"><g className="animate-wave"><Limb d="M0 0 L22 -18" color={brown} width={9} /></g></g>
        <g transform="translate(0 -64) scale(0.9)">
          <g className="animate-nod [animation-delay:-1s]"><Head skin={brown} hair="curly" hairColor="#2e1c12" blinkDelay={-3.3} /></g>
        </g>
      </At>
      <At x={172} y={468}>
        <g className="animate-hop-shadow"><ellipse rx="14" ry="4" fill="#183b32" opacity="0.2" /></g>
        <g className="animate-hop [animation-duration:1.1s]">
          <circle cy="-14" r="14" fill="#fff" />
          <path d="M-14 -14 A14 14 0 0 1 14 -14 Q0 -22 -14 -14 Z" fill="#d94677" />
          <path d="M-14 -14 A14 14 0 0 0 14 -14 Q0 -6 -14 -14 Z" fill="#2f7de1" />
        </g>
      </At>

      <Flower x={214} y={470} color="#d94677" delay={0} />
      <Flower x={299} y={484} color="#fff" delay={-1} />
      <Flower x={130} y={488} color="#f5a524" delay={-2} />
      <Flower x={-30} y={476} color="#fe875d" delay={-1.5} />
      <Flower x={420} y={474} color="#d94677" delay={-0.6} />
      <Flower x={505} y={466} color="#f5a524" delay={-2.4} />
    </svg>
  )
}
