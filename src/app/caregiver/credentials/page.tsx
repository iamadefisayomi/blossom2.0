import type { Metadata } from "next"
import { BadgeCheck, Clock, FileWarning, ShieldCheck } from "lucide-react"
import { PageHeader, Panel, PanelTitle, Pill, type Tone } from "@/components/blossom/ui"
import { CredentialForm } from "@/components/caregiver/credential-form"
import { requireUser } from "@/lib/auth"
import { CREDENTIAL_LABEL } from "@/lib/constants"
import { date, isoDateFromNow } from "@/lib/format"
import type { Credential } from "@/lib/types"

export const metadata: Metadata = { title: "Credentials" }

const TONE: Record<string, Tone> = { pending: "amber", verified: "green", renewal_sent: "coral", flagged: "red", rejected: "red" }
const LABEL: Record<string, string> = { pending: "In review", verified: "Verified", renewal_sent: "Renewal needed", flagged: "Flagged", rejected: "Rejected" }

export default async function CredentialsPage() {
  const { supabase, id } = await requireUser(["caregiver"])
  const { data } = await supabase.from("credentials").select("*").eq("caregiver_id", id).order("created_at", { ascending: false })
  const creds = (data ?? []) as Credential[]
  const soon = isoDateFromNow(30)
  const has = (types: string[]) => creds.some((c) => types.includes(c.type) && c.status === "verified")

  return (
    <div className="space-y-6">
      <PageHeader title="Credentials & screening" description="Every document is checked by a person on our trust & safety team, usually within a day." />
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["Police Vulnerable Sector Check", has(["vsc"])],
          ["First aid / CPR", has(["first_aid", "cpr"])],
          ["Government photo ID", has(["gov_id"])],
        ].map(([label, ok]) => (
          <Panel key={label as string} className="flex items-center gap-3">
            {ok ? <BadgeCheck className="size-6 text-mint-foreground" /> : <Clock className="size-6 text-rust" />}
            <div>
              <p className="font-semibold text-primary">{label}</p>
              <p className="text-sm text-muted-foreground">{ok ? "Verified" : "Required"}</p>
            </div>
          </Panel>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <Panel>
          <PanelTitle icon={<ShieldCheck />}>Your documents</PanelTitle>
          {creds.length === 0 && <p className="text-sm text-muted-foreground">Nothing uploaded yet.</p>}
          <ul className="divide-y divide-border">
            {creds.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold text-primary">{c.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {CREDENTIAL_LABEL[c.type]} {c.issuer && `• ${c.issuer}`} {c.expires_on && `• expires ${date(c.expires_on)}`}
                  </p>
                  {c.review_note && <p className="mt-1 text-sm text-rust">Reviewer: {c.review_note}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {c.expires_on && c.expires_on <= soon && c.status === "verified" && (
                    <Pill tone="coral"><FileWarning className="size-3" /> Expiring soon</Pill>
                  )}
                  <Pill tone={TONE[c.status]} dot>{LABEL[c.status]}</Pill>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelTitle>Add a credential</PanelTitle>
          <CredentialForm />
        </Panel>
      </div>
    </div>
  )
}
