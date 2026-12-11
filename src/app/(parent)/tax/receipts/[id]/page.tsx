import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { LogoMark } from "@/components/blossom/logo"
import { PrintButton } from "@/components/shared/print-button"
import { requireUser } from "@/lib/auth"
import { bookingHours, bookingTotalCents, date, money, rate, time } from "@/lib/format"
import type { TaxBooking } from "@/lib/tax"
import { BOOKING_COLUMNS, type Bill } from "@/lib/types"

export const metadata: Metadata = { title: "Childcare receipt" }

export default async function ReceiptPage({ params }: PageProps<"/tax/receipts/[id]">) {
  const { id: bookingId } = await params
  const { supabase, id, profile } = await requireUser(["parent"])
  const [{ data }, { data: address }, { data: bills }] = await Promise.all([
    supabase
    .from("bookings")
    .select(`${BOOKING_COLUMNS}, booking_children(child:children(first_name, last_name, birth_date)), caregiver:caregivers!bookings_caregiver_id_fkey(id, rece_number, kind, profile:profiles!caregivers_id_fkey(full_name, city, province))`)
    .eq("id", bookingId)
    .eq("parent_id", id)
    .eq("status", "completed")
    .maybeSingle(),
    supabase.rpc("booking_address", { p_booking: bookingId }),
    supabase.rpc("my_booking_bills"),
  ])
  if (!data) notFound()
  const b = data as unknown as Omit<TaxBooking, "booking_children" | "caregiver"> & {
    booking_children: { child: { first_name: string; last_name: string | null; birth_date: string } }[]
    caregiver: { id: string; rece_number: string | null; kind: string; profile: { full_name: string; city: string | null; province: string | null } }
  }

  const care = bookingTotalCents(b)
  const bill = ((bills ?? []) as Bill[]).find((x) => x.booking_id === b.id)
  const own = bill?.payment_status === "refunded" ? 0 : (bill?.due_cents ?? care)

  const rows: [string, string][] = [
    ["Receipt number", `BR-${b.code}`],
    ["Date of service", date(b.starts_at, { weekday: "long" })],
    ["Service window", `${time(b.handoff_at ?? b.starts_at)} – ${time(b.checkout_at ?? b.ends_at)}`],
    ["Care location", (address as string | null) ?? "—"],
    ["Hours", `${bookingHours(b)} hrs`],
    ["Rate", rate(b.hourly_rate_cents)],
    ["Cost of care", money(care)],
    ...(bill && bill.employer_cents > 0 ? [["Covered by employer", `−${money(bill.employer_cents)}`] as [string, string]] : []),
    ["Payment", bill?.payment_status === "paid" && bill.paid_at ? `Paid by card through Blossom, ${date(bill.paid_at)}` : bill?.payment_status === "refunded" ? "Refunded" : "Not recorded through Blossom"],
  ]

  return (
    <div className="mx-auto max-w-[8.5in] space-y-4">
      <div className="no-print flex items-center justify-between">
        <Link href="/tax" className="flex items-center gap-1 text-sm font-semibold text-primary"><ArrowLeft className="size-4" /> Back to tax summary</Link>
        <PrintButton />
      </div>
      <article className="space-y-8 bg-white p-5 sm:p-10 shadow-sm ring-1 ring-border print:p-0 print:shadow-none print:ring-0">
        <header className="flex items-start justify-between border-b-2 border-primary pb-6">
          <div className="flex items-center gap-3">
            <LogoMark className="size-12" />
            <div>
              <p className="text-xl font-bold text-primary">Blossom Child Care</p>
              <h1 className="text-sm text-muted-foreground">Child care expense receipt</h1>
            </div>
          </div>
          <div className="text-right text-sm">
            <p className="font-semibold">Tax year {new Date(b.starts_at).getFullYear()}</p>
            <p className="text-muted-foreground">Issued {date(b.checkout_at ?? b.ends_at)}</p>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-8 text-sm">
          <div>
            <p className="eyebrow mb-1">Paid by</p>
            <p className="text-base font-semibold">{profile.full_name}</p>
            <p className="text-muted-foreground">{address as string | null}</p>
          </div>
          <div>
            <p className="eyebrow mb-1">Care provided by</p>
            <p className="text-base font-semibold">{b.caregiver.profile.full_name}</p>
            <p className="text-muted-foreground">
              {b.caregiver.kind === "agency" ? "Licensed agency" : "Individual caregiver"}
              {b.caregiver.rece_number && ` • ECE #${b.caregiver.rece_number}`}
            </p>
            <p className="text-muted-foreground">{[b.caregiver.profile.city, b.caregiver.profile.province].filter(Boolean).join(", ")}</p>
          </div>
        </section>

        <section className="text-sm">
          <p className="eyebrow mb-2">Children in care</p>
          <ul className="space-y-1">
            {b.booking_children.map(({ child }) => (
              <li key={child.first_name + child.birth_date}>
                {child.first_name} {child.last_name} (born {date(child.birth_date)})
              </li>
            ))}
          </ul>
        </section>

        <table className="w-full text-sm">
          <tbody className="divide-y divide-border">
            {rows.map(([k, v]) => (
              <tr key={k}>
                <td className="py-2.5 text-muted-foreground">{k}</td>
                <td className="py-2.5 text-right font-medium">{v}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-primary">
              <td className="pt-4 text-base font-bold text-primary">Your cost (CAD)</td>
              <td className="pt-4 text-right text-2xl font-bold text-primary">{money(own)}</td>
            </tr>
          </tbody>
        </table>

        <footer className="space-y-1 border-t border-border pt-6 text-xs text-muted-foreground">
          <p>Booking reference #{b.code}. Amount is for child care services provided on the date shown.</p>
          <p>
            Keep this receipt to support a claim on line 21400 (Form T778). An individual provider&apos;s social insurance number is required on the form; Blossom
            doesn&apos;t store it, so request it from your provider.
          </p>
        </footer>
      </article>
    </div>
  )
}
