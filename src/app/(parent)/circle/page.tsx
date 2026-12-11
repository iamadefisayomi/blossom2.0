import type { Metadata } from "next"
import Link from "next/link"
import { Building2, History, Network, ShieldCheck, SlidersHorizontal, Star, UserPlus, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, PageHeader, Panel, PanelTitle, PersonAvatar, Pill } from "@/components/blossom/ui"
import { GuardrailsForm, RemoveMember, TierSelect } from "@/components/parent/circle-controls"
import { requireUser } from "@/lib/auth"
import { date, rate, SCENARIO_LABEL } from "@/lib/format"

export const metadata: Metadata = { title: "Care Circle" }

const TIERS = [
  { tier: 1, title: "Primary circle", hint: "First 15-minute exclusive window", tone: "bg-primary" },
  { tier: 2, title: "On-call backup", hint: "Alerted from 15 minutes", tone: "bg-coral" },
  { tier: 3, title: "Agency safety net", hint: "Alerted from 35 minutes", tone: "bg-primary" },
]

export default async function CirclePage() {
  const { supabase, id } = await requireUser(["parent"])
  const [{ data: members }, { data: settings }, { data: dispatches }] = await Promise.all([
    supabase
      .from("care_circle_members")
      .select(
        "id, tier, priority, caregiver:caregivers(id, kind, hourly_rate_cents, rating, review_count, languages, available, profile:profiles!caregivers_id_fkey(full_name, avatar_url), credentials(title, status, type))",
      )
      .eq("parent_id", id)
      .order("tier")
      .order("priority"),
    supabase.from("circle_settings").select("*").eq("parent_id", id).maybeSingle(),
    supabase
      .from("dispatches")
      .select("id, scenario, status, created_at, matched_at, booking_id")
      .eq("parent_id", id)
      .order("created_at", { ascending: false })
      .limit(5),
  ])

  type M = {
    id: string
    tier: number
    caregiver: {
      id: string
      kind: string
      hourly_rate_cents: number
      rating: number
      review_count: number
      languages: string[]
      available: boolean
      profile: { full_name: string; avatar_url: string | null }
      credentials: { title: string; status: string; type: string }[]
    }
  }
  const list = (members ?? []) as unknown as M[]
  const s = settings ?? { max_rate_cents: 3500, auto_confirm: true, voice_call: true, home_address: null }

  return (
    <div className="space-y-6">
        <PageHeader
          eyebrow={
            <>
              <Pill tone="grey" dot>CARE-002 • SAFE-002</Pill>
              <span className="text-sm text-muted-foreground">Automatic cascade protocol active</span>
            </>
          }
          title="Family Care Circle & backup roster"
          description="Your private network of trusted caregivers, with automatic cascading dispatch for school closures, snow days and urgent care."
          actions={
            <>
              <Button asChild variant="secondary" className="h-11 rounded-full px-5">
                <Link href="/discover"><UserPlus /> Add caregiver</Link>
              </Button>
              <Button asChild className="h-11 rounded-full bg-rust px-5 font-semibold text-white hover:bg-rust/90">
                <Link href="/emergency"><Zap /> Trigger snow-day dispatch</Link>
              </Button>
            </>
          }
        />
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          {TIERS.map((t) => (
            <span key={t.tier}>
              <b className="text-primary">{list.filter((m) => m.tier === t.tier).length}</b> {t.title.toLowerCase()}
            </span>
          ))}
        </p>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {TIERS.map((t) => {
            const tierMembers = list.filter((m) => m.tier === t.tier)
            return (
              <section key={t.tier} className="space-y-3">
                <h2 className="flex flex-wrap items-center gap-3 text-xl font-semibold text-primary">
                  <span className={`grid size-7 place-items-center rounded-full text-sm text-white ${t.tone}`}>{t.tier}</span>
                  {t.title}
                  <span className="text-sm font-normal text-muted-foreground">({t.hint})</span>
                </h2>
                {tierMembers.length === 0 && (
                  <EmptyState title={`No one in ${t.title.toLowerCase()} yet`}>
                    {t.tier === 3 ? "Add a licensed agency so there's always a guaranteed fallback." : "Add caregivers you trust from Discover."}
                  </EmptyState>
                )}
                {tierMembers.map((m) => {
                  const cg = m.caregiver
                  const creds = cg.credentials.filter((c) => c.status === "verified" && c.type !== "gov_id")
                  return (
                    <Panel key={m.id} className="flex flex-wrap items-center gap-4 py-4">
                      <PersonAvatar name={cg.profile.full_name} src={cg.profile.avatar_url} className="size-14" tone={cg.kind === "agency" ? "dark" : "green"} />
                      <div className="min-w-48 flex-1">
                        <Link href={`/caregivers/${cg.id}`} className="flex items-center gap-2 text-lg font-semibold text-primary hover:underline">
                          {cg.kind === "agency" && <Building2 className="size-4" />}
                          {cg.profile.full_name}
                        </Link>
                        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                          <Star className="size-3.5 fill-coral text-coral" /> {Number(cg.rating).toFixed(1)} ({cg.review_count}) • {rate(cg.hourly_rate_cents)} •{" "}
                          {cg.languages.join(" / ")}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {creds.slice(0, 3).map((c) => (
                            <Pill key={c.title} className="bg-muted text-foreground/75">
                              <ShieldCheck className="size-3" /> {c.title}
                            </Pill>
                          ))}
                          {!cg.available && <Pill tone="amber">Unavailable</Pill>}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <TierSelect memberId={m.id} tier={m.tier} />
                        <Button asChild className="h-9 rounded-full px-4">
                          <Link href={`/caregivers/${cg.id}#book`}>Book</Link>
                        </Button>
                        <RemoveMember memberId={m.id} />
                      </div>
                    </Panel>
                  )
                })}
              </section>
            )
          })}
        </div>

        <aside className="space-y-6">
          <Panel>
            <PanelTitle icon={<Network />} aside={<Pill tone="grey">SAFE-002</Pill>}>
              Cascading protocol
            </PanelTitle>
            <ol className="space-y-4 text-sm">
              {[
                ["0 – 15 minutes", "Primary only", "Push alert to your primary circle with one-tap accept."],
                ["15 – 35 minutes", "Backup cascade", "Expands to on-call backup caregivers."],
                ["35 – 45 minutes", "Agency safety net", "Your agency partners receive the request."],
                ["45+ minutes", "Open network", "Any vetted, available caregiver within your rate cap."],
              ].map(([when, label, body], i) => (
                <li key={when} className="flex gap-3">
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${i === 1 ? "bg-coral" : "bg-primary"}`}>{i + 1}</span>
                  <span className="flex-1">
                    <span className="flex justify-between gap-2 font-semibold text-primary">
                      {when} <span className="text-xs font-semibold text-rust">{label}</span>
                    </span>
                    <span className="text-muted-foreground">{body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel>
            <PanelTitle icon={<SlidersHorizontal />}>Emergency guardrails</PanelTitle>
            <GuardrailsForm settings={s} />
          </Panel>

          <Panel>
            <PanelTitle icon={<History />}>Recent dispatches</PanelTitle>
            {(dispatches ?? []).length === 0 && <p className="text-sm text-muted-foreground">No dispatches yet.</p>}
            <div className="space-y-2">
              {(dispatches ?? []).map((d) => (
                <Link key={d.id} href={`/emergency/${d.id}`} className="block rounded-xl bg-muted p-3 text-sm hover:bg-secondary">
                  <span className="flex justify-between font-semibold text-primary">
                    {SCENARIO_LABEL[d.scenario]} <span className="font-normal text-muted-foreground">{date(d.created_at)}</span>
                  </span>
                  <span className="text-muted-foreground">
                    {d.status === "matched" && d.matched_at
                      ? `Filled in ${Math.max(1, Math.round((new Date(d.matched_at).getTime() - new Date(d.created_at).getTime()) / 60000))} minutes`
                      : d.status}
                  </span>
                </Link>
              ))}
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
