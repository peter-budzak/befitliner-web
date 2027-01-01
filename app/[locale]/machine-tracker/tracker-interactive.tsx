'use client';
import {useState,useRef,type FormEvent} from 'react';
import Link from 'next/link';
import copy from './copy.json';
type Locale='sk'|'en'|'pl';
const values=[42850,36840,28460,18620,15200,980];
const series=[3820,3070,2540,1620,1320,82];
export default function TrackerInteractive({locale}:{locale:Locale}){
 const t=copy[locale], [period,setPeriod]=useState(2), [status,setStatus]=useState<'idle'|'sending'|'success'|'error'|'rate'>('idle');
 const startedAt=useRef(Date.now());
 const scale=[0.034,0.24,1][period];
 const fmt=(n:number)=>Math.round(n*scale).toLocaleString(locale==='sk'?'sk-SK':locale==='pl'?'pl-PL':'en-US');
 async function send(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(status==='sending'||status==='success')return;
  const data=Object.fromEntries(new FormData(e.currentTarget));
  setStatus('sending');
  try{
   const response=await fetch('/api/machine-tracker-interest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,locale,started_at:startedAt.current})});
   const result=await response.json();
   if(response.ok&&result.ok===true)setStatus('success');else setStatus(response.status===429?'rate':'error');
  }catch{setStatus('error')}
 }
 return <>
 <section className="mt-wrap mt-section mt-dash-section"><div><p className="mt-product">FITLINER APP</p><h2>{t.dashTitle}</h2><p className="mt-body">{t.dashBody}</p><a className="mt-cta mt-secondary" href="#reservation">{t.cta}</a></div>
 <div className="mt-dashboard"><div className="mt-dash-head"><strong>{t.dashboard}</strong><span>FITLINER</span></div><p className="mt-note">{t.demo}</p><div className="mt-segments" role="group" aria-label={t.dashboard}>{t.periods.map((p,i)=><button key={p} type="button" aria-pressed={i===period} onClick={()=>setPeriod(i)}>{p}</button>)}</div>
 <div className="mt-stat-grid">{[values.reduce((a,b)=>a+b,0),series.reduce((a,b)=>a+b,0),412].map((v,i)=><div key={i}><small>{t.stats[i]}</small><b>{fmt(v)}{i===2?' h':''}</b></div>)}</div>
 <div className="mt-machine-list">{t.machineNames.map((name,i)=><div key={name}><div><strong>{name}</strong><span>{fmt(values[i])} {t.reps}</span></div><div className="mt-bar"><i className={i===5?'mt-low':''} style={{width:Math.max(3,values[i]/values[0]*100)+'%'}}/></div><small>{fmt(series[i])} {t.sets}{i===5?' · '+t.least:''}</small></div>)}</div>
 </div></section>
 <section className="mt-wrap mt-section mt-offer" id="reservation"><div><p className="mt-status">{t.status}</p><h2>{t.offerTitle}</h2><p className="mt-body">{t.offerBody}</p></div><div className="mt-form">
 {status==='success'?<div role="status" className="mt-success"><span aria-hidden="true">✓</span><h3>{t.success}</h3><p>{t.successBody}</p></div>:<form onSubmit={send}><h3>{t.formTitle}</h3><label>{t.gym}<input name="gym_name" autoComplete="organization" required minLength={2} maxLength={160}/></label><label>{t.email}<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><div className="mt-form-row"><label>{t.country}<input name="country" autoComplete="country-name" required minLength={2} maxLength={80}/></label><label>{t.count}<input type="number" name="machine_count" min={1} max={2000} defaultValue={10} required/></label></div><div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div><label className="mt-consent"><input type="checkbox" name="privacy_consent" value="yes" required/><span>{t.privacy} <Link href={`/${locale==='pl'?'en':locale}/privacy`}>{t.privacyLink}</Link></span></label><button className="mt-cta" disabled={status==='sending'} type="submit">{status==='sending'?t.sending:t.submit}</button>{(status==='error'||status==='rate')&&<p role="alert" className="mt-error">{status==='rate'?t.rate:t.error}</p>}<p className="mt-note">{t.sub}</p></form>}
 </div></section>
 </>;
}