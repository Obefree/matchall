import type {Room,RoundArchive} from "./matchall";
import {collectMatchPairs} from "./matchConnections";
export function reportFor(room:Room, merged:Record<string,string>={}){
 const owner=(id:string)=>merged[id]??id;
 const people=room.players.filter(p=>owner(p.id)===p.id);
 const names=new Map(people.map(p=>[p.id,p.name]));
 const totals=Object.fromEntries(people.map(p=>[p.id,0]));
 for(const p of room.players)totals[owner(p.id)]=(totals[owner(p.id)]??0)+(room.totals[p.id]??0);
 const connections=(room.matchConnections??[]).map(row=>{
   const grouped:Record<string,string[]>={};
   for(const [id,tokens] of Object.entries(row??{}))grouped[owner(id)]=[...new Set([...(grouped[owner(id)]??[]),...tokens])];
   return grouped;
 });
 const pairs=collectMatchPairs(people,connections);
 const rounds=room.rounds.map((round,index)=>{
   const history:RoundArchive|undefined=room.roundHistory?.[index]??(index===room.roundIndex&&room.stage==="finished"?{eligibleIds:room.players.filter(p=>(p.startRound??0)<=index).map(p=>p.id),results:room.results}:undefined);
   const tokens=connections[index];
   const submitted=history?new Set(Object.keys(history.results).map(owner)).size:tokens?Object.keys(tokens).length:null;
   const answers=history?Object.values(history.results).reduce((sum,r)=>sum+r.answers.length,0):null;
   const points=history?Object.values(history.results).reduce((sum,r)=>sum+r.points,0):null;
   const eligible=history?new Set(history.eligibleIds.map(owner)).size:new Set(room.players.filter(p=>(p.startRound??0)<=index).map(p=>owner(p.id))).size;
   return {index:index+1,...round,submitted,eligible,answers,points,rate:answers&&points!==null?points/answers:null,
     pairMatches:round.mode==="match"&&tokens?collectMatchPairs(people,[tokens]).reduce((sum,p)=>sum+p.count,0):null,
     rows:history?Object.entries(history.results).map(([id,r])=>({player:names.get(owner(id))??"Игрок",profile:room.players.findIndex(p=>p.id===id)+1,...r,categories:history.categories?.[id]})):null};
 });
 const players=people.map(p=>({id:p.id,name:p.name,points:totals[p.id]??0,
   profiles:room.players.filter(other=>owner(other.id)===p.id).length,
   submitted:rounds.filter(r=>r.rows?.some(row=>owner(room.players[row.profile-1]?.id)===p.id)||(!r.rows&&connections[r.index-1]?.[p.id])).length
 })).sort((a,b)=>b.points-a.points);
 const known=rounds.filter(r=>r.answers!==null);
 return {players,rounds,pairs,connections,archived:known.length,
   answers:known.reduce((sum,r)=>sum+(r.answers??0),0),recordedPoints:known.reduce((sum,r)=>sum+(r.points??0),0),
   points:players.reduce((sum,p)=>sum+p.points,0),pairMatches:pairs.reduce((sum,p)=>sum+p.count,0),
   submitted:rounds.reduce((sum,r)=>sum+(r.submitted??0),0)};
}
