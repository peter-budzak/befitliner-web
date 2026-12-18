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
            if (table === "trainer_commerce_profiles")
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
  const { POST } = load(path.resolve("app/api/trainer-domains/route"));
  const call = async (action) =>
    (
      await POST(
        new Request("https://www.befitliner.com/api/trainer-domains", {
          method: "POST",
          headers: { authorization: "Bearer mock" },
          body: JSON.stringify({
            trainer: "11111111-1111-1111-1111-111111111111",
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
  process.env.TRAINER_STOREFRONT_ENABLED = "true";
  let collision = false;
  global.fetch = async (url, opt) => {
    const key = JSON.parse(opt.body).p_key;
    if (url.endsWith("gym_domain_route")) return Response.json([]);
    assert.ok(url.endsWith("public_trainer_site"));
    return Response.json(
      ["test", "example.sk"].includes(key)
        ? {
            id: "11111111-1111-1111-1111-111111111111",
            slug: "test",
            native: !collision,
            hostname: binding?.state === "active" ? "example.sk" : null,
          }
        : null,
    );
  };
  const go = (host, p) =>
    proxy(new NextRequest("https://" + host + p, { headers: { host } }));
  const rewrite = async (host, p) =>
    (await go(host, p)).headers.get("x-middleware-rewrite");
  assert.equal(
    await rewrite("example.sk", "/sk"),
    "https://example.sk/trainers/test",
  );
  assert.equal(
    await rewrite("example.sk", "/pl"),
    "https://example.sk/trainers/test/pl",
  );
  assert.equal(
    (await go("www.example.sk", "/sk")).headers.get("location"),
    "https://example.sk/sk",
  );
  assert.equal((await go("test.befitliner.com", "/")).status, 307);
  assert.equal((await go("example.sk", "/trainers/account")).status, 404);
  assert.equal((await go("example.sk", "/api/gym-domains")).status, 404);
  assert.equal((await call("remove")).state, "empty");
  assert.equal(attached.size, 0);
  assert.equal(
    await rewrite("test.befitliner.com", "/sk"),
    "https://test.befitliner.com/trainers/test",
  );
  collision = true;
  assert.equal(
    await rewrite("test.befitliner.com", "/sk"),
    "https://test.befitliner.com/g/test/sk",
  );
  assert.equal((await go("example.sk", "/")).status, 404);
  console.log(
    "OK trainer DNS proof, roles, HTTPS, isolation, disconnect, native fallback and gym priority",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
