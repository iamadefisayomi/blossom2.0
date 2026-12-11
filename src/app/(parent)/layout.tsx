import Link from "next/link"
import { MapPin, Siren } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { AppHeader, type NavItem } from "@/components/blossom/app-header"
import { SiteFooter } from "@/components/blossom/site-footer"
import { requireUser } from "@/lib/auth"

// Every view here depends on the signed-in user, so it renders per request.
export const instant = false

const NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: "home", exact: true, tab: true },
  { href: "/discover", label: "Discover", icon: "search", tab: true },
  { href: "/bookings", label: "Bookings", icon: "calendar", tab: true },
  { href: "/circle", label: "Circle", icon: "users" },
  { href: "/passport", label: "Passport", icon: "passport" },
  { href: "/messages", label: "Messages", icon: "chat", tab: true },
  { href: "/payments", label: "Payments", icon: "wallet", also: ["/tax"] },
]

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser(["parent"])
  return (
    <>
      <AppHeader
        nav={NAV}
        home="/home"
        settingsHref="/settings"
        user={{ name: profile.full_name || "Parent", role: "Parent account", avatar: profile.avatar_url }}
        context={
          <Link href="/settings" className="flex items-center gap-2 rounded-full bg-secondary/70 px-3 py-2 text-xs font-medium text-primary">
            <MapPin className="size-4" />
            {profile.neighbourhood ? `${profile.neighbourhood}, ${profile.province ?? "NS"}` : "Set your location"}
          </Link>
        }
        actions={
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                asChild
                size="icon"
                className="relative size-10 shrink-0 rounded-full bg-gradient-sunset text-white shadow-[0_8px_20px_-8px_rgba(217,70,119,0.7)] transition-transform hover:scale-105 hover:opacity-95"
              >
                <Link href="/emergency" aria-label="Emergency care">
                  <span aria-hidden className="absolute -top-0.5 -right-0.5 flex size-3">
                    <span className="absolute inline-flex size-full animate-ping-soft rounded-full bg-sun" />
                    <span className="relative inline-flex size-3 rounded-full bg-sun ring-2 ring-white" />
                  </span>
                  <Siren className="size-[18px]" />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Emergency care: snow day, sick nanny or last-minute cover</TooltipContent>
          </Tooltip>
        }
      />
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 md:px-8">{children}</main>
      <SiteFooter />
    </>
  )
}
