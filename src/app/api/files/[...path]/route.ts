import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { bunnyDownload, cdnUrl } from "@/lib/bunny"

/**
 * Streams a private file from Bunny. The `files` row is read with the
 * caller's session, so row-level security decides access (owner, booking
 * party, active passport holder, conversation member, or ops for documents).
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...path]">) {
  const user = await getCurrentUser()
  if (!user) return new NextResponse("Unauthorized", { status: 401 })
  const { path: parts } = await ctx.params
  const path = parts.map(decodeURIComponent).join("/")
  if (path.includes("..")) return new NextResponse("Bad path", { status: 400 })

  const { data: file } = await user.supabase
    .from("files")
    .select("path, is_public, content_type")
    .eq("path", path)
    .maybeSingle()
  if (!file) return new NextResponse("Not found", { status: 404 })
  if (file.is_public) return NextResponse.redirect(cdnUrl(file.path))

  const upstream = await bunnyDownload(file.path)
  if (!upstream.ok || !upstream.body) return new NextResponse("Not found", { status: 404 })
  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": file.content_type ?? "application/octet-stream",
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      // Even if a file slipped through, it can't run scripts or be framed elsewhere.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  })
}
