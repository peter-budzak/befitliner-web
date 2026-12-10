import assert from "node:assert/strict";
import fs from "node:fs";
const origin = "https://www.befitliner.com";
const base = process.env.SEO_BASE_URL || "http://127.0.0.1:3128";
const locales = ["en", "sk", "de", "es", "fr", "zh-Hans", "pl", "hu"];
const copy = JSON.parse(
  fs.readFileSync("messages/guides/articles.json", "utf8"),
);
const get = async (path) => {
  const response = await fetch(base + path);
  return { response, body: await response.text() };
};
const title = (body) =>
  body
    .match(/<title>(.*?)<\/title>/s)?.[1]
    .replaceAll("&amp;", "&")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"');
const h1 = (body) => (body.match(/<h1(?:\s|>)/g) || []).length;
const alternates = (body) =>
  (body.match(/<link[^>]*rel="alternate"[^>]*href[Ll]ang=/g) || []).length;
const index = await get("/sitemap.xml");
assert.equal(index.response.status, 200);
const urls = [...index.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
assert.equal(new Set(urls).size, urls.length, "sitemap URLs must be unique");
assert.ok(
  !urls.some((url) => url.endsWith("/members")),
  "redirected member aliases must be excluded",
);
const pages = await Promise.all(
  urls.map(async (url) => {
    assert.ok(url.startsWith(origin + "/"));
    const path = url.slice(origin.length);
    const { response, body } = await get(path);
    assert.equal(response.status, 200, path);
    assert.equal(response.redirected, false, path + " redirected");
    assert.ok(
      body.includes(`<link rel="canonical" href="${url}"`),
      path + " canonical",
    );
    assert.ok(
      !/<meta name="robots" content="noindex/.test(body),
      path + " noindex",
    );
    assert.equal(h1(body), 1, path + " must have a rendered h1");
    assert.ok(body.includes("application/ld+json"), path + " structured data");
    return { path, body };
  }),
);
for (const locale of locales) {
  const hub = pages.find((p) => p.path === `/${locale}/guides`);
  assert.ok(hub);
  assert.equal(alternates(hub.body), 9, locale + " hub language alternates");
  const features = pages.find((p) => p.path === `/${locale}/features`);
  assert.ok(
    features.body.includes(`href="/${locale}/guides"`),
    locale + " hub inbound link",
  );
  for (const slug of Object.keys(copy[locale])) {
    const path = `/${locale}/guides/${slug}`,
      page = pages.find((p) => p.path === path);
    assert.ok(page, path);
    assert.equal(title(page.body), copy[locale][slug].title, path + " title");
    assert.equal(
      alternates(page.body),
      9,
      path + " reciprocal locale variants",
    );
    assert.ok(
      page.body.includes(`href="/${locale}/features#feature-`),
      path + " product link",
    );
    assert.ok(hub.body.includes(`href="${path}"`), path + " hub inbound link");
    assert.ok(
      features.body.includes(`href="${path}"`),
      path + " feature inbound link",
    );
    assert.ok(
      page.body.includes(copy[locale][slug].publishedAt),
      path + " actual publication date",
    );
    assert.ok(page.body.includes("datePublished"), path + " Article date");
    assert.ok(page.body.includes("related-guides"), path + " related articles");
  }
}
for (const locale of ["en", "sk", "de", "es", "fr", "zh-Hans"]) {
  const page = pages.find((p) => p.path === `/${locale}/trainers`);
  assert.ok(page);
  assert.ok(
    title(page.body).includes("Fitliner"),
    locale + " trainer product title",
  );
  assert.ok(
    page.body.includes('aria-busy="true"'),
    "initial trainer intro remains safe before hydration",
  );
  const response = await fetch(base + `/${locale}/members`, {
    redirect: "manual",
  });
  assert.equal(response.status, 308);
  assert.equal(
    response.headers.get("location"),
    locale === "sk" ? "/sk/zacat" : `/${locale}/features`,
  );
  if (locale !== "sk") {
    const home = pages.find((p) => p.path === `/${locale}`);
    assert.ok(
      !home.body.includes('href="/sk/zacat"'),
      locale + " home must retain language",
    );
  }
}
for (const locale of ["en", "sk"]) {
  const page = pages.find(
    (p) => p.path === `/${locale}/guides/phone-gym-access`,
  );
  assert.equal(
    alternates(page.body),
    9,
    "gym guides advertise all eight actual translations",
  );
}
for (const locale of ["en", "sk"]) {
  const page = pages.find(p => p.path === `/${locale}/guides/health-report-timeline`);
  assert.equal(alternates(page.body), 3, "medical guide keeps only actual translations");
}
const unavailable = await get("/pl/guides/health-report-timeline");
assert.equal(
  unavailable.response.status,
  404,
  "untranslated medical guide must not silently fall back to English",
);
console.log(
  JSON.stringify(
    {
      canonicalPages: pages.length,
      catalogueArticles: locales.reduce((total, locale) => total + Object.keys(copy[locale]).length, 0),
      guideHubs: locales.length,
      trainerSsrPages: 6,
      memberAliasRedirects: 6,
      locales,
      allPassed: true,
    },
    null,
    2,
  ),
);
