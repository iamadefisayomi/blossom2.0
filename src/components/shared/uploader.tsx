"use client"
import { useRef, useState } from "react"
import { ImageUp, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

type Kind = "avatar" | "child_photo" | "session_photo" | "incident_photo" | "credential_doc" | "message_attachment"

/** Uploads to /api/upload (→ Bunny) and reports the stored path. */
export async function uploadFile(file: File, kind: Kind, refs: Record<string, string> = {}) {
  const fd = new FormData()
  fd.set("file", file)
  fd.set("kind", kind)
  Object.entries(refs).forEach(([k, v]) => fd.set(k, v))
  const res = await fetch("/api/upload", { method: "POST", body: fd })
  const json = (await res.json().catch(() => ({}))) as { path?: string; url?: string; error?: string }
  if (!res.ok || !json.path) throw new Error(json.error ?? "Upload failed")
  return { path: json.path, url: json.url! }
}

export function Uploader({
  kind,
  refs,
  name,
  defaultPath,
  previewUrl,
  accept = "image/jpeg,image/png,image/webp",
  label = "Upload photo",
  onUploaded,
}: {
  kind: Kind
  refs?: Record<string, string>
  /** when set, renders a hidden input carrying the stored path into the surrounding form */
  name?: string
  defaultPath?: string | null
  previewUrl?: string | null
  accept?: string
  label?: string
  onUploaded?: (r: { path: string; url: string }) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [path, setPath] = useState(defaultPath ?? "")
  const [preview, setPreview] = useState(previewUrl ?? "")
  const [busy, setBusy] = useState(false)
  const isImage = !accept.includes("pdf")

  return (
    <div className="flex items-center gap-3">
      {name && <input type="hidden" name={name} value={path} />}
      {isImage && preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="size-16 rounded-xl object-cover ring-1 ring-border" />
      )}
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          setBusy(true)
          try {
            const r = await uploadFile(file, kind, refs)
            setPath(r.path)
            setPreview(r.url)
            onUploaded?.(r)
            toast.success("Uploaded")
          } catch (err) {
            toast.error((err as Error).message)
          } finally {
            setBusy(false)
            e.target.value = ""
          }
        }}
      />
      <Button type="button" variant="secondary" className="h-10 rounded-full px-4" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Loader2 className="animate-spin" /> : <ImageUp />} {busy ? "Uploading…" : label}
      </Button>
      {!isImage && path && <span className="text-xs text-muted-foreground">File attached</span>}
    </div>
  )
}
