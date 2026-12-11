import { mkdirSync, existsSync } from "node:fs"
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test"

const PASSWORD = process.env.SEED_PASSWORD ?? "Blossom-demo-2026"
const OUT = ".test-output"
const SHOTS = process.env.SHOTS ? `${OUT}/shots` : null

const ROLES = {
  visitor: { email: null, start: ["/", "/login", "/signup", "/forgot-password", "/pricing", "/areas", "/legal/terms"], own: /^\/(?!api|auth)/ },
  parent: { email: "sarah.parent@example.com", start: ["/home", "/settings", "/payments"], own: /^\/(home|discover|caregivers|bookings|circle|emergency|passport|messages|tax|payments|settings)/ },
  caregiver: { email: "claire@example.com", start: ["/caregiver", "/caregiver/payouts"], own: /^\/caregiver(\/|$)/ },
  employer: { email: "elena.hr@example.com", start: ["/enterprise"], own: /^\/enterprise/ },
  ops: { email: "ops@example.com", start: ["/ops", "/ops/payments"], own: /^\/ops/ },
} as const

/** Detail pages such as /bookings/<uuid> share one template: visit a few of each. */
const SAMPLES_PER_TEMPLATE = 3
const template = (path: string) => path.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "[id]")

async function contextFor(browser: Browser, role: keyof typeof ROLES, baseURL: string): Promise<BrowserContext> {
  const { email, start } = ROLES[role]
  if (!email) return browser.newContext({ baseURL })
  mkdirSync(`${OUT}/auth`, { recursive: true })
  const state = `${OUT}/auth/${role}-${new URL(baseURL).port}.json`
  if (existsSync(state)) {
    const ctx = await browser.newContext({ baseURL, storageState: state })
    const r = await ctx.request.get(start[0], { maxRedirects: 0 })
    if (r.status() === 200) return ctx
    await ctx.close()
  }
  const ctx = await browser.newContext({ baseURL })
  const page = await ctx.newPage()
  await page.goto("/login")
  await page.fill("input[name=email]", email)
  await page.fill("input[name=password]", PASSWORD)
  await page.click("button[type=submit]")
  await page.waitForURL((u) => u.pathname !== "/login", { timeout: 60_000 })
  await ctx.storageState({ path: state })
  await page.close()
  return ctx
}

async function check(page: Page, path: string) {
  const problems: string[] = []
  const onConsole = (m: { type(): string; text(): string }) => {
    if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 300)}`)
  }
  const onError = (e: Error) => problems.push(`exception: ${e.message.slice(0, 300)}`)
  const onResponse = (r: { status(): number; url(): string }) => {
    if (r.status() >= 400 && r.url().startsWith("http://localhost")) problems.push(`${r.status()} ${r.url()}`)
  }
  page.on("console", onConsole)
  page.on("pageerror", onError)
  page.on("response", onResponse)
  const t0 = Date.now()
  const res = await page.goto(path, { waitUntil: "load" })
  const ms = Date.now() - t0
  await page.locator("h1").first().waitFor({ timeout: 8_000 }).catch(() => problems.push("no h1"))
  await page.waitForTimeout(400)
  if (!res || res.status() >= 400) problems.push(`status ${res?.status()}`)
  if (/something went wrong/i.test((await page.locator("h1").first().textContent({ timeout: 1000 }).catch(() => "")) ?? "")) problems.push("error page shown")
  const title = await page.title()
  if (!title || title === "Blossom Child Care") problems.push(`default title "${title}"`)

  // Accessible names on links, buttons and fields.
  const unnamed = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("main a, main button, main input:not([type=hidden]), main select, main textarea")]
      .filter((el) => el.checkVisibility() && !el.closest("[aria-hidden=true]"))
      .filter((el) => {
        const labels = (el as HTMLInputElement).labels
        return !(el.innerText?.trim() || el.textContent?.trim() || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.title || labels?.length || el.querySelector("img[alt]:not([alt=''])"))
      })
      .map((el) => el.outerHTML.slice(0, 140)),
  )
  unnamed.forEach((u) => problems.push(`no accessible name: ${u}`))

  const name = template(path).replace(/[^a-z0-9[\]]+/gi, "_")
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })

  // Phones: nothing may push the page sideways.
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 375, height: 780 })
  await page.waitForTimeout(250)
  const over = await page.evaluate(() => {
    const w = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth <= w + 1) return null
    const el = [...document.querySelectorAll<HTMLElement>("body *")].filter((e) => e.getBoundingClientRect().right > w + 1).pop()
    return `${document.documentElement.scrollWidth}px wide: ${el?.outerHTML.slice(0, 140)}`
  })
  if (over) problems.push(`mobile overflow ${over}`)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.mobile.png`, fullPage: true })
  await page.setViewportSize(size)

  page.off("console", onConsole)
  page.off("pageerror", onError)
  page.off("response", onResponse)
  const links = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>("a[href]")].map((a) => a.href))
  return { problems: [...new Set(problems)], ms, links }
}

for (const role of Object.keys(ROLES) as (keyof typeof ROLES)[]) {
  test(`every ${role} page loads cleanly`, async ({ browser, baseURL }) => {
    const ctx = await contextFor(browser, role, baseURL!)
    const page = await ctx.newPage()
    const queue: string[] = [...ROLES[role].start]
    const seen = new Set<string>(queue)
    const perTemplate = new Map<string, number>()
    const failures: string[] = []
    while (queue.length) {
      const path = queue.shift()!
      const t = template(path)
      const n = perTemplate.get(t) ?? 0
      if (n >= SAMPLES_PER_TEMPLATE) continue
      perTemplate.set(t, n + 1)
      const r = await check(page, path).catch((e: Error) => ({ problems: [`could not open: ${e.message.split("\n")[0]}`], ms: -1, links: [] as string[] }))
      console.log(`${role.padEnd(9)} ${String(r.ms).padStart(5)}ms ${path}${r.problems.length ? `  ✗ ${r.problems.length}` : ""}`)
      r.problems.forEach((p) => failures.push(`${path}: ${p}`))
      for (const href of r.links) {
        const u = new URL(href)
        if (u.origin !== baseURL || !ROLES[role].own.test(u.pathname) || seen.has(u.pathname)) continue
        seen.add(u.pathname)
        queue.push(u.pathname)
      }
    }
    await ctx.close()
    expect(failures, failures.join("\n")).toEqual([])
  })
}
