import type {Action,Player,Room} from "./matchall";
async function request(code:string,id:string,body?:unknown,signal?:AbortSignal) {
  const res=await fetch("/api/matchall-room?code="+encodeURIComponent(code),{
    method:body===undefined?"GET":"POST",
    headers:{"Authorization":"Bearer "+id,"Content-Type":"application/json"},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),signal,cache:"no-store",
  });
  const result=await res.json();
  if(!res.ok){
    const error=new Error(result.error||"Не удалось связаться с комнатой.");
    throw Object.assign(error,{status:res.status});
  }
  return result;
}
export function watchRoom(code:string,receive:(room:Room|null)=>void,error:(e:Error)=>void){
  const id=sessionStorage.getItem("matchall:"+code);
  if(!id){receive(null);return ()=>{};}
  const ctrl=new AbortController();
  let timer:ReturnType<typeof setTimeout>;
  const poll=async()=>{
    try{receive(await request(code,id,undefined,ctrl.signal));}
    catch(e){
      if(ctrl.signal.aborted)return;
      if((e as {status?:number}).status===404){receive(null);return;}
      error(e instanceof Error?e:new Error("Связь с комнатой потеряна."));
    }
    if(!ctrl.signal.aborted)timer=setTimeout(poll,document.hidden?10000:1800);
  };
  void poll();
  return ()=>{ctrl.abort();clearTimeout(timer);};
}
export async function enterRoom(code:string,player:Player,create:boolean){
  await request(code,player.id,{type:create?"create":"join",name:player.name});
}
export async function actInRoom(code:string,action:Action){
  if(action.type==="join")throw new Error("Сначала войди в комнату.");
  const result=await request(code,action.id,action);
  return result.room as Room|undefined;
}
