import { headers } from "next/headers";
import { getGymSlugFromHost, gymOrigin } from "./gym-discovery";
import { domainName } from "./gym-domain";

export async function gymRequest(slug?: string) {
  const h = await headers();
  const host = h.get("host")?.toLowerCase().split(":")[0] ?? "";
  const mapped = h.get("x-fitliner-domain-slug");
  const custom =
    mapped && (!slug || mapped === slug) && host && domainName(host) === host;
  const current = slug || (custom ? mapped : getGymSlugFromHost(host));
  return {
    slug: current,
    origin: custom ? "https://" + host : current ? gymOrigin(current) : "",
  };
}
