import type { Metadata } from "next"
import { PageHeader, Panel } from "@/components/blossom/ui"
import { ChildForm } from "@/components/parent/child-form"
import { requireUser } from "@/lib/auth"

export const metadata: Metadata = { title: "Add a child" }

export default async function NewChildPage() {
  await requireUser(["parent"])
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Add a child" description="You can add a photo after saving." />
      <Panel>
        <ChildForm />
      </Panel>
    </div>
  )
}
