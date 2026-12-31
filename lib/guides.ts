import newArticles from '@/messages/guides/articles.json';
import gymOperations from '@/messages/guides/gym-operations.json';
import installationGuides from '@/messages/guides/installation.json';
import guideUi from '@/messages/guides/ui.json';
import {absoluteUrl} from './seo';

export const GUIDE_LOCALES = ['en', 'sk', 'de', 'es', 'fr', 'zh-Hans', 'pl', 'hu'] as const;
export type GuideLocale = (typeof GUIDE_LOCALES)[number];
export const GUIDE_SLUGS = ['phone-gym-access', 'gym-management-software-checklist', 'health-report-timeline', 'workout-diary', 'food-diary', 'shared-training-diary', 'gym-door-access-wiring'] as const;
export type GuideSlug = (typeof GUIDE_SLUGS)[number];

export type GuideSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type PortionCalculatorCopy = {
  heading: string;
  formula: string;
  example: string;
  ingredient: string;
  energy: string;
  weight: string;
  yogurt: string;
  oats: string;
  add: string;
  remove: string;
  total: string;
  incomplete: string;
  noScript: string;
};

export type Guide = {
  comparison?: {label: string; columns: string[]};
  portionCalculator?: PortionCalculatorCopy;
  slug: GuideSlug;
  title: string;
  description: string;
  eyebrow: string;
  intro: string;
  readingTime: string;
  publishedAt?: string;
  modifiedAt?: string;
  takeaways: string[];
  sections: GuideSection[];
  keywords?: string[];
  wiringDiagrams?: [{title: string; caption: string}, {title: string; caption: string}];
  images?: Array<{
    src: string;
    alt: string;
    title: string;
    caption: string;
    download: string;
  }>;
  connectionTables?: Array<{
    heading: string;
    intro: string;
    columns: [string, string, string];
    rows: Array<[string, string, string]>;
  }>;
  faq?: Array<{question: string; answer: string}>;
  sources?: Array<{label: string; url: string; publisher: string}>;
  example?: {
    heading: string;
    intro: string;
    caption: string;
    columns: string[];
    rows: string[][];
    conclusion: string;
  };
  relatedProduct: {label: string; href: string};
};

const LEGACY_GUIDES: Record<'en' | 'sk', Partial<Record<GuideSlug, Guide>>> = {
  en: {
    'health-report-timeline': {
      slug: 'health-report-timeline',
      eyebrow: 'Fitliner Health guide',
      title: 'How to build a useful health-report timeline without losing the original context',
      description: 'Organize laboratory and diagnostic-scale reports over time, verify extracted values and keep the original report and professional advice authoritative.',
      intro: 'A timeline can make scattered reports easier to compare, but it does not turn an app into a doctor. Useful tracking begins with accurate source documents, careful review of every extracted value and respect for the units, reference interval and clinical context shown by the original laboratory.',
      readingTime: '8 min read',
      takeaways: [
        'Keep the original report; an extracted value or chart is only a convenience copy.',
        'Verify value, unit, date and reference interval before saving.',
        'A trend can be useful context but does not diagnose a condition or explain its cause.',
        'Discuss abnormal results, symptoms, medication and major health decisions with a qualified professional.'
      ],
      sections: [
        {
          heading: 'Prepare the source before upload',
          paragraphs: ['Use a complete, readable PDF or photograph with the measurement, unit, report date and reference interval visible. Avoid glare, cropped columns and overlapping pages. If the system does not need a patient identifier, redact names, addresses or identification numbers before upload.', 'Upload only a report you are entitled to use. A shared family device or forwarded document does not automatically give authority to process another person’s health information.']
        },
        {
          heading: 'Review extraction like a transcription',
          paragraphs: ['Automated extraction can misread decimals, units, dates or row labels. Treat the result as a draft transcription. Compare each field with the source before confirmation, especially where a comma and decimal point have different meanings across languages.', 'If a report uses a different unit or laboratory method, two numbers may not be directly comparable. Do not silently change the source to make a chart look continuous.']
        },
        {
          heading: 'Keep context attached to the number',
          paragraphs: ['A useful record includes the date, source, unit and laboratory reference interval. Reference ranges can vary by laboratory, method, age and individual circumstances. A flag in one report does not by itself explain the cause or the appropriate response.', 'Diagnostic-scale measurements are also estimates influenced by device method, hydration, timing and conditions. Consistent measurement conditions can improve comparability, but they do not make the result medically definitive.']
        },
        {
          heading: 'Use trends for better questions, not self-diagnosis',
          paragraphs: ['A timeline can help you notice which reports to discuss and prepare a clearer appointment. It should not be used to start or stop medication, ignore symptoms or delay care. AI-generated summaries can be incomplete or confidently wrong, even when they sound plausible.', 'Seek qualified medical advice for abnormal results, pregnancy, medication, symptoms or a significant diet or exercise change. For urgent symptoms, call the local emergency number; Fitliner does not monitor emergencies.']
        },
        {
          heading: 'Protect a sensitive long-term record',
          paragraphs: ['Health history is sensitive. Use a protected email account and device, review who can see a profile or shared feature and withdraw optional consent when you no longer want health-dependent processing. Deleting an import should remove the source and derived records according to the service’s stated retention and legal obligations.', 'Before using any health timeline, read the privacy notice for the controller, processors, international transfers, retention, account deletion and the way AI providers handle submitted data.']
        },
        {
          heading: 'What Fitliner Health is designed to do',
          paragraphs: ['Fitliner Health can extract structured measurements from an uploaded report, let you review them before confirmation and display confirmed metrics over time. It may provide contextual summaries and recommendations with explicit limitations.', 'The original report and advice of a qualified healthcare professional remain authoritative. Fitliner Health is not intended to diagnose, treat, cure, monitor or prevent disease and is not an emergency service.']
        }
      ],
      relatedProduct: {label: 'See how Fitliner Health works', href: '/en/health'}
    }
  },
  sk: {
    'health-report-timeline': {
      slug: 'health-report-timeline',
      eyebrow: 'Návod k Fitliner Health',
      title: 'Ako vytvoriť užitočný prehľad zdravotných výsledkov bez straty kontextu',
      description: 'Usporiadajte laboratórne reporty a výsledky diagnostickej váhy, overte rozpoznané hodnoty a zachovajte autoritu originálu.',
      intro: 'Časová os dokáže sprehľadniť roztrúsené reporty, ale z aplikácie nerobí lekára. Užitočné sledovanie začína kvalitným zdrojom, kontrolou každej rozpoznanej hodnoty a rešpektovaním jednotiek, referenčného intervalu a klinického kontextu originálneho laboratória.',
      readingTime: '8 min čítania',
      takeaways: ['Originálny report si ponechajte; extrahovaná hodnota alebo graf je iba pracovná kópia.', 'Pred uložením overte hodnotu, jednotku, dátum a referenčný interval.', 'Trend môže byť užitočný kontext, no neurčuje diagnózu ani príčinu.', 'Abnormálne výsledky, symptómy, lieky a zásadné rozhodnutia konzultujte s odborníkom.'],
      sections: [
        {heading: 'Pripravte kvalitný zdroj', paragraphs: ['Použite úplný a čitateľný PDF alebo fotografiu, na ktorej vidno hodnotu, jednotku, dátum a referenčný interval. Vyhnite sa odleskom, odrezaným stĺpcom a prekrývajúcim sa stranám. Nepotrebné meno, adresu či identifikátor pred uploadom začiernite.', 'Nahrávajte iba report, ktorý ste oprávnení použiť. Rodinné zariadenie alebo preposlaný súbor automaticky neznamená oprávnenie spracovať zdravotné údaje inej osoby.']},
        {heading: 'Extrakciu kontrolujte ako prepis', paragraphs: ['Automatizácia môže zle prečítať desatinné miesto, jednotku, dátum alebo názov riadku. Výsledok berte ako draft prepisu a pred potvrdením porovnajte každé pole s originálom.', 'Pri inej jednotke alebo laboratórnej metóde nemusia byť dve čísla priamo porovnateľné. Zdroj neupravujte len preto, aby graf vyzeral plynulo.']},
        {heading: 'K číslu ponechajte kontext', paragraphs: ['Užitočný záznam obsahuje dátum, zdroj, jednotku a referenčný interval laboratória. Rozsahy sa môžu líšiť podľa laboratória, metódy, veku a osobných okolností. Označenie mimo rozsahu samo nevysvetľuje príčinu ani správny postup.', 'Výsledky diagnostickej váhy sú tiež odhady ovplyvnené metódou, hydratáciou, časom a podmienkami. Rovnaké podmienky zlepšia porovnateľnosť, nie medicínsku definitívnosť.']},
        {heading: 'Trend používajte na lepšie otázky, nie samodiagnostiku', paragraphs: ['Časová os môže ukázať, čo chcete prediskutovať, a pripraviť lepšiu konzultáciu. Nemá slúžiť na začatie alebo vysadenie liekov, ignorovanie symptómov či odklad starostlivosti. AI zhrnutie môže byť neúplné alebo presvedčivo nesprávne.', 'Abnormálne výsledky, tehotenstvo, lieky, symptómy a zásadnú zmenu stravy či tréningu riešte s kvalifikovaným odborníkom. Pri urgentných príznakoch volajte miestne tiesňové číslo; Fitliner nemonitoruje núdzové situácie.']},
        {heading: 'Chráňte citlivý dlhodobý záznam', paragraphs: ['Zdravotná história je citlivá. Chráňte email a zariadenie, kontrolujte viditeľnosť profilu a odvolajte voliteľný súhlas, keď už nechcete health-dependent spracovanie. Vymazanie importu sa má riadiť zverejnenou retention a zákonnými povinnosťami.', 'Pred použitím si prečítajte identitu controllera, processorov, transfery, retention, vymazanie účtu a spôsob, akým AI provider spracúva odoslané dáta.']},
        {heading: 'Na čo je navrhnutý Fitliner Health', paragraphs: ['Fitliner Health môže z reportu extrahovať štruktúrované merania, umožniť ich kontrolu a zobraziť potvrdené metriky v čase. Môže poskytnúť kontextové zhrnutia a odporúčania s jasnými obmedzeniami.', 'Autoritatívny ostáva originálny report a rada kvalifikovaného zdravotníka. Fitliner Health nie je určený na diagnostiku, liečbu, vyliečenie, monitorovanie alebo prevenciu choroby a nie je núdzová služba.']}
      ],
      relatedProduct: {label: 'Pozrieť, ako funguje Fitliner Health', href: '/sk/health'}
    }
  }
};

export function isGuideLocale(value: string): value is GuideLocale {
  return GUIDE_LOCALES.includes(value as GuideLocale);
}

export function isGuideSlug(value: string): value is GuideSlug {
  return GUIDE_SLUGS.includes(value as GuideSlug);
}


export const GUIDES = Object.fromEntries(GUIDE_LOCALES.map(locale => [locale, {
  ...gymOperations[locale],
  ...(locale === 'en' || locale === 'sk' ? LEGACY_GUIDES[locale] : {}),
  ...newArticles[locale],
  [(installationGuides as Record<GuideLocale, Guide>)[locale].slug]: (installationGuides as Record<GuideLocale, Guide>)[locale],
}])) as Record<GuideLocale, Partial<Record<GuideSlug, Guide>>>;
export const guideLabels = (locale: GuideLocale) => guideUi[locale];
export const guidesForLocale = (locale: GuideLocale): Guide[] => Object.values(GUIDES[locale]).filter((guide): guide is Guide => Boolean(guide));
export function guideLanguages(slug?: string) {
  const locales = GUIDE_LOCALES.filter(locale => !slug || Boolean(GUIDES[locale][slug as GuideSlug]));
  const suffix = slug ? `/${slug}` : '';
  return Object.fromEntries([...locales.map(locale => [locale, absoluteUrl(`/${locale}/guides${suffix}`)]), ['x-default', absoluteUrl(`/en/guides${suffix}`)]]);
}
export const guideHome = (locale: GuideLocale) => locale === 'pl' || locale === 'hu' ? `/${locale}/features` : `/${locale}`;
