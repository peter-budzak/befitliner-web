const assert = require("node:assert/strict");
const fs = require("node:fs"),
  ts = require("typescript"),
  { EventEmitter } = require("node:events");
const src = fs.readFileSync("lib/gym-provider.ts", "utf8");
const code = ts.transpileModule(src, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const api = {},
  project = new Set();
let secure = true;
const mocks = {
  "node:dns/promises": {
    Resolver: class {
      async resolveTxt(q) {
        assert.equal(q, "_fitliner.example.sk");
        return [["fitliner=", "challenge"]];
      }
    },
  },
  "node:tls": {
    connect(opts) {
      assert.equal(opts.host, "192.0.2.10");
      assert.ok(project.has(opts.servername));
      assert.equal(opts.rejectUnauthorized, true);
      const s = Object.assign(new EventEmitter(), {
        authorized: secure,
        setTimeout() {},
        destroy() {},
      });
      queueMicrotask(() => s.emit(secure ? "secureConnect" : "error"));
      return s;
    },
  },
};
new Function("require", "exports", code)((id) => mocks[id] ?? require(id), api);
process.env.FITLINER_DOMAINS_TOKEN = "mock";
global.fetch = async (raw, opt) => {
  const url = new URL(raw);
  assert.equal(url.origin, "https://api.vercel.com");
  assert.equal(opt.headers.Authorization, "Bearer mock");
  if (url.pathname.endsWith("/config"))
    assert.equal(
      url.searchParams.get("projectIdOrName"),
      "prj_bQev52tVHLR5vBRiLrTPjcWEefzK",
    );
  if (url.pathname.endsWith("/config"))
    return Response.json({
      misconfigured: false,
      recommendedIPv4: [{ rank: 1, value: ["192.0.2.10"] }],
      recommendedCNAME: [{ rank: 1, value: "alias.example." }],
    });
  const name = opt.body
    ? JSON.parse(opt.body).name
    : url.pathname.split("/").at(-1);
  if (opt.method === "POST") project.add(name);
  if (opt.method === "DELETE") {
    project.delete(name);
    return new Response(null, { status: 204 });
  }
  return project.has(name)
    ? Response.json({ name, verified: true })
    : new Response(null, { status: 404 });
};
async function test() {
  assert.equal(await api.prove("example.sk", "challenge"), true);
  assert.equal(await api.prove("example.sk", "wrong"), false);
  for (const name of ["example.sk", "www.example.sk"]) {
    await api.attach(name);
    await assert.rejects(api.attach(name), /conflict/);
    const result = await api.inspect(name, name.startsWith("www."));
    assert.equal(
      result.records[0].value,
      name.startsWith("www.") ? "alias.example." : "192.0.2.10",
    );
    assert.ok(result.ssl);
    secure = false;
    assert.equal((await api.inspect(name, name.startsWith("www."))).ssl, false);
    secure = true;
    await api.detach(name);
    assert.equal(project.size, 0);
  }
  console.log(
    "OK: simulated DNS, Vercel API and TLS, including invalid ownership, duplicate domain and invalid certificate",
  );
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
