import {useEffect,useState} from "react";
import {useRouter} from "next/router";
import Link from "next/link";
import {actInRoom,watchRoom} from "../../lib/matchallStore";
import MatchConnections from "../../components/MatchConnections";
import {cleanAnswers,defaultRoundCount,MIN_ROUNDS,MAX_ROUNDS,MAX_UNIQUE_ROUNDS,MAX_TOPIC_LENGTH} from "../../lib/matchall";
import type {Action,Room} from "../../lib/matchall";
import s from "../../styles/MatchAll.module.css";

function RoundForm({pending,curatedTopic,submit}:{pending:boolean;curatedTopic?:string;submit:(answers:string[])=>Promise<void>}) {
  const [values,setValues]=useState(["","",""]);
  const [error,setError]=useState("");
  return <form className={s.stack} onSubmit={async e=>{
    e.preventDefault();setError("");
    try {await submit(cleanAnswers(values,curatedTopic));} catch(e) {setError((e as Error).message);}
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
function RoundMarker({room}:{room:Room}){
  const round=room.rounds[room.roundIndex];
  const phaseSize=room.phasePlan?room.rounds.filter(item=>item.mode==="match").length:0;
  const first=round.mode==="match";
  const middle=room.stage==="midpoint";
  const name=first?"Совпадения":"Уникальные";
  return <div className={s.roundMarker} data-mode={round.mode}>
    {room.phasePlan&&phaseSize<room.rounds.length&&<ol className={s.phaseTrack} aria-label="Этапы партии">
      <li data-state={middle||!first?"done":"current"} aria-current={first&&!middle?"step":undefined}>1. Совпадения</li>
      <li data-state={!first?"current":"later"} aria-current={!first?"step":undefined}>2. Уникальные</li>
    </ol>}
    <div className={s.roundLabel}>
      <strong>{middle?"Перерыв":<>Раунд {room.roundIndex+1} <span>из {room.rounds.length}</span></>}</strong>
      <span>{middle?"Этап 1 завершён":room.phasePlan?name+" · "+(first?room.roundIndex+1:room.roundIndex-phaseSize+1)+"/"+(first?phaseSize:room.rounds.length-phaseSize):name}</span>
    </div>
    {room.stage!=="midpoint"&&<progress className={s.roundProgress} aria-label="Раунд партии" max={room.rounds.length} value={room.roundIndex+1}/>}
  </div>;
}

function Leaderboard({room}:{room:Room}){
  const ranking=[...room.players].sort((a,b)=>(room.totals[b.id]||0)-(room.totals[a.id]||0));
  const best=Math.max(1,...Object.values(room.totals));
  let prev:number|undefined,rank=0;
  return <ol className={s.leaderboard}>{ranking.map((p,i)=>{
    const points=room.totals[p.id]||0;
    if(points!==prev)rank=i+1;
    prev=points;
    return <li key={p.id}><div className={s.scoreLabel}><span>{rank}. {p.name}</span><strong>{points}</strong></div>
      <span className={s.scoreBar} aria-hidden="true"><span style={{width:100*points/best+"%"}}/></span>
    </li>;
  })}</ol>;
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
function LinkAnswer({room,playerId,answerIndex,pending,onCancel,onLink}:{room:Room;playerId:string;answerIndex:number;pending:boolean;onCancel:()=>void;onLink:(partner:{playerId:string;answerIndex:number})=>void}){
  const [picked,setPicked]=useState("");
  const options=room.players.filter(p=>p.id!==playerId).flatMap(p=>(room.results[p.id]?.answers??[]).map((text,index)=>({key:p.id+":"+index,name:p.name,text,playerId:p.id,answerIndex:index})));
  const selected=options.find(option=>option.key===picked);
  return <form className={s.stack} onSubmit={e=>{e.preventDefault();if(!pending&&selected)onLink({playerId:selected.playerId,answerIndex:selected.answerIndex});}}>
    <label>С чем совпал ответ «{room.results[playerId]?.answers[answerIndex]}»?
      <select autoFocus value={picked} onChange={e=>setPicked(e.target.value)}>
        <option value="">Выбери ответ другого игрока</option>
        {options.map(o=><option key={o.key} value={o.key}>{o.name}: {o.text}</option>)}
      </select>
    </label>
    <p>{options.length?"Очки начислятся обоим, и совпадение появится на карте.":"В этом раунде нет ответа другого игрока."}</p>
    <div><button className={s.secondary} disabled={pending||!selected}>Засчитать совпадение</button>
    <button type="button" className={s.secondary} onClick={onCancel}>Отмена</button></div>
  </form>;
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
  const [manual,setManual]=useState<{roundIndex:number;playerId:string;answerIndex:number}|null>(null);
  const [roundCount,setRoundCount]=useState<number|null>(null);
  const [uniqueRoundCount,setUniqueRoundCount]=useState<number|null>(null);
  const [customTopic,setCustomTopic]=useState("");
  useEffect(()=>{
    if(!/^[A-Z0-9]{6}$/.test(code)){if(code)setLoaded(true);return;}
    setId(sessionStorage.getItem("matchall:"+code));
    setRoundCount(null);setUniqueRoundCount(null);setCustomTopic("");
    try {
      return watchRoom(code,data=>{setRoom(previous=>!previous||!data||(previous.revision??0)<=(data.revision??0)?data:previous);setLoaded(true);},e=>{setError(e.message);setLoaded(true);});
    } catch (e) {setError((e as Error).message);setLoaded(true);}
  },[code]);
  async function send(action:Action) {
    setPending(true);setError("");
    try {const next=await actInRoom(code,action);if(next)setRoom(previous=>!previous||(previous.revision??0)<=(next.revision??0)?next:previous);return true;} catch(e) {setError(e instanceof Error?e.message:"Не получилось. Попробуй ещё раз.");return false;}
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
  const selectedUnique=uniqueRoundCount??Math.floor(defaultRoundCount(room?.players.length??0)/2);
  const mandatoryCount=room?.customTopicCount??0;
  const effectiveRounds=Math.max(selectedRounds,mandatoryCount);
  const allowCustom=room?.allowCustomTopics!==false;
  const matchRounds=room?.rounds.filter(item=>item.mode==="match").length??0;
  const submitted=room?Object.keys(room.submissions).length:0;
  const activeManual=manual&&room?.roundIndex===manual.roundIndex?manual:null;
  const roundConnections=room?.matchConnections?.[room.roundIndex];
  const atHalf=!!room?.phasePlan&&round?.mode==="match"&&room?.rounds[room.roundIndex+1]?.mode==="unique";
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
        {isHost?<div className={s.roundSettings}>
          <label style={{display:"flex",alignItems:"center",gap:10,fontWeight:700,cursor:"pointer"}}>
            <input type="checkbox" checked={room.topicPack==="childhood"} disabled={pending} onChange={e=>{
              const pack=e.target.checked?"childhood":"general";
              if(Object.keys(room.picks).length&&!window.confirm("При смене пакета все участники выберут темы заново. Продолжить?"))return;
              void send({type:"setPack",id,pack});
            }} style={{width:22,height:22,accentColor:"#c9b0ff"}}/>
            Тематический пакет «Детство» (30 тем)
          </label>
          <p>Оба этапа — из выбранного пакета. Свободные места заполняются случайными темами.</p>
          <label style={{display:"flex",alignItems:"center",gap:10,fontWeight:700,cursor:"pointer"}}>
            <input type="checkbox" checked={allowCustom} disabled={pending} onChange={e=>{
              const allow=e.target.checked;
              if(!allow&&mandatoryCount>0&&!window.confirm("Свои темы будут сняты. Эти игроки смогут выбрать готовые темы. Продолжить?"))return;
              void send({type:"setAllowCustomTopics",id,allow});
            }} style={{width:22,height:22,accentColor:"#c9b0ff"}}/>
            Разрешить свои темы
          </label>
          <p>Все разные собственные темы обязательно попадут в игру. Затем — выбранные игроками темы, остаток — случайные.</p>
        </div>:<p>Пакет тем: <strong>{room.topicPack==="childhood"?"Детство":"Обычный"}</strong></p>}
        <div className={s.kicker}>Темы выбраны · {Object.keys(room.picks).length} из {room.players.length}</div>
        {room.picks[id]?<p>Твоя предложенная тема: <strong>{room.picks[id]}</strong></p>:
          <><h2>{allowCustom?"Выбери тему или предложи свою":"Выбери тему"}</h2>{room.topicPack==="childhood"&&<p>Воспоминания о детстве. Выбери один из трёх вариантов.</p>}<p>{allowCustom?"Твоя собственная тема обязательно попадёт в игру. Одинаковые темы объединяются.":"Ведущий отключил собственные темы."}</p>
          <div className={s.stack}>{room.offers[id]?.map(topic=><button key={topic} className={s.choice} disabled={pending} onClick={()=>void send({type:"pick",id,topic})}>{topic}</button>)}</div>
          {allowCustom&&<form className={s.stack} onSubmit={e=>{e.preventDefault();if(!pending&&customTopic.trim())void send({type:"pick",id,topic:customTopic,custom:true});}}>
            <label>Своя тема<input maxLength={MAX_TOPIC_LENGTH} required placeholder="Например, что взять на Марс?" value={customTopic} onChange={e=>setCustomTopic(e.target.value)}/></label>
            <button type="submit" className={s.secondary} disabled={pending||!customTopic.trim()}>Выбрать свою тему</button>
          </form>}</>}
        {isHost?<form className={s.roundSettings} onSubmit={e=>{e.preventDefault();if(!pending&&room.players.length>=2&&Object.keys(room.picks).length>=room.players.length)void send({type:"begin",id,roundCount:selectedRounds,uniqueRoundCount:selectedUnique});}}>
          <div className={s.roundHeading}><label htmlFor="round-count">Раунды на совпадения</label><output htmlFor="round-count">{selectedRounds}</output></div>
          <input type="range" id="round-count" min={MIN_ROUNDS} max={MAX_ROUNDS} step={1} value={selectedRounds} disabled={pending} onChange={e=>setRoundCount(Number(e.target.value))} aria-describedby="round-count-note"/>
          <div className={s.rangeLimits} aria-hidden="true"><span>{MIN_ROUNDS}</span><span>{MAX_ROUNDS}</span></div>
          <div className={s.roundSettingsNext}><div className={s.roundHeading}><label htmlFor="unique-round-count">Раунды на уникальность</label><output htmlFor="unique-round-count">{selectedUnique}</output></div>
          <input type="range" id="unique-round-count" min={0} max={MAX_UNIQUE_ROUNDS} step={1} value={selectedUnique} disabled={pending} onChange={e=>setUniqueRoundCount(Number(e.target.value))} aria-describedby="round-count-note"/>
          <div className={s.rangeLimits} aria-hidden="true"><span>0</span><span>{MAX_UNIQUE_ROUNDS}</span></div></div>
          <p id="round-count-note" role="status">Всего запланировано раундов: {effectiveRounds+selectedUnique}.{selectedUnique===0?" Второго этапа не будет.":""}{mandatoryCount>selectedRounds?` Раунды на совпадения увеличены до ${effectiveRounds}, чтобы включить все свои темы.`:""}{room.topicPack==="childhood"&&effectiveRounds+selectedUnique>30?" При нехватке разных тем пакета второй этап может быть короче.":""}</p>
          <button type="submit" className={s.primary} disabled={pending||room.players.length<2||Object.keys(room.picks).length<room.players.length}>Начать партию</button>
        </form>:
          <p>Ведущий начнёт партию, когда все выберут темы.</p>}
      </>:room.stage==="round"&&round?<>
        <RoundMarker room={room}/>
        <h1>{round.topic}</h1>
        <p>{round.mode==="match"?"По одному баллу за каждый ответ, который дал хотя бы ещё один игрок.":"Придумай три ответа по теме. Каждый ответ, который не повторился у других, приносит балл."}</p>
        {room.submissions[id]?<p>Ответы приняты. Ждём остальных.</p>:

          <RoundForm key={room.roundIndex} pending={pending} curatedTopic={room.phasePlan&&round.mode==="unique"?round.topic:undefined} submit={async answers=>{await send({type:"submit",id,roundIndex:room.roundIndex,answers});}}/>}
        <p className={s.progress}>Сдали ответы: {submitted} из {room.players.length}</p>
        {isHost&&submitted>0&&<button className={s.secondary} disabled={pending} onClick={()=>{
          if(window.confirm("Открыть результаты? Те, кто не успел ответить, получат 0 баллов.")) void send({type:"reveal",id});
        }}>Открыть результаты досрочно</button>}
      </>:room.stage==="results"&&round?<>
        <RoundMarker room={room}/>
        <h1>{round.topic}</h1>
        {isHost&&<p>{round.mode==="match"?"Нажми на ответ, чтобы связать его с ответом другого игрока или снять балл.":"Нажми на ответ, чтобы дать или снять балл."}</p>}
        <div className={s.stack}>{room.players.map(p=>{
          const row=room.results[p.id];
          return <div key={p.id} className={s.result}><div><strong>{p.name}</strong><b>+{row?.points??0}</b></div>
          {row?<ul className={s.chips}>{row.answers.map((a,i)=><li className={isHost?s.pointCell:row.earned[i]?s.earned:undefined} key={i}>
          {isHost?<button type="button" className={row.earned[i]?s.pointOn:s.pointOff} disabled={pending}
           aria-pressed={row.earned[i]} aria-label={(row.earned[i]?"Снять балл":"Дать балл")+": "+a+" ("+p.name+")"}
           onClick={()=>{if(round.mode==="match"&&!row.earned[i])setManual({roundIndex:room.roundIndex,playerId:p.id,answerIndex:i});else void send({type:"point",id,roundIndex:room.roundIndex,playerId:p.id,answerIndex:i,award:!row.earned[i]});}}>
            {a}<span aria-hidden="true">{row.earned[i]?" +1":" +"}{room.pointOverrides?.[p.id]?.[i]!==undefined?" ✎":""}</span>
          </button>:<>{a}{row.earned[i]?" +1":""}</>}
          </li>)}</ul>:<small>Нет ответа</small>}
          {isHost&&activeManual?.playerId===p.id&&<LinkAnswer key={activeManual.answerIndex} room={room} playerId={p.id} answerIndex={activeManual.answerIndex} pending={pending}
            onCancel={()=>setManual(null)} onLink={async partner=>{if(await send({type:"point",id,...activeManual,award:true,partner}))setManual(null);}}/>}
          </div>;
        })}</div>
        {isHost&&Object.keys(room.pointOverrides??{}).length>0&&<button className={s.secondary} disabled={pending} onClick={()=>void send({type:"resetPoints",id,roundIndex:room.roundIndex})}>Сбросить ручные баллы</button>}
        {isHost&&Object.values(room.results).flatMap(row=>row.answers).length>1&&
          <MergeAnswers key={room.roundIndex} answers={[...new Set(Object.values(room.results).flatMap(row=>row.answers))]} pending={pending} merges={room.equivalences?.length??0}
            merge={(first,second)=>void send({type:"merge",id,roundIndex:room.roundIndex,first,second})}
            reset={()=>void send({type:"resetMerges",id,roundIndex:room.roundIndex})}/>}
        {round.mode==="match"&&roundConnections&&<MatchConnections key={room.roundIndex} players={room.players} rounds={[roundConnections]} viewerId={id} scope="round"/>}
        {isHost?<button className={s.primary} disabled={pending} onClick={()=>void send({type:"next",id})}>{atHalf?"Показать промежуточный итог":room.roundIndex+1===room.rounds.length?"Подвести итоги":"Следующий раунд"}</button>:<p>Ждём ведущего.</p>}
      </>:room.stage==="midpoint"?<>
        <RoundMarker room={room}/>
        <h1>Промежуточный итог</h1>
        <p>Совпадения сыграны. Дальше темы с понятными границами, но ответы вы придумываете сами. Балл за ответ, который не повторился у других.</p>
        <div className={s.phaseRecap} aria-label="Раунды по этапам">
          <div><strong>{matchRounds}</strong><span>Раундов на совпадения сыграно</span></div>
          <div><strong>{room.rounds.length-matchRounds}</strong><span>Раундов на уникальность впереди</span></div>
        </div>
        <Leaderboard room={room}/>
        <MatchConnections players={room.players} rounds={room.matchConnections??[]} viewerId={id}/>
        {isHost?<button className={s.primary} disabled={pending} onClick={()=>void send({type:"resume",id})}>Начать этап уникальных</button>:<p>Ждём, когда ведущий начнёт второй этап.</p>}
      </>:<>
        <div className={s.kicker}>Итоги партии</div><h1>Кто набрал больше?</h1>
        <Leaderboard room={room}/>
        {!!room.matchConnections?.length&&
          <MatchConnections players={room.players} rounds={room.matchConnections} viewerId={id}/>}
        <Link href="/join" className={s.primary}>Новая игра</Link>
      </>}
    </section>
  </main>;
}
