import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JWT } from 'google-auth-library';
import { syncSheetsBatch } from '../src/lib/sheets-server';
import { sheetHeaders } from '../src/lib/sheets-data';

function configure(t:TestContext) {
 const keys=['GOOGLE_SHEETS_ID','GOOGLE_SERVICE_ACCOUNT_EMAIL','GOOGLE_PRIVATE_KEY','GOOGLE_SHEETS_TAB','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY'];
 const previous=keys.map(key=>[key,process.env[key]] as const);
 Object.assign(process.env,{GOOGLE_SHEETS_ID:'sheet_test',GOOGLE_SERVICE_ACCOUNT_EMAIL:'test@example.invalid',GOOGLE_PRIVATE_KEY:'unused-test-key',GOOGLE_SHEETS_TAB:'Registrations',SUPABASE_URL:'https://db.example.invalid',SUPABASE_SERVICE_ROLE_KEY:'test-key'});
 t.after(()=>{for(const [key,value] of previous){if(value===undefined)delete process.env[key];else process.env[key]=value;}});
 t.mock.method(JWT.prototype,'getAccessToken',async()=>({token:'test-google-token'}));
}
const queued={registration_id:'NYC27-AAAAAAAAAAAAAAAA',version:2,id:'NYC27-AAAAAAAAAAAAAAAA',created_at:'2026-12-18T00:00:00Z',status:'confirmed',reported_at:null,receipt_path:null,order_data:{name:'=TEST()',phone:'0901234567',email:'a@example.invalid',addons:[],tier:'priority',total:1950000,member:'member'},payment_data:{amount:1950000,transferContent:'JCITL NYC AAAAAAAAAAAAAAAA'}};
test('Sheets worker updates the existing ID with RAW values then acknowledges the claimed version',async t=>{
 configure(t);const calls:{action:string;body:Record<string,unknown>}[]=[];let written:Record<string,unknown>|null=null;
 t.mock.method(globalThis,'fetch',async(input:string|URL|Request,init?:RequestInit)=>{
  const url=String(input);const body=init?.body?JSON.parse(String(init.body)):{};
  if(url.includes('db.example.invalid')){
   calls.push({action:body.p_action,body:body.p_data});
   return Response.json(body.p_action==='claim'?{token:'lease-test',items:[queued]}:{ok:true});
  }
  if(url.includes('/values:batchGet'))return Response.json({valueRanges:[{values:[sheetHeaders]},{values:[[queued.id]]}]});
  if(url.endsWith('/values:batchUpdate')){written=body;return Response.json({totalUpdatedRows:2});}
  return Response.json({sheets:[{properties:{sheetId:1,title:'Registrations',gridProperties:{rowCount:1000,columnCount:21}}}]});
 });
 assert.equal((await syncSheetsBatch()).synced,1);
 assert.deepEqual(calls.map(c=>c.action),['claim','ack']);
 assert.deepEqual(calls[1].body.items,[{registration_id:queued.id,version:2}]);
 const payload=written as unknown as {valueInputOption:string;data:{range:string;values:unknown[][]}[]};
 assert.equal(payload.valueInputOption,'RAW');assert.equal(payload.data[1].range,"'Registrations'!A2:W2");
 assert.equal(payload.data[1].values[0][2],'=TEST()');assert.equal(payload.data[1].values[0][4],'0901234567');
});
test('Google failure records a sanitized retryable error and never acknowledges delivery',async t=>{
 configure(t);const actions:string[]=[];let failure='';
 t.mock.method(globalThis,'fetch',async(input:string|URL|Request,init?:RequestInit)=>{
  if(String(input).includes('db.example.invalid')){
   const body=JSON.parse(String(init?.body));actions.push(body.p_action);
   if(body.p_action==='fail')failure=body.p_data.error;
   return Response.json(body.p_action==='claim'?{token:'lease-test',items:[queued]}:{ok:true});
  }
  return Response.json({error:'provider details must not leak'},{status:403});
 });
 const result=await syncSheetsBatch();
 assert.equal(result.failed,true);assert.deepEqual(actions,['claim','fail']);
 assert.match(failure,/Editor/);assert.ok(!failure.includes('provider details'));
});
test('missing Google configuration leaves the durable queue untouched',async t=>{
 configure(t);delete process.env.GOOGLE_SHEETS_ID;
 t.mock.method(globalThis,'fetch',async()=>{throw new Error('No network request expected');});
 assert.equal((await syncSheetsBatch()).configured,false);
});
