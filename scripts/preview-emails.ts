/**
 * Writes every email, with sample data, to .test-output/emails/ so you can open
 * them in a browser. Nothing is sent.   npm run email:preview
 * Add --send-to-self to send a few of them to your own MAIL_USER inbox.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { samples } from "../src/emails/index.ts"
import { BANNER_PNG, LOGO_PNG } from "../src/emails/pictures.ts"
import { sendEmail } from "../src/emails/send.ts"

const dir = ".test-output/emails"
mkdirSync(dir, { recursive: true })
const all = samples()
const links: string[] = []
for (const [name, e] of Object.entries(all)) {
  const html = e.html.replace("cid:logo", `data:image/png;base64,${LOGO_PNG}`).replace("cid:banner", `data:image/png;base64,${BANNER_PNG}`)
  writeFileSync(`${dir}/${name}.html`, html)
  writeFileSync(`${dir}/${name}.txt`, e.text)
  links.push(`<li><a href="${name}.html">${name}</a>: ${e.subject.replace(/</g, "&lt;")}</li>`)
}
writeFileSync(`${dir}/index.html`, `<meta charset="utf-8"><title>Blossom emails</title><ul style="font:16px/2 sans-serif">${links.join("")}</ul>`)
console.log(`${links.length} emails written. Open ${dir}/index.html`)

if (process.argv.includes("--send-to-self")) {
  const me = process.env.MAIL_USER
  if (!me) throw new Error("MAIL_USER isn't set")
  for (const name of ["welcome-family", "booking-confirmed", "payment-received"] as const) console.log(name, (await sendEmail(me, all[name])) ? "sent" : "NOT sent")
  process.exit(0)
}
