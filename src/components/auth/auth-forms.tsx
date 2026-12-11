"use client"
import { useActionState, useState } from "react"
import Link from "next/link"
import { Building2, Eye, EyeOff, HeartHandshake, Home, Loader2, MailCheck } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/blossom/ui"
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/app/actions/auth"
import { cn } from "@/lib/utils"

const submitCls = "h-10 w-full rounded-xl text-sm font-semibold"

function PasswordInput({ name, autoComplete, onChange, minLength }: { name: string; autoComplete: string; onChange?: (v: string) => void; minLength?: number }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input
        id={name}
        name={name}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        required
        minLength={minLength}
        maxLength={72}
        className="h-10 rounded-xl pr-11"
        onChange={(e) => onChange?.(e.target.value)}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-primary focus-visible:text-primary"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

function strength(pw: string) {
  let s = 0
  if (pw.length >= 8) s++
  if (pw.length >= 12) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return Math.min(4, s)
}
const STRENGTH = [
  { label: "Too short", c: "bg-destructive" },
  { label: "Weak", c: "bg-coral" },
  { label: "Okay", c: "bg-sun" },
  { label: "Strong", c: "bg-teal" },
  { label: "Excellent", c: "bg-gradient-teal" },
]

function StrengthMeter({ pw }: { pw: string }) {
  if (!pw) return null
  const s = pw.length < 8 ? 0 : strength(pw)
  return (
    <div className="mt-1 flex items-center gap-2" aria-live="polite">
      <div className="grid flex-1 grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1.5 rounded-full transition-colors duration-300", i <= Math.max(1, s) ? STRENGTH[s].c : "bg-secondary")} />
        ))}
      </div>
      <span className="w-16 text-right text-xs font-medium text-muted-foreground">{STRENGTH[s].label}</span>
    </div>
  )
}

function ErrorAlert({ error }: { error?: string }) {
  if (!error) return null
  return (
    <Alert variant="destructive" className="animate-fade-in">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  )
}

function Submit({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <Button type="submit" disabled={pending} className={submitCls}>
      {pending && <Loader2 className="animate-spin" />}
      {pending ? busy : idle}
    </Button>
  )
}

function Sent({ message }: { message: string }) {
  return (
    <div className="flex animate-pop flex-col items-center gap-3 py-4 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-gradient-teal text-white shadow-lg">
        <MailCheck className="size-6" />
      </span>
      <p className="font-semibold text-primary">Check your inbox</p>
      <p className="text-sm text-muted-foreground">{message}</p>
      <Link href="/login" className="mt-2 text-sm font-semibold text-rust hover:underline">Back to sign in</Link>
    </div>
  )
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, undefined)
  return (
    <form action={action} className="grid gap-3.5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email">
        <Input name="email" type="email" autoComplete="email" required className="h-10 rounded-xl" />
      </Field>
      <div className="grid gap-1.5 text-sm">
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="font-medium">Password</label>
          <Link href="/forgot-password" className="text-xs font-semibold text-rust hover:underline">Forgot password?</Link>
        </div>
        <PasswordInput name="password" autoComplete="current-password" />
      </div>
      <ErrorAlert error={state?.error} />
      <Submit pending={pending} idle="Sign in" busy="Signing in…" />
      <p className="text-center text-sm text-muted-foreground">
        New to Blossom?{" "}
        <Link href="/signup" className="font-semibold text-primary underline-offset-4 hover:underline">Create an account</Link>
      </p>
    </form>
  )
}

const ROLES = [
  { value: "parent", label: "Parent", icon: Home, hint: "Find and book care for your children" },
  { value: "caregiver", label: "Caregiver", icon: HeartHandshake, hint: "For nannies, sitters and early childhood educators" },
  { value: "employer_admin", label: "Employer", icon: Building2, hint: "Fund backup care for your team" },
] as const

export function SignupForm({ initialRole }: { initialRole?: string }) {
  const [state, action, pending] = useActionState(signUp, undefined)
  const [role, setRole] = useState<string>(ROLES.some((r) => r.value === initialRole) ? initialRole! : "parent")
  const [pw, setPw] = useState("")

  if (state?.message) return <Sent message={state.message} />

  return (
    <form action={action} className="grid gap-3.5">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">I am a…</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
          {ROLES.map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                role === value ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-primary",
              )}
            >
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
              <Icon aria-hidden className={cn("size-4 shrink-0 max-[374px]:hidden", role === value && "text-rust")} />
              {label}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground" aria-live="polite">{ROLES.find((r) => r.value === role)?.hint}</p>
      </fieldset>
      <Field label="Full name">
        <Input name="full_name" autoComplete="name" required maxLength={120} className="h-10 rounded-xl" />
      </Field>
      <Field label={role === "employer_admin" ? "Work email" : "Email"}>
        <Input name="email" type="email" autoComplete="email" required className="h-10 rounded-xl" />
      </Field>
      <div className="grid gap-1.5 text-sm">
        <label htmlFor="password" className="font-medium">Password</label>
        <PasswordInput name="password" autoComplete="new-password" minLength={8} onChange={setPw} />
        <StrengthMeter pw={pw} />
      </div>
      <ErrorAlert error={state?.error} />
      <Submit pending={pending} idle="Create account" busy="Creating account…" />
      <p className="text-center text-xs text-muted-foreground">
        By continuing you agree to our <Link href="/legal/safety" className="underline">safety guarantee</Link> and{" "}
        <Link href="/legal/privacy" className="underline">privacy policy</Link>.
      </p>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">Sign in</Link>
      </p>
    </form>
  )
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined)
  if (state?.message) return <Sent message={state.message} />
  return (
    <form action={action} className="grid gap-3.5">
      <Field label="Email">
        <Input name="email" type="email" autoComplete="email" required className="h-10 rounded-xl" />
      </Field>
      <ErrorAlert error={state?.error} />
      <Submit pending={pending} idle="Send reset link" busy="Sending…" />
      <Link href="/login" className="text-center text-sm font-semibold text-primary hover:underline">Back to sign in</Link>
    </form>
  )
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, undefined)
  const [pw, setPw] = useState("")
  return (
    <form action={action} className="grid gap-3.5">
      <div className="grid gap-1.5 text-sm">
        <label htmlFor="password" className="font-medium">New password</label>
        <PasswordInput name="password" autoComplete="new-password" minLength={8} onChange={setPw} />
        <StrengthMeter pw={pw} />
      </div>
      <div className="grid gap-1.5 text-sm">
        <label htmlFor="confirm" className="font-medium">Confirm new password</label>
        <PasswordInput name="confirm" autoComplete="new-password" minLength={8} />
      </div>
      <ErrorAlert error={state?.error} />
      <Submit pending={pending} idle="Save new password" busy="Saving…" />
    </form>
  )
}
