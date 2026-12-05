import {headers} from 'next/headers';
import {notFound} from 'next/navigation';
import {getGymSlugFromHost, gymAlternates} from '@/lib/gym-discovery';
import {supabase} from '@/lib/supabase';
import {socialImage} from '@/lib/page-discovery';
import {FEATURE_LOCALES,featureAlternates} from '@/lib/features';
import {PARTNER_LOCALES,partnerAlternates} from '@/lib/partners/locales';
import type {MetadataRoute} from 'next';
import {absoluteUrl, LOCALES, localizedAlternates} from '@/lib/seo';

const LAST_PRODUCT_UPDATE = new Date('2026-07-28T00:00:00Z');
const guideSlugs = ['phone-gym-access', 'gym-management-software-checklist', 'health-report-timeline'];

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slug = getGymSlugFromHost((await headers()).get('host'));
  if (slug) {
    const {data, error} = await supabase.rpc('get_public_gym_by_slug', {input_slug: slug})
      .select('slug').maybeSingle<{slug: string}>();
    if (error) throw new Error('Gym sitemap unavailable');
    if (!data) notFound();
    const languages = gymAlternates(data.slug);
    return LOCALES.map(locale => ({
      url: languages[locale],
      alternates: {languages},
    }));
  }

  const productPages = LOCALES.flatMap((locale) => [
    {
      url: absoluteUrl(`/${locale}/trainers`),
      lastModified: new Date('2026-12-05T00:00:00Z'),
      changeFrequency: 'monthly' as const,
      priority: 0.9,
      alternates: {languages: localizedAlternates('trainers')}
    },
    {
      url: absoluteUrl(`/${locale}`),
      lastModified: LAST_PRODUCT_UPDATE,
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
      lastModified: LAST_PRODUCT_UPDATE,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
      alternates: {languages: localizedAlternates('gyms')}
    }
  ]);

  const guideLanguages = (suffix = '') => ({
    en: absoluteUrl(`/en/guides${suffix}`),
    sk: absoluteUrl(`/sk/guides${suffix}`),
    'x-default': absoluteUrl(`/en/guides${suffix}`)
  });

  const guides: MetadataRoute.Sitemap = ['en', 'sk'].flatMap((locale) => [
    {
      url: absoluteUrl(`/${locale}/guides`),
      lastModified: LAST_PRODUCT_UPDATE,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
      alternates: {languages: guideLanguages()}
    },
    ...guideSlugs.map((slug) => ({
      url: absoluteUrl(`/${locale}/guides/${slug}`),
      lastModified: LAST_PRODUCT_UPDATE,
      changeFrequency: 'yearly' as const,
      priority: 0.7,
      alternates: {languages: guideLanguages(`/${slug}`)}
    }))
  ]);

  return [...FEATURE_LOCALES.map(locale=>({url:absoluteUrl(`/${locale}/features`),lastModified:new Date('2026-11-01T00:00:00Z'),changeFrequency:'monthly' as const,priority:0.85,alternates:{languages:featureAlternates()},images:[socialImage("features",locale)]})), ...PARTNER_LOCALES.map(locale=>({url:absoluteUrl(`/${locale}/partners`),lastModified:new Date('2026-11-01T00:00:00Z'),changeFrequency:'monthly' as const,priority:0.8,alternates:{languages:partnerAlternates()},images:[socialImage("partners",locale)]})), ...productPages, {
    url: absoluteUrl('/pl/gyms'),
    lastModified: new Date('2026-10-01T00:00:00Z'),
    changeFrequency: 'monthly',
    priority: 0.85,
    alternates: {languages: localizedAlternates('gyms')}
  }, ...guides];
}
