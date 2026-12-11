import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, BadgeCheck, Download, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PageHeader, Panel, PanelTitle, Pill } from "@/components/blossom/ui"
import { markVoucherAudited } from "@/app/enterprise/actions"
import { requireEmployer } from "@/lib/enterprise"
import { date, dateTime, money, SCENARIO_LABEL } from "@/lib/format"
import { loadVoucherDossier } from "@/lib/voucher"

export const metadata: Metadata = { title: "Voucher" }

export default async function VoucherPage({ params }: PageProps<"/enterprise/compliance/vouchers/[id]">) {
  const { id } = await params
  const { supabase, employer } = await requireEmployer()
  const d = await loadVoucherDossier(supabase, id, employer.id)
  if (!d) notFound()
  const { voucher: v, booking, caregiver, employee } = d

  return (
    <div className="space-y-6">
      <Link href="/enterprise/compliance" className="flex items-center gap-1 text-sm font-semibold text-primary"><ArrowLeft className="size-4" /> Audit ledger</Link>
      <PageHeader
        eyebrow={<><Pill tone={v.audited ? "green" : "amber"} dot>{v.audited ? "Audited & sealed" : "Open"}</Pill><Pill tone="grey" className="font-mono">{v.code}</Pill></>}
        title={`Voucher ${v.code}: ${employee.full_name}`}
        description={`${SCENARIO_LABEL[v.reason] ?? v.reason} • ${employee.department} • ${employee.hub} • ${date(v.created_at)}`}
        actions={
          <>
            <Button asChild variant="secondary" className="h-10 rounded-full">
              <a href={`/api/enterprise/vouchers/${v.id}/jsonld`} download><Download /> JSON-LD packet</a>
            </Button>
            {!v.audited && (
              <form action={markVoucherAudited.bind(null, v.id)}><Button className="h-10 rounded-full"><Lock /> Mark audited</Button></form>
            )}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel>
          <PanelTitle>Care session</PanelTitle>
          {booking ? (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Booking</dt><dd className="font-mono">{booking.code}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Scheduled</dt><dd>{dateTime(booking.starts_at)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Doorstep handoff</dt><dd>{booking.handoff_at ? dateTime(booking.handoff_at) : "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Checkout</dt><dd>{booking.checkout_at ? dateTime(booking.checkout_at) : "—"}</dd></div>
            </dl>
          ) : <p className="text-sm text-muted-foreground">Booking record no longer available.</p>}
        </Panel>
        <Panel>
          <PanelTitle>Caregiver credentials</PanelTitle>
          {caregiver ? (
            <>
              <p className="font-semibold text-primary">{caregiver.profile.full_name}</p>
              {caregiver.rece_number && <p className="text-sm text-muted-foreground">RECE #{caregiver.rece_number}</p>}
              <ul className="mt-3 space-y-2 text-sm">
                {caregiver.credentials.filter((c) => c.status === "verified").map((c) => (
                  <li key={c.title} className="flex items-start gap-2"><BadgeCheck className="mt-0.5 size-4 text-mint-foreground" /> <span>{c.title}{c.expires_on && <span className="text-muted-foreground"> • valid to {date(c.expires_on)}</span>}</span></li>
                ))}
              </ul>
            </>
          ) : <p className="text-sm text-muted-foreground">—</p>}
        </Panel>
        <Panel dark>
          <PanelTitle className="[&_h2]:text-white">Financials</PanelTitle>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-primary-foreground/70">Hours</dt><dd>{v.hours}</dd></div>
            <div className="flex justify-between"><dt className="text-primary-foreground/70">Care amount</dt><dd>{money(v.amount_cents)}</dd></div>
            <div className="flex justify-between"><dt className="text-primary-foreground/70">Employee copay</dt><dd>−{money(v.copay_cents)}</dd></div>
            <div className="flex justify-between border-t border-white/20 pt-2 text-lg font-bold"><dt>Employer funded</dt><dd>{money(v.amount_cents - v.copay_cents)}</dd></div>
          </dl>
          <p className="mt-4 font-mono text-[10px] break-all text-primary-foreground/60">SHA-256 {d.digest}</p>
        </Panel>
      </div>
      <Panel>
        <PanelTitle>Machine-readable audit packet</PanelTitle>
        <pre className="max-h-96 overflow-auto rounded-xl bg-primary p-4 text-xs text-mint">{JSON.stringify(d.packet, null, 2)}</pre>
      </Panel>
    </div>
  )
}
