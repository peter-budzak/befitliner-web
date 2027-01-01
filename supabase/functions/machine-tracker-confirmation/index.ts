import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.104.1';
const url=Deno.env.get('SUPABASE_URL')!;
const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db=createClient(url,serviceKey,{auth:{persistSession:false}});
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const messages={
 sk:{subject:'Ďakujeme za záujem o Fitliner Machine Tracker™',greeting:'Ďakujeme za váš záujem!',body:'Na systéme Fitliner Machine Tracker™ momentálne pracujeme. Hneď ako bude možné objednať si ho pre váš gym, budeme vás informovať e-mailom a pošleme vám cenovú ponuku a informácie o doručení a inštalácii.',sign:'Tím Fitliner'},
 en:{subject:'Thank you for your interest in Fitliner Machine Tracker™',greeting:'Thank you for your interest!',body:'We are currently developing the Fitliner Machine Tracker™ system. As soon as it is ready to order for your gym, we will email you a quote and information about delivery and installation.',sign:'The Fitliner team'},
 pl:{subject:'Dziękujemy za zainteresowanie Fitliner Machine Tracker™',greeting:'Dziękujemy za zainteresowanie!',body:'Obecnie pracujemy nad systemem Fitliner Machine Tracker™. Gdy tylko będzie można zamówić go do Twojej siłowni, poinformujemy Cię e-mailem oraz prześlemy ofertę cenową i informacje o dostawie i montażu.',sign:'Zespół Fitliner'}
};
Deno.serve(async(req)=>{
 if(req.method!=='POST')return reply({error:'method'},405);
 if(req.headers.get('authorization')!==`Bearer ${serviceKey}`)return reply({error:'forbidden'},403);
 try{
  const {id}=await req.json();
  if(typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id))return reply({error:'invalid_id'},400);
  const {data:lead,error}=await db.from('machine_tracker_interest').select('id,email,locale,privacy_consent,confirmation_status,confirmation_attempts').eq('id',id).single();
  if(error||!lead||!lead.privacy_consent)return reply({error:'not_found'},404);
  if(!['pending','failed'].includes(lead.confirmation_status)||lead.confirmation_attempts>=3)return reply({status:lead.confirmation_status});
  const update=async(values:Record<string,unknown>)=>{
   const {error}=await db.from('machine_tracker_interest').update({...values,confirmation_updated_at:new Date().toISOString()}).eq('id',id);
   if(error)throw Error('state_update_failed');
  };
  const key=Deno.env.get('MAILERSEND_API_KEY'),sender=Deno.env.get('MAILERSEND_FROM_EMAIL');
  if(!key||!sender){await update({confirmation_status:'failed',confirmation_error:'provider_not_configured'});return reply({error:'provider_not_configured'},503);}
  const {data:claim,error:claimError}=await db.from('machine_tracker_interest').update({confirmation_status:'sending',confirmation_attempts:lead.confirmation_attempts+1,confirmation_error:null,confirmation_updated_at:new Date().toISOString()}).eq('id',id).eq('confirmation_status',lead.confirmation_status).eq('confirmation_attempts',lead.confirmation_attempts).select('id').maybeSingle();
  if(claimError)return reply({error:'claim_failed'},503);
  if(!claim)return reply({status:'already_claimed'});
  const language=lead.locale==='sk'?'sk':lead.locale==='pl'?'pl':'en';
  const t=messages[language];
  const html=`<!doctype html><html lang="${language}"><body style="margin:0;background:#f1f0f5;font-family:Arial,sans-serif;color:#211d2b;padding:24px"><div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;overflow:hidden"><div style="background:#14111b;color:#c8ff68;padding:24px;font-weight:bold;letter-spacing:1px">FITLINER MACHINE TRACKER™</div><div style="padding:28px"><h1 style="font-size:25px;line-height:1.2">${t.greeting}</h1><p style="font-size:16px;line-height:1.65">${t.body}</p><p style="margin-top:24px;font-weight:bold">${t.sign}</p></div></div></body></html>`;
  try{
   const r=await fetch('https://api.mailersend.com/v1/email',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({from:{email:sender,name:Deno.env.get('MAILERSEND_FROM_NAME')||'Fitliner'},to:[{email:lead.email}],subject:t.subject,text:[t.greeting,t.body,t.sign].join('\n\n'),html,tags:['machine-tracker-interest']}),signal:AbortSignal.timeout(8000)});
   const messageId=r.headers.get('x-message-id');
   const accepted=r.status===202;
   await update({confirmation_status:accepted?'accepted':[400,401,403,404,422,429].includes(r.status)?'failed':'unknown',confirmation_message_id:messageId,confirmation_error:accepted?null:`provider_http_${r.status}`});
   return reply({status:accepted?'accepted':'not_accepted'},accepted?200:502);
  }catch{await update({confirmation_status:'unknown',confirmation_error:'ambiguous_delivery_check_provider_before_retry'});return reply({error:'provider_unknown'},502);}
 }catch{return reply({error:'confirmation_unavailable'},503);}
});
