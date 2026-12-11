import { NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { loadVoucherDossier } from "@/lib/voucher"

export async function GET(_req: Request, ctx: RouteContext<"/api/enterprise/vouchers/[id]/jsonld">) {
  const user = await getCurrentUser()
  if (!user || user.profile.role !== "employer_admin" || !user.profile.employer_id) return new NextResponse("Forbidden", { status: 403 })
  const { id } = await ctx.params
  const d = await loadVoucherDossier(user.supabase, id, user.profile.employer_id)
  if (!d) return new NextResponse("Not found", { status: 404 })
  return new NextResponse(JSON.stringify(d.packet, null, 2), {
    headers: {
      "Content-Type": "application/ld+json",
      "Content-Disposition": `attachment; filename="voucher-${d.voucher.code}.jsonld"`,
    },
  })
}
