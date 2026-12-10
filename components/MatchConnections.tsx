import {useId,useMemo,useState} from "react";
import {collectMatchPairs,connectionsFor} from "../lib/matchConnections";
import type {MatchConnectionPlayer,MatchConnectionRound,MatchPair} from "../lib/matchConnections";
import s from "../styles/MatchConnections.module.css";

type Props={players:readonly MatchConnectionPlayer[];rounds?:readonly MatchConnectionRound[];
  pairs?:readonly MatchPair[];viewerId?:string|null};
const plural=new Intl.PluralRules("ru");
const emptyRounds:readonly MatchConnectionRound[]=[];
function matchCount(count:number){
  const suffix=plural.select(count);
  return count+" "+(suffix==="one"?"совпадение":suffix==="few"?"совпадения":"совпадений");
}
export function MatchConnections({players,rounds=emptyRounds,pairs,viewerId}:Props){
  const titleId=useId();
  const selectId=useId();
  const [picked,setPicked]=useState<string>();
  const names=useMemo(()=>new Map(players.map(p=>[p.id,p.name])),[players]);
  const weights=useMemo(()=>pairs?[...pairs].sort((a,b)=>b.count-a.count):collectMatchPairs(players,rounds),[pairs,players,rounds]);
  const active=(picked&&names.has(picked)?picked:viewerId&&names.has(viewerId)?viewerId:players[0]?.id)??"";
  const label=(id:string)=>names.get(id)??"Игрок";
  const links=connectionsFor(weights,active);
  const bestPairs=weights[0]?.count?weights.filter(pair=>pair.count===weights[0].count):[];
  const least=links[links.length-1]?.count;
  const leastLinks=links.filter(link=>link.count===least);
  const showLeast=least!==undefined&&(least===0||least<(links[0]?.count??0));
  const graph=links.length>6&&showLeast&&links[5].count!==least?[...links.slice(0,5),leastLinks[0]]:links.slice(0,6);
  return <section className={s.panel} aria-labelledby={titleId}>
    <h2 id={titleId}>Карта совпадений</h2>
    <p>На карте только общие ответы из раундов на совпадения. Каждая линия показывает, сколько таких ответов у пары.</p>
    {!weights.length?<p className={s.empty}>Пока нет игроков, которые ответили в одном и том же раунде.</p>:<>
      {bestPairs.length>0?<div className={s.top}>
        <h3>{bestPairs.length===1?"Больше всего совпадений":"Лидеры по совпадениям"}</h3>
        <ul>{bestPairs.slice(0,3).map(pair=><li key={JSON.stringify([pair.firstId,pair.secondId])}>
          <span>{label(pair.firstId)} и {label(pair.secondId)}</span><strong>{matchCount(pair.count)}</strong>
        </li>)}</ul>
        {bestPairs.length>3&&<p>Пар с таким же результатом: ещё {bestPairs.length-3}.</p>}
      </div>:<p className={s.empty}>В этих раундах общих ответов не было.</p>}
      <label className={s.select} htmlFor={selectId}>Показать связи игрока
        <select id={selectId} value={active} onChange={event=>setPicked(event.target.value)}>
          {players.map(p=><option key={p.id} value={p.id}>{p.name}{p.id===viewerId?" (ты)":""}</option>)}
        </select>
      </label>
      {links.length?<div className={s.network} key={active}>
        <b className={s.central}>{label(active)}{active===viewerId?" (ты)":""}</b>
        <ul className={s.graph} aria-label="Совпадения по игрокам">{graph.map(({id,count})=><li key={id}>
          <span className={s.edge} data-empty={count===0}><b><span aria-hidden="true">{count}</span><span className={s.srOnly}>{matchCount(count)}</span></b></span>
          <span className={s.partner}>{label(id)}</span>
        </li>)}</ul>
        {active===viewerId&&showLeast&&<p className={s.suggestion}>Повод познакомиться ближе: {leastLinks.slice(0,3).map(link=>label(link.id)).join(", ")}{leastLinks.length>3?` и ещё ${leastLinks.length-3}`:""} ({matchCount(least)}).</p>}
        {links.length>graph.length&&<details className={s.more}><summary>Все связи ({links.length})</summary>
          <ul>{links.map(({id,count})=><li key={id}><span>{label(id)}</span><strong>{matchCount(count)}</strong></li>)}</ul>
        </details>}
      </div>:<p className={s.empty} key={active}>Этот игрок пока ни с кем не ответил в одном и том же раунде.</p>}
    </>}
  </section>;
}
export default MatchConnections;

