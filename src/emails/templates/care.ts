/**
 * Emails about bookings and sessions. They deliberately leave out children's
 * names, allergies and street addresses: email isn't private enough for those.
 */
import { build } from "../layout.ts"

const BOOKING = "You're getting this because of a booking on your account."
type Booking = { code: string; when: string; url: string }

export const bookingRequested = (d: Booking & { name: string; family: string; area: string; children: number; worth: string }) =>
  build({
    subject: `New booking request from ${d.family}`,
    preview: `${d.when}. Accept or decline in the app.`,
    label: "New request",
    heading: `${d.family} would like to book you`,
    name: d.name,
    paragraphs: ["You have a new booking request. Please answer soon so the family can plan."],
    details: [["When", d.when], ["Area", d.area], ["Children", String(d.children)], ["Worth", d.worth], ["Booking", d.code]],
    button: { label: "Accept or decline", url: d.url },
    note: "You'll see the exact address once you accept.",
    reason: BOOKING,
  })

export const bookingConfirmed = (d: Booking & { name: string; caregiver: string; emergency: boolean }) =>
  build({
    subject: d.emergency ? `Help is on the way: ${d.caregiver} said yes` : `${d.caregiver} confirmed your booking`,
    preview: d.when,
    label: d.emergency ? "Emergency care confirmed" : "Booking confirmed",
    heading: d.emergency ? "Help is on the way" : "You're all set",
    name: d.name,
    paragraphs: [`${d.caregiver} will be with you on ${d.when}.`, "At the door, give them the 4-digit PIN on your booking page. It starts the session and unlocks the Child Passport."],
    details: [["Caregiver", d.caregiver], ["When", d.when], ["Booking", d.code]],
    button: { label: "See my booking and PIN", url: d.url },
    note: "Never send the PIN by email or text before they arrive.",
    reason: BOOKING,
  })

export const bookingDeclined = (d: Booking & { name: string; caregiver: string; searchUrl: string }) =>
  build({
    subject: `${d.caregiver} can't make your booking`,
    preview: "Here's how to find someone else.",
    heading: "Let's find someone else",
    name: d.name,
    paragraphs: [`Unfortunately ${d.caregiver} isn't available for ${d.when}. You haven't been charged.`, "Other verified caregivers near you may be free. If it's urgent, use Emergency care and we'll ask several at once."],
    button: { label: "Find another caregiver", url: d.searchUrl },
    reason: BOOKING,
  })

export const bookingCancelled = (d: Booking & { name: string; family: string }) =>
  build({
    subject: `Cancelled: ${d.family}, ${d.when}`,
    preview: "That time is free again.",
    heading: "A booking was cancelled",
    name: d.name,
    paragraphs: [`${d.family} cancelled their booking for ${d.when}. That time is free again, so you can accept other requests.`],
    details: [["Booking", d.code]],
    button: { label: "See my schedule", url: d.url },
    reason: BOOKING,
  })

export const emergencyAlert = (d: { name: string; reasonForCare: string; when: string; area: string; children: number; url: string }) =>
  build({
    subject: `Urgent: care needed near ${d.area}`,
    preview: `${d.when}. First to accept gets it.`,
    label: "Emergency request",
    heading: "A family needs help soon",
    name: d.name,
    paragraphs: ["Can you help? The first caregiver to accept is booked, at your usual rate."],
    details: [["Why", d.reasonForCare], ["When", d.when], ["Area", d.area], ["Children", String(d.children)]],
    button: { label: "See the request", url: d.url },
    note: "Can't make it? Please decline in the app so we can ask the next person.",
    urgent: true,
    reason: "You're getting this because you're marked as available. You can pause requests in your profile.",
  })

export const sessionFinished = (d: Booking & { name: string; caregiver: string; hours: string; due: string | null; employerShare: string | null; canPay: boolean }) =>
  build({
    subject: `Your session with ${d.caregiver} is complete`,
    preview: d.due ? `Your share is ${d.due}.` : "Nothing to pay.",
    heading: "That's a wrap for today",
    name: d.name,
    paragraphs: [
      `${d.caregiver} has checked out. The notes from the day are on your booking page.`,
      d.due ? (d.canPay ? "You can pay securely by card from the same page." : "Online payment isn't switched on yet, so please pay your caregiver directly.") : "There's nothing for you to pay.",
    ],
    ...(d.due ? { highlight: { label: "To pay", value: d.due } } : {}),
    details: [["When", d.when], ["Hours", d.hours], ...(d.employerShare ? [["Covered by your employer", d.employerShare] as [string, string]] : []), ["Booking", d.code]],
    button: { label: d.due && d.canPay ? "Review and pay" : "See the session", url: d.url },
    note: `A short review helps other families, and means a lot to ${d.caregiver}.`,
    reason: BOOKING,
  })

export const incidentReported = (d: { name: string; caregiver: string; severity: string; when: string; url: string }) =>
  build({
    subject: d.severity === "minor" ? "A note about today's session" : "Important: please check your Blossom booking",
    preview: `${d.caregiver} logged a ${d.severity} incident.`,
    label: `${d.severity} incident`,
    heading: "Your caregiver logged an incident",
    name: d.name,
    paragraphs: [`${d.caregiver} logged a ${d.severity} incident at ${d.when}. The details, including any first aid given, are on your booking page.`, ...(d.severity === "minor" ? [] : ["Please read it now, and call your caregiver from the booking page if you haven't spoken yet."])],
    button: { label: "Read the report", url: d.url },
    note: "For your child's privacy, we don't put the details in this email.",
    urgent: d.severity !== "minor",
    reason: BOOKING,
  })

export const newReview = (d: { name: string; author: string; stars: number; url: string }) =>
  build({
    subject: `${d.author} left you a ${d.stars}-star review`,
    preview: "It's now on your profile.",
    heading: "You have a new review",
    name: d.name,
    paragraphs: [`${d.author} reviewed a recent session. Families see your reviews when they choose a caregiver.`],
    highlight: { label: "Rating", value: `${"★".repeat(d.stars)}${"☆".repeat(5 - d.stars)}` },
    button: { label: "Open Blossom", url: d.url },
    reason: BOOKING,
  })

export const credentialReviewed = (d: { name: string; title: string; approved: boolean; note: string | null; url: string }) =>
  build({
    subject: d.approved ? `Approved: ${d.title}` : `Please check your document: ${d.title}`,
    preview: d.approved ? "It now shows on your profile." : "We couldn't accept it as it is.",
    label: "Verification",
    heading: d.approved ? "Your document is approved" : "We need another look",
    name: d.name,
    paragraphs: d.approved
      ? [`Good news: our team approved your ${d.title}.`, "Families can find you once both your Vulnerable Sector Check and your first aid or CPR certificate are approved."]
      : [`Our team couldn't accept your ${d.title} yet. Please upload a new copy.`, ...(d.note ? [`What we noticed: ${d.note}`] : [])],
    button: { label: "See my documents", url: d.url },
    reason: "You're getting this because you uploaded a document for review.",
  })
