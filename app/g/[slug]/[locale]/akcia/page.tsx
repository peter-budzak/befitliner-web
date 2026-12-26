import { media, obj, shareImage } from "../site";
import { isOldAnnualOffer } from "../skfitko";
import { checkout, translator } from "../translations";
import { cache } from "react";
import { createHash } from "node:crypto";
import type { Metadata } from "next";
import { gymRequest } from "@/lib/gym-request";
import { notFound, redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string; locale: string }> };
const load = cache(async (slug: string, locale: string) => {
  const [{ data: gyms, error: gymError }, { data, error }] = await Promise.all([
    supabase.rpc("get_public_gym_by_slug", { input_slug: slug }),
    supabase.rpc("get_public_gym_promotion", { input_slug: slug }),
  ]);
  if (gymError) throw new Error("Gym unavailable");
  const gym = gyms?.[0];
  if (!gym) notFound();
  if (error) throw new Error("Promotion unavailable");
  const raw = data?.[0];
  if (isOldAnnualOffer(gym.slug, raw)) {
    const { origin } = await gymRequest(gym.slug);
    redirect(origin + "/" + checkout(locale).lang + "#prices");
  }
  const tr = translator(gym.id, locale);
  const promotion = raw && {...raw, title: tr.offer(raw.title), description: tr.offer(raw.description), link_label: tr.offer(raw.link_label)};
  return { gym, promotion };
});
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const [{ gym, promotion }, { data: site }] = await Promise.all([
    load(slug, locale),
    supabase.rpc("get_gym_site", { input_slug: slug }),
  ]);
  const cover = media(gym.id, obj(obj(site).content).cover);
  const { origin } = await gymRequest(gym.slug);
  const {lang, offer} = checkout(locale);
  const title = (promotion?.title || offer) + " | " + gym.name;
  const description = (promotion?.description || gym.address || gym.name)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const url =
    origin +
    (lang === "sk" ? "/akcia" : "/g/" + gym.slug + "/" + lang + "/akcia");
  const fallback =
    origin +
    "/gym-card/" +
    gym.slug +
    "/" +
    lang +
    "?v=" +
    createHash("sha256")
      .update(title + description)
      .digest("hex")
      .slice(0, 12);
  const image = shareImage(cover, fallback, gym.name);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: { index: Boolean(promotion), follow: true },
    openGraph: {
      type: "website",
      siteName: gym.name,
      title,
      description,
      url,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
    },
  };
}
export default async function PromotionPage({ params }: Props) {
  const { slug, locale } = await params;
  const copy = checkout(locale);
  const { gym, promotion } = await load(slug, locale);
  const safeLink =
    promotion?.link_url &&
    /^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]+(:443)?(\/[^\s]*)?$/.test(
      promotion.link_url,
    );
  const gymUrl = `https://${gym.slug}.befitliner.com`;
  const membershipsUrl = (await gymRequest(gym.slug)).origin + "/permanentky";
  const localizedMemberships = copy.lang === "sk" ? membershipsUrl : "/g/" + gym.slug + "/" + copy.lang + "/permanentky";
  // The legacy ŠK FITKO purchase link points back to its own landing page.
  const legacyFitkoPurchaseLink =
    gym.slug === "skfitko" &&
    (promotion?.link_url === gymUrl || promotion?.link_url === `${gymUrl}/`);
  const membershipLink =
    promotion?.link_url === membershipsUrl ||
    promotion?.link_url === gymUrl + "/permanentky" ||
    legacyFitkoPurchaseLink;
  const buttonUrl = legacyFitkoPurchaseLink
    ? localizedMemberships
    : membershipLink
      ? `befitliner://memberships/${encodeURIComponent(gym.slug)}`
      : promotion?.link_url;
  const buttonLabel = legacyFitkoPurchaseLink
    ? copy.view
    : promotion?.link_label;
  return (
    <main
      style={{
        maxWidth: 760,
        margin: "0 auto",
        padding: "64px 24px",
        minHeight: "80vh",
      }}
    >
      <a href={(await gymRequest(gym.slug)).origin + "/" + copy.lang}>← {gym.name}</a>
      <p style={{ marginTop: 40 }}>
        {copy.offer}
      </p>
      <h1 style={{ fontSize: "clamp(32px,6vw,56px)", fontWeight: 800 }}>
        {promotion?.title ??
          copy.empty}
      </h1>
      {promotion && (
        <>
          <p
            style={{
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              fontSize: 20,
              lineHeight: 1.7,
              margin: "28px 0",
            }}
          >
            {promotion.description}
          </p>
          {safeLink && (
            <a
              href={buttonUrl}
              rel="noopener noreferrer"
              style={{
                display: "inline-block",
                padding: "16px 24px",
                background: "#00e5ff",
                color: "#111",
                borderRadius: 12,
                fontWeight: 700,
              }}
            >
              {buttonLabel}
            </a>
          )}
          {membershipLink && !legacyFitkoPurchaseLink && (
            <p style={{ marginTop: 16 }}>
              <a href={localizedMemberships}>
                {copy.help}
              </a>
            </p>
          )}
        </>
      )}
    </main>
  );
}
