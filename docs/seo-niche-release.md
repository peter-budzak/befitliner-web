# Multilingual guide discovery

This update extends the existing gym/trainer discovery work in PR 26 with 24 practical product guides: workout records, reviewing AI food estimates, and permission-based trainer collaboration. Every topic has EN, SK, DE, ES, FR, zh-Hans, PL and HU versions.

The guide catalogue owns available translations, sitemap entries and reciprocal hreflang. Existing EN/SK guide URLs remain unchanged; missing translations return 404. Feature cards link to the appropriate guide, each article links to related content and the actual product feature, and guide indexes work in all eight languages. Published dates belong to individual articles rather than a site-wide current-date placeholder.

Trainer onboarding renders its existing introduction before client hydration; its creation controls remain disabled until ready. The verification callback retains its loading view. Member aliases and non-Slovak homepage cards preserve the visitor language instead of sending all visitors into the Slovak noindex funnel. Language navigation reloads the document so html lang stays correct.

## Verification

- Production Next.js build with local placeholder configuration, TypeScript and targeted ESLint.
- `npm run check:niche-seo` checks every marketing sitemap URL through HTTP, plus 24 new article variants, guide hubs, canonical tags, hreflang, H1, rendered trainer introductions and member redirects.
- The existing SEO suite and the earlier gym-subdomain canonical behavior remain part of release verification.
- Browser review covers desktop article reading, a 390px layout and cross-language navigation. No account creation, payment, health upload or physical door action is performed.

Market-research files and business planning are retained separately from this public source repository. No additional analytics, credential, database or advertising changes are included.
