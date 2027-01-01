import {gymRequest} from '@/lib/gym-request';
import {notFound} from 'next/navigation';
import {gymAlternates} from '@/lib/gym-discovery';
import {supabase} from '@/lib/supabase';
import {socialImage} from '@/lib/page-discovery';
import {FEATURE_LOCALES,featureAlternates} from '@/lib/features';
import {PARTNER_LOCALES,partnerAlternates} from '@/lib/partners/locales';
import type {MetadataRoute} from 'next';
import {GUIDE_LOCALES, guideLanguages, guidesForLocale} from '@/lib/guides';
import {absoluteUrl, LOCALES, localizedAlternates} from '@/lib/seo';

const LAST_PRODUCT_UPDATE = new Date('2026-07-28T00:00:00Z');
const GYM_GUIDE_LINKS_UPDATED = new Date('2026-12-31T00:00:00Z');

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const {slug,origin:base} = await gymRequest();
  if (slug) {
    const {data, error} = await supabase.rpc('get_public_gym_by_slug', {input_slug: slug})
      .select('slug').maybeSingle<{slug: string}>();
    if (error) throw new Error('Gym sitemap unavailable');
    if (!data) notFound();
    const languages = gymAlternates(data.slug,base);
    return LOCALES.map(locale => ({
      url: languages[locale],
      alternates: {languages},
    }));
  }

  const productPages = LOCALES.flatMap((locale) => [
    {
      url: absoluteUrl(`/${locale}/trainers`),
      lastModified: new Date('2026-12-08T00:00:00Z'),
      changeFrequency: 'monthly' as const,
      priority: 0.9,
      alternates: {languages: localizedAlternates('trainers')}
    },
    {
      url: absoluteUrl(`/${locale}`),
      lastModified: locale === 'en' || locale === 'es' ? new Date('2026-12-15') : LAST_PRODUCT_UPDATE,
      changeFrequency: 'monthly' as const,
      priority: locale === 'en' ? 1 : 0.9,
      alternates: {languages: localizedAlternates()}
    },
    {
      url: absoluteUrl(`/${locale}/health`),
      lastModified: LAST_PRODUCT_UPDATE,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
      alternates: {languages: localizedAlternates('health')},
      images: [absoluteUrl('/images/health/fitliner-health-paper-to-history-hero.jpg')]
    },
    {
      url: absoluteUrl(`/${locale}/gyms`),
      lastModified: locale === 'en' || locale === 'sk' ? new Date('2026-12-10') : GYM_GUIDE_LINKS_UPDATED,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
      alternates: {languages: localizedAlternates('gyms')}
    }
  ]);

  const guides: MetadataRoute.Sitemap = GUIDE_LOCALES.flatMap(locale => {
    const articles = guidesForLocale(locale).map(guide => ({
      url: absoluteUrl(`/${locale}/guides/${guide.slug}`),
      lastModified: new Date(guide.modifiedAt ?? guide.publishedAt ?? '2026-07-28'),
      changeFrequency: 'yearly' as const,
      priority: 0.7,
      alternates: {languages: guideLanguages(guide.slug)},
      images: guide.images?.map(image => absoluteUrl(image.src)) ?? [],
    }));
    return [{
      url: absoluteUrl(`/${locale}/guides`),
      lastModified: new Date(Math.max(...articles.map(article => article.lastModified.getTime()))),
      changeFrequency: 'monthly' as const,
      priority: 0.75,
      alternates: {languages: guideLanguages()},
    }, ...articles];
  });

  const features = FEATURE_LOCALES.map(locale => ({
    url: absoluteUrl(`/${locale}/features`),
    lastModified: GYM_GUIDE_LINKS_UPDATED,
    changeFrequency: 'monthly' as const,
    priority: 0.85,
    alternates: {languages: featureAlternates()},
    images: [socialImage("features", locale)],
  }));
  const trackers: MetadataRoute.Sitemap = (['sk','en','pl'] as const).map(locale=>({url:absoluteUrl('/'+locale+'/machine-tracker'),changeFrequency:'monthly',priority:0.8,alternates:{languages:{sk:absoluteUrl('/sk/machine-tracker'),en:absoluteUrl('/en/machine-tracker'),pl:absoluteUrl('/pl/machine-tracker'),'x-default':absoluteUrl('/en/machine-tracker')}},images:[absoluteUrl('/images/machine-tracker/hero.jpg')]}));
  return [...trackers, ...features, ...PARTNER_LOCALES.map(locale=>({url:absoluteUrl(`/${locale}/partners`),lastModified:new Date('2026-11-01T00:00:00Z'),changeFrequency:'monthly' as const,priority:0.8,alternates:{languages:partnerAlternates()},images:[socialImage("partners",locale)]})), ...productPages, {
    url: absoluteUrl('/pl/gyms'),
    lastModified: GYM_GUIDE_LINKS_UPDATED,
    changeFrequency: 'monthly',
    priority: 0.85,
    alternates: {languages: localizedAlternates('gyms')}
  }, ...guides];
}
