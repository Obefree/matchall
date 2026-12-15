import {useEffect,useState} from "react";
import {useRouter} from "next/router";
import Link from "next/link";
import {actInRoom,watchRoom} from "../../lib/matchallStore";
import MatchConnections from "../../components/MatchConnections";
import GameReport from "../../components/GameReport";
import {activePlayers,cleanAnswers,defaultRoundCount,MIN_ROUNDS,MAX_ROUNDS,MAX_UNIQUE_ROUNDS,MAX_TOPIC_LENGTH} from "../../lib/matchall";
import type {Action,Room,AnswerRef} from "../../lib/matchall";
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

export default function Game() {
  const router=useRouter();
  const code=typeof router.query.roomId==="string"?router.query.roomId.toUpperCase():"";
  const [id,setId]=useState<string|null>(null);
  const [room,setRoom]=useState<Room|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [copied,setCopied]=useState(false);
  const [manual,setManual]=useState<{roundIndex:number;selected:AnswerRef[]}|null>(null);
  const [roundCount,setRoundCount]=useState<number|null>(null);
  const [uniqueRoundCount,setUniqueRoundCount]=useState<number|null>(null);
  const [customTopic,setCustomTopic]=useState("");
  useEffect(()=>{
    if(!/^[A-Z0-9]{6}$/.test(code)){if(code)setLoaded(true);return;}
    setId(sessionStorage.getItem("matchall:"+code));
    setRoundCount(null);setUniqueRoundCount(null);setCustomTopic("");setManual(null);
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
  const currentPlayers=room?activePlayers(room):[];
  const submitted=room?currentPlayers.filter(p=>!!room.submissions[p.id]).length:0;
  const waitingPlayers=room?room.players.filter(p=>(p.startRound??0)>room.roundIndex):[];
  const waitingForNext=!!participant&&!!room&&(participant.startRound??0)>room.roundIndex;
  const activeManual=manual&&room?.stage==="results"&&room.roundIndex===manual.roundIndex?manual:null;
  const selectedAnswers=activeManual?.selected??[];
  const canGroup=selectedAnswers.length>=2&&(round?.mode!=="match"||new Set(selectedAnswers.map(ref=>ref.playerId)).size>=2);
  const categories=room?.answerCategories??{};
  const selectedGroups=new Set(selectedAnswers.map(ref=>categories[ref.playerId]?.[ref.answerIndex]).filter(Boolean));
  const affectedPlayers=Object.entries(categories).filter(([,ids])=>ids.some(category=>selectedGroups.has(category))).length;
  const single=selectedAnswers.length===1?selectedAnswers[0]:undefined;
  const singleEarned=!!single&&!!room?.results[single.playerId]?.earned[single.answerIndex];
  const canAdjustSingle=!!single&&(singleEarned||round?.mode==="unique"||affectedPlayers>=2);
  function toggleAnswer(roundIndex:number,ref:AnswerRef){
    setManual(old=>{
      const selected=old?.roundIndex===roundIndex?old.selected:[];
      return {roundIndex,selected:selected.some(item=>item.playerId===ref.playerId&&item.answerIndex===ref.answerIndex)
        ?selected.filter(item=>item.playerId!==ref.playerId||item.answerIndex!==ref.answerIndex):[...selected,ref]};
    });
  }
  const roundConnections=room?.matchConnections?.[room.roundIndex];
  const atHalf=!!room?.phasePlan&&round?.mode==="match"&&room?.rounds[room.roundIndex+1]?.mode==="unique";
  return <main className={s.shell+(room?.stage==="finished"?" "+s.printReport:"")}>
    <header className={s.header}><Link className={s.brand} href="/">MATCH<span>ALL</span></Link>
      {code&&<span className={s.code}>Комната <strong>{code}</strong></span>}
    </header>
    <section className={s.card}>
    {error&&<p role="alert" className={s.error}>{error}</p>}
    {room&&isHost&&room.stage!=="lobby"&&room.stage!=="finished"&&room.roundIndex+1<room.rounds.length&&
      <button className={s.secondary} onClick={()=>void copy()}>{copied?"Ссылка скопирована":"Пригласить игрока"}</button>}
    {room&&room.stage!=="lobby"&&room.stage!=="finished"&&waitingPlayers.length>0&&
      <p className={s.progress}>Со следующего раунда: {waitingPlayers.map(p=>p.name).join(", ")}</p>}
    {!loaded?<h1>Открываем комнату…</h1>:!room?<><h1>Комната недоступна</h1><p>Комната закрыта или ведущий удалил тебя из списка игроков.</p><Link className={s.primary} href={"/join?code="+code}>Вернуться ко входу</Link><Link className={s.secondary} href="/join">Другая комната</Link></>:
      !participant||!id?<><h1>Комната {code}</h1><Link className={s.primary} href={"/join?code="+code}>Ввести имя и войти</Link></>:
      room.stage==="lobby"?<>
        <div className={s.kicker}>Лобби</div><h1>Собираем компанию</h1>
        <p>Пусть друзья откроют ссылку или введут код <strong>{code}</strong>.</p>
        <button className={s.secondary} onClick={()=>void copy()}>{copied?"Ссылка скопирована":"Скопировать приглашение"}</button>
        <ul className={s.lobbyPlayers}>{room.players.map(p=><li key={p.id}>
          <div className={s.lobbyPlayerName}><strong>{p.name}{p.id===room.hostId?" · ведущий":""}</strong>
          <small className={room.picks[p.id]?s.playerReady:undefined}>{room.picks[p.id]?"✓ Тема выбрана":"Выбирает тему"}</small></div>
          {isHost&&p.id!==room.hostId&&<button type="button" className={s.removePlayer} disabled={pending}
            aria-label={"Удалить "+p.name+" из комнаты"} onClick={()=>{if(window.confirm("Удалить игрока «"+p.name+"» из комнаты?"))void send({type:"removePlayer",id,playerId:p.id});}}>Удалить ×</button>}
        </li>)}</ul>
        {isHost&&<p>Если игрок ушёл или вошёл дважды, удали лишнего участника. Остальные сохранят свои темы.</p>}
        {isHost?<div className={s.roundSettings}>
          <label style={{display:"flex",alignItems:"center",gap:10,fontWeight:700,cursor:"pointer"}}>
            <input type="checkbox" checked={room.topicPack==="childhood"} disabled={pending} onChange={e=>{
              const pack=e.target.checked?"childhood":"general";
              if(Object.keys(room.picks).length&&!window.confirm("При смене пакета все участники выберут темы заново. Продолжить?"))return;
              void send({type:"setPack",id,pack});
            }} style={{width:22,height:22,accentColor:"#c9b0ff"}}/>
            Тематический пакет «Детство» (60 тем)
          </label>
          <p>Для совпадений и уникальности — отдельные банки по 30 тем. Свободные места заполняются случайными темами.</p>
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
          <p id="round-count-note" role="status">Всего запланировано раундов: {effectiveRounds+selectedUnique}.{selectedUnique===0?" Второго этапа не будет.":""}{mandatoryCount>selectedRounds?` Раунды на совпадения увеличены до ${effectiveRounds}, чтобы включить все свои темы.`:""}</p>
          <button type="submit" className={s.primary} disabled={pending||room.players.length<2||Object.keys(room.picks).length<room.players.length}>Начать партию</button>
        </form>:
          <p>Ведущий начнёт партию, когда все выберут темы.</p>}
      </>:room.stage==="round"&&round?<>
        <RoundMarker room={room}/>
        <h1>{round.topic}</h1>
        <p>{round.mode==="match"?"По одному баллу за каждый ответ, который дал хотя бы ещё один игрок.":"Придумай три ответа по теме. Каждый ответ, который не повторился у других, приносит балл."}</p>
        {waitingForNext?<p role="status">Ты в игре! Начнёшь отвечать со следующего раунда. Пока дождись результатов.</p>:room.submissions[id]?<p>Ответы приняты. Ждём остальных.</p>:

          <RoundForm key={room.roundIndex} pending={pending} curatedTopic={room.phasePlan&&round.mode==="unique"?round.topic:undefined} submit={async answers=>{await send({type:"submit",id,roundIndex:room.roundIndex,answers});}}/>}
        <p className={s.progress}>Сдали ответы: {submitted} из {currentPlayers.length}</p>
        {isHost&&submitted>0&&<button className={s.secondary} disabled={pending} onClick={()=>{
          if(window.confirm("Открыть результаты? Те, кто не успел ответить, получат 0 баллов.")) void send({type:"reveal",id});
        }}>Открыть результаты досрочно</button>}
      </>:room.stage==="results"&&round?<>
        <RoundMarker room={room}/>
        <h1>{round.topic}</h1>
        {waitingForNext&&<p role="status">Ты присоединишься к игре со следующего раунда.</p>}
        {isHost&&<>
          {!activeManual?<><p>{round.mode==="match"?"Выбери незачтённый ответ и любой ответ из подходящей группы. Все участники этой группы будут связаны автоматически. Снятие балла — отдельной кнопкой.":"Выбери ответы для объединения или один ответ, чтобы отдельно дать или снять балл."}</p>
          <button type="button" className={s.secondary} disabled={pending} onClick={()=>setManual({roundIndex:room.roundIndex,selected:[]})}>{round.mode==="match"?"+ Добавить ответ":"Объединить одинаковые ответы"}</button></>:
          <div className={s.selectionPanel}>
            <strong>{round.mode==="match"?"Выбери ответы или целые группы":"Отметь одинаковые ответы"}</strong>
            <p role="status">Выбрано: {selectedAnswers.length}. {round.mode==="match"?"Достаточно выбрать по одному ответу двух игроков: все ответы их групп объединятся.":"Очки будут пересчитаны по правилам уникальности."}</p>
            {affectedPlayers>0&&<p role="status">В выбранных категориях: {affectedPlayers} игроков. Подсвечены все связанные ответы.</p>}
            <div className={s.selectionActions}>
              <button type="button" className={s.primary} disabled={pending||!canGroup} onClick={async()=>{if(await send({type:"groupAnswers",id,roundIndex:room.roundIndex,selected:selectedAnswers}))setManual(null);}}>{round.mode==="match"?"Засчитать как один ответ":"Объединить ответы"}</button>
              {canAdjustSingle&&single&&<button type="button" className={s.secondary} disabled={pending} onClick={async()=>{if(await send({type:"point",id,roundIndex:room.roundIndex,playerId:single.playerId,answerIndex:single.answerIndex,award:!singleEarned}))setManual(null);}}>{singleEarned?"Снять выбранный балл":"Восстановить выбранный балл"}</button>}
              <button type="button" className={s.secondary} disabled={pending} onClick={()=>setManual(null)}>Отмена</button>
            </div>
          </div>}
        </>}
        <div className={s.stack}>{currentPlayers.map(p=>{
          const row=room.results[p.id];
          return <div key={p.id} className={s.result}><div><strong>{p.name}</strong><b>+{row?.points??0}</b></div>
          {row?<ul className={s.chips}>{row.answers.map((a,i)=>{
            const selected=selectedAnswers.some(ref=>ref.playerId===p.id&&ref.answerIndex===i);
            const category=categories[p.id]?.[i];
            const related=!!category&&selectedGroups.has(category);
            return <li className={isHost?s.pointCell:row.earned[i]?s.earned:undefined} key={i}>
              {isHost?<button type="button" className={(row.earned[i]?s.pointOn:s.pointOff)+(selected?" "+s.pointSelected:related?" "+s.pointRelated:"")} disabled={pending}
                aria-pressed={selected} aria-label={(selected?"Убрать из выбора":"Выбрать")+": "+a+" ("+p.name+")"}
                onClick={()=>toggleAnswer(room.roundIndex,{playerId:p.id,answerIndex:i})}>
                {a}{category&&<small className={s.categoryTag}>Гр. {category}</small>}<span aria-hidden="true">{activeManual?(selected?" ✓":" ○"):row.earned[i]?" +1":" +"}{!activeManual&&room.pointOverrides?.[p.id]?.[i]!==undefined?" ✎":""}</span>
              </button>:<>{a}{row.earned[i]?" +1":""}{category&&<small className={s.categoryTag}>Гр. {category}</small>}</>}
            </li>;
          })}</ul>:<small>Нет ответа</small>}
          </div>;
        })}</div>
        {isHost&&!activeManual&&Object.keys(room.pointOverrides??{}).length>0&&<button className={s.secondary} disabled={pending} onClick={()=>void send({type:"resetPoints",id,roundIndex:room.roundIndex})}>Сбросить ручные баллы</button>}
        {isHost&&!activeManual&&(room.equivalences?.length??0)>0&&<button className={s.secondary} disabled={pending} onClick={()=>void send({type:"resetMerges",id,roundIndex:room.roundIndex})}>Отменить ручные объединения</button>}
        {round.mode==="match"&&roundConnections&&<MatchConnections key={room.roundIndex} players={currentPlayers} rounds={[roundConnections]} viewerId={id} scope="round"/>}
        {isHost?<button className={s.primary} disabled={pending||!!activeManual} onClick={()=>void send({type:"next",id})}>{atHalf?"Показать промежуточный итог":room.roundIndex+1===room.rounds.length?"Подвести итоги":"Следующий раунд"}</button>:<p>Ждём ведущего.</p>}
      </>:room.stage==="midpoint"?<>
        <RoundMarker room={room}/>
        <h1>Промежуточный итог</h1>
        {waitingForNext&&<p role="status">Ты начнёшь играть со следующего раунда.</p>}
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
        <GameReport room={room} code={code} isHost={isHost}/>
        <Link href="/join" className={s.primary+" "+s.noPrint}>Новая игра</Link>
      </>}
    </section>
  </main>;
}
