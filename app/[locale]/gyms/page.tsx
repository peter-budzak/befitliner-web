import type {Metadata} from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import JsonLd from '@/components/seo/json-ld';
import {gymOrigin} from '@/lib/gym-discovery';
import {wiringCopy, wiringGuidePath} from '@/lib/wiring-copy';
import {
  GymFaq,
  GymFloatingVideo,
  GymLink,
  GymTracking,
} from '@/components/gyms/gyms-interactions';
import {
  GYMS_COPY,
  GYMS_CHECKOUT_URL,
  getGymVideo,
  GYMS_PACKAGE_IMAGE,
} from '@/lib/gyms';
import {
  isGymLocale,
  GYM_LOCALES,
  GYMS_SEO,
  pageMetadata,
  SITE_URL,
  SUPPORT_EMAIL,
} from '@/lib/seo';
import './gyms.css';

type PageProps = {params: Promise<{locale: string}>};
const operatorResources = {
  sk: {
    heading: 'Ako vyzerá vstup mobilom v praxi?',
    gym: 'ŠK FITKO v Spišskej Belej',
    example: 'Na stránke fitka nájdete pokyny na vstup, aktuálnu obsadenosť a pravidlá pre členov.',
    access: 'Ako funguje vstup cez telefón aj pri výpadku',
    checklist: 'Čo si overiť pri výbere systému pre fitko',
    wiring: 'Presné zapojenie Fitlineru k zámku alebo kartovému systému',
  },
  en: {
    heading: 'How does mobile gym entry work in practice?',
    gym: 'ŠK FITKO in Spišská Belá',
    example: 'The gym’s member page shows how to enter, how busy the gym is and which rules apply.',
    access: 'How phone entry works and what happens during an outage',
    checklist: 'What to check when choosing gym management software',
    wiring: 'Exact Fitliner wiring for a lock or existing card system',
  },
  de: {
    heading: 'Wie funktioniert der Smartphone-Zutritt in der Praxis?',
    gym: 'ŠK FITKO in Spišská Belá',
    example: 'Die Studioseite zeigt Zutrittshinweise, aktuelle Auslastung und Regeln für Mitglieder.',
    access: 'So funktioniert Smartphone-Zutritt auch bei einem Ausfall',
    checklist: 'Prüfliste für die Wahl einer Studioverwaltung',
    wiring: 'Fitliner exakt an Türschloss oder bestehendes Kartensystem anschließen',
  },
  es: {
    heading: '¿Cómo funciona el acceso móvil en la práctica?',
    gym: 'ŠK FITKO en Spišská Belá',
    example: 'La página del gimnasio muestra instrucciones de acceso, afluencia actual y normas para socios.',
    access: 'Cómo funciona el acceso por teléfono y qué ocurre en una avería',
    checklist: 'Qué revisar al elegir software de gestión para el gimnasio',
    wiring: 'Conexión exacta de Fitliner a una cerradura o sistema de tarjetas existente',
  },
  fr: {
    heading: 'Comment fonctionne l’accès mobile en pratique ?',
    gym: 'ŠK FITKO à Spišská Belá',
    example: 'La page de la salle présente les consignes d’accès, l’affluence et les règles pour les membres.',
    access: 'Fonctionnement de l’accès par téléphone et conduite à tenir en cas de panne',
    checklist: 'Points à vérifier avant de choisir un logiciel de salle',
    wiring: 'Câblage précis de Fitliner vers une serrure ou un système de cartes existant',
  },
  'zh-Hans': {
    heading: '手机门禁在实际场景中如何工作？',
    gym: '斯洛伐克 Spišská Belá 的 ŠK FITKO',
    example: '健身房页面会显示入场说明、当前客流和会员规则。',
    access: '手机门禁的工作方式以及故障时的处理',
    checklist: '选择健身房管理系统时应核对的项目',
    wiring: 'Fitliner 连接门锁或现有刷卡系统的准确接线',
  },
  pl: {
    heading: 'Jak wejście telefonem działa w praktyce?',
    gym: 'ŠK FITKO w Spišskiej Belej (po słowacku)',
    example: 'Strona siłowni pokazuje instrukcję wejścia, bieżące obłożenie i zasady dla klubowiczów.',
    access: 'Jak działa wejście telefonem i co zrobić podczas awarii',
    checklist: 'Co sprawdzić przed wyborem systemu dla siłowni',
    wiring: 'Dokładne podłączenie Fitliner do zamka lub istniejącego systemu kart',
  },
} as const;

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;
  if (!isGymLocale(locale)) return {};
  return pageMetadata({
    locale,
    path: 'gyms',
    ...GYMS_SEO[locale],
    image: '/og/fitliner-gym-access-v3.jpg',
  });
}

function AccessIcon({kind}: {kind: number}) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      {kind === 0 ? (
        <>
          <path d="M18 68V12h38v56M12 68h52M27 60V20h21v40Z" />
          <path d="M41 37v9M61 27h9v18h-9zM63 34h5" />
        </>
      ) : kind === 1 ? (
        <>
          <path d="M12 68h47M19 68V14h35v54M25 14v10h23V14M44 39v9M62 35h12v16H62z" />
          <circle cx="68" cy="43" r="2" />
        </>
      ) : (
        <>
          <path d="M12 28h56v17H12zM20 45v24M60 45v24M40 39v22M40 48l-17-8M40 48l18-12" />
          <path d="M53 21h9" />
        </>
      )}
    </svg>
  );
}

export default async function GymsPage({params}: PageProps) {
  const {locale} = await params;
  if (!isGymLocale(locale)) notFound();
  const t = GYMS_COPY[locale];
  const resources = operatorResources[locale];
  const generalLocale = locale === 'pl' ? 'en' : locale;
  const video = getGymVideo(locale);
  const description = `${t.introLead} ${t.intro} ${t.introEmphasis}`;
  const order = (location: string, label = t.cta) => (
    <GymLink href="#offer" location={location} className="gym-button">
      {label}
      <span aria-hidden="true">↗</span>
    </GymLink>
  );
  const callHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`${t.eyebrow} — ${t.call}`)}`;
  return (
    <main className="gym-landing">
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            '@id': `${SITE_URL}/${locale}/gyms#service`,
            name: t.eyebrow,
            description,
            url: `${SITE_URL}/${locale}/gyms`,
            provider: {'@id': `${SITE_URL}/#organization`},
          },
          {
            '@context': 'https://schema.org',
            '@type': 'VideoObject',
            name: t.videoTitle,
            description: t.videoBody,
            thumbnailUrl: `${SITE_URL}/images/gyms/sk-final-poster.jpg`,
            embedUrl: video.src,
            inLanguage: video.language,
            uploadDate: '2026-09-25',
          },
        ]}
      />
      <nav className="gym-nav gym-container" aria-label={t.eyebrow}>
        <Link className="gym-wordmark" href={`/${generalLocale}`}>
          FITLINER<span>®</span>
        </Link>
        <div className="gym-languages">
          {GYM_LOCALES.map((lang) => (
            <Link
              key={lang}
              href={`/${lang}/gyms`}
              hrefLang={lang}
              aria-current={lang === locale ? 'page' : undefined}
            >
              {lang === 'zh-Hans' ? '中文' : lang.toUpperCase()}
            </Link>
          ))}
        </div>
      </nav>

      <header id="gym-hero" className="gym-hero gym-container">
        <p className="gym-eyebrow">
          <span />
          {t.eyebrow}
        </p>
        <h1>
          <span>{t.title}</span>
          <span className="gym-title-accent">{t.titleAccent}</span>
        </h1>
        <p className="gym-intro">
          <strong className="gym-intro-lead">{t.introLead}</strong>{' '}
          {t.intro}{' '}
          <strong className="gym-intro-emphasis">{t.introEmphasis}</strong>
        </p>
        <div id="film" className="gym-hero-video">
          <div className="gym-video-stage">
            <GymFloatingVideo
              src={video.src}
              title={t.watch}
              closeLabel={t.closeVideo}
            />
          </div>
          {video.language !== locale && <p className="gym-small">{t.videoLanguage}</p>}
        </div>
        <div className="gym-hero-actions">
          {order('hero')}
        </div>
        <p className="gym-small">{t.shipping}</p>
        <ul className="gym-reassurance">
          {t.reassurance.map((item) => (
            <li key={item}>
              <span aria-hidden="true">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </header>

      <section className="gym-section gym-container">
        <div className="gym-section-heading">
          <span className="gym-index">02 /</span>
          <h2>{t.automationTitle}</h2>
        </div>
        <p className="gym-body">{t.automationBody}</p>
        <ol className="gym-workflow">
          {t.workflow.map((step, index) => (
            <li key={step}>
              <span className="gym-step-number">
                {String(index + 1).padStart(2, '0')}
              </span>
              <p>{step}</p>
              <span className="gym-flow-arrow" aria-hidden="true">
                ↓
              </span>
            </li>
          ))}
        </ol>
        {resources && (
          <div className="gym-install-note">
            <h3>{resources.heading}</h3>
            <p>
              <a className="underline underline-offset-4" href={`${gymOrigin('skfitko')}/${locale === 'pl' ? 'sk' : locale}`}>{resources.gym}</a>
              {' · '}{resources.example}
            </p>
            <ul>
              <li><Link className="gym-text-link" href={`/${locale}/guides/phone-gym-access`}>{resources.access}</Link></li>
              <li><Link className="gym-text-link" href={`/${locale}/guides/gym-management-software-checklist`}>{resources.checklist}</Link></li>
              <li><Link className="gym-text-link" href={`/${locale}/guides/gym-door-access-wiring`}>{resources.wiring}</Link></li>
            </ul>
          </div>
        )}
      </section>

      <section className="gym-offline">
        <div className="gym-container gym-split">
          <div>
            <p className="gym-eyebrow">{t.offlineLabel}</p>
            <h2>{t.faq[7][0]}</h2>
            <p className="gym-body">{t.faq[7][1]}</p>
          </div>
          <div className="gym-offline-visual" aria-hidden="true">
            <div className="gym-offline-wifi"><i /><i /><i /><b>×</b></div>
            <div className="gym-offline-module"><span>FITLINER</span><i /></div>
            <div className="gym-offline-door"><i /></div>
            <span className="gym-offline-flow">••••••</span>
          </div>
        </div>
      </section>

      <section className="gym-existing">
        <div className="gym-container gym-split">
          <div>
            <p className="gym-eyebrow">03 / {t.existingTitle}</p>
            <h2>{t.existingAnswer}</h2>
            <p className="gym-body">{t.existingBody}</p>
            <ul className="gym-check-list">
              {t.existingBenefits.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div
            className="gym-system-diagram"
            aria-label={`${t.currentSystem} + Fitliner → ${t.door}`}
          >
            <div className="gym-system-inputs">
              <div>
                <span aria-hidden="true">▤</span>
                {t.currentSystem}
              </div>
              <span className="gym-plus" aria-hidden="true">
                +
              </span>
              <div className="gym-system-fitliner">
                <span aria-hidden="true">F</span>FITLINER
              </div>
            </div>
            <div className="gym-system-connector" aria-hidden="true" />
            <div className="gym-system-door">
              <AccessIcon kind={0} />
              <span>{t.door}</span>
            </div>
            <p>{t.existingBenefits[2]}</p>
          </div>
        </div>
      </section>

      <section className="gym-section gym-container">
        <div className="gym-section-heading">
          <span className="gym-index">04 /</span>
          <h2>{t.accessTitle}</h2>
        </div>
        <p className="gym-body">{t.accessBody}</p>
        <div className="gym-access-grid">
          {t.access.map((item, index) => (
            <article key={item}>
              <AccessIcon kind={index} />
              <h3>{item}</h3>
            </article>
          ))}
        </div>
        <div className="gym-install-note">
          <h3>{t.unknown}</h3>
          <p>{t.technician}</p>
        </div>
      </section>

      <section className="gym-section gym-container gym-split gym-package">
        <figure className="gym-package-visual">
          {GYMS_PACKAGE_IMAGE ? (
            <Image
              src={GYMS_PACKAGE_IMAGE}
              alt={t.packageTitle}
              width={800}
              height={1000}
              sizes="(max-width: 700px) 90vw, 500px"
            />
          ) : (
            <>
              <div className="gym-sheet">
                <span className="gym-sheet-brand">FITLINER</span>
                <p>{t.diagram}</p>
                <svg
                  viewBox="0 0 260 85"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <rect x="12" y="22" width="60" height="40" rx="4" />
                  <path d="M72 42h40V15h65v27h25M112 42v29h65V42" />
                  <rect x="202" y="22" width="44" height="40" rx="4" />
                </svg>
                <div className="gym-module" aria-hidden="true">
                  <span>FITLINER</span>
                  <i />
                  <div>••••••</div>
                </div>
                <div className="gym-sheet-lines" aria-hidden="true" />
              </div>
              <figcaption>{t.packagePreview}</figcaption>
            </>
          )}
        </figure>
        <div>
          <p className="gym-eyebrow">05 / FITLINER STARTER KIT</p>
          <h2>{t.packageTitle}</h2>
          <p className="gym-body">{t.packageBody}</p>
          <ul className="gym-package-items">
            {t.packageItems.map((item, index) => (
              <li key={item}>
                <span>0{index + 1}</span>
                {item}
              </li>
            ))}
          </ul>
          <p className="gym-body">{t.packageNote}</p>
        </div>
      </section>

      <section className="gym-section gym-container gym-benefits">
        <p className="gym-index">06 /</p>
        <h2>{t.benefitsTitle}</h2>
        <ul>
          {t.benefits.map((benefit, index) => (
            <li key={benefit}>
              <span>0{index + 1}</span>
              {benefit}
              <span aria-hidden="true">↗</span>
            </li>
          ))}
        </ul>
        <blockquote>{t.quote}</blockquote>
      </section>

      <section className="gym-member">
        <div className="gym-container gym-split">
          <div>
            <p className="gym-eyebrow">07 / FITLINER APP</p>
            <h2>{t.memberTitle}</h2>
            <p className="gym-body">{t.memberBody}</p>
            <ul className="gym-check-list">
              {t.memberFeatures.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="gym-phone">
            <Image
              src="/app_screen.png"
              alt={t.screenAlt}
              width={1125}
              height={2436}
              sizes="(max-width: 768px) 260px, 300px"
            />
          </div>
        </div>
      </section>

      <section className="gym-section gym-container">
        <div className="gym-section-heading">
          <span className="gym-index">08 /</span>
          <h2>{t.howTitle}</h2>
        </div>
        <ol className="gym-onboarding">
          {t.steps.map((step, index) => (
            <li key={step}>
              <span>0{index + 1}</span>
              <h3>{step}</h3>
            </li>
          ))}
        </ol>
      </section>

      <section id="offer" className="gym-section gym-container">
        <div className="gym-offer">
          <div>
            <p className="gym-eyebrow">09 / FITLINER STARTER KIT</p>
            <h2>{t.offerTitle}</h2>
            <p className="gym-body">{t.offerBody}</p>
            <ul className="gym-check-list">
              {t.packageItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="gym-offer-price">
            <p className="gym-price">
              297 <span>€</span>
            </p>
            <p>{t.priceLabel}</p>
            <GymLink
              href={GYMS_CHECKOUT_URL}
              order
              location="offer-checkout"
              className="gym-button"
            >
              {t.cta}
              <span aria-hidden="true">↗</span>
            </GymLink>
            <p className="gym-small">{t.offerReassurance}</p>
            <p className="gym-price-note">{t.priceNote}</p>
            <p className="gym-value-anchor">
              {locale === 'pl'
                ? 'Podobne systemy kosztują około 100 € miesięcznie. Fitliner może się zwrócić już po około trzech miesiącach.'
                : locale === 'sk'
                ? 'Podobné systémy stoja približne 100 € mesačne. Fitliner sa môže vyplatiť už za tri mesiace.'
                : locale === 'de'
                  ? 'Vergleichbare Systeme kosten etwa 100 € im Monat. Fitliner kann sich in rund drei Monaten rechnen.'
                  : locale === 'es'
                    ? 'Sistemas similares cuestan unos 100 € al mes. Fitliner puede amortizarse en unos tres meses.'
                    : locale === 'fr'
                      ? 'Des solutions similaires coûtent environ 100 € par mois. Fitliner peut être amorti en trois mois environ.'
                      : locale === 'zh-Hans'
                        ? '类似系统每月约 100 欧元。Fitliner 约三个月即可抵回成本。'
                        : 'Comparable systems cost around €100 every month. Fitliner can pay for itself in about three months.'}
            </p>
          </div>
        </div>
      </section>

      <section className="gym-section gym-container gym-founder">
        <span className="gym-index">10 /</span>
        <div>
          <h2>{t.founderTitle}</h2>
          <p className="gym-body">{t.founderBody}</p>
          <a href="#film" className="gym-text-link">
            {t.watch} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <section className="gym-section gym-container">
        <div className="gym-section-heading">
          <span className="gym-index">11 /</span>
          <h2>{t.faqTitle}</h2>
        </div>
        <GymFaq items={t.faq} />
      </section>
      <section className="gym-section gym-container gym-close">
        <p className="gym-eyebrow">FITLINER</p>
        <h2>{t.closeTitle}</h2>
        <p className="gym-body">{t.closeBody}</p>
        {order('final')}
        <GymLink
          href={callHref}
          location="final-call"
          event="gyms_call_cta_click"
          className="gym-call"
        >
          {t.call} ↗
        </GymLink>
      </section>
      {(locale === 'sk' || locale === 'en' || locale === 'pl') && <section className="gym-section gym-container"><div className="gym-offer"><div><p className="gym-eyebrow">FITLINER MACHINE TRACKER™</p><h2>{locale==='sk'?'Ktoré stroje vo vašom fitku sú najviac vyťažené?':locale==='pl'?'Które maszyny w Twojej siłowni są najczęściej używane?':'Which machines in your gym are used most?'}</h2><p className="gym-body">{locale==='sk'?'Spoznajte pripravované bezdrôtové snímače na meranie využitia strojov.':locale==='pl'?'Poznaj nasze bezprzewodowe czujniki do monitorowania wykorzystania maszyn, nad którymi pracujemy.':'Meet our upcoming wireless machine utilization sensors.'}</p></div><Link className="gym-button" href={`/${locale}/machine-tracker`}>{locale==='sk'?'Zistiť viac':locale==='pl'?'Dowiedz się więcej':'Learn more'}</Link></div></section>}
      <footer className="gym-container gym-footer">
        <Link className="gym-wordmark" href={`/${generalLocale}`}>
          FITLINER
        </Link>
        <div>
          <Link href={`/${generalLocale}`}>{t.back}</Link>
          <Link href={wiringGuidePath(locale)}>{wiringCopy[locale].footer}</Link>
          <Link href={`/${generalLocale}/privacy`}>{t.privacy}</Link>
          <Link href={`/${generalLocale}/terms`}>{t.terms}</Link>
        </div>
        <GymTracking
          key={locale}
          copy={t}
          locale={locale}
          checkoutUrl={GYMS_CHECKOUT_URL}
        />
      </footer>
    </main>
  );
}
