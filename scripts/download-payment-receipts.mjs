// Read-only Supabase export. Credentials never leave request headers or enter logs.
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { resolve,dirname,relative,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { createHash } from 'node:crypto';

const root=fileURLToPath(new URL('../',import.meta.url));
const bucket='payment-receipts';
const timestamp=new Date().toISOString().replace(/[:.]/g,'-');
const output=resolve(root,'downloads',bucket,timestamp);
const filesDir=resolve(output,'files');
const pause=ms=>new Promise(done=>setTimeout(done,ms));

// Storage keys are untrusted filesystem input. Never allow traversal or Windows
// alternate streams, reserved names, trailing dots or a separator inside a segment.
function safePath(key){
  if(typeof key!=='string'||!key||key.split('/').some(part=>!part||part==='.'||part==='..'||/[\\\x00-\x1f<>:"|?*]/.test(part)||/[. ]$/.test(part)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)))throw new Error('Unsafe storage path');
  const target=resolve(filesDir,...key.split('/'));
  if(!target.startsWith(filesDir+sep))throw new Error('Unsafe storage path');
  return target;
}
const encodeKey=key=>key.split('/').map(encodeURIComponent).join('/');
const csvCell=value=>{
  let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
};

async function run(){
  // Parse dotenv as data; never execute or display its contents.
  const config={...process.env,...parseEnv(await readFile(resolve(root,'.env'),'utf8'))};
  const rawUrl=config.SUPABASE_URL,key=config.SUPABASE_SERVICE_ROLE_KEY;
  if(!rawUrl||!key)throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  let base;try{base=new URL(rawUrl);}catch{throw new Error('Invalid SUPABASE_URL');}
  if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)throw new Error('SUPABASE_URL must be an HTTPS project URL');
  const origin=base.href.replace(/\/$/,'');
  const headers={apikey:key,...(!key.startsWith('sb_secret_')?{Authorization:`Bearer ${key}`}:{})};
  async function request(path,body){
    for(let attempt=0;attempt<4;attempt++){
      let response;
      try{
        response=await fetch(origin+'/'+path,{method:body?'POST':'GET',headers:{...headers,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(45000)});
      }catch{
        if(attempt<3){await pause(1000*2**attempt);continue;}
        throw new Error('Network request failed or timed out');
      }
      if(response.ok)return response;
      const status=response.status;await response.body?.cancel().catch(()=>{});
      if((status===429||status>=500)&&attempt<3){await pause(1000*2**attempt);continue;}
      throw new Error(`Supabase HTTP ${status}`);
    }
  }
  console.log('Listing all objects in private bucket payment-receipts…');
  const objects=new Map(),queue=[''],seen=new Set();
  while(queue.length){
    const prefix=queue.shift();if(seen.has(prefix))continue;seen.add(prefix);
    for(let offset=0;;){
      const batch=await (await request(`storage/v1/object/list/${bucket}`,{prefix,limit:100,offset,sortBy:{column:'name',order:'asc'}})).json();
      if(!Array.isArray(batch))throw new Error('Unexpected Storage listing response');
      for(const item of batch){
        const path=prefix?`${prefix}/${item.name}`:item.name;safePath(path);
        if(item.id===null){queue.push(path);continue;}
        objects.set(path,{path,expectedSize:Number.isFinite(item.metadata?.size)?item.metadata.size:null,source:'storage'});
      }
      if(batch.length<100)break;offset+=batch.length;
    }
  }
  console.log(`Found ${objects.size} stored files across ${seen.size} folders.`);
  const matches=new Map();let mappingError=null;
  try{
    for(let offset=0;;){
      const params=new URLSearchParams({select:'id,status,receipt_path,registrant_name:order_data->>name',receipt_path:'not.is.null',order:'id.asc',limit:'500',offset:String(offset)});
      const rows=await (await request(`rest/v1/registrations?${params}`)).json();
      if(!Array.isArray(rows))throw new Error('Unexpected registration response');
      for(const row of rows){
        if(!row.receipt_path)continue;safePath(row.receipt_path);
        const group=matches.get(row.receipt_path)||[];group.push(row);matches.set(row.receipt_path,group);
        if(!objects.has(row.receipt_path))objects.set(row.receipt_path,{path:row.receipt_path,expectedSize:null,source:'registration'});
      }
      if(rows.length<500)break;offset+=rows.length;
    }
  }catch(error){mappingError=error.message;console.log('Registration mapping unavailable; bucket files will still be downloaded.');}
  await mkdir(filesDir,{recursive:true});
  const tasks=[...objects.values()].sort((a,b)=>a.path.localeCompare(b.path));
  const results=new Array(tasks.length);let cursor=0,finished=0;
  async function worker(){
    while(cursor<tasks.length){
      const index=cursor++,item=tasks[index];
      try{
        const target=safePath(item.path);
        const response=await request(`storage/v1/object/authenticated/${bucket}/${encodeKey(item.path)}`);
        const bytes=Buffer.from(await response.arrayBuffer());
        if(!bytes.length)throw new Error('Downloaded file is empty');
        if(item.expectedSize!==null&&bytes.length!==item.expectedSize)throw new Error('Downloaded size differs from Storage metadata');
        await mkdir(dirname(target),{recursive:true});await writeFile(target,bytes,{flag:'wx'});
        results[index]={...item,status:'downloaded',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),error:null};
      }catch(error){results[index]={...item,status:'failed',bytes:0,sha256:null,error:error.message};}
      finished++;if(finished%10===0||finished===tasks.length)console.log(`Processed ${finished}/${tasks.length} files.`);
    }
  }
  await Promise.all(Array.from({length:Math.min(4,tasks.length)},worker));
  const records=results.map(item=>{
    const refs=matches.get(item.path)||[];
    return {...item,localFile:item.status==='downloaded'?'files/'+item.path:'',registrationIds:refs.map(r=>r.id).join('; '),names:refs.map(r=>r.registrant_name||'').join('; '),registrationStatuses:refs.map(r=>r.status).join('; ')};
  });
  const columns=['path','localFile','registrationIds','names','registrationStatuses','status','bytes','sha256','source','error'];
  await writeFile(resolve(output,'manifest.csv'),'\uFEFF'+[columns,...records.map(row=>columns.map(column=>row[column]??''))].map(row=>row.map(csvCell).join(',')).join('\r\n'),'utf8');
  const summary={bucket,exportedAt:new Date().toISOString(),storedObjects:[...objects.values()].filter(o=>o.source==='storage').length,referencedOnly:[...objects.values()].filter(o=>o.source==='registration').length,downloaded:results.filter(r=>r.status==='downloaded').length,failed:results.filter(r=>r.status==='failed').length,totalBytes:results.reduce((sum,r)=>sum+r.bytes,0),unmatchedFiles:records.filter(r=>!r.registrationIds).length,mappingError};
  await writeFile(resolve(output,'summary.json'),JSON.stringify(summary,null,2)+'\n','utf8');
  await writeFile(resolve(output,'README.txt'),'Private payment-receipt export. Keep this folder private.\nImages retain their original Storage paths under files/.\nmanifest.csv matches files to registrations; an empty registration ID means no current database reference.\nsummary.json records totals and any mapping problem. Failed rows contain no downloaded image.\n','utf8');
  console.log(JSON.stringify({...summary,output:relative(root,output)},null,2));
  if(summary.failed)process.exitCode=2;
}
run().catch(error=>{
  // Never print stack traces, environment contents, response bodies or request URLs.
  const safe=error.message.startsWith('Supabase HTTP ')||/^(Missing SUPABASE_|Invalid SUPABASE_URL|SUPABASE_URL must|Network request|Unsafe storage path|Unexpected )/.test(error.message);
  console.error(safe?error.message:'Export failed; check local filesystem permissions and Supabase configuration.');process.exitCode=1;
});
