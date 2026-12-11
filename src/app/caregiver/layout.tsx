import { AppHeader, type NavItem } from "@/components/blossom/app-header"
import { SiteFooter } from "@/components/blossom/site-footer"
import { requireUser } from "@/lib/auth"

// Every view here depends on the signed-in user, so it renders per request.
export const instant = false

const NAV: NavItem[] = [
  { href: "/caregiver", label: "Today", icon: "sun", exact: true, tab: true },
  { href: "/caregiver/bookings", label: "Bookings", icon: "calendar", tab: true },
  { href: "/caregiver/earnings", label: "Earnings", icon: "wallet", also: ["/caregiver/payouts"], tab: true },
  { href: "/caregiver/messages", label: "Messages", icon: "chat", tab: true },
  { href: "/caregiver/credentials", label: "Credentials", icon: "badge" },
  { href: "/caregiver/profile", label: "Profile", icon: "user" },
]

export default async function CaregiverLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser(["caregiver"])
  return (
    <>
      <AppHeader nav={NAV} home="/caregiver" subtitle="Caregiver" settingsHref="/settings" user={{ name: profile.full_name || "Caregiver", role: "Caregiver account", avatar: profile.avatar_url }} />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 md:px-8">{children}</main>
      <SiteFooter />
    </>
  )
}
