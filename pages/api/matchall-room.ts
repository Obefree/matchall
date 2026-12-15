import type {NextApiRequest,NextApiResponse} from "next";
import {createHash} from "node:crypto";
import {applyAction, createRoom, refreshScoring, isRoundCount, isUniqueRoundCount, countCustomTopics, categoriesFor} from "../../lib/matchall";
import type {Action,Room,AnswerRef} from "../../lib/matchall";

export const config={api:{bodyParser:{sizeLimit:"12kb"}}};
type Row={code:string;revision:number;expires_at:string;state:Room};
class GameError extends Error{constructor(public status:number,message:string){super(message);}}

function idFor(id:string,own:string){return id===own?id:createHash("sha256").update(id).digest("hex").slice(0,20);}
function forPlayer(room:Room,id:string,revision:number):Room {
  const viewKey=(key:string)=>idFor(key,id);
  const map=<T,>(obj:Record<string,T>)=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[viewKey(k),v]));
  return {...room,roundHistory:room.stage==="finished"?Object.fromEntries(Object.entries(room.roundHistory??{}).map(([index,entry])=>[index,{eligibleIds:entry.eligibleIds.map(viewKey),categories:entry.categories?map(entry.categories):undefined,results:map(Object.fromEntries(Object.entries(entry.results).map(([key,row])=>[key,{...row,answers:id===room.hostId?row.answers:row.answers.map(()=> "")}]))) }])):undefined,answerCategories:room.stage==="results"?map(room.answerCategories??categoriesFor(room)):undefined,pointMerges:undefined,customPicks:undefined,customTopicCount:countCustomTopics(room),revision,hostId:viewKey(room.hostId),players:room.players.map(p=>({...p,id:viewKey(p.id)})),
    offers:room.offers[id]?{[id]:room.offers[id]}:{},
    picks:Object.fromEntries(Object.entries(room.picks).map(([k,v])=>[viewKey(k),k===id?v:"✓"])),
    submissions:Object.fromEntries(Object.keys(room.submissions).map(k=>[viewKey(k),[]])),
    results:map(room.results),totals:map(room.totals),matchConnections:room.matchConnections?.map(row=>map(row)),pointOverrides:room.pointOverrides?map(room.pointOverrides):{}};
}

async function database(search:string,method="GET",body?:unknown) {
  const url=process.env.MATCHALL_DATABASE_URL,key=process.env.MATCHALL_DATABASE_KEY,token=process.env.MATCHALL_SERVER_TOKEN;
  if(!url||!key||!token)throw new GameError(503,"Хранилище комнат ещё не подключено.");
  const response=await fetch(url+"/rest/v1/matchall_rooms"+search,{
    method, cache:"no-store",
    headers:{"apikey":key,"x-matchall-server":token,"Content-Type":"application/json","Prefer":"return=representation"},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),
  });
  if(response.status===409)return null;
  if(!response.ok){console.error("MatchAll database request failed",method,response.status);throw new GameError(503,"Не удалось связаться с хранилищем комнат. Попробуй ещё раз.");}
  return await response.json() as Row[];
}

export default async function handler(req:NextApiRequest,res:NextApiResponse){
  res.setHeader("Cache-Control","private, no-store");
  try{
    if(req.method!=="GET"&&req.method!=="POST"){res.setHeader("Allow","GET, POST");throw new GameError(405,"Метод недоступен.");}
    const code=typeof req.query.code==="string"?req.query.code:"";
    if(!/^[A-F0-9]{6}$/.test(code))throw new GameError(400,"Проверь код комнаты.");
    const id=req.headers.authorization?.match(/^Bearer ([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i)?.[1];
    if(!id)throw new GameError(401,"Войди в комнату заново.");
    const query="?code=eq."+code;
    const body=req.body??{};
    if(req.method==="POST"&&!["create","join","begin","removePlayer","setPack","setAllowCustomTopics","pick","submit","reveal","next","resume","merge","resetMerges","point","resetPoints","groupAnswers"].includes(body.type))throw new GameError(400,"Неизвестное действие.");
    for(let i=0;i<8;i++){
      const rows=await database(query);
      const row=rows?.[0];
      if(row&&Date.parse(row.expires_at)<Date.now())throw new GameError(404,"Эта комната закрыта.");
      if(req.method==="GET"){
        if(!row||!row.state.players.some(p=>p.id===id))throw new GameError(404,"Комната не найдена.");
        return res.status(200).json(forPlayer(refreshScoring(row.state),id,row.revision));
      }
      if(body.type==="create"){
        if(row)throw new GameError(409,"Этот код занят. Создай комнату заново.");
        const name=checkedName(body.name);
        const created=await database("","POST",{code,state:createRoom({id,name})});
        if(!created?.length)throw new GameError(409,"Этот код занят. Создай комнату заново.");
        if(Math.random()<0.08){await database("?expires_at=lt."+encodeURIComponent(new Date().toISOString()),"DELETE").catch(()=>{});}
        return res.status(201).json({ok:true});
      }
      if(!row)throw new GameError(404,"Комната не найдена. Проверь код у ведущего.");
      const room=refreshScoring(row.state);
      let action:Action;
      if(body.type==="join"){
        if(room.players.length>=30&&!room.players.some(p=>p.id===id))throw new GameError(409,"В комнате уже 30 игроков.");
        action={type:"join",player:{id,name:checkedName(body.name)}};
      } else {
        if(!room.players.some(p=>p.id===id))throw new GameError(403,"Ты не в этой комнате.");
        if(body.type==="begin"){
          if(room.hostId!==id)throw new GameError(403,"Только ведущий может начать партию.");
          if(body.roundCount!==undefined&&!isRoundCount(body.roundCount))throw new GameError(400,"Выбери от 2 до 20 раундов.");
          if(body.uniqueRoundCount!==undefined&&!isUniqueRoundCount(body.uniqueRoundCount))throw new GameError(400,"Выбери от 0 до 10 раундов на уникальность.");
          action={type:"begin",id,roundCount:body.roundCount,uniqueRoundCount:body.uniqueRoundCount};
        }else if(body.type==="removePlayer"){
          if(room.hostId!==id)throw new GameError(403,"Только ведущий может удалять игроков.");
          if(room.stage!=="lobby")throw new GameError(409,"Удалять игроков можно до начала партии.");
          if(typeof body.playerId!=="string")throw new GameError(400,"Игрок не найден.");
          const player=room.players.find(p=>idFor(p.id,id)===body.playerId);
          if(!player)throw new GameError(404,"Игрок уже покинул комнату.");
          if(player.id===room.hostId)throw new GameError(400,"Ведущего нельзя удалить.");
          action={type:"removePlayer",id,playerId:player.id};
        }else if(body.type==="setPack"){
          if(room.hostId!==id)throw new GameError(403,"Только ведущий может менять пакет.");
          if(body.pack!=="general"&&body.pack!=="childhood")throw new GameError(400,"Неизвестный пакет.");
          action={type:"setPack",id,pack:body.pack};
        }else if(body.type==="setAllowCustomTopics"){
          if(room.hostId!==id)throw new GameError(403,"Только ведущий может менять настройку своих тем.");
          if(typeof body.allow!=="boolean")throw new GameError(400,"Неверная настройка своих тем.");
          action={type:"setAllowCustomTopics",id,allow:body.allow};
        }else if(body.type==="pick"){
          if(typeof body.topic!=="string"||(body.custom!==undefined&&typeof body.custom!=="boolean"))throw new GameError(400,"Сначала выбери или введи тему.");
          action={type:"pick",id,topic:body.topic,custom:body.custom};
        }else if(body.type==="submit"){
          if(!Array.isArray(body.answers)||body.answers.length!==3||!body.answers.every((v:unknown)=>typeof v==="string")||!Number.isInteger(body.roundIndex))throw new GameError(400,"Нужны три ответа.");
          action={type:"submit",id,roundIndex:body.roundIndex,answers:body.answers};
        }else if(body.type==="groupAnswers"){
          if(room.hostId!==id)throw new GameError(403,"Только ведущий может менять очки.");
          if(!Number.isInteger(body.roundIndex)||!Array.isArray(body.selected)||body.selected.length<2||body.selected.length>90)
            throw new GameError(400,"Выбери не менее двух ответов.");
          const selected:AnswerRef[]=body.selected.map((ref:unknown)=>{
            if(!ref||typeof ref!=="object")throw new GameError(400,"Ответ не найден.");
            const item=ref as Partial<AnswerRef>;
            const player=room.players.find(p=>idFor(p.id,id)===item.playerId);
            const index=item.answerIndex;
            if(!player||typeof index!=="number"||!Number.isInteger(index)||index<0||index>2)
              throw new GameError(400,"Ответ не найден.");
            return {playerId:player.id,answerIndex:index};
          });
          action={type:"groupAnswers",id,roundIndex:body.roundIndex,selected};
        }else if(body.type==="point"||body.type==="resetPoints"){
          if(room.hostId!==id)throw new GameError(403,"Только ведущий может менять очки.");
          if(!Number.isInteger(body.roundIndex))throw new GameError(400,"Номер раунда не указан.");
          if(body.type==="point"){
            const player=room.players.find(p=>idFor(p.id,id)===body.playerId);
            if(!player||!Number.isInteger(body.answerIndex)||body.answerIndex<0||body.answerIndex>2||typeof body.award!=="boolean")throw new GameError(400,"Ответ не найден.");
            let partner:{playerId:string;answerIndex:number}|undefined;
            if(body.partner!==undefined){
              const other=room.players.find(p=>idFor(p.id,id)===body.partner?.playerId);
              const index=body.partner?.answerIndex;
              if(!other||!Number.isInteger(index)||index<0||index>2)throw new GameError(400,"Ответ другого игрока не найден.");
              partner={playerId:other.id,answerIndex:index};
            }
            action={type:"point",id,roundIndex:body.roundIndex,playerId:player.id,answerIndex:body.answerIndex,award:body.award,partner};
          }else action={type:"resetPoints",id,roundIndex:body.roundIndex};
        }else if(body.type==="merge"||body.type==="resetMerges"){
          if(!Number.isInteger(body.roundIndex))throw new GameError(400,"Номер раунда не указан.");
          if(body.type==="merge"){
            if(typeof body.first!=="string"||typeof body.second!=="string")throw new GameError(400,"Выбери два ответа.");
            action={type:"merge",id,roundIndex:body.roundIndex,first:body.first,second:body.second};
          }else action={type:"resetMerges",id,roundIndex:body.roundIndex};
        }else {
          if(body.type==="resume"&&room.hostId!==id)throw new GameError(403,"Только ведущий может начать второй этап.");
          action={type:body.type,id};
        }
      }
      let next:Room;
      try{next=applyAction(room,action);}catch(error){throw new GameError(409,error instanceof Error?error.message:"Действие недоступно.");}
      if(next===row.state)return res.status(200).json({ok:true,room:forPlayer(next,id,row.revision)});
      const updated=await database(query+"&revision=eq."+row.revision,"PATCH",{revision:row.revision+1,state:next});
      if(updated?.length)return res.status(200).json({ok:true,room:forPlayer(next,id,row.revision+1)});
    }
    throw new GameError(409,"Комната обновляется. Повтори действие.");
  }catch(error){
    if(error instanceof GameError)return res.status(error.status).json({error:error.message});
    console.error("MatchAll room request failed");
    return res.status(503).json({error:"Связь с комнатой потеряна. Попробуй ещё раз."});
  }
}

function checkedName(value:unknown){
  if(typeof value!=="string"||!value.trim()||value.trim().length>24)throw new GameError(400,"Введи имя длиной до 24 символов.");
  return value.trim();
}
