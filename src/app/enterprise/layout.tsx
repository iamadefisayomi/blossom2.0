import { Building2 } from "lucide-react"
import { AppHeader, type NavItem } from "@/components/blossom/app-header"
import { SiteFooter } from "@/components/blossom/site-footer"
import { requireEmployer } from "@/lib/enterprise"

// Every view here depends on the signed-in user, so it renders per request.
export const instant = false

const NAV: NavItem[] = [
  { href: "/enterprise", label: "Dashboard", icon: "grid", exact: true, tab: true },
  { href: "/enterprise/analytics", label: "Analytics", icon: "chart", tab: true },
  { href: "/enterprise/allotments", label: "Allotments", icon: "sliders" },
  { href: "/enterprise/roster", label: "Roster", icon: "users", tab: true },
  { href: "/enterprise/invoices", label: "Invoices", icon: "receipt", tab: true },
  { href: "/enterprise/compliance", label: "Compliance", icon: "shield" },
]

export default async function EnterpriseLayout({ children }: { children: React.ReactNode }) {
  const { profile, employer } = await requireEmployer()
  return (
    <>
      <AppHeader
        variant="tabs"
        nav={NAV}
        home="/enterprise"
        subtitle="Total rewards & people ops"
        settingsHref="/settings"
        user={{ name: profile.full_name || "Admin", role: "People & total rewards", avatar: profile.avatar_url }}
        context={
          <span className="flex items-center gap-2 rounded-full bg-secondary/70 px-3 py-2 text-xs">
            <Building2 className="size-4 text-primary" />
            <span>
              <b className="block text-primary">{employer.name}</b>
              {employer.hq_city}
            </span>
          </span>
        }
      />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 md:px-8">{children}</main>
      <SiteFooter tagline="Blossom for employers" />
    </>
  )
}
