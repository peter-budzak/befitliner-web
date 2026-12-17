import { cache } from "react";
import { createHash } from "node:crypto";
import type { Metadata } from "next";
import { gymRequest } from "@/lib/gym-request";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string; locale: string }> };
const load = cache(async (slug: string) => {
  const [{ data: gyms, error: gymError }, { data, error }] = await Promise.all([
    supabase.rpc("get_public_gym_by_slug", { input_slug: slug }),
    supabase.rpc("get_public_gym_promotion", { input_slug: slug }),
  ]);
  if (gymError) throw new Error("Gym unavailable");
  const gym = gyms?.[0];
  if (!gym) notFound();
  if (error) throw new Error("Promotion unavailable");
  const promotion = data?.[0];
  return { gym, promotion };
});
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const { gym, promotion } = await load(slug);
  const { origin } = await gymRequest(gym.slug);
  const labels: Record<string, string> = {
    sk: "Aktuálna akcia",
    en: "Current offer",
    de: "Aktuelles Angebot",
    fr: "Offre actuelle",
    es: "Oferta actual",
    "zh-Hans": "当前优惠",
  };
  const lang = Object.hasOwn(labels, locale) ? locale : "sk";
  const title = (promotion?.title || labels[lang]) + " | " + gym.name;
  const description = (promotion?.description || gym.address || gym.name)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const url =
    origin +
    (lang === "sk" ? "/akcia" : "/g/" + gym.slug + "/" + lang + "/akcia");
  const image =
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
      images: [{ url: image, width: 1200, height: 630, alt: gym.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
export default async function PromotionPage({ params }: Props) {
  const { slug, locale } = await params;
  const sk = locale === "sk";
  const { gym, promotion } = await load(slug);
  const safeLink =
    promotion?.link_url &&
    /^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]+(:443)?(\/[^\s]*)?$/.test(
      promotion.link_url,
    );
  const gymUrl = `https://${gym.slug}.befitliner.com`;
  const membershipsUrl = (await gymRequest(gym.slug)).origin + "/permanentky";
  // The legacy ŠK FITKO purchase link points back to its own landing page.
  const legacyFitkoPurchaseLink =
    gym.slug === "skfitko" &&
    (promotion?.link_url === gymUrl || promotion?.link_url === `${gymUrl}/`);
  const membershipLink =
    promotion?.link_url === membershipsUrl ||
    promotion?.link_url === gymUrl + "/permanentky" ||
    legacyFitkoPurchaseLink;
  const buttonUrl = legacyFitkoPurchaseLink
    ? membershipsUrl
    : membershipLink
      ? `befitliner://memberships/${encodeURIComponent(gym.slug)}`
      : promotion?.link_url;
  const buttonLabel = legacyFitkoPurchaseLink
    ? sk
      ? "Otvoriť ponuku permanentiek"
      : "View memberships"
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
      <a href={(await gymRequest(gym.slug)).origin}>← {gym.name}</a>
      <p style={{ marginTop: 40 }}>
        {sk ? "Aktuálna akcia" : "Current promotion"}
      </p>
      <h1 style={{ fontSize: "clamp(32px,6vw,56px)", fontWeight: 800 }}>
        {promotion?.title ??
          (sk ? "Momentálne nemáme zverejnenú akciu" : "No current promotion")}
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
              <a href={membershipsUrl}>
                {sk
                  ? "Aplikácia sa neotvorila? Inštalácia a pomoc"
                  : "App did not open? Installation and help"}
              </a>
            </p>
          )}
        </>
      )}
    </main>
  );
}
