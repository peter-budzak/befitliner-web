import { translator } from "./translations";
export const sections = [
  "stats",
  "promotion",
  "gallery",
  "video",
  "prices",
  "features",
  "first",
  "coaches",
  "reviews",
  "faq",
  "contact",
] as const;
export const messages = {
  sk: "Práve vo fitku|Akcia|Naše priestory|Video|Cenník|Vybavenie a služby|Tvoj prvý tréning|Osobní tréneri|Recenzie|Časté otázky|Kontakt|Otváracie hodiny|Kúpiť vstup od|Vybrať|Stiahni si Fitliner|Vyber si členstvo|Otvor si dvere mobilom||||Zavrieť|Po Ut St Št Pi So Ne|Všetky fotky|Obsadenosť|Otvoriť profil",
  en: "In the gym now|Special offer|Our gym|Video|Prices|Equipment and services|Your first visit|Personal trainers|Reviews|FAQ|Contact|Opening hours|Entry from|Choose|Download Fitliner|Choose a pass|Open the door with your phone||||Close|Mon Tue Wed Thu Fri Sat Sun|All photos|Occupancy|View profile",
  de: "Jetzt im Studio|Angebot|Unser Studio|Video|Preise|Ausstattung|Dein erster Besuch|Personal Trainer|Bewertungen|Häufige Fragen|Kontakt|Öffnungszeiten|Eintritt ab|Auswählen|Fitliner laden|Mitgliedschaft wählen|Tür per Handy öffnen||||Schließen|Mo Di Mi Do Fr Sa So|Alle Fotos|Auslastung|Profil",
  es: "Ahora en el gimnasio|Oferta|Instalaciones|Vídeo|Precios|Equipamiento y servicios|Tu primera visita|Entrenadores|Reseñas|Preguntas frecuentes|Contacto|Horario|Entrada desde|Elegir|Descarga Fitliner|Elige tu pase|Abre la puerta con el móvil||||Cerrar|Lu Ma Mi Ju Vi Sá Do|Todas las fotos|Ocupación|Ver perfil",
  fr: "En salle|Offre|Notre salle|Vidéo|Tarifs|Équipements et services|Première visite|Coachs|Avis|Questions fréquentes|Contact|Horaires|Entrée dès|Choisir|Télécharge Fitliner|Choisis ton abonnement|Ouvre la porte avec ton téléphone||||Fermer|Lun Mar Mer Jeu Ven Sam Dim|Toutes les photos|Occupation|Voir le profil",
  "zh-Hans":
    "当前人数|优惠|场馆|视频|价格|设备与服务|首次训练|私人教练|评价|常见问题|联系方式|营业时间|入场价|选择|下载 Fitliner|选择会员方案|用手机开门||||关闭|周一 周二 周三 周四 周五 周六 周日|所有照片|使用率|查看资料",
};
export function str(x: unknown) {
  return typeof x === "string" ? x.trim() : "";
}
export function obj(x: unknown): Record<string, unknown> {
  return x && typeof x === "object" && !Array.isArray(x)
    ? (x as Record<string, unknown>)
    : {};
}
export function list(x: unknown, limit = 30): unknown[] {
  return Array.isArray(x) ? x.slice(0, limit) : [];
}
export function https(x: unknown) {
  try {
    const u = new URL(str(x));
    if (u.protocol === "https:" && !u.username && !u.password) return u.href;
  } catch {}
}
export function media(gym: string, x: unknown) {
  const file = str(x);
  if (/^\d{10,20}\.(jpg|webp|png)$/.test(file))
    return (
      process.env.NEXT_PUBLIC_SUPABASE_URL +
      "/storage/v1/object/public/gym-site/" +
      gym +
      "/" +
      file
    );
}
export function model(
  raw: unknown,
  gym: string,
  locale: keyof typeof messages,
) {
  const data = obj(raw),
    c = obj(data.content),
    t = messages[locale].split("|");
  const translate = translator(gym, locale).site;
  const field = (key: string) => str(obj(c[locale])[key]) || translate(str(c[key]));
  const hidden = list(c.hidden);
  const order = Array.from(new Set([...list(c.order), ...sections])).filter(
    (id): id is (typeof sections)[number] =>
      sections.some((s) => s === id) && !hidden.includes(id),
  );
  const title = (key: (typeof sections)[number]) =>
    field(key + "Title") || t[sections.indexOf(key)];
  const photos = list(c.photos, 10)
    .map((x) => media(gym, x))
    .filter((x): x is string => !!x);
  const manual = list(c.manual)
    .map(obj)
    .map((row, i) => {
      const value = str(row.amount).replace(",", ".");
      return {
        ...row,
        id: "manual-" + i,
        manual: true,
        price_minor: /^\d{1,7}(\.\d{1,2})?$/.test(value)
          ? Math.round(Number(value) * 100)
          : null,
      };
    });
  const plans = [...list(data.products), ...manual].map(obj).flatMap((p) => {
    if (
      typeof p.price_minor !== "number" ||
      p.price_minor < 0 ||
      !str(p.name) ||
      !/^[A-Za-z]{3}$/.test(str(p.currency))
    )
      return [];
    const currency = str(p.currency).toUpperCase();
    const fmt = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return [
      {
        manual: p.manual === true,
        link: https(p.url),
        badge: translate(str(p.badge)),
        name: translate(str(p.name)),
        description: translate(str(p.description)),
        price: fmt.format(p.price_minor / 100),
        amount: p.price_minor,
        currency,
        id: str(p.id),
      },
    ];
  });
  const accent = /^#[\da-fA-F]{6}$/.test(str(c.color))
    ? str(c.color)
    : "#8b5cf6";
  const rgb = accent
    .slice(1)
    .match(/../g)!
    .map((v) => parseInt(v, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const ink =
    accent.toLowerCase() === "#8b5cf6"
      ? "white"
      : rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.18
        ? "#08080d"
        : "white";
  return {
    c,
    t,
    field,
    order,
    title,
    photos,
    plans,
    accent,
    ink,
    cover: media(gym, c.cover),
    logo: media(gym, c.logo),
  };
}

export function shareImage(cover: string | undefined, fallback: string, alt: string) {
  // The uploaded photo has its own dimensions. Only the generated card is 1200×630.
  if (cover) return { url: cover, alt };
  return { url: fallback, alt, type: "image/png", width: 1200, height: 630 };
}
