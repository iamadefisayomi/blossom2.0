import { PublicNav } from "@/components/marketing/public-nav"
import { SiteFooter } from "@/components/blossom/site-footer"

// The landing page checks the session, so these pages render per request.
export const instant = false

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicNav />
      <main className="flex-1">{children}</main>
      <SiteFooter full />
    </>
  )
}
