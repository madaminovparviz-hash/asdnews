// HTTP smoke checks against the local or explicitly specified Preview build.
// Only harmless GET requests; no admin or form mutations.
import assert from "node:assert/strict";
const base = new URL(process.env.TEST_URL ?? "http://127.0.0.1:3000");
const publicPaths = ["", "/about", "/schedule", "/news", "/onevoice", "/faq", "/prayer", "/dreams", "/contact"];
const canonicalOrigin = "https://www.asdtj.org";
const langHtml = { ru: "ru", tj: "tg" };
const get = (path, options) => fetch(new URL(path, base), { redirect: "manual", signal: AbortSignal.timeout(18000), ...options });
const htmlAttr = (tag, key) => tag.match(new RegExp(`(?:^|\\s)${key}="([^"]*)"`, "i"))?.[1];
for (const [locale, htmlLanguage] of Object.entries(langHtml)) {
  for (const id of publicPaths) {
    const path = `/${locale}${id}`;
    const response = await get(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.equal(htmlAttr(html.match(/<html\b[^>]*>/i)?.[0] ?? "", "lang"), htmlLanguage, path);
    assert.equal((html.match(/<h1[\s>]/gi) ?? []).length, 1, path);
    const links = html.match(/<link\b[^>]*>/gi) ?? [];
    assert.equal(htmlAttr(links.find((tag) => htmlAttr(tag, "rel") === "canonical") ?? "", "href"), canonicalOrigin + path, path);
    for (const [other, otherLanguage] of Object.entries(langHtml)) {
      assert.ok(links.some((tag) => htmlAttr(tag, "hrefLang") === otherLanguage && htmlAttr(tag, "href") === `${canonicalOrigin}/${other}${id}`), path + " missing " + otherLanguage);
    }
  }
}
const language = await get("/", { headers: { "Accept-Language": "ru, tg;q=0.1" } });
assert.equal(language.status, 307);
assert.equal(new URL(language.headers.get("location"), base).pathname, "/ru");
const sitemap = await get("/sitemap.xml");
assert.equal(sitemap.status, 200);
const xml = await sitemap.text();
for (const locale of Object.keys(langHtml)) {
  for (const id of publicPaths) assert.ok(xml.includes(`<loc>${canonicalOrigin}/${locale}${id}</loc>`));
}
const robots = await get("/robots.txt");
assert.equal(robots.status, 200);
assert.match(await robots.text(), /Disallow:\s*\/admin/);
const health = await get("/api/health");
assert.equal(health.status, 200);
const body = await health.json();
assert.equal(body.ok, true);
if (process.env.EXPECT_PUBLIC_ONLY === "1") assert.equal(body.status, "public-only");
console.log("Public smoke: 18 locale pages, canonical and hreflang, language priority, sitemap, robots and health passed.");
