import { supabase } from './registration-server';
import { sheetsConfigured, sheetsError, writeGoogleSheet } from './sheets-server';
import { cultureSheetHeaders, planCultureSheetWrite, type CultureSheetItem } from './culture-sheets-data';

async function rpc<T>(action:string,data:unknown={}) {
 return await (await supabase('rest/v1/rpc/culture_sheets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p_data:data}),signal:AbortSignal.timeout(10000)})).json() as T;
}
export async function syncCultureSheetsBatch() {
 if(!sheetsConfigured())return {configured:false,synced:0,busy:false,failed:false};
 const tab=process.env.GOOGLE_SHEETS_CULTURE_TAB||'CultureNight';
 if(tab===(process.env.GOOGLE_SHEETS_TAB||'Registrations'))return {configured:true,synced:0,busy:false,failed:true,error:'Tab Culture Night phải khác tab đăng ký sự kiện.'};
 const claim=await rpc<{busy?:boolean;token?:string;items?:CultureSheetItem[]}>('claim');
 if(claim.busy)return {configured:true,synced:0,busy:true,failed:false};
 const items=claim.items||[];
 const references=items.map(({registration_id,version})=>({registration_id,version}));
 try {
  if(items.length)await writeGoogleSheet(items,{tab,headers:cultureSheetHeaders,lastColumn:'N',plan:planCultureSheetWrite});
  await rpc('ack',{token:claim.token,items:references});
  return {configured:true,synced:items.length,busy:false,failed:false};
 }catch(error){
  const message=sheetsError(error);
  try{await rpc('fail',{token:claim.token,items:references,error:message});}catch{/* A lost lease leaves the latest version pending. */}
  return {configured:true,synced:0,busy:false,failed:true,error:message};
 }
}
export async function syncCultureSheetsQuietly(){try{await syncCultureSheetsBatch();}catch{/* Retry the durable queue through /api/sheets-dispatch. */}}
