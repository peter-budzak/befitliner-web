import assert from "node:assert/strict";
import fs from "node:fs";
const origin = "https://www.befitliner.com";
const base = process.env.SEO_BASE_URL || "http://127.0.0.1:3128";
const locales = ["en", "sk", "de", "es", "fr", "zh-Hans", "pl", "hu"];
const slugs = ["workout-diary", "food-diary", "shared-training-diary"];
const copy = JSON.parse(
  fs.readFileSync("messages/guides/articles.json", "utf8"),
);
const gymGuides = JSON.parse(
  fs.readFileSync("messages/guides/gym-operations.json", "utf8"),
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
  for (const slug of slugs) {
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
    const example = copy[locale][slug].example;
    const calculator = copy[locale][slug].portionCalculator;
    if (calculator) {
      const rendered = page.body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
      assert.ok(rendered.includes('id="portion-calculator"'), path + " calculator anchor");
      assert.ok(rendered.includes(calculator.heading) && rendered.includes(calculator.formula), path + " visible formula");
      assert.ok(rendered.includes("242 kcal"), path + " initial portion calculation");
      assert.ok(hub.body.includes(`href="${path}#portion-calculator"`), path + " inbound calculator link");
    }
    const featureTarget = example ? `${path}#worked-example` : path;
    assert.ok(
      features.body.includes(`href="${featureTarget}"`),
      path + " feature inbound link",
    );
    if (example) {
      const rendered = page.body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
      assert.ok(rendered.includes('id="worked-example"'), path + " example anchor");
      assert.ok(rendered.includes("<table") && rendered.includes(example.caption), path + " rendered table");
      for (const row of example.rows) {
        assert.equal(row.length, example.columns.length, path + " table dimensions");
        for (const cell of row) assert.ok(rendered.includes(cell), path + " rendered cell");
      }
      assert.ok(hub.body.includes(`href="${featureTarget}"`), path + " hub example link");
      assert.ok(page.body.includes(`"dateModified":"${copy[locale][slug].modifiedAt}"`), path + " updated Article");
    }
    assert.ok(
      page.body.includes("2026-12-08"),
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
for (const locale of locales) {
  const gym = pages.find((page) => page.path === `/${locale}/gyms`);
  const features = pages.find((page) => page.path === `/${locale}/features`);
  const hub = pages.find((page) => page.path === `/${locale}/guides`);
  if (locale !== "hu") {
    const gymLanguage = locale === "pl" ? "sk" : locale;
    assert.ok(gym.body.includes(`href="https://skfitko.befitliner.com/${gymLanguage}"`), locale + " gym profile");
  }
  for (const slug of ["phone-gym-access", "gym-management-software-checklist"]) {
    const path = `/${locale}/guides/${slug}`;
    const guide = gymGuides[locale][slug];
    const page = pages.find((p) => p.path === path);
    assert.ok(page, path + " in sitemap");
    const html = page.body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    assert.equal(title(html), guide.title, path);
    assert.ok(hub.body.includes(`href="${path}"`), path + " directory link");
    if (gym) assert.ok(gym.body.includes(`href="${path}"`), path + " gym link");
    const destination = guide.example ? path + "#worked-example" : path;
    assert.ok(features.body.includes(`href="${destination}"`), path + " feature link");
    assert.ok(html.includes(`href="${guide.relatedProduct.href}"`), path + " product link");
    assert.equal(alternates(html), 9, path + " language count");
    for (const lang of [...locales, "x-default"]) {
      const target = lang === "x-default" ? "en" : lang;
      assert.ok(html.includes(`hrefLang="${lang}" href="${origin}/${target}/guides/${slug}"`), path + " alternate " + lang);
    }
    if (!guide.comparison) continue;
    assert.ok(html.includes('id="worked-example"') && html.includes("<table"), path + " rendered example");
    assert.ok(html.includes(`href="${path}/comparison.csv"`), path + " comparison download");
    const { response, body } = await get(path + "/comparison.csv");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /^text\/csv/);
    assert.equal(response.headers.get("x-robots-tag"), "noindex");
    const rows = body.split("\r\n");
    assert.equal(rows.length, guide.example.rows.length + 1);
    for (const label of guide.comparison.columns) assert.ok(rows[0].includes(label));
    for (const [i, row] of guide.example.rows.entries()) {
      assert.ok(rows[i + 1].endsWith(';"";""'), path + " empty columns for two offers");
      for (const cell of row) assert.ok(rows[i + 1].includes(cell.replaceAll('"', '""')), path + " CSV cell");
    }
  }
}
assert.equal((await get("/sk/guides/phone-gym-access/comparison.csv")).response.status, 404);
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
      newArticles: locales.length * slugs.length,
      gymGuides: locales.length * 2,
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
