import { checkout } from '../translations';
import { iphoneEntryHref } from '../skfitko';
import { obj } from '../site';
import {gymRequest} from '@/lib/gym-request';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { cache } from 'react';

export const dynamic = 'force-dynamic';
const getSiteSettings = cache(async (slug: string) => {
  if (slug !== 'skfitko') return {};
  const { data, error } = await supabase.rpc('get_gym_site', { input_slug: slug });
  if (error) throw new Error('Gym site unavailable');
  return obj(obj(data).content);
});

export async function generateMetadata({params}: {params: Promise<{locale: string; slug: string}>}) {
  const { slug, locale } = await params;
  const copy = checkout(locale);
  const iphoneHref = iphoneEntryHref(slug, copy.lang, await getSiteSettings(slug));
  return {title: copy.buy, description: copy.instructions, ...(iphoneHref ? {itunes: null} : {})};
}

export default async function MembershipsPage({ params }: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;
  const copy = checkout(locale);
  const [{ data, error }, settings] = await Promise.all([
    supabase.rpc('get_public_gym_by_slug', { input_slug: slug }),
    getSiteSettings(slug),
  ]);
  if (error) throw new Error('Gym unavailable');
  const gym = data?.[0];
  if (!gym) notFound();
  const iphoneHref = iphoneEntryHref(gym.slug, copy.lang, settings);
  return <main style={{ maxWidth: 760, margin: '0 auto', padding: '64px 24px', minHeight: '80vh' }}>
    <a href={(await gymRequest(gym.slug)).origin + '/' + copy.lang}>← {gym.name}</a>
    <h1 style={{ fontSize: 40, marginTop: 40 }}>{copy.buy}</h1>
    <p>{copy.instructions}</p>
    <a href={`befitliner://memberships/${encodeURIComponent(gym.slug)}`} style={{ display: 'inline-block', padding: '16px 24px', margin: '24px 0', background: '#00e5ff', color: '#111', borderRadius: 12, fontWeight: 700 }}>{copy.open}</a>
    <p>{copy.install}</p>
    <p><a href={iphoneHref ?? "https://apps.apple.com/sk/app/fitliner/id6760855966"}>App Store</a> · <a href="https://play.google.com/store/apps/details?id=com.fitliner.app">Google Play</a></p>
    <p>{copy.contact}</p>
  </main>;
}
