import { NextResponse } from "next/server"
import { randomUUID } from "node:crypto"
import { getCurrentUser } from "@/lib/auth"
import { bunnyUpload, isBunnyConfigured } from "@/lib/bunny"
import { fileUrl } from "@/lib/files"
import { rateLimit } from "@/lib/rate-limit"

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
}
const DOC_TYPES: Record<string, string> = { ...IMAGE_TYPES, "application/pdf": "pdf" }
const MAX_BYTES = 10 * 1024 * 1024

/** Check the file's first bytes really match the declared type (a renamed .html can't pose as a .jpg). */
function sniff(head: Uint8Array, type: string) {
  const at = (o: number, ...b: number[]) => b.every((x, i) => head[o + i] === x)
  const ascii = (o: number, s: string) => at(o, ...[...s].map((c) => c.charCodeAt(0)))
  switch (type) {
    case "image/jpeg":
      return at(0, 0xff, 0xd8, 0xff)
    case "image/png":
      return at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
    case "image/webp":
      return ascii(0, "RIFF") && ascii(8, "WEBP")
    case "image/heic":
      return ascii(4, "ftyp") && ["heic", "heix", "mif1", "msf1", "hevc"].some((b) => ascii(8, b))
    case "application/pdf":
      return ascii(0, "%PDF-")
    default:
      return false
  }
}

type Kind = "avatar" | "child_photo" | "session_photo" | "incident_photo" | "credential_doc" | "message_attachment"
const KINDS: Kind[] = ["avatar", "child_photo", "session_photo", "incident_photo", "credential_doc", "message_attachment"]

/**
 * Upload a file to Bunny Storage after checking the caller may attach it to
 * the record it belongs to. Returns the stored path and a URL to display it.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 })
  if (!isBunnyConfigured()) return NextResponse.json({ error: "File storage is not configured" }, { status: 503 })
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 64 * 1024)
    return NextResponse.json({ error: "Files must be under 10 MB" }, { status: 413 })
  const limited = await rateLimit("upload", 30, 10 * 60_000, user.id)
  if (!limited.ok) return NextResponse.json({ error: "Too many uploads. Try again shortly." }, { status: 429, headers: { "Retry-After": String(limited.retryAfter) } })

  const form = await request.formData()
  const file = form.get("file")
  const kind = String(form.get("kind") ?? "") as Kind
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 })
  if (!KINDS.includes(kind)) return NextResponse.json({ error: "Unknown upload kind" }, { status: 400 })
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Files must be under 10 MB" }, { status: 413 })
  const allowed = kind === "credential_doc" || kind === "message_attachment" ? DOC_TYPES : IMAGE_TYPES
  const ext = allowed[file.type]
  if (!ext) return NextResponse.json({ error: "Unsupported file type" }, { status: 415 })
  if (!sniff(new Uint8Array(await file.slice(0, 16).arrayBuffer()), file.type))
    return NextResponse.json({ error: "The file's contents don't match its type" }, { status: 415 })

  const { supabase, id: uid, profile } = user
  const link: { booking_id?: string; child_id?: string; conversation_id?: string } = {}
  const ref = (k: string) => {
    const v = form.get(k)
    return typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null
  }

  // Authorisation: reads go through RLS, so a row only comes back if the user may see it.
  if (kind === "child_photo") {
    const id = ref("child_id")
    const { data } = id ? await supabase.from("children").select("id").eq("id", id).eq("parent_id", uid).maybeSingle() : { data: null }
    if (!data) return NextResponse.json({ error: "Child not found" }, { status: 403 })
    link.child_id = id!
  } else if (kind === "session_photo" || kind === "incident_photo") {
    const id = ref("booking_id")
    const { data } = id
      ? await supabase.from("bookings").select("id, caregiver_id, status").eq("id", id).maybeSingle()
      : { data: null }
    if (!data || data.caregiver_id !== uid || data.status !== "active")
      return NextResponse.json({ error: "Only the caregiver can add photos during an active session" }, { status: 403 })
    link.booking_id = id!
  } else if (kind === "credential_doc") {
    if (profile.role !== "caregiver") return NextResponse.json({ error: "Caregivers only" }, { status: 403 })
  } else if (kind === "message_attachment") {
    const id = ref("conversation_id")
    const { data } = id ? await supabase.from("conversations").select("id").eq("id", id).maybeSingle() : { data: null }
    if (!data) return NextResponse.json({ error: "Conversation not found" }, { status: 403 })
    link.conversation_id = id!
  }

  const isPublic = kind === "avatar"
  const path = `${isPublic ? "public" : "private"}/${kind}/${uid}/${randomUUID()}.${ext}`
  await bunnyUpload(path, await file.arrayBuffer(), file.type)

  const { error } = await supabase.from("files").insert({
    owner_id: uid,
    kind,
    path,
    is_public: isPublic,
    content_type: file.type,
    size_bytes: file.size,
    ...link,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  return NextResponse.json({ path, url: fileUrl(path) })
}
