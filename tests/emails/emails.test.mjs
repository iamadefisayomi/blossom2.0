import assert from "node:assert/strict"
import { test } from "node:test"
import { samples, templates } from "../../src/emails/index.ts"
import { BRAND } from "../../src/emails/layout.ts"
import { isRealAddress, sendEmail } from "../../src/emails/send.ts"

const all = Object.entries(samples())

test("every email is branded, complete and has a plain-text copy", () => {
  assert.ok(all.length >= 20)
  for (const [name, e] of all) {
    assert.ok(e.subject && e.subject.length <= 80, `${name}: subject is ${e.subject.length} long`)
    for (const part of [e.html, e.text]) {
      assert.ok(part.includes(BRAND.name), `${name}: no brand name`)
      assert.ok(!/undefined|null|NaN|\[object/.test(part), `${name}: unfilled value`)
    }
    assert.ok(e.html.includes("cid:logo"), `${name}: no logo`)
    const link = e.html.match(/href="(https:[^"]+)"/)?.[1].replaceAll("&amp;", "&")
    assert.ok(link && e.text.includes(link), `${name}: the text copy lacks the link`)
  }
})

test("names and notes can't inject markup or headers", () => {
  const e = templates.credentialReviewed({ name: "<img src=x onerror=alert(1)>", title: "First Aid\r\nBcc: someone@else.ca", approved: false, note: '"><script>x</script>', url: "https://example.com/a" })
  assert.ok(!e.html.includes("<img src=x") && !e.html.includes("<script>"))
  assert.ok(!/[\r\n]/.test(e.subject))
})

test("buttons only accept web addresses", () => {
  assert.throws(() => templates.resetPassword({ name: "A", url: "javascript:alert(1)" }))
})

test("demo and malformed addresses are never mailed", async () => {
  for (const a of ["sarah@example.com", "x@mail.example.org", "x@blossom.test", "x@a.invalid", "nope", "a@b.ca, c@d.ca", "a@b.ca\nBcc: c@d.ca"]) assert.equal(isRealAddress(a), false, a)
  for (const a of ["someone@gmail.com", "a.b+c@mail.shop.ca", "a@myexample.com"]) assert.equal(isRealAddress(a), true, a)
  assert.equal(await sendEmail("sarah@example.com", all[0][1]), false)
})
