import type { Metadata } from "next"
import Link from "next/link"
import { AlertTriangle, Baby, BedDouble, KeyRound, Pencil, Phone, Plus, ShieldCheck, ShieldPlus, Trash2, TreePine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, Eyebrow, Panel, PanelTitle, PersonAvatar, Pill } from "@/components/blossom/ui"
import { ContactForm } from "@/components/parent/contact-form"
import { deleteContact, revokeShare } from "@/app/(parent)/actions"
import { requireUser } from "@/lib/auth"
import { ageBracket, ageInMonths, ageLabel, date, dateTime } from "@/lib/format"
import type { Child, FamilyContact } from "@/lib/types"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Child Passport" }

export default async function PassportPage({ searchParams }: PageProps<"/passport">) {
  const { supabase, id } = await requireUser(["parent"])
  const sp = await searchParams
  const [{ data: kids }, { data: contacts }, { data: shares }] = await Promise.all([
    supabase.from("children").select("*").eq("parent_id", id).order("birth_date"),
    supabase.from("family_contacts").select("*").eq("parent_id", id).order("created_at"),
    supabase
      .from("passport_shares")
      .select("id, expires_at, booking_id, caregiver:caregivers(profile:profiles!caregivers_id_fkey(full_name))")
      .eq("parent_id", id)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString()),
  ])
  const children = (kids ?? []) as Child[]
  const selected = children.find((c) => c.id === sp.child) ?? children[0]
  const people = (contacts ?? []) as FamilyContact[]

  if (!selected)
    return (
      <EmptyState
        icon={<Baby />}
        title="Start your Family Childcare Passport"
        action={
          <Button asChild className="rounded-full">
            <Link href="/passport/new"><Plus /> Add a child</Link>
          </Button>
        }
      >
        Routines, allergies, comfort items and emergency contacts, shared with your caregiver only while they&apos;re looking after your children.
      </EmptyState>
    )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-full bg-secondary/70 p-1">
          {children.map((c) => (
            <Link
              key={c.id}
              href={`/passport?child=${c.id}`}
              className={cn("flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium", c.id === selected.id ? "bg-white text-primary shadow-sm" : "text-muted-foreground")}
            >
              <span className={cn("size-2 rounded-full", c.id === selected.id ? "bg-primary" : "bg-muted-foreground/40")} />
              {c.first_name} ({ageLabel(c.birth_date)} • {ageBracket(c.birth_date)})
            </Link>
          ))}
          <Link href="/passport/new" className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-primary">
            <Plus className="size-4" /> Add child
          </Link>
        </div>
        <Button asChild className="h-10 rounded-full px-5">
          <Link href={`/passport/${selected.id}/edit`}><Pencil /> Update routine data</Link>
        </Button>
      </div>

      {(shares ?? []).map((s) => (
        <div key={s.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-primary px-5 py-4 text-primary-foreground">
          <span className="grid size-10 place-items-center rounded-full bg-white/10"><ShieldCheck className="size-5" /></span>
          <div className="flex-1">
            <p className="eyebrow text-mint">Passport shared • CARE-001</p>
            <p>
              Active for <b>{(s.caregiver as unknown as { profile: { full_name: string } }).profile.full_name}</b> • consent expires {dateTime(s.expires_at)}
            </p>
          </div>
          <form action={revokeShare.bind(null, s.id)}>
            <Button variant="secondary" className="h-9 rounded-full">Revoke now</Button>
          </form>
        </div>
      ))}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Panel className="flex flex-wrap items-center gap-5">
            <PersonAvatar name={`${selected.first_name} ${selected.last_name ?? ""}`} src={selected.photo_path} className="size-20" tone="coral" />
            <div className="space-y-1.5">
              <h1 className="text-3xl font-bold tracking-tight text-primary">
                {selected.first_name} {selected.last_name}
              </h1>
              <p className="text-muted-foreground">
                Born {date(selected.birth_date)} • {ageInMonths(selected.birth_date)} months
              </p>
              <div className="flex flex-wrap gap-2">
                {selected.allergy_severe && <Pill tone="red"><AlertTriangle className="size-3" /> Severe allergy</Pill>}
                {selected.sleep_routine && <Pill className="bg-muted"><BedDouble className="size-3" /> Nap routine</Pill>}
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelTitle icon={<ShieldPlus />}>Essential care & health profile</PanelTitle>
            {selected.allergies ? (
              <div className={cn("flex gap-4 rounded-xl p-5", selected.allergy_severe ? "bg-destructive/10" : "bg-muted")}>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-destructive text-white"><AlertTriangle className="size-5" /></span>
                <div>
                  <p className="font-semibold text-destructive">{selected.allergy_severe ? "Severe allergy (anaphylaxis risk)" : "Allergies"}</p>
                  <p className="mt-1 text-[13px] leading-7">{selected.allergies}</p>
                  {selected.medical_notes && <p className="mt-1 text-sm text-muted-foreground">{selected.medical_notes}</p>}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No allergies recorded.</p>
            )}
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl bg-muted p-5">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-primary"><BedDouble className="size-5" /> Sleep & comfort</h3>
                <p className="mt-2 text-[13px] leading-7">{selected.sleep_routine || "—"}</p>
                {selected.comfort_items && <p className="mt-2 text-sm"><b>Comfort:</b> {selected.comfort_items}</p>}
              </div>
              <div className="rounded-xl bg-muted p-5">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-primary"><TreePine className="size-5" /> Household focus & limits</h3>
                <p className="mt-2 text-[13px] leading-7">{selected.household_rules || "—"}</p>
                {selected.feeding_notes && <p className="mt-2 text-sm"><b>Feeding:</b> {selected.feeding_notes}</p>}
              </div>
            </div>
          </Panel>

          <Panel>
            <PanelTitle icon={<KeyRound />} aside={<Pill tone="green">PIN-gated handoff</Pill>}>
              Contacts & authorized pickup
            </PanelTitle>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {people.map((p) => (
                <div key={p.id} className="group relative rounded-xl bg-muted p-4">
                  <Eyebrow>{p.relation}</Eyebrow>
                  <p className="mt-1 font-semibold text-primary">{p.name}</p>
                  {p.phone && <p className="flex items-center gap-1.5 text-sm"><Phone className="size-3.5" /> {p.phone}</p>}
                  {p.note && <p className="mt-1 text-xs text-muted-foreground">{p.note}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.authorized_pickup && <Pill tone="green">Pickup</Pill>}
                    {p.escalation_order && <Pill tone="coral">Escalation</Pill>}
                  </div>
                  <form action={deleteContact.bind(null, p.id)} className="absolute top-2 right-2">
                    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${p.name}`}><Trash2 /></Button>
                  </form>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <ContactForm />
            </div>
          </Panel>
        </div>

        <aside className="space-y-6">
          <Panel>
            <PanelTitle icon={<ShieldCheck />}>How sharing works</PanelTitle>
            <ol className="space-y-3 text-sm text-muted-foreground">
              <li><b className="text-primary">1. Booking confirmed.</b> Your caregiver sees names and ages only.</li>
              <li><b className="text-primary">2. Doorstep PIN.</b> When they enter your handoff PIN, the full passport unlocks.</li>
              <li><b className="text-primary">3. Auto-expiry.</b> Access closes 30 minutes after checkout, or whenever you revoke it.</li>
            </ol>
          </Panel>
        </aside>
      </div>
    </div>
  )
}
