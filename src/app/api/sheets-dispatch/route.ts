import { timingSafeEqual } from 'node:crypto';
import { sheetsConfigured, syncSheetsBatch } from '@/lib/sheets-server';
import { syncCultureSheetsBatch } from '@/lib/culture-sheets-server';
export const runtime='nodejs';
export const maxDuration=120;
export async function POST(request:Request) {
 const secret=process.env.SHEETS_SYNC_SECRET;
 const supplied=request.headers.get('authorization')||'';
 const expected=`Bearer ${secret}`;
 if(!secret || Buffer.byteLength(supplied)!==Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(supplied),Buffer.from(expected))) return Response.json({error:'Unauthorized'},{status:401});
 try {
  // Independent queues: a failure in one module must not prevent the other's sync.
  const [registrations,culture]=await Promise.allSettled([syncSheetsBatch(),syncCultureSheetsBatch()]);
  const failure={configured:sheetsConfigured(),synced:0,busy:false,failed:true,error:'Sheets dispatch unavailable'};
  const regular=registrations.status==='fulfilled'?registrations.value:failure;
  const cultureResult=culture.status==='fulfilled'?culture.value:failure;
  const result={...regular,culture:cultureResult,failed:regular.failed||cultureResult.failed};
  return Response.json(result,{status:result.failed||!result.configured?503:200,headers:{'Cache-Control':'no-store'}});
 } catch { return Response.json({error:'Sheets dispatch unavailable'},{status:503}); }
}
