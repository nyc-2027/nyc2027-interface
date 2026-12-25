import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JWT } from 'google-auth-library';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CultureToast from '../src/components/culture-toast';
import { cultureSheetHeaders, cultureSheetRow, planCultureSheetWrite, type CultureSheetItem } from '../src/lib/culture-sheets-data';
import { syncCultureSheetsBatch } from '../src/lib/culture-sheets-server';
import { POST as dispatchSheets } from '../src/app/api/sheets-dispatch/route';

const item:CultureSheetItem={registration_id:'00000000-0000-4000-8000-000000000001',version:3,chapter_name:'JCI Hà Nội',entry_data:{id:'00000000-0000-4000-8000-000000000001',chapter_id:4,contact_name:'=TEST()',phone:'0901234567',participants:3,sdgs:[1,2],script_vi:'=SUM(1,2)',script_en:'English narration',performance_order:2,created_at:'2026-12-25T01:00:00Z',updated_at:'2026-12-25T02:00:00Z',cancelled_at:null,rules_version:'2026-12-25'}};

test('Culture Sheets upserts stable IDs, retains literal narration/phones, and excludes private access keys',()=>{
 const extra={...item,entry_data:{...item.entry_data,edit_token_hash:'never-export-this'}};
 const row=cultureSheetRow(extra);
 assert.equal(row.length,14);assert.equal(row[3],'=TEST()');assert.equal(row[4],'0901234567');assert.equal(row[9],'=SUM(1,2)');
 assert.ok(!JSON.stringify(row).includes('never-export-this'));
 const plan=planCultureSheetWrite('CultureNight',cultureSheetHeaders,[['another-id'],[item.registration_id]],[item]);
 assert.equal(plan.data[1].range,"'CultureNight'!A3:N3");assert.equal(plan.requiredRows,3);
 assert.match(String(cultureSheetRow({...item,entry_data:{...item.entry_data,cancelled_at:item.entry_data.updated_at}})[12]),/Đã hủy/);
 assert.throws(()=>planCultureSheetWrite('CultureNight',['Wrong headers'],[],[item]),/HEADER_MISMATCH/);
 assert.throws(()=>planCultureSheetWrite('CultureNight',cultureSheetHeaders,[[item.registration_id],[item.registration_id]],[item]),/DUPLICATE_ID/);
});

function configure(t:TestContext){
 const values={GOOGLE_SHEETS_ID:'sheet_test',GOOGLE_SERVICE_ACCOUNT_EMAIL:'test@example.invalid',GOOGLE_PRIVATE_KEY:'fake-test-key',GOOGLE_SHEETS_TAB:'Registrations',GOOGLE_SHEETS_CULTURE_TAB:'CultureNight',SUPABASE_URL:'https://db.example.invalid',SUPABASE_SERVICE_ROLE_KEY:'fake-db-key'};
 const previous=Object.keys(values).map(key=>[key,process.env[key]] as const);
 Object.assign(process.env,values);
 t.after(()=>{for(const [key,value] of previous){if(value===undefined)delete process.env[key];else process.env[key]=value;}});
 t.mock.method(JWT.prototype,'getAccessToken',async()=>({token:'fake-google-token'}));
}

test('Culture worker creates its own tab automatically, writes RAW, then acknowledges the claimed version',async t=>{
 configure(t);const actions:string[]=[];let written:{valueInputOption:string;data:{range:string;values:unknown[][]}[]}|null=null;let ack:unknown;
 t.mock.method(globalThis,'fetch',async(input:string|URL|Request,init?:RequestInit)=>{
  const url=String(input),body=init?.body?JSON.parse(String(init.body)):{};
  if(url.includes('db.example.invalid')){assert.ok(url.endsWith('/culture_sheets'));actions.push(body.p_action);if(body.p_action==='ack')ack=body.p_data.items;return Response.json(body.p_action==='claim'?{token:'lease',items:[item]}:{ok:true});}
  if(url.endsWith(':batchUpdate')&&!url.includes('/values:')){assert.equal(body.requests[0].addSheet.properties.title,'CultureNight');return Response.json({replies:[{addSheet:{properties:{sheetId:2,title:'CultureNight',gridProperties:{rowCount:1000,columnCount:14}}}}]});}
  if(url.includes('/values:batchGet'))return Response.json({valueRanges:[{},{}]});
  if(url.endsWith('/values:batchUpdate')){written=body;return Response.json({});}
  return Response.json({sheets:[{properties:{sheetId:1,title:'Registrations',gridProperties:{rowCount:1000,columnCount:23}}}]});
 });
 assert.equal((await syncCultureSheetsBatch()).synced,1);
 assert.deepEqual(actions,['claim','ack']);assert.deepEqual(ack,[{registration_id:item.registration_id,version:3}]);
 const payload=written as unknown as {valueInputOption:string;data:{range:string;values:unknown[][]}[]};
 assert.equal(payload.valueInputOption,'RAW');assert.equal(payload.data[1].range,"'CultureNight'!A2:N2");assert.equal(payload.data[1].values[0][9],'=SUM(1,2)');
});

test('Google failure leaves Culture queue retryable and does not acknowledge delivery',async t=>{
 configure(t);const actions:string[]=[];let error='';
 t.mock.method(globalThis,'fetch',async(input:string|URL|Request,init?:RequestInit)=>{
  if(String(input).includes('db.example.invalid')){const body=JSON.parse(String(init?.body));actions.push(body.p_action);if(body.p_action==='fail')error=body.p_data.error;return Response.json(body.p_action==='claim'?{token:'lease',items:[item]}:{ok:true});}
  return Response.json({error:'Do not leak provider data'},{status:403});
 });
 assert.equal((await syncCultureSheetsBatch()).failed,true);assert.deepEqual(actions,['claim','fail']);assert.match(error,/Editor/);assert.ok(!error.includes('provider data'));
});

test('missing configuration and colliding tab names never write Google or consume queue items',async t=>{
 configure(t);t.mock.method(globalThis,'fetch',async()=>{throw new Error('No request expected');});
 process.env.GOOGLE_SHEETS_CULTURE_TAB='Registrations';assert.equal((await syncCultureSheetsBatch()).failed,true);
 delete process.env.GOOGLE_SHEETS_ID;assert.equal((await syncCultureSheetsBatch()).configured,false);
});

test('Culture success toast is accessible, dismissible and does not include the management code',()=>{
 const html=renderToStaticMarkup(createElement(CultureToast,{text:'Đã sao chép mã quản lý.',en:false,onDismiss:()=>{}}));
 assert.ok(html.includes('role="status"'));assert.ok(html.includes('Đóng thông báo'));assert.ok(html.includes('Đã sao chép mã quản lý.'));
});

test('the authenticated dispatcher syncs Culture independently when the event queue fails',async t=>{
 configure(t);const old=process.env.SHEETS_SYNC_SECRET;process.env.SHEETS_SYNC_SECRET='fake-dispatch-secret';
 t.after(()=>{if(old===undefined)delete process.env.SHEETS_SYNC_SECRET;else process.env.SHEETS_SYNC_SECRET=old;});
 const calls:string[]=[];
 t.mock.method(globalThis,'fetch',async(input:string|URL|Request,init?:RequestInit)=>{
  const body=JSON.parse(String(init?.body));
  if(String(input).includes('/registration_sheets'))return Response.json({error:'private database message'},{status:503});
  assert.ok(String(input).includes('/culture_sheets'));calls.push(body.p_action);
  return Response.json(body.p_action==='claim'?{token:'lease',items:[]}:{ok:true});
 });
 assert.equal((await dispatchSheets(new Request('https://nyc2027.test/api/sheets-dispatch',{method:'POST'}))).status,401);
 const response=await dispatchSheets(new Request('https://nyc2027.test/api/sheets-dispatch',{method:'POST',headers:{Authorization:'Bearer fake-dispatch-secret'}}));
 const body=await response.json();assert.equal(response.status,503);assert.equal(body.culture.failed,false);assert.deepEqual(calls,['claim','ack']);assert.ok(!JSON.stringify(body).includes('private database message'));
});
