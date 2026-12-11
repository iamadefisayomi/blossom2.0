import type { Metadata } from "next"
import { SignupForm } from "@/components/auth/auth-forms"
import { AuthShell } from "@/components/auth/auth-shell"

export const metadata: Metadata = { title: "Create an account" }

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { role } = await searchParams
  return (
    <AuthShell title="Create your account" subtitle="Verified childcare for Canadian families. Free to join.">
      <SignupForm initialRole={typeof role === "string" ? role : undefined} />
    </AuthShell>
  )
}
