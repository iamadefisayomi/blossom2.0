import { MessageSquareHeart, Star } from "lucide-react"
import { EmptyState, PersonAvatar } from "@/components/blossom/ui"
import { date } from "@/lib/format"
import type { Review } from "@/lib/types"
import { cn } from "@/lib/utils"

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={cn("size-4", i <= Math.round(value) ? "fill-sun text-sun" : "fill-border text-border")} />
      ))}
    </span>
  )
}

export function ReviewList({ reviews, empty }: { reviews: Review[]; empty: string }) {
  if (!reviews.length) return <EmptyState icon={<MessageSquareHeart />} title="No written reviews yet">{empty}</EmptyState>
  return (
    <ul className="space-y-4">
      {reviews.map((r) => (
        <li key={r.id} className="flex gap-3 rounded-2xl bg-muted/70 p-4">
          <PersonAvatar name={r.author_name || "Parent"} className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="font-semibold text-primary">{r.author_name || "A parent"}</span>
              <span className="text-xs text-muted-foreground">{date(r.created_at)}</span>
            </p>
            <Stars value={r.rating} className="mt-0.5" />
            {r.body && <p className="mt-2 text-sm leading-relaxed break-words text-foreground/85">{r.body}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}
