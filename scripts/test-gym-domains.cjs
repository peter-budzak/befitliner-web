const assert = require("node:assert/strict"),
  ts = require("typescript"),
  fs = require("node:fs"),
  path = require("node:path");
const { NextRequest } = require("next/server");
let headers = new Headers(),
  binding = null,
  owner = true,
  proof = false,
  ssl = false;
const attached = new Set();
const mock = {
  "next/headers": { headers: async () => headers },
  "@supabase/supabase-js": {
    createClient: () => ({
      auth: { getUser: async () => ({ data: { user: { id: "a" } } }) },
      from(table) {
        let action = "read",
          values;
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          match() {
            return this;
          },
          or() {
            return this;
          },
          insert(v) {
            values = v;
            action = "insert";
            return this;
          },
          update(v) {
            values = v;
            action = "update";
            return this;
          },
          delete() {
            action = "delete";
            return this;
          },
          async maybeSingle() {
            return this.single();
          },
          then(resolve) {
            resolve(this.single());
          },
          async single() {
            if (table === "gyms")
              return { data: owner ? { slug: "test" } : null };
            if (action === "insert")
              binding = {
                ...values,
                state: "pending",
                challenge: "abc",
                attached: [],
              };
            if (action === "delete") binding = null;
            if (action === "update" && binding) Object.assign(binding, values);
            return { data: structuredClone(binding) };
          },
        };
      },
    }),
  },
  "@/lib/gym-provider": {
    DomainError: Error,
    prove: async () => proof,
    attach: async (h) => attached.add(h),
    detach: async (h) => attached.delete(h),
    inspect: async (h) => ({ dns: true, ssl, records: [{ domain: h }] }),
  },
};
function load(f) {
  if (f in mock) return mock[f];
  if (f.endsWith(".json") || !path.isAbsolute(f)) return require(f);
  const out = {};
  const code = ts.transpileModule(fs.readFileSync(f + ".ts", "utf8"), {
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  new Function("require", "exports", code)(
    (id) =>
      load(
        id in mock
          ? id
          : id.startsWith("@/")
            ? path.resolve(id.slice(2))
            : id.startsWith(".")
              ? path.resolve(path.dirname(f), id)
              : id,
      ),
    out,
  );
  return (mock[f] = out);
}
async function main() {
  process.env.FITLINER_CUSTOM_DOMAINS = "true";
  process.env.FITLINER_DOMAINS_TOKEN = "mock";
  const { domainName } = load(path.resolve("lib/gym-domain"));
  for (const name of [
    "www.befitliner.com",
    "-gym.sk",
    "gym.sk:80",
    "gym.sk/foo",
    "a.vercel.app",
    "127.0.0.1",
    "localhost",
    "abc@evil.sk",
    "*.sk",
    "a..sk",
    "x.supabase.co",
  ])
    assert.equal(domainName(name), "");
  assert.equal(domainName("https://WWW.Example.SK/"), "example.sk");
  const { POST } = load(path.resolve("app/api/gym-domains/route"));
  const call = async (action) =>
    (
      await POST(
        new Request("https://www.befitliner.com/api/gym-domains", {
          method: "POST",
          headers: { authorization: "Bearer mock" },
          body: JSON.stringify({
            gym: "11111111-1111-1111-1111-111111111111",
            action,
            domain: "example.sk",
            challenge: "abc",
          }),
        }),
      )
    ).json();
  owner = false;
  assert.equal((await call("start")).error, "owner");
  owner = true;
  assert.equal((await call("start")).state, "pending");
  assert.equal((await call("check")).proof, false);
  assert.equal(attached.size, 0);
  proof = true;
  binding.checked_at = null;
  assert.equal((await call("check")).state, "verified");
  assert.equal(attached.size, 2);
  ssl = true;
  binding.checked_at = null;
  assert.equal((await call("check")).state, "active");
  const { proxy } = load(path.resolve("proxy"));
  const { gymRequest } = load(path.resolve("lib/gym-request"));
  global.fetch = async (_, opt) =>
    Response.json(
      binding?.state === "active" &&
        ["example.sk", "test"].includes(JSON.parse(opt.body).p_key)
        ? [{ hostname: "example.sk", slug: "test" }]
        : [],
    );
  const go = (host, p) =>
    proxy(
      new NextRequest("https://" + host + p, {
        headers: { host, "x-fitliner-domain-slug": "fake" },
      }),
    );
  const res = await go("example.sk", "/sk");
  assert.equal(
    res.headers.get("x-middleware-rewrite"),
    "https://example.sk/g/test/sk",
  );
  headers = new Headers({
    host: "example.sk",
    "x-fitliner-domain-slug": res.headers.get(
      "x-middleware-request-x-fitliner-domain-slug",
    ),
  });
  assert.equal((await gymRequest()).origin, "https://example.sk");
  assert.equal(
    (await gymRequest("other")).origin,
    "https://other.befitliner.com",
  );
  for (const host of ["test.befitliner.com", "www.example.sk"]) {
    const res = await go(host, "/g/test/en/rules?utm_source=a");
    assert.equal(res.status, 301);
    assert.equal(
      res.headers.get("location"),
      "https://example.sk/g/test/en/rules?utm_source=a",
    );
  }
  for (const p of [
    "/g/other/sk",
    "/gym-card/other/sk",
    "/admin",
    "/api/admin",
    "/app",
    "/login",
    "/g/test/sk/other",
  ])
    assert.equal((await go("example.sk", p)).status, 404);
  for (const p of [
    "/robots.txt",
    "/sitemap.xml",
    "/akcia",
    "/permanentky",
    "/gym-card/test/sk",
    "/g/test/sk/traffic",
  ])
    assert.equal((await go("example.sk", p)).status, 200);
  process.env.FITLINER_DOMAIN_PILOT = "example.sk";
  delete process.env.FITLINER_CUSTOM_DOMAINS;
  const pilot = await go("example.sk", "/sk");
  assert.equal(pilot.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(
    pilot.headers.get("x-middleware-rewrite"),
    "https://example.sk/g/test/sk",
  );
  assert.equal((await go("www.example.sk", "/")).status, 307);
  assert.equal((await go("test.befitliner.com", "/sk")).status, 200);
  delete process.env.FITLINER_DOMAIN_PILOT;
  process.env.FITLINER_CUSTOM_DOMAINS = "true";
  assert.equal((await call("remove")).state, "empty");
  assert.equal(attached.size, 0);
  assert.equal((await go("example.sk", "/sk")).status, 404);
  assert.equal((await go("test.befitliner.com", "/sk")).status, 200);
  global.fetch = async () => {
    throw Error("offline");
  };
  assert.equal((await go("offline.befitliner.com", "/sk")).status, 200);
  assert.equal((await go("example.sk", "/sk")).status, 503);
  console.log(
    "OK: DNS proof, ownership, TLS gating, redirects, SEO hosts, isolation, disconnect and outage fallback",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
