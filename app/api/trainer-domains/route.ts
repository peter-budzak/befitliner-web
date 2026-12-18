import { createClient } from "@supabase/supabase-js";
import { domainName } from "@/lib/gym-domain";
import {
  prove,
  inspect,
  attach,
  detach,
  DomainError,
} from "@/lib/gym-provider";

export const runtime = "nodejs";
export const maxDuration = 60;
const reply = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => reply({ error }, status);
type Binding = {
  hostname: string;
  challenge: string;
  state: string;
  attached: string[];
  checked_at: string | null;
  locked_until: string | null;
};
function view(row: Binding) {
  return {
    domain: row.hostname,
    state: row.state,
    checked: row.checked_at,
    records: [
      {
        type: "TXT",
        domain: "_fitliner." + row.hostname,
        value: "fitliner=" + row.challenge,
      },
    ],
  };
}
export async function POST(req: Request) {
  try {
    if (
      process.env.FITLINER_CUSTOM_DOMAINS !== "true" ||
      !process.env.FITLINER_DOMAINS_TOKEN
    )
      return fail("disabled", 503);
    if (new URL(req.url).hostname !== "www.befitliner.com")
      return fail("host", 403);
    const bearer = req.headers.get("authorization");
    if (!bearer?.startsWith("Bearer ")) return fail("auth", 401);
    const db = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const {
      data: { user },
      error,
    } = await db.auth.getUser(bearer.slice(7));
    if (error || !user) return fail("auth", 401);
    const input = await req.json().catch(() => null);
    const id = input?.trainer,
      action = input?.action;
    if (
      !/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id) ||
      !["status", "start", "check", "remove"].includes(action)
    )
      return fail("invalid");
    const { data: trainer } = await db
      .from("trainer_commerce_profiles")
      .select("slug")
      .eq("id", id)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (!trainer?.slug) return fail("owner", 403);
    const table = () => db.from("trainer_domains");
    const { data: row, error: readError } = await table()
      .select("*")
      .eq("trainer_id", id)
      .maybeSingle<Binding>();
    if (readError) return fail("database", 503);
    if (action === "status") return reply(row ? view(row) : { state: "empty" });
    if (action === "start") {
      const hostname = domainName(input.domain);
      if (!hostname) return fail("invalid");
      if (row) return fail("conflict", 409);
      const created = await table()
        .insert({ trainer_id: id, hostname })
        .select("*")
        .single<Binding>();
      if (!created.data) return fail("conflict", 409);
      return reply(view(created.data));
    }
    if (
      !row ||
      input.domain !== row.hostname ||
      input.challenge !== row.challenge
    )
      return fail("stale", 409);
    const lock = new Date(Date.now() + 90000).toISOString();
    const now = new Date().toISOString();
    const current = () =>
      table()
        .update({ locked_until: lock })
        .eq("trainer_id", id)
        .eq("challenge", row.challenge);
    const acquired = await current()
      .or("locked_until.is.null,locked_until.lt." + now)
      .select("*")
      .maybeSingle<Binding>();
    if (!acquired.data) return fail("busy", 409);
    const item = acquired.data;
    const filter = {
      trainer_id: id,
      challenge: item.challenge,
      locked_until: lock,
    };
    async function update(changes: Partial<Binding>) {
      const saved = await table()
        .update(changes)
        .match(filter)
        .select("trainer_id")
        .single();
      if (saved.error)
        throw new DomainError(
          saved.error.code === "23505" ? "conflict" : "database",
        );
      Object.assign(item, changes);
    }
    try {
      const host = item.hostname;
      if (action === "remove") {
        await update({ state: "removing" });
        for (const name of item.attached) {
          if (name !== host && name !== "www." + host)
            throw new DomainError("invalid");
          await detach(name);
          await update({ attached: item.attached.filter((h) => h !== name) });
        }
        const removed = await table()
          .delete()
          .match(filter)
          .select("trainer_id")
          .single();
        if (removed.error) throw new DomainError("database");
        return reply({ state: "empty" });
      }
      if (item.state === "removing") return fail("removing", 409);
      if (item.checked_at && Date.now() - Date.parse(item.checked_at) < 10000)
        return fail("busy", 429);
      await update({ checked_at: now });
      if (!(await prove(host, item.challenge))) {
        // A TXT lookup timeout isn't evidence of a transfer. Recheck the live routing
        // before continuing to redirect to an existing domain.
        if (item.state === "active") {
          const checks = await Promise.all([
            inspect(host, false),
            inspect("www." + host, true),
          ]);
          if (!checks.every((c) => c.ssl)) await update({ state: "verified" });
        }
        return reply({ ...view(item), proof: false });
      }
      if (item.state === "pending") await update({ state: "verified" });
      for (const name of [host, "www." + host]) {
        if (item.attached.includes(name)) continue;
        await attach(name);
        await update({ attached: [...item.attached, name] });
      }
      const checks = await Promise.all([
        inspect(host, false),
        inspect("www." + host, true),
      ]);
      const dns = checks.every((c) => c.dns),
        ssl = checks.every((c) => c.ssl);
      if (ssl) await update({ state: "active" });
      else if (item.state === "active") await update({ state: "verified" });
      const result = view(item);
      return reply({
        ...result,
        proof: true,
        dns,
        ssl,
        records: [...result.records, ...checks.flatMap((c) => c.records)],
      });
    } finally {
      await table().update({ locked_until: null }).match(filter);
    }
  } catch (err) {
    return fail(err instanceof DomainError ? err.message : "unavailable", 503);
  }
}
