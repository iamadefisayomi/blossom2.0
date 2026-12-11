import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  Baby,
  Bell,
  Building2,
  CloudSnow,
  FileText,
  HeartHandshake,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react"
import { KidsScene } from "@/components/blossom/kids-scene"
import { CastFace, CAST, FaceStack } from "@/components/blossom/people"
import { Blobs, CtaBand, Faq, FeatureCard, Section, SectionHeading, Steps } from "@/components/marketing/blocks"

export const metadata: Metadata = {
  title: { absolute: "Blossom Child Care: verified childcare for Canadian families" },
}

const MODULES = [
  { icon: Sparkles, tone: "green", title: "Intelligent matching", body: "Safety requirements come first (police VSC, first aid, infant experience). Then fit: language, philosophy and distance." },
  { icon: FileText, tone: "coral", title: "Family Childcare Passport", body: "Routines, allergies, comfort items and pickup contacts, shared with a caregiver only for the length of a booking." },
  { icon: Users, tone: "sky", title: "Care Circles & backup", body: "Your trusted roster in tiers. One tap cascades a request from favourites to standby to the open network." },
  { icon: CloudSnow, tone: "teal", title: "Snow-day dispatch", body: "School closed at 6:45 AM? Broadcast to vetted caregivers within your budget and get a confirmed arrival time." },
  { icon: ShieldCheck, tone: "lilac", title: "Trust & safety console", body: "Every credential is reviewed by a person, with expiry alerts and an incident log parents can see." },
  { icon: Building2, tone: "sun", title: "Employer backup care", body: "Companies fund care days for their people, with a roster, invoices and a voucher-level audit ledger." },
] as const

const CAREGIVERS = [
  { face: "amara", name: "Amara O.", role: "Registered ECE", langs: "English · Igbo", hood: "Bible Hill", rate: 30 },
  { face: "wei", name: "Wei L.", role: "Infant specialist", langs: "English · Mandarin", hood: "Downtown Truro", rate: 29 },
  { face: "fatima", name: "Fatima H.", role: "Nanny, 9 yrs", langs: "English · Arabic · French", hood: "Valley", rate: 28 },
  { face: "jamal", name: "Jamal R.", role: "Outdoor play coach", langs: "English · French", hood: "Salmon River", rate: 26 },
] as const

const MARQUEE = [
  "Police Vulnerable Sector Check",
  "Standard First Aid & CPR-C",
  "Early childhood educators",
  "Doorstep PIN handoff",
  "CRA line 21400 receipts",
  "Truro, Bible Hill & Colchester County",
  "Bilingual caregivers",
  "Live session timeline",
]

export default function Landing() {
  return (
    <div className="overflow-x-clip">
      {/* ── Hero ───────────────────────────────────────── */}
      <section className="relative isolate">
        <Blobs />
        <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-4 pt-12 pb-20 md:px-8 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-28">
          <div className="stagger space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm ring-1 ring-mint backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping-soft rounded-full bg-teal" />
                <span className="relative inline-flex size-2 rounded-full bg-teal" />
              </span>
              Now caring for families in Truro &amp; across Colchester County
            </p>
            <h1 className="text-[32px] leading-[1.05] font-extrabold tracking-tight text-primary md:text-[48px]">
              Childcare you can trust, <span className="text-gradient">even on a snow day.</span>
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Blossom connects families in Truro, Nova Scotia, and across Canada with vetted nannies, early childhood educators and licensed agencies, with a Care
              Circle that steps in when plans fall apart.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/signup?role=parent"
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-gradient-brand px-6 font-semibold text-white shadow-[0_12px_28px_-12px_rgba(24,59,50,0.8)] transition-transform hover:-translate-y-0.5"
              >
                Find care <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/signup?role=caregiver" className="inline-flex h-12 items-center rounded-full bg-white px-6 font-semibold text-primary shadow-sm ring-1 ring-black/10 transition-transform hover:-translate-y-0.5">
                Become a caregiver
              </Link>
              <Link href="/for-employers" className="inline-flex h-12 items-center gap-1 rounded-full px-4 font-semibold text-rust hover:underline">
                For employers <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="flex items-center gap-4 pt-2">
              <FaceStack seeds={["Ngozi A", "Liam B", "Mei C", "Aarav D", "Sofia E"]} />
              <p className="text-sm text-muted-foreground">
                <span className="flex items-center gap-0.5 text-sun">
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="size-4 fill-current" />)}
                </span>
                Families from every background, one trusted network
              </p>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px] animate-pop [animation-delay:150ms]">
            <div aria-hidden className="absolute -inset-4 rotate-3 rounded-[40px] bg-gradient-to-br from-coral via-berry to-lilac opacity-90" />
            <div aria-hidden className="absolute -inset-4 -rotate-2 rounded-[40px] bg-gradient-to-br from-mint via-teal to-sky opacity-60" />
            <div
              role="img"
              aria-label="Cartoon of four happy children at a playground: on a swing, jumping, holding balloons and waving"
              className="relative aspect-[4/3.4] w-full overflow-hidden rounded-[32px] bg-gradient-to-b from-[#a8dcff] to-[#e6f6ff] shadow-2xl"
            >
              <KidsScene className="absolute bottom-[4%] left-0 aspect-[400/520] h-[106%]" />
            </div>

            <div className="absolute -top-6 -left-4 hidden animate-float items-center gap-3 rounded-2xl bg-white/95 p-3 pr-4 shadow-xl ring-1 ring-black/5 backdrop-blur sm:flex md:-left-10">
              <CastFace name="amara" className="size-11" />
              <div>
                <p className="text-xs font-semibold text-teal">Verified caregiver</p>
                <p className="flex items-center gap-1 text-sm font-semibold text-primary"><BadgeCheck className="size-4 text-teal" /> VSC · CPR · ECE</p>
              </div>
            </div>

            <div className="absolute top-1/3 -right-3 hidden animate-float-slow rounded-2xl bg-white/95 p-3 shadow-xl ring-1 ring-black/5 backdrop-blur sm:block md:-right-10 [animation-delay:-3s]">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-lilac"><Moon className="size-3.5" /> Nap update · 1:04 PM</p>
              <p className="mt-0.5 text-sm font-semibold text-primary">Leo is asleep, white noise on</p>
              <div className="mt-2 flex gap-1">
                {["bg-mint", "bg-sky-soft", "bg-sun-soft", "bg-berry-soft"].map((c) => <span key={c} className={`h-1.5 w-8 rounded-full ${c}`} />)}
              </div>
            </div>

            <div className="absolute -bottom-7 left-4 flex animate-float items-center gap-3 rounded-2xl bg-white p-3 pr-5 shadow-xl ring-1 ring-black/5 [animation-delay:-1.5s] md:left-8">
              <span className="grid size-10 place-items-center rounded-xl bg-gradient-sunset text-white"><CloudSnow className="size-5" /></span>
              <div>
                <p className="text-xs font-semibold tracking-wide text-rust uppercase">Emergency care confirmed</p>
                <p className="text-sm font-semibold text-primary">Help is on the way: arriving 7:42 AM</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust marquee ───────────────────────────────── */}
      <div className="relative border-y border-black/5 bg-white/70 py-4 backdrop-blur">
        <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
          <div className="flex w-max animate-marquee gap-10 hover:[animation-play-state:paused]">
            {[...MARQUEE, ...MARQUEE].map((m, i) => (
              <span key={i} className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap text-primary/80">
                <BadgeCheck className={`size-4 ${["text-teal", "text-coral", "text-sky", "text-lilac"][i % 4]}`} /> {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── How it works ───────────────────────────────── */}
      <Section>
        <SectionHeading center eyebrow="How it works" title="From first search to a calm pickup" intro="Three steps, with safety checks at every one of them." />
        <div className="mt-12">
          <Steps
            steps={[
              { tone: "green", title: "Match on what matters", body: "Tell us ages, languages and your care philosophy. Only caregivers who pass every safety check are shown, ranked by fit and distance." },
              { tone: "coral", title: "Share your Passport", body: "Allergies, routines and pickup contacts unlock for your caregiver at the doorstep PIN handoff and lock again after checkout." },
              { tone: "sky", title: "Follow the day live", body: "Meals, naps and milestones arrive as they happen. At the end, you get a CRA-ready receipt automatically." },
            ]}
          />
        </div>
      </Section>

      {/* ── Modules ────────────────────────────────────── */}
      <Section tint="white">
        <SectionHeading eyebrow="Everything in one place" title="One platform for the whole care network" />
        <div className="stagger mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => (
            <FeatureCard key={m.title} {...m} />
          ))}
        </div>
      </Section>

      {/* ── Caregivers ─────────────────────────────────── */}
      <Section>
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading eyebrow="Caregivers" title="Educators who reflect your family" intro="Multilingual, multicultural and fully verified, close to home." />
          <Link href="/for-caregivers" className="inline-flex items-center gap-1 font-semibold text-rust hover:underline">
            Join as a caregiver <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="stagger mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CAREGIVERS.map((c, i) => (
            <div key={c.name} className="lift group overflow-hidden rounded-3xl bg-white ring-1 ring-black/[0.05]">
              <div className={`relative h-40 ${["bg-gradient-to-br from-peach to-sun-soft", "bg-gradient-to-br from-sky-soft to-lilac-soft", "bg-gradient-to-br from-lilac-soft to-berry-soft", "bg-gradient-to-br from-mint to-teal-soft"][i]}`}>
                <CastFace name={c.face as keyof typeof CAST} className="absolute bottom-0 left-1/2 size-32 -translate-x-1/2 translate-y-6 drop-shadow-lg transition-transform duration-500 group-hover:-translate-y-0" />
                <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-semibold text-teal">
                  <BadgeCheck className="size-3.5" /> Verified
                </span>
              </div>
              <div className="p-5 pt-8">
                <p className="text-lg font-semibold text-primary">{c.name}</p>
                <p className="text-sm text-muted-foreground">{c.role}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5 text-coral" /> {c.hood} · {c.langs}</p>
                <p className="mt-3 text-sm"><b className="text-primary">${c.rate}</b><span className="text-muted-foreground">/hr</span></p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">Illustrative profiles. Real caregivers appear once you sign in.</p>
      </Section>

      {/* ── Snow-day story ─────────────────────────────── */}
      <Section className="pt-0">
        <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-[#0f2a24] via-primary to-[#1f5a49] p-8 text-white md:p-14">
          <div aria-hidden className="absolute -top-16 right-10 size-72 animate-blob bg-sky/30 blur-3xl" />
          <div aria-hidden className="absolute -bottom-20 -left-10 size-80 animate-blob bg-coral/30 blur-3xl [animation-delay:-7s]" />
          {Array.from({ length: 14 }).map((_, i) => (
            <span key={i} aria-hidden className="absolute size-1.5 animate-float rounded-full bg-white/60" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, animationDelay: `${-i * 0.7}s` }} />
          ))}
          <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold tracking-wide text-sun uppercase">Snow-day dispatch</p>
              <h2 className="mt-3 text-3xl leading-tight font-bold md:text-4xl">School&apos;s closed. You have a 9 AM. We&apos;ve got you.</h2>
              <p className="mt-4 text-white/75 md:text-lg">
                One tap sends your request to your Care Circle first, then standby caregivers, then the verified network nearby, all inside
                your budget cap.
              </p>
              <Link href="/how-it-works#emergency" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 font-semibold text-primary">
                See how dispatch works <ArrowRight className="size-4" />
              </Link>
            </div>
            <ol className="stagger space-y-3">
              {[
                { t: "6:45 AM", d: "School board announces a snow day", icon: Bell, c: "bg-sun" },
                { t: "6:46 AM", d: "Request sent to Tier 1 of your Care Circle", icon: Users, c: "bg-sky" },
                { t: "6:58 AM", d: "Claire (ECE) accepts, ETA 7:42", icon: HeartHandshake, c: "bg-teal" },
                { t: "7:42 AM", d: "Doorstep PIN handoff, Passport unlocks", icon: Baby, c: "bg-coral" },
              ].map(({ t, d, icon: Icon, c }) => (
                <li key={t} className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${c} text-white shadow-lg`}><Icon className="size-5" /></span>
                  <span>
                    <span className="block text-xs font-semibold text-white/60">{t}</span>
                    <span className="font-semibold">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      {/* ── Audiences ──────────────────────────────────── */}
      <Section tint="white">
        <SectionHeading center eyebrow="Built for everyone in the circle" title="Parents, caregivers and employers" />
        <div className="stagger mt-10 grid gap-5 md:grid-cols-3">
          {[
            { face: "priya", title: "For parents", body: "Verified matches, a shared Passport, live updates and receipts that make tax season easy.", href: "/how-it-works", cta: "How it works", bg: "from-mint/60 to-teal-soft" },
            { face: "kofi", title: "For caregivers", body: "Get paid what you're worth, build a repeat-family roster and get first call on emergency requests.", href: "/for-caregivers", cta: "Start earning", bg: "from-peach to-sun-soft" },
            { face: "tala", title: "For employers", body: "Fund backup care so your people never miss a launch because daycare closed.", href: "/for-employers", cta: "Explore the benefit", bg: "from-sky-soft to-lilac-soft" },
          ].map((a) => (
            <Link key={a.title} href={a.href} className={`lift group relative overflow-hidden rounded-3xl bg-gradient-to-br p-7 ${a.bg}`}>
              <CastFace name={a.face as keyof typeof CAST} className="size-16 drop-shadow transition-transform duration-500 group-hover:scale-110" />
              <h3 className="mt-5 text-xl font-bold text-primary">{a.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-primary/75">{a.body}</p>
              <span className="mt-5 inline-flex items-center gap-1 font-semibold text-rust">
                {a.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </Section>

      {/* ── FAQ + CTA ──────────────────────────────────── */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading eyebrow="Questions" title="Good to know" intro={<>More answers in our <Link href="/help" className="font-semibold text-rust underline-offset-4 hover:underline">help centre</Link>.</>} />
          <Faq
            items={[
              { q: "How are caregivers vetted?", a: "Every caregiver uploads a police Vulnerable Sector Check, first aid/CPR certificate and government ID. A person on our trust & safety team reviews each one, and we track expiry dates." },
              { q: "Who can see my child's information?", a: "Only the caregiver on an active booking, from the doorstep PIN handoff until shortly after checkout. Employers never see children's details." },
              { q: "Can I claim Blossom care on my taxes?", a: "Yes. Blossom issues receipts with the caregiver's details for the child care expenses deduction (line 21400), plus a yearly summary." },
            ]}
          />
        </div>
        <div className="mt-20">
          <CtaBand
            title="Ready when you are, even at 6:45 AM."
            body="Create your free family account and build your Care Circle in minutes."
            primary={{ href: "/signup?role=parent", label: "Get started" }}
            secondary={{ href: "/how-it-works", label: "How it works" }}
          />
        </div>
      </Section>
    </div>
  )
}
