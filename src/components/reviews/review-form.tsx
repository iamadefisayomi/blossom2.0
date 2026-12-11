"use client"
import { useActionState, useState } from "react"
import { Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { submitReview } from "@/app/(parent)/actions"
import { cn } from "@/lib/utils"

const WORDS = ["", "Poor", "Fair", "Good", "Great", "Wonderful"]

export function ReviewForm({ bookingId, name }: { bookingId: string; name: string }) {
  const [state, action, pending] = useActionState(submitReview, undefined)
  const [rating, setRating] = useState(0)
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="booking_id" value={bookingId} />
      <fieldset>
        <legend className="text-sm text-muted-foreground">How was your time with {name}?</legend>
        <div className="mt-2 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <label key={i} className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
              <input type="radio" name="rating" value={i} checked={rating === i} onChange={() => setRating(i)} required className="sr-only" />
              <Star aria-hidden className={cn("size-8 transition-colors", i <= rating ? "fill-sun text-sun" : "fill-secondary text-border")} />
              <span className="sr-only">{i} {i === 1 ? "star" : "stars"}</span>
            </label>
          ))}
          <span className="ml-2 text-sm font-semibold text-primary">{WORDS[rating]}</span>
        </div>
      </fieldset>
      <Textarea name="body" rows={3} maxLength={1500} aria-label="Your review" placeholder="What should other families know? (optional)" />
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Shown with your first name and last initial. Reviews can&apos;t be edited later.</p>
        <Button type="submit" disabled={pending || !rating} className="h-10 rounded-full px-5">{pending ? "Posting…" : "Post review"}</Button>
      </div>
    </form>
  )
}
