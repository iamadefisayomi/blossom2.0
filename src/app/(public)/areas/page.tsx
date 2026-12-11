import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Clock, HeartHandshake, MapPin, Siren } from "lucide-react"
import { CtaBand, FeatureCard, PageHero, Section, SectionHeading } from "@/components/marketing/blocks"
import { AreaMap } from "@/components/map/area-map"
import { CITIES, HOME_CITY, MATCH_RADIUS_KM } from "@/lib/constants"

export const metadata: Metadata = {
  title: "Areas we serve",
  description: "Childcare in Truro, Bible Hill, Salmon River and Colchester County, Nova Scotia, plus Halifax, Toronto, Ottawa and Vancouver.",
}

export default function AreasPage() {
  const [truro, ...others] = CITIES
  return (
    <>
      <PageHero
        eyebrow="Areas we serve"
        title={<>Childcare in <span className="text-gradient">Truro</span>, close to home</>}
        intro="Blossom starts in Truro, Nova Scotia, and the communities around it. Pick your community when you sign up and we match you with verified caregivers who can actually get to you."
        aside={
          <AreaMap
            label="Map of Truro-area communities"
            className="h-80 rounded-[32px] shadow-xl md:h-[420px]"
            points={truro.places.map((p) => ({ id: p.name, lat: p.lat, lng: p.lng, label: p.name, badge: p.name, detail: "Colchester County, Nova Scotia", tone: p.name === "Downtown Truro" ? ("home" as const) : ("care" as const) }))}
          />
        }
      >
        <Link href="/signup?role=parent" className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-brand px-6 font-semibold text-white shadow-lg">
          Find care in {HOME_CITY.name} <ArrowRight className="size-4" />
        </Link>
      </PageHero>

      <Section tint="white">
        <SectionHeading eyebrow={HOME_CITY.label} title="Truro & Colchester County" />
        <ul className="mt-8 flex flex-wrap gap-2.5">
          {truro.places.map((p) => (
            <li key={p.name} className="flex items-center gap-2 rounded-full bg-mint/50 px-4 py-2.5 font-semibold text-primary"><MapPin className="size-4 text-coral" /> {p.name}</li>
          ))}
        </ul>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <FeatureCard icon={MapPin} tone="green" title={`Within ${MATCH_RADIUS_KM} km`} body="You only see caregivers near your community, with the distance on every profile." />
          <FeatureCard icon={Siren} tone="coral" title="Snow days covered" body="When schools close, emergency requests go to your own circle first, then verified caregivers nearby." />
          <FeatureCard icon={Clock} tone="sky" title="Your local time" body="Bookings follow the clock where you live, whichever province that is." />
        </div>
      </Section>

      <Section>
        <SectionHeading eyebrow="Also available" title="Other cities" intro="Moving, travelling or working elsewhere? These are open too." />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {others.map((c) => (
            <div key={c.city} className="rounded-3xl bg-white p-6 ring-1 ring-black/[0.05]">
              <h3 className="font-semibold text-primary">{c.city}, {c.province}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.places.map((p) => p.name).join(", ")}</p>
            </div>
          ))}
        </div>
        <div className="mt-16">
          <CtaBand title={<>Look after children near Truro? <HeartHandshake className="inline size-8" /></>} body="We're building our caregiver community here first." primary={{ href: "/signup?role=caregiver", label: "Apply to join" }} secondary={{ href: "/for-caregivers", label: "How it works" }} />
        </div>
      </Section>
    </>
  )
}
