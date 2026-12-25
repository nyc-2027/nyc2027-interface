import { sameOrigin } from '@/lib/admin-auth';
import { gameRate } from '@/lib/game-auth';
import { cultureBody,cultureError,cultureId,cultureRpc,cultureToken,createCultureEntry } from '@/lib/culture-night-server';
import { validateCultureScripts } from '@/lib/culture-night';
import { after } from 'next/server';
import { syncCultureSheetsQuietly } from '@/lib/culture-sheets-server';
export const runtime='nodejs';
export const maxDuration=120;
const headers={'Cache-Control':'no-store'};
export async function GET(request:Request) {
  try {const id=new URL(request.url).searchParams.get('id');return Response.json(id?await cultureRpc('private',{id:cultureId(id)},cultureToken(request)):await cultureRpc('public'),{headers});}
  catch(error){return cultureError(error);}
}
export async function POST(request:Request) {
  if(!sameOrigin(request))return Response.json({error:'Forbidden'},{status:403,headers});
  try {
    if(!await gameRate(request,'culture-register',10,900))throw new Error('RATE_LIMIT');
    const result=await createCultureEntry(await cultureBody(request));
    after(syncCultureSheetsQuietly);
    return Response.json(result,{status:201,headers});
  }catch(error){return cultureError(error);}
}
export async function PATCH(request:Request) {
  if(!sameOrigin(request))return Response.json({error:'Forbidden'},{status:403,headers});
  try {
    const hash=cultureToken(request);
    if(!await gameRate(request,'culture-script',60,60))throw new Error('RATE_LIMIT');
    const data=await cultureBody(request);
    const result=await cultureRpc('script',{id:cultureId(data.id),...validateCultureScripts(data)},hash);
    after(syncCultureSheetsQuietly);
    return Response.json(result,{headers});
  }catch(error){return cultureError(error);}
}
