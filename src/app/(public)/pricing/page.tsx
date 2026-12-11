import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Building2, HandCoins, Lock, ReceiptText, ShieldCheck, Users } from "lucide-react"
import { CtaBand, Faq, FeatureCard, PageHero, Section, SectionHeading, Steps } from "@/components/marketing/blocks"
import { money } from "@/lib/format"
import { feeCents, PLATFORM_FEE_PERCENT } from "@/lib/stripe"

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free to join. Caregivers set their own hourly rate, families pay after care happens, and Blossom keeps a small share of each payout.",
}

const EXAMPLE = 8 * 2600

export default function PricingPage() {
  const fee = feeCents(EXAMPLE)
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title={<>Simple, and <span className="text-gradient">no surprises</span></>}
        intro="Joining is free. Caregivers set their own hourly rate, you see it before you book, and you pay after the care has happened."
        aside={
          <div className="mx-auto max-w-md rounded-[32px] bg-white p-6 shadow-2xl ring-1 ring-black/5 md:p-8">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Example: 8 hours at $26/hr</p>
            <dl className="mt-5 space-y-3">
              <div className="flex items-end justify-between rounded-2xl bg-mint/50 p-4"><dt className="font-medium text-primary">The family pays</dt><dd className="text-2xl font-bold text-primary">{money(EXAMPLE)}</dd></div>
              <div className="flex justify-between px-4 text-sm text-muted-foreground"><dt>Blossom&apos;s {PLATFORM_FEE_PERCENT}%</dt><dd>−{money(fee)}</dd></div>
              <div className="flex items-end justify-between rounded-2xl bg-peach/60 p-4"><dt className="font-medium text-primary">The caregiver gets</dt><dd className="text-2xl font-bold text-primary">{money(EXAMPLE - fee)}</dd></div>
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">Families pay the hourly rate and nothing on top.</p>
          </div>
        }
      >
        <Link href="/signup?role=parent" className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-brand px-6 font-semibold text-white shadow-lg">Join free <ArrowRight className="size-4" /></Link>
      </PageHero>

      <Section tint="white">
        <SectionHeading center eyebrow="Who pays what" title="One clear deal for everyone" />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <FeatureCard icon={Users} tone="green" title="Families" body="Free to join. Pay the caregiver's hourly rate for the hours of care, after checkout. No booking fee and no subscription." />
          <FeatureCard icon={HandCoins} tone="coral" title="Caregivers" body={`Free to join and get verified. Blossom keeps ${PLATFORM_FEE_PERCENT}% of each card payment; the rest goes to your bank.`} />
          <FeatureCard icon={Building2} tone="sky" title="Employers" body="Pay only for the care your people use, on a monthly invoice. Employees pay the copay you choose." />
        </div>
      </Section>

      <Section>
        <SectionHeading center eyebrow="How payment works" title="Pay after the day is done" />
        <div className="mt-10">
          <Steps
            steps={[
              { tone: "green", title: "Book at a known rate", body: "The rate is fixed when you book and can't change afterwards." },
              { tone: "sky", title: "Care happens", body: "The clock starts at the doorstep PIN and stops at checkout, so you pay for real hours." },
              { tone: "coral", title: "Pay and get a receipt", body: "Pay by card on Stripe's secure page. Your receipt is ready for tax time." },
            ]}
          />
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <FeatureCard icon={Lock} tone="teal" title="Card details stay with Stripe" body="Blossom never sees or stores your card number." />
          <FeatureCard icon={ShieldCheck} tone="lilac" title="Nothing up front" body="You can cancel a booking for free any time before it starts." />
          <FeatureCard icon={ReceiptText} tone="sun" title="Made for line 21400" body="Receipts and a yearly summary show what your family paid." />
        </div>
      </Section>

      <Section tint="white">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading eyebrow="FAQ" title="Payment questions" />
          <Faq
            items={[
              { q: "When am I charged?", a: "Never automatically. When a session is checked out, the amount appears under Payments and you pay it yourself." },
              { q: "What if something went wrong?", a: "Report it from your booking. Our team can refund a payment in full to the card you used." },
              { q: "When do caregivers get their money?", a: "Their share is sent to their Stripe account once the family's payment goes through, and Stripe deposits it in their bank." },
              { q: "What if my employer sponsors my care?", a: "You pay only the copay your employer sets. The rest goes on their invoice." },
            ]}
          />
        </div>
        <div className="mt-16"><CtaBand title="Ready when you are" primary={{ href: "/signup?role=parent", label: "Create a free account" }} secondary={{ href: "/help", label: "Help centre" }} /></div>
      </Section>
    </>
  )
}
