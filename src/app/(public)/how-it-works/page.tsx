import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarCheck,
  FileText,
  KeyRound,
  Layers,
  MessageCircle,
  Receipt,
  Search,
  ShieldCheck,
  Siren,
  Sparkles,
} from "lucide-react"
import { CastFace } from "@/components/blossom/people"
import { CHIP, CtaBand, FeatureCard, PageHero, Section, SectionHeading, type ChipTone } from "@/components/marketing/blocks"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "How it works",
  description: "How Blossom matches families with vetted caregivers, shares the Child Passport safely and covers snow days.",
}

const JOURNEY: { icon: typeof Search; tone: ChipTone; title: string; body: string }[] = [
  { icon: Search, tone: "green", title: "Search with safety built in", body: "Only caregivers with a verified police Vulnerable Sector Check and first aid/CPR show up. Under-18-month-olds are matched only with infant-experienced caregivers." },
  { icon: Sparkles, tone: "sky", title: "Ranked for your family", body: "We score language, care philosophy, experience, distance and rating, then explain every match so you can decide quickly." },
  { icon: CalendarCheck, tone: "sun", title: "Request & confirm", body: "Pick a time and the children. The rate comes from the caregiver's profile, so there are no surprises. They confirm in the app." },
  { icon: KeyRound, tone: "coral", title: "Doorstep PIN handoff", body: "Your caregiver enters the 4-digit PIN from your booking at the door. That starts the session and unlocks your Child Passport for them." },
  { icon: MessageCircle, tone: "lilac", title: "Live timeline & chat", body: "Meals, naps, outings and milestones arrive as they happen, with photos stored privately. Any incident is logged and flagged to you instantly." },
  { icon: Receipt, tone: "teal", title: "Checkout & receipt", body: "At checkout the Passport locks again and a CRA-ready receipt is generated for the child care expenses deduction." },
]

export default function HowItWorks() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title={<>Care that&apos;s <span className="text-gradient">safe by design</span>, start to finish</>}
        intro="Every step, from search to receipt, has a safety check built in. Here's what happens behind the scenes."
        aside={
          <div className="relative mx-auto grid max-w-md grid-cols-3 gap-4">
            {(["priya", "kofi", "maya", "fatima", "jamal", "wei"] as const).map((n, i) => (
              <div key={n} className={cn("aspect-square animate-float rounded-[28px] p-2 shadow-lg ring-1 ring-black/5", ["bg-white", "bg-peach", "bg-sky-soft", "bg-sun-soft", "bg-lilac-soft", "bg-mint"][i])} style={{ animationDelay: `${-i * 0.9}s` }}>
                <CastFace name={n} className="size-full" />
              </div>
            ))}
          </div>
        }
      >
        <Link href="/signup?role=parent" className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-brand px-6 font-semibold text-white shadow-lg">
          Create a family account <ArrowRight className="size-4" />
        </Link>
      </PageHero>

      <Section tint="white">
        <SectionHeading eyebrow="The family journey" title="Six steps to a calm day" />
        <ol className="stagger relative mt-12 grid gap-6 md:grid-cols-2">
          {JOURNEY.map(({ icon: Icon, tone, title, body }, i) => (
            <li key={title} className="lift flex gap-5 rounded-3xl bg-white p-6 ring-1 ring-black/[0.05]">
              <div className="flex flex-col items-center">
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl text-white shadow-md", CHIP[tone])}>
                  <Icon className="size-5" />
                </span>
                <span className="mt-2 text-xs font-bold text-muted-foreground">0{i + 1}</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-primary">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="emergency">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Care Circles & emergency dispatch" title="When plans fall apart, your circle steps in" intro="Build a tiered roster of caregivers you trust. When you need someone fast, Blossom works down the list for you." />
            <ul className="mt-8 space-y-4">
              {[
                { t: "Tier 1 · Primary circle", d: "Your favourites get the first 15 minutes.", c: "bg-teal" },
                { t: "Tier 2 · Standby", d: "Next 20 minutes, if no one in Tier 1 accepts.", c: "bg-sky" },
                { t: "Tier 3 · Agencies", d: "Licensed agencies with guaranteed substitution.", c: "bg-lilac" },
                { t: "Open network", d: "Up to 25 vetted caregivers nearby, within your rate cap.", c: "bg-coral" },
              ].map((x) => (
                <li key={x.t} className="flex items-start gap-3">
                  <span className={cn("mt-1.5 size-3 shrink-0 rounded-full ring-4 ring-white", x.c)} />
                  <span><b className="text-primary">{x.t}</b><span className="block text-sm text-muted-foreground">{x.d}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="relative overflow-hidden rounded-[32px] bg-gradient-sunset p-8 text-white shadow-2xl">
              <div aria-hidden className="absolute -right-10 -bottom-10 size-56 animate-blob bg-sun/50 blur-2xl" />
              <p className="flex items-center gap-2 text-sm font-semibold"><Siren className="size-4" /> Emergency request</p>
              <p className="mt-2 text-2xl font-bold">Snow day · 2 children · 8:00 AM–5:00 PM</p>
              <div className="mt-6 space-y-3">
                {[["Claire T.", "Tier 1", "Accepted · ETA 7:42", "amara"], ["Marcus V.", "Tier 1", "Notified", "jamal"], ["Amina N.", "Tier 2", "Waiting", "fatima"]].map(([n, t, s, f], i) => (
                  <div key={n} className="flex items-center gap-3 rounded-2xl bg-white/15 p-3 backdrop-blur" style={{ opacity: 1 - i * 0.15 }}>
                    <CastFace name={f as "amara"} className="size-10" />
                    <span className="flex-1"><b>{n}</b><span className="block text-xs text-white/75">{t}</span></span>
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", i === 0 ? "bg-white text-rust" : "bg-white/20")}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -top-5 -right-3 flex animate-wiggle items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-primary shadow-xl">
              <Bell className="size-4 text-coral" /> 3 caregivers notified
            </div>
          </div>
        </div>
      </Section>

      <Section tint="white">
        <SectionHeading center eyebrow="Peace of mind" title="Safety you can see" />
        <div className="stagger mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <FeatureCard icon={BadgeCheck} tone="green" title="Human-reviewed credentials" body="Our trust & safety team checks every VSC, first aid certificate and ID, and tracks expiry dates." />
          <FeatureCard icon={FileText} tone="coral" title="Time-boxed Passport" body="Your child's medical and routine details unlock at handoff and lock after checkout." />
          <FeatureCard icon={ShieldCheck} tone="sky" title="Private photos" body="Session photos are never public links. They're served only to you and your caregiver." />
          <FeatureCard icon={Layers} tone="lilac" title="Full audit trail" body="Every update, incident and handoff is timestamped and kept on your booking." />
        </div>
      </Section>

      <Section>
        <CtaBand
          title="Start your Care Circle today"
          body="It's free to join. You only pay for care that happens."
          primary={{ href: "/signup?role=parent", label: "Create an account" }}
          secondary={{ href: "/help", label: "Read the FAQ" }}
        />
      </Section>
    </>
  )
}

