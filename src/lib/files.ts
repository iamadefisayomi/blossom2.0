/** URL for a stored file path: public files from the CDN, private ones via the access-checked route. */
export function fileUrl(path: string | null | undefined) {
  if (!path) return undefined
  if (/^https?:\/\//.test(path)) return path
  if (path.startsWith("public/")) {
    const cdn = (process.env.NEXT_PUBLIC_BUNNY_CDN_URL ?? "").replace(/\/$/, "")
    return `${cdn}/${path}`
  }
  return `/api/files/${path}`
}
