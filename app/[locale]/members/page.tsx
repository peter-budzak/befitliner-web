import {permanentRedirect, notFound} from 'next/navigation';
import {isSiteLocale} from '@/lib/seo';

export default async function MembersPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  if (!isSiteLocale(locale)) notFound();
  permanentRedirect(locale === 'sk' ? '/sk/zacat' : `/${locale}/features`);
}
