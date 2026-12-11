import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  Eye,
  FileText,
  HeartHandshake,
  LifeBuoy,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react"
import { Logo } from "@/components/blossom/logo"
import { PersonAvatar, Pill } from "@/components/blossom/ui"
import { PasswordForm, ProfileForm, SignOutEverywhere } from "@/components/shared/settings-form"
import { homeFor, requireUser } from "@/lib/auth"
import { date } from "@/lib/format"
import type { Role } from "@/lib/types"
import { cn } from "@/lib/utils"

// Every view here depends on the signed-in user, so it renders per request.
export const instant = false

export const metadata: Metadata = { title: "Account settings" }

const ROLE: Record<Role, { label: string; tone: "teal" | "coral" | "sky" | "lilac"; area: string }> = {
  parent: { label: "Parent account", tone: "teal", area: "home" },
  caregiver: { label: "Caregiver account", tone: "coral", area: "dashboard" },
  employer_admin: { label: "Employer admin", tone: "sky", area: "employer dashboard" },
  ops_admin: { label: "Trust & safety", tone: "lilac", area: "review queue" },
}

const SHORTCUTS: Record<Role, { href: string; label: string; sub: string; icon: LucideIcon; tone: string }[]> = {
  parent: [
    { href: "/passport", label: "Child Passport", sub: "Routines, allergies, contacts", icon: FileText, tone: "bg-gradient-sun" },
    { href: "/circle", label: "Care Circle & budget", sub: "Tiers, rate cap, home address", icon: Users, tone: "bg-gradient-sky" },
    { href: "/payments", label: "Payments & tax", sub: "Balances, receipts, line 21400", icon: Wallet, tone: "bg-gradient-to-br from-lilac to-berry" },
  ],
  caregiver: [
    { href: "/caregiver/profile", label: "Public profile", sub: "Bio, rate, languages", icon: Sparkles, tone: "bg-gradient-sunset" },
    { href: "/caregiver/credentials", label: "Credentials", sub: "VSC, first aid, ID", icon: BadgeCheck, tone: "bg-gradient-teal" },
    { href: "/caregiver/earnings", label: "Earnings", sub: "Sessions and totals", icon: Wallet, tone: "bg-gradient-sun" },
  ],
  employer_admin: [
    { href: "/enterprise/allotments", label: "Benefit policy", sub: "Days per tier, copay, pool", icon: SlidersHorizontal, tone: "bg-gradient-brand" },
    { href: "/enterprise/roster", label: "Employee roster", sub: "Eligibility & dependents", icon: Users, tone: "bg-gradient-sky" },
    { href: "/enterprise/invoices", label: "Invoices", sub: "Billing and copays", icon: Building2, tone: "bg-gradient-sun" },
  ],
  ops_admin: [
    { href: "/ops", label: "Review queue", sub: "Pending credentials", icon: ShieldCheck, tone: "bg-gradient-teal" },
    { href: "/ops/caregivers", label: "Caregiver directory", sub: "Verification status", icon: Users, tone: "bg-gradient-sky" },
  ],
}

const SECTIONS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Sign-in & security", icon: Lock },
  { id: "privacy", label: "Privacy", icon: Eye },
  { id: "shortcuts", label: "Shortcuts", icon: Sparkles },
]

function Section({ id, icon: Icon, title, description, tone, children }: { id: string; icon: LucideIcon; title: string; description: string; tone: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(24,59,50,0.04),0_10px_30px_-18px_rgba(24,59,50,0.25)] ring-1 ring-black/[0.05] md:p-7">
      <div className="mb-6 flex items-start gap-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-md", tone)}>
          <Icon className="size-[18px]" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-primary">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

export default async function SettingsPage() {
  const { supabase, id, email, profile } = await requireUser()
  const [{ data: phone }, { data: meta }] = await Promise.all([
    supabase.rpc("contact_phone", { p_profile: id }),
    supabase.from("profiles").select("created_at").eq("id", id).single<{ created_at: string }>(),
  ])
  const home = homeFor(profile.role)
  const role = ROLE[profile.role]
  const filled = [profile.full_name, profile.avatar_url, phone, profile.neighbourhood].filter(Boolean).length
  const completeness = Math.round((filled / 4) * 100)

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/75 backdrop-blur-xl">
        <div aria-hidden className="h-1 bg-[linear-gradient(90deg,#183b32,#0f9b8e,#2f7de1,#7c5cdb,#d94677,#fe875d,#f5a524)]" />
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-4 md:px-8">
          <Logo href={home} />
          <Link href={home} className="inline-flex items-center gap-1.5 rounded-full bg-secondary/70 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-secondary">
            <ArrowLeft className="size-4" /> Back to {role.area}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-8 md:px-8">
        {/* Identity card */}
        <section className="relative isolate animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0f2a24] via-primary to-[#2f8f6f] p-6 text-white md:p-8">
          <div aria-hidden className="absolute -top-16 -right-10 -z-10 size-64 animate-blob bg-coral/40 blur-3xl" />
          <div aria-hidden className="absolute -bottom-20 left-1/4 -z-10 size-64 animate-blob bg-sky/30 blur-3xl [animation-delay:-8s]" />
          <div className="flex flex-wrap items-center gap-5">
            <PersonAvatar name={profile.full_name || "You"} src={profile.avatar_url} className="size-20 ring-4 ring-white/25" />
            <div className="min-w-0 flex-1">
              <Pill tone={role.tone}>{role.label}</Pill>
              <h1 className="mt-2 truncate text-2xl font-bold tracking-tight md:text-3xl">{profile.full_name || "Your account"}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/75">
                <span className="flex items-center gap-1.5"><Mail className="size-3.5" /> {email}</span>
                {profile.neighbourhood && <span className="flex items-center gap-1.5"><MapPin className="size-3.5" /> {profile.neighbourhood}</span>}
                {meta?.created_at && <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" /> Member since {date(meta.created_at, { day: undefined })}</span>}
              </p>
            </div>
            <div className="w-full rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur sm:w-56">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Profile</span>
                <span className="font-bold">{completeness}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
                <div className="h-full origin-left animate-grow-x rounded-full bg-gradient-to-r from-mint to-sun" style={{ width: `${completeness}%` }} />
              </div>
              <p className="mt-2 text-xs text-white/70">{completeness === 100 ? "Looking great!" : "Add a photo, phone and neighbourhood to finish."}</p>
            </div>
          </div>
        </section>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          {/* Section nav */}
          <nav aria-label="Settings sections" className="lg:sticky lg:top-24 lg:self-start">
            <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-col lg:gap-1">
              {SECTIONS.map(({ id: sid, label, icon: Icon }) => (
                <li key={sid}>
                  <a href={`#${sid}`} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap text-foreground/75 transition-colors hover:bg-white hover:text-primary hover:shadow-sm">
                    <Icon className="size-4 text-coral" /> {label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-6 hidden rounded-2xl bg-gradient-to-br from-mint/50 to-sky-soft p-4 lg:block">
              <LifeBuoy className="size-5 text-primary" />
              <p className="mt-2 text-sm font-semibold text-primary">Need a hand?</p>
              <p className="mt-1 text-xs text-primary/70">Answers to common questions in the help centre.</p>
              <Link href="/help" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-rust hover:underline">
                Help centre <ArrowRight className="size-3" />
              </Link>
            </div>
          </nav>

          <div className="stagger space-y-6">
            <Section id="profile" icon={User} title="Profile" description="How you appear to families, caregivers and your employer." tone="bg-gradient-brand">
              <ProfileForm profile={profile} phone={phone as string | null} />
            </Section>

            <Section id="security" icon={Lock} title="Sign-in & security" description="Keep your account safe." tone="bg-gradient-sky">
              <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-muted/70 p-4">
                <Mail className="size-5 text-sky" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary">Sign-in email</p>
                  <p className="truncate text-sm text-muted-foreground">{email}</p>
                </div>
                <Pill tone="teal" dot>Verified</Pill>
              </div>
              <h3 className="mb-3 font-semibold text-primary">Change password</h3>
              <PasswordForm />
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
                <div>
                  <p className="font-semibold text-primary">Signed in somewhere you don&apos;t recognise?</p>
                  <p className="text-sm text-muted-foreground">End every session on every device, then sign back in here.</p>
                </div>
                <SignOutEverywhere />
              </div>
            </Section>

            <Section id="privacy" icon={Eye} title="Privacy" description="Who can see what. These rules are enforced by the database itself." tone="bg-gradient-to-br from-lilac to-berry">
              <ul className="grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Mail, title: "Your email", body: "Never shown to anyone. Used only to sign in and for receipts.", tone: "bg-sky-soft text-sky" },
                  { icon: Phone, title: "Your phone", body: "Only people you have a booking or conversation with.", tone: "bg-teal-soft text-teal" },
                  { icon: MapPin, title: "Your location", body: "Neighbourhood only, for distance. Your address is shared with a caregiver only on a confirmed booking.", tone: "bg-sun-soft text-[#a86400]" },
                  ...(profile.role === "parent"
                    ? [{ icon: HeartHandshake, title: "Your children", body: "Passport details unlock for a caregiver at the doorstep PIN handoff and lock again after checkout. Employers never see them.", tone: "bg-berry-soft text-berry" }]
                    : [{ icon: ShieldCheck, title: "Your documents", body: "Credential files are private and only visible to our trust & safety reviewers.", tone: "bg-berry-soft text-berry" }]),
                ].map(({ icon: Icon, title, body, tone }) => (
                  <li key={title} className="flex gap-3 rounded-2xl p-4 ring-1 ring-black/[0.05]">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone)}><Icon className="size-4" /></span>
                    <span>
                      <span className="block text-sm font-semibold text-primary">{title}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{body}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Read the full <Link href="/legal/privacy" className="font-semibold text-rust hover:underline">privacy policy</Link>.
              </p>
            </Section>

            <Section id="shortcuts" icon={Sparkles} title="More settings" description="Settings that live with the rest of your tools." tone="bg-gradient-sunset">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {SHORTCUTS[profile.role].map(({ href, label, sub, icon: Icon, tone }) => (
                  <Link key={href} href={href} className="lift group rounded-2xl p-4 ring-1 ring-black/[0.06]">
                    <span className={cn("grid size-10 place-items-center rounded-xl text-white shadow-md transition-transform group-hover:scale-110", tone)}>
                      <Icon className="size-[18px]" />
                    </span>
                    <p className="mt-3 flex items-center gap-1 font-semibold text-primary">
                      {label} <ArrowRight className="size-3.5 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </p>
                    <p className="text-xs text-muted-foreground">{sub}</p>
                  </Link>
                ))}
              </div>
            </Section>
          </div>
        </div>
      </main>
    </>
  )
}
