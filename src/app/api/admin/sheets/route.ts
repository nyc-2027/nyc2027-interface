import { currentAdmin, sameOrigin } from '@/lib/admin-auth';
import { enqueueAllRegistrations, sheetsConfigured, sheetsError, sheetsStatus, syncSheetsBatch } from '@/lib/sheets-server';
export const runtime='nodejs';
export const maxDuration=120;
export async function GET() {
 if(!await currentAdmin()) return Response.json({error:'Unauthorized'},{status:401});
 try { return Response.json(await sheetsStatus(),{headers:{'Cache-Control':'no-store'}}); }
 catch { return Response.json({error:'Chưa đọc được hàng đợi Sheets. Kiểm tra migration V8.'},{status:503}); }
}
export async function POST(request:Request) {
 if(!await currentAdmin()) return Response.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(request)) return Response.json({error:'Forbidden'},{status:403});
 if(!sheetsConfigured()) return Response.json({error:'Chưa cấu hình Google Sheets. Hãy thêm biến môi trường phía server.'},{status:503});
 let body;
 try { body=await request.json(); } catch { return Response.json({error:'Invalid request'},{status:400}); }
 if(!body || !['all','pending'].includes(body.mode)) return Response.json({error:'Invalid mode'},{status:400});
 try {
  if(body.mode==='all') await enqueueAllRegistrations();
  const result=await syncSheetsBatch();
  return Response.json({...result,...await sheetsStatus()},{status:result.failed?503:200,headers:{'Cache-Control':'no-store'}});
 } catch(error) { return Response.json({error:sheetsError(error)},{status:503}); }
}
