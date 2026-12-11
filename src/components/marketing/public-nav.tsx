"use client"
import Link from "next/link"
import { useState } from "react"
import { usePathname } from "next/navigation"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Logo } from "@/components/blossom/logo"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/for-caregivers", label: "Caregivers" },
  { href: "/for-employers", label: "Employers" },
  { href: "/pricing", label: "Pricing" },
  { href: "/areas", label: "Areas" },
  { href: "/help", label: "Help" },
]

export function PublicNav() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/70 backdrop-blur-xl backdrop-saturate-150">
      <div aria-hidden className="h-1 bg-[linear-gradient(90deg,#183b32,#0f9b8e,#2f7de1,#7c5cdb,#d94677,#fe875d,#f5a524)]" />
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-6 px-4 md:px-8">
        <Logo />
        <nav className="mx-auto hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "relative rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap text-foreground/75 transition-colors hover:bg-white/80 hover:text-primary",
                pathname === l.href && "text-primary after:absolute after:inset-x-4 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-coral",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Button asChild variant="ghost" className="hidden h-10 rounded-full px-4 sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild className="h-10 rounded-full bg-gradient-brand px-5 shadow-[0_8px_20px_-10px_rgba(24,59,50,0.8)]">
            <Link href="/signup">Get started</Link>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" className="size-11 touch-manipulation rounded-full p-0 lg:hidden [&_svg]:size-5!" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 p-5">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <Logo />
              <nav className="mt-6 grid gap-1">
                {[...LINKS, { href: "/login", label: "Sign in" }].map((l) => (
                  <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted">
                    {l.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
