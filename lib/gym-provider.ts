import { Resolver } from "node:dns/promises";
import { connect } from "node:tls";
import { isIPv4 } from "node:net";

const project = "prj_bQev52tVHLR5vBRiLrTPjcWEefzK";
const team = "team_8VssT6eYyOAfyesRIqvyGaLy";
export class DomainError extends Error {}
type RecordItem = { type: string; domain: string; value: string };
type Info = {
  name: string;
  verified: boolean;
  verification?: RecordItem[];
  redirect?: string;
  gitBranch?: string;
};
type Config = {
  misconfigured: boolean;
  recommendedIPv4: { rank: number; value: string[] }[];
  recommendedCNAME: { rank: number; value: string }[];
};

async function api<T>(
  path: string,
  method = "GET",
  name?: string,
): Promise<T | null> {
  const token = process.env.FITLINER_DOMAINS_TOKEN;
  if (!token) throw new DomainError("disabled");
  const target = new URL("https://api.vercel.com/" + path);
  target.searchParams.set("teamId", team);
  if (path.endsWith("/config"))
    target.searchParams.set("projectIdOrName", project);
  const r = await fetch(target, {
    method,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: name ? JSON.stringify({ name }) : undefined,
  });
  if (r.status === 404 && (method === "GET" || method === "DELETE"))
    return null;
  if (!r.ok) throw new DomainError(r.status === 409 ? "conflict" : "provider");
  return r.status === 204 ? null : r.json();
}
const endpoint = (host: string) =>
  "v9/projects/" + project + "/domains/" + host;
export async function prove(host: string, challenge: string) {
  const resolver = new Resolver({ timeout: 1800, tries: 2 });
  try {
    const records = await resolver.resolveTxt("_fitliner." + host);
    return records.some((parts) => parts.join("") === "fitliner=" + challenge);
  } catch {
    return false;
  }
}
export async function attach(host: string) {
  if (await api<Info>(endpoint(host))) throw new DomainError("conflict");
  const info = await api<Info>(
    "v10/projects/" + project + "/domains",
    "POST",
    host,
  );
  if (info?.name !== host) throw new DomainError("provider");
}
export async function detach(host: string) {
  await api(endpoint(host), "DELETE");
}
// Never open a socket to an address supplied by a tenant. Probe only Vercel's recommended IP.
function certificate(host: string, ip: string) {
  return new Promise<boolean>((resolve) => {
    const s = connect({
      host: ip,
      port: 443,
      servername: host,
      rejectUnauthorized: true,
    });
    function finish(ok: boolean) {
      s.destroy();
      resolve(ok);
    }
    s.setTimeout(4000, () => finish(false));
    s.once("secureConnect", () => finish(s.authorized));
    s.once("error", () => finish(false));
  });
}
export async function inspect(host: string, alias: boolean) {
  let info = await api<Info>(endpoint(host));
  if (!info || info.name !== host || info.redirect || info.gitBranch)
    throw new DomainError("conflict");
  if (!info.verified)
    info = await api<Info>(endpoint(host) + "/verify", "POST").catch(
      () => info,
    );
  const config = await api<Config>("v6/domains/" + host + "/config");
  const ip = config?.recommendedIPv4?.find((x) => x.rank === 1)?.value[0];
  const cname = config?.recommendedCNAME?.find((x) => x.rank === 1)?.value;
  if (!ip || !isIPv4(ip) || (alias && !cname))
    throw new DomainError("provider");
  const dns = info?.verified === true && config?.misconfigured === false;
  return {
    dns,
    ssl: dns && (await certificate(host, ip)),
    records: [
      { type: alias ? "CNAME" : "A", domain: host, value: alias ? cname! : ip },
      ...(info?.verified
        ? []
        : (info?.verification?.filter((x) => x.type === "TXT") ?? [])),
    ],
  };
}
