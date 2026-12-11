import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BarChart3, Building2, FileSpreadsheet, Lock, Receipt, Snowflake, SlidersHorizontal, Users } from "lucide-react"
import { FaceStack } from "@/components/blossom/people"
import { CtaBand, Faq, FeatureCard, PageHero, Section, SectionHeading, Steps } from "@/components/marketing/blocks"

export const metadata: Metadata = {
  title: "For employers",
  description: "Fund backup childcare for your people with Blossom: allotments by tier, snow-day relief, payroll copays and a voucher-level audit ledger.",
}

export default function ForEmployers() {
  return (
    <>
      <PageHero
        eyebrow="Blossom for employers"
        title={<>Keep your people at work <span className="text-gradient">when daycare closes</span></>}
        intro="Backup care as a benefit: fund care days by tier, deploy snow-day relief in a click and get compliance-ready records for every voucher."
        aside={
          <div className="relative mx-auto max-w-md space-y-4">
            <div className="rounded-[28px] bg-white p-6 shadow-2xl ring-1 ring-black/5">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Utilization this quarter</p>
              <p className="mt-1 text-4xl font-bold text-primary">68.4%</p>
              <div className="mt-4 space-y-3">
                {[["Engineering", 82, "bg-gradient-brand"], ["Product & UX", 64, "bg-gradient-sky"], ["Sales", 51, "bg-gradient-sunset"], ["Legal", 38, "bg-gradient-sun"]].map(([d, p, c]) => (
                  <div key={d as string}>
                    <div className="flex justify-between text-xs font-medium"><span>{d}</span><span>{p}%</span></div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-secondary">
                      <div className={`h-full origin-left animate-grow-x rounded-full ${c}`} style={{ width: `${p}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex animate-float items-center gap-3 rounded-2xl bg-gradient-sky p-4 text-white shadow-xl">
              <Snowflake className="size-5" />
              <p className="text-sm font-semibold">Snow-day relief deployed: +1 day for Truro office</p>
            </div>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/signup?role=employer_admin" className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-brand px-6 font-semibold text-white shadow-lg">
            Set up your company <ArrowRight className="size-4" />
          </Link>
          <FaceStack seeds={["Ana P", "Tomas Q", "Ifeoma R", "Kenji S"]} size="size-9" />
        </div>
      </PageHero>

      <Section tint="white">
        <SectionHeading center eyebrow="Up and running in a day" title="How the benefit works" />
        <div className="mt-10">
          <Steps
            steps={[
              { tone: "green", title: "Set your policy", body: "Choose care days per tier (standard, executive, parental leave return), copay and your annual pool." },
              { tone: "sky", title: "Invite your roster", body: "Add employees by email. They're linked automatically when they sign up, and dependents can be verified." },
              { tone: "coral", title: "Care happens", body: "Employees book emergency care in the app. Each sponsored day creates a voucher and a monthly invoice line." },
            ]}
          />
        </div>
      </Section>

      <Section>
        <SectionHeading eyebrow="Built for HR & finance" title="Everything your people-ops team needs" />
        <div className="stagger mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard icon={SlidersHorizontal} tone="green" title="Allotment policy engine" body="Day limits by tier, rollover rules and a pool budget with live spend tracking." />
          <FeatureCard icon={Snowflake} tone="sky" title="Snow-day relief" body="Grant bonus days to a hub or the whole company when weather shuts schools." />
          <FeatureCard icon={Users} tone="lilac" title="Eligibility roster" body="Employees, departments, hubs and verified dependents in one place." />
          <FeatureCard icon={BarChart3} tone="teal" title="Workforce analytics" body="Utilization by department, disruption reasons and hours of work protected." />
          <FeatureCard icon={Receipt} tone="sun" title="Invoices & copays" body="Monthly invoices with payroll copay recovery, ready to export." />
          <FeatureCard icon={FileSpreadsheet} tone="coral" title="Audit-ready ledger" body="Each voucher has a dossier, a signed JSON-LD packet and a quarterly certificate." />
        </div>
      </Section>

      <Section tint="white">
        <div className="grid items-center gap-10 rounded-[32px] bg-gradient-to-br from-lilac-soft via-white to-sky-soft p-8 md:grid-cols-[auto_1fr] md:p-12">
          <span className="grid size-16 place-items-center rounded-3xl bg-gradient-sky text-white shadow-lg"><Lock className="size-7" /></span>
          <div>
            <h3 className="text-2xl font-bold text-primary">Privacy by default</h3>
            <p className="mt-2 max-w-3xl text-muted-foreground">
              You see who used care, when, and why: never children&apos;s names, medical details or session photos. Access rules are
              enforced in the database itself, not just the app.
            </p>
          </div>
        </div>
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading eyebrow="FAQ" title="Employer questions" />
          <Faq
            items={[
              { q: "Is there a minimum company size?", a: "No. Teams of any size can fund backup care, from a 10-person studio to a national employer." },
              { q: "How are employees billed for copays?", a: "Copays are recorded on each voucher and summarised on your monthly invoice, ready for payroll deduction." },
              { q: "Can we restrict which hubs get snow-day relief?", a: "Yes. Grant bonus days to a single hub, a department or the whole company." },
            ]}
          />
        </div>
        <div className="mt-16">
          <CtaBand title={<>Give your people a plan B <Building2 className="inline size-8" /></>} primary={{ href: "/signup?role=employer_admin", label: "Create an employer account" }} secondary={{ href: "/help", label: "Questions?" }} />
        </div>
      </Section>
    </>
  )
}
