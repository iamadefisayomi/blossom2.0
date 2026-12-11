import { build, BRAND } from "../layout.ts"

const ACCOUNT = `You're getting this because someone used this address at ${BRAND.name}.`

type Role = "parent" | "caregiver" | "employer_admin" | "ops_admin"

export const confirmEmail = (d: { name: string; url: string }) =>
  build({
    subject: "Confirm your email to join Blossom",
    preview: "One tap and your account is ready.",
    label: "Almost there",
    heading: "Welcome! Please confirm your email",
    name: d.name,
    paragraphs: ["Thanks for joining Blossom Child Minding. Confirm this is your email address and your account is ready to use."],
    button: { label: "Confirm my email", url: d.url },
    note: "If you didn't sign up, you can ignore this email and nothing will happen.",
    banner: true,
    reason: ACCOUNT,
  })

const FIRST_STEPS: Record<Role, { text: string; label: string }> = {
  parent: { text: "Start by setting your neighbourhood and adding your children. Then you can see verified caregivers close to you and build a Care Circle for snow days.", label: "Set up my family" },
  caregiver: { text: "Finish your profile, then upload your Vulnerable Sector Check and first aid certificate. Once our team has reviewed them, families near you can find and book you.", label: "Finish my profile" },
  employer_admin: { text: "Set up your company, choose how many backup care days to offer, and add your team by email.", label: "Set up my company" },
  ops_admin: { text: "Your account is ready.", label: "Open Blossom" },
}

export const welcome = (d: { name: string; role: Role; url: string }) =>
  build({
    subject: `Welcome to Blossom, ${d.name}`,
    preview: "Your account is ready. Here's where to start.",
    heading: "We're so glad you're here",
    name: d.name,
    paragraphs: ["Your account is ready.", FIRST_STEPS[d.role].text],
    button: { label: FIRST_STEPS[d.role].label, url: d.url },
    banner: true,
    reason: ACCOUNT,
  })

export const alreadyRegistered = (d: { name: string; signInUrl: string; resetUrl: string }) =>
  build({
    subject: "You already have a Blossom account",
    preview: "Sign in, or choose a new password.",
    heading: "You already have an account",
    name: d.name,
    paragraphs: ["Someone, probably you, just tried to sign up with this email address. It already has an account, so you can simply sign in."],
    button: { label: "Sign in", url: d.signInUrl },
    note: `Forgot your password? Choose a new one at ${d.resetUrl}. If this wasn't you, no action is needed.`,
    reason: ACCOUNT,
  })

export const resetPassword = (d: { name: string; url: string }) =>
  build({
    subject: "Choose a new Blossom password",
    preview: "This link works once and expires in an hour.",
    heading: "Reset your password",
    name: d.name,
    paragraphs: ["We received a request to reset your password. Use the button to choose a new one. The link works once and expires in an hour."],
    button: { label: "Choose a new password", url: d.url },
    note: "If you didn't ask for this, ignore this email. Your password stays the same.",
    reason: ACCOUNT,
  })

export const passwordChanged = (d: { name: string; when: string; resetUrl: string }) =>
  build({
    subject: "Your Blossom password was changed",
    preview: "If this was you, there's nothing to do.",
    label: "Security",
    heading: "Your password was changed",
    name: d.name,
    paragraphs: [`Your password was changed on ${d.when}. If that was you, there's nothing to do.`, "If it wasn't you, reset your password right away and reply to this email so we can help."],
    button: { label: "Reset my password", url: d.resetUrl },
    reason: "We always send this when a password changes.",
  })
