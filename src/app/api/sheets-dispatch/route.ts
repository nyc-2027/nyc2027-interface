import { timingSafeEqual } from 'node:crypto';
import { syncSheetsBatch } from '@/lib/sheets-server';
export const runtime='nodejs';
export const maxDuration=120;
export async function POST(request:Request) {
 const secret=process.env.SHEETS_SYNC_SECRET;
 const supplied=request.headers.get('authorization')||'';
 const expected=`Bearer ${secret}`;
 if(!secret || Buffer.byteLength(supplied)!==Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(supplied),Buffer.from(expected))) return Response.json({error:'Unauthorized'},{status:401});
 try {
  const result=await syncSheetsBatch();
  return Response.json(result,{status:result.failed||!result.configured?503:200,headers:{'Cache-Control':'no-store'}});
 } catch { return Response.json({error:'Sheets dispatch unavailable'},{status:503}); }
}
