// Isolated real-PostgreSQL integration tests. Never uses .env or production URLs.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const bin=process.env.CULTURE_PG_BIN||(process.platform==='win32'?'C:/Program Files/PostgreSQL/17/bin':'/usr/bin');
const port=process.env.CULTURE_TEST_PORT||'55437';
if(!/^\d+$/.test(port))throw new Error('Invalid local test port');
const name=`culture_test_${process.pid}`;let created=false;let passed=0;
function sql(query,db=name){return new Promise((resolve,reject)=>{
 const p=spawn(join(bin,process.platform==='win32'?'psql.exe':'psql'),['-h','127.0.0.1','-p',port,'-U','culture_test','-d',db,'-X','-At','-v','ON_ERROR_STOP=1'],{windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...process.env,PGCLIENTENCODING:'UTF8'}});
 let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b);p.on('error',reject);p.on('close',code=>code?reject(new Error(err.trim())):resolve(out.trim()));p.stdin.end(query);
});}
const literal=value=>`'${String(value).replaceAll("'","''")}'`;
const rpc=(action,data={},hash=null,admin=null)=>`select public.culture_run(${literal(action)},${literal(JSON.stringify(data))}::jsonb,${hash?literal(hash):'null'},${admin?literal(admin):'null'});`;
const hash='a'.repeat(64),other='b'.repeat(64);
const input=(chapter,goals)=>({chapter_id:chapter,contact_name:'Private Contact',phone:'0971234567',participants:3,sdgs:goals,consent:true,rules_version:'2026-12-25'});
const call=async(action,data={},token=hash,admin=null)=>JSON.parse(await sql(rpc(action,data,token,admin)));
async function check(label,work){await work();passed++;console.log(`PASS ${label}`);}
try{
 await sql(`create database ${name};`,'postgres');created=true;
 await sql("do $$ begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if; end $$;");
 await sql(await readFile(new URL('../db/migration/V12__culture_night_costume_challenge.sql',import.meta.url),'utf8'));
 const legacy=await call('register',{...input(17,[17]),participants:5});
 await sql(await readFile(new URL('../db/migration/V13__culture_night_stage_performer_limit.sql',import.meta.url),'utf8'));
 await check('stage limit rejects more than 3 performers and preserves legacy narration access',async()=>{
  for(const participants of [0,4,10000])await assert.rejects(()=>call('register',{...input(16,[16]),participants}));
  assert.equal(await sql('select count(*) from public.culture_registrations where chapter_id=16;'),'0');
  const saved=await call('script',{id:legacy.id,script_vi:'Legacy narration',script_en:'Legacy narration'});assert.equal(saved.participants,5);
  await assert.rejects(()=>call('admin_update',{...input(17,[17]),id:legacy.id,participants:4,script_vi:'',script_en:''},null,'admin@example.test'),/INVALID/);
  await call('admin_update',{...input(17,[17]),id:legacy.id,script_vi:'',script_en:''},null,'admin@example.test');
  assert.equal((await call('private',{id:legacy.id})).participants,3);
 });
 await sql(`delete from public.culture_audit where registration_id=${literal(legacy.id)};delete from public.culture_registrations where id=${literal(legacy.id)};`);
 let first;
 await check('concurrent claims have exactly one winner and roll back every losing SDG',async()=>{
  const result=await Promise.allSettled([sql('begin;select pg_sleep(0.15);'+rpc('register',input(1,[1,2]),hash)+'commit;'),sql('begin;select pg_sleep(0.15);'+rpc('register',input(2,[2,3]),hash)+'commit;')]);
  assert.equal(result.filter(r=>r.status==='fulfilled').length,1);
  assert.match(result.find(r=>r.status==='rejected').reason.message,/SDG_TAKEN/);
  const count=JSON.parse(await sql("select json_build_object('entries',(select count(*) from public.culture_registrations),'allocations',(select count(*) from public.culture_allocations));"));
  assert.deepEqual(count,{entries:1,allocations:2});
  const state=await call('admin_state',{},null,'admin@example.test');first=state.entries[0];
 });
 await check('concurrent registration of one chapter has one winner',async()=>{
  const result=await Promise.allSettled([call('register',input(3,[4])),call('register',input(3,[5]))]);assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.match(result.find(r=>r.status==='rejected').reason.message,/CHAPTER_REGISTERED/);
 });
 await check('database validates min/max goals, duplicates and consent',async()=>{
  for(const goals of [[],[6,7,8,9],[6,6],[0],[18]])await assert.rejects(()=>call('register',input(4,goals)));
  await assert.rejects(()=>call('register',{...input(4,[6]),consent:false}));
  assert.equal(await sql('select count(*) from public.culture_registrations where chapter_id=4;'),'0');
 });
 let fourth;
 await check('private narration requires the correct token and preserves goal ownership',async()=>{
  fourth=await call('register',input(4,[6,7,8]));await assert.rejects(()=>call('private',{id:fourth.id},other),/UNAUTHORIZED/);
  const update=await call('script',{id:fourth.id,script_vi:'Thuyết minh riêng',script_en:'Private English narration'});assert.equal(update.script_en,'Private English narration');assert.deepEqual(update.sdgs,[6,7,8]);
  await assert.rejects(()=>call('script',{id:fourth.id,script_vi:'x'.repeat(20001),script_en:'test'}));
 });
 await check('public state never exposes contacts, scripts, tokens or registration IDs',async()=>{
  const state=await call('public',{},null);const text=JSON.stringify(state);
  for(const hidden of ['Private Contact','0971234567','Private English narration','edit_token_hash','contact_name','script_vi',fourth.id,hash])assert.ok(!text.includes(hidden),hidden);
  assert.equal(state.chapters.length,17);assert.ok(state.allocations.some(a=>a.chapter_id===4&&a.sdg_id===6));
 });
 await check('admin reallocation conflict preserves the previous registration completely',async()=>{
  const before=await call('private',{id:fourth.id});await assert.rejects(()=>call('admin_update',{...input(4,[...first.sdgs]),id:fourth.id,script_vi:'replace',script_en:'replace'},null,'admin@example.test'),/SDG_TAKEN/);
  assert.deepEqual(await call('private',{id:fourth.id}),before);
 });
 await check('admin edits, orders, token rotation and cancellation are atomic',async()=>{
  const updated=await call('admin_update',{...input(4,[9]),id:fourth.id,script_vi:'Việt',script_en:'English',contact_name:'Updated contact'},null,'admin@example.test');assert.ok(updated.allocations.some(a=>a.sdg_id===9));
  const state=await call('admin_state',{},null,'admin@example.test');const ids=state.entries.map(e=>e.id).reverse();await call('admin_order',{ids},null,'admin@example.test');
  assert.deepEqual((await call('admin_state',{},null,'admin@example.test')).entries.map(e=>e.id),ids);
  await call('admin_rotate',{id:fourth.id},other,'admin@example.test');await assert.rejects(()=>call('private',{id:fourth.id}),/UNAUTHORIZED/);assert.equal((await call('private',{id:fourth.id},other)).contact_name,'Updated contact');
  await call('admin_cancel',{id:fourth.id},null,'admin@example.test');await assert.rejects(()=>call('private',{id:fourth.id},other),/UNAUTHORIZED/);
  assert.ok(!(await call('public',{},null)).allocations.some(a=>a.sdg_id===9));const rebook=await call('register',input(4,[9]));assert.notEqual(rebook.id,fourth.id);
 });
 await check('registration windows are enforced without imposing any default deadline',async()=>{
  const state=await call('public',{},null);assert.equal(state.settings.opens_at,null);assert.equal(state.settings.closes_at,null);
  const settings={enabled:false,opens_at:null,closes_at:null,rehearsal_at:null,scoring_confirmed:false};await call('admin_settings',settings,null,'admin@example.test');await assert.rejects(()=>call('register',input(5,[10])),/CLOSED/);
  await call('admin_settings',{...settings,enabled:true,opens_at:'2099-01-01T00:00:00Z'},null,'admin@example.test');await assert.rejects(()=>call('register',input(5,[10])),/CLOSED/);
  await call('admin_settings',{...settings,enabled:true,closes_at:'2020-01-01T00:00:00Z'},null,'admin@example.test');await assert.rejects(()=>call('register',input(5,[10])),/CLOSED/);
 });
 await check('anon and authenticated roles cannot read tables or execute the private RPC',async()=>{
  for(const role of ['anon','authenticated']){
   await assert.rejects(()=>sql(`set role ${role};select * from public.culture_registrations;`),/permission denied/);
   await assert.rejects(()=>sql(`set role ${role};${rpc('admin_state',{},null,'forged')}`),/permission denied/);
   await assert.rejects(()=>sql(`set role ${role};select public.culture_public_state();`),/permission denied/);
  }
  await assert.rejects(()=>call('admin_state',{},null),/UNAUTHORIZED/);
 });
 const beforeRandom=await call('admin_state',{},null,'admin@example.test');
 await sql(await readFile(new URL('../db/migration/V14__culture_night_random_draw.sql',import.meta.url),'utf8'));
 await check('random migration preserves existing registrations and blocks the internal manual RPC',async()=>{
  assert.deepEqual((await call('admin_state',{},null,'admin@example.test')).entries,beforeRandom.entries);
  await assert.rejects(()=>sql(`set role service_role;select public.culture_run_internal('register','{}');`),/permission denied/);
  assert.equal(JSON.parse((await sql(`set role service_role;${rpc('public')}`)).split(/\r?\n/).at(-1)).chapters.length,17);
 });
 // Reset only this script's disposable database to test the full 17-goal pool.
 await sql('delete from public.culture_audit;delete from public.culture_allocations;delete from public.culture_registrations;update public.culture_settings set enabled=true,opens_at=null,closes_at=null;');
 const randomInput=(chapter,count)=>{const {sdgs,...data}=input(chapter,[]);return {...data,sdg_count:count};};
 await check('random registration validates counts and rejects client-supplied goals',async()=>{
  for(const count of [0,4,1.5,'2',null])await assert.rejects(()=>call('register',randomInput(1,count)),/INVALID/);
  await assert.rejects(()=>call('register',{...randomInput(1,1),sdgs:[1]}),/INVALID/);
  assert.equal(await sql('select count(*) from public.culture_registrations;'),'0');
 });
 let randomEntries;
 await check('simultaneous random draws succeed with disjoint committed goals',async()=>{
  randomEntries=await Promise.all([call('register',randomInput(1,3)),call('register',randomInput(2,3))]);
  assert.ok(randomEntries.every(e=>e.sdgs.length===3));assert.equal(new Set(randomEntries.flatMap(e=>e.sdgs)).size,6);
  await assert.rejects(()=>call('register',randomInput(1,1)),/CHAPTER_REGISTERED/);
  assert.equal(await sql('select count(*) from public.culture_allocations;'),'6');
 });
 await check('insufficient goals and competing last draws never create partial registrations',async()=>{
  for(const chapter of [3,4])await call('register',randomInput(chapter,3));
  await call('register',randomInput(5,2)); // Exactly three remain.
  const last=await Promise.allSettled([call('register',randomInput(6,3)),call('register',randomInput(7,3))]);
  assert.equal(last.filter(r=>r.status==='fulfilled').length,1);assert.match(last.find(r=>r.status==='rejected').reason.message,/SDG_UNAVAILABLE/);
  await assert.rejects(()=>call('register',randomInput(8,1)),/SDG_UNAVAILABLE/);
  assert.equal(await sql('select count(*) from public.culture_registrations;'),'6');assert.equal(await sql('select count(*) from public.culture_allocations;'),'17');
 });
 await check('cancellation returns goals to the random pool and admin editing remains available',async()=>{
  const first=randomEntries[0];await call('admin_cancel',{id:first.id},null,'admin@example.test');
  const replacement=await call('register',randomInput(1,3));assert.deepEqual(replacement.sdgs,first.sdgs);
  await call('admin_update',{...input(1,replacement.sdgs),id:replacement.id,script_vi:'Random Việt',script_en:'Random English'},null,'admin@example.test');
  assert.equal((await call('private',{id:replacement.id})).script_en,'Random English');
 });
 console.log(`${passed} real PostgreSQL integration checks passed.`);
}finally{if(created)await sql(`drop database ${name};`,'postgres');}
