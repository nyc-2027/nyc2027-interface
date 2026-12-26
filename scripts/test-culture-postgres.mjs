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

 const beforeShared=await call('admin_state',{},null,'admin@example.test');
 await sql(await readFile(new URL('../db/migration/V15__culture_night_shared_sdgs.sql',import.meta.url),'utf8'));
 await check('shared-goal migration preserves existing entries and private RPC permissions',async()=>{
  assert.deepEqual((await call('admin_state',{},null,'admin@example.test')).entries,beforeShared.entries);
  await assert.rejects(()=>sql(`set role service_role;select public.culture_run_internal('register','{}');`),/permission denied/);
 });
 await sql('delete from public.culture_audit;delete from public.culture_allocations;delete from public.culture_registrations;');
 await check('all 17 chapters can draw 3 distinct goals each without exhausting the pool',async()=>{
  const entries=await Promise.all(Array.from({length:17},(_,index)=>call('register',randomInput(index+1,3))));
  for(const entry of entries){assert.equal(entry.sdgs.length,3);assert.equal(new Set(entry.sdgs).size,3);assert.ok(entry.sdgs.every(id=>id>=1&&id<=17));}
  assert.equal(await sql('select count(*) from public.culture_allocations;'),'51');
  assert.equal(await sql('select count(*) from public.culture_registrations where cancelled_at is null;'),'17');
  await assert.rejects(()=>call('register',randomInput(1,1)),/CHAPTER_REGISTERED/);
  await assert.rejects(()=>sql(`insert into public.culture_allocations(sdg_id,registration_id) values(${entries[0].sdgs[0]},${literal(entries[0].id)});`),/duplicate key/);
 });
 await check('admin may assign shared SDGs and cancelling one chapter preserves the other',async()=>{
  const state=await call('admin_state',{},null,'admin@example.test');
  const [one,two]=state.entries;
  for(const entry of [one,two])await call('admin_update',{...input(entry.chapter_id,[1,2]),id:entry.id,script_vi:'Shared Việt',script_en:'Shared English'},null,'admin@example.test');
  const shared=await call('public',{},null);assert.ok(shared.allocations.some(a=>a.sdg_id===1&&a.chapter_id===one.chapter_id));assert.ok(shared.allocations.some(a=>a.sdg_id===1&&a.chapter_id===two.chapter_id));
  await assert.rejects(()=>call('admin_update',{...input(one.chapter_id,[1,1]),id:one.id,script_vi:'',script_en:''},null,'admin@example.test'),/INVALID/);
  assert.deepEqual((await call('private',{id:one.id})).sdgs,[1,2]);
  await call('admin_cancel',{id:one.id},null,'admin@example.test');
  const after=await call('public',{},null);assert.ok(!after.allocations.some(a=>a.chapter_id===one.chapter_id));assert.ok(after.allocations.some(a=>a.sdg_id===1&&a.chapter_id===two.chapter_id));
  const rebook=await call('register',randomInput(one.chapter_id,3));assert.equal(rebook.sdgs.length,3);
 });

 await sql(await readFile(new URL('../db/migration/V16__culture_night_sheets_sync.sql',import.meta.url),'utf8'));
 const sheets=async(action,data={})=>JSON.parse(await sql(`select public.culture_sheets(${literal(action)},${literal(JSON.stringify(data))}::jsonb);`));
 await check('Culture Sheets backfills existing entries, leases batches and excludes edit hashes',async()=>{
  const status=await sheets('status');assert.equal(status.pending,status.total);assert.ok(status.total>=17);
  const claim=await sheets('claim');assert.ok(claim.items.length>=17);assert.equal((await sheets('claim')).busy,true);
  for(const item of claim.items){assert.equal(item.registration_id,item.entry_data.id);assert.ok(item.chapter_name);assert.ok(!JSON.stringify(item).includes('edit_token_hash'));}
  await sheets('ack',{token:claim.token,items:claim.items.map(({registration_id,version})=>({registration_id,version}))});assert.equal((await sheets('status')).pending,0);
 });
 await check('Culture Sheets retries Google errors and a stale acknowledgement preserves newer narration',async()=>{
  const entry=(await call('admin_state',{},null,'admin@example.test')).entries.find(e=>!e.cancelled_at);
  await call('script',{id:entry.id,script_vi:'First sheet narration',script_en:'First English'});
  const old=await sheets('claim');assert.equal(old.items.length,1);
  await call('script',{id:entry.id,script_vi:'Latest sheet narration',script_en:'Latest English'});
  await sheets('ack',{token:old.token,items:old.items.map(({registration_id,version})=>({registration_id,version}))});assert.equal((await sheets('status')).pending,1);
  const newer=await sheets('claim');assert.equal(newer.items[0].entry_data.script_vi,'Latest sheet narration');assert.ok(newer.items[0].version>old.items[0].version);
  await sheets('fail',{token:newer.token,items:newer.items,error:'Google unavailable'});assert.equal((await sheets('status')).pending,1);assert.equal((await sheets('status')).lastError,'Google unavailable');
  const retry=await sheets('claim');await sheets('ack',{token:retry.token,items:retry.items.map(({registration_id,version})=>({registration_id,version}))});assert.equal((await sheets('status')).pending,0);
 });
 await check('Culture Sheets observes SDG admin edits and cancellation without losing other entries',async()=>{
  const entry=(await call('admin_state',{},null,'admin@example.test')).entries.find(e=>!e.cancelled_at);
  await call('admin_update',{...input(entry.chapter_id,[3,4]),id:entry.id,script_vi:'Sheet Việt',script_en:'Sheet English'},null,'admin@example.test');
  let claim=await sheets('claim');assert.deepEqual(claim.items[0].entry_data.sdgs,[3,4]);await sheets('ack',{token:claim.token,items:claim.items});
  await call('admin_cancel',{id:entry.id},null,'admin@example.test');claim=await sheets('claim');assert.equal(claim.items.length,1);assert.ok(claim.items[0].entry_data.cancelled_at);assert.deepEqual(claim.items[0].entry_data.sdgs,[]);
  await sheets('ack',{token:claim.token,items:claim.items});assert.equal((await sheets('status')).pending,0);
 });
 await check('Culture Sheets leases and private queue remain inaccessible to guest roles',async()=>{
  for(const role of ['anon','authenticated']){
   await assert.rejects(()=>sql(`set role ${role};select * from public.culture_sheet_sync;`),/permission denied/);
   await assert.rejects(()=>sql(`set role ${role};select public.culture_sheets('claim');`),/permission denied/);
  }
  const claim=await sheets('claim');await sql("update public.culture_sheet_worker set expires_at=clock_timestamp()-interval '1 second';");
  await assert.rejects(()=>sheets('ack',{token:claim.token,items:[]}),/LEASE_EXPIRED/);
  const retry=await sheets('claim');await sheets('ack',{token:retry.token,items:[]});
 });
 const beforeManual=await call('admin_state',{},null,'admin@example.test');
 await sql(await readFile(new URL('../db/migration/V17__culture_night_manual_sdgs.sql',import.meta.url),'utf8'));
 await check('manual selection migration preserves existing entries and private permissions',async()=>{
  assert.deepEqual((await call('admin_state',{},null,'admin@example.test')).entries,beforeManual.entries);
  await assert.rejects(()=>sql(`set role service_role;select public.culture_run_internal('register','{}');`),/permission denied/);
 });
 await sql('delete from public.culture_audit;delete from public.culture_allocations;delete from public.culture_registrations;');
 await check('manual registration rejects invalid goal sets and obsolete random requests atomically',async()=>{
  for(const goals of [[],[1,2,3,4],[1,1],[0],[18],[null],[1.5],['1'],null])await assert.rejects(()=>call('register',input(1,goals)),/INVALID/);
  await assert.rejects(()=>call('register',randomInput(1,2)),/INVALID/);
  await assert.rejects(()=>call('register',{...input(1,[1]),sdg_count:1}),/INVALID/);
  assert.equal(await sql('select count(*) from public.culture_registrations;'),'0');
  assert.equal((await sheets('status')).total,0);
 });
 let manualEntries;
 await check('17 simultaneous chapters can select the exact same 3 SDGs and enqueue Sheets',async()=>{
  manualEntries=await Promise.all(Array.from({length:17},(_,i)=>call('register',input(i+1,[17,1,7]))));
  manualEntries.forEach(entry=>assert.deepEqual(entry.sdgs,[1,7,17]));
  assert.equal(await sql('select count(*) from public.culture_allocations;'),'51');
  assert.equal((await sheets('status')).pending,17);
  await assert.rejects(()=>call('register',input(1,[2])),/CHAPTER_REGISTERED/);
 });
 await check('manual selections retain private narration, admin edits and cancellation isolation',async()=>{
  const [one,two]=manualEntries;
  await call('script',{id:one.id,script_vi:'Manual Việt',script_en:'Manual English'});
  assert.deepEqual((await call('private',{id:one.id})).sdgs,[1,7,17]);
  await call('admin_update',{...input(2,[1,2]),id:two.id,script_vi:'Admin Việt',script_en:'Admin English'},null,'admin@example.test');
  assert.deepEqual((await call('private',{id:two.id})).sdgs,[1,2]);
  await call('admin_cancel',{id:one.id},null,'admin@example.test');
  const state=await call('public',{},null);assert.ok(state.allocations.some(a=>a.chapter_id===2&&a.sdg_id===1));assert.ok(!state.allocations.some(a=>a.chapter_id===1));
 });
 const legacyOne=await call('register',input(1,[5]));
 const beforeMinimum=await call('admin_state',{},null,'admin@example.test');
 await sql(await readFile(new URL('../db/migration/V18__culture_night_two_goal_minimum.sql',import.meta.url),'utf8'));
 await check('revised rules preserve legacy entries and enforce 2–3 SDGs for registration and admin edits',async()=>{
  assert.deepEqual((await call('admin_state',{},null,'admin@example.test')).entries,beforeMinimum.entries);
  await call('script',{id:legacyOne.id,script_vi:'Legacy narration',script_en:'Legacy English'});
  const three=manualEntries[2];await call('admin_cancel',{id:three.id},null,'admin@example.test');
  await assert.rejects(()=>call('register',input(3,[1])),/INVALID/);
  await assert.rejects(()=>call('admin_update',{...input(1,[5]),id:legacyOne.id,script_vi:'',script_en:''},null,'admin@example.test'),/INVALID/);
  assert.deepEqual((await call('private',{id:legacyOne.id})).sdgs,[5]);
  const two=await call('register',input(3,[1,2]));assert.deepEqual(two.sdgs,[1,2]);
  await call('admin_update',{...input(1,[3,4,5]),id:legacyOne.id,script_vi:'Updated',script_en:'Updated'},null,'admin@example.test');
  assert.deepEqual((await call('private',{id:legacyOne.id})).sdgs,[3,4,5]);
 });
 console.log(`${passed} real PostgreSQL integration checks passed.`);
}finally{if(created)await sql(`drop database ${name};`,'postgres');}
