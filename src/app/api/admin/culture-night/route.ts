import { randomBytes } from 'node:crypto';
import { currentAdmin,sameOrigin } from '@/lib/admin-auth';
import { gameRate } from '@/lib/game-auth';
import { digest } from '@/lib/registration-server';
import { cultureBody,cultureError,cultureRpc,validateCultureAdmin } from '@/lib/culture-night-server';
import { after } from 'next/server';
import { syncCultureSheetsQuietly } from '@/lib/culture-sheets-server';
export const runtime='nodejs';
export const maxDuration=120;
const headers={'Cache-Control':'no-store'};
export async function GET(){const admin=await currentAdmin();if(!admin)return Response.json({error:'Unauthorized'},{status:401,headers});try{return Response.json(await cultureRpc('admin_state',{},null,admin.email),{headers});}catch(error){return cultureError(error);}}
export async function POST(request:Request){
  const admin=await currentAdmin();if(!admin)return Response.json({error:'Unauthorized'},{status:401,headers});
  if(!sameOrigin(request))return Response.json({error:'Forbidden'},{status:403,headers});
  try{
    if(!await gameRate(request,`culture-admin:${admin.id}`,120,60))throw new Error('RATE_LIMIT');
    const {action,...input}=await cultureBody(request);const data=validateCultureAdmin(action,input);
    const token=action==='admin_rotate'?randomBytes(32).toString('hex'):null;
    const result=await cultureRpc(String(action),data,token?digest(token):null,admin.email);
    after(syncCultureSheetsQuietly);
    return Response.json(token?{entry:result,token}:result,{headers});
  }catch(error){return cultureError(error);}
}
