import { build } from "../layout.ts"

const MONEY = "You're getting this because of a payment on your account."

export const paymentReceived = (d: { name: string; amount: string; what: string; reference: string; when: string; url: string }) =>
  build({
    subject: `Receipt: ${d.amount} for ${d.what}`,
    preview: "Thank you, your payment went through.",
    label: "Payment received",
    heading: "Thank you, you're paid up",
    name: d.name,
    paragraphs: ["Your payment went through. Keep this email for your records."],
    highlight: { label: "Paid", value: d.amount },
    details: [["For", d.what], ["Reference", d.reference], ["Date", d.when]],
    button: { label: "View receipt", url: d.url },
    reason: MONEY,
  })

export const paymentRefunded = (d: { name: string; amount: string; reference: string; url: string }) =>
  build({
    subject: `Refund on its way: ${d.amount}`,
    preview: "Banks usually take 5 to 10 business days.",
    heading: "Your refund is on its way",
    name: d.name,
    paragraphs: ["We've refunded your payment in full, to the card you used. Banks usually take 5 to 10 business days to show it."],
    highlight: { label: "Refunded", value: d.amount },
    details: [["Reference", d.reference]],
    button: { label: "See details", url: d.url },
    reason: MONEY,
  })

export const payoutSent = (d: { name: string; amount: string; fee: string; booking: string; url: string }) =>
  build({
    subject: `You've been paid ${d.amount}`,
    preview: "It's on its way to your bank.",
    label: "Payout",
    heading: "You've been paid",
    name: d.name,
    paragraphs: ["A family paid for your care and your share has been sent to your Stripe account, which deposits it in your bank."],
    highlight: { label: "Your share", value: d.amount },
    details: [["Booking", d.booking], ["Blossom fee", d.fee]],
    button: { label: "See my payouts", url: d.url },
    reason: MONEY,
  })

export const invoiceReady = (d: { name: string; company: string; number: string; amount: string; period: string; due: string; url: string }) =>
  build({
    subject: `Invoice ${d.number} for ${d.company}`,
    preview: `${d.amount}, due ${d.due}.`,
    label: "Invoice",
    heading: "Your invoice is ready",
    name: d.name,
    paragraphs: [`Here is the invoice for backup care used by ${d.company}'s team.`],
    highlight: { label: "Amount due", value: d.amount },
    details: [["Invoice", d.number], ["Period", d.period], ["Due", d.due]],
    button: { label: "View invoice", url: d.url },
    reason: "You're getting this because you manage your company's Blossom account.",
  })
