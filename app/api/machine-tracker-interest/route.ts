import {createHmac} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {NextRequest,NextResponse} from 'next/server';
export const runtime='nodejs';
const reply=(status:number,error?:string)=>NextResponse.json(error?{error}:{ok:true},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:NextRequest){
 const origin=req.headers.get('origin');
 if(origin&&origin!==req.nextUrl.origin&&origin!==('https://'+req.headers.get('host')))return reply(403,'origin');
 if(!req.headers.get('content-type')?.includes('application/json'))return reply(415,'type');
 let input:Record<string,unknown>;
 try{
  const reader=req.body?.getReader();if(!reader)return reply(400,'invalid');
  let size=0;const chunks:Uint8Array[]=[];
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return reply(413,'size')}chunks.push(value)}
  const obj=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!obj||typeof obj!=='object'||Array.isArray(obj))return reply(400,'invalid');input=obj;
 }catch{return reply(400,'invalid')}
 const f=(k:string)=>typeof input[k]==='string'?String(input[k]).trim():'';
 const email=f('email').toLowerCase(),gym=f('gym_name'),country=f('country'),locale=f('locale'),count=Number(input.machine_count);
 const started=Number(input.started_at);
 if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||gym.length<2||gym.length>160||country.length<2||country.length>80||!Number.isInteger(count)||count<1||count>2000||!['sk','en','pl'].includes(locale)||input.privacy_consent!=='yes'||input.website||!Number.isFinite(started)||Date.now()-started<1200||Date.now()-started>86400000)return reply(400,'invalid');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return reply(503,'unavailable');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const ip=process.env.VERCEL?req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()||'unknown':'local';
 const ipHash=createHmac('sha256',key).update(ip).digest('hex');
 const {error}=await db.rpc('submit_machine_tracker_interest',{p_email:email,p_gym:gym,p_country:country,p_count:count,p_locale:locale,p_ip_hash:ipHash});
 if(error)return reply(error.message.includes('rate_limited')?429:503,'unavailable');
 // The lead is persisted first. A failed email must not lose the enquiry.
 const {data:lead,error:lookupError}=await db.from('machine_tracker_interest').select('id').eq('email',email).maybeSingle();
 if(!lookupError&&lead){
  try{
   const sent=await fetch(`${url}/functions/v1/machine-tracker-confirmation`,{method:'POST',headers:{Authorization:`Bearer ${key}`,apikey:key,'Content-Type':'application/json'},body:JSON.stringify({id:lead.id}),signal:AbortSignal.timeout(12000)});
   if(!sent.ok)console.error('Machine Tracker confirmation not accepted',sent.status);
  }catch{console.error('Machine Tracker confirmation request failed');}
 }else console.error('Machine Tracker confirmation lookup failed');
 return reply(201);
}