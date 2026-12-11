"use client"
import { useTransition } from "react"
import { Button } from "@/components/ui/button"
import { setEmployeeStatus } from "@/app/enterprise/actions"

export function StatusButton({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition()
  const suspend = status !== "suspended"
  return (
    <Button size="sm" variant={suspend ? "ghost" : "secondary"} disabled={pending} onClick={() => start(() => setEmployeeStatus(id, suspend ? "suspended" : "active"))}>
      {suspend ? "Suspend" : "Reactivate"}
    </Button>
  )
}
