import type { Metadata } from "next"
import Link from "next/link"
import { CalendarDays, ChevronRight, History, Siren } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DateTile, EmptyState, PageHeader, Panel, PanelTitle, PersonAvatar, Pill, STATUS_TONE } from "@/components/blossom/ui"
import { requireUser } from "@/lib/auth"
import { bookingTotalCents, money, nowMs, relative, SCENARIO_LABEL, STATUS_LABEL, time } from "@/lib/format"
import { BOOKING_COLUMNS, type Bill, type Booking } from "@/lib/types"

export const metadata: Metadata = { title: "Bookings" }

type Row = Booking & { caregiver: { profile: { full_name: string; avatar_url: string | null } } | null }

function BookingRow({ b, bill }: { b: Row; bill?: Bill }) {
  const name = b.caregiver?.profile.full_name ?? "Caregiver"
  const owes = bill && !bill.payment_status && bill.due_cents > 0
  return (
    <li>
      <Link href={`/bookings/${b.id}`} className="group flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-muted sm:gap-4">
        <DateTile at={b.starts_at} />
        <PersonAvatar name={name} src={b.caregiver?.profile.avatar_url} className="hidden size-11 sm:flex" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-primary">{name}</span>
          <span className="block text-sm text-muted-foreground">
            {time(b.starts_at)} – {time(b.ends_at)} · {relative(b.starts_at)}
          </span>
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            <Pill tone={STATUS_TONE[b.status]} dot>{STATUS_LABEL[b.status]}</Pill>
            {b.kind === "emergency" && <Pill tone="coral">{SCENARIO_LABEL[b.disruption ?? "standard"]}</Pill>}
            {bill?.payment_status === "paid" && <Pill tone="green">Paid</Pill>}
            {bill?.payment_status === "processing" && <Pill tone="sky">Payment processing</Pill>}
            {bill?.payment_status === "refunded" && <Pill tone="grey">Refunded</Pill>}
            {owes && <Pill tone="amber">To pay</Pill>}
          </span>
        </span>
        <span className="shrink-0 text-right font-semibold text-primary">{money(bill?.due_cents ?? bookingTotalCents(b))}</span>
        <ChevronRight aria-hidden className="hidden size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block" />
      </Link>
    </li>
  )
}

export default async function BookingsPage() {
  const { supabase, id } = await requireUser(["parent"])
  const [{ data }, { data: billRows }] = await Promise.all([
    supabase
      .from("bookings")
      .select(`${BOOKING_COLUMNS}, caregiver:caregivers!bookings_caregiver_id_fkey(profile:profiles!caregivers_id_fkey(full_name, avatar_url))`)
      .eq("parent_id", id)
      .order("starts_at", { ascending: false })
      .limit(100),
    supabase.rpc("my_booking_bills"),
  ])
  const bookings = (data ?? []) as unknown as Row[]
  const bills = new Map(((billRows ?? []) as Bill[]).map((b) => [b.booking_id, b]))
  const now = nowMs()
  const upcoming = bookings.filter((b) => ["requested", "confirmed", "en_route", "active"].includes(b.status) && new Date(b.ends_at).getTime() > now - 86_400_000)
  const past = bookings.filter((b) => !upcoming.includes(b))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings"
        description="Requests, upcoming care and your session history."
        actions={
          <>
            <Button asChild variant="secondary" className="h-11 rounded-full px-5">
              <Link href="/emergency"><Siren /> Emergency care</Link>
            </Button>
            <Button asChild className="h-11 rounded-full px-5">
              <Link href="/discover">Book care</Link>
            </Button>
          </>
        }
      />
      <Panel>
        <PanelTitle icon={<CalendarDays />}>Upcoming & live</PanelTitle>
        {upcoming.length === 0 ? (
          <EmptyState icon={<CalendarDays />} title="Nothing scheduled">
            Find a verified caregiver on Discover, or use emergency care if you need someone today.
          </EmptyState>
        ) : (
          <ul className="stagger space-y-1">{upcoming.toReversed().map((b) => <BookingRow key={b.id} b={b} />)}</ul>
        )}
      </Panel>
      {past.length > 0 && (
        <Panel>
          <PanelTitle icon={<History />} aside={<Link href="/payments" className="text-sm font-semibold text-rust hover:underline">Payments</Link>}>History</PanelTitle>
          <ul className="space-y-1">{past.map((b) => <BookingRow key={b.id} b={b} bill={bills.get(b.id)} />)}</ul>
        </Panel>
      )}
    </div>
  )
}
