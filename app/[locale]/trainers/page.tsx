import {notFound} from 'next/navigation';
import TrainerJoin from '@/components/trainer-join';
import {isSiteLocale, pageMetadata, TRAINERS_SEO} from '@/lib/seo';

type PageProps = {params: Promise<{locale: string}>};

export async function generateMetadata({params}: PageProps) {
  const {locale} = await params;
  if (!isSiteLocale(locale)) return {};
  return pageMetadata({locale, path: 'trainers', ...TRAINERS_SEO[locale]});
}

export default async function Page({params}: PageProps) {
  const {locale} = await params;
  if (!isSiteLocale(locale)) notFound();
  return <TrainerJoin locale={locale}/>;
}
