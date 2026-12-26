import { translator } from "./translations";
import {gymRequest} from '@/lib/gym-request';
import type { Metadata } from "next";
import Image from "next/image";
import { cache, type CSSProperties, type ReactNode } from "react";
import { unstable_cache } from "next/cache";
const previewCache: typeof unstable_cache =
  process.env.NODE_ENV === "development" ? (fn) => fn : unstable_cache;
import BuyGuide from "./buy-guide";
import { iphoneEntryHref, isOldAnnualOffer } from "./skfitko";
import Gallery from "./gallery";
import { model, shareImage, media, https, list, obj, str, sections } from "./site";
import "./site.css";

import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/json-ld";
import {
  gymAlternates,

  slovakGymAddress,
} from "@/lib/gym-discovery";
import { LOCALES, OPEN_GRAPH_LOCALES, SITE_URL } from "@/lib/seo";
import { supabase } from "@/lib/supabase";

const LOCALE_LABELS: Record<(typeof LOCALES)[number], string> = {
  en: "EN",
  sk: "SK",
  de: "DE",
  es: "ES",
  fr: "FR",
  "zh-Hans": "中文",
};
type Locale = (typeof LOCALES)[number];

type PageProps = {
  params: Promise<{ slug: string; locale: string }>;
};

type PublicGym = {
  id: string;
  slug: string;
  name: string;
  address: string | null;
  website: string | null;
  facebook: string | null;
  instagram: string | null;
  tiktok: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  timezone: string;
  currency: string;
  rules_text: string | null;
  public_video_url: string | null;
};

type PublicGymStats = {
  current_users_count: number;
  reviews_count: number;
  reviews_avg: number;
};

type Copy = {
  badge: string;
  addressCta: string;
  titleBody: string;
  benefits: string;
  ios: string;
  android: string;
  iosBadgeTop: string;
  googleBadgeTop: string;
  note: string;
  publicPage: string;
  liveStatus: string;
  currentInGym: string;
  currentInGymDescription: string;
  reviews: string;
  reviewsSummary: string;
  address: string;
  addressMissing: string;
  navigate: string;
  contact: string;
  phone: string;
  email: string;
  contactMissing: string;
  links: string;
  website: string;
  facebook: string;
  instagram: string;
  tiktok: string;
  rules: string;
  rulesDescription: string;
  rulesCta: string;
  powered: string;
  operatorLink: string;
};

const COPY: Record<Locale, Copy> = {
  en: {
    badge: "Smart fitness center",
    addressCta: "Navigate",
    titleBody:
      "Download Fitliner, pay in the app, and open the door with one tap.",
    benefits:
      "You also get free fitness guidance, community, trainers, and extra bonuses.",
    ios: "Download for iPhone",
    android: "Download for Android",
    iosBadgeTop: "Download on the",
    googleBadgeTop: "Get it on",
    note: "iOS & Android · Free to start",
    publicPage: "Public gym page",
    liveStatus: "Live gym status",
    currentInGym: "Currently in the gym",
    currentInGymDescription: "People in the gym right now",
    reviews: "Reviews",
    reviewsSummary: "{count} reviews · {avg} / 5",
    address: "Address",
    addressMissing: "Address is not available yet.",
    navigate: "Navigate",
    contact: "Contact",
    phone: "Phone",
    email: "Email",
    contactMissing: "Contact details are not available yet.",
    links: "Links",
    website: "Website",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rules: "Gym rules",
    rulesDescription: "Read the rules before entering the gym.",
    rulesCta: "Open rules",
    powered: "Powered by Fitliner",
    operatorLink: "Mobile access for gym owners",
  },
  sk: {
    badge: "Smart fitnesscentrum",
    addressCta: "Navigovať",
    titleBody:
      "Stiahni si Fitliner, zaplať v appke a otvor si dvere jedným klikom.",
    benefits:
      "Bezplatne získaš fit poradenstvo, komunitu, trénerov a ďalšie bonusy.",
    ios: "Stiahnuť pre iPhone",
    android: "Stiahnuť pre Android",
    iosBadgeTop: "Stiahnuť z",
    googleBadgeTop: "Stiahnuť z",
    note: "iOS & Android · Začni zadarmo",
    publicPage: "Verejná stránka fitka",
    liveStatus: "Aktuálne vo fitku",
    currentInGym: "Aktuálne v gyme",
    currentInGymDescription: "Ľudia vo fitku práve teraz",
    reviews: "Recenzie",
    reviewsSummary: "{count} hodnotení · {avg} / 5",
    address: "Adresa",
    addressMissing: "Adresa zatiaľ nie je dostupná.",
    navigate: "Navigovať",
    contact: "Kontakt",
    phone: "Telefón",
    email: "Email",
    contactMissing: "Kontaktné údaje zatiaľ nie sú dostupné.",
    links: "Odkazy",
    website: "Web",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rules: "Pravidlá fitka",
    rulesDescription: "Prečítaj si pravidlá pred vstupom do fitka.",
    rulesCta: "Otvoriť pravidlá",
    powered: "Vytvorené cez Fitliner",
    operatorLink: "Vstupný systém pre majiteľov fitiek",
  },
  de: {
    badge: "Smartes Fitnessstudio",
    addressCta: "Navigieren",
    titleBody:
      "Lade Fitliner herunter, bezahle in der App und öffne die Tür mit einem Tipp.",
    benefits:
      "Du erhältst außerdem kostenlose Fitnessberatung, Community, Trainer und weitere Boni.",
    ios: "Für iPhone laden",
    android: "Für Android laden",
    iosBadgeTop: "Laden im",
    googleBadgeTop: "Jetzt bei",
    note: "iOS & Android · Kostenlos starten",
    publicPage: "Öffentliche Gym-Seite",
    liveStatus: "Live-Status des Gyms",
    currentInGym: "Aktuell im Fitnessstudio",
    currentInGymDescription: "Personen, die gerade im Gym sind",
    reviews: "Bewertungen",
    reviewsSummary: "{count} Bewertungen · {avg} / 5",
    address: "Adresse",
    addressMissing: "Adresse ist noch nicht verfügbar.",
    navigate: "Navigieren",
    contact: "Kontakt",
    phone: "Telefon",
    email: "E-Mail",
    contactMissing: "Kontaktdaten sind noch nicht verfügbar.",
    links: "Links",
    website: "Website",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rules: "Gym-Regeln",
    rulesDescription: "Lies die Regeln, bevor du das Gym betrittst.",
    rulesCta: "Regeln öffnen",
    powered: "Bereitgestellt von Fitliner",
    operatorLink: "Mobiles Zutrittssystem für Studiobetreiber",
  },
  es: {
    badge: "Gimnasio inteligente",
    addressCta: "Navegar",
    titleBody:
      "Descarga Fitliner, paga en la app y abre la puerta con un toque.",
    benefits:
      "También obtienes asesoramiento fitness gratis, comunidad, entrenadores y beneficios adicionales.",
    ios: "Descargar para iPhone",
    android: "Descargar para Android",
    iosBadgeTop: "Descargar en",
    googleBadgeTop: "Consíguelo en",
    note: "iOS y Android · Empieza gratis",
    publicPage: "Página pública del gimnasio",
    liveStatus: "Estado actual del gimnasio",
    currentInGym: "Actualmente en el gimnasio",
    currentInGymDescription: "Personas en el gimnasio ahora mismo",
    reviews: "Reseñas",
    reviewsSummary: "{count} reseñas · {avg} / 5",
    address: "Dirección",
    addressMissing: "La dirección aún no está disponible.",
    navigate: "Navegar",
    contact: "Contacto",
    phone: "Teléfono",
    email: "Email",
    contactMissing: "Los datos de contacto aún no están disponibles.",
    links: "Enlaces",
    website: "Sitio web",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rules: "Reglas del gimnasio",
    rulesDescription: "Lee las reglas antes de entrar al gimnasio.",
    rulesCta: "Abrir reglas",
    powered: "Desarrollado por Fitliner",
    operatorLink: "Control de acceso para gimnasios",
  },
  fr: {
    badge: "Salle de sport intelligente",
    addressCta: "Itinéraire",
    titleBody:
      "Téléchargez Fitliner, payez dans l’app et ouvrez la porte en un clic.",
    benefits:
      "Vous bénéficiez aussi de conseils fitness gratuits, d’une communauté, de coachs et de bonus supplémentaires.",
    ios: "Télécharger pour iPhone",
    android: "Télécharger pour Android",
    iosBadgeTop: "Télécharger sur",
    googleBadgeTop: "Disponible sur",
    note: "iOS & Android · Commencer gratuitement",
    publicPage: "Page publique de la salle",
    liveStatus: "Statut actuel de la salle",
    currentInGym: "Actuellement dans la salle",
    currentInGymDescription: "Personnes actuellement dans la salle",
    reviews: "Avis",
    reviewsSummary: "{count} avis · {avg} / 5",
    address: "Adresse",
    addressMissing: "L’adresse n’est pas encore disponible.",
    navigate: "Itinéraire",
    contact: "Contact",
    phone: "Téléphone",
    email: "Email",
    contactMissing: "Les coordonnées ne sont pas encore disponibles.",
    links: "Liens",
    website: "Site web",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rules: "Règles de la salle",
    rulesDescription: "Lisez les règles avant d’entrer dans la salle.",
    rulesCta: "Ouvrir les règles",
    powered: "Propulsé par Fitliner",
    operatorLink: "Contrôle d’accès pour les gérants de salle",
  },
  "zh-Hans": {
    badge: "智能健身房",
    addressCta: "导航",
    titleBody: "下载 Fitliner，在应用内付款，然后一键开门。",
    benefits: "你还可以免费获得健身指导、社区、教练和更多奖励。",
    ios: "下载 iPhone 版",
    android: "下载 Android 版",
    iosBadgeTop: "下载于",
    googleBadgeTop: "下载于",
    note: "iOS 与 Android · 免费开始",
    publicPage: "健身房公开页面",
    liveStatus: "健身房实时状态",
    currentInGym: "当前在健身房内",
    currentInGymDescription: "当前在健身房的人数",
    reviews: "评价",
    reviewsSummary: "{count} 条评价 · {avg} / 5",
    address: "地址",
    addressMissing: "地址暂不可用。",
    navigate: "导航",
    contact: "联系方式",
    phone: "电话",
    email: "邮箱",
    contactMissing: "联系方式暂不可用。",
    links: "链接",
    website: "网站",
    facebook: "Facebook",
    instagram: "Instagram",
    tiktok: "TikTok",
    rules: "健身房规则",
    rulesDescription: "进入健身房前请阅读规则。",
    rulesCta: "打开规则",
    powered: "由 Fitliner 提供支持",
    operatorLink: "健身房经营者的手机门禁系统",
  },
};

function getCopy(locale: string) {
  return COPY[LOCALES.includes(locale as Locale) ? (locale as Locale) : "en"];
}

function cleanUrl(value: string | null) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  return trimmed.startsWith("http://") || trimmed.startsWith("https://")
    ? trimmed
    : `https://${trimmed}`;
}

function mapUrl(address: string | null) {
  if (!address) return null;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

function youtubeEmbedUrl(value: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value.trim());
    const hostname = url.hostname.replace(/^www\./, "");

    if (
      (hostname === "youtube.com" || hostname === "m.youtube.com") &&
      url.pathname === "/watch"
    ) {
      const videoId = url.searchParams.get("v");
      return videoId
        ? `https://www.youtube.com/embed/${videoId}?controls=0&rel=0&modestbranding=1&playsinline=1`
        : null;
    }

    if (hostname === "youtu.be") {
      const videoId = url.pathname.replace("/", "").trim();
      return videoId
        ? `https://www.youtube.com/embed/${videoId}?controls=0&rel=0&modestbranding=1&playsinline=1`
        : null;
    }

    if (hostname === "youtube.com" && url.pathname.startsWith("/embed/")) {
      url.searchParams.set("controls", "0");
      url.searchParams.set("rel", "0");
      url.searchParams.set("modestbranding", "1");
      url.searchParams.set("playsinline", "1");
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function concise(value: string, max: number) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}
const profile = cache(
  previewCache(
    async (slug: string) => {
      const [base, extra] = await Promise.all([
        supabase
          .rpc("get_public_gym_by_slug", { input_slug: slug })
          .maybeSingle<PublicGym>(),
        supabase.rpc("get_gym_site", { input_slug: slug }),
      ]);
      if (base.error) throw new Error("Gym lookup failed");
      if (extra.error) console.error("Gym site unavailable", extra.error.code);
      return { gym: base.data, site: extra.data };
    },
    ["gym-profile-v1"],
    { revalidate: 60 },
  ),
);
const live = previewCache(
  async (slug: string) => {
    const { data, error } = await supabase
      .rpc("get_public_gym_stats_by_slug", { input_slug: slug })
      .maybeSingle<PublicGymStats>();
    if (error) console.error("Gym stats unavailable", error.code);
    return data;
  },
  ["gym-stats-v1"],
  { revalidate: 30 },
);
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = params instanceof Promise ? await params : params;
  const slug = resolvedParams.slug;
  const locale = resolvedParams.locale;

  if (!LOCALES.includes(locale as Locale)) {
    return {};
  }

  const copy = getCopy(locale);

  const { gym, site } = await profile(slug);
  if (!gym) {
    return {
      title: "Fitliner",
      description: copy.titleBody,
      robots: { index: false, follow: false },
    };
  }

  const city =
    slovakGymAddress(gym.address)?.addressLocality ||
    gym.address?.split(",")[1]?.trim();
  const m = model(site, gym.id, locale as Locale);
  const kind = (
    {
      sk: "Fitness centrum",
      en: "Gym",
      de: "Fitnessstudio",
      fr: "Salle de sport",
      es: "Gimnasio",
      "zh-Hans": "健身房",
    } as const
  )[locale as Locale];
  const title = concise(
    [
      gym.name,
      [kind, city, m.c.always === true ? "24/7" : ""].filter(Boolean).join(" "),
    ].join(" – "),
    70,
  );
  const price =
    m.order.includes("prices") &&
    m.plans.length &&
    m.plans.every((p) => p.currency === m.plans[0].currency)
      ? m.t[12] +
        " " +
        m.plans.slice().sort((a, b) => a.amount - b.amount)[0].price
      : "";
  const description = concise(
    [
      gym.name,
      gym.address,
      price,
      m.field("tagline") ||
        m.field("description") ||
        [m.t[0], m.t[8], copy.contact].join(", "),
    ]
      .filter(Boolean)
      .join(" · "),
    160,
  );
  const {origin}=await gymRequest(gym.slug);
  const url = origin + "/" + locale;
  const version = Array.from(
    JSON.stringify([title, description, m.cover, m.photos[0], m.accent]),
  ).reduce((n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0, 0);
  const imageUrl =
    origin +
    "/gym-card/" +
    gym.slug +
    "/" +
    locale +
    "?v=" +
    version.toString(36);
  const image = shareImage(m.cover, imageUrl, title);
  const languages = gymAlternates(gym.slug,origin);

  return {
    title: { absolute: title },
    ...(iphoneEntryHref(gym.slug, locale, m.c) ? { itunes: null } : {}),
    description,
    alternates: {
      canonical: url,
      languages,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: gym.name,
      type: "website",
      locale: OPEN_GRAPH_LOCALES[locale as Locale],
      alternateLocale: LOCALES.filter((item) => item !== locale).map(
        (item) => OPEN_GRAPH_LOCALES[item],
      ),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image.url, alt: title }],
    },
  };
}

export default async function PublicGymLocalePage({ params }: PageProps) {
  const resolvedParams = params instanceof Promise ? await params : params;
  const slug = resolvedParams.slug;
  const locale = resolvedParams.locale;

  if (!LOCALES.includes(locale as Locale)) {
    notFound();
  }

  const copy = getCopy(locale);

  const [{ gym, site }, statsData, { data: promotions }] = await Promise.all([
    profile(slug),
    live(slug),
    supabase.rpc("get_public_gym_promotion", { input_slug: slug }),
  ]);
  if (!gym) notFound();
  const { t, c, order, title, plans, field, photos, accent, ink, cover, logo } =
    model(site, gym.id, locale as Locale);
  const stats = statsData ?? {
    current_users_count: 0,
    reviews_count: 0,
    reviews_avg: 0,
  };

  const addressMapUrl = mapUrl(gym.address);
  const websiteUrl = cleanUrl(gym.website);
  const facebookUrl = cleanUrl(gym.facebook);
  const instagramUrl = cleanUrl(gym.instagram);
  const tiktokUrl = cleanUrl(gym.tiktok);
  const tr = translator(gym.id, locale);
  const rawOffer = promotions?.[0];
  const iphoneHref = iphoneEntryHref(gym.slug, locale, c);
  const promotion = rawOffer && !isOldAnnualOffer(gym.slug, rawOffer) && {
    title: tr.offer(rawOffer.title),
    description: tr.offer(rawOffer.description),
  };
  const videoEmbedUrl = youtubeEmbedUrl(gym.public_video_url);
  const {origin}=await gymRequest(gym.slug);
  const gymUrl = `${origin}/${locale}`;
  const sameAs = [websiteUrl, facebookUrl, instagramUrl, tiktokUrl].filter(
    (value): value is string => Boolean(value),
  );
  const gymSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "HealthClub",
    "@id": `${origin}/#gym`,
    name: gym.name,
    url: gymUrl,
    address:
      slovakGymAddress(gym.address) ?? (gym.address?.trim() || undefined),
    hasMap: addressMapUrl ?? undefined,
    email: gym.contact_email ?? undefined,
    telephone: gym.contact_phone ?? undefined,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    isPartOf: { "@id": `${SITE_URL}/#website` },
  };

  if (stats.reviews_count > 0 && stats.reviews_avg > 0) {
    gymSchema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: stats.reviews_avg.toFixed(1),
      reviewCount: stats.reviews_count,
      bestRating: "5",
      worstRating: "1",
    };
  }

  const path = "/g/" + gym.slug + "/" + locale;
  const links = [
    ["Facebook", facebookUrl],
    ["Instagram", instagramUrl],
    ["TikTok", tiktokUrl],
    [gym.website, websiteUrl],
    [
      "WhatsApp",
      /^\d{7,15}$/.test(str(c.whatsapp))
        ? "https://wa.me/" + str(c.whatsapp)
        : null,
    ],
  ];
  const phone = str(gym.contact_phone),
    email = str(gym.contact_email);
  const hours = list(c.hours, 7).map(str);
  const capacity = Number(c.capacity);
  const features = list(c.features).map(str).map(tr.site).filter(Boolean);
  const faq = list(c.faq)
    .map(obj)
    .filter((f) => str(f.question) && str(f.answer))
    .map((f) => ({question: tr.site(str(f.question)), answer: tr.site(str(f.answer))}));
  const coaches = list(obj(site).trainers, 48)
    .map(obj)
    .filter((f) => str(f.name) && /^[a-z][a-z0-9-]{2,63}$/.test(str(f.slug)));
  const linkedNames = new Set(
    coaches.map((v) =>
      str(v.name).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(),
    ),
  );
  const manualCoaches = list(c.coaches, 12)
    .map(obj)
    .filter(
      (v) =>
        str(v.name) &&
        !linkedNames.has(
          str(v.name).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(),
        ),
    );
  const directory = [
    ...coaches.map((v) => ({
      name: str(v.name),
      bio: tr.bio(str(v.bio)),
      photo: https(v.photo),
      url: SITE_URL + "/trainers/" + str(v.slug) + "/" + locale,
    })),
    ...manualCoaches.map((v) => ({
      name: str(v.name),
      bio: tr.bio(str(v.bio)),
      photo: media(gym.id, v.photo),
      url: https(v.url),
    })),
  ];
  const reviews = list(obj(site).reviews, 3)
    .map(obj)
    .filter((r) => str(r.body))
    .map((r) => ({rating: r.rating, ...tr.review(str(r.title), str(r.body))}));
  const hasPrices = order.includes("prices") && plans.length > 0;
  const min = plans.slice().sort((a, b) => a.amount - b.amount)[0];
  const buy = https(c.buy);
  const destination =
    buy ||
    (order.includes("first")
      ? "#first"
      : phone
        ? "tel:" + phone.replace(/[^+0-9]/g, "")
        : email
          ? "mailto:" + email
          : undefined);
  const action =
    field("action") ||
    (hasPrices && plans.every((p) => p.currency === min.currency)
      ? t[12] + " " + min.price
      : hasPrices
        ? t[4]
        : order.includes("first")
          ? t[14]
          : copy.contact);
  const target = hasPrices ? "#prices" : destination;
  const go = target && (
    <a className="primary" href={target}>
      {action} ↗
    </a>
  );
  const nav = addressMapUrl && (
    <a
      className="outline"
      href={addressMapUrl}
      rel="noreferrer"
      target="_blank"
    >
      ↗ {copy.navigate}
    </a>
  );
  const lat = Number(c.lat),
    lng = Number(c.lng);
  const gps =
    str(c.lat) && str(c.lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  if (gps)
    gymSchema.geo = {
      "@type": "GeoCoordinates",
      latitude: lat,
      longitude: lng,
    };
  if (cover || photos.length)
    gymSchema.image = Array.from(
      new Set(
        [cover, ...(order.includes("gallery") ? photos : [])].filter(Boolean),
      ),
    );
  if (logo) gymSchema.logo = logo;
  if (c.always === true) gymSchema.openingHours = "Mo-Su 00:00-23:59";
  if (order.includes("features") && features.length)
    gymSchema.amenityFeature = features.map((name) => ({
      "@type": "LocationFeatureSpecification",
      name,
      value: true,
    }));
  if (order.includes("faq") && faq.length)
    gymSchema.subjectOf = {
      "@type": "FAQPage",
      inLanguage: locale,
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: str(f.question),
        acceptedAnswer: { "@type": "Answer", text: str(f.answer) },
      })),
    };
  if (order.includes("coaches") && directory.length)
    gymSchema.knowsAbout = directory.map((p) => ({
      "@type": "Person",
      name: p.name,
      url: p.url,
    }));

  if (field("description")) gymSchema.description = field("description");
  if (hasPrices)
    gymSchema.makesOffer = plans.map((p) => ({
      "@type": "Offer",
      name: p.name,
      price: p.amount / 100,
      priceCurrency: p.currency,
    }));
  if (!order.includes("reviews")) delete gymSchema.aggregateRating;
  const normalized = (value: string) =>
    value.toLowerCase().replace(/\s+/g, "").replace("zadarmo", "zdarma");
  const repeated =
    hasPrices &&
    promotion &&
    plans.some(
      (p) =>
        p.badge &&
        normalized(p.badge) === normalized(str(promotion.title)) &&
        str(promotion.description).includes(String(p.amount / 100)),
    );
  const buyLabel = (
    {
      sk: "Kúpiť",
      en: "Buy",
      de: "Kaufen",
      fr: "Acheter",
      es: "Comprar",
      "zh-Hans": "购买",
    } as const
  )[locale as Locale];
  const blocks: Record<(typeof sections)[number], ReactNode> = {
    stats: (statsData || c.always || hours.some(Boolean)) && (
      <div className="facts panel">
        {statsData && (
          <a href={path + "/traffic"}>
            <b>
              <i />
              {stats.current_users_count}
            </b>
            {title("stats")}
            {capacity > 0 && (
              <small>
                <progress
                  aria-label={t[23]}
                  max={capacity}
                  value={Math.min(capacity, stats.current_users_count)}
                />
                {t[23]}{" "}
                {Math.round((stats.current_users_count * 100) / capacity)}%
              </small>
            )}
          </a>
        )}
        {order.includes("reviews") &&
          stats.reviews_count > 0 &&
          stats.reviews_avg > 0 && (
            <a href={path + "/reviews"}>
              <b>
                <em>★</em> {stats.reviews_avg.toFixed(1)} / 5
              </b>
              {title("reviews")} ({stats.reviews_count})
            </a>
          )}
        {!!c.always ? (
          <span>
            <b>24/7</b>
            {t[11]}
          </span>
        ) : hours.some(Boolean) && order.includes("contact") ? (
          <a href="#contact">{t[11]} →</a>
        ) : null}
      </div>
    ),
    promotion: promotion && !repeated && (
      <a className="panel highlighted offer" href={path + "/akcia"}>
        <b>{promotion.title} ↗</b>
        <p>{str(promotion.description).slice(0, 240)}</p>
      </a>
    ),
    gallery: photos.length > 0 && (
      <Gallery
        photos={photos}
        title={title("gallery")}
        all={t[22]}
        close={t[20]}
      />
    ),
    video: videoEmbedUrl && (
      <iframe
        className="movie"
        loading="lazy"
        allowFullScreen
        title={gym.name}
        src={videoEmbedUrl}
      />
    ),
    prices: hasPrices && (
      <div className="cards">
        {plans.map((p) => (
          <article
            key={p.id}
            className={
              "panel " + (p.badge || p.id === c.featured ? "highlighted" : "")
            }
          >
            {p.badge ? (
              <mark>{p.badge}</mark>
            ) : (
              p.id === c.featured &&
              field("badge") && <mark>{field("badge")}</mark>
            )}
            <h3>{p.name}</h3>
            <strong>{p.price}</strong>
            <p>{p.description}</p>
            {p.manual && !p.link && !buy ? (
              <BuyGuide
                label={buyLabel}
                close={t[20]}
                locale={locale as Locale}
                gym={gym.name}
                photo={cover || photos[0] || "/images/audiences/gym.webp"}
                plan={p.name}
                price={p.price}
                approvalPhone={gym.slug === "skfitko" ? phone : undefined}
                iphoneHref={iphoneHref}
              />
            ) : (
              <a
                className="primary"
                href={
                  p.link ||
                  https(obj(c.links)[p.id]) ||
                  buy ||
                  path + "/permanentky"
                }
              >
                {p.link || https(obj(c.links)[p.id]) || buy ? buyLabel : t[13]}{" "}
                ↗
              </a>
            )}
          </article>
        ))}
      </div>
    ),
    features: features.length > 0 && (
      <div className="chips">
        {features.map((f, i) => (
          <span className="panel" key={i}>
            ✓ {f}
          </span>
        ))}
      </div>
    ),
    first: (
      <div className="panel start">
        <div>
          <h2>{title("first")}</h2>
          {[14, 15, 16].map((n, i) => (
            <p key={n}>
              <b>{i + 1}</b>
              {field("step" + i) || t[n]}
            </p>
          ))}
        </div>
        <Image
          className="phone"
          src="/app_screen.png"
          width={200}
          height={380}
          alt="Fitliner"
        />
        <div className="stores">
          {[
            iphoneHref ?? "https://apps.apple.com/sk/app/fitliner/id6760855966",
            "https://play.google.com/store/apps/details?id=com.fitliner.app",
          ].map((href, i) => (
            <a key={href} href={href} className="outline">
              <Image
                src={i ? "/badge/googleplay.png" : "/badge/appstore.png"}
                width={26}
                height={26}
                alt=""
              />
              {i ? "Google Play" : "App Store"}
            </a>
          ))}
          {!iphoneHref && <Image
            unoptimized
            className="qr"
            src="/gym-download.svg"
            alt={t[14]}
            width={104}
            height={104}
          />}
        </div>
      </div>
    ),
    coaches: directory.length > 0 && (
      <div className="cards">
        {directory.map((v, i) => {
          const photo = v.photo;
          return (
            <article key={i} className="panel">
              {photo ? (
                <Image
                  unoptimized
                  src={photo}
                  alt={str(v.name)}
                  width={420}
                  height={310}
                />
              ) : (
                <span className="initials" aria-hidden="true">
                  {v.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((word) => word[0])
                    .join("")}
                </span>
              )}
              <div>
                <h3>{str(v.name)}</h3>
                <p>{str(v.bio)}</p>
                {https(v.url) && <a href={https(v.url)}>{t[24]} ↗</a>}
              </div>
            </article>
          );
        })}
      </div>
    ),
    reviews: stats.reviews_avg > 0 && (
      <>
        <div className="cards">
          {reviews.map((r, i) => (
            <article key={i} className="panel">
              <em>
                {"★".repeat(Math.min(5, Math.max(0, Number(r.rating) || 0)))}
              </em>
              <h3>{str(r.title)}</h3>
              <p>{str(r.body).slice(0, 600)}</p>
              {r.note && <small>{r.note}</small>}
            </article>
          ))}
        </div>
        <a className="more" href={path + "/reviews"}>
          {copy.reviews} ({stats.reviews_count}) →
        </a>
      </>
    ),
    faq:
      faq.length > 0 &&
      faq.map((f, i) => (
        <details className="panel" key={i}>
          <summary>{str(f.question)}</summary>
          <p>{str(f.answer)}</p>
        </details>
      )),
    contact: (gps ||
      gym.address ||
      phone ||
      email ||
      gym.rules_text ||
      links.some((l) => l[1]) ||
      hours.some(Boolean) ||
      !!c.always) && (
      <div className="panel contacts">
        <div>
          {gym.address && <h3>{gym.address}</h3>}
          {field("parking") && <p>{field("parking")}</p>}
          {nav}
          {phone && (
            <a href={"tel:" + phone.replace(/[^+0-9]/g, "")}>{phone}</a>
          )}
          {email && <a href={"mailto:" + email}>{email}</a>}
          {links.map(
            ([label, url]) =>
              url && (
                <a key={url} href={url} rel="noreferrer">
                  {label} ↗
                </a>
              ),
          )}
          {gym.rules_text && <a href={path + "/rules"}>{copy.rules} →</a>}
        </div>
        {(c.always || hours.some(Boolean)) && (
          <div>
            <h3>{t[11]}</h3>
            {c.always
              ? "24/7"
              : hours.map(
                  (h, i) =>
                    h && (
                      <p key={i}>
                        {t[21].split(" ")[i]}　{h}
                      </p>
                    ),
                )}
          </div>
        )}
        {!gps && gym.address && (
          <iframe
            loading="lazy"
            referrerPolicy="no-referrer"
            title={copy.address}
            src={
              "https://maps.google.com/maps?output=embed&z=16&q=" +
              encodeURIComponent(gym.address)
            }
          />
        )}
        {gps && (
          <iframe
            loading="lazy"
            title={copy.address}
            src={
              "https://www.openstreetmap.org/export/embed.html?bbox=" +
              [lng - 0.006, lat - 0.004, lng + 0.006, lat + 0.004].join(",") +
              "&marker=" +
              lat +
              "," +
              lng
            }
          />
        )}
      </div>
    ),
  };
  const menu = order
    .filter(
      (k) =>
        ["gallery", "prices", "coaches", "contact"].includes(k) && blocks[k],
    )
    .map((k) => (
      <a key={k} href={"#" + k}>
        {title(k)}
      </a>
    ));
  return (
    <main
      id="gym-top"
      className={
        "gymSite " + (c.light ? "light" : "") + " " + (c.square ? "square" : "")
      }
      style={{ "--accent": accent, "--ink": ink } as CSSProperties}
    >
      <JsonLd data={gymSchema} />
      <header>
        <div className="wrap">
          <a href={path} className="brand">
            {logo ? (
              <Image
                src={logo}
                unoptimized
                width={240}
                height={78}
                alt={gym.name}
              />
            ) : (
              gym.name
            )}
          </a>
          <nav>{menu}</nav>
          <details>
            <summary>{LOCALE_LABELS[locale as Locale]} ▾</summary>
            <div>
              {LOCALES.map((l) => (
                <a key={l} href={"/g/" + gym.slug + "/" + l}>
                  {LOCALE_LABELS[l]}
                </a>
              ))}
            </div>
          </details>
          {menu.length > 0 && (
            <details className="mobileMenu">
              <summary aria-label="Menu">☰</summary>
              <div>{menu}</div>
            </details>
          )}
          {go}
        </div>
      </header>
      <div className={cover ? "hero" : "hero emptyHero"}>
        {cover && (
          <Image
            unoptimized
            priority
            alt=""
            fill
            src={cover}
            style={{
              objectPosition: "50% " + (Number(c.focus ?? 50) || 0) + "%",
            }}
          />
        )}
        <div className="wrap">
          {!!c.always && (
            <b>
              <i />
              {
                (
                  {
                    sk: "Otvorené",
                    en: "Open",
                    de: "Geöffnet",
                    fr: "Ouvert",
                    es: "Abierto",
                    "zh-Hans": "营业中",
                  } as const
                )[locale as Locale]
              }{" "}
              24/7
            </b>
          )}
          <h1>{gym.name}</h1>
          {gym.address && (
            <p className="location">
              <svg
                aria-hidden="true"
                width="20"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {slovakGymAddress(gym.address)
                ? [
                    slovakGymAddress(gym.address)?.addressLocality,
                    slovakGymAddress(gym.address)?.streetAddress,
                  ].join(" · ")
                : gym.address}
            </p>
          )}
          <h3>
            {field("tagline") || (str(c.area) ? str(c.area) + " m²" : "")}
          </h3>
          <div>
            {go}
            {nav}
          </div>
        </div>
      </div>
      <div className="wrap body">
        {field("description") && (
          <p className="intro">{field("description")}</p>
        )}
        {order.map((k) =>
          blocks[k] ? (
            <section key={k} id={k}>
              {!["stats", "promotion", "first", "video"].includes(k) && (
                <h2>{title(k)}</h2>
              )}
              {blocks[k]}
            </section>
          ) : null,
        )}
        <footer>
          <span>
            © {new Date().getFullYear()} {gym.name}
          </span>
          <div>
            {order.includes("contact") && blocks.contact && (
              <a href="#contact">{copy.contact}</a>
            )}
            <a href={path + "/rules"}>{copy.rules}</a>
            <a href="#gym-top">
              {
                {
                  sk: "Späť hore",
                  en: "Back to top",
                  de: "Nach oben",
                  fr: "Retour en haut",
                  es: "Volver arriba",
                  "zh-Hans": "返回顶部",
                }[locale]
              }{" "}
              ↑
            </a>
          </div>
          <a className="signature" href={SITE_URL + "/" + locale}>
            <b>FITLINER</b>
            <sup>™</sup>
          </a>
        </footer>
      </div>
      {go && <div className="stickyBuy">{go}</div>}
    </main>
  );
}
