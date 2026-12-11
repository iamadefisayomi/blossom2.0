import Link from "next/link"
import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/logo.svg" alt="" aria-hidden className={cn("size-9 rounded-[10px]", className)} />
  )
}

export function Logo({ href = "/", subtitle, className }: { href?: string; subtitle?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2.5", className)}>
      <LogoMark className="transition-transform duration-500 group-hover:rotate-[24deg]" />
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight text-primary">Blossom<span className="text-coral">.</span></span>
        {subtitle && <span className="block text-[10px] font-semibold uppercase tracking-wider text-rust">{subtitle}</span>}
      </span>
    </Link>
  )
}
