import Link from "next/link"
import { LogoMark } from "@/components/blossom/logo"

const COLUMNS = [
  { title: "Families", links: [["How it works", "/how-it-works"], ["Find care", "/signup?role=parent"], ["Pricing", "/pricing"], ["Areas we serve", "/areas"], ["Help centre", "/help"]] },
  { title: "Caregivers", links: [["Why Blossom", "/for-caregivers"], ["Apply", "/signup?role=caregiver"], ["Verification", "/for-caregivers#verification"]] },
  { title: "Employers", links: [["Backup care benefit", "/for-employers"], ["Create an account", "/signup?role=employer_admin"]] },
  { title: "Trust", links: [["Safety guarantee", "/legal/safety"], ["Provincial compliance", "/legal/compliance"], ["Privacy", "/legal/privacy"], ["Terms of use", "/legal/terms"]] },
] as const

export function SiteFooter({ tagline = "Verified childcare in Truro & across Canada", full }: { tagline?: string; full?: boolean }) {
  return (
    <footer className="no-print relative mt-16 overflow-hidden border-t border-black/5 bg-white/70 backdrop-blur">
      <div aria-hidden className="h-1 bg-[linear-gradient(90deg,#f5a524,#fe875d,#d94677,#7c5cdb,#2f7de1,#0f9b8e,#183b32)]" />
      {full && (
        <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pt-12 md:grid-cols-[1.3fr_repeat(4,1fr)] md:px-8">
          <div>
            <div className="flex items-center gap-2.5">
              <LogoMark />
              <span className="text-lg font-bold text-primary">Blossom<span className="text-coral">.</span></span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">{tagline}. For every kind of family.</p>
          </div>
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <p className="text-sm font-semibold text-primary">{c.title}</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {c.links.map(([label, href]) => (
                  <li key={href}><Link href={href} className="transition-colors hover:text-rust">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-8">
        {!full ? (
          <div className="flex items-center gap-3">
            <LogoMark className="size-7" />
            <span className="font-bold text-primary">Blossom</span>
            <span className="hidden md:inline">|</span>
            <span>{tagline}</span>
          </div>
        ) : (
          <span />
        )}
        {!full && (
          <nav className="flex flex-wrap gap-5">
            <Link href="/help">Help</Link>
            <Link href="/legal/safety">Safety guarantee</Link>
            <Link href="/legal/compliance">Provincial compliance</Link>
            <Link href="/legal/privacy">Privacy</Link>
            <Link href="/legal/terms">Terms</Link>
          </nav>
        )}
        <p>© <Year /> Blossom Child Care</p>
      </div>
    </footer>
  )
}

export async function Year() {
  "use cache"
  return new Date().getFullYear()
}
