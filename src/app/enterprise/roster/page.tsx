import type { Metadata } from "next"
import { CheckCircle2, Search, UserPlus } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { PageHeader, Panel, PersonAvatar, Pill, type Tone } from "@/components/blossom/ui"
import { AddEmployeeForm, DependentForm } from "@/components/enterprise/forms"
import { StatusButton } from "@/components/enterprise/status-button"
import { requireEmployer, TIER_LABEL } from "@/lib/enterprise"
import { ageLabel } from "@/lib/format"

export const metadata: Metadata = { title: "Employee roster" }

const TONE: Record<string, Tone> = { active: "green", pending: "amber", exhausted: "grey", suspended: "red" }
const LABEL: Record<string, string> = { active: "Active & enrolled", pending: "Invited", exhausted: "Exhausted allotment", suspended: "Suspended" }
const sel = "h-10 rounded-full border border-border bg-white px-4 text-sm"

export default async function RosterPage({ searchParams }: PageProps<"/enterprise/roster">) {
  const { supabase, employer } = await requireEmployer()
  const sp = await searchParams
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "")
  const [q, dept, hub, status] = [str("q"), str("dept"), str("hub"), str("status")]

  const { data } = await supabase.from("employees").select("*, employee_dependents(id, name, birth_date, verified)").eq("employer_id", employer.id).order("full_name")
  const all = data ?? []
  const rows = all.filter(
    (e) =>
      (!q || `${e.full_name} ${e.email} ${e.title ?? ""}`.toLowerCase().includes(q.toLowerCase())) &&
      (!dept || e.department === dept) &&
      (!hub || e.hub === hub) &&
      (!status || e.status === status),
  )
  const uniq = (k: "department" | "hub") => [...new Set(all.map((e) => e[k]))].sort()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee eligibility roster & dependents"
        description={`${all.length} people on ${employer.name}'s roster • ${all.filter((e) => e.status === "active").length} active`}
        actions={
          <Dialog>
            <DialogTrigger className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              <UserPlus className="size-4" /> Add employee
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add employee</DialogTitle></DialogHeader>
              <AddEmployeeForm />
            </DialogContent>
          </Dialog>
        }
      />
      <Panel className="py-4">
        <form className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-60 flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" aria-label="Search employees" defaultValue={q} placeholder="Search name, title or email" className="h-10 rounded-full bg-muted pl-9" />
          </div>
          <select name="dept" defaultValue={dept} className={sel} aria-label="Department"><option value="">All departments</option>{uniq("department").map((d) => <option key={d}>{d}</option>)}</select>
          <select name="hub" defaultValue={hub} className={sel} aria-label="Hub"><option value="">All hubs</option>{uniq("hub").map((d) => <option key={d}>{d}</option>)}</select>
          <select name="status" defaultValue={status} className={sel} aria-label="Status"><option value="">Any status</option>{Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Filter</button>
        </form>
      </Panel>
      <Panel className="p-0 md:p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-5 py-3">Employee & role</th>
                <th className="px-3 py-3">Department & hub</th>
                <th className="px-3 py-3">Dependents</th>
                <th className="px-3 py-3">Annual allotment</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((e) => {
                const left = Number(e.allotment_days) - Number(e.used_days)
                return (
                  <tr key={e.id}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <PersonAvatar name={e.full_name} className="size-9" tone="dark" />
                        <span><b className="text-primary">{e.full_name}</b><br /><span className="text-xs text-muted-foreground">{e.title ?? "—"} • {e.email}</span></span>
                      </div>
                    </td>
                    <td className="px-3 py-4">{e.department}<br /><span className="text-xs text-muted-foreground">{e.hub}</span></td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap gap-1">
                        {e.employee_dependents.map((d: { id: string; name: string; birth_date: string | null; verified: boolean }) => (
                          <Pill key={d.id} tone={d.verified ? "green" : "amber"}>
                            {d.verified && <CheckCircle2 className="size-3" />} {d.name}{d.birth_date ? ` (${ageLabel(d.birth_date)})` : ""}
                          </Pill>
                        ))}
                        <Popover>
                          <PopoverTrigger className="rounded-full px-2 text-xs font-semibold text-primary underline">+ add</PopoverTrigger>
                          <PopoverContent className="w-auto"><DependentForm employeeId={e.id} /></PopoverContent>
                        </Popover>
                      </div>
                    </td>
                    <td className="w-48 px-3 py-4">
                      <p className="flex justify-between text-xs"><b>{e.used_days} / {e.allotment_days}</b><span className={left <= 0 ? "text-destructive" : "text-rust"}>{left <= 0 ? "Exhausted" : `${left} left`}</span></p>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                        <div className={`h-full rounded-full ${left <= 0 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${Math.min(100, (Number(e.used_days) / Math.max(1, Number(e.allotment_days))) * 100)}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">Tier: {TIER_LABEL[e.tier]}</p>
                    </td>
                    <td className="px-3 py-4"><Pill tone={TONE[e.status]} dot>{LABEL[e.status]}</Pill></td>
                    <td className="px-5 py-4 text-right"><StatusButton id={e.id} status={e.status} /></td>
                  </tr>
                )
              })}
              {rows.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">No employees match.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
