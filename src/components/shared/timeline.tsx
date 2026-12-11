import { AlertTriangle, Baby, Camera, CheckCircle2, DoorOpen, LogOut, Moon, StickyNote, Trees, Utensils } from "lucide-react"
import { fileUrl } from "@/lib/files"
import { time } from "@/lib/format"
import type { SessionEvent } from "@/lib/types"
import { cn } from "@/lib/utils"

const ICON = {
  handoff: DoorOpen,
  meal: Utensils,
  nap: Moon,
  activity: Trees,
  milestone: Baby,
  incident: AlertTriangle,
  note: StickyNote,
  checkout: LogOut,
} as const

export function Timeline({ events, authorNames }: { events: SessionEvent[]; authorNames: Record<string, string> }) {
  if (!events.length) return <p className="text-sm text-muted-foreground">Updates appear here as the session goes on.</p>
  return (
    <ol className="relative space-y-6 before:absolute before:top-2 before:bottom-2 before:left-[11px] before:w-px before:bg-border">
      {events.map((e, i) => {
        const Icon = ICON[e.kind] ?? CheckCircle2
        const latest = i === events.length - 1 && e.kind !== "checkout"
        return (
          <li key={e.id} className="relative pl-9">
            <span
              className={cn(
                "absolute top-0.5 left-0 grid size-6 place-items-center rounded-full ring-4 ring-white",
                e.kind === "incident" ? "bg-destructive text-white" : latest ? "bg-coral text-white" : "bg-primary text-primary-foreground",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className={cn(latest && "rounded-xl bg-peach/40 p-3 -mt-2")}>
              <div className="flex items-baseline justify-between gap-3">
                <p className={cn("font-semibold", e.kind === "incident" ? "text-destructive" : latest ? "text-rust" : "text-primary")}>{e.title}</p>
                <span className="shrink-0 text-xs font-medium text-muted-foreground">{time(e.occurred_at)}</span>
              </div>
              {e.body && <p className="mt-1 text-[13px] leading-6 text-foreground/80">{e.body}</p>}
              {e.photo_path && (
                <figure className="relative mt-3 overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fileUrl(e.photo_path)} alt={e.title} className="max-h-80 w-full object-cover" />
                  <figcaption className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
                    <Camera className="size-3" /> Shared by {authorNames[e.author_id]?.split(" ")[0] ?? "caregiver"}
                  </figcaption>
                </figure>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
