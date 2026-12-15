import {useState} from "react";
import type {Room} from "../lib/matchall";
import {reportFor} from "../lib/matchallReport";
import s from "../styles/GameReport.module.css";
function save(name:string,content:string,type:string){
 const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function csvCell(value:unknown){
 const text=String(value??"");return '"'+(/^[\s]*[=+@-]/.test(text)?"'"+text:text).replace(/"/g,'""')+'"';
}
export default function GameReport({room,code,isHost}:{room:Room;code:string;isHost:boolean}){
 const [merged,setMerged]=useState<Record<string,string>>({});
 const [first,setFirst]=useState("");
 const [second,setSecond]=useState("");
 const report=reportFor(room,merged);
 const complete=report.archived===room.rounds.length;
 const max=Math.max(1,...report.players.map(p=>p.points));
 const best=report.pairs[0]?.count??0;
 const name=(id:string)=>report.players.find(p=>p.id===id)?.name??"Игрок";
 const weights=new Map(report.pairs.map(p=>[JSON.stringify([p.firstId,p.secondId].sort()),p.count]));
 const percent=(n:number|null)=>n===null?"—":Math.round(n*100)+"%";
 const clean=()=>{
   const ids=new Map(report.players.map((p,i)=>[p.id,i+1]));
   return {code,stage:room.stage,pack:room.topicPack??"general",complete,archivedRounds:report.archived,
     players:report.players.map(({id,...p})=>({number:ids.get(id),...p})),rounds:report.rounds,
     pairs:report.pairs.map(p=>({first:ids.get(p.firstId),second:ids.get(p.secondId),count:p.count})),
     totals:{points:report.points,pairMatches:report.pairMatches,recordedAnswers:report.answers,recordedPoints:report.recordedPoints}};
 };
 function merge(){
   if(!first||!second||first===second)return;
   setMerged(old=>({...Object.fromEntries(Object.entries(old).map(([id,to])=>[id,to===second?first:to])),[second]:first}));
   setFirst("");setSecond("");
 }
 let prev:number|undefined,rank=0;
 return <section className={s.report}>
   <div className={s.heading}><span>MATCHALL / {code}</span><h2>Статистика партии</h2></div>
   <div className={s.metrics}>
     {[[report.players.length,"Участников"],[room.rounds.length,"Раундов"],[report.points,"Очков"],[report.pairMatches,"Парных совпадений"],[report.answers,complete?"Ответов":"Ответов в архиве"],[percent(report.answers?report.recordedPoints/report.answers:null),complete?"Зачтено":"Зачтено в архиве"]].map(([value,label])=><div key={label}><strong>{value}</strong><span>{label}</span></div>)}
   </div>
   {!complete&&<p className={s.note}>История сохранена не полностью: точные ответы и очки доступны для {report.archived} из {room.rounds.length} раундов. Общий счёт и сохранённые связи показаны отдельно. Пропуски не восстановлены.</p>}
   <p className={s.note}>Очки отражают автоматическое и сохранённое ручное судейство. Неучтённые смысловые совпадения могут изменить итог.</p>
   <h3>Итоговый рейтинг</h3>
   <ol className={s.ranking}>{report.players.map((p,i)=>{
     if(prev!==p.points)rank=i+1;prev=p.points;
     return <li key={p.id}><div><span>{rank}. {p.name}{p.profiles>1?" · объединено "+p.profiles:""}</span><strong>{p.points}</strong></div><div className={s.bar}><i style={{width:100*p.points/max+"%"}}/></div></li>;
   })}</ol>
   {isHost&&<div className={s.controls}>
     <details><summary>Объединить профили одного участника в отчёте</summary><p>Только для этой выгрузки. Исходная партия не меняется.</p>
       <label>Основной профиль<select value={first} onChange={e=>setFirst(e.target.value)}><option value="">Выбрать</option>{report.players.map(p=><option key={p.id} value={p.id}>{p.name} · {p.points} очков</option>)}</select></label>
       <label>Присоединить профиль<select value={second} onChange={e=>setSecond(e.target.value)}><option value="">Выбрать</option>{report.players.filter(p=>p.id!==first).map(p=><option key={p.id} value={p.id}>{p.name} · {p.points} очков</option>)}</select></label>
       <button onClick={merge} disabled={!first||!second||first===second}>Объединить в отчёте</button><button onClick={()=>{setMerged({});setFirst("");setSecond("");}}>Сбросить объединения</button>
     </details>
     <button onClick={()=>window.print()}>Распечатать / сохранить PDF</button>
     <button onClick={()=>save("MatchAll-"+code+".json",JSON.stringify(clean(),null,2),"application/json")}>Скачать данные JSON</button>
     <button onClick={()=>{const lines=[["Раунд","Тема","Режим","Игрок","Профиль","Ответ","Зачтён","Категория"],...report.rounds.flatMap(r=>(r.rows??[]).flatMap(row=>row.answers.map((answer,i)=>[r.index,r.topic,r.mode,row.player,row.profile,answer,row.earned[i]?1:0,row.categories?.[i]??""])))];save("MatchAll-"+code+"-answers.csv","\uFEFF"+lines.map(row=>row.map(csvCell).join(";")).join("\r\n"),"text/csv;charset=utf-8");}}>Скачать ответы CSV</button>
   </div>}
   {best>0&&<><h3>Соулмейты партии</h3><div className={s.pairs}>{report.pairs.filter(p=>p.count>0).slice(0,5).map(p=><div key={p.firstId+":"+p.secondId}><span>{name(p.firstId)} — {name(p.secondId)}</span><strong>{p.count}</strong></div>)}</div></>}
   {report.pairs.length>0&&<><h3>Карта совпадений</h3><p className={s.note}>Чем ярче клетка, тем больше общих зачтённых ответов. «—» — нет совместных данных.</p><div className={s.scroll}><table className={s.matrix}><thead><tr><th>Игрок</th>{report.players.map((p,i)=><th key={p.id} title={p.name}>{i+1}</th>)}</tr></thead><tbody>{report.players.map((p,i)=><tr key={p.id}><th>{i+1}. {p.name}</th>{report.players.map(q=>{const value=weights.get(JSON.stringify([p.id,q.id].sort()));return <td key={q.id} title={p.name+" — "+q.name+": "+(value??"—")} style={value===undefined?{}:{background:"rgba(138,241,207,"+(0.10+0.78*value/Math.max(1,best))+")",color:value>best/2?"#102e2a":undefined}}>{p.id===q.id?"·":value??"—"}</td>})}</tr>)}</tbody></table></div></>}
   <h3>Результативность тем</h3>
   <div className={s.topics}>{[...report.rounds].sort((a,b)=>(b.rate??-1)-(a.rate??-1)).map(r=><div key={r.index}><div><span>{r.index}. {r.topic}</span><strong>{percent(r.rate)}</strong></div><div className={s.bar}><i data-mode={r.mode} style={{width:100*(r.rate??0)+"%"}}/></div><small>{r.mode==="match"?"Совпадения":"Уникальность"} · Ответили {r.submitted??"—"} / {r.eligible} · Очки {r.points??"—"}{r.pairMatches!==null?" · Связи "+r.pairMatches:""}</small></div>)}</div>
   {isHost&&<details className={s.details}><summary>Ответы по раундам</summary>{report.rounds.map(r=><div key={r.index}><h4>{r.index}. {r.topic}</h4>{r.rows?r.rows.map(row=><p key={row.profile}><strong>{row.player}</strong> · {row.answers.map((answer,i)=>answer+(row.earned[i]?" ✓":"")+(row.categories?.[i]?" (гр. "+row.categories[i]+")":"")).join(" / ")} · +{row.points}</p>):<p>Тексты ответов не сохранились.</p>}</div>)}</details>}
 </section>;
}
