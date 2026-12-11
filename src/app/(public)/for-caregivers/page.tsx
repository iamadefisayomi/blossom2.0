import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BadgeCheck, CalendarHeart, FileCheck2, HandCoins, HeartHandshake, IdCard, Repeat, ShieldCheck, Siren, Stethoscope, Wallet } from "lucide-react"
import { CastFace } from "@/components/blossom/people"
import { CtaBand, Faq, FeatureCard, PageHero, Section, SectionHeading } from "@/components/marketing/blocks"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "For caregivers",
  description: "Join Blossom as a nanny, early childhood educator or agency. Set your rate, build repeat families and get first call on emergency care.",
}

const REQUIREMENTS = [
  { icon: ShieldCheck, title: "Police Vulnerable Sector Check", body: "Issued by your local police service within the last 3 years.", tone: "bg-teal-soft text-teal" },
  { icon: Stethoscope, title: "First aid & CPR", body: "Standard First Aid with CPR-C, or equivalent, and not expired.", tone: "bg-berry-soft text-berry" },
  { icon: IdCard, title: "Government photo ID", body: "Driver's licence, passport or provincial photo card.", tone: "bg-sky-soft text-sky" },
  { icon: FileCheck2, title: "ECE number (optional)", body: "Early childhood educators get a badge and rank higher.", tone: "bg-sun-soft text-[#a86400]" },
]

export default function ForCaregivers() {
  return (
    <>
      <PageHero
        eyebrow="For caregivers"
        title={<>Do the work you love, <span className="text-gradient">on your terms</span></>}
        intro="Set your own rate and availability, build a roster of repeat families, and get first call when they need help fast."
        aside={
          <div className="relative mx-auto max-w-md">
            <div className="rounded-[32px] bg-white p-6 shadow-2xl ring-1 ring-black/5">
              <div className="flex items-center gap-4">
                <CastFace name="kofi" className="size-16" />
                <div>
                  <p className="text-lg font-semibold text-primary">Kwame A.</p>
                  <p className="flex items-center gap-1 text-sm text-teal"><BadgeCheck className="size-4" /> Verified · ECE</p>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                {[["$31", "per hour", "bg-mint"], ["14", "families", "bg-peach"], ["4.97", "rating", "bg-sky-soft"]].map(([v, l, c]) => (
                  <div key={l} className={cn("rounded-2xl p-3", c)}>
                    <p className="text-xl font-bold text-primary">{v}</p>
                    <p className="text-xs text-primary/70">{l}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-gradient-sunset p-4 text-white">
                <Siren className="size-5" />
                <p className="text-sm font-semibold">New emergency request · Tier 1 · 0.8 km away</p>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 hidden animate-float items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-primary shadow-xl sm:flex">
              <HandCoins className="size-5 text-sun" /> Weekly earnings summary
            </div>
          </div>
        }
      >
        <Link href="/signup?role=caregiver" className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-sunset px-6 font-semibold text-white shadow-lg">
          Apply to join <ArrowRight className="size-4" />
        </Link>
      </PageHero>

      <Section tint="white">
        <SectionHeading eyebrow="Why Blossom" title="Built around caregivers, not just bookings" />
        <div className="stagger mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard icon={Wallet} tone="sun" title="Set your own rate" body="Families see your rate up front. Parents can't change it, and there's no bidding race to the bottom." />
          <FeatureCard icon={Repeat} tone="green" title="Repeat families" body="Families add you to their Care Circle, so you build a steady, predictable roster." />
          <FeatureCard icon={Siren} tone="coral" title="First call on urgent care" body="Circle caregivers get emergency requests before the open network, often at a premium rate." />
          <FeatureCard icon={HeartHandshake} tone="lilac" title="Everything you need to know" body="The Child Passport gives you allergies, routines and comfort items the moment you arrive." />
          <FeatureCard icon={CalendarHeart} tone="sky" title="Simple session tools" body="PIN handoff, one-tap updates with photos, incident logging and checkout, all from your phone." />
          <FeatureCard icon={ShieldCheck} tone="teal" title="Safety for you too" body="Verified families, clear house rules and a full timestamped record of every session." />
        </div>
      </Section>

      <Section id="verification">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <SectionHeading
            eyebrow="Verification"
            title="What you'll need to get verified"
            intro="Upload your documents in the app. A real person on our trust & safety team reviews them, usually within 2 business days."
          />
          <div className="stagger grid gap-4 sm:grid-cols-2">
            {REQUIREMENTS.map(({ icon: Icon, title, body, tone }) => (
              <div key={title} className="lift rounded-3xl bg-white p-6 ring-1 ring-black/[0.05]">
                <span className={cn("grid size-11 place-items-center rounded-2xl", tone)}><Icon className="size-5" /></span>
                <h3 className="mt-4 font-semibold text-primary">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section tint="white">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading eyebrow="FAQ" title="Caregiver questions" />
          <Faq
            items={[
              { q: "How much does it cost to join?", a: "Applying and getting verified is free. Blossom keeps a share of each card payment, shown on the pricing page before you start." },
              { q: "Can I work as an agency?", a: "Yes. Licensed agencies can join with an agency profile, and families can add you to Tier 3 of their Care Circle." },
              { q: "What if my VSC is about to expire?", a: "We remind you 30 days before any credential expires, so you can upload the renewal without losing your verified badge." },
              { q: "Do I have to accept every emergency request?", a: "No. Accept or decline from the app. If you decline, the request moves to the next caregiver." },
            ]}
          />
        </div>
      </Section>

      <Section>
        <CtaBand title="Families are looking for you" body="Create your profile today, then upload your credentials." primary={{ href: "/signup?role=caregiver", label: "Apply now" }} />
      </Section>
    </>
  )
}
