import type { Metadata } from "next"
import Link from "next/link"
import { PageHeader, Panel } from "@/components/blossom/ui"
import { CaregiverProfileForm } from "@/components/caregiver/profile-form"
import { requireUser } from "@/lib/auth"
import type { Caregiver } from "@/lib/types"

export const metadata: Metadata = { title: "My profile" }

export default async function CaregiverProfilePage() {
  const { supabase, id } = await requireUser(["caregiver"])
  const { data } = await supabase.from("caregivers").select("*").eq("id", id).single()
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="My caregiver profile"
        description={
          <>
            What families see when they search. Photo, name, phone and neighbourhood are in{" "}
            <Link href="/settings" className="font-semibold text-primary underline">account settings</Link>.
          </>
        }
      />
      <Panel>
        <CaregiverProfileForm cg={data as Caregiver} />
      </Panel>
    </div>
  )
}
