import type { Metadata } from "next"
import { notFound } from "next/navigation"

const PAGES: Record<string, { title: string; body: string[] }> = {
  safety: {
    title: "Safety guarantee",
    body: [
      "Every caregiver who appears in search holds a police Vulnerable Sector Check and a current first aid / CPR certificate, each reviewed by a person on the Blossom trust & safety team.",
      "Expired credentials remove a caregiver from search automatically. Incidents logged during a session are shown to the family straight away and reviewed by operations.",
    ],
  },
  compliance: {
    title: "Provincial compliance",
    body: [
      "Blossom leads in Nova Scotia, where child care is governed by the Early Learning and Child Care Act, and also serves Ontario (Child Care and Early Years Act, 2014) and British Columbia (Community Care and Assisted Living Act).",
      "Independent caregivers on Blossom provide private, in-home care and are responsible for following the rules in their province, including limits on how many children they can look after. Agencies are responsible for their own licences.",
      "Every province has its own screening rules. Blossom asks all caregivers for a police Vulnerable Sector Check and current first aid, wherever they work.",
      "Childcare receipts include the provider details families need when claiming child care expenses (line 21400, Form T778). Families should confirm eligibility with the CRA or a tax professional.",
    ],
  },
  privacy: {
    title: "Privacy",
    body: [
      "Children's information in the Family Childcare Passport is shared with a caregiver only while a booking is active and for a short time after it ends. Parents can revoke sharing at any time.",
      "Photos and documents are stored privately and opened only after an access check. Blossom handles personal information under PIPEDA.",
    ],
  },
}

PAGES.terms = {
  title: "Terms of use",
  body: [
    "Blossom is a marketplace. We check caregivers' documents, introduce families and caregivers, and provide the tools to book, follow and pay for care. The care itself is provided by the caregiver or agency you book, not by Blossom.",
    "Accounts. Give accurate information, keep your password private, and use your own account. You must be 18 or older.",
    "Caregivers. You confirm that your documents are genuine and current, and that you will follow the child care rules in your province. Independent caregivers are self-employed and responsible for their own taxes.",
    "Bookings. The hourly rate is fixed when a booking is made. The session runs from the doorstep PIN to checkout, and families pay for those hours. Either side can cancel free of charge before the session starts; please do so as early as you can.",
    "Payments. Card payments are handled by Stripe. Blossom keeps a share of each payment, shown on the pricing page, and sends the rest to the caregiver. If something goes wrong, contact us and we will review whether a refund is due.",
    "Conduct. Treat each other with respect. We may suspend an account to keep children and members safe, or for false information or misuse.",
    "Emergencies. Blossom is not an emergency service. If a child is in danger or needs urgent medical help, call 911.",
    "Changes. If we change these terms in a way that matters, we will tell you before the change applies.",
  ],
}

export async function generateMetadata({ params }: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const { slug } = await params
  return { title: PAGES[slug]?.title ?? "Not found" }
}

export function generateStaticParams() {
  return Object.keys(PAGES).map((slug) => ({ slug }))
}

export default async function LegalPage({ params }: PageProps<"/legal/[slug]">) {
  const { slug } = await params
  const page = PAGES[slug]
  if (!page) notFound()
  return (
    <article className="mx-auto max-w-2xl space-y-4 px-4 py-14">
      <h1 className="text-3xl font-bold tracking-tight text-primary">{page.title}</h1>
      {page.body.map((p) => (
        <p key={p} className="leading-7 text-muted-foreground">
          {p}
        </p>
      ))}
    </article>
  )
}
