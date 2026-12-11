"use client"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export function PrintButton({ label = "Print / save as PDF" }: { label?: string }) {
  return (
    <Button onClick={() => window.print()} className="no-print h-10 rounded-full px-5">
      <Printer /> {label}
    </Button>
  )
}
