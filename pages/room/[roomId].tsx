import {useEffect,useState} from "react";
import {useRouter} from "next/router";
import Link from "next/link";
import {actInRoom,watchRoom} from "../../lib/matchallStore";
import {cleanAnswers,defaultRoundCount,MIN_ROUNDS,MAX_ROUNDS,MAX_TOPIC_LENGTH} from "../../lib/matchall";
import type {Action,Room} from "../../lib/matchall";
import s from "../../styles/MatchAll.module.css";

function RoundForm({pending,submit}:{pending:boolean;submit:(answers:string[])=>Promise<void>}) {
  const [values,setValues]=useState(["","",""]);
  const [error,setError]=useState("");
  return <form className={s.stack} onSubmit={async e=>{
    e.preventDefault();setError("");
    try {await submit(cleanAnswers(values));} catch(e) {setError((e as Error).message);}
  }}>
    {values.map((value,i)=><label key={i}>Ответ {i+1}
      <input required maxLength={80} value={value} onChange={e=>{
        const text=e.target.value;setValues(old=>old.map((v,j)=>i===j?text:v));
      }} placeholder={"Вариант "+(i+1)}/>
    </label>)}
    <button className={s.primary} disabled={pending}>Сдать ответы</button>
    {error&&<p role="alert" className={s.error}>{error}</p>}
  </form>;
}
function MergeAnswers({answers,pending,merges,merge,reset}:{answers:string[];pending:boolean;merges:number;merge:(a:string,b:string)=>void;reset:()=>void}){
  const [first,setFirst]=useState("");
  const [second,setSecond]=useState("");
  return <details className={s.review}>
    <summary>Объединить одинаковые по смыслу ответы</summary>
    <p>Если игра не узнала два варианта одного ответа, выбери их. Очки пересчитаются у всех игроков.</p>
    <form className={s.stack} onSubmit={e=>{e.preventDefault();if(!first||!second||first===second)return;merge(first,second);setFirst("");setSecond("");}}>
      <label>Первый ответ<select value={first} onChange={e=>setFirst(e.target.value)}>
        <option value="">Выбери ответ</option>{answers.map(a=><option key={a} value={a}>{a}</option>)}
      </select></label>
      <label>Второй ответ<select value={second} onChange={e=>setSecond(e.target.value)}>
        <option value="">Выбери ответ</option>{answers.filter(a=>a!==first).map(a=><option key={a} value={a}>{a}</option>)}
      </select></label>
      <button className={s.secondary} disabled={pending||!first||!second||first===second}>Объединить и пересчитать</button>
    </form>
    {merges>0&&<button className={s.secondary} disabled={pending} onClick={reset}>Отменить ручные объединения</button>}
  </details>;
}
export default function Game() {
  const router=useRouter();
  const code=typeof router.query.roomId==="string"?router.query.roomId.toUpperCase():"";
  const [id,setId]=useState<string|null>(null);
  const [room,setRoom]=useState<Room|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [copied,setCopied]=useState(false);
  const [roundCount,setRoundCount]=useState<number|null>(null);
  const [customTopic,setCustomTopic]=useState("");
  useEffect(()=>{
    if(!/^[A-Z0-9]{6}$/.test(code)){if(code)setLoaded(true);return;}
    setId(sessionStorage.getItem("matchall:"+code));
    setRoundCount(null);setCustomTopic("");
    try {
      return watchRoom(code,data=>{setRoom(previous=>!previous||!data||(previous.revision??0)<=(data.revision??0)?data:previous);setLoaded(true);},e=>{setError(e.message);setLoaded(true);});
    } catch (e) {setError((e as Error).message);setLoaded(true);}
  },[code]);
  async function send(action:Action) {
    setPending(true);setError("");
    try {const next=await actInRoom(code,action);if(next)setRoom(previous=>!previous||(previous.revision??0)<=(next.revision??0)?next:previous);} catch(e) {setError(e instanceof Error?e.message:"Не получилось. Попробуй ещё раз.");}
    finally {setPending(false);}
  }
  async function copy() {
    try {await navigator.clipboard.writeText(location.origin+"/join?code="+code);setCopied(true);}
    catch {setError("Не удалось скопировать ссылку. Передай друзьям код комнаты.");}
  }
  const participant=room?.players.find(p=>p.id===id);
  const isHost=!!id&&room?.hostId===id;
  const round=room?.rounds[room.roundIndex];
  const selectedRounds=roundCount??defaultRoundCount(room?.players.length??0);
  const submitted=room?Object.keys(room.submissions).length:0;
  const ranking=room?[...room.players].sort((a,b)=>(room.totals[b.id]||0)-(room.totals[a.id]||0)):[];
  let prev:number|undefined,rank=0;
  return <main className={s.shell}>
    <header className={s.header}><Link className={s.brand} href="/">MATCH<span>ALL</span></Link>
      {code&&<span className={s.code}>Комната <strong>{code}</strong></span>}
    </header>
    <section className={s.card}>
    {error&&<p role="alert" className={s.error}>{error}</p>}
    {!loaded?<h1>Открываем комнату…</h1>:!room?<><h1>Комната не найдена</h1><Link className={s.primary} href="/join">К экрану входа</Link></>:
      !participant||!id?<><h1>Комната {code}</h1><Link className={s.primary} href={"/join?code="+code}>Ввести имя и войти</Link></>:
      room.stage==="lobby"?<>
        <div className={s.kicker}>Лобби</div><h1>Собираем компанию</h1>
        <p>Пусть друзья откроют ссылку или введут код <strong>{code}</strong>.</p>
        <button className={s.secondary} onClick={()=>void copy()}>{copied?"Ссылка скопирована":"Скопировать приглашение"}</button>
        <ul className={s.chips}>{room.players.map(p=><li key={p.id}>{p.name}{p.id===room.hostId?" · ведущий":""}{room.picks[p.id]?" ✓":""}</li>)}</ul>
        <div className={s.kicker}>Темы выбраны · {Object.keys(room.picks).length} из {room.players.length}</div>
        {room.picks[id]?<p>Твоя тема: <strong>{room.picks[id]}</strong></p>:
          <><h2>Выбери тему или предложи свою</h2>
          <div className={s.stack}>{room.offers[id]?.map(topic=><button key={topic} className={s.choice} disabled={pending} onClick={()=>void send({type:"pick",id,topic})}>{topic}</button>)}</div>
          <form className={s.stack} onSubmit={e=>{e.preventDefault();if(!pending&&customTopic.trim())void send({type:"pick",id,topic:customTopic,custom:true});}}>
            <label>Своя тема<input maxLength={MAX_TOPIC_LENGTH} required placeholder="Например, что взять на Марс?" value={customTopic} onChange={e=>setCustomTopic(e.target.value)}/></label>
            <button type="submit" className={s.secondary} disabled={pending||!customTopic.trim()}>Выбрать свою тему</button>
          </form></>}
        {isHost?<form className={s.roundSettings} onSubmit={e=>{e.preventDefault();if(!pending&&room.players.length>=2&&Object.keys(room.picks).length>=room.players.length)void send({type:"begin",id,roundCount:selectedRounds});}}>
          <div className={s.roundHeading}><label htmlFor="round-count">Количество раундов</label><output htmlFor="round-count">{selectedRounds}</output></div>
          <input type="range" id="round-count" min={MIN_ROUNDS} max={MAX_ROUNDS} step={1} value={selectedRounds} disabled={pending} onChange={e=>setRoundCount(Number(e.target.value))} aria-describedby="round-count-note"/>
          <div className={s.rangeLimits} aria-hidden="true"><span>{MIN_ROUNDS}</span><span>{MAX_ROUNDS}</span></div>
          <p id="round-count-note">Если тем меньше, чем раундов, игра добавит случайные. Если больше, выберет нужное число из предложенных.</p>
          <button type="submit" className={s.primary} disabled={pending||room.players.length<2||Object.keys(room.picks).length<room.players.length}>Начать партию</button>
        </form>:
          <p>Ведущий начнёт партию, когда все выберут темы.</p>}
      </>:room.stage==="round"&&round?<>
        <div className={s.kicker}>Раунд {room.roundIndex+1} / {room.rounds.length} · {round.mode==="match"?"Совпадения":"Уникальные"}</div>
        <h1>{round.topic}</h1>
        <p>{round.mode==="match"?"По одному баллу за каждый ответ, который дал хотя бы ещё один игрок.":"По одному баллу за каждый ответ, которого больше ни у кого нет."}</p>
        {room.submissions[id]?<p>Ответы приняты. Ждём остальных.</p>:
          <RoundForm key={room.roundIndex} pending={pending} submit={answers=>send({type:"submit",id,roundIndex:room.roundIndex,answers})}/>}
        <p className={s.progress}>Сдали ответы: {submitted} из {room.players.length}</p>
        {isHost&&submitted>0&&<button className={s.secondary} disabled={pending} onClick={()=>{
          if(window.confirm("Открыть результаты? Те, кто не успел ответить, получат 0 баллов.")) void send({type:"reveal",id});
        }}>Открыть результаты досрочно</button>}
      </>:room.stage==="results"&&round?<>
        <div className={s.kicker}>Раунд {room.roundIndex+1} · {round.mode==="match"?"Совпадения":"Уникальные"}</div>
        <h1>{round.topic}</h1>
        {isHost&&<p>Нажми на ответ, чтобы дать или снять балл.</p>}
        <div className={s.stack}>{room.players.map(p=>{
          const row=room.results[p.id];
          return <div key={p.id} className={s.result}><div><strong>{p.name}</strong><b>+{row?.points??0}</b></div>
          {row?<ul className={s.chips}>{row.answers.map((a,i)=><li className={isHost?s.pointCell:row.earned[i]?s.earned:undefined} key={i}>
          {isHost?<button type="button" className={row.earned[i]?s.pointOn:s.pointOff} disabled={pending}
           aria-pressed={row.earned[i]} aria-label={(row.earned[i]?"Снять балл":"Дать балл")+": "+a+" ("+p.name+")"}
           onClick={()=>void send({type:"point",id,roundIndex:room.roundIndex,playerId:p.id,answerIndex:i,award:!row.earned[i]})}>
            {a}<span aria-hidden="true">{row.earned[i]?" +1":" +"}{room.pointOverrides?.[p.id]?.[i]!==undefined?" ✎":""}</span>
          </button>:<>{a}{row.earned[i]?" +1":""}</>}
          </li>)}</ul>:<small>Нет ответа</small>}</div>;
        })}</div>
        {isHost&&Object.keys(room.pointOverrides??{}).length>0&&<button className={s.secondary} disabled={pending} onClick={()=>void send({type:"resetPoints",id,roundIndex:room.roundIndex})}>Сбросить ручные баллы</button>}
        {isHost&&Object.values(room.results).flatMap(row=>row.answers).length>1&&
          <MergeAnswers key={room.roundIndex} answers={[...new Set(Object.values(room.results).flatMap(row=>row.answers))]} pending={pending} merges={room.equivalences?.length??0}
            merge={(first,second)=>void send({type:"merge",id,roundIndex:room.roundIndex,first,second})}
            reset={()=>void send({type:"resetMerges",id,roundIndex:room.roundIndex})}/>}
        {isHost?<button className={s.primary} disabled={pending} onClick={()=>void send({type:"next",id})}>{room.roundIndex+1===room.rounds.length?"Подвести итоги":"Следующий раунд"}</button>:<p>Ждём ведущего.</p>}
      </>:<>
        <div className={s.kicker}>Итоги партии</div><h1>Кто набрал больше?</h1>
        <ol className={s.leaderboard}>{ranking.map((p,i)=>{
          const points=room.totals[p.id]||0;
          if(points!==prev)rank=i+1;
          prev=points;
          return <li key={p.id}><span>{rank}. {p.name}</span><strong>{points}</strong></li>;
        })}</ol>
        <Link href="/join" className={s.primary}>Новая игра</Link>
      </>}
    </section>
  </main>;
}
