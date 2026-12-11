"use client"
import { useEffect } from "react"
import { RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Face } from "@/components/blossom/people"

/** The page was loaded from an older server (after a restart or deploy), so its form actions no longer exist. */
function isStalePage(error: Error) {
  return /Server Action|older or newer deployment|Failed to fetch dynamically imported module|ChunkLoadError/i.test(error.message)
}

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const stale = isStalePage(error)

  useEffect(() => {
    if (!stale) return
    // Reload once to pick up the current version; the flag stops a reload loop.
    const key = "blossom:stale-reload"
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, String(Date.now()))
      window.location.reload()
    } else {
      sessionStorage.removeItem(key)
    }
  }, [stale])

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <span className="size-24 animate-wiggle rounded-full ring-4 ring-peach">
        <Face traits={{ skin: "#c68642", hair: "curly", hairColor: "#2e1c12", bg: "#ffdbcf", outfit: "#d94677" }} className="size-full" />
      </span>
      <h1 className="text-2xl font-bold text-primary">{stale ? "This page was out of date" : "Something went wrong"}</h1>
      <p className="max-w-md text-muted-foreground">
        {stale
          ? "Blossom was updated while this page was open. Reload to continue. You may need to submit the form again."
          : error.message.includes("Supabase is not configured")
            ? error.message
            : "Please try again. If it keeps happening, contact support."}
      </p>
      {error.digest && !stale && <p className="font-mono text-xs text-muted-foreground">Reference: {error.digest}</p>}
      <Button onClick={() => (stale ? window.location.reload() : reset())} className="h-11 rounded-full px-6">
        <RotateCcw /> {stale ? "Reload page" : "Try again"}
      </Button>
    </main>
  )
}
