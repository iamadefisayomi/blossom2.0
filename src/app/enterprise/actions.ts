"use server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { notifyInvoice } from "@/emails/notify"
import { requireUser } from "@/lib/auth"
import { requireEmployer } from "@/lib/enterprise"

const uuid = z.uuid()

export async function createEmployer(_: unknown, form: FormData) {
  const { supabase } = await requireUser(["employer_admin"])
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Enter the company name"),
      city: z.string().trim().min(2, "Enter the HQ city"),
      business_number: z.string().trim().max(30).optional(),
      pool: z.coerce.number().min(0).max(100_000_000),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const { name, city, business_number, pool } = parsed.data
  const { error } = await supabase.rpc("create_employer", { p_name: name, p_city: city, p_business_number: business_number ?? "", p_pool_cents: Math.round(pool * 100) })
  if (error) return { error: error.message }
  redirect("/enterprise")
}

export async function savePolicy(_: unknown, form: FormData) {
  const { supabase, employer } = await requireEmployer()
  const parsed = z
    .object({
      pool: z.coerce.number().min(0),
      standard_days: z.coerce.number().min(0).max(60),
      executive_days: z.coerce.number().min(0).max(60),
      parental_days: z.coerce.number().min(0).max(60),
      copay: z.coerce.number().min(0).max(100),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const d = parsed.data
  const { error } = await supabase
    .from("employers")
    .update({ pool_budget_cents: Math.round(d.pool * 100), standard_days: d.standard_days, executive_days: d.executive_days, parental_days: d.parental_days, copay_cents: Math.round(d.copay * 100) })
    .eq("id", employer.id)
  if (error) return { error: error.message }
  if (form.get("apply_to_roster") === "on") {
    for (const tier of ["standard", "executive", "parental"] as const) {
      await supabase.from("employees").update({ allotment_days: d[`${tier}_days`] }).eq("employer_id", employer.id).eq("tier", tier)
    }
  }
  revalidatePath("/enterprise", "layout")
  return { ok: true }
}

export async function grantBonusDays(_: unknown, form: FormData) {
  const { supabase, employer } = await requireEmployer()
  const days = z.coerce.number().min(0.5).max(10).safeParse(form.get("days"))
  if (!days.success) return { error: "Grant between 0.5 and 10 days." }
  const dept = String(form.get("department") ?? "")
  let q = supabase.from("employees").select("id, allotment_days, used_days, status").eq("employer_id", employer.id).in("status", ["active", "exhausted"])
  if (dept) q = q.eq("department", dept)
  const { data } = await q
  for (const e of data ?? []) {
    const allot = Number(e.allotment_days) + days.data
    await supabase.from("employees").update({ allotment_days: allot, status: Number(e.used_days) < allot ? "active" : e.status }).eq("id", e.id)
  }
  revalidatePath("/enterprise", "layout")
  return { ok: true, message: `Added ${days.data} day(s) for ${(data ?? []).length} employees.` }
}

export async function addEmployee(_: unknown, form: FormData) {
  const { supabase, employer } = await requireEmployer()
  const parsed = z
    .object({
      full_name: z.string().trim().min(2, "Enter a name"),
      email: z.email("Enter a work email"),
      title: z.string().trim().optional(),
      department: z.string().trim().min(1, "Enter a department"),
      hub: z.string().trim().min(1, "Enter a hub"),
      tier: z.enum(["standard", "executive", "parental"]),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const d = parsed.data
  const allot = d.tier === "executive" ? employer.executive_days : d.tier === "parental" ? employer.parental_days : employer.standard_days
  const { error } = await supabase.from("employees").insert({ ...d, title: d.title || null, email: d.email.toLowerCase(), employer_id: employer.id, allotment_days: allot })
  if (error) return { error: error.code === "23505" ? "That email is already on your roster." : error.message }
  revalidatePath("/enterprise/roster")
  return { ok: true }
}

export async function setEmployeeStatus(employeeId: string, status: "active" | "suspended") {
  const { supabase, employer } = await requireEmployer()
  await supabase.from("employees").update({ status }).eq("id", uuid.parse(employeeId)).eq("employer_id", employer.id)
  revalidatePath("/enterprise/roster")
}

export async function addDependent(_: unknown, form: FormData) {
  const { supabase } = await requireEmployer()
  const parsed = z
    .object({ employee_id: uuid, name: z.string().trim().min(1, "Name required"), birth_date: z.string().optional() })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const { error } = await supabase.from("employee_dependents").insert({ ...parsed.data, birth_date: parsed.data.birth_date || null, verified: form.get("verified") === "on" })
  if (error) return { error: error.message }
  revalidatePath("/enterprise/roster")
  return { ok: true }
}

export async function generateInvoice(_: unknown, form: FormData) {
  const { supabase, id } = await requireEmployer()
  const month = String(form.get("month") ?? "")
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return { error: "Choose a month." }
  // The database adds up the vouchers, so the total can't be edited on the way.
  const { data, error } = await supabase.rpc("generate_invoice", { p_month: `${month}-01` })
  if (error) return { error: error.message }
  notifyInvoice(data as string, id)
  revalidatePath("/enterprise/invoices")
  redirect(`/enterprise/invoices/${data}`)
}

export async function markVoucherAudited(voucherId: string) {
  const { supabase, employer } = await requireEmployer()
  await supabase.from("vouchers").update({ audited: true }).eq("id", uuid.parse(voucherId)).eq("employer_id", employer.id)
  revalidatePath("/enterprise/compliance", "layout")
}
