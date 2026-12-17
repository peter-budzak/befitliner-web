// One canonical hostname, always paired with www. Do not accept arbitrary URLs.
export function domainName(value: unknown) {
  if (typeof value !== "string") return "";
  const host = value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "")
    .replace(/^www\./, "");
  if (
    host.length > 249 ||
    /^www\./.test(host) ||
    /(^|\.)(befitliner\.com|vercel\.app|vercel\.com|supabase\.co|localhost|test|invalid|example|local|internal)$/.test(
      host,
    )
  )
    return "";
  return /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)
    ? host
    : "";
}

export function gymPath(path: string, slug: string, languages: Set<string>) {
  const parts = path.replace(/\/$/, "").split("/");
  if (
    [
      "/",
      "/akcia",
      "/permanentky",
      "/robots.txt",
      "/sitemap.xml",
      "/app_screen.png",
      "/gym-download.svg",
      "/badge/googleplay.png",
      "/badge/appstore.png",
      "/api/gym-download",
    ].includes(path)
  )
    return true;
  if (parts.length === 2) return languages.has(parts[1]);
  if (parts[2] !== slug || !languages.has(parts[3])) return false;
  if (parts[1] === "gym-card") return parts.length === 4;
  return (
    parts[1] === "g" &&
    (parts.length === 4 ||
      (parts.length === 5 &&
        ["akcia", "permanentky", "reviews", "rules", "traffic"].includes(
          parts[4],
        )))
  );
}

// Cache only absent mappings for Fitliner addresses. Never serve a stale customer binding.
const missing = new Map<string, number>();
export async function routeFor(key: string) {
  const native = !key.includes(".");
  if (native && (missing.get(key) ?? 0) > Date.now()) return null;
  const apiKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const result = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/gym_domain_route",
    {
      method: "POST",
      headers: { apikey: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_key: key }),
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    },
  );
  if (!result.ok) throw Error("Domain registry unavailable");
  const [row] = await result.json();
  if (!row) {
    if (native) {
      if (missing.size >= 10000) missing.clear();
      missing.set(key, Date.now() + 30000);
    }
    return null;
  }
  if (
    !row.hostname ||
    domainName(row.hostname) !== row.hostname ||
    !/^[a-z0-9][a-z0-9-]{0,62}$/.test(row.slug) ||
    (native ? row.slug : row.hostname) !== key
  )
    throw Error("Invalid domain");
  return row as { slug: string; hostname: string };
}
