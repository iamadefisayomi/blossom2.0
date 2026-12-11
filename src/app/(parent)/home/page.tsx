import type { Metadata } from "next"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  FileText,
  HeartHandshake,
  MessageCircle,
  Receipt,
  Search,
  Siren,
  Sparkles,
  Users,
} from "lucide-react"
import { EmptyState, Panel, PanelTitle, PersonAvatar, Pill, Stat, STATUS_TONE } from "@/components/blossom/ui"
import { KidsScene } from "@/components/blossom/kids-scene"
import { Face } from "@/components/blossom/people"
import { LiveRefresh } from "@/components/shared/live-refresh"
import { requireUser } from "@/lib/auth"
import { ageLabel, bookingHours, bookingTotalCents, dateTime, greeting, money, relative, SCENARIO_LABEL, STATUS_LABEL, time } from "@/lib/format"
import { BOOKING_COLUMNS, type Booking, type SessionEvent } from "@/lib/types"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Home" }

type CgProfile = { full_name: string; avatar_url: string | null }
const ACTIONS = [
  { href: "/discover", label: "Find care", sub: "Verified matches", icon: Search, tone: "bg-gradient-brand" },
  { href: "/emergency", label: "Emergency care", sub: "Snow day? Sick nanny?", icon: Siren, tone: "bg-gradient-sunset" },
  { href: "/circle", label: "Care Circle", sub: "Your trusted tiers", icon: Users, tone: "bg-gradient-sky" },
  { href: "/passport", label: "Child Passport", sub: "Routines & allergies", icon: FileText, tone: "bg-gradient-sun" },
  { href: "/messages", label: "Messages", sub: "Chat with caregivers", icon: MessageCircle, tone: "bg-gradient-teal" },
  { href: "/payments", label: "Payments & tax", sub: "Balances and receipts", icon: Receipt, tone: "bg-gradient-to-br from-lilac to-berry" },
]
const EVENT_TONE: Record<string, string> = {
  meal: "bg-sun-soft text-[#a86400]",
  nap: "bg-lilac-soft text-lilac",
  activity: "bg-sky-soft text-sky",
  milestone: "bg-mint text-mint-foreground",
  incident: "bg-berry-soft text-berry",
  handoff: "bg-teal-soft text-teal",
  note: "bg-secondary text-primary",
  checkout: "bg-peach text-rust",
}

export default async function ParentHome() {
  const { supabase, id, profile } = await requireUser(["parent"])
  const yearStart = `${new Date().getFullYear()}-01-01`

  const [{ data: bookingRows }, { data: children }, { data: circle }] = await Promise.all([
    supabase
      .from("bookings")
      .select(`${BOOKING_COLUMNS}, caregiver:caregivers!bookings_caregiver_id_fkey(profile:profiles!caregivers_id_fkey(full_name, avatar_url))`)
      .eq("parent_id", id)
      .neq("status", "cancelled")
      .order("starts_at", { ascending: false })
      .limit(60),
    supabase.from("children").select("id, first_name, last_name, birth_date, photo_path, allergies, allergy_severe").eq("parent_id", id).order("birth_date"),
    supabase
      .from("care_circle_members")
      .select("tier, priority, caregiver:caregivers(id, profile:profiles!caregivers_id_fkey(full_name, avatar_url))")
      .eq("parent_id", id)
      .order("tier")
      .order("priority"),
  ])

  const bookings = (bookingRows ?? []).map((b) => ({ ...(b as unknown as Booking), cg: (b.caregiver as unknown as { profile: CgProfile } | null)?.profile }))
  const live = bookings.find((b) => b.status === "active" || b.status === "en_route")
  const upcoming = bookings
    .filter((b) => (b.status === "confirmed" || b.status === "requested") && b.id !== live?.id)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  const doneThisYear = bookings.filter((b) => b.status === "completed" && b.starts_at >= yearStart)
  const spent = doneThisYear.reduce((n, b) => n + bookingTotalCents(b), 0)
  const hours = doneThisYear.reduce((n, b) => n + bookingHours(b), 0)

  const [{ data: events }, { data: pin }] = live
    ? await Promise.all([
        supabase.from("session_events").select("*").eq("booking_id", live.id).order("occurred_at", { ascending: false }).limit(3),
        live.status === "en_route" ? supabase.rpc("my_handoff_pin", { p_booking: live.id }) : Promise.resolve({ data: null }),
      ])
    : [{ data: [] as SessionEvent[] }, { data: null }]

  const members = (circle ?? []).map((m) => ({ tier: m.tier as number, cg: (m.caregiver as unknown as { id: string; profile: CgProfile } | null) }))
  const first = profile.full_name.split(" ")[0] || "there"

  return (
    <div className="space-y-6">
      {live && <LiveRefresh table="session_events" filter={`booking_id=eq.${live.id}`} />}

      {/* Greeting */}
      <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0f2a24] via-primary to-[#2f8f6f] p-6 text-white md:p-8">
        <div aria-hidden className="absolute right-2 -bottom-2 hidden h-[112%] w-56 sm:block lg:right-6">
          <KidsScene className="size-full" />
        </div>
        <div aria-hidden className="absolute -top-16 -right-10 -z-10 size-72 animate-blob bg-coral/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 left-1/3 -z-10 size-72 animate-blob bg-sky/30 blur-3xl [animation-delay:-8s]" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="animate-fade-up">
            <p className="text-sm font-medium text-white/70">{greeting()},</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight md:text-4xl">{first} <span className="inline-block animate-wiggle">🌸</span></h1>
            <p className="mt-2 max-w-lg text-white/75">
              {live
                ? `${live.cg?.full_name ?? "Your caregiver"} is ${live.status === "active" ? "with your family right now" : "on the way"}.`
                : upcoming[0]
                  ? `Next up: ${upcoming[0].cg?.full_name ?? "care"} ${relative(upcoming[0].starts_at)}.`
                  : "Everything is calm. Build your Care Circle so you're covered when plans change."}
            </p>
          </div>
          {children && children.length > 0 && (
            <div className="flex -space-x-3 sm:mr-52 lg:mr-60">
              {children.map((c) => (
                <PersonAvatar key={c.id} name={`${c.first_name} ${c.last_name ?? ""}`} src={c.photo_path} className="size-14 ring-4 ring-primary" />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Live session */}
      {live && (
        <Link href={`/bookings/${live.id}`} className="lift group block animate-pop rounded-[24px] bg-white p-5 ring-2 ring-teal/60 md:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="relative">
              <PersonAvatar name={live.cg?.full_name ?? "Caregiver"} src={live.cg?.avatar_url} className="size-14" />
              <span className="absolute -right-0.5 -bottom-0.5 flex size-4">
                <span className="absolute inline-flex size-full animate-ping-soft rounded-full bg-teal" />
                <span className="relative inline-flex size-4 rounded-full bg-teal ring-2 ring-white" />
              </span>
            </span>
            <div className="min-w-48 flex-1">
              <Pill tone="teal" dot>{live.status === "active" ? "Session live" : "On the way"}</Pill>
              <p className="mt-1 text-lg font-semibold text-primary">{live.cg?.full_name}</p>
              <p className="text-sm text-muted-foreground">{time(live.starts_at)} – {time(live.ends_at)} · #{live.code}</p>
            </div>
            {live.status === "en_route" && (
              <div className="rounded-2xl bg-sun-soft px-4 py-2 text-center">
                <p className="text-xs font-semibold text-[#8a5300]">Handoff PIN</p>
                <p className="font-mono text-2xl font-bold tracking-[0.3em] text-primary">{pin as string | null}</p>
              </div>
            )}
            <span className="inline-flex items-center gap-1 font-semibold text-rust">Open timeline <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
          </div>
          {(events ?? []).length > 0 && (
            <ul className="mt-5 grid gap-3 md:grid-cols-3">
              {(events as SessionEvent[]).map((e) => (
                <li key={e.id} className="rounded-2xl bg-muted/70 p-3">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize", EVENT_TONE[e.kind])}>{e.kind}</span>
                  <p className="mt-1.5 text-sm font-semibold text-primary">{e.title}</p>
                  <p className="text-xs text-muted-foreground">{relative(e.occurred_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Link>
      )}

      {/* Quick actions */}
      <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {ACTIONS.map(({ href, label, sub, icon: Icon, tone }) => (
          <Link key={href} href={href} className="lift group rounded-2xl bg-white p-4 ring-1 ring-black/[0.05]">
            <span className={cn("grid size-11 place-items-center rounded-xl text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6", tone)}>
              <Icon className="size-5" />
            </span>
            <p className="mt-3 font-semibold text-primary">{label}</p>
            <p className="text-xs text-muted-foreground">{sub}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat tone="coral" label={`Care in ${new Date().getFullYear()}`} value={money(spent, { decimals: false })} hint={`${doneThisYear.length} completed sessions`} icon={<Receipt />} />
        <Stat tone="sky" label="Hours of care" value={hours.toFixed(1)} unit="hrs" hint="Across all caregivers" icon={<CalendarDays />} />
        <Stat tone="lilac" label="Care Circle" value={members.length} unit={members.length === 1 ? "caregiver" : "caregivers"} hint={members.length ? `${members.filter((m) => m.tier === 1).length} in your primary tier` : "Add your first caregiver"} icon={<HeartHandshake />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Panel>
          <PanelTitle icon={<CalendarDays />} aside={<Link href="/bookings" className="text-sm font-semibold text-rust hover:underline">All bookings</Link>}>
            Coming up
          </PanelTitle>
          {upcoming.length === 0 ? (
            <EmptyState icon={<CalendarPlus />} title="Nothing scheduled" action={<Link href="/discover" className="inline-flex h-10 items-center rounded-full bg-gradient-brand px-5 text-sm font-semibold text-white">Find care</Link>}>
              Book a verified caregiver, or set up your Care Circle for backup days.
            </EmptyState>
          ) : (
            <ul className="stagger space-y-2">
              {upcoming.slice(0, 5).map((b) => {
                const d = new Date(b.starts_at)
                return (
                  <li key={b.id}>
                    <Link href={`/bookings/${b.id}`} className="flex items-center gap-4 rounded-2xl p-3 transition-colors hover:bg-muted">
                      <span className="grid w-14 shrink-0 rounded-xl bg-gradient-to-b from-peach to-sun-soft py-1.5 text-center">
                        <span className="text-[10px] font-bold text-rust uppercase">{dateTime(d, { month: "short", day: undefined, hour: undefined, minute: undefined })}</span>
                        <span className="text-xl leading-none font-bold text-primary">{dateTime(d, { day: "numeric", month: undefined, hour: undefined, minute: undefined })}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-primary">{b.cg?.full_name ?? "Caregiver"}</span>
                        <span className="block text-sm text-muted-foreground">{time(b.starts_at)} – {time(b.ends_at)} · {relative(b.starts_at)}</span>
                      </span>
                      {b.kind === "emergency" && <Pill tone="coral">{SCENARIO_LABEL[b.disruption ?? "standard"]}</Pill>}
                      <Pill tone={STATUS_TONE[b.status]} dot>{STATUS_LABEL[b.status]}</Pill>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel>
            <PanelTitle icon={<FileText />} aside={<Link href="/passport" className="text-sm font-semibold text-rust hover:underline">Passport</Link>}>
              Your children
            </PanelTitle>
            {(children ?? []).length === 0 ? (
              <EmptyState icon={<Sparkles />} title="Add your first child" action={<Link href="/passport/new" className="text-sm font-semibold text-rust hover:underline">Create a Passport</Link>}>
                Routines and allergies help caregivers get it right from minute one.
              </EmptyState>
            ) : (
              <ul className="space-y-2">
                {(children ?? []).map((c, i) => (
                  <li key={c.id} className={cn("flex items-center gap-3 rounded-2xl p-3", ["bg-mint/40", "bg-sky-soft/70", "bg-peach/50", "bg-lilac-soft/70"][i % 4])}>
                    <PersonAvatar name={`${c.first_name} ${c.last_name ?? ""}`} src={c.photo_path} className="size-11" />
                    <span className="flex-1">
                      <span className="block font-semibold text-primary">{c.first_name}</span>
                      <span className="text-xs text-muted-foreground">{ageLabel(c.birth_date)}</span>
                    </span>
                    {c.allergies && (
                      <Pill tone={c.allergy_severe ? "red" : "amber"}>
                        <AlertTriangle className="size-3" /> {c.allergy_severe ? "Severe allergy" : "Allergy"}
                      </Pill>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel>
            <PanelTitle icon={<Users />} aside={<Link href="/circle" className="text-sm font-semibold text-rust hover:underline">Manage</Link>}>
              Care Circle
            </PanelTitle>
            {members.length === 0 ? (
              <div className="flex items-center gap-4">
                <div className="flex -space-x-3">
                  {["A", "B", "C"].map((s) => <Face key={s} seed={`circle-${s}`} className="size-10 rounded-full opacity-60 ring-2 ring-white" />)}
                </div>
                <p className="text-sm text-muted-foreground">Add caregivers you trust from <Link href="/discover" className="font-semibold text-primary underline">Discover</Link>.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {[1, 2, 3].map((tier) => {
                  const list = members.filter((m) => m.tier === tier && m.cg)
                  if (!list.length) return null
                  return (
                    <div key={tier} className="flex items-center gap-3">
                      <span className={cn("w-16 shrink-0 rounded-full px-2 py-1 text-center text-[11px] font-bold text-white", ["bg-teal", "bg-sky", "bg-lilac"][tier - 1])}>Tier {tier}</span>
                      <div className="flex -space-x-2">
                        {list.map((m) => <PersonAvatar key={m.cg!.id} name={m.cg!.profile.full_name} src={m.cg!.profile.avatar_url} className="size-9 ring-2 ring-white" />)}
                      </div>
                      <span className="truncate text-sm text-muted-foreground">{list.map((m) => m.cg!.profile.full_name.split(" ")[0]).join(", ")}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}
