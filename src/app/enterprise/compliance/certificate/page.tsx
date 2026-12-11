import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { LogoMark } from "@/components/blossom/logo"
import { PrintButton } from "@/components/shared/print-button"
import { requireEmployer } from "@/lib/enterprise"
import { date, money, SCENARIO_LABEL } from "@/lib/format"

export const metadata: Metadata = { title: "Compliance certificate" }

export default async function CertificatePage({ searchParams }: PageProps<"/enterprise/compliance/certificate">) {
  const { supabase, employer, profile } = await requireEmployer()
  const sp = await searchParams
  const m = typeof sp.quarter === "string" ? sp.quarter.match(/^(\d{4})-Q([1-4])$/) : null
  const year = m ? Number(m[1]) : new Date().getFullYear()
  const q = m ? Number(m[2]) : Math.floor(new Date().getMonth() / 3) + 1
  const start = new Date(Date.UTC(year, (q - 1) * 3, 1))
  const end = new Date(Date.UTC(year, q * 3, 0, 23, 59, 59))

  const { data } = await supabase.from("vouchers").select("hours, amount_cents, copay_cents, reason, audited, hub").eq("employer_id", employer.id).gte("created_at", start.toISOString()).lte("created_at", end.toISOString())
  const vs = data ?? []
  const byReason = Object.entries(vs.reduce<Record<string, number>>((a, v) => ((a[v.reason] = (a[v.reason] ?? 0) + 1), a), {}))
  const audited = vs.filter((v) => v.audited).length

  return (
    <div className="mx-auto max-w-[8.5in] space-y-4">
      <div className="no-print flex items-center justify-between">
        <Link href="/enterprise/compliance" className="flex items-center gap-1 text-sm font-semibold text-primary"><ArrowLeft className="size-4" /> Audit ledger</Link>
        <PrintButton />
      </div>
      <article className="space-y-8 border-8 border-double border-primary/80 bg-white p-12 text-center print:border-4">
        <div className="flex justify-center"><LogoMark className="size-14" /></div>
        <div>
          <p className="eyebrow text-rust">Blossom for employers</p>
          <h1 className="mt-2 text-3xl font-bold text-primary">Q{q} {year} backup care audit certificate</h1>
          <p className="mt-2 text-muted-foreground">{date(start)} – {date(end)}</p>
        </div>
        <p className="mx-auto max-w-xl leading-7">
          This summarises the employer-funded child care vouchers recorded for <b>{employer.name}</b> during the period. Each voucher traces to a booking with a
          doorstep handoff, a checkout and a caregiver whose police Vulnerable Sector Check and first aid certification were verified when the request was sent.
        </p>
        <div className="grid grid-cols-3 gap-4 text-left">
          {[["Vouchers", vs.length], ["Care hours", vs.reduce((n, v) => n + Number(v.hours), 0).toFixed(1)], ["Employer funded", money(vs.reduce((n, v) => n + v.amount_cents - v.copay_cents, 0))]].map(([k, val]) => (
            <div key={k as string} className="rounded-xl bg-muted p-4"><p className="eyebrow">{k}</p><p className="mt-1 text-2xl font-bold text-primary">{val}</p></div>
          ))}
        </div>
        <div className="text-left text-sm">
          <p className="eyebrow mb-2">By disruption reason</p>
          <ul className="grid grid-cols-2 gap-1">{byReason.map(([r, n]) => <li key={r}>{SCENARIO_LABEL[r] ?? r}: <b>{n}</b></li>)}</ul>
          <p className="mt-4">Audit coverage: <b>{audited} of {vs.length}</b> vouchers marked audited ({vs.length ? ((audited / vs.length) * 100).toFixed(1) : 0}%).</p>
        </div>
        <footer className="flex justify-between border-t border-border pt-6 text-left text-xs text-muted-foreground">
          <span>Generated {date(new Date())} for {profile.full_name}</span>
          <span>Reference CERT-{year}Q{q}-{employer.id.slice(0, 8).toUpperCase()}</span>
        </footer>
      </article>
    </div>
  )
}
