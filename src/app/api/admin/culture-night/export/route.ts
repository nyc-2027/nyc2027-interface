import { currentAdmin } from '@/lib/admin-auth';
import { cultureRpc,cultureError } from '@/lib/culture-night-server';
import type { CultureAdminState } from '@/lib/culture-night';
import { cultureWorkbook } from '@/lib/culture-night-excel';
export const runtime='nodejs';
export async function GET(){
  const admin=await currentAdmin();if(!admin)return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});
  try{const state=await cultureRpc<CultureAdminState>('admin_state',{},null,admin.email);return new Response(new Uint8Array(await cultureWorkbook(state).xlsx.writeBuffer()),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="NYC2027-Costume-Challenge.xlsx"','Cache-Control':'no-store'}});}catch(error){return cultureError(error);}
}
