import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { ArrowRight, ChevronDown } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Animated colour blobs behind a hero. Purely decorative. */
export function Blobs({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      <div className="absolute -top-24 -left-20 size-[28rem] animate-blob bg-mint/70 blur-3xl" />
      <div className="absolute top-10 right-[-6rem] size-[26rem] animate-blob bg-peach/80 blur-3xl [animation-delay:-6s]" />
      <div className="absolute bottom-[-8rem] left-1/3 size-[24rem] animate-blob bg-sky-soft blur-3xl [animation-delay:-12s]" />
      <div className="absolute top-1/3 left-1/2 size-[16rem] animate-blob bg-sun-soft blur-3xl [animation-delay:-3s]" />
    </div>
  )
}

export function Section({ id, className, children, tint }: { id?: string; className?: string; children: ReactNode; tint?: "white" | "none" }) {
  return (
    <section id={id} className={cn("py-16 md:py-24", tint === "white" && "bg-white/80", className)}>
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">{children}</div>
    </section>
  )
}

export function SectionHeading({ eyebrow, title, intro, center, className, as: H = "h2" }: { as?: "h1" | "h2"; eyebrow?: string; title: ReactNode; intro?: ReactNode; center?: boolean; className?: string }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center", className)}>
      {eyebrow && (
        <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold tracking-wide text-rust uppercase ring-1 ring-peach">
          <span className="size-1.5 rounded-full bg-coral" />
          {eyebrow}
        </p>
      )}
      <H className="mt-3 text-3xl leading-tight font-bold tracking-tight text-primary md:text-4xl">{title}</H>
      {intro && <p className="mt-3 text-base text-muted-foreground md:text-lg">{intro}</p>}
    </div>
  )
}

export const CHIP = {
  green: "bg-gradient-brand",
  coral: "bg-gradient-sunset",
  sky: "bg-gradient-sky",
  sun: "bg-gradient-sun",
  teal: "bg-gradient-teal",
  lilac: "bg-gradient-to-br from-lilac to-berry",
} as const
export type ChipTone = keyof typeof CHIP
const SOFT = {
  green: "from-mint/50",
  coral: "from-peach/70",
  sky: "from-sky-soft",
  sun: "from-sun-soft",
  teal: "from-teal-soft",
  lilac: "from-lilac-soft",
} as const

export function FeatureCard({ icon: Icon, title, body, tone = "green", href }: { icon: LucideIcon; title: string; body: ReactNode; tone?: ChipTone; href?: string }) {
  const inner = (
    <>
      <div aria-hidden className={cn("absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent opacity-70 transition-opacity group-hover:opacity-100", SOFT[tone])} />
      <span className={cn("relative grid size-12 place-items-center rounded-2xl text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6", CHIP[tone])}>
        <Icon className="size-5" />
      </span>
      <h3 className="relative mt-5 text-lg font-semibold text-primary">{title}</h3>
      <div className="relative mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</div>
      {href && (
        <span className="relative mt-4 inline-flex items-center gap-1 text-sm font-semibold text-rust">
          Learn more <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </span>
      )}
    </>
  )
  const cls = "group lift relative overflow-hidden rounded-3xl bg-white p-6 ring-1 ring-black/[0.05]"
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>
}

export function Steps({ steps }: { steps: { title: string; body: ReactNode; tone: ChipTone }[] }) {
  return (
    <ol className="stagger grid gap-5 md:grid-cols-3">
      {steps.map((s, i) => (
        <li key={s.title} className="relative rounded-3xl bg-white p-6 ring-1 ring-black/[0.05]">
          <span className={cn("grid size-11 place-items-center rounded-full text-lg font-bold text-white shadow-md", CHIP[s.tone])}>{i + 1}</span>
          <h3 className="mt-4 text-lg font-semibold text-primary">{s.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
        </li>
      ))}
    </ol>
  )
}

export function CtaBand({ title, body, primary, secondary }: { title: ReactNode; body?: ReactNode; primary: { href: string; label: string }; secondary?: { href: string; label: string } }) {
  return (
    <div className="relative overflow-hidden rounded-[32px] bg-gradient-brand px-6 py-12 text-white md:px-14 md:py-16">
      <div aria-hidden className="absolute -top-20 -right-10 size-72 animate-blob bg-coral/40 blur-3xl" />
      <div aria-hidden className="absolute -bottom-24 left-10 size-72 animate-blob bg-sky/30 blur-3xl [animation-delay:-8s]" />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <h2 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">{title}</h2>
          {body && <p className="mt-3 text-white/80 md:text-lg">{body}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={primary.href} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-primary shadow-lg transition-transform hover:-translate-y-0.5">
            {primary.label} <ArrowRight className="size-4" />
          </Link>
          {secondary && (
            <Link href={secondary.href} className="inline-flex h-12 items-center rounded-full px-6 font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10">
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

/** No-JS accordion built on <details>. */
export function Faq({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-3xl bg-white ring-1 ring-black/[0.05]">
      {items.map((it) => (
        <details key={it.q} className="group px-6 py-5 open:bg-gradient-to-r open:from-mint/20 open:to-transparent">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-primary [&::-webkit-details-marker]:hidden">
            {it.q}
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary transition-transform duration-300 group-open:rotate-180 group-open:bg-coral group-open:text-white">
              <ChevronDown className="size-4" />
            </span>
          </summary>
          <div className="mt-3 animate-fade-in text-sm leading-relaxed text-muted-foreground">{it.a}</div>
        </details>
      ))}
    </div>
  )
}

export function PageHero({ eyebrow, title, intro, children, aside }: { eyebrow: string; title: ReactNode; intro: ReactNode; children?: ReactNode; aside?: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden">
      <Blobs />
      <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 py-14 md:px-8 md:py-20 lg:grid-cols-[1.1fr_1fr]">
        <div className="stagger space-y-5">
          <SectionHeading as="h1" eyebrow={eyebrow} title={<span className="text-4xl md:text-5xl">{title}</span>} />
          <p className="max-w-xl text-lg text-muted-foreground">{intro}</p>
          {children}
        </div>
        {aside && <div className="animate-pop [animation-delay:200ms]">{aside}</div>}
      </div>
    </section>
  )
}
