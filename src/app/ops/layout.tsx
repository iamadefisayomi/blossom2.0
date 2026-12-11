import { AppHeader } from "@/components/blossom/app-header"
import { SiteFooter } from "@/components/blossom/site-footer"
import { requireUser } from "@/lib/auth"

// Every view here depends on the signed-in user, so it renders per request.
export const instant = false

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser(["ops_admin"])
  return (
    <>
      <AppHeader
        nav={[
          { href: "/ops", label: "Review queue", icon: "shield", exact: true, tab: true },
          { href: "/ops/caregivers", label: "Caregivers", icon: "users", tab: true },
          { href: "/ops/payments", label: "Payments", icon: "wallet", tab: true },
        ]}
        home="/ops"
        subtitle="Trust & safety ops"
        settingsHref="/settings"
        user={{ name: profile.full_name || "Operations", role: "Operations", avatar: profile.avatar_url }}
      />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 md:px-8">{children}</main>
      <SiteFooter tagline="Trust & safety operations" />
    </>
  )
}
