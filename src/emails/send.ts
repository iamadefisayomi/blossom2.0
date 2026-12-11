/** The one place that hands email to Gmail. Server only. */
import nodemailer, { type Transporter } from "nodemailer"
import { BANNER_PNG, LOGO_PNG } from "./pictures.ts"
import { BRAND, type Email } from "./layout.ts"

let transport: Transporter | undefined

const user = () => process.env.MAIL_USER
/** Google shows app passwords in groups of four; the spaces aren't part of it. */
const password = () => process.env.MAIL_APP_PASSWORD?.replace(/\s/g, "")

export const isMailConfigured = () => Boolean(user() && password())

/** Reserved addresses (demo accounts) don't exist: mailing them only produces bounces. */
export const isRealAddress = (to: string) => !/@(?:[^@]*\.)?(?:example\.(?:com|org|net)|[^@]*\.(?:test|invalid|example|localhost))$/i.test(to) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)

/**
 * Sends one email. Returns whether Gmail accepted it; never throws, so a mail
 * problem can't break a booking or a payment.
 */
export async function sendEmail(to: string, email: Email): Promise<boolean> {
  if (!isMailConfigured()) {
    console.warn(`email not sent (MAIL_USER and MAIL_APP_PASSWORD aren't set): ${email.subject}`)
    return false
  }
  if (!isRealAddress(to)) return false
  transport ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    pool: true,
    maxConnections: 2,
    auth: { user: user(), pass: password() },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  })
  try {
    await transport.sendMail({
      from: { name: process.env.MAIL_FROM_NAME || BRAND.name, address: user()! },
      // An object, not a string, so the address can't smuggle in extra recipients.
      to: { name: "", address: to },
      subject: email.subject,
      text: email.text,
      html: email.html,
      headers: { "Auto-Submitted": "auto-generated" },
      attachments: [
        { filename: "blossom.png", cid: "logo", content: Buffer.from(LOGO_PNG, "base64"), contentType: "image/png", contentDisposition: "inline" },
        ...(email.banner ? [{ filename: "children.png", cid: "banner", content: Buffer.from(BANNER_PNG, "base64"), contentType: "image/png", contentDisposition: "inline" as const }] : []),
      ],
    })
    return true
  } catch (e) {
    // Log what failed, not who it was for.
    console.error(`email failed (${email.subject.split(":")[0]}):`, e instanceof Error ? e.message : e)
    return false
  }
}
