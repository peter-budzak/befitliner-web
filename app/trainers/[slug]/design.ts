import { cache } from "react";
import { headers } from "next/headers";
import { loadTrainerSite } from "@/lib/trainer-site";
import { SITE_URL } from "@/lib/seo";
import {
  model,
  obj,
  str,
  list,
  https,
  media as gymMedia,
} from "../../g/[slug]/[locale]/site";
import { trainerPath, type TrainerLocale } from "../trainer-locale";

export const sections = [
  "features",
  "about",
  "gallery",
  "video",
  "prices",
  "reviews",
  "faq",
  "contact",
] as const;
const copy = {
  sk: "Ako trénujeme|Recenzie|Časté otázky|Kontakt|Pozrieť tréningy|Napísať správu|Dohodnúť termín|Zavrieť",
  en: "Training gallery|Reviews|FAQ|Contact|View training|Send message|Arrange a session|Close",
  de: "Training|Bewertungen|FAQ|Kontakt|Training ansehen|Nachricht senden|Termin vereinbaren|Schließen",
  es: "Galería|Reseñas|Preguntas frecuentes|Contacto|Ver entrenamientos|Enviar mensaje|Concertar una cita|Cerrar",
  fr: "Galerie|Avis|Questions fréquentes|Contact|Voir les séances|Envoyer un message|Prendre rendez-vous|Fermer",
  "zh-Hans": "训练相册|评价|常见问题|联系|查看训练|发送消息|预约时间|关闭",
  pl: "Galeria|Opinie|FAQ|Kontakt|Zobacz treningi|Napisz wiadomość|Umów termin|Zamknij",
  hu: "Galéria|Vélemények|GYIK|Kapcsolat|Edzések|Üzenet küldése|Időpont egyeztetése|Bezárás",
  ro: "Galerie|Recenzii|Întrebări|Contact|Vezi antrenamente|Trimite mesaj|Stabilește o dată|Închide",
  sl: "Galerija|Mnenja|Pogosta vprašanja|Kontakt|Oglej si treninge|Pošlji sporočilo|Dogovori se za termin|Zapri",
  hr: "Galerija|Recenzije|Česta pitanja|Kontakt|Pogledaj treninge|Pošalji poruku|Dogovori termin|Zatvori",
  bg: "Галерия|Отзиви|Въпроси|Контакт|Виж тренировките|Изпрати съобщение|Уговори час|Затвори",
  el: "Συλλογή|Κριτικές|Συχνές ερωτήσεις|Επικοινωνία|Προπονήσεις|Μήνυμα|Κλείσε ραντεβού|Κλείσιμο",
  it: "Galleria|Recensioni|FAQ|Contatti|Vedi allenamenti|Invia messaggio|Concorda un appuntamento|Chiudi",
};
const gymPhotos = cache(async (gym: string, trainer: string) => {
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(gym)) return [];
  async function rpc(name: string) {
    const r = await fetch(
      process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/" + name,
      {
        method: "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ input_slug: gym }),
        cache: "no-store",
        signal: AbortSignal.timeout(2200),
      },
    );
    if (!r.ok) throw Error("Gym gallery unavailable");
    return r.json();
  }
  try {
    const [base, site] = await Promise.all([
      rpc("get_public_gym_by_slug"),
      rpc("get_gym_site"),
    ]);
    const id = base?.[0]?.id;
    if (
      !id ||
      !site?.trainers?.some((t: { slug: string }) => t.slug === trainer) ||
      list(site?.content?.hidden).includes("gallery")
    )
      return [];
    return list(site?.content?.photos, 3)
      .map((f) => gymMedia(id, f))
      .filter((x): x is string => !!x);
  } catch {
    return [];
  }
});
const read = cache((slug: string) => loadTrainerSite(slug).catch(() => null));
export async function design(slug: string, locale: TrainerLocale) {
  const site = await read(slug);
  const host = (await headers()).get("x-fitliner-trainer-host");
  const base = site?.hostname ? "https://" + site.hostname : "";
  const canonical = (lang: TrainerLocale) =>
    base ? base + "/" + lang : SITE_URL + trainerPath(slug, lang);
  const path = (lang: TrainerLocale) =>
    host ? "/" + lang : trainerPath(slug, lang);
  const c = obj(site?.content);
  const field = (k: string) => str(obj(c[locale])[k]) || str(c[k]);
  const media = (file: unknown) =>
    site && /^\d{10,20}\.(jpg|png|webp)$/.test(str(file))
      ? process.env.NEXT_PUBLIC_SUPABASE_URL +
        "/storage/v1/object/public/trainer-site/" +
        site.id +
        "/" +
        str(file)
      : undefined;
  const photos = list(c.photos, 10)
    .map(media)
    .filter((x): x is string => !!x);
  if (!photos.length) photos.push(...(await gymPhotos(str(c.gymSlug), slug)));
  const { accent, ink } = model(
    { content: { color: c.color } },
    "trainer",
    "en",
  );
  const order = [...new Set([...list(c.order), ...sections])].filter(
    (k): k is (typeof sections)[number] =>
      sections.some((v) => v === k) && !list(c.hidden).includes(k),
  );
  const pairs = (key: string) =>
    field(key)
      .split("\n")
      .map((s) => s.split("|").map((x) => x.trim()))
      .filter((x) => x[0] && x[1])
      .slice(0, 12);
  const video = https(c.video)?.match(
    /^https:\/\/(?:(?:www\.)?youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?:[?&]|$)/,
  )?.[1];
  return {
    field,
    order,
    photos,
    accent,
    ink,
    video,
    canonical,
    path,
    host,
    pairs,
    labels: copy[locale].split("|"),
    cover: media(c.cover),
    logo: media(c.logo),
    square: c.square === true,
    light: c.light === true,
  };
}
