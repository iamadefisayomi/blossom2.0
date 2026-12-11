import { redirect } from "next/navigation"
import { Logo } from "@/components/blossom/logo"
import { PageHeader, Panel } from "@/components/blossom/ui"
import { EmployerSetupForm } from "@/components/enterprise/forms"
import { requireUser } from "@/lib/auth"

// Every view here depends on the signed-in user, so it renders per request.
export const instant = false

export default async function EnterpriseSetup() {
  const { profile } = await requireUser(["employer_admin"])
  if (profile.employer_id) redirect("/enterprise")
  return (
    <main className="mx-auto w-full max-w-xl space-y-6 px-4 py-12">
      <Logo />
      <PageHeader title="Set up your employer workspace" description="Fund emergency backup care for your people, with a roster, invoices and an audit ledger." />
      <Panel>
        <EmployerSetupForm />
      </Panel>
    </main>
  )
}
