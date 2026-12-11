"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"
import {
  BadgeCheck,
  BarChart3,
  CalendarDays,
  FileText,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Logo } from "@/components/blossom/logo"
import { PersonAvatar } from "@/components/blossom/ui"
import { signOut } from "@/app/actions/auth"
import { cn } from "@/lib/utils"

// Icons are referenced by name so server layouts can pass nav items to this client component.
const ICONS = {
  home: Home,
  search: Search,
  calendar: CalendarDays,
  users: Users,
  passport: FileText,
  chat: MessageCircle,
  receipt: Receipt,
  sun: Sun,
  wallet: Wallet,
  badge: BadgeCheck,
  user: User,
  grid: LayoutGrid,
  chart: BarChart3,
  sliders: SlidersHorizontal,
  shield: ShieldCheck,
} satisfies Record<string, LucideIcon>
export type NavIcon = keyof typeof ICONS
export type NavItem = {
  href: string
  label: string
  icon?: NavIcon
  exact?: boolean
  /** Other addresses that belong to this item. */
  also?: string[]
  /** Show in the bottom bar on phones (up to four). */
  tab?: boolean
}

function NavIconFor({ item, className }: { item: NavItem; className?: string }) {
  const Icon = item.icon ? ICONS[item.icon] : null
  return Icon ? <Icon aria-hidden className={cn("size-4 shrink-0", className)} /> : null
}

function isActive(pathname: string, item: NavItem) {
  const under = (href: string) => pathname === href || pathname.startsWith(href + "/")
  return item.exact ? pathname === item.href : [item.href, ...(item.also ?? [])].some(under)
}

export function AppHeader({
  nav,
  user,
  home,
  subtitle,
  context,
  actions,
  variant = "pills",
  settingsHref,
}: {
  nav: NavItem[]
  user: { name: string; role: string; avatar?: string | null }
  home: string
  subtitle?: string
  context?: ReactNode
  actions?: ReactNode
  variant?: "pills" | "tabs"
  settingsHref?: string
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const userMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full p-0.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
        <PersonAvatar name={user.name} src={user.avatar} className="size-9" />
        <span className="hidden leading-tight 2xl:block">
          <span className="block text-sm font-semibold text-foreground">{user.name}</span>
          <span className="block text-xs text-muted-foreground">{user.role}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>{user.name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {settingsHref && (
          <DropdownMenuItem asChild>
            <Link href={settingsHref}>
              <Settings /> Account settings
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <form action={signOut} className="w-full">
            <button type="submit" className="flex w-full items-center gap-2">
              <LogOut className="size-4" /> Sign out
            </button>
          </form>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <>
    <header className="no-print sticky top-0 z-40 border-b border-border/60 bg-white/75 backdrop-blur-xl backdrop-saturate-150">
      <div aria-hidden className="h-1 bg-[linear-gradient(90deg,#183b32,#0f9b8e,#2f7de1,#7c5cdb,#d94677,#fe875d,#f5a524)]" />
      <div className="mx-auto flex h-[72px] max-w-[1400px] items-center gap-4 px-4 md:px-8">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" className="size-11 touch-manipulation rounded-full p-0 lg:hidden [&_svg]:size-5!" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-5">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Logo href={home} subtitle={subtitle} />
            <nav className="mt-6 grid gap-1">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(pathname, item) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                    isActive(pathname, item) ? "bg-gradient-brand text-primary-foreground shadow-sm" : "text-foreground hover:bg-muted",
                  )}
                >
                  <NavIconFor item={item} />
                  {item.label}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>

        <Logo href={home} subtitle={subtitle} className="shrink-0" />
        {context && <div className="hidden shrink-0 items-center border-l border-border pl-4 2xl:flex">{context}</div>}

        {variant === "pills" && (
          <nav aria-label="Main" className="mx-auto hidden min-w-0 shrink lg:block">
            <ul className="flex items-center gap-0.5 overflow-x-auto rounded-full bg-secondary/70 p-1 ring-1 ring-black/[0.04] [scrollbar-width:none]">
              {nav.map((item) => {
                const active = isActive(pathname, item)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group/nav flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium whitespace-nowrap transition-all duration-200 xl:px-3.5",
                        active
                          ? "bg-gradient-brand text-primary-foreground shadow-[0_6px_16px_-8px_rgba(24,59,50,0.8)]"
                          : "text-foreground/75 hover:bg-white hover:text-primary hover:shadow-sm",
                      )}
                    >
                      <NavIconFor
                        item={item}
                        className={cn("hidden transition-transform duration-200 group-hover/nav:scale-110 xl:block", active ? "text-mint" : "text-foreground/50 group-hover/nav:text-coral")}
                      />
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-3">
          {actions}
          {userMenu}
        </div>
      </div>

      {variant === "tabs" && (
        <nav className="hidden border-t border-border/60 bg-muted/60 lg:block">
          <div className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:px-8">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item) ? "page" : undefined}
                className={cn(
                  "group/nav flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors",
                  isActive(pathname, item)
                    ? "border-coral bg-white font-semibold text-primary"
                    : "border-transparent text-foreground/70 hover:bg-white/60 hover:text-primary",
                )}
              >
                <NavIconFor item={item} className={isActive(pathname, item) ? "text-coral" : "text-foreground/45 group-hover/nav:text-coral"} />
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>

    {/* Phones: the main places one thumb-tap away */}
    <nav aria-label="Quick navigation" data-tabbar className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <ul className="mx-auto flex max-w-lg">
        {nav.filter((i) => i.tab).slice(0, 4).map((item) => {
          const active = isActive(pathname, item)
          return (
            <li key={item.href} className="min-w-0 flex-1">
              <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("flex h-16 touch-manipulation flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-primary" : "text-muted-foreground")}>
                <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-mint")}><NavIconFor item={item} className="size-5" /></span>
                <span className="max-w-full truncate px-0.5">{item.label}</span>
              </Link>
            </li>
          )
        })}
        <li className="min-w-0 flex-1">
          <button type="button" onClick={() => setOpen(true)} className="flex h-16 w-full touch-manipulation flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground">
            <span className="grid h-7 w-12 place-items-center"><Menu aria-hidden className="size-5" /></span>
            More
          </button>
        </li>
      </ul>
    </nav>
    </>
  )
}
