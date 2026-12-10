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

// Public gym profiles store a single address string. Only split the known Slovak format.
export function slovakGymAddress(address: string | null) {
  const parts = address?.split(',').map(part => part.trim());
  if (parts?.length !== 4) return undefined;
  const [streetAddress, addressLocality, postalCode, country] = parts;
  if (!streetAddress || !addressLocality || !/^\d{3}\s?\d{2}$/.test(postalCode) ||
      !/^(sk|slovakia|slovensko)$/i.test(country)) return undefined;
  return {'@type': 'PostalAddress', streetAddress, addressLocality, postalCode, addressCountry: 'SK'};
}

export function gymAlternates(slug: string) {
  const origin = gymOrigin(slug);
  return Object.fromEntries([
    ...LOCALES.map(locale => [locale, `${origin}/${locale}`]),
    ['x-default', `${origin}/sk`],
  ]);
}
