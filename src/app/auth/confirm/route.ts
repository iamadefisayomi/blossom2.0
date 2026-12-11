import { NextResponse, type NextRequest } from "next/server"
import type { EmailOtpType } from "@supabase/supabase-js"
import { notifyWelcome } from "@/emails/notify"
import { createClient } from "@/lib/supabase/server"

/** Email confirmation / magic-link landing: exchanges the token for a session. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const token_hash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null
  const code = searchParams.get("code")
  const supabase = await createClient()

  let ok = false
  if (token_hash && type) {
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash })
    ok = !error
    if (type === "signup" && data.user) notifyWelcome(data.user.id)
  }
  else if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error

  const next = searchParams.get("next") ?? ""
  // Only same-site relative paths, so the link can't bounce users to another site.
  const safeNext = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : null
  const dest = !ok ? "/login?error=link" : type === "recovery" ? "/reset-password" : (safeNext ?? "/")
  return NextResponse.redirect(new URL(dest, request.url))
}
