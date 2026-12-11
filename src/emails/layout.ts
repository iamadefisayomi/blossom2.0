/**
 * The shared look of every email. Templates describe what to say; this file
 * turns that into HTML (tables and inline styles, which is what mail apps
 * support) and a plain-text copy. All text is escaped here, so names and notes
 * typed by users can't inject markup.
 */
export const BRAND = {
  name: "Blossom Child Minding",
  place: "Truro, Nova Scotia",
  green: "#183b32",
  coral: "#fe875d",
  mint: "#d6f3e4",
  cream: "#fbf9f5",
  ink: "#26312d",
  muted: "#68736f",
} as const

export type Email = { subject: string; html: string; text: string; /** Uses the kids banner picture. */ banner: boolean }

export type Content = {
  subject: string
  /** The grey line mail apps show after the subject. */
  preview: string
  /** Small label above the heading. */
  label?: string
  heading: string
  /** First name, for the greeting. */
  name?: string
  paragraphs: string[]
  /** A little table of facts: [label, value]. */
  details?: [string, string][]
  /** One big number or code to stand out. */
  highlight?: { label: string; value: string }
  button?: { label: string; url: string }
  /** Shown in smaller type under the button. */
  note?: string
  /** Show the playground picture (welcome-style emails). */
  banner?: boolean
  /** Urgent emails get a coral header. */
  urgent?: boolean
  /** Why the person is getting this. */
  reason: string
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
const FONT = "font-family:Poppins,'Segoe UI',Helvetica,Arial,sans-serif"

export function build(c: Content): Email {
  // "4:30 p.m." at the end of a sentence needs only one full stop.
  c = { ...c, preview: c.preview.replace(/\.m\.\./g, ".m."), paragraphs: c.paragraphs.map((x) => x.replace(/\.m\.\./g, ".m.")) }
  if (c.button && !/^https?:\/\//.test(c.button.url)) throw new Error("email buttons need a full web address")
  const p = (text: string, extra = "") => `<p style="margin:0 0 14px;${FONT};font-size:15px;line-height:1.65;color:${BRAND.ink};${extra}">${esc(text)}</p>`

  const details = c.details?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;background:${BRAND.cream};border-radius:16px">${c.details
        .map(
          ([k, v], i) =>
            `<tr><td style="padding:12px 18px;${i ? "border-top:1px solid #ece7dd;" : ""}${FONT};font-size:13px;color:${BRAND.muted};vertical-align:top;width:34%">${esc(k)}</td><td style="padding:12px 18px 12px 0;${i ? "border-top:1px solid #ece7dd;" : ""}${FONT};font-size:14px;font-weight:600;color:${BRAND.green}">${esc(v)}</td></tr>`,
        )
        .join("")}</table>`
    : ""

  const highlight = c.highlight
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;background:${BRAND.mint};border-radius:16px"><tr><td align="center" style="padding:20px"><div style="${FONT};font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#2f6f57">${esc(c.highlight.label)}</div><div style="${FONT};font-size:32px;line-height:1.3;font-weight:700;color:${BRAND.green}">${esc(c.highlight.value)}</div></td></tr></table>`
    : ""

  const button = c.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px"><tr><td bgcolor="${BRAND.green}" style="border-radius:999px"><a href="${esc(c.button.url)}" style="display:inline-block;padding:14px 30px;${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${esc(c.button.label)}</a></td></tr></table>`
    : ""

  const fallback = c.button
    ? `<p style="margin:18px 0 0;${FONT};font-size:12px;line-height:1.6;color:${BRAND.muted}">Button not working? Copy this address into your browser:<br><a href="${esc(c.button.url)}" style="color:#9a4a25;word-break:break-all">${esc(c.button.url)}</a></p>`
    : ""

  const html = `<!DOCTYPE html>
<html lang="en-CA">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(c.subject)}</title></head>
<body style="margin:0;padding:0;background:#eef6f1">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef6f1"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden">
<tr><td style="height:6px;line-height:6px;font-size:0;background:${c.urgent ? BRAND.coral : BRAND.green}">&nbsp;</td></tr>
<tr><td style="padding:24px 32px 18px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td><img src="cid:logo" width="40" height="40" alt="" style="display:block;border:0;border-radius:10px"></td>
<td style="padding-left:12px;${FONT};font-size:17px;font-weight:700;color:${BRAND.green}">${BRAND.name}</td>
</tr></table></td></tr>
${c.banner ? `<tr><td><img src="cid:banner" width="560" alt="Cartoon children playing outside" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ""}
<tr><td style="padding:${c.banner ? "28px" : "6px"} 32px 30px">
${c.label ? `<p style="margin:0 0 6px;${FONT};font-size:12px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:#a5502b">${esc(c.label)}</p>` : ""}
<h1 style="margin:0 0 16px;${FONT};font-size:24px;line-height:1.3;font-weight:700;color:${BRAND.green}">${esc(c.heading)}</h1>
${c.name ? p(`Hi ${c.name},`) : ""}
${c.paragraphs.map((x) => p(x)).join("\n")}
${highlight}${details}${button}
${c.note ? `<p style="margin:0;${FONT};font-size:13px;line-height:1.6;color:${BRAND.muted}">${esc(c.note)}</p>` : ""}
${fallback}
</td></tr>
<tr><td style="padding:22px 32px;background:${BRAND.cream};${FONT};font-size:12px;line-height:1.7;color:${BRAND.muted}">
With care from <b style="color:${BRAND.green}">${BRAND.name}</b>, ${BRAND.place}.<br>${esc(c.reason)} Questions? Just reply to this email.
</td></tr>
</table></td></tr></table>
</body></html>`

  const text = [
    c.heading,
    "",
    ...(c.name ? [`Hi ${c.name},`, ""] : []),
    ...c.paragraphs.flatMap((x) => [x, ""]),
    ...(c.highlight ? [`${c.highlight.label}: ${c.highlight.value}`, ""] : []),
    ...(c.details?.length ? [...c.details.map(([k, v]) => `${k}: ${v}`), ""] : []),
    ...(c.button ? [`${c.button.label}: ${c.button.url}`, ""] : []),
    ...(c.note ? [c.note, ""] : []),
    "--",
    `${BRAND.name}, ${BRAND.place}`,
    `${c.reason} Questions? Just reply to this email.`,
  ].join("\n")

  // Subjects are one line: a line break in a name must never reach the mail headers.
  return { subject: c.subject.replace(/\s+/g, " ").trim().slice(0, 150), html, text, banner: Boolean(c.banner) }
}
