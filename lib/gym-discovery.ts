import {LOCALES} from './seo';

const reservedHosts = new Set(['www', 'app', 'api', 'admin', 'support', 'mail', 'email', 'cdn', 'static']);

export function getGymSlugFromHost(host: string | null) {
  const hostname = host?.split(':')[0].toLowerCase() ?? '';
  const slug = /^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)\.befitliner\.com$/.exec(hostname)?.[1];
  return slug && !reservedHosts.has(slug) ? slug : null;
}

export function gymOrigin(slug: string) {
  return `https://${slug}.befitliner.com`;
}

export function gymAlternates(slug: string) {
  const origin = gymOrigin(slug);
  return Object.fromEntries([
    ...LOCALES.map(locale => [locale, `${origin}/${locale}`]),
    ['x-default', `${origin}/sk`],
  ]);
}
