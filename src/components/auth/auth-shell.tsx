import type { ReactNode } from "react"
import { ShieldCheck } from "lucide-react"
import { Logo } from "@/components/blossom/logo"
import { KidsScene } from "@/components/blossom/kids-scene"

/** One compact card for sign-in screens: form on the left, animated playground on the right (a short banner on phones). */
export function AuthShell({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid w-full max-w-[420px] animate-fade-up rounded-[28px] bg-card p-2.5 shadow-[0_24px_60px_-30px_rgba(24,59,50,0.45)] ring-1 ring-black/5 md:max-w-[860px] md:grid-cols-[1fr_400px]">
      <div className="relative h-36 overflow-hidden rounded-[20px] bg-gradient-to-b from-[#a8dcff] to-[#e6f6ff] md:order-last md:h-auto">
        <KidsScene className="absolute -bottom-4 left-1/2 h-[272px] w-[209px] -translate-x-1/2 md:inset-0 md:size-full md:translate-x-0" />
        <p className="absolute bottom-2.5 left-1/2 hidden -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-medium whitespace-nowrap text-primary shadow-sm md:flex">
          <ShieldCheck className="size-3.5 text-teal" />
          Every caregiver is police-checked
        </p>
      </div>

      <div className="flex min-w-0 flex-col justify-center px-4 pt-4 pb-3 md:min-h-[460px] md:px-8 md:py-5">
        <Logo className="self-start" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-primary">{title}</h1>
        {subtitle && <p className="mt-1 text-sm break-words text-muted-foreground">{subtitle}</p>}
        <div className="mt-4">{children}</div>
      </div>
    </div>
  )
}
