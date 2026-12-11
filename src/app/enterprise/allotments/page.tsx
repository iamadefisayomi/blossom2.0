import type { Metadata } from "next"
import { Landmark, Snowflake } from "lucide-react"
import { PageHeader, Panel, PanelTitle, Pill } from "@/components/blossom/ui"
import { BonusDaysForm, PolicyForm } from "@/components/enterprise/forms"
import { requireEmployer, TIER_LABEL } from "@/lib/enterprise"
import { money } from "@/lib/format"

export const metadata: Metadata = { title: "Benefit allotments" }

export default async function AllotmentsPage() {
  const { supabase, employer } = await requireEmployer()
  const { data: employees } = await supabase.from("employees").select("tier, department, allotment_days, used_days, status").eq("employer_id", employer.id)
  const emps = employees ?? []
  const departments = [...new Set(emps.map((e) => e.department))].sort()
  const tiers = (["standard", "executive", "parental"] as const).map((t) => {
    const l = emps.filter((e) => e.tier === t)
    return { t, count: l.length, used: l.reduce((n, e) => n + Number(e.used_days), 0), allot: l.reduce((n, e) => n + Number(e.allotment_days), 0) }
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Benefit allotment & subsidy policy" description="Set how many backup-care days each tier gets, the shared budget pool and the employee copay." />
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <Panel>
          <PanelTitle icon={<Landmark />}>Policy engine</PanelTitle>
          <PolicyForm employer={employer} />
        </Panel>
        <div className="space-y-6">
          <Panel id="relief" className="scroll-mt-28 ring-2 ring-coral/50">
            <PanelTitle icon={<Snowflake />} aside={<Pill tone="coral">Contingency</Pill>}>Snow-day relief</PanelTitle>
            <p className="mb-4 text-sm text-muted-foreground">Storm or school-board closure? Add extra care days now. Exhausted employees are reactivated automatically.</p>
            <BonusDaysForm departments={departments} />
          </Panel>
          <Panel>
            <PanelTitle>Tier consumption</PanelTitle>
            <div className="space-y-4">
              {tiers.map((t) => (
                <div key={t.t}>
                  <p className="flex justify-between text-sm"><b className="text-primary">{TIER_LABEL[t.t]}</b><span>{t.count} people</span></p>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${t.allot ? Math.min(100, (t.used / t.allot) * 100) : 0}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{t.used} of {t.allot} days used</p>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-border pt-3 text-sm">Copay: <b>{money(employer.copay_cents)}</b> per care day</p>
          </Panel>
        </div>
      </div>
    </div>
  )
}
