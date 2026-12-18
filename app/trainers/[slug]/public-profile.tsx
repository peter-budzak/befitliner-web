import { ContactButton, ContactDialog } from "./contact";
import { design, sections } from "./design";
import { https } from "../../g/[slug]/[locale]/site";
import Gallery from "../../g/[slug]/[locale]/gallery";
import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import JsonLd from "@/components/seo/json-ld";
import { SITE_URL } from "@/lib/seo";
import ServiceCard from "./service-card";
import {
  trainerCopy,
  trainerLocales,
  trainerPath,
  serviceText,
  type TrainerLocale,
  type PublicOffer,
  type PublicSlot,
} from "../trainer-locale";
import "./profile.css";
import "./design.css";

const trainer = cache(async (slug: string) => {
  if (
    process.env.TRAINER_STOREFRONT_ENABLED !== "true" ||
    !/^[a-z][a-z0-9-]{2,63}$/.test(slug)
  )
    notFound();
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/trainer-commerce`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      },
      body: JSON.stringify({ action: "public", slug }),
      cache: "no-store",
    },
  );
  if (response.status === 404) {
    const calendar = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/trainer_public_calendar`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
        },
        body: JSON.stringify({ p_slug: slug }),
        cache: "no-store",
      },
    );
    if (!calendar.ok) throw new Error("Calendar temporarily unavailable");
    const data = await calendar.json();
    if (!data) notFound();
    return data;
  }
  if (!response.ok) throw new Error("Trainer page temporarily unavailable");
  return response.json();
});

type Profile = {
  slug: string;
  display_name: string;
  owner_id: string;
  photo_url?: string;
  bio?: string;
};
type PublicData = {
  profile: Profile;
  offers: PublicOffer[];
  calendar_slots?: Record<string, PublicSlot[]>;
};
const getData = (slug: string): Promise<PublicData> => trainer(slug);
const origin = SITE_URL;
function description(data: PublicData, locale: TrainerLocale) {
  const names = data.offers
    .slice(0, 3)
    .map((o) => serviceText(o.name, locale))
    .join(" · ");
  return [data.profile.display_name, trainerCopy(locale).seo, names]
    .filter(Boolean)
    .join(" — ");
}
export async function profileMetadata(
  slug: string,
  locale: TrainerLocale,
): Promise<Metadata> {
  const data = await getData(slug);
  const title = [
    data.profile.display_name,
    trainerCopy(locale).services,
    "Fitliner",
  ].join(" | ");
  const desc = description(data, locale);
  const site = await design(slug, locale);
  const url = site.canonical(locale);
  const photo = site.cover || https(data.profile.photo_url);
  const images = photo ? [{ url: photo, alt: data.profile.display_name }] : [];
  const ogLocales = {
    sk: "sk_SK",
    en: "en_US",
    de: "de_DE",
    es: "es_ES",
    fr: "fr_FR",
    "zh-Hans": "zh_CN",
    pl: "pl_PL",
    hu: "hu_HU",
    ro: "ro_RO",
    sl: "sl_SI",
    hr: "hr_HR",
    bg: "bg_BG",
    el: "el_GR",
    it: "it_IT",
  };
  return {
    title: { absolute: title },
    description: desc,
    alternates: {
      canonical: url,
      languages: Object.fromEntries([
        ...trainerLocales.map((l) => [l, site.canonical(l)]),
        ["x-default", site.canonical("sk")],
      ]),
    },
    openGraph: {
      type: "profile",
      siteName: "Fitliner",
      locale: ogLocales[locale],
      alternateLocale: trainerLocales
        .filter((l) => l !== locale)
        .map((l) => ogLocales[l]),
      title,
      description: desc,
      url,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: desc,
      images: images.map((i) => i.url),
    },
  };
}
async function publicSlots(offer: PublicOffer): Promise<PublicSlot[] | null> {
  if (!["personal", "group"].includes(offer.booking_kind ?? "")) return [];
  try {
    const r = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/trainer-commerce`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
        },
        body: JSON.stringify({ action: "slots", offer_id: offer.id }),
        cache: "no-store",
      },
    );
    if (!r.ok) return null;
    const body = await r.json();
    return Array.isArray(body.slots) ? body.slots : null;
  } catch {
    return null;
  }
}
export async function PublicProfile({
  slug,
  locale,
}: {
  slug: string;
  locale: TrainerLocale;
}) {
  const { profile, offers, calendar_slots } = await getData(slug);
  const slots =
    calendar_slots ??
    Object.fromEntries(
      await Promise.all(
        offers.map(async (o) => [o.id, await publicSlots(o)] as const),
      ),
    );
  const t = trainerCopy(locale);
  const site = await design(slug, locale);
  const url = site.canonical(locale);
  const scheduled = offers.filter(
    (o) => o.booking_kind === "personal" || o.booking_kind === "group",
  );
  const noneAvailable =
    scheduled.length > 0 &&
    scheduled.every(
      (o) =>
        Array.isArray(slots[o.id]) &&
        !slots[o.id]?.some((s: PublicSlot) => s.remaining > 0),
    );
  const appProfile = `${process.env.TRAINER_APP_RETURN_URL === "befitliner-staging://" ? "befitliner-staging" : "befitliner"}://profile/${profile.owner_id}`;
  const person = site.canonical("sk") + "#trainer";
  const entities = [
    {
      "@type": "ProfilePage",
      "@id": url + "#profile",
      url,
      inLanguage: locale,
      name: profile.display_name,
      mainEntity: { "@id": person },
      isPartOf: { "@id": origin + "/#website" },
    },
    {
      "@type": "Person",
      "@id": person,
      name: profile.display_name,
      description: profile.bio || undefined,
      image: profile.photo_url || undefined,
      url: site.canonical("sk"),
    },
    ...offers.map((o) => ({
      "@type": "Service",
      name: serviceText(o.name, locale),
      description: serviceText(o.description, locale) || undefined,
      provider: { "@id": person },
      offers: {
        "@type": "Offer",
        price: (o.price_minor / 100).toFixed(2),
        priceCurrency: o.currency,
        url,
      },
    })),
  ];
  const { field, order, photos, cover, logo, video, pairs } = site;
  const [gallery, reviews, faq, contact, view, write, arrange, close] =
    site.labels;
  const image = cover || https(profile.photo_url);
  const phone = field("phone").replace(/[^+0-9]/g, "");
  const email = field("email");
  const bio = field("about") || profile.bio;
  const features = field("features").split("\n").filter(Boolean).slice(0, 6);
  const labels: Record<(typeof sections)[number], string> = {
    about: t.bio,
    features: "",
    gallery,
    video: "Video",
    prices: t.services,
    reviews,
    faq,
    contact,
  };
  const content: Record<(typeof sections)[number], ReactNode> = {
    features: features.length > 0 && (
      <div className="pt-facts">
        {features.map((v, i) => (
          <span key={i}>{v}</span>
        ))}
      </div>
    ),
    about: bio && <p className="trainer-bio">{bio}</p>,
    gallery: photos.length > 0 && (
      <Gallery photos={photos} title={gallery} all={gallery} close={close} />
    ),
    video: video && (
      <iframe
        src={"https://www.youtube-nocookie.com/embed/" + video}
        title={profile.display_name}
        allowFullScreen
        loading="lazy"
      />
    ),
    prices: (
      <>
        {calendar_slots && (
          <aside className="booking-status">
            <p>{t.preview}</p>
            <ContactButton label={t.contact} />
          </aside>
        )}
        <div className="pt-cards">
          {offers.map((o) => (
            <ServiceCard
              key={o.id}
              central={
                site.host ? origin + trainerPath(slug, locale) : undefined
              }
              arrange={arrange}
              offer={o}
              showEmpty={!noneAvailable}
              slots={slots[o.id] ?? null}
              locale={locale}
              checkout={!calendar_slots}
              slug={slug}
            />
          ))}
        </div>
        {(!offers.length || noneAvailable) && (
          <div className="pt-note">
            <p>{t.empty}</p>
            <ContactButton label={t.contact} />
          </div>
        )}
      </>
    ),
    reviews: pairs("reviews").length > 0 && (
      <div className="pt-cards">
        {pairs("reviews").map(([who, text], i) => (
          <blockquote key={i}>
            „{text}“<br />
            <b>{who}</b>
          </blockquote>
        ))}
      </div>
    ),
    faq:
      pairs("faq").length > 0 &&
      pairs("faq").map(([q, a], i) => (
        <details key={i}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      )),
    contact: (
      <div className="pt-links">
        {field("location") && (
          <a
            href={
              "https://www.google.com/maps/search/?api=1&query=" +
              encodeURIComponent(field("location"))
            }
          >
            {field("location")} ↗
          </a>
        )}
        {phone && <a href={"tel:" + phone}>{field("phone")}</a>}
        {/^[^\s@?]+@[^\s@?]+\.[^\s@?]+$/.test(email) && (
          <a href={"mailto:" + email}>{email}</a>
        )}
        {["Instagram", "Facebook", "TikTok"].map(
          (name) =>
            https(field(name)) && (
              <a key={name} href={https(field(name))}>
                {name} ↗
              </a>
            ),
        )}
        <a href={appProfile}>{t.app} ↗</a>
      </div>
    ),
  };
  const visible = order.filter((k) => content[k]);
  return (
    <main
      className={
        "trainer-public pt-site" +
        (site.light ? " pt-light" : "") +
        (site.square ? " pt-square" : "")
      }
      lang={locale}
      style={
        { "--button": site.accent, "--buttonInk": site.ink } as CSSProperties
      }
    >
      <JsonLd data={{ "@context": "https://schema.org", "@graph": entities }} />
      <nav className="trainer-nav">
        <a className="wordmark" href={logo ? "#top" : origin}>
          {logo ? (
            <Image
              unoptimized
              width={155}
              height={45}
              src={logo}
              alt={profile.display_name}
            />
          ) : (
            "FITLINER"
          )}
        </a>
        <div className="pt-menu">
          {visible
            .filter((k) =>
              ["about", "gallery", "prices", "contact"].includes(k),
            )
            .map((k) => (
              <a key={k} href={"#" + k}>
                {labels[k]}
              </a>
            ))}
        </div>
        <details className="language-menu">
          <summary>{t.name} ▾</summary>
          <nav aria-label={t.language}>
            {trainerLocales.map((l) => (
              <a
                key={l}
                href={site.path(l)}
                lang={l}
                hrefLang={l}
                aria-current={l === locale ? "page" : undefined}
              >
                {trainerCopy(l).name}
              </a>
            ))}
          </nav>
        </details>
      </nav>
      <header id="top" className={"pt-cover" + (cover ? " banner" : "")}>
        {image && (
          <Image
            unoptimized
            priority
            width={1280}
            height={720}
            alt=""
            src={image}
          />
        )}
        <div>
          <small>{field("role") || t.role}</small>
          <h1>{profile.display_name}</h1>
          {field("location") && visible.includes("contact") && (
            <div>{field("location")}</div>
          )}
          <p>{field("headline") || t.seo}</p>
          <div className="pt-actions">
            {visible.includes("prices") && (
              <a className="pt-primary" href="#prices">
                {view} ↓
              </a>
            )}
            <ContactButton label={write} />
          </div>
        </div>
      </header>
      {visible.map((k) => (
        <section className="pt-block" id={k} key={k}>
          {labels[k] && <h2>{labels[k]}</h2>}
          {content[k]}
        </section>
      ))}
      <ContactDialog
        profile={appProfile}
        name={profile.display_name}
        locale={locale}
        close={close}
      />
      <footer>
        <a className="wordmark" href={origin}>
          FITLINER
        </a>
        <a href={origin + "/trainers/account"}>{t.account}</a>
      </footer>
    </main>
  );
}
