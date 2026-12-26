import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { gymRequest } from "@/lib/gym-request";
import { supabase } from "@/lib/supabase";
import { obj } from "../site";
import { iphoneEntryHref } from "../skfitko";

const copy = {
  sk: {
    title: "Ideš k nám prvýkrát a máš iPhone?",
    intro: "Fitliner je v App Store dočasne nedostupný. Na vstup do ŠK FITKO môžeš použiť TTLock.",
    download: "Stiahni si TTLock z App Store",
    call: "Zavolaj správcovi na",
    activate: "Správca ti v TTLock aktivuje alebo predĺži vstup.",
    enter: "Pri dverách zapni Bluetooth a otvor si ich cez TTLock.",
    installed: "Ak už máš Fitliner nainštalovaný, používaj ho ďalej ako doteraz.",
  },
  en: {
    title: "Visiting for the first time with an iPhone?",
    intro: "Fitliner is temporarily unavailable on the App Store. You can use TTLock to enter ŠK FITKO.",
    download: "Download TTLock from the App Store",
    call: "Call the gym administrator at",
    activate: "They’ll activate or extend your access in TTLock.",
    enter: "At the entrance, turn on Bluetooth and open the door with TTLock.",
    installed: "If you already have Fitliner installed, keep using it as usual.",
  },
  de: {
    title: "Zum ersten Mal mit dem iPhone bei uns?",
    intro: "Fitliner ist vorübergehend nicht im App Store verfügbar. Für den Zutritt zu ŠK FITKO kannst du TTLock nutzen.",
    download: "TTLock aus dem App Store laden",
    call: "Ruf die Studioleitung an",
    activate: "Sie schaltet deinen Zugang in TTLock frei oder verlängert ihn.",
    enter: "Schalte am Eingang Bluetooth ein und öffne die Tür mit TTLock.",
    installed: "Wenn du Fitliner schon installiert hast, nutze die App wie gewohnt.",
  },
  es: {
    title: "¿Vienes por primera vez y tienes un iPhone?",
    intro: "Fitliner no está disponible temporalmente en el App Store. Puedes entrar en ŠK FITKO con TTLock.",
    download: "Descarga TTLock del App Store",
    call: "Llama al responsable del gimnasio",
    activate: "Te activará o renovará el acceso en TTLock.",
    enter: "Al llegar, activa el Bluetooth y abre la puerta con TTLock.",
    installed: "Si ya tienes Fitliner instalado, sigue usándolo como siempre.",
  },
  fr: {
    title: "Tu viens pour la première fois avec un iPhone ?",
    intro: "Fitliner est temporairement indisponible sur l’App Store. Tu peux utiliser TTLock pour entrer chez ŠK FITKO.",
    download: "Télécharge TTLock sur l’App Store",
    call: "Appelle le responsable de la salle",
    activate: "Il activera ou prolongera ton accès dans TTLock.",
    enter: "À l’entrée, active le Bluetooth et ouvre la porte avec TTLock.",
    installed: "Si Fitliner est déjà installé sur ton iPhone, continue à l’utiliser comme d’habitude.",
  },
  "zh-Hans": {
    title: "第一次来健身，用的是 iPhone？",
    intro: "Fitliner 暂时无法从 App Store 下载。你可以使用 TTLock 进入 ŠK FITKO。",
    download: "从 App Store 下载 TTLock",
    call: "致电健身房管理员",
    activate: "管理员会在 TTLock 中为你开通或延长入场权限。",
    enter: "到达入口后，打开蓝牙，用 TTLock 开门。",
    installed: "如果已经安装了 Fitliner，可以照常使用。",
  },
};

export const metadata: Metadata = {
  title: { absolute: "ŠK FITKO · iPhone" },
  robots: { index: false },
  itunes: null,
};

export default async function IphoneEntryPage({ params }: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  if (slug !== "skfitko" || !Object.hasOwn(copy, locale)) notFound();
  const { data, error } = await supabase.rpc("get_gym_site", { input_slug: slug });
  if (error) throw new Error("Gym site unavailable");
  if (!iphoneEntryHref(slug, locale, obj(obj(data).content)))
    redirect("https://apps.apple.com/sk/app/fitliner/id6760855966");
  const t = copy[locale as keyof typeof copy];
  const { origin } = await gymRequest(slug);
  const link = "font-semibold text-violet-300 underline underline-offset-4 hover:text-white";
  return (
    <main className="min-h-screen bg-[#09090c] px-5 py-10 font-sans text-white sm:py-16">
      <div className="mx-auto max-w-xl">
        <a className={link} href={origin + "/" + locale}>← ŠK FITKO</a>
        <h1 className="mt-10 text-4xl leading-tight font-bold tracking-tight">{t.title}</h1>
        <p className="mt-4 leading-relaxed text-zinc-300">{t.intro}</p>
        <ol className="mt-6 list-decimal space-y-5 rounded-2xl border border-white/15 bg-[#16161b] py-6 pr-5 pl-12 leading-relaxed marker:font-semibold marker:text-violet-300">
          <li><a className={link} href="https://apps.apple.com/sk/app/ttlock/id1033046018">{t.download}</a></li>
          <li>{t.call} <a className={link + " whitespace-nowrap"} href="tel:+421944629969">
            {locale === "sk" ? "0944 629 969" : "+421 944 629 969"}
          </a>. {t.activate}</li>
          <li>{t.enter}</li>
        </ol>
        <p className="mt-6 leading-relaxed text-zinc-300">{t.installed}</p>
      </div>
    </main>
  );
}
