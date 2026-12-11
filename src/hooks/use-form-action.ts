"use client"
import { useState, useTransition } from "react"
import { toast } from "sonner"

type Result = { ok?: boolean; error?: string; message?: string } | undefined

/**
 * Runs a server action from a <form action>, toasts errors and calls onOk on
 * success, all inside the submit transition (no effects needed).
 */
export function useFormAction(action: (prev: unknown, fd: FormData) => Promise<Result>, onOk?: (r: Result) => void) {
  const [state, setState] = useState<Result>()
  const [pending, start] = useTransition()
  const formAction = (fd: FormData) =>
    start(async () => {
      const r = await action(undefined, fd)
      setState(r)
      if (r?.error) toast.error(r.error)
      if (r?.ok) onOk?.(r)
    })
  return [state, formAction, pending] as const
}
