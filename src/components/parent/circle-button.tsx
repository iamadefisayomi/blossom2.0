"use client"
import { useTransition } from "react"
import { UserPlus, UserCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { addToCircle } from "@/app/(parent)/actions"

export function CircleButton({ caregiverId, inCircle, tier = 1, label }: { caregiverId: string; inCircle: boolean; tier?: 1 | 2 | 3; label?: string }) {
  const [pending, start] = useTransition()
  if (inCircle)
    return (
      <Button variant="secondary" className="h-10 rounded-full px-4" disabled>
        <UserCheck /> In your circle
      </Button>
    )
  return (
    <Button
      variant="secondary"
      className="h-10 rounded-full px-4"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await addToCircle(caregiverId, tier)
          if (res?.error) toast.error(res.error)
          else toast.success("Added to your Care Circle")
        })
      }
    >
      <UserPlus /> {label ?? "Add to circle"}
    </Button>
  )
}
