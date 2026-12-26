import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/json-ld";
import PortionCalculator from "@/components/portion-calculator";
import WiringDiagrams from "@/components/wiring-diagrams";
import {
  GUIDES,
  GUIDE_LOCALES,
  guideHome,
  guideLabels,
  guideLanguages,
  guidesForLocale,
  isGuideLocale,
  isGuideSlug,
} from "@/lib/guides";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { PARTNER_LANGUAGE_NAMES } from "@/lib/partners/locales";

type PageProps = { params: Promise<{ locale: string; slug: string }> };
export function generateStaticParams() {
  return GUIDE_LOCALES.flatMap((locale) =>
    guidesForLocale(locale).map((guide) => ({ locale, slug: guide.slug })),
  );
}
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isGuideLocale(locale) || !isGuideSlug(slug)) return {};
  const guide = GUIDES[locale][slug];
  if (!guide) return {};
  const metadata = pageMetadata({
        locale,
        path: `guides/${slug}`,
        title: guide.title,
        description: guide.description,
        image: guide.images || guide.wiringDiagrams ? '/og/fitliner-gym-access-v3.jpg' : undefined,
        languages: guideLanguages(slug),
      });
  return {...metadata, keywords: guide.keywords};
}
export default async function GuidePage({ params }: PageProps) {
  const { locale, slug } = await params;
  if (!isGuideLocale(locale) || !isGuideSlug(slug)) notFound();
  const guide = GUIDES[locale][slug];
  if (!guide) notFound();
  const t = guideLabels(locale),
    url = `${SITE_URL}/${locale}/guides/${slug}`;
  const published = guide.publishedAt ?? "2026-07-28",
    modified = guide.modifiedAt ?? published;
  const alternates = guideLanguages(slug);
  const related = guidesForLocale(locale).filter(
    (other) => other.slug !== slug,
  );
  return (
    <main className={`min-h-screen bg-[#0B0B0D] text-white${guide.wiringDiagrams ? ' wiring-guide-page' : ''}`}>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            "@id": `${url}#article`,
            headline: guide.title,
            description: guide.description,
            url,
            mainEntityOfPage: url,
            inLanguage: locale,
            datePublished: published,
            dateModified: modified,
            author: {
              "@type": "Organization",
              "@id": `${SITE_URL}/#organization`,
              name: "Fitliner Product Team",
            },
            publisher: { "@id": `${SITE_URL}/#organization` },
            image: guide.images?.map((image) => `${SITE_URL}${image.src}`) ?? [`${SITE_URL}/og/${guide.wiringDiagrams ? 'fitliner-gym-access-v3.jpg' : 'gym-default.png'}`],
            keywords: guide.keywords?.join(", "),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Fitliner",
                item: `${SITE_URL}${guideHome(locale)}`,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: t.guides,
                item: `${SITE_URL}/${locale}/guides`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: guide.title,
                item: url,
              },
            ],
          },
          ...(guide.connectionTables ? [{
            "@context": "https://schema.org",
            "@type": "HowTo",
            "@id": `${url}#howto`,
            name: guide.title,
            description: guide.description,
            image: guide.images?.map((image) => `${SITE_URL}${image.src}`),
            inLanguage: locale,
            step: guide.sections.map((section, index) => ({
              "@type": "HowToStep",
              position: index + 1,
              name: section.heading,
              text: [...section.paragraphs, ...(section.bullets ?? [])].join(" "),
            })),
          }] : []),
          ...(guide.faq ? [{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "@id": `${url}#faq`,
            inLanguage: locale,
            mainEntity: guide.faq.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: {"@type": "Answer", text: item.answer},
            })),
          }] : []),
        ]}
      />
      <div className={`mx-auto max-w-4xl px-6 py-12 sm:px-8 sm:py-18${guide.wiringDiagrams ? ' wiring-guide-content' : ''}`}>
        <nav aria-label={t.guides} className="text-sm text-white/65">
          <Link href={guideHome(locale)}>Fitliner</Link>
          <span aria-hidden className="mx-2">
            /
          </span>
          <Link href={`/${locale}/guides`}>{t.guides}</Link>
        </nav>
        <nav
          aria-label={t.language}
          className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm"
        >
          {GUIDE_LOCALES.filter((l) => alternates[l]).map((l) => (
            <a
              key={l}
              href={new URL(alternates[l]).pathname}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "page" : undefined}
              className={
                l === locale
                  ? "font-semibold text-white"
                  : "text-[#C4B5FD] hover:text-white"
              }
            >
              {PARTNER_LANGUAGE_NAMES[l]}
            </a>
          ))}
        </nav>
        <article className="mt-10">
          <header className="border-b border-white/10 pb-9">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A78BFA]">
              {guide.eyebrow}
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-[1.12] tracking-[-0.04em] sm:text-5xl">
              {guide.title}
            </h1>
            <p className="mt-6 text-lg leading-8 text-white/75">
              {guide.intro}
            </p>
            {guide.portionCalculator && (
              <a href="#portion-calculator" className="mt-4 inline-block text-[#C4B5FD] underline underline-offset-4">
                {guide.portionCalculator.heading}
              </a>
            )}
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/60">
              <span>{guide.readingTime}</span>
              <time dateTime={modified}>
                {t.updated}:{" "}
                {new Intl.DateTimeFormat(locale, {
                  dateStyle: "long",
                  timeZone: "UTC",
                }).format(new Date(modified))}
              </time>
              <span>Fitliner Product Team</span>
            </div>
          </header>
          {guide.wiringDiagrams && <WiringDiagrams guide={guide} locale={locale}/>}
          {guide.images && (
            <section className="mt-9 grid gap-6 sm:grid-cols-2" aria-label={guide.eyebrow}>
              {guide.images.map((image) => (
                <figure key={image.src} className="overflow-hidden rounded-3xl border border-white/10 bg-white/5">
                  <a href={image.src} target="_blank" rel="noreferrer">
                    <Image
                      src={image.src}
                      alt={image.alt}
                      width={2480}
                      height={3508}
                      sizes="(max-width: 640px) 92vw, 430px"
                      className="h-auto w-full"
                    />
                  </a>
                  <figcaption className="p-5">
                    <h2 className="text-lg font-bold">{image.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-white/65">{image.caption}</p>
                    <a className="mt-3 inline-flex text-sm font-semibold text-[#C4B5FD] underline underline-offset-4" href={image.src} download>
                      {image.download}
                    </a>
                  </figcaption>
                </figure>
              ))}
            </section>
          )}
          {guide.example && (
            <section id="worked-example" aria-labelledby="example-heading" className="mt-9 scroll-mt-6">
              <h2 id="example-heading" className="text-2xl font-bold">{guide.example.heading}</h2>
              <p className="mt-3 leading-7 text-white/80">{guide.example.intro}</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="pb-3 text-left text-white/70">{guide.example.caption}</caption>
                  <thead>
                    <tr>{guide.example.columns.map(column => (
                      <th key={column} scope="col" className="border-b border-white/25 p-2">{column}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {guide.example.rows.map(([label, ...values]) => (
                      <tr key={label} className="border-b border-white/10">
                        <th scope="row" className="p-2 font-medium">{label}</th>
                        {values.map((value, index) => <td key={index} className="p-2">{value}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 leading-7 text-white/80">{guide.example.conclusion}</p>
              {guide.example.download && (
                <div className="mt-5">
                  <a href={`/${locale}/guides/${slug}/template.csv`} download className="inline-block rounded-lg border border-[#B9A1FF] px-4 py-2 font-semibold text-[#D4C6FF] hover:text-white">
                    {guide.example.download.label}
                  </a>
                  <p className="mt-2 text-sm leading-6 text-white/70">{guide.example.download.instructions}</p>
                </div>
              )}
            </section>
          )}
          {guide.portionCalculator && <PortionCalculator copy={guide.portionCalculator} locale={locale} />}
          <aside
            className="mt-8 rounded-3xl border border-[#8B5CF6]/25 bg-[#7C3AED]/10 p-6"
            aria-label={t.takeaways}
          >
            <h2 className="text-lg font-bold">{t.takeaways}</h2>
            <ul className="mt-4 list-disc space-y-3 pl-5 leading-7 text-white/80">
              {guide.takeaways.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </aside>
          {guide.connectionTables && (
            <section className="mt-10 space-y-8" aria-label={guide.eyebrow}>
              {guide.connectionTables.map((table) => (
                <div key={table.heading} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-7">
                  <h2 className="text-2xl font-bold">{table.heading}</h2>
                  <p className="mt-3 leading-7 text-white/70">{table.intro}</p>
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left">
                      <thead>
                        <tr className="border-b border-white/25">
                          {table.columns.map((column) => <th key={column} scope="col" className="p-3 text-sm text-white/65">{column}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {table.rows.map((row) => (
                          <tr key={row.join("-")} className="border-b border-white/10 last:border-0">
                            {row.map((cell, index) => index === 0
                              ? <th key={cell} scope="row" className="p-3 font-semibold text-white">{cell}</th>
                              : <td key={`${cell}-${index}`} className="p-3 leading-6 text-white/75">{cell}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </section>
          )}
          <div className="mt-10 space-y-12">
            {guide.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-2xl font-bold sm:text-3xl">
                  {section.heading}
                </h2>
                <div className="mt-4 space-y-4 leading-8 text-white/75">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                {section.bullets && (
                  <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-white/75">
                    {section.bullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
          {guide.faq && (
            <section className="mt-14 border-t border-white/10 pt-10" aria-labelledby="guide-faq-title">
              <h2 id="guide-faq-title" className="text-3xl font-bold">FAQ</h2>
              <div className="mt-6 space-y-4">
                {guide.faq.map((item) => (
                  <details key={item.question} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                    <summary className="cursor-pointer font-semibold">{item.question}</summary>
                    <p className="mt-3 leading-7 text-white/70">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
          <footer className="mt-14 border-t border-white/10 pt-8">
            <h2 className="text-lg font-semibold">{t.sources}</h2>
            <p className="mt-3 leading-7 text-white/65">{t.methodology}</p>
            {guide.sources && (
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-white/65">
                {guide.sources.map((source) => (
                  <li key={source.url}><a className="text-[#C4B5FD] underline underline-offset-4" href={source.url}>{source.label}</a> — {source.publisher}</li>
                ))}
              </ul>
            )}
            <Link
              className="mt-4 inline-flex text-[#C4B5FD] underline"
              href={`/${locale}/features`}
            >
              {t.features}
            </Link>
            <div>
              <Link
                className="mt-6 inline-flex rounded-2xl bg-[#8B5CF6] px-6 py-3 font-semibold hover:brightness-110"
                href={guide.relatedProduct.href}
              >
                {guide.relatedProduct.label} →
              </Link>
            </div>
          </footer>
        </article>
        {related.length > 0 && (
          <section
            className="mt-12 border-t border-white/10 pt-8"
            aria-labelledby="related-guides"
          >
            <h2 id="related-guides" className="text-xl font-semibold">
              {t.otherGuides}
            </h2>
            <ul className="mt-4 space-y-3">
              {related.map((other) => (
                <li key={other.slug}>
                  <Link
                    href={`/${locale}/guides/${other.slug}`}
                    className="text-[#C4B5FD] hover:text-white"
                  >
                    {other.title} →
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
