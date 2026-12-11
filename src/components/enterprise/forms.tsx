"use client"
import { useActionState, useEffect, useRef } from "react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/blossom/ui"
import { addDependent, addEmployee, createEmployer, generateInvoice, grantBonusDays, savePolicy } from "@/app/enterprise/actions"
import type { Employer } from "@/lib/enterprise"

type State = { ok?: boolean; error?: string; message?: string } | undefined
function useToast(state: State, ok = "Saved") {
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? ok)
      ref.current?.reset()
    }
    if (state?.error) toast.error(state.error)
  }, [state, ok])
  return ref
}

export function EmployerSetupForm() {
  const [state, action, pending] = useActionState(createEmployer, undefined)
  return (
    <form action={action} className="grid gap-4">
      <Field label="Company name"><Input name="name" required className="h-11" /></Field>
      <Field label="Headquarters city"><Input name="city" required className="h-11" placeholder="Truro, NS" /></Field>
      <Field label="CRA business number" hint="Optional, printed on invoices"><Input name="business_number" className="h-11" /></Field>
      <Field label="Annual care budget (CAD)"><Input name="pool" type="number" min={0} defaultValue={100000} className="h-11" /></Field>
      {state?.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
      <Button type="submit" disabled={pending} className="h-11 rounded-full">Create employer workspace</Button>
    </form>
  )
}

export function PolicyForm({ employer }: { employer: Employer }) {
  const [state, action, pending] = useActionState(savePolicy, undefined)
  const ref = useToast(state, "Policy saved")
  return (
    <form ref={ref} action={action} className="grid gap-4">
      <Field label="Annual care budget pool (CAD)"><Input name="pool" type="number" min={0} defaultValue={employer.pool_budget_cents / 100} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Standard tier (days)"><Input name="standard_days" type="number" step="0.5" defaultValue={employer.standard_days} /></Field>
        <Field label="Executive tier (days)"><Input name="executive_days" type="number" step="0.5" defaultValue={employer.executive_days} /></Field>
        <Field label="Parental return (days)"><Input name="parental_days" type="number" step="0.5" defaultValue={employer.parental_days} /></Field>
      </div>
      <Field label="Employee copay per care day (CAD)" hint="Recovered by payroll deduction"><Input name="copay" type="number" step="0.5" defaultValue={employer.copay_cents / 100} /></Field>
      <label className="flex items-center gap-2 text-sm"><Checkbox name="apply_to_roster" /> Apply new day allotments to everyone on the roster</label>
      <Button type="submit" disabled={pending} className="h-11 rounded-full">Save policy</Button>
    </form>
  )
}

export function BonusDaysForm({ departments }: { departments: string[] }) {
  const [state, action, pending] = useActionState(grantBonusDays, undefined)
  const ref = useToast(state)
  return (
    <form ref={ref} action={action} className="grid gap-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Extra days"><Input name="days" type="number" step="0.5" min={0.5} max={10} defaultValue={2} /></Field>
        <Field label="Department">
          <select name="department" className="h-9 rounded-lg border border-input bg-white px-3 text-sm">
            <option value="">Everyone</option>
            {departments.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
      </div>
      <Button type="submit" disabled={pending} className="h-10 rounded-full bg-coral font-semibold text-coral-foreground hover:bg-coral/90">Grant snow-day relief</Button>
    </form>
  )
}

export function AddEmployeeForm() {
  const [state, action, pending] = useActionState(addEmployee, undefined)
  const ref = useToast(state, "Employee added")
  return (
    <form ref={ref} action={action} className="grid gap-3 sm:grid-cols-2">
      <Input name="full_name" placeholder="Full name" required />
      <Input name="email" type="email" placeholder="Work email" required />
      <Input name="title" placeholder="Job title" />
      <Input name="department" placeholder="Department" required />
      <Input name="hub" placeholder="Hub / office" defaultValue="Truro office" required />
      <select name="tier" className="h-9 rounded-lg border border-input bg-white px-3 text-sm">
        <option value="standard">Standard</option>
        <option value="executive">Executive care</option>
        <option value="parental">Parental return flex</option>
      </select>
      <Button type="submit" disabled={pending} className="h-10 rounded-full sm:col-span-2">Add to roster</Button>
      <p className="text-xs text-muted-foreground sm:col-span-2">When they sign up to Blossom as a parent with this email, their account is linked and emergency care is billed to you.</p>
    </form>
  )
}

export function DependentForm({ employeeId }: { employeeId: string }) {
  const [state, action, pending] = useActionState(addDependent, undefined)
  const ref = useToast(state, "Dependent added")
  return (
    <form ref={ref} action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="employee_id" value={employeeId} />
      <Input name="name" placeholder="Dependent name" required className="h-8 w-36" />
      <Input name="birth_date" type="date" className="h-8 w-36" />
      <label className="flex items-center gap-1 text-xs"><Checkbox name="verified" /> Verified</label>
      <Button type="submit" size="sm" disabled={pending}>Add</Button>
    </form>
  )
}

export function InvoiceForm({ month }: { month: string }) {
  const [state, action, pending] = useActionState(generateInvoice, undefined)
  useToast(state)
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <Field label="Billing month"><Input type="month" name="month" defaultValue={month} className="h-10" /></Field>
      <Button type="submit" disabled={pending} className="h-10 rounded-full">Generate invoice</Button>
    </form>
  )
}
