import { csv } from "@/lib/admin/metrics";
import { GUIDES, isGuideLocale, isGuideSlug } from "@/lib/guides";

type RouteContext = { params: Promise<{ locale: string; slug: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { locale, slug } = await params;
  const guide = isGuideLocale(locale) && isGuideSlug(slug) ? GUIDES[locale][slug] : undefined;
  if (!guide?.comparison || !guide.example) return new Response(null, { status: 404 });

  const { comparison, example } = guide;
  const blankAnswers = comparison.columns.map(() => "");
  const rows = [
    [...example.columns, ...comparison.columns],
    ...example.rows.map((row) => [...row, ...blankAnswers]),
  ];

  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gym-software-${locale}.csv"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
