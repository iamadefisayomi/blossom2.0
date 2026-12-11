import type { Metadata } from "next"
import { ForgotPasswordForm } from "@/components/auth/auth-forms"
import { AuthShell } from "@/components/auth/auth-shell"

export const metadata: Metadata = { title: "Reset your password" }

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we'll send you a secure link to choose a new one.">
      <ForgotPasswordForm />
    </AuthShell>
  )
}
