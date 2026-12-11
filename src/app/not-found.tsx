import Link from "next/link"
import { CastFace } from "@/components/blossom/people"
import { Blobs } from "@/components/marketing/blocks"

export default function NotFound() {
  return (
    <main className="relative isolate flex flex-1 flex-col items-center justify-center gap-5 overflow-hidden px-4 py-24 text-center">
      <Blobs />
      <div className="flex -space-x-4">
        {(["sofia", "kofi", "wei"] as const).map((n, i) => (
          <span key={n} className="size-20 animate-float rounded-full ring-4 ring-white" style={{ animationDelay: `${-i * 1.2}s` }}>
            <CastFace name={n} className="size-full" />
          </span>
        ))}
      </div>
      <p className="text-gradient text-7xl font-extrabold tracking-tight">404</p>
      <h1 className="text-2xl font-bold text-primary">We couldn&apos;t find that page</h1>
      <p className="max-w-md text-muted-foreground">It may have moved, or you may not have access to it.</p>
      <Link href="/" className="inline-flex h-11 items-center rounded-full bg-gradient-brand px-6 font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5">
        Take me home
      </Link>
    </main>
  )
}
