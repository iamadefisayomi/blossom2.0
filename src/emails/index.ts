/** Every email Blossom sends, plus made-up sample data for previews and tests. */
import * as account from "./templates/account.ts"
import * as care from "./templates/care.ts"
import * as money from "./templates/money.ts"

export const templates = { ...account, ...care, ...money }

export function samples(site = "https://example.com") {
  const when = "Monday, Dec 14, 8:30 a.m. to 4:30 p.m."
  const b = { code: "BL-1042", when, url: `${site}/bookings/sample` }
  return {
    "confirm-email": account.confirmEmail({ name: "Sarah", url: `${site}/auth/confirm?token_hash=sample&type=signup` }),
    "welcome-family": account.welcome({ name: "Sarah", role: "parent", url: `${site}/settings` }),
    "welcome-caregiver": account.welcome({ name: "Claire", role: "caregiver", url: `${site}/caregiver/profile` }),
    "welcome-employer": account.welcome({ name: "Elena", role: "employer_admin", url: `${site}/enterprise-setup` }),
    "already-registered": account.alreadyRegistered({ name: "Sarah", signInUrl: `${site}/login`, resetUrl: `${site}/forgot-password` }),
    "reset-password": account.resetPassword({ name: "Sarah", url: `${site}/auth/confirm?token_hash=sample&type=recovery` }),
    "password-changed": account.passwordChanged({ name: "Sarah", when: "Dec 12, 9:14 a.m.", resetUrl: `${site}/forgot-password` }),
    "booking-requested": care.bookingRequested({ ...b, name: "Claire", family: "Sarah J.", area: "Bible Hill", children: 2, worth: "$208.00" }),
    "booking-confirmed": care.bookingConfirmed({ ...b, name: "Sarah", caregiver: "Claire", emergency: false }),
    "booking-declined": care.bookingDeclined({ ...b, name: "Sarah", caregiver: "Claire", searchUrl: `${site}/discover` }),
    "booking-cancelled": care.bookingCancelled({ ...b, name: "Claire", family: "Sarah J." }),
    "emergency-alert": care.emergencyAlert({ name: "Claire", reasonForCare: "Snow day / closure", when, area: "Downtown Truro", children: 2, url: `${site}/caregiver` }),
    "emergency-confirmed": care.bookingConfirmed({ ...b, name: "Sarah", caregiver: "Claire", emergency: true }),
    "session-finished": care.sessionFinished({ ...b, name: "Sarah", caregiver: "Claire", hours: "8", due: "$15.00", employerShare: "$193.00", canPay: true }),
    "incident-minor": care.incidentReported({ name: "Sarah", caregiver: "Claire", severity: "minor", when: "11:20 a.m.", url: b.url }),
    "incident-major": care.incidentReported({ name: "Sarah", caregiver: "Claire", severity: "major", when: "11:20 a.m.", url: b.url }),
    "new-review": care.newReview({ name: "Claire", author: "Sarah J.", stars: 5, url: `${site}/caregiver` }),
    "document-approved": care.credentialReviewed({ name: "Claire", title: "Standard First Aid", approved: true, note: null, url: `${site}/caregiver/credentials` }),
    "document-rejected": care.credentialReviewed({ name: "Claire", title: "Standard First Aid", approved: false, note: "The expiry date is cut off in the photo.", url: `${site}/caregiver/credentials` }),
    "payment-received": money.paymentReceived({ name: "Sarah", amount: "$208.00", what: "childcare with Claire", reference: "BL-1042", when: "Dec 14, 2026", url: `${site}/payments` }),
    "payment-refunded": money.paymentRefunded({ name: "Sarah", amount: "$208.00", reference: "BL-1042", url: `${site}/payments` }),
    "payout-sent": money.payoutSent({ name: "Claire", amount: "$187.20", fee: "$20.80", booking: "BL-1042", url: `${site}/caregiver/payouts` }),
    "invoice-ready": money.invoiceReady({ name: "Elena", company: "Maplewood Technologies", number: "INV-202612-A1B2C3", amount: "$965.00", period: "Dec 1 to Dec 31, 2026", due: "Jan 30, 2027", url: `${site}/enterprise/invoices` }),
  }
}
