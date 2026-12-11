import Link from "next/link"
import { Year } from "@/components/blossom/site-footer"

// Auth pages read the session or query string, so they render per request.
export const instant = false

/** Focused layout for sign-in screens: no marketing nav, one-line footer. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="grid flex-1 place-items-center px-4 py-6">{children}</main>
      <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 pb-5 text-xs text-muted-foreground">
        <span>© <Year /> Blossom Child Care</span>
        <Link href="/help" className="hover:text-primary">Help</Link>
        <Link href="/legal/safety" className="hover:text-primary">Safety</Link>
        <Link href="/legal/privacy" className="hover:text-primary">Privacy</Link>
      </footer>
    </div>
  )
}
