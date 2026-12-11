import type { Metadata } from "next"
import Link from "next/link"
import { AlertTriangle, BadgeCheck, ClipboardCheck, Clock, HeartPulse, Search, ShieldCheck, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EmptyState, PageHeader, Panel, PanelTitle, PersonAvatar, Pill, Stat, type Tone } from "@/components/blossom/ui"
import { ReviewDialog } from "@/components/ops/review-dialog"
import { closeIncident } from "@/app/ops/actions"
import { requireUser } from "@/lib/auth"
import { CREDENTIAL_LABEL } from "@/lib/constants"
import { date, dateTime, isoDateFromNow } from "@/lib/format"
import { fileUrl } from "@/lib/files"
import type { Credential } from "@/lib/types"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Trust & safety" }

const TONE: Record<string, Tone> = { pending: "amber", verified: "green", renewal_sent: "coral", flagged: "red", rejected: "red" }
const LABEL: Record<string, string> = { pending: "Manual review", verified: "Verified", renewal_sent: "Renewal sent", flagged: "Flagged", rejected: "Rejected" }

export default async function OpsConsole({ searchParams }: PageProps<"/ops">) {
  const { supabase } = await requireUser(["ops_admin"])
  const sp = await searchParams
  const queue = typeof sp.queue === "string" ? sp.queue : "pending"
  const q = typeof sp.q === "string" ? sp.q.trim() : ""
  const today = isoDateFromNow(0)
  const in30 = isoDateFromNow(30)

  const [{ data: allCreds }, { count: caregiverCount }, { data: incidents }] = await Promise.all([
    supabase
      .from("credentials")
      .select("*, caregiver:caregivers(id, kind, profile:profiles!caregivers_id_fkey(full_name, avatar_url, neighbourhood))")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("caregivers").select("id", { count: "exact", head: true }),
    supabase.from("incidents").select("*").order("created_at", { ascending: false }).limit(10),
  ])
  type Row = Credential & { caregiver: { id: string; kind: string; profile: { full_name: string; avatar_url: string | null; neighbourhood: string | null } } }
  const creds = (allCreds ?? []) as Row[]
  const expiring = (c: Row) => c.status === "verified" && c.expires_on && c.expires_on >= today && c.expires_on <= in30
  const queues: Record<string, (c: Row) => boolean> = {
    pending: (c) => c.status === "pending",
    expiring: (c) => Boolean(expiring(c)),
    verified: (c) => c.status === "verified",
    flagged: (c) => c.status === "flagged" || c.status === "rejected",
    all: () => true,
  }
  const rows = creds.filter(queues[queue] ?? queues.pending).filter((c) => !q || c.caregiver.profile.full_name.toLowerCase().includes(q.toLowerCase()) || (c.reference ?? "").toLowerCase().includes(q.toLowerCase()))

  const byCg = new Map<string, Row[]>()
  creds.forEach((c) => byCg.set(c.caregiver_id, [...(byCg.get(c.caregiver_id) ?? []), c]))
  const valid = (c: Row) => c.status === "verified" && (!c.expires_on || c.expires_on >= today)
  const total = caregiverCount ?? 0
  const pct = (fn: (list: Row[]) => boolean) => (total ? (([...byCg.values()].filter(fn).length / total) * 100).toFixed(1) : "0")
  const reviewed = creds.filter((c) => c.reviewed_at && c.reviewed_at >= c.created_at)
  const avgHrs = reviewed.length
    ? reviewed.reduce((n, c) => n + (new Date(c.reviewed_at!).getTime() - new Date(c.created_at).getTime()) / 3_600_000, 0) / reviewed.length
    : 0
  const openIncidents = (incidents ?? []).filter((i) => !i.closed_at)

  const tabs = [
    ["pending", "Pending review", creds.filter(queues.pending).length],
    ["expiring", "Expiring < 30 days", creds.filter(queues.expiring).length],
    ["verified", "Verified", creds.filter(queues.verified).length],
    ["flagged", "Flagged", creds.filter(queues.flagged).length],
    ["all", "All", creds.length],
  ] as const

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<><Pill tone="dark" dot>SAFE-001 • Ops live</Pill><Pill tone="grey">Nova Scotia • Ontario • British Columbia</Pill></>}
        title="Trust, safety & verification console"
        description="Compliance hub for Nova Scotia, Ontario and British Columbia: Vulnerable Sector Checks, first aid certification and incident review."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat tone="teal" label="Caregivers" value={total} icon={<Users />} hint={`${[...byCg.values()].filter((l) => l.some((c) => c.type === "gov_id" && valid(c))).length} ID verified`} />
        <Stat tone="sky" label="VSC checks" value={`${pct((l) => l.some((c) => c.type === "vsc" && valid(c)))}%`} icon={<ShieldCheck />} hint={<span className="text-rust">{creds.filter((c) => c.type === "vsc" && expiring(c)).length} expiring in &lt;30 days</span>} />
        <Stat tone="coral" label="First aid / CPR" value={`${pct((l) => l.some((c) => (c.type === "first_aid" || c.type === "cpr") && valid(c)))}%`} icon={<HeartPulse />} />
        <Stat tone="sun" label="Open incidents" value={openIncidents.length} icon={<AlertTriangle />} hint={`${openIncidents.filter((i) => i.severity !== "minor").length} major or critical`} />
        <Stat dark label="Avg turnaround" value={reviewed.length ? avgHrs.toFixed(1) : "—"} unit={reviewed.length ? "hrs" : undefined} icon={<Clock />} hint="Upload → decision" />
      </div>

      <Panel className="flex flex-wrap items-center gap-3 py-3">
        <form className="relative min-w-56 flex-1">
          <input type="hidden" name="queue" value={queue} />
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" aria-label="Search the queue" defaultValue={q} placeholder="Search caregiver name or reference" className="h-11 bg-muted pl-9" />
        </form>
        <nav aria-label="Queues" className="flex flex-wrap gap-1 rounded-3xl bg-muted p-1">
          {tabs.map(([key, label, n]) => (
            <Link key={key} href={`/ops?queue=${key}`} className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-sm", queue === key ? "bg-primary text-primary-foreground" : "text-foreground/75")}>
              {label} <span className="rounded-full bg-white/20 px-1.5 text-xs font-bold">{n}</span>
            </Link>
          ))}
        </nav>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Panel className="min-w-0 p-0 md:p-0">
          <div className="p-5">
            <PanelTitle icon={<ClipboardCheck />} className="mb-0">Credential & screening review queue</PanelTitle>
          </div>
          {rows.length === 0 ? (
            <div className="p-5"><EmptyState icon={<BadgeCheck />} title="Queue is clear" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left text-xs text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3">Caregiver</th>
                    <th className="px-3 py-3">Credential</th>
                    <th className="px-3 py-3">Issuer</th>
                    <th className="px-3 py-3">Validity</th>
                    <th className="px-3 py-3">Status & risk</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((c) => (
                    <tr key={c.id}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <PersonAvatar name={c.caregiver.profile.full_name} src={c.caregiver.profile.avatar_url} />
                          <div>
                            <p className="font-semibold text-primary">{c.caregiver.profile.full_name}</p>
                            <p className="text-xs text-muted-foreground">{c.caregiver.kind === "agency" ? "Agency" : "Independent"} • {c.caregiver.profile.neighbourhood ?? "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <p className="font-medium">{c.title}</p>
                        <p className="text-xs text-muted-foreground">{CREDENTIAL_LABEL[c.type]}{c.reference && ` • Ref ${c.reference}`}</p>
                      </td>
                      <td className="px-3 py-4">{c.issuer ?? "—"}</td>
                      <td className={cn("px-3 py-4 text-xs", expiring(c) && "font-semibold text-rust")}>
                        {c.issued_on && <p>Issued {date(c.issued_on)}</p>}
                        <p>{c.expires_on ? `Expires ${date(c.expires_on)}` : `Submitted ${dateTime(c.created_at)}`}</p>
                      </td>
                      <td className="px-3 py-4">
                        <Pill tone={TONE[c.status]} dot>{LABEL[c.status]}</Pill>
                        {c.risk_score != null && <p className="mt-1 text-xs text-muted-foreground">Risk {Number(c.risk_score).toFixed(2)}</p>}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <ReviewDialog credential={{ id: c.id, title: c.title, caregiver: c.caregiver.profile.full_name, status: c.status }} docUrl={fileUrl(c.document_path)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <aside className="space-y-6">
          <Panel>
            <PanelTitle icon={<AlertTriangle />} aside={<Pill tone="green">SAFE-014</Pill>}>Incident & risk log</PanelTitle>
            {(incidents ?? []).length === 0 && <p className="text-sm text-muted-foreground">No incidents reported.</p>}
            <div className="space-y-3">
              {(incidents ?? []).map((i) => (
                <div key={i.id} className="rounded-xl bg-muted p-4">
                  <div className="flex items-center justify-between">
                    <p className={cn("eyebrow", i.severity === "minor" ? "text-rust" : "text-destructive")}>{i.severity} incident</p>
                    <Pill tone={i.closed_at ? "grey" : "amber"}>{i.closed_at ? "Closed" : "Open"}</Pill>
                  </div>
                  <p className="mt-1 font-semibold text-primary">{i.summary}</p>
                  {i.details && <p className="mt-1 text-sm text-foreground/80">“{i.details}”</p>}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {dateTime(i.created_at)} • {i.parent_acknowledged_at ? `Parent acknowledged ${dateTime(i.parent_acknowledged_at)}` : "Awaiting parent acknowledgement"}
                  </p>
                  {!i.closed_at && (
                    <form action={closeIncident.bind(null, i.id)} className="mt-2">
                      <Button size="sm" variant="secondary" className="rounded-full">Close incident</Button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </Panel>
          <Panel>
            <PanelTitle icon={<ShieldCheck />} aside={<Pill tone="green">Provincial stds</Pill>}>Screening & supervision rules</PanelTitle>
            <ul className="space-y-3 text-sm">
              {[
                ["VSC renewal within 3 years", "Caregivers drop out of search the day a check expires; the expiring queue gives 30 days' notice."],
                ["First aid / CPR current", "Required alongside the VSC before a caregiver can be matched or dispatched."],
                ["Supervision ratios", "Infants under 18 months are matched only with caregivers who have logged infant experience."],
                ["Emergency backup protocol", "Dispatch offers only reach vetted caregivers within the family's rate cap."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3 rounded-xl bg-muted p-3">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-mint-foreground" />
                  <span><b className="text-primary">{t}</b><br /><span className="text-muted-foreground">{d}</span></span>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
