import { JWT } from 'google-auth-library';
import { supabase } from './registration-server';
import { planSheetWrite, sheetHeaders, sheetLastColumn, sheetRange } from './sheets-data';
import type { AdminRegistration } from './admin-registrations';

type QueuedRegistration = AdminRegistration & { registration_id:string;version:number };
export type SheetsStatus = { configured:boolean;pending:number;total:number;lastSyncedAt:string|null;lastError:string|null };
export function sheetsConfigured() { return !!(process.env.GOOGLE_SHEETS_ID && process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY); }
async function rpc<T>(action:string,data:unknown={}) {
 return await (await supabase('rest/v1/rpc/registration_sheets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p_data:data}),signal:AbortSignal.timeout(10000)})).json() as T;
}
export async function sheetsStatus():Promise<SheetsStatus> { return {...await rpc<Omit<SheetsStatus,'configured'>>('status'),configured:sheetsConfigured()}; }
export async function enqueueAllRegistrations() { return rpc<{queued:number}>('enqueue'); }
const safeErrors:Record<string,string>={
 SHEET_HEADER_MISMATCH:'Hàng tiêu đề không đúng mẫu. Hãy chọn một tab trống riêng cho NYC hoặc khôi phục tiêu đề.',
 SHEET_DUPLICATE_ID:'Sheet có mã đăng ký bị trùng. Hãy xử lý dòng trùng trước khi đồng bộ lại.',
 GOOGLE_403:'Google từ chối quyền truy cập. Kiểm tra Sheets API và quyền Editor của service account.',
 GOOGLE_404:'Không tìm thấy Google Sheet. Kiểm tra ID và quyền chia sẻ.',
 GOOGLE_429:'Google giới hạn tốc độ. Vui lòng thử lại sau.',
};
export function sheetsError(error:unknown) { return safeErrors[error instanceof Error?error.message:''] || 'Chưa đồng bộ được Google Sheets. Kiểm tra cấu hình Google và kết nối rồi thử lại; dữ liệu đăng ký vẫn được lưu.'; }

async function writeGoogle(items:QueuedRegistration[]) {
 return writeGoogleSheet(items,{tab:process.env.GOOGLE_SHEETS_TAB||'Registrations',headers:sheetHeaders,lastColumn:sheetLastColumn,plan:planSheetWrite});
}
type GoogleWritePlan={data:{range:string;values:(string|number)[][]}[];requiredRows:number};
export async function writeGoogleSheet<T>(items:T[],definition:{tab:string;headers:readonly string[];lastColumn:string;plan:(tab:string,header:unknown[],ids:unknown[][],items:T[])=>GoogleWritePlan}) {
 const id=process.env.GOOGLE_SHEETS_ID!;
 if(!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error('INVALID_SHEET_ID');
 const {tab,headers,lastColumn,plan:makePlan}=definition;
 const auth=new JWT({email:process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,key:process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g,'\n'),scopes:['https://www.googleapis.com/auth/spreadsheets'],transporterOptions:{timeout:10000,retry:false},eagerRefreshThresholdMillis:60000});
 const token=await auth.getAccessToken();
 if(!token.token) throw new Error('GOOGLE_AUTH_FAILED');
 const root=`https://sheets.googleapis.com/v4/spreadsheets/${id}`;
 async function google(path:string,body?:unknown) {
  const response=await fetch(root+path,{method:body===undefined?'GET':'POST',headers:{Authorization:`Bearer ${token.token}`,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!response.ok) throw new Error(`GOOGLE_${response.status}`);
  return response.json();
 }
 type Tab={sheetId:number;title:string;gridProperties:{rowCount:number;columnCount:number}};
 const meta=await google('?fields=sheets.properties');
 let properties:Tab|undefined=meta.sheets?.map((s:{properties:Tab})=>s.properties).find((p:Tab)=>p.title===tab);
 if(!properties) {
  const added=await google(':batchUpdate',{requests:[{addSheet:{properties:{title:tab,gridProperties:{rowCount:1000,columnCount:headers.length,frozenRowCount:1}}}}]});
  properties=added.replies[0].addSheet.properties as Tab;
 }
 if(properties.gridProperties.columnCount<headers.length) {
  await google(':batchUpdate',{requests:[{appendDimension:{sheetId:properties.sheetId,dimension:'COLUMNS',length:headers.length-properties.gridProperties.columnCount}}]});
 }
 const params=new URLSearchParams();
 params.append('ranges',sheetRange(tab,`A1:${lastColumn}1`));params.append('ranges',sheetRange(tab,'A2:A'));
 const existing=await google(`/values:batchGet?${params}`);
 const plan=makePlan(tab,existing.valueRanges?.[0]?.values?.[0]||[],existing.valueRanges?.[1]?.values||[],items);
 const requests=[];
 if(plan.requiredRows>properties.gridProperties.rowCount) requests.push({appendDimension:{sheetId:properties.sheetId,dimension:'ROWS',length:plan.requiredRows-properties.gridProperties.rowCount}});
 if(requests.length) await google(':batchUpdate',{requests});
 // RAW preserves phone numbers/leading zeros and never executes guest-supplied formulas.
 await google('/values:batchUpdate',{valueInputOption:'RAW',data:plan.data});
}

export async function syncSheetsBatch() {
 if(!sheetsConfigured()) return {configured:false,synced:0,busy:false,failed:false};
 const claim=await rpc<{busy?:boolean;token?:string;items?:QueuedRegistration[]}>('claim');
 if(claim.busy) return {configured:true,synced:0,busy:true,failed:false};
 const items=claim.items||[];
 const references=items.map(({registration_id,version})=>({registration_id,version}));
 try {
  if(items.length) await writeGoogle(items);
  await rpc('ack',{token:claim.token,items:references});
  return {configured:true,synced:items.length,busy:false,failed:false};
 } catch(error) {
  const message=sheetsError(error);
  try { await rpc('fail',{token:claim.token,items:references,error:message}); } catch { /* Lease expiry leaves all unacknowledged versions pending. */ }
  return {configured:true,synced:0,busy:false,failed:true,error:message};
 }
}
export async function syncSheetsQuietly() {
 try { await syncSheetsBatch(); } catch { /* Durable DB queue remains pending; retry through admin or cron. */ }
}
