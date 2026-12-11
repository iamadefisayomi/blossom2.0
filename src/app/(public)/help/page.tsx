import type { Metadata } from "next"
import Link from "next/link"
import { BadgeCheck, Building2, CreditCard, HeartHandshake, LifeBuoy, ShieldCheck, Siren, Users } from "lucide-react"
import { Faq, PageHero, Section } from "@/components/marketing/blocks"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Help centre", description: "Answers to common questions about Blossom for families, caregivers and employers." }

const TOPICS = [
  {
    id: "families",
    icon: Users,
    tone: "bg-gradient-brand",
    title: "Families",
    items: [
      { q: "How do I book a caregiver?", a: "Go to Discover care, open a profile and choose Request booking. Pick the time and children, and the caregiver confirms in the app." },
      { q: "What is the Child Passport?", a: "A profile for each child with routines, allergies, comfort items and contacts. Your caregiver can see it only during an active booking." },
      { q: "What is the handoff PIN?", a: "Each booking has a 4-digit PIN shown on your booking page. Your caregiver enters it at the door to start the session." },
      { q: "How do I get a tax receipt?", a: "Open Tax & receipts. Every completed booking has a printable receipt, plus an annual summary for line 21400." },
    ],
  },
  {
    id: "emergency",
    icon: Siren,
    tone: "bg-gradient-sunset",
    title: "Emergency care",
    items: [
      { q: "How fast is emergency dispatch?", a: "Requests go to Tier 1 immediately, then cascade every few minutes. Most families have someone confirmed well before the start time." },
      { q: "What if no one accepts?", a: "The request expires after 3 hours or at its start time, and you're notified. You can widen your rate cap and try again." },
    ],
  },
  {
    id: "caregivers",
    icon: HeartHandshake,
    tone: "bg-gradient-sun",
    title: "Caregivers",
    items: [
      { q: "How long does verification take?", a: "Usually within 2 business days of uploading all documents." },
      { q: "Can I change my rate?", a: "Yes, any time from My profile. The new rate applies to new bookings only." },
    ],
  },
  {
    id: "employers",
    icon: Building2,
    tone: "bg-gradient-sky",
    title: "Employers",
    items: [
      { q: "What can HR see?", a: "Who used care, when, the reason and the cost. Never children's details or session content." },
      { q: "How do we add employees?", a: "From the Eligibility roster. Employees are linked automatically when they sign up with the same email." },
    ],
  },
  {
    id: "safety",
    icon: ShieldCheck,
    tone: "bg-gradient-teal",
    title: "Safety & privacy",
    items: [
      { q: "Who stores my photos and documents?", a: "Files are stored privately. They are never public links and are only served to people with access, after a check on every request." },
      { q: "How do I report a concern?", a: "Use the incident option on a booking, or message our trust & safety team from your account settings." },
    ],
  },
  {
    id: "payments",
    icon: CreditCard,
    tone: "bg-gradient-to-br from-lilac to-berry",
    title: "Payments",
    items: [{ q: "How do payments work?", a: "You pay after a session is checked out, for the actual hours at the rate you booked. Open Payments to see what you owe and pay by card on Stripe's secure page." },
      { q: "Can I cancel?", a: "Yes, for free, any time before the session starts. Open the booking and choose Cancel booking." },
      { q: "How do refunds work?", a: "If something went wrong, report it from your booking. Our team can refund the payment in full to the card you used." },
      { q: "How do caregivers get paid?", a: "Caregivers connect their bank through Stripe under Earnings, then Payouts. Their share is sent once the family's payment goes through." }],
  },
]

export default function Help() {
  return (
    <>
      <PageHero eyebrow="Help centre" title={<>How can we <span className="text-gradient">help?</span></>} intro="Quick answers for families, caregivers and employers.">
        <div className="flex flex-wrap gap-2">
          {TOPICS.map(({ id, title, icon: Icon, tone }) => (
            <a key={id} href={`#${id}`} className="lift inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-primary ring-1 ring-black/5">
              <span className={cn("grid size-6 place-items-center rounded-full text-white", tone)}><Icon className="size-3.5" /></span>
              {title}
            </a>
          ))}
        </div>
      </PageHero>

      <Section tint="white">
        <div className="space-y-14">
          {TOPICS.map(({ id, title, icon: Icon, tone, items }) => (
            <div key={id} id={id} className="grid scroll-mt-28 gap-6 lg:grid-cols-[280px_1fr]">
              <div className="flex items-center gap-3 self-start">
                <span className={cn("grid size-12 place-items-center rounded-2xl text-white shadow-md", tone)}><Icon className="size-5" /></span>
                <h2 className="text-2xl font-bold text-primary">{title}</h2>
              </div>
              <Faq items={items} />
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid gap-6 rounded-[32px] bg-gradient-to-br from-mint/60 via-white to-peach/60 p-8 md:grid-cols-[auto_1fr_auto] md:items-center md:p-12">
          <span className="grid size-16 place-items-center rounded-3xl bg-gradient-brand text-white shadow-lg"><LifeBuoy className="size-7" /></span>
          <div>
            <h2 className="text-2xl font-bold text-primary">Still need help?</h2>
            <p className="mt-1 text-muted-foreground">Signed-in members can reach our support and trust & safety team from their account.</p>
          </div>
          <Link href="/login" className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-brand px-6 font-semibold text-white">
            <BadgeCheck className="size-4" /> Sign in for support
          </Link>
        </div>
      </Section>
    </>
  )
}
