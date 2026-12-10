import {useId,useMemo,useState} from "react";
import {collectMatchPairs,connectionsFor} from "../lib/matchConnections";
import type {MatchConnectionPlayer,MatchConnectionRound} from "../lib/matchConnections";
import s from "../styles/MatchConnections.module.css";

type Props={players:readonly MatchConnectionPlayer[];rounds:readonly MatchConnectionRound[];viewerId?:string|null;scope?:"round"|"game"};
type CardPlayer={name:string;self?:boolean};
const plural=new Intl.PluralRules("ru");
function matchCount(count:number){
  const suffix=plural.select(count);
  return count+" "+(suffix==="one"?"совпадение":suffix==="few"?"совпадения":"совпадений");
}
function initials(name:string){
  return name.trim().split(/\s+/u).slice(0,2).map(part=>Array.from(part)[0]??"").join("").toUpperCase()||"?";
}
function PlayerCard({name,self}:CardPlayer){
  return <div className={s.node}>
    <span className={s.monogram} aria-hidden="true">{initials(name)}</span>
    <strong>{name}</strong>{self&&<span className={s.self}>Ты</span>}
  </div>;
}
function ConnectionCard({left,right,count,tone,label,hint,note}:{left:CardPlayer;right:CardPlayer;count:number;tone:"high"|"low";label:string;hint:string;note?:string}){
  return <article className={s.pair} data-tone={tone}>
    <header className={s.pairTitle}>
      <p>{hint}</p><h3>{label}</h3>
    </header>
    <div className={s.bridge}>
      <PlayerCard {...left}/>
      <div className={s.wire}>
        <strong className={s.count}><span aria-hidden="true">{count}</span><span className={s.srOnly}>{matchCount(count)}</span></strong>
      </div>
      <PlayerCard {...right}/>
    </div>
    {note&&<p className={s.note}>{note}</p>}
  </article>;
}

export default function MatchConnections({players,rounds,viewerId,scope="game"}:Props){
  const titleId=useId();
  const selectId=useId();
  const [picked,setPicked]=useState<string>();
  const names=useMemo(()=>new Map(players.map(p=>[p.id,p.name])),[players]);
  const weights=useMemo(()=>collectMatchPairs(players,rounds),[players,rounds]);
  const active=(picked&&names.has(picked)?picked:viewerId&&names.has(viewerId)?viewerId:players[0]?.id)??"";
  const label=(id:string)=>names.get(id)??"Игрок";
  const card=(id:string):CardPlayer=>({name:label(id),self:id===viewerId});
  const links=connectionsFor(weights,active);
  const overall=weights[0]?.count?weights[0]:undefined;
  const bestPairs=overall?weights.filter(pair=>pair.count===overall.count):[];
  const highest=links[0];
  const lowest=links[links.length-1];
  const lowTies=lowest?links.filter(link=>link.count===lowest.count):[];
  const highTies=highest?links.filter(link=>link.count===highest.count):[];
  const sameAsOverall=!!overall&&!!highest&&
    ((overall.firstId===active&&overall.secondId===highest.id)||(overall.secondId===active&&overall.firstId===highest.id));
  const showLowest=!!lowest&&!!highest&&(lowest.count<highest.count||lowest.count===0);
  const tieNote=(count:number)=>count>1?"Ещё с таким же результатом: "+(count-1)+".":undefined;

  return <section className={s.panel} aria-labelledby={titleId}>
    <p className={s.eyebrow}>СВЯЗИ ИГРОКОВ</p>
    <h2 id={titleId}>{scope==="round"?"Совпадения в этом раунде":"Карта совпадений за партию"}</h2>
    <p className={s.intro}>{scope==="round"?"Число на линии показывает, сколько ответов совпало у пары в этом раунде.":"Число на линии показывает, сколько ответов совпало у пары за все раунды на совпадения."}</p>
    {!weights.length?<p className={s.empty}>Пока никто не ответил в одном раунде с другим игроком.</p>:<>
      {overall?<ConnectionCard left={card(overall.firstId)} right={card(overall.secondId)} count={overall.count}
        tone="high" hint="Больше всего совпадений в комнате" label={scope==="round"?"На одной волне в этом раунде":bestPairs.length>1?"Соулмейты · ничья":"Соулмейты партии"} note={tieNote(bestPairs.length)}/>:
        <p className={s.empty}>Пока ни одного общего ответа.</p>}
      <label className={s.select} htmlFor={selectId}>Показать связи игрока
        <select id={selectId} value={active} onChange={event=>setPicked(event.target.value)}>
          {players.map(p=><option key={p.id} value={p.id}>{p.name}{p.id===viewerId?" (ты)":""}</option>)}
        </select>
      </label>
      {highest?<div className={s.personal} key={active}>
        {highest.count>0&&!sameAsOverall&&<ConnectionCard left={card(active)} right={card(highest.id)} count={highest.count} tone="high"
          hint="Больше всего у этого игрока" label="На одной волне" note={tieNote(highTies.length)}/>}
        {showLowest&&<ConnectionCard left={card(active)} right={card(lowTies[0].id)} count={lowTies[0].count}
          tone="low" hint="Меньше всего у этого игрока" label="Повод познакомиться ближе" note={tieNote(lowTies.length)}/>}
        {!showLowest&&links.length>1&&<p className={s.equal}>По всем показанным связям одинаковое число совпадений.</p>}
        {links.length>1&&<details className={s.more}><summary>Все связи игрока ({links.length})</summary>
          <ul>{links.map(({id,count})=><li key={id}><span>{label(id)}</span><strong>{matchCount(count)}</strong></li>)}</ul>
        </details>}
      </div>:<p className={s.empty} key={active}>Этот игрок пока ни с кем не ответил в одном раунде.</p>}
        {bestPairs.length>1&&<details className={s.more}><summary>Все пары с максимумом ({bestPairs.length})</summary>
          <ul>{bestPairs.map(pair=><li key={JSON.stringify([pair.firstId,pair.secondId])}><span>{label(pair.firstId)} и {label(pair.secondId)}</span><strong>{matchCount(pair.count)}</strong></li>)}</ul>
        </details>}
    </>}
  </section>;
}
