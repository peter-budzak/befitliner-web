import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {absoluteUrl,pageMetadata} from '@/lib/seo';
import {FitlinerWordmark} from '@/components/fitliner-wordmark';
import TrackerInteractive from './tracker-interactive';
import copy from './copy.json';
import './tracker.css';

type Props={params:Promise<{locale:string}>};
const languages={sk:absoluteUrl('/sk/machine-tracker'),en:absoluteUrl('/en/machine-tracker'),'x-default':absoluteUrl('/en/machine-tracker')};
function valid(locale:string):locale is 'sk'|'en'{return locale==='sk'||locale==='en'}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {locale}=await params;if(!valid(locale))return {};
 const t=copy[locale];return pageMetadata({locale,path:'machine-tracker',title:t.seoTitle,description:t.seoDesc,languages,image:'/images/machine-tracker/hero.jpg'});
}
export default async function MachineTrackerPage({params}:Props){
 const {locale}=await params;if(!valid(locale))notFound();const t=copy[locale];
 return <main className="mt-landing">
  <nav className="mt-wrap mt-nav"><Link href={`/${locale}`} aria-label="Fitliner"><FitlinerWordmark/></Link><div><Link className="mt-nav-gyms" href={`/${locale}/gyms`}>{t.nav}</Link><Link href="/sk/machine-tracker" aria-current={locale==='sk'?'page':undefined} hrefLang="sk">SK</Link><Link href="/en/machine-tracker" aria-current={locale==='en'?'page':undefined} hrefLang="en">EN</Link></div></nav>
  <header className="mt-wrap mt-hero">
   <div className="mt-hero-copy"><p className="mt-product">{t.product}</p><p className="mt-status">{t.status}</p><h1>{t.hero1}<br/><em>{t.hero2}</em></h1><p className="mt-lead">{t.lead}</p><a className="mt-cta" href="#reservation">{t.cta}</a><p className="mt-note">{t.sub}</p></div>
   <div className="mt-hero-image"><Image src="/images/machine-tracker/hero.jpg" alt={t.visual} fill priority sizes="(max-width: 800px) 100vw, 55vw" className="mt-cover"/><span className="mt-image-label">{t.visual}</span></div>
  </header>
  <div className="mt-wrap mt-benefits">{t.benefits.map((x,i)=><div key={x}><span aria-hidden="true">{['◈','◎','▥'][i]}</span>{x}</div>)}</div>
  <section className="mt-wrap mt-section"><p className="mt-product">{t.product}</p><h2>{t.why}</h2><p className="mt-body">{t.whyBody}</p><div className="mt-three">{t.cards.map(([title,body],i)=><article key={title}><span className="mt-symbol" aria-hidden="true">{['↗','▦','◷'][i]}</span><h3>{title}</h3><p>{body}</p></article>)}</div></section>
  <TrackerInteractive locale={locale}/>
  <section className="mt-wrap mt-section"><h2>{t.how}</h2><p className="mt-body">{t.howBody}</p><div className="mt-steps">{t.steps.map(([title,body],i)=><article key={title}><b>{i+1}</b><h3>{title}</h3><p>{body}</p></article>)}</div><div className="mt-flow">{[0,2,4,5].map((n,i)=><div key={n}><span className="mt-flow-icon" aria-hidden="true">{['◈','◉','☁','▥'][i]}</span><strong>{t.tech[n]}</strong>{i<3&&<small>{[t.tech[1],t.tech[3],''][i]}</small>}</div>)}</div></section>
  <section className="mt-wrap mt-section mt-faq"><h2>{t.faqTitle}</h2>{t.faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
  <footer className="mt-wrap mt-footer"><Link href={`/${locale}`}><FitlinerWordmark/></Link><div><Link href={`/${locale}/gyms`}>{t.nav}</Link><Link href={`/${locale}/privacy`}>{t.privacyLink}</Link><Link href={`/${locale}/terms`}>{t.terms}</Link></div><p>© {new Date().getFullYear()} Fitliner</p></footer>
 </main>
}