import { cultureRpc } from '@/lib/culture-night-server';
export const runtime='nodejs';
export const maxDuration=60;
export async function GET(request:Request) {
  const encoder=new TextEncoder();let cancelled=false;
  const stream=new ReadableStream({
    async start(controller){
      let lastVersion=-1;
      const until=Date.now()+40000;
      try {
        while(!cancelled&&!request.signal.aborted&&Date.now()<until){
          const state=await cultureRpc('public');
          if(cancelled||request.signal.aborted)break;
          if(state.settings.version!==lastVersion){controller.enqueue(encoder.encode(`data: ${JSON.stringify(state)}\n\n`));lastVersion=state.settings.version;}
          else controller.enqueue(encoder.encode(': heartbeat\n\n'));
          await new Promise(resolve=>setTimeout(resolve,2000));
        }
      }catch{if(!cancelled&&!request.signal.aborted)controller.enqueue(encoder.encode('event: unavailable\ndata: {}\n\n'));}
      finally{if(!cancelled)controller.close();}
    },cancel(){cancelled=true;},
  });
  return new Response(stream,{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'}});
}
