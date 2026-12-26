// Exercises the real Next.js handlers against an isolated local PostgreSQL database.
// No .env credentials are read; auth and the existing rate RPC are test fixtures.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const bin=process.env.CULTURE_PG_BIN||(process.platform==='win32'?'C:/Program Files/PostgreSQL/17/bin':'/usr/bin');
const db=`culture_http_${process.pid}`,pgPort=process.env.CULTURE_TEST_PORT||'55437';
if(!/^\d+$/.test(pgPort))throw new Error('Invalid local test port');
const backendPort=process.env.CULTURE_HTTP_BACKEND_PORT||'55438';
if(!/^\d+$/.test(backendPort))throw new Error('Invalid local backend port');
const base='http://localhost:3017',backend=`http://127.0.0.1:${backendPort}`,admin='culture-admin@example.invalid';
let app,server,created=false;const appErrors=[];
function sql(query,database=db){return new Promise((resolve,reject)=>{
 const p=spawn(join(bin,process.platform==='win32'?'psql.exe':'psql'),['-h','127.0.0.1','-p',pgPort,'-U','culture_test','-d',database,'-X','-At','-v','ON_ERROR_STOP=1'],{windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...process.env,PGCLIENTENCODING:'UTF8'}});
 let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b);p.on('error',reject);p.on('close',code=>code?reject(new Error(err)):resolve(out.trim()));p.stdin.end(query);
});}
const literal=value=>value===null?'null':`'${String(value).replaceAll("'","''")}'`;
async function request(path,method='GET',data,token,asAdmin=false){return fetch(base+path,{method,headers:{...(method!=='GET'?{Origin:base,'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`} :{}),...(asAdmin?{Cookie:'nyc-admin-session=culture-test-admin'}:{})},...(data?{body:JSON.stringify(data)}:{})});}
const input=(chapter,sdgs)=>({chapter_id:chapter,sdgs,contact_name:'HTTP Private Contact',phone:'0971234567',participants:3,consent:true});
try{
 await sql(`create database ${db};`,'postgres');created=true;
 await sql(await readFile(new URL('../db/migration/V12__culture_night_costume_challenge.sql',import.meta.url),'utf8'));
 await sql(await readFile(new URL('../db/migration/V13__culture_night_stage_performer_limit.sql',import.meta.url),'utf8'));
 await sql(await readFile(new URL('../db/migration/V14__culture_night_random_draw.sql',import.meta.url),'utf8'));
 await sql(await readFile(new URL('../db/migration/V15__culture_night_shared_sdgs.sql',import.meta.url),'utf8'));
 await sql(await readFile(new URL('../db/migration/V16__culture_night_sheets_sync.sql',import.meta.url),'utf8'));
 await sql(await readFile(new URL('../db/migration/V17__culture_night_manual_sdgs.sql',import.meta.url),'utf8'));
 await sql(await readFile(new URL('../db/migration/V18__culture_night_two_goal_minimum.sql',import.meta.url),'utf8'));
 server=createServer(async(req,res)=>{
  res.setHeader('Content-Type','application/json');
  if(req.url==='/auth/v1/user'){if(req.headers.authorization!=='Bearer culture-test-admin'){res.writeHead(401).end('{}');return;}res.end(JSON.stringify({id:'00000000-0000-4000-8000-000000000001',email:admin,email_confirmed_at:'2026-01-01T00:00:00Z'}));return;}
  if(req.url==='/rest/v1/rpc/game_rate'){req.resume();res.end('true');return;}
  if(req.url!=='/rest/v1/rpc/culture_run'){res.writeHead(404).end('{}');return;}
  try{let raw='';for await(const chunk of req)raw+=chunk;const p=JSON.parse(raw);
   const result=await sql(`select public.culture_run(${literal(p.p_action)},${literal(JSON.stringify(p.p_data))}::jsonb,${literal(p.p_hash)},${literal(p.p_admin)});`);res.end(result);
  }catch(error){const text=String(error.message);const code=['SDG_TAKEN','SDG_UNAVAILABLE','CHAPTER_REGISTERED','UNAUTHORIZED','CLOSED','INVALID'].find(c=>text.includes(c))||'INVALID';res.writeHead(400).end(JSON.stringify({message:code}));}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(Number(backendPort),'127.0.0.1',resolve);});
 app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','localhost','--port','3017'],{windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,GOOGLE_SHEETS_ID:'',GOOGLE_SERVICE_ACCOUNT_EMAIL:'',GOOGLE_PRIVATE_KEY:'',SUPABASE_URL:backend,SUPABASE_SERVICE_ROLE_KEY:'local-culture-test-key',ADMIN_EMAILS:admin,PORT:'3017'}});
 app.stdout.on('data',()=>{});app.stderr.on('data',chunk=>appErrors.push(String(chunk)));app.on('error',e=>appErrors.push(e.message));
 let ready=false;for(let n=0;n<60;n++){try{const r=await request('/api/culture-night');if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}
 assert.ok(ready,'Isolated Next server did not start');
 for(const path of ['/17SDGs-COSTUME-RUNWAY','/en/17SDGs-COSTUME-RUNWAY']){const r=await request(path);assert.equal(r.status,200);const html=await r.text();assert.ok(html.includes('17 SDGs'));assert.ok(html.includes('/images/sdgs/17.jpg'));}
 console.log('PASS VI/EN public routes render all official SDG icons');
 for(const [oldPath,newPath] of [['/culture-night','/17SDGs-COSTUME-RUNWAY'],['/en/culture-night','/en/17SDGs-COSTUME-RUNWAY']]){
  const response=await fetch(base+oldPath,{redirect:'manual'});assert.equal(response.status,308);assert.equal(response.headers.get('location'),newPath);
 }
 assert.equal((await request('/api/culture-night','POST',{...input(17,[1,2]),participants:4})).status,400);
 assert.equal((await request('/api/culture-night','POST',{...input(17,[1,2]),sdg_count:1})).status,400);
 assert.equal((await request('/api/culture-night','POST',input(17,[1,2,3,4]))).status,400);
 assert.equal((await request('/api/culture-night','POST',input(17,[1]))).status,400);
 console.log('PASS legacy URLs redirect and registration rejects more than 3 performers');
 for(const path of ['/api/admin/culture-night','/api/admin/culture-night/export'])assert.equal((await request(path)).status,401);
 assert.equal((await request('/api/admin/culture-night','POST',{action:'admin_cancel',id:'forged'})).status,401);
 const foreign=await fetch(base+'/api/culture-night',{method:'POST',headers:{Origin:'https://other.invalid','Content-Type':'application/json'},body:JSON.stringify(input(1,[1]))});assert.equal(foreign.status,403);
 console.log('PASS admin reads/exports/writes require authentication; foreign-origin writes fail');
 const attempts=await Promise.all([request('/api/culture-night','POST',input(1,[1,2])),request('/api/culture-night','POST',input(1,[1,2]))]);
 if(attempts.some(r=>![201,409].includes(r.status)))console.error('Unexpected test responses:',await Promise.all(attempts.map(r=>r.clone().text())));
 assert.deepEqual(attempts.map(r=>r.status).sort(),[201,409]);const winner=await attempts.find(r=>r.status===201).json();
 assert.match(winner.token,/^[a-f0-9]{64}$/);assert.equal(winner.entry.sdgs.length,2);
 const secondResponse=await request('/api/culture-night','POST',input(2,[1,2]));assert.equal(secondResponse.status,201);
 const second=await secondResponse.json();assert.equal(second.entry.sdgs.length,2);assert.equal(new Set(second.entry.sdgs).size,2);
 assert.deepEqual(winner.entry.sdgs,[1,2]);assert.deepEqual(second.entry.sdgs,[1,2]);
 console.log('PASS concurrent manual registrations for one chapter return one success and one atomic conflict');
 assert.equal((await request(`/api/culture-night?id=${winner.entry.id}`)).status,403);
 const updated=await request('/api/culture-night','PATCH',{id:winner.entry.id,script_vi:'Thuyết minh riêng qua HTTP',script_en:'Private narration over HTTP'},winner.token);assert.equal(updated.status,200);
 const publicState=await (await request('/api/culture-night')).json();const publicText=JSON.stringify(publicState);for(const secret of ['HTTP Private Contact','0971234567','Private narration over HTTP',winner.token,'edit_token_hash'])assert.ok(!publicText.includes(secret));
 assert.equal((await request(`/api/culture-night?id=${winner.entry.id}`,'GET',null,winner.token)).status,200);
 assert.ok(Number(await sql('select count(*) from public.culture_sheet_sync where version>synced_version;'))>=2);
 console.log('PASS private script updates enqueue automatic Sheets sync and never leak into public state');
 const streamAbort=new AbortController();const stream=await fetch(base+'/api/culture-night/live',{signal:streamAbort.signal});assert.equal(stream.status,200);assert.match(stream.headers.get('content-type'),/text\/event-stream/);
 const reader=stream.body.getReader();const initial=new TextDecoder().decode((await reader.read()).value);assert.ok(initial.includes('data:'));assert.ok(!initial.includes('contact_name'));
 const other=await request('/api/culture-night','POST',input(3,[16,17]));assert.equal(other.status,201);
 let liveUpdate=false;for(let n=0;n<5;n++){const text=new TextDecoder().decode((await reader.read()).value);if(text.includes('"chapter_id":3')){liveUpdate=true;break;}}
 streamAbort.abort();assert.ok(liveUpdate);console.log('PASS live SSE delivers the new SDG allocation');
 const adminState=await (await request('/api/admin/culture-night','GET',null,null,true)).json();assert.equal(adminState.entries.length,3);assert.ok(JSON.stringify(adminState).includes('Private narration over HTTP'));assert.ok(!JSON.stringify(adminState).includes('edit_token_hash'));
 for(const entry of [winner.entry,second.entry]){const response=await request('/api/admin/culture-night','POST',{action:'admin_update',id:entry.id,contact_name:entry.contact_name,phone:entry.phone,participants:entry.participants,sdgs:[1,2],script_vi:entry.chapter_id===winner.entry.chapter_id?'Private narration over HTTP':'',script_en:entry.chapter_id===winner.entry.chapter_id?'HTTP narration':''},null,true);assert.equal(response.status,200);}
 const sharing=await (await request('/api/culture-night')).json();assert.equal(sharing.allocations.filter(a=>a.sdg_id===1&&[winner.entry.chapter_id,second.entry.chapter_id].includes(a.chapter_id)).length,2);
 console.log('PASS two chapters can share the same SDGs through admin HTTP edits');
 const exported=await request('/api/admin/culture-night/export','GET',null,null,true);assert.equal(exported.status,200);const bytes=new Uint8Array(await exported.arrayBuffer());assert.equal(bytes[0],80);assert.equal(bytes[1],75);
 assert.equal((await request('/api/admin/culture-night','POST',{action:'admin_cancel',id:winner.entry.id},null,true)).status,200);
 const released=await (await request('/api/culture-night')).json();assert.ok(!released.allocations.some(a=>a.chapter_id===winner.entry.chapter_id));assert.ok(released.allocations.some(a=>a.chapter_id===second.entry.chapter_id));
 console.log('PASS authenticated admin list/export/cancel preserve other chapters through real HTTP handlers');
 const guestPage=await fetch(base+'/admin/culture-night',{redirect:'manual'});assert.equal(guestPage.status,307);assert.ok(guestPage.headers.get('location').includes('/admin/login'));
 const adminPage=await request('/admin/culture-night','GET',null,null,true);assert.equal(adminPage.status,200);assert.ok((await adminPage.text()).includes('17 SDGs Costume Challenge'));
 console.log('PASS admin page redirects guests and renders for allowlisted admins');
 if(process.argv.includes('--preview')){console.log('PREVIEW_READY http://localhost:3017/17SDGs-COSTUME-RUNWAY (test data only). Send stop to end.');await new Promise(resolve=>{process.stdin.resume();process.stdin.on('data',()=>resolve());});}
 console.log('9 end-to-end HTTP groups passed.');
}finally{
 if(app){app.kill();await new Promise(resolve=>{if(app.exitCode!==null)resolve();else{app.once('exit',resolve);setTimeout(resolve,3000);}});}
 if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 if(created)await sql(`drop database ${db};`,'postgres');
}
