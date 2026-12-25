import { randomBytes } from 'node:crypto';
import { digest } from './registration-server';
import { cultureErrors, validateCultureContact, validateCultureGoals, validateCultureRegistration, validateCultureScripts, type CultureEntry, type CulturePublic } from './culture-night';

// Keep known conflict codes while never surfacing database details or guest data.
// supabase() deliberately sanitizes failures; this RPC needs its own response parser.
export async function cultureRpc<T = CulturePublic>(action:string,data:Record<string,unknown> = {},hash:string|null = null,admin:string|null = null):Promise<T> {
  const url=process.env.SUPABASE_URL; const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)throw new Error('UNAVAILABLE');
  let response:Response;
  try { response=await fetch(`${url.replace(/\/$/,'')}/rest/v1/rpc/culture_run`,{method:'POST',cache:'no-store',signal:AbortSignal.timeout(15000),headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p_data:data,p_hash:hash,p_admin:admin})}); }
  catch { throw new Error('UNAVAILABLE'); }
  const result=await response.json().catch(()=>null);
  if(!response.ok){const code=result?.message;throw new Error(typeof code==='string'&&Object.hasOwn(cultureErrors,code)?code:response.status>=500?'UNAVAILABLE':'INVALID');}
  return result;
}
export function cultureToken(request:Request) {
  const token=request.headers.get('authorization')?.replace(/^Bearer /,'')||'';
  if(!/^[a-f0-9]{64}$/.test(token))throw new Error('UNAUTHORIZED');
  return digest(token);
}
export function cultureId(value:unknown) {
  if(typeof value!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value))throw new Error('INVALID');
  return value;
}
export async function cultureBody(request:Request):Promise<Record<string,unknown>> {
  if(Number(request.headers.get('content-length'))>180000)throw new Error('INVALID');
  const raw=await request.text();if(raw.length>180000)throw new Error('INVALID');
  let data;try{data=JSON.parse(raw);}catch{throw new Error('INVALID');}
  if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('INVALID');return data;
}
export async function createCultureEntry(input:Record<string,unknown>) {
  const data=validateCultureRegistration(input);const token=randomBytes(32).toString('hex');
  const entry=await cultureRpc<CultureEntry>('register',data,digest(token));return {entry,token};
}
export function cultureError(error:unknown) {
  const message=error instanceof Error?error.message:'';const code=Object.hasOwn(cultureErrors,message)?message:'UNAVAILABLE';
  const status=code==='UNAUTHORIZED'?403:code==='CLOSED'?403:['SDG_TAKEN','SDG_UNAVAILABLE','CHAPTER_REGISTERED'].includes(code)?409:code==='INVALID'?400:code==='RATE_LIMIT'?429:503;
  return Response.json({code,error:cultureErrors[code]},{status,headers:{'Cache-Control':'no-store'}});
}
export function validateCultureAdmin(action:unknown,data:Record<string,unknown>) {
  if(action==='admin_update')return {...validateCultureContact({...data,chapter_id:1,consent:true}),sdgs:validateCultureGoals(data.sdgs),...validateCultureScripts(data),id:cultureId(data.id)};
  if(action==='admin_cancel'||action==='admin_rotate')return {id:cultureId(data.id)};
  if(action==='admin_order'){
    if(!Array.isArray(data.ids)||data.ids.length>17||new Set(data.ids).size!==data.ids.length)throw new Error('INVALID');return {ids:data.ids.map(cultureId)};
  }
  if(action==='admin_chapter'){
    const value=data.logo_url;
    if(!Number.isInteger(data.chapter_id)||Number(data.chapter_id)<1||Number(data.chapter_id)>17||typeof value!=='string'||value.length>1000||(value&&!/^\/images\/[a-zA-Z0-9/_. -]+$/.test(value)&&!/^https:\/\//.test(value)))throw new Error('INVALID');
    if(value.startsWith('https:')){let url:URL;try{url=new URL(value);}catch{throw new Error('INVALID');}if(url.username||url.password)throw new Error('INVALID');}
    return {chapter_id:data.chapter_id,logo_url:value||null};
  }
  if(action==='admin_settings'){
    if(typeof data.enabled!=='boolean'||typeof data.scoring_confirmed!=='boolean')throw new Error('INVALID');
    const time=(key:string)=>{const v=data[key];if(v!==null&&(typeof v!=='string'||!Number.isFinite(Date.parse(v))))throw new Error('INVALID');return v as string|null;};
    const opens_at=time('opens_at'),closes_at=time('closes_at'),rehearsal_at=time('rehearsal_at');
    if(opens_at&&closes_at&&Date.parse(opens_at)>=Date.parse(closes_at))throw new Error('INVALID');
    return {enabled:data.enabled,scoring_confirmed:data.scoring_confirmed,opens_at,closes_at,rehearsal_at};
  }
  throw new Error('INVALID');
}
