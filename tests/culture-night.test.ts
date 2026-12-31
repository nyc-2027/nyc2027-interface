import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ExcelJS from 'exceljs';
import { cultureChapters,sdgs,validateCultureRegistration,validateCultureScripts,cultureSubmitted,cultureOpen,type CultureAdminState,type CulturePublic } from '../src/lib/culture-night';
import { parseCultureAccess } from '../src/lib/culture-night-client';
import { cultureRpc,createCultureEntry,validateCultureAdmin } from '../src/lib/culture-night-server';
import { cultureWorkbook } from '../src/lib/culture-night-excel';
import { GET,POST,PATCH } from '../src/app/api/culture-night/route';
import CultureSdgGrid from '../src/components/culture-sdg-grid';
import CultureNightGuide from '../src/components/culture-night-guide';
import { readFile } from 'node:fs/promises';

const valid={chapter_id:1,contact_name:'Test Chapter Representative',phone:'0971986125',participants:3,sdgs:[3,1],consent:true};
const id='00000000-0000-4000-8000-000000000001';
const state:CulturePublic={settings:{enabled:true,opens_at:null,closes_at:null,rehearsal_at:null,scoring_confirmed:false,version:1},chapters:cultureChapters.map((name,i)=>({id:i+1,name,logo_url:null})),allocations:[{sdg_id:1,chapter_id:1}],server_time:'2026-12-25T00:00:00Z'};

test('only the 17 eligible chapters and official SDG colours/icons are offered',async()=>{
 assert.equal(cultureChapters.length,17);assert.ok(!cultureChapters.includes('Junior'));assert.ok(!cultureChapters.includes('Senator'));
 assert.equal(sdgs.length,17);assert.equal(new Set(sdgs.map(s=>s.id)).size,17);
 for(const sdg of sdgs){assert.match(sdg.color,/^#[A-F0-9]{6}$/);const bytes=await readFile('public'+sdg.icon);assert.equal(bytes[0],255);assert.equal(bytes[1],216);}
 const sql=await readFile('db/migration/V12__culture_night_costume_challenge.sql','utf8');
 for(const chapter of cultureChapters)assert.ok(sql.includes(chapter),chapter);
});
test('registration preserves manual goal selections and rejects invalid or random inputs',()=>{
 for(const goals of [[3,1],[17,2,6]]){const data=validateCultureRegistration({...valid,sdgs:goals});assert.deepEqual(data.sdgs,[...goals].sort((a,b)=>a-b));assert.ok(!Object.hasOwn(data,'sdg_count'));}
 for(const participants of [1,2,3,4,5])assert.equal(validateCultureRegistration({...valid,participants}).participants,participants);
 for(const change of [{sdgs:[]},{sdgs:[1]},{sdgs:[1,2,3,4]},{sdgs:[1,1]},{sdgs:[0]},{sdgs:[18]},{sdgs:['1']},{sdgs:[1.5]},{sdgs:undefined},{sdg_count:2},{chapter_id:18},{chapter_id:'1'},{consent:false},{contact_name:'   '},{phone:'abcdefgh'},{phone:'++++1234'},{participants:0},{participants:6},{participants:10000},{participants:1.5}])assert.throws(()=>validateCultureRegistration({...valid,...change}),/INVALID/);
 assert.deepEqual(validateCultureScripts({script_vi:' Nháp ',script_en:''}),{script_vi:'Nháp',script_en:''});
 assert.ok(!cultureSubmitted({script_vi:'Nháp',script_en:''}));assert.ok(cultureSubmitted({script_vi:'Việt',script_en:'English'}));
 assert.throws(()=>validateCultureScripts({script_vi:'x'.repeat(20001),script_en:'English'}));
});
test('opening/closing boundaries and optional deadlines are deterministic',()=>{
 const s=state.settings;assert.ok(cultureOpen(s,new Date('2099-01-01')));
 assert.ok(!cultureOpen({...s,enabled:false}));
 assert.ok(!cultureOpen({...s,opens_at:'2027-01-01T00:00:00Z'},new Date('2026-12-31T23:59:59Z')));
 assert.ok(cultureOpen({...s,opens_at:'2027-01-01T00:00:00Z'},new Date('2027-01-01T00:00:00Z')));
 assert.ok(!cultureOpen({...s,closes_at:'2027-01-01T00:00:00Z'},new Date('2027-01-01T00:00:00Z')));
});
test('management codes validate structure and administrative actions do not accept arbitrary data',()=>{
 assert.deepEqual(parseCultureAccess(id+'.'+'a'.repeat(64)),{id,token:'a'.repeat(64)});
 for(const value of ['',id+'.short',id+'.'+'a'.repeat(64)+'.extra'])assert.equal(parseCultureAccess(value),null);
 assert.throws(()=>validateCultureAdmin('arbitrary',{}));
 assert.throws(()=>validateCultureAdmin('admin_chapter',{chapter_id:1,logo_url:'javascript:alert(1)'}));
 assert.throws(()=>validateCultureAdmin('admin_order',{ids:[id,id]}));
 assert.throws(()=>validateCultureAdmin('admin_settings',{enabled:true,scoring_confirmed:false,opens_at:'2027-02-01',closes_at:'2027-01-01',rehearsal_at:null}));
 assert.equal(validateCultureAdmin('admin_update',{...valid,id,sdgs:[1,3],script_vi:'Việt',script_en:'English'}).id,id);
 assert.throws(()=>validateCultureAdmin('admin_update',{...valid,id,sdgs:[1,3],participants:6,script_vi:'Việt',script_en:'English'}),/INVALID/);
});
test('SDG cards reflect ownership and selection without exposing private fields',()=>{
 for(const en of [false,true]){
  const html=renderToStaticMarkup(createElement(CultureSdgGrid,{state,selected:[2,3,4],onChange:()=>{},en}));
  assert.equal((html.match(/class="culture-sdg /g)||[]).length,17);
  assert.ok(html.includes('JCI East Saigon'));assert.ok(html.includes('aria-pressed="true"'));
  assert.ok(html.includes('disabled=""'));assert.ok(!html.includes('contact_name'));assert.ok(!html.includes('0971986125'));
 }
});

test('shared SDG cards list every chapter and stay selectable for admin edits',()=>{
 const shared={...state,allocations:[{sdg_id:1,chapter_id:1},{sdg_id:1,chapter_id:2}]};
 for(const en of [false,true]){
  const html=renderToStaticMarkup(createElement(CultureSdgGrid,{state:shared,selected:[],onChange:()=>{},en,chapterId:3}));
  assert.ok(html.includes('JCI East Saigon'));assert.ok(html.includes('JCI South Saigon'));
  assert.ok(!html.includes('disabled=""'));assert.ok(!html.includes('taken'));
  assert.ok(html.includes(en?'2 chapter(s) registered':'2 Chi hội đã đăng ký'));
 }
});
test('bilingual guidance explains manual shared goals and preserves unconfirmed rehearsal status',()=>{
 for(const en of [false,true]){
  const html=renderToStaticMarkup(createElement(CultureNightGuide,{en,settings:state.settings}));
  assert.ok(html.includes(en?'Different chapters may choose the same SDGs':'Các Chi hội có thể chọn trùng SDGs'));
  assert.ok(html.includes(en?'Awaiting COC confirmation':'Chờ BTC xác nhận'));assert.ok(!html.includes('16:00'));assert.ok(!html.includes('random'));
  assert.ok(html.includes('href="tel:0941752949"'));assert.ok(html.includes('href="#culture-register"'));
  assert.ok(html.includes(en?'Select 2–3 distinct SDGs':'Tự chọn 2–3 SDGs'));
  assert.ok(html.includes(en?'minutes maximum':'phút tối đa'));
 }
});
test('public API ignores forged admin actions, protects private records and rejects cross-origin writes',async()=>{
 const original=globalThis.fetch;const priorUrl=process.env.SUPABASE_URL,priorKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
 process.env.SUPABASE_URL='https://culture-db.example.invalid';process.env.SUPABASE_SERVICE_ROLE_KEY='private-service-key';
 try{
  let calls=0;
  globalThis.fetch=async(_url,init)=>{calls++;const body=JSON.parse(String(init?.body));assert.equal(body.p_action,'public');assert.equal(body.p_admin,null);assert.equal(body.p_hash,null);return Response.json(state);};
  const response=await GET(new Request('https://nyc2027.test/api/culture-night?action=admin_state&admin=forged'));
  assert.equal(response.status,200);assert.deepEqual(await response.json(),state);
  const privateResponse=await GET(new Request(`https://nyc2027.test/api/culture-night?id=${id}`));assert.equal(privateResponse.status,403);assert.equal(calls,1);
  for(const handler of [POST,PATCH]){const response=await handler(new Request('https://nyc2027.test/api/culture-night',{method:handler===POST?'POST':'PATCH',headers:{Origin:'https://other.example'}}));assert.equal(response.status,403);}
  assert.equal(calls,1);
 }finally{globalThis.fetch=original;if(priorUrl===undefined)delete process.env.SUPABASE_URL;else process.env.SUPABASE_URL=priorUrl;if(priorKey===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;else process.env.SUPABASE_SERVICE_ROLE_KEY=priorKey;}
});
test('registration stores only the token hash in RPC and preserves known conflict codes',async()=>{
 const original=globalThis.fetch;const priorUrl=process.env.SUPABASE_URL,priorKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
 process.env.SUPABASE_URL='https://culture-db.example.invalid';process.env.SUPABASE_SERVICE_ROLE_KEY='private-service-key';
 try{
  let submittedHash='';
  globalThis.fetch=async(_url,init)=>{const body=JSON.parse(String(init?.body));assert.equal(body.p_action,'register');assert.deepEqual(body.p_data.sdgs,[1,3]);assert.ok(!Object.hasOwn(body.p_data,'sdg_count'));assert.match(body.p_hash,/^[a-f0-9]{64}$/);submittedHash=body.p_hash;assert.equal(body.p_admin,null);return Response.json({id,chapter_id:1});};
  const created=await createCultureEntry(valid);assert.match(created.token,/^[a-f0-9]{64}$/);assert.notEqual(created.token,submittedHash);
  globalThis.fetch=async()=>Response.json({message:'SDG_TAKEN'},{status:400});await assert.rejects(()=>cultureRpc('register'),/SDG_TAKEN/);
  globalThis.fetch=async()=>Response.json({message:'sensitive database details'},{status:500});await assert.rejects(()=>cultureRpc('public'),/^Error: UNAVAILABLE$/);
 }finally{globalThis.fetch=original;if(priorUrl===undefined)delete process.env.SUPABASE_URL;else process.env.SUPABASE_URL=priorUrl;if(priorKey===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;else process.env.SUPABASE_SERVICE_ROLE_KEY=priorKey;}
});
test('Excel includes private narration only for admin export and keeps untrusted text literal',async()=>{
 const admin:CultureAdminState={...state,entries:[{id,chapter_id:1,contact_name:'=HYPERLINK("test")',phone:'0971986125',participants:3,sdgs:[1],script_vi:'=CMD()',script_en:'English narration',performance_order:1,created_at:state.server_time,updated_at:state.server_time,cancelled_at:null,rules_version:'2026-12-25'}]};
 const source=cultureWorkbook(admin);const book=new ExcelJS.Workbook();await book.xlsx.load(await source.xlsx.writeBuffer());
 const sheet=book.getWorksheet('Costume Challenge')!;assert.equal(sheet.getCell('C2').value,admin.entries[0].contact_name);assert.equal(sheet.getCell('C2').type,ExcelJS.ValueType.String);assert.equal(sheet.getCell('D2').value,'0971986125');assert.equal(sheet.getCell('H2').value,'=CMD()');assert.equal(sheet.getCell('I2').value,'English narration');assert.equal(book.getWorksheet('17 SDGs')!.rowCount,18);
});

test('SDG Excel summary includes every chapter sharing the same goal',()=>{
 const source=cultureWorkbook({...state,allocations:[{sdg_id:1,chapter_id:1},{sdg_id:1,chapter_id:2}],entries:[]});
 const cell=String(source.getWorksheet('17 SDGs')!.getCell('B2').value);
 assert.ok(cell.includes('JCI East Saigon'));assert.ok(cell.includes('JCI South Saigon'));
});
