import { domainName } from "./gym-domain";
export type TrainerSite = {
  slug: string;
  id: string;
  hostname: string | null;
  native: boolean;
  content: Record<string, unknown> | null;
};
export async function loadTrainerSite(
  key: string,
): Promise<TrainerSite | null> {
  const token = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const r = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/public_trainer_site",
    {
      method: "POST",
      headers: { apikey: token, "Content-Type": "application/json" },
      body: JSON.stringify({ p_key: key }),
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    },
  );
  if (!r.ok) throw Error("Trainer site lookup failed");
  const data = await r.json();
  if (
    !data ||
    !/^[a-z][a-z0-9-]{2,63}$/.test(data.slug) ||
    !/^[a-f0-9-]{36}$/.test(data.id) ||
    (data.hostname !== null &&
      (!data.hostname || domainName(data.hostname) !== data.hostname)) ||
    (key.includes(".") ? data.hostname !== key : data.slug !== key)
  )
    return null;
  return data;
}
