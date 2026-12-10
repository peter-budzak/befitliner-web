# Multilingual guide discovery

Fitliner guides cover workout records, reviewing food estimates, trainer collaboration, trainer presentation, phone access and gym-software evaluation in EN, SK, DE, ES, FR, zh-Hans, PL and HU. The health-report guide retains its existing EN/SK versions. This release adds 20 article variants: a trainer-profile guide in eight languages and six additional language adaptations of each established gym guide. The complete catalogue contains 50 article variants.

The guide catalogue owns actual translations, sitemap entries and reciprocal hreflang. Existing URLs and original EN/SK publication dates remain unchanged. New variants have individual publication dates; guide-hub and feature-page sitemap dates reflect the expanded content. Missing translations return 404 instead of silently serving another language.

Feature cards link to available local guides. Trainer cards expose both diary collaboration and profile presentation. Guide hubs and article recommendations connect the catalogue, and articles link back to the relevant product features. No new landing-page design or onboarding steps are introduced.

The trainer guide distinguishes presentation from a confirmed booking or payment, and an in-app profile from an indexable public website. Gym guidance explains hardware dependencies and fallback procedures; it does not promise universal or offline door access.

## Verification

- Production Next.js build with local placeholder configuration, TypeScript and targeted ESLint.
- `npm run check:niche-seo` checks every marketing sitemap URL through HTTP, including 44 JSON-catalogue article variants, eight guide hubs, canonical tags, reciprocal hreflang, H1, feature links, rendered trainer introductions and member redirects. It also retains checks for limited health-guide translations.
- The existing SEO suite checks robots, the IndexNow ownership file, metadata and intentional exclusions.
- Browser review covers article reading and language navigation using the existing design. No account creation, payment, health upload or physical door action is performed.

Market-research files and business planning stay outside this public source repository. No additional analytics, credential, database or advertising changes are included.
