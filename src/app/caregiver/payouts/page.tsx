import type { Metadata } from "next"
import Link from "next/link"
import { Banknote, Clock, Landmark, ShieldCheck, Wallet } from "lucide-react"
import { EmptyState, PageHeader, Panel, PanelTitle, Pill, Stat } from "@/components/blossom/ui"
import { PayoutDashboardButton, PayoutSetupButton } from "@/components/payments/action-button"
import { requireUser } from "@/lib/auth"
import { date, money } from "@/lib/format"
import { isStripeConfigured, PLATFORM_FEE_PERCENT } from "@/lib/stripe"
import type { Transfer } from "@/lib/types"

export const metadata: Metadata = { title: "Payouts" }

export default async function PayoutsPage({ searchParams }: PageProps<"/caregiver/payouts">) {
  const { supabase, id } = await requireUser(["caregiver"])
  const sp = await searchParams
  const [{ data: account }, { data }] = await Promise.all([
    supabase.from("payout_accounts").select("details_submitted, payouts_enabled").eq("caregiver_id", id).maybeSingle(),
    supabase.from("transfers").select("id, booking_id, amount_cents, fee_cents, status, created_at, sent_at").eq("caregiver_id", id).order("created_at", { ascending: false }).limit(100),
  ])
  const transfers = (data ?? []) as Transfer[]
  const total = (status: Transfer["status"]) => transfers.filter((t) => t.status === status).reduce((n, t) => n + t.amount_cents, 0)
  const ready = isStripeConfigured()
  const state = account?.payouts_enabled ? "on" : account?.details_submitted ? "checking" : account ? "unfinished" : "none"

  return (
    <div className="space-y-6">
      <PageHeader title="Payouts" description={`How you get paid. Blossom keeps ${PLATFORM_FEE_PERCENT}% of each session; the rest is yours.`} />

      <Panel dark={state !== "on"} className="flex flex-col gap-5 md:flex-row md:items-center">
        <span className={`grid size-14 shrink-0 place-items-center rounded-2xl ${state === "on" ? "bg-mint text-mint-foreground" : "bg-white/15 text-mint"}`}><Landmark className="size-6" /></span>
        <div className="flex-1">
          <h2 className="text-lg font-semibold">
            {{ on: "Your bank account is connected", checking: "Stripe is checking your details", unfinished: "Finish setting up payouts", none: "Connect your bank account" }[state]}
          </h2>
          <p className={`mt-1 max-w-2xl text-sm ${state === "on" ? "text-muted-foreground" : "text-primary-foreground/80"}`}>
            {!ready
              ? "Card payments aren't switched on yet, so families pay you directly for now. When they are, you'll connect your bank here."
              : state === "on"
                ? "When a family pays, your share is sent to Stripe, which deposits it in your bank."
                : state === "checking"
                  ? "This usually takes a few minutes. Anything you earn in the meantime is held for you."
                  : "It takes about 5 minutes with Stripe, our payment partner. Have your bank details and ID ready. Blossom never sees your bank or SIN details."}
          </p>
          {sp.setup === "expired" && <p role="status" className="mt-2 text-sm font-semibold text-sun">That setup link expired. Start again with the button.</p>}
        </div>
        {ready && (state === "on" ? <PayoutDashboardButton /> : <PayoutSetupButton>{account ? "Continue setup" : "Set up payouts"}</PayoutSetupButton>)}
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2">
        <Stat tone="teal" label="Sent to you" value={money(total("sent"))} icon={<Banknote />} hint="After the Blossom fee" />
        <Stat tone="sun" label="Waiting" value={money(total("waiting"))} icon={<Clock />} hint={state === "on" ? "On its way" : "Sent once your bank is connected"} />
      </div>

      <Panel>
        <PanelTitle icon={<Wallet />}>Payments to you</PanelTitle>
        {transfers.length === 0 ? (
          <EmptyState icon={<Wallet />} title="No payouts yet">Each session a family pays for by card shows up here.</EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {transfers.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <div className="min-w-40 flex-1">
                  <Link href={`/caregiver/bookings/${t.booking_id}`} className="font-semibold text-primary hover:underline">{date(t.sent_at ?? t.created_at)}</Link>
                  <p className="text-xs text-muted-foreground">{money(t.amount_cents + t.fee_cents)} paid − {money(t.fee_cents)} fee</p>
                </div>
                <Pill tone={t.status === "sent" ? "green" : t.status === "waiting" ? "amber" : "grey"} dot>{t.status === "sent" ? "Sent" : t.status === "waiting" ? "Waiting" : "Refunded"}</Pill>
                <p className="w-24 text-right font-bold text-primary">{money(t.amount_cents)}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-3.5 shrink-0" /> If a family is refunded, the share sent for that session is taken back.</p>
      </Panel>
    </div>
  )
}
