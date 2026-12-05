import type { MetadataRoute } from "next";
import {headers} from 'next/headers';
import {getGymSlugFromHost, gymOrigin} from '@/lib/gym-discovery';
import { SITE_URL } from "@/lib/seo";

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const slug = getGymSlugFromHost((await headers()).get('host'));
  const origin = slug ? gymOrigin(slug) : SITE_URL;
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/app/", "/login", "/admin", "/admin/", "/api/", "/*/health/success"],
    },
    sitemap: slug ? `${origin}/sitemap.xml` : [
      `${SITE_URL}/sitemap.xml`,
      ...(process.env.TRAINER_STOREFRONT_ENABLED==='true'?[`${SITE_URL}/trainers/sitemap.xml`]:[]),
      ...(process.env.FITLINER_PUBLIC_PROFILES_ENABLED==='true'?[`${SITE_URL}/profiles-sitemap.xml`]:[])
    ],
    host: origin,
  };
}
