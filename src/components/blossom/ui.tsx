import type { ReactNode } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Face } from "@/components/blossom/people"
import { date } from "@/lib/format"
import { fileUrl } from "@/lib/files"
import { cn } from "@/lib/utils"

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("eyebrow", className)}>{children}</p>
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "relative isolate flex flex-col gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-mint/55 via-white to-peach/55 px-5 py-5 ring-1 ring-black/[0.05] md:flex-row md:items-center md:justify-between md:px-7 md:py-6",
        "print:bg-none print:p-0 print:ring-0",
        className,
      )}
    >
      <Meadow />
      <div className="max-w-3xl min-w-0 space-y-1.5">
        {eyebrow && <div className="flex flex-wrap items-center gap-2">{eyebrow}</div>}
        <h1 className="animate-fade-up text-[21px] leading-tight font-bold tracking-tight text-primary md:text-[26px]">{title}</h1>
        {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Soft flowers along the edge of page banners. Decoration only. */
function Meadow() {
  const flower = (x: number, y: number, s: number, c: string) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 Q-2 26 1 60" stroke="#8ec9ad" strokeWidth="2.5" fill="none" />
      {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-8" rx="5.5" ry="8" transform={`rotate(${r})`} fill={c} />)}
      <circle r="4.5" fill="#f5a524" />
    </g>
  )
  return (
    <svg aria-hidden viewBox="0 0 320 90" preserveAspectRatio="xMaxYMax meet" className="pointer-events-none absolute right-0 bottom-0 -z-10 h-full max-h-24 w-80 opacity-35 print:hidden">
      {flower(60, 58, 0.7, "#fe875d")}
      {flower(112, 42, 1, "#d94677")}
      {flower(170, 60, 0.75, "#7c5cdb")}
      {flower(226, 38, 1.1, "#fe875d")}
      {flower(284, 55, 0.85, "#2f7de1")}
    </svg>
  )
}

const TONES = {
  green: "bg-mint text-mint-foreground",
  dark: "bg-primary text-primary-foreground",
  coral: "bg-peach text-rust",
  red: "bg-destructive/10 text-destructive",
  grey: "bg-secondary text-secondary-foreground",
  amber: "bg-sun-soft text-[#8a5300]",
  sky: "bg-sky-soft text-sky",
  lilac: "bg-lilac-soft text-lilac",
  berry: "bg-berry-soft text-berry",
  teal: "bg-teal-soft text-teal",
} as const
export type Tone = keyof typeof TONES

export const STATUS_TONE: Record<string, Tone> = {
  requested: "amber",
  confirmed: "teal",
  en_route: "sky",
  active: "dark",
  completed: "grey",
  cancelled: "red",
}

export function Pill({ tone = "grey", dot, children, className }: { tone?: Tone; dot?: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export function Panel({ className, children, dark, id }: { className?: string; children: ReactNode; dark?: boolean; id?: string }) {
  return (
    <section
      id={id}
      className={cn(
        "rounded-2xl p-5 md:p-6",
        dark
          ? "bg-gradient-brand text-primary-foreground shadow-[0_12px_30px_-14px_rgba(24,59,50,0.6)]"
          : "bg-card ring-1 ring-foreground/[0.06] shadow-[0_1px_2px_rgba(24,59,50,0.04),0_8px_24px_-16px_rgba(24,59,50,0.18)]",
        className,
      )}
    >
      {children}
    </section>
  )
}

export function PanelTitle({ icon, children, aside, className }: { icon?: ReactNode; children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-primary">
        {icon && <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-peach text-rust [&_svg]:size-4">{icon}</span>}
        {children}
      </h2>
      {aside}
    </div>
  )
}

const STAT_TONES = {
  green: { chip: "bg-mint text-mint-foreground", bar: "bg-gradient-to-r from-[#2f8f6f] to-[#6fd3a5]", glow: "from-mint/60" },
  coral: { chip: "bg-peach text-rust", bar: "bg-gradient-sunset", glow: "from-peach/70" },
  sky: { chip: "bg-sky-soft text-sky", bar: "bg-gradient-sky", glow: "from-sky-soft" },
  sun: { chip: "bg-sun-soft text-[#a86400]", bar: "bg-gradient-sun", glow: "from-sun-soft" },
  lilac: { chip: "bg-lilac-soft text-lilac", bar: "bg-gradient-to-r from-lilac to-berry", glow: "from-lilac-soft" },
  teal: { chip: "bg-teal-soft text-teal", bar: "bg-gradient-teal", glow: "from-teal-soft" },
} as const
export type StatTone = keyof typeof STAT_TONES

export function Stat({
  label,
  value,
  unit,
  hint,
  icon,
  dark,
  progress,
  tone = "green",
}: {
  label: string
  value: ReactNode
  unit?: string
  hint?: ReactNode
  icon?: ReactNode
  dark?: boolean
  progress?: number
  tone?: StatTone
}) {
  const t = STAT_TONES[tone]
  return (
    <Panel dark={dark} className="lift relative flex flex-col gap-2 overflow-hidden">
      {!dark && <div aria-hidden className={cn("pointer-events-none absolute -top-12 -right-12 size-32 rounded-full bg-gradient-to-br to-transparent opacity-80", t.glow)} />}
      <div className="relative flex items-start justify-between">
        <p className={cn("eyebrow", dark && "text-primary-foreground/70")}>{label}</p>
        {icon && (
          <span className={cn("grid size-9 place-items-center rounded-xl [&_svg]:size-4", dark ? "bg-white/15 text-mint" : t.chip)}>
            {icon}
          </span>
        )}
      </div>
      <p className="relative animate-fade-up text-3xl font-bold tracking-tight md:text-[26px]">
        {value}
        {unit && <span className={cn("ml-1 text-lg font-medium", dark ? "text-primary-foreground/60" : "text-muted-foreground")}>{unit}</span>}
      </p>
      {hint && <div className={cn("relative text-xs font-medium", dark ? "text-primary-foreground/75" : "text-muted-foreground")}>{hint}</div>}
      {progress != null && (
        <div className={cn("relative mt-1 h-2 overflow-hidden rounded-full", dark ? "bg-white/15" : "bg-secondary")}>
          <div
            className={cn("h-full origin-left animate-grow-x rounded-full", dark ? "bg-mint" : t.bar)}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
    </Panel>
  )
}

export function PersonAvatar({
  name,
  src,
  className,
}: {
  name: string
  src?: string | null
  className?: string
  /** @deprecated avatars without a photo now get an illustrated face */
  tone?: "green" | "coral" | "dark"
}) {
  return (
    <Avatar className={cn("size-10", className)}>
      {src && <AvatarImage src={fileUrl(src)} alt={name} className="object-cover" />}
      <AvatarFallback className="bg-transparent p-0">
        <Face seed={name} className="size-full" />
        <span className="sr-only">{name}</span>
      </AvatarFallback>
    </Avatar>
  )
}

/** Calendar-page style date, such as DEC 14. */
export function DateTile({ at }: { at: string }) {
  return (
    <span className="grid w-13 shrink-0 rounded-xl bg-gradient-to-b from-peach to-sun-soft py-1.5 text-center">
      <span className="text-[10px] font-bold text-rust uppercase">{date(at, { month: "short", year: undefined, day: undefined })}</span>
      <span className="text-xl leading-none font-bold text-primary">{date(at, { day: "numeric", year: undefined, month: undefined })}</span>
    </span>
  )
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex animate-fade-in flex-col items-center gap-2 rounded-2xl border border-dashed border-primary/15 bg-gradient-to-b from-mint/25 via-white to-peach/20 px-6 py-10 text-center">
      {icon && (
        <div className="relative mb-1">
          <span aria-hidden className="absolute inset-0 animate-ping-soft rounded-full bg-coral/25" />
          <div className="relative grid size-12 place-items-center rounded-full bg-gradient-sunset text-white shadow-md [&_svg]:size-5">{icon}</div>
        </div>
      )}
      <p className="font-semibold text-primary">{title}</p>
      {children && <div className="max-w-md text-sm text-muted-foreground">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}
