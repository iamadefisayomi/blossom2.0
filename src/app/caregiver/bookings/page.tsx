import type { Metadata } from "next"
import Link from "next/link"
import { DateTile, EmptyState, PageHeader, Panel, Pill, STATUS_TONE } from "@/components/blossom/ui"
import { requireUser } from "@/lib/auth"
import { BOOKING_COLUMNS } from "@/lib/types"
import { bookingTotalCents, money, STATUS_LABEL, time } from "@/lib/format"

export const metadata: Metadata = { title: "Bookings" }

export default async function CaregiverBookings() {
  const { supabase, id } = await requireUser(["caregiver"])
  const { data } = await supabase.from("bookings").select(BOOKING_COLUMNS).eq("caregiver_id", id).order("starts_at", { ascending: false }).limit(200)
  const ids = [...new Set((data ?? []).map((b) => b.parent_id))]
  const { data: parents } = ids.length ? await supabase.from("profiles").select("id, full_name").in("id", ids) : { data: [] }
  const name = Object.fromEntries((parents ?? []).map((p) => [p.id, p.full_name]))
  return (
    <div className="space-y-6">
      <PageHeader title="Bookings" description="Every request and session, newest first." />
      <Panel>
        {(data ?? []).length === 0 && <EmptyState title="No bookings yet" />}
        <div className="divide-y divide-border">
          {(data ?? []).map((b) => (
            <Link key={b.id} href={`/caregiver/bookings/${b.id}`} className="flex items-center gap-4 rounded-2xl px-2 py-3 transition-colors hover:bg-muted">
              <DateTile at={b.starts_at} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-primary">{name[b.parent_id] ?? "Family"}</p>
                <p className="text-sm text-muted-foreground">
                  {time(b.starts_at)} – {time(b.ends_at)} • #{b.code}
                </p>
                <Pill tone={STATUS_TONE[b.status]} dot className="mt-1.5">{STATUS_LABEL[b.status]}</Pill>
              </div>
              <span className="w-20 text-right font-semibold">{money(bookingTotalCents(b))}</span>
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  )
}
