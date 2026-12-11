import type { Metadata } from "next"
import { LoginForm } from "@/components/auth/auth-forms"
import { AuthShell } from "@/components/auth/auth-shell"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your Blossom account.">
      {error && <p className="mb-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">That link has expired or was already used. Sign in, or request a new one.</p>}
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </AuthShell>
  )
}
