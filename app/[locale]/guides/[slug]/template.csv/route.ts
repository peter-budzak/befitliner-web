import {csv} from "@/lib/admin/metrics";
import {GUIDES, isGuideLocale, isGuideSlug} from "@/lib/guides";

export async function GET(_request: Request, {params}: {params: Promise<{locale: string; slug: string}>}) {
  const {locale, slug} = await params;
  const example = isGuideLocale(locale) && isGuideSlug(slug) ? GUIDES[locale][slug]?.example : undefined;
  if (!example?.download) return new Response(null, {status: 404});

  return new Response(csv([example.columns, ...example.rows]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-${locale}.csv"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
