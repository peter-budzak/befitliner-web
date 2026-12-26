// Exercise the actual server component with isolated data. No DB credentials or network.
const ts = require("typescript"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  React = require("react"),
  { renderToStaticMarkup } = require("react-dom/server");
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.invalid";
let site, stats;
let promotion = { title: "Promotion", description: "Hello" };
const gym = {
  id: "abc",
  slug: "test",
  name: "Test Gym",
  address: "Spišská Belá",
  public_video_url: "https://youtu.be/12345678901",
  contact_phone: "+421000000000",
};
let custom=false;
const deps = {
  "next/headers": {headers: async () => new Headers(custom?{host:"example.sk","x-fitliner-domain-slug":"test"}:{})},
  "next/cache": { unstable_cache: (fn) => fn },
  "next/image": {
    default: ({ src, alt }) => React.createElement("img", { src, alt }),
  },
  [path.resolve("lib/supabase")]: {
    supabase: {
      rpc(key) {
        return {
          maybeSingle: () => ({ data: key.includes("stats") ? stats : gym }),
          data:
            key === "get_public_gym_by_slug" ? [gym] : key === "get_gym_site"
              ? site
              : [promotion],
        };
      },
    },
  },
};
function load(file) {
  if (file in deps) return deps[file];
  if (file.endsWith(".css")) return {};
  if (!path.isAbsolute(file)) return require(file);
  const source = fs.readFileSync(
    file + (fs.existsSync(file + ".tsx") ? ".tsx" : ".ts"),
    "utf8",
  );
  const code = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const out = {};
  new Function("require", "exports", code)(
    (id) =>
      load(
        id.startsWith("@/")
          ? path.resolve(id.slice(2))
          : id.startsWith(".")
            ? path.resolve(path.dirname(file), id)
            : id,
      ),
    out,
  );
  return (deps[file] = out);
}
const base = path.resolve("app/g/[slug]/[locale]");
const { default: Page, generateMetadata } = load(base + "/page");
const { model, messages } = load(base + "/site");
async function render(locale) {
  const props = { params: Promise.resolve({ slug: "test", locale }) };
  const meta=await generateMetadata(props)
  assert.ok(meta.title.absolute.includes(gym.name))
  assert.equal(meta.alternates.canonical,'https://test.befitliner.com/'+locale)
  assert.equal(Object.keys(meta.alternates.languages).length,7)
  const image = meta.openGraph.images[0];
  if (site?.content.cover) {
    assert.equal(image.url, 'https://example.invalid/storage/v1/object/public/gym-site/abc/' + site.content.cover);
    assert.equal(image.width, undefined);
  } else {
    assert.ok(image.url.includes('/gym-card/test/'+locale+'?v='));
    assert.equal(image.width, 1200);
  }
  assert.equal(meta.twitter.images[0].url, image.url);
  assert.equal(meta.twitter.card,'summary_large_image')
  return renderToStaticMarkup(await Page(props));
}
async function main() {
  const {GET}=load(path.resolve("app/gym-card/[slug]/[locale]/route"))
  const card=await GET(null,{params:Promise.resolve({slug:"test",locale:"sk"})})
  const buf=Buffer.from(await card.arrayBuffer())
  assert.equal(buf.readUInt32BE(16),1200)
  assert.equal(buf.readUInt32BE(20),630)
  custom=true
  const meta=await generateMetadata({params:Promise.resolve({slug:'test',locale:'sk'})})
  assert.equal(meta.alternates.canonical,'https://example.sk/sk')
  assert.equal(meta.alternates.languages.de,'https://example.sk/de')
  assert.ok(meta.openGraph.images[0].url.startsWith('https://example.sk/gym-card/test/sk'))
  const promo=await load(base+"/akcia/page").generateMetadata({params:Promise.resolve({slug:"test",locale:"sk"})})
  assert.equal(promo.alternates.canonical,"https://example.sk/akcia")
  assert.ok(promo.openGraph.images[0].url.startsWith("https://example.sk/gym-card/test/sk?"))
  assert.equal(promo.title.absolute,"Promotion | Test Gym")
  custom=false
  site = {content: {cover: '1234567890123.png', photos: ['1234567890124.jpg']}};
  const props = {params: Promise.resolve({slug:'test',locale:'sk'})};
  const offer = await load(base+"/akcia/page").generateMetadata(props);
  assert.equal(offer.openGraph.images[0].url, 'https://example.invalid/storage/v1/object/public/gym-site/abc/1234567890123.png');
  assert.equal(offer.twitter.images[0], offer.openGraph.images[0].url);
  site.content.cover = '../other.jpg';
  assert.ok((await generateMetadata(props)).openGraph.images[0].url.includes('/gym-card/'));
  site = undefined;
  const empty = await render("sk");
  assert.ok(
    empty.includes('href="#gym-top"') &&
      empty.includes('href="/g/test/sk/rules"') &&
      !empty.includes("Máte vlastné fitko") &&
      !empty.includes("utm_source=gym_site"),
  );
  assert.equal(
    model(
      { content: { photos: Array(11).fill("1234567890123.jpg") } },
      "abc",
      "sk",
    ).photos.length,
    10,
  );
  assert.ok(
    !empty.includes('id="prices"') &&
      !empty.includes('id="gallery"') &&
      !empty.includes('id="stats"'),
  );
  assert.ok(
    empty.includes("Promotion") && empty.includes("youtube.com/embed/"),
  );
  stats = { current_users_count: 12, reviews_count: 9, reviews_avg: 5 };
  site = {
    content: {
      cover: "1234567890123.jpg",
      photos: ["1234567890123.jpg", "../bad"],
      order: ["prices", "prices", "stats"],
      always: true,
      tagline: "Default",
      sk: { tagline: "Trénuj" },
      buy: "javascript:bad",
      faq: [{ question: "A", answer: "B" }],
      features: ["Wi-Fi"],
    },
    products: [{ name: "Day", currency: "EUR", id: "p", price_minor: 600 }],
    reviews: [{ rating: 5, body: "Review" }],
  };
  for (const locale of Object.keys(messages)) {
    const html = await render(locale);
    assert.equal(html.match(/id="prices"/g).length, 1);
    assert.ok(html.indexOf('id="prices"') < html.indexOf('id="stats"'));
    assert.ok(
      html.includes("/permanentky") &&
        html.includes("Review") &&
        html.includes(locale === "sk" ? "Trénuj" : "Default"),
    );
    assert.ok(!html.includes("javascript:bad") && !html.includes("../bad"));
  }
  site.content.hidden = ["prices", "reviews", "stats", "first", "gallery"];
  const hidden = await render("en");
  assert.ok(
    !hidden.includes('id="prices"') &&
      !hidden.includes("aggregateRating") &&
      !hidden.includes('id="first"'),
  );
  site = {
    content: {
      manual: [
        {
          name: "Annual",
          amount: "315,00",
          currency: "EUR",
          badge: "9 + 3",
          url: "https://example.org/buy",
        },
        { name: "Visit", amount: "6", currency: "EUR" },
      ],
    },
  };
  const manual = await render("sk");
  assert.ok(
    manual.includes("315") &&
      manual.includes("https://example.org/buy") &&
      !manual.includes("/permanentky") &&
      manual.includes('aria-haspopup="dialog"') &&
      manual.includes("Stiahni si aplikáciu Fitliner") &&
      manual.includes("V aplikácii vyhľadaj") &&
      manual.includes("Zaplať vstup") &&
      !manual.includes('class="outline" href="#contact"'),
  );
  site.content.cover = "1234567890123.jpg";
  site.trainers = [
    { name: "Ján Test", slug: "jan-test", bio: "Silový tréning" },
    { name: "Invalid", slug: "../escape" },
  ];
  site.content.coaches = [{ name: "Jan Test" }, { name: "Guest" }];
  const rendered = await render("sk");
  assert.ok(
    rendered.includes("https://www.befitliner.com/trainers/jan-test/sk") &&
      rendered.includes("Guest") &&
      !rendered.includes("Jan Test") &&
      !rendered.includes("Invalid"),
  );
  site.content.hidden = ["coaches"];
  assert.ok(!(await render("en")).includes("jan-test"));
  const iphonePage = load(base + "/iphone/page").default;
  const passesPage = load(base + "/permanentky/page").default;
  site.content.iphoneEntryNotice = true;
  const initialProps = { params: Promise.resolve({ slug: gym.slug, locale: "sk" }) };
  assert.doesNotMatch(await render("sk"), /\/iphone|TTLock/);
  await assert.rejects(iphonePage(initialProps), /NEXT_HTTP_ERROR_FALLBACK;404/);
  gym.slug = "skfitko";
  gym.id = "9e4c8eef-8b12-456d-a9aa-244d3b998690";
  site.content.manual = [{name: "Ročné členstvo", amount: "350", currency: "EUR",
    badge: "10 + 2 mesiace zdarma",
    description: "29,17 € mesačne. Za 12 mesiacov ušetríš 70 € oproti mesačnému členstvu."}];
  promotion = {title: "9+3mesiace zadarmo", description: "Kup si do konca mesiaca Ročnú permanentku len za 315€"};
  for (const locale of Object.keys(messages)) {
    const props = {params: Promise.resolve({slug: gym.slug, locale})};
    const home = renderToStaticMarkup(await Page(props));
    const checkout = renderToStaticMarkup(await passesPage(props));
    const guide = renderToStaticMarkup(await iphonePage(props));
    const href = `href="/g/skfitko/${locale}/iphone"`;
    assert.equal(home.split(href).length - 1, 2);
    for (const page of [home, checkout]) {
      assert.ok(page.includes(href));
      assert.match(page, /play\.google\.com\/store\/apps\/details\?id=com\.fitliner\.app/);
      assert.doesNotMatch(page, /TTLock|id6760855966|gym-download\.svg|315€/);
    }
    assert.match(guide, /apps\.apple\.com\/sk\/app\/ttlock\/id1033046018/);
    assert.match(guide, /href="tel:\+421944629969"/);
    assert.match(home, /"price":350/);
    if (locale !== "sk") assert.doesNotMatch(home, /mesiace zdarma|29,17 € mesačne/);
    await assert.rejects(load(base + "/akcia/page").default(props),
      error => error.digest?.includes(`/${locale}#prices;`));
  }
  const skProps = {params: Promise.resolve({slug: gym.slug, locale: "sk"})};
  site.content.iphoneEntryNotice = false;
  const restored = renderToStaticMarkup(await Page(skProps));
  assert.match(restored, /gym-download\.svg/);
  assert.match(restored, /"price":350/);
  for (const page of [restored, renderToStaticMarkup(await passesPage(skProps))]) {
    assert.match(page, /id6760855966/);
    assert.doesNotMatch(page, /\/iphone|TTLock/);
  }
  await assert.rejects(iphonePage(skProps), error => error.digest?.includes("id6760855966"));
  const start = performance.now();
  for (let i = 0; i < 10000; i++) {
    const m = model(site, String(i), "en");
    assert.ok(m.cover.includes("/" + i + "/"));
  }
  console.log(
    "OK: empty, six languages, order, hidden sections, unsafe links, media scope. 10k local models in",
    Math.round(performance.now() - start),
    "ms (not a load test).",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
