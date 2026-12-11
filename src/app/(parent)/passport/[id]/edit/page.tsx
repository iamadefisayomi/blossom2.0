import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PageHeader, Panel } from "@/components/blossom/ui"
import { ChildForm } from "@/components/parent/child-form"
import { deleteChild } from "@/app/(parent)/actions"
import { requireUser } from "@/lib/auth"
import type { Child } from "@/lib/types"

export const metadata: Metadata = { title: "Edit Passport" }

export default async function EditChildPage({ params }: PageProps<"/passport/[id]/edit">) {
  const { id: childId } = await params
  const { supabase, id } = await requireUser(["parent"])
  const { data } = await supabase.from("children").select("*").eq("id", childId).eq("parent_id", id).maybeSingle()
  if (!data) notFound()
  const child = data as Child
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={`${child.first_name}'s passport`}
        actions={
          <form action={deleteChild.bind(null, child.id)}>
            <Button variant="destructive" className="rounded-full"><Trash2 /> Delete</Button>
          </form>
        }
      />
      <Panel>
        <ChildForm child={child} />
      </Panel>
    </div>
  )
}
