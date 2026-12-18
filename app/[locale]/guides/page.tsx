import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/json-ld";
import {
  GUIDE_LOCALES,
  guideHome,
  guideLabels,
  guideLanguages,
  guidesForLocale,
  isGuideLocale,
} from "@/lib/guides";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { PARTNER_LANGUAGE_NAMES } from "@/lib/partners/locales";

type PageProps = { params: Promise<{ locale: string }> };
export function generateStaticParams() {
  return GUIDE_LOCALES.map((locale) => ({ locale }));
}
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isGuideLocale(locale)) return {};
  const t = guideLabels(locale);
  return pageMetadata({
    locale,
    path: "guides",
    title: t.title,
    description: t.description,
    languages: guideLanguages(),
  });
}
export default async function GuidesPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isGuideLocale(locale)) notFound();
  const t = guideLabels(locale),
    guides = guidesForLocale(locale);
  const url = `${SITE_URL}/${locale}/guides`;
  return (
    <main className="min-h-screen bg-[#0B0B0D] text-white">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${url}#page`,
          name: t.title,
          url,
          inLanguage: locale,
          hasPart: guides.map((guide) => ({
            "@type": "Article",
            headline: guide.title,
            description: guide.description,
            url: `${url}/${guide.slug}`,
          })),
        }}
      />
      <div className="mx-auto max-w-5xl px-6 py-12 sm:px-8 sm:py-18">
        <nav
          className="flex flex-wrap items-center justify-between gap-4 text-sm"
          aria-label={t.language}
        >
          <Link
            className="text-white/65 hover:text-white"
            href={guideHome(locale)}
          >
            ← {t.back}
          </Link>
          <details className="relative">
            <summary className="cursor-pointer py-2">
              {PARTNER_LANGUAGE_NAMES[locale]} ▾
            </summary>
            <ul className="absolute right-0 z-10 w-52 rounded-xl border border-white/20 bg-[#17151e] p-3">
              {GUIDE_LOCALES.map((l) => (
                <li key={l}>
                  <a
                    className="block px-3 py-2 hover:text-[#C4B5FD]"
                    href={`/${l}/guides`}
                    hrefLang={l}
                    lang={l}
                    aria-current={l === locale ? "page" : undefined}
                  >
                    {PARTNER_LANGUAGE_NAMES[l]}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </nav>
        <header className="mt-10 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A78BFA]">
            Fitliner
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-[-0.04em] sm:text-6xl">
            {t.heading}
          </h1>
          <p className="mt-6 text-lg leading-8 text-white/75">{t.intro}</p>
        </header>
        <section className="mt-12 grid gap-5" aria-label={t.guides}>
          {guides.map((guide) => (
            <article
              key={guide.slug}
              className="rounded-[2rem] border border-white/10 bg-white/5 p-7 sm:p-9"
            >
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A78BFA]">
                {guide.eyebrow}
              </p>
              <h2 className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">
                <Link
                  className="hover:text-[#C4B5FD]"
                  href={`/${locale}/guides/${guide.slug}`}
                >
                  {guide.title}
                </Link>
              </h2>
              <p className="mt-4 max-w-3xl leading-7 text-white/70">
                {guide.description}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
                <span className="text-white/60">{guide.readingTime}</span>
                <Link
                  className="font-semibold text-[#B9A1FF] hover:text-white"
                  href={`/${locale}/guides/${guide.slug}${guide.example ? '#worked-example' : ''}`}
                >
                  {guide.example?.heading ?? t.read} →
                </Link>
                {guide.portionCalculator && (
                  <Link className="text-[#B9A1FF] underline underline-offset-4" href={`/${locale}/guides/${guide.slug}#portion-calculator`}>
                    {guide.portionCalculator.heading}
                  </Link>
                )}
              </div>
            </article>
          ))}
        </section>
        <Link
          className="mt-10 inline-flex rounded-xl border border-white/20 px-5 py-3 text-[#C4B5FD]"
          href={`/${locale}/features`}
        >
          {t.features} →
        </Link>
      </div>
    </main>
  );
}
