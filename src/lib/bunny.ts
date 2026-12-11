import "server-only"

/**
 * Bunny Storage. Files live in one storage zone:
 *   public/...   served straight from the pull-zone CDN (caregiver photos)
 *   private/...  never linked directly; streamed by /api/files after an
 *                access check (children, sessions, credential documents)
 * The storage API key never leaves the server.
 */
const ZONE = process.env.BUNNY_STORAGE_ZONE ?? ""
const KEY = process.env.BUNNY_STORAGE_API_KEY ?? ""
const REGION = (process.env.BUNNY_STORAGE_REGION ?? "").trim() // "" = Falkenstein, or ny, la, sg, syd, uk, se, br, jh
const CDN = (process.env.BUNNY_CDN_URL ?? "").replace(/\/$/, "")

const host = REGION ? `${REGION}.storage.bunnycdn.com` : "storage.bunnycdn.com"

export function isBunnyConfigured() {
  return Boolean(ZONE && KEY && CDN)
}

function storageUrl(path: string) {
  const clean = path.split("/").map(encodeURIComponent).join("/")
  return `https://${host}/${encodeURIComponent(ZONE)}/${clean}`
}

export async function bunnyUpload(path: string, body: ArrayBuffer, contentType: string) {
  if (!isBunnyConfigured()) throw new Error("Bunny storage is not configured (see .env.example)")
  const res = await fetch(storageUrl(path), {
    method: "PUT",
    headers: { AccessKey: KEY, "Content-Type": contentType || "application/octet-stream" },
    body,
  })
  if (!res.ok) throw new Error(`Bunny upload failed: ${res.status} ${await res.text().catch(() => "")}`)
}

export async function bunnyDownload(path: string) {
  if (!isBunnyConfigured()) throw new Error("Bunny storage is not configured")
  return fetch(storageUrl(path), { headers: { AccessKey: KEY }, cache: "no-store" })
}

export async function bunnyDelete(path: string) {
  if (!isBunnyConfigured()) return
  await fetch(storageUrl(path), { method: "DELETE", headers: { AccessKey: KEY } })
}

export function cdnUrl(path: string) {
  return `${CDN}/${path.split("/").map(encodeURIComponent).join("/")}`
}
