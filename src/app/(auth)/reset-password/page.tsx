import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { ResetPasswordForm } from "@/components/auth/auth-forms"
import { AuthShell } from "@/components/auth/auth-shell"
import { getCurrentUser } from "@/lib/auth"

export const metadata: Metadata = { title: "Choose a new password" }

// Reached from the emailed recovery link, which signs the user in first.
export default async function ResetPasswordPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/forgot-password")
  return (
    <AuthShell title="Choose a new password" subtitle={`For ${user.email}. Use at least 8 characters.`}>
      <ResetPasswordForm />
    </AuthShell>
  )
}
