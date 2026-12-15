import {UNIQUE_TOPICS,CHILDHOOD_UNIQUE_TOPICS,SHARED_TOPICS,sharedTopicKey,curatedAnswer} from "./matchallPools";
import {groupsFor} from "./matchallMeaning";
import type {Equivalence} from "./matchallMeaning";

export const TOPICS = [
  "Любимый фильм", "Любимое вино или сорт винограда", "Любимая книга",
  "Любимый месяц года", "Любимый сериал", "Нелюбимый жанр кино",
  "Любимый мультфильм", "Любимая песня", "Любимый музыкант",
  "Песня, которую хочется переключить", "Любимое блюдо", "Блюдо, которое не закажешь",
  "Любимый десерт", "Любимый фрукт", "Нелюбимый овощ",
  "Любимый напиток без алкоголя", "Любимый вкус мороженого", "Любимая пицца",
  "Что взять на пикник", "Любимый город", "Место для отпуска мечты",
  "Куда не хочется возвращаться", "Любимый праздник", "Любимая настольная игра",
  "Любимая видеоигра", "Игра, в которую не хочется играть", "Любимый вид спорта",
  "Любимое хобби", "Любимое животное", "Животное, которого боишься",
  "Любимый цвет", "Цвет, который не стал бы носить", "Любимый запах",
  "Самый неприятный запах", "Любимое время суток", "Любимая погода",
  "Любимое место для прогулки", "Любимая сладость из детства", "Любимый школьный предмет",
  "Нелюбимый школьный предмет", "Суперспособность мечты", "Вещь, которую возьмёшь на необитаемый остров",
  "Что обязательно взять в поездку", "Самая бесполезная вещь в чемодане", "Любимое утреннее занятие",
  "Первое, что делаешь в выходной", "Что портит вечеринку", "Что делает вечеринку лучше",
  "Что лучше всего подарить другу", "Самый неудачный подарок", "Профессия мечты в детстве",
  "Работа, которую не хочется делать", "Любимый вымышленный герой", "Любимый злодей",
  "Вымышленный мир, где хочется побывать", "Любимая песня для караоке", "Что раздражает в кинотеатре",
  "Чем заняться в дождливый день", "Что всегда найдётся на кухне", "Что не стоит добавлять в салат",
  "Что купить в пекарне", "Любимый соус", "Необычная начинка для пиццы",
  "Назови марку машины", "Назови музыкальный инструмент", "Назови морское животное",
  "Что можно увидеть в лесу", "Назови домашнее растение", "Что легко забыть дома",
  "Назови вещь, которая бывает красной", "Любимое слово", "Назови персонажа из сказки",
  "Назови фильм, который можно пересматривать", "Назови блюдо на завтрак", "Что не стоит делать на первом свидании",
  "Назови предмет, который издаёт громкий звук",
  ...SHARED_TOPICS.map(([match])=>match),
] as const;

export const CHILDHOOD_TOPICS = [
  "Любимая телепередача детства",
  "Любимый мультфильм детства",
  "Любимый сказочный персонаж",
  "Любимый детский фильм",
  "Любимая компьютерная игра детства",
  "Любимая игра во дворе",
  "Любимое семейное блюдо",
  "Любимые сладости детства",
  "Блюдо, которое вы терпеть не могли в детстве",
  "Самый лучший подарок детства",
  "Игрушка, о которой вы мечтали",
  "Любимое занятие у бабушки и дедушки",
  "Самое вкусное блюдо в детском саду",
  "Самое нелюбимое занятие в детском саду",
  "Любимый школьный предмет",
  "Самая частая причина получить замечание",
  "Кем вы мечтали стать в детстве?",
  "Что вы коллекционировали в детстве?",
  "Любимый новогодний мультфильм или фильм",
  "Самое новогоднее блюдо",
  "Любимое украшение на ёлке",
  "Что вы просили у Деда Мороза?",
  "Кем вы наряжались на новогодний утренник?",
  "Что обязательно лежало в сладком новогоднем подарке?",
  "Любимое летнее развлечение в детстве",
  "Любимое зимнее развлечение в детстве",
  "Самый запоминающийся запах детства",
  "Любимый напиток детства",
  "Чего вы больше всего боялись в детстве?",
  "Что из детства вы хотели бы вернуть?"
] as const;
export type TopicPack = "general" | "childhood";
export function topicPool(pack:TopicPack="general"):readonly string[] {
  return pack==="childhood"?CHILDHOOD_TOPICS:TOPICS;
}
export type RoundMode = "match" | "unique";
export type Stage = "lobby" | "round" | "results" | "midpoint" | "finished";
export type Player = { id: string; name: string; startRound?: number };
export type Round = { topic: string; mode: RoundMode };
export type MatchConnectionRound = Record<string, string[]>;
export type RoundArchive = {
  eligibleIds:string[];
  categories?:Record<string,string[]>;
  results:Record<string,{answers:string[];earned:boolean[];points:number}>;
};
export type Room = {
  version: 2; hostId: string; stage: Stage; players: Player[];
  topicPack?: TopicPack;
  allowCustomTopics?: boolean;
  customPicks?: Record<string,boolean>;
  customTopicCount?: number; // computed in the player-facing view
  offers: Record<string, string[]>; picks: Record<string, string>;
  rounds: Round[]; roundIndex: number; submissions: Record<string, string[]>;
  results: Record<string, { answers: string[]; earned: boolean[]; points: number }>;
  totals: Record<string, number>;
  equivalences?: Equivalence[];
  pointOverrides?: Record<string,Record<string,boolean>>;
  pointMerges?: Equivalence[];
  scoringVersion?: number;
  phasePlan?: 1;
  matchConnections?: MatchConnectionRound[];
  roundHistory?: Record<number,RoundArchive>;
  answerCategories?: Record<string,string[]>;
  revision?: number;
};
export function shuffle<T>(input: readonly T[], rng = Math.random): T[] {
  const values = [...input];
  for (let i=values.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1));
    [values[i],values[j]]=[values[j],values[i]];
  }
  return values;
}
export function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/ё/g,"е")
    .trim().replace(/\s+/gu," ").replace(/^[«»"“”„]+|[«»"“”„]+$/gu,"").trim();
}
export function cleanAnswers(answers: readonly string[], curatedTopic = "") {
  const values=answers.map(a=>a.trim());
  if(values.length!==3 || values.some(a=>!normalize(a)||a.length>80)) throw new Error("Заполни все три ответа (до 80 символов каждый).");
  const distinctKey=curatedTopic==="Гласные буквы русского алфавита"||curatedTopic==="Буквы русского алфавита"
    ? (value:string)=>value.normalize("NFC").toLowerCase()
    : normalize;
  if(new Set(values.map(distinctKey)).size!==3) throw new Error("Три ответа должны отличаться друг от друга.");
  return values;
}
function answerKeys(topic:string, answers:string[], merges:Equivalence[], curated=false){
  const valueOf=(value:string)=>curated||sharedTopicKey(topic)!==topic?curatedAnswer(topic,value)??value:value;
  const grouped=groupsFor(topic,answers.map(valueOf),merges.map(([a,b])=>[valueOf(a),valueOf(b)]));
  return (answer:string)=>grouped(valueOf(answer));
}
// A category is the entire equivalence class, not an individual pair.
export function categoriesFor(room:Room, submissions=room.submissions):Record<string,string[]>{
 const round=room.rounds[room.roundIndex];
 if(!round)return {};
 const keyOf=answerKeys(round.topic,Object.values(submissions).flat(),[...(room.equivalences??[]),...(room.pointMerges??[])],!!room.phasePlan&&round.mode==="unique");
 const ids=new Map<string,string>();
 return Object.fromEntries(Object.entries(submissions).map(([id,answers])=>[id,answers.map(answer=>{
   const key=keyOf(answer);
   if(!ids.has(key))ids.set(key,String(ids.size+1));
   return ids.get(key)!;
 })]));
}
export function scoreRound(submissions: Record<string,string[]>, mode: RoundMode, topic = "", merges: Equivalence[] = [], curated = false): Room["results"] {
  const keyOf=answerKeys(topic,Object.values(submissions).flat(),merges,curated);
  const playersByAnswer=new Map<string,Set<string>>();
  for(const [id,answers] of Object.entries(submissions)) {
    for(const answer of answers) {
      const key=keyOf(answer);
      if(!normalize(answer)) continue;
      const ids=playersByAnswer.get(key)??new Set<string>();
      ids.add(id);
      playersByAnswer.set(key,ids);
    }
  }
  return Object.fromEntries(Object.entries(submissions).map(([id,answers])=>{
    const counted=new Set<string>();
    const earned=answers.map(answer=>{
      const key=keyOf(answer);
      if(!normalize(answer) || counted.has(key)) return false;
      counted.add(key);
      const n=playersByAnswer.get(key)?.size??0;
      return mode==="match" ? n>=2 : n===1;
    });
    return [id,{answers,earned,points:earned.filter(Boolean).length}];
  }));
}
export const MIN_ROUNDS = 2;
export const MAX_ROUNDS = 20;
export const MAX_UNIQUE_ROUNDS = 10;
export function isUniqueRoundCount(count:unknown):count is number {
  return typeof count==="number"&&Number.isInteger(count)&&count>=0&&count<=MAX_UNIQUE_ROUNDS;
}
export const MAX_TOPIC_LENGTH = 80;
export function defaultRoundCount(playerCount:number) {
  return Math.min(10,Math.max(MIN_ROUNDS,playerCount));
}
export function isRoundCount(count:unknown):count is number {
  return typeof count==="number"&&Number.isInteger(count)&&count>=MIN_ROUNDS&&count<=MAX_ROUNDS;
}
function uniqueTopics(topics:readonly string[]) {
  const seen=new Set<string>();
  return topics.filter(topic=>{
    const key=normalize(topic);
    if(!key||seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
function cleanTopic(topic:string) {
  const value=topic.replace(/\s+/gu," ").trim();
  if(!/[\p{L}\p{N}\p{S}]/u.test(value)||value.length>MAX_TOPIC_LENGTH
    ||/[\p{Cc}\u202A-\u202E\u2066-\u2069]/u.test(value))
    throw new Error("Введи тему до "+MAX_TOPIC_LENGTH+" символов.");
  return value;
}
export function matchPhaseSize(count:number) { return Math.ceil(count/2); }
function customPickIds(room:Room):Set<string>{
  return new Set(Object.entries(room.picks).filter(([id,topic])=>
    room.customPicks?.[id]??!room.offers[id]?.includes(topic)).map(([id])=>id));
}
export function countCustomTopics(room:Room):number{
  const ids=customPickIds(room);
  return uniqueTopics(Object.entries(room.picks).filter(([id])=>ids.has(id)).map(([,topic])=>topic)).length;
}

export function buildRounds(
  picks:Record<string,string>, count:number, rng=Math.random,
  uniqueRoundCount?:number, customIds:ReadonlySet<string>=new Set(), pack:TopicPack="general",
):Round[] {
  if(!isRoundCount(count))throw new Error("Выбери от 2 до 20 раундов на совпадения.");
  if(uniqueRoundCount!==undefined&&!isUniqueRoundCount(uniqueRoundCount))throw new Error("Выбери от 0 до 10 раундов на уникальность.");
  // Older clients sent one total. New clients send both counts independently.
  const requestedMatch=uniqueRoundCount===undefined?matchPhaseSize(count):count;
  const uniqueCount=uniqueRoundCount??count-requestedMatch;
  const entries=Object.entries(picks);
  const own=uniqueTopics(entries.filter(([id])=>customIds.has(id)).map(([,topic])=>topic));
  const matchCount=Math.max(requestedMatch,own.length);
  const mandatory=shuffle(own,rng);
  const known=new Set(Object.values(picks).map(normalize));
  const ownKeys=new Set(own.map(normalize));
  const nominated=uniqueTopics(entries.filter(([id])=>!customIds.has(id)).map(([,topic])=>topic))
    .filter(topic=>!ownKeys.has(normalize(topic)));
  const remaining=matchCount-mandatory.length;
  const source=topicPool(pack);
  const eligible=nominated.filter(topic=>pack==="general"||source.includes(topic));
  // Mandatory handwritten topics first, then nominations, then random fill.
  const kept=shuffle(eligible,rng).slice(0,remaining);
  const used=new Set([...mandatory.map(normalize),...kept.map(normalize)]);
  const fresh=source.filter(t=>!known.has(normalize(t))&&!used.has(normalize(t)));
  const fallback=pack==="childhood"?[...shuffle(fresh,rng),...shuffle(source.filter(t=>known.has(normalize(t))&&!used.has(normalize(t))),rng)]:shuffle(fresh,rng);
  const backup=kept.length<remaining?fallback.slice(0,remaining-kept.length):[];
  const topics=[...mandatory,...(backup.length?shuffle([...kept,...backup],rng):kept)];
  const openKeys=new Set(topics.map(t=>normalize(sharedTopicKey(t))));
  const shuffled=shuffle(pack==="childhood"?CHILDHOOD_UNIQUE_TOPICS:UNIQUE_TOPICS,rng);
  const unused=shuffled.filter(topic=>!openKeys.has(normalize(topic)));
  const pools=pack==="childhood"?unused:[...unused,...shuffled.filter(topic=>openKeys.has(normalize(topic)))];
  return [
    ...topics.map((topic):Round=>({topic,mode:"match"})),
    ...pools.slice(0,uniqueCount).map((topic):Round=>({topic,mode:"unique"})),
  ];
}
export function createRoom(host: Player, rng = Math.random): Room {
  return {version:2,hostId:host.id,stage:"lobby",players:[host],offers:{[host.id]:shuffle(TOPICS,rng).slice(0,3)},picks:{},rounds:[],
    roundIndex:0,submissions:{},results:{},totals:{[host.id]:0}};
}
export type AnswerRef = {playerId:string;answerIndex:number};
export type Action =
 | {type:"join";player:Player} | {type:"begin";id:string;roundCount?:number;uniqueRoundCount?:number}
 | {type:"removePlayer";id:string;playerId:string}
 | {type:"setPack";id:string;pack:TopicPack}
 | {type:"setAllowCustomTopics";id:string;allow:boolean}
 | {type:"pick";id:string;topic:string;custom?:boolean} | {type:"submit";id:string;roundIndex:number;answers:string[]}
 | {type:"reveal";id:string} | {type:"next";id:string} | {type:"resume";id:string}
 | {type:"merge";id:string;roundIndex:number;first:string;second:string}
 | {type:"resetMerges";id:string;roundIndex:number}
 | {type:"point";id:string;roundIndex:number;playerId:string;answerIndex:number;award:boolean;partner?:{playerId:string;answerIndex:number}}
 | {type:"resetPoints";id:string;roundIndex:number}
 | {type:"groupAnswers";id:string;roundIndex:number;selected:AnswerRef[]};

export function activePlayers(room:Room):Player[] {
  return room.players.filter(player=>(player.startRound??0)<=room.roundIndex);
}
export function applyAction(room: Room, action: Action, rng = Math.random): Room {
  if(action.type==="join") {
    if(room.players.some(p=>p.id===action.player.id)) return room;
    if(room.stage!=="lobby"){
      if(room.stage==="finished"||room.roundIndex+1>=room.rounds.length)
        throw new Error("Партия заканчивается. Следующих раундов нет.");
      const player:Player={id:action.player.id,name:action.player.name,startRound:room.roundIndex+1};
      return {...room,players:[...room.players,player],totals:{...room.totals,[player.id]:0}};
    }
    const reserved=new Set(Object.values(room.offers).flat());
    const source=topicPool(room.topicPack);
    const unused=source.filter(topic=>!reserved.has(topic));
    const pool=unused.length>=3 ? unused : source.filter(topic=>!Object.values(room.picks).includes(topic));
    const offers={...room.offers,[action.player.id]:shuffle(pool.length>=3?pool:source,rng).slice(0,3)};
    return {...room,players:[...room.players,action.player],offers,totals:{...room.totals,[action.player.id]:0}};
  }
  const {id}=action;
  if(!room.players.some(p=>p.id===id)) throw new Error("Ты не в этой комнате.");
  if(action.type==="removePlayer"){
    if(room.hostId!==id||room.stage!=="lobby")throw new Error("Удалять игроков может только ведущий в лобби.");
    if(action.playerId===room.hostId)throw new Error("Ведущего нельзя удалить из комнаты.");
    if(!room.players.some(p=>p.id===action.playerId))return room;
    const without=<T,>(record:Record<string,T>)=>Object.fromEntries(Object.entries(record).filter(([key])=>key!==action.playerId));
    return {...room,players:room.players.filter(p=>p.id!==action.playerId),
      offers:without(room.offers),picks:without(room.picks),customPicks:without(room.customPicks??{}),
      totals:without(room.totals),submissions:without(room.submissions),results:without(room.results),
      pointOverrides:without(room.pointOverrides??{})};
  }
  if(action.type==="setPack") {
    if(room.hostId!==id||room.stage!=="lobby")throw new Error("Пакет может менять только ведущий в лобби.");
    if(action.pack!=="general"&&action.pack!=="childhood")throw new Error("Неизвестный пакет.");
    if((room.topicPack??"general")===action.pack)return room;
    const source=topicPool(action.pack);
    const offers:Room["offers"]={};
    for(const player of room.players){
      const reserved=new Set(Object.values(offers).flat());
      const unused=source.filter(t=>!reserved.has(t));
      offers[player.id]=shuffle(unused.length>=3?unused:source,rng).slice(0,3);
    }
    return {...room,topicPack:action.pack,offers,picks:{},customPicks:{}};
  }
  if(action.type==="setAllowCustomTopics"){
    if(room.hostId!==id||room.stage!=="lobby")throw new Error("Свои темы может включать только ведущий в лобби.");
    if(typeof action.allow!=="boolean")throw new Error("Неверная настройка своих тем.");
    if((room.allowCustomTopics!==false)===action.allow)return room;
    const ids=customPickIds(room);
    return {...room,allowCustomTopics:action.allow,
      ...(action.allow?{}:{picks:Object.fromEntries(Object.entries(room.picks).filter(([id])=>!ids.has(id))),customPicks:{}})};
  }
  if(action.type==="begin") {
    if(room.hostId!==id||room.stage!=="lobby") return room;
    if(room.players.length<2) throw new Error("Нужны хотя бы два игрока.");
    if(Object.keys(room.picks).length<room.players.length) throw new Error("Подожди, пока каждый выберет одну тему.");
    const customIds=customPickIds(room);
    const rounds=buildRounds(room.picks,action.roundCount??defaultRoundCount(room.players.length),rng,action.uniqueRoundCount,customIds,room.topicPack);
    return {...room,rounds,stage:"round",phasePlan:1,matchConnections:[]};
  }
  if(action.type==="pick") {
    if(room.stage!=="lobby"||room.picks[id]) return room;
    if(action.custom&&room.allowCustomTopics===false)throw new Error("Ведущий отключил свои темы. Выбери предложенную тему.");
    const topic=action.custom?cleanTopic(action.topic):action.topic;
    if(!action.custom&&!room.offers[id]?.includes(topic)) throw new Error("Выбери одну из трёх тем или предложи свою.");
    return {...room,picks:{...room.picks,[id]:topic},customPicks:{...room.customPicks,[id]:!!action.custom}};
  }
  if(action.type==="submit") {
    if(room.stage!=="round"||room.roundIndex!==action.roundIndex||room.submissions[id]) return room;
    if(!activePlayers(room).some(p=>p.id===id))throw new Error("Ты вступишь в игру со следующего раунда.");
    const round=room.rounds[room.roundIndex];
    const answers=cleanAnswers(action.answers,room.phasePlan&&round.mode==="unique"?round.topic:"");
    if(room.phasePlan&&round.mode==="unique"){
      const keys=answers.map(a=>curatedAnswer(round.topic,a));
      if(keys.some(key=>key===null))throw new Error("Нужны три конкретных ответа, которые подходят к теме.");
      if(new Set(keys).size!==3)throw new Error("Назови три разных варианта, а не разные написания одного ответа.");
    }
    const submissions={...room.submissions,[id]:answers};
    return activePlayers(room).every(p=>!!submissions[p.id]) ? roundResults(room,submissions) : {...room,submissions};
  }
  if(action.type==="groupAnswers"){
    if(room.stage!=="results"||room.hostId!==id||room.roundIndex!==action.roundIndex)return room;
    const selected=action.selected;
    const current=room.rounds[room.roundIndex];
    if(!Array.isArray(selected)||selected.length<2||selected.length>90||
       selected.some(ref=>!Number.isInteger(ref.answerIndex)||!room.submissions[ref.playerId]?.[ref.answerIndex])||
       new Set(selected.map(ref=>ref.playerId+":"+ref.answerIndex)).size!==selected.length)
      throw new Error("Выбери не менее двух разных ответов.");
    if(current.mode==="match"&&new Set(selected.map(ref=>ref.playerId)).size<2)
      throw new Error("Выбери ответы хотя бы двух игроков.");
    const answers=Object.values(room.submissions).flat();
    const values=selected.map(ref=>room.submissions[ref.playerId][ref.answerIndex]);
    const prior=room.equivalences??[];
    const keyOf=answerKeys(current.topic,answers,[...prior,...(room.pointMerges??[])],!!room.phasePlan&&current.mode==="unique");
    const keys=new Set(values.map(keyOf));
    const links:Equivalence[]=[];
    const linked=new Set([keyOf(values[0])]);
    for(const value of values.slice(1)){
      const key=keyOf(value);
      if(!linked.has(key)){links.push([values[0],value]);linked.add(key);}
    }
    // Clear manual overrides only within this semantic group. Scoring then awards
    // at most one point per player for a matching group, with normal unique rules.
    const pointOverrides:NonNullable<Room["pointOverrides"]>={};
    for(const [playerId,overrides] of Object.entries(room.pointOverrides??{})){
      const kept=Object.fromEntries(Object.entries(overrides).filter(([index])=>
        !keys.has(keyOf(room.submissions[playerId]?.[Number(index)]??""))));
      if(Object.keys(kept).length)pointOverrides[playerId]=kept;
    }
    return recalculateResults({...room,equivalences:[...prior,...links],pointOverrides});
  }
  if(action.type==="point"||action.type==="resetPoints"){
    if(room.stage!=="results"||room.hostId!==id||room.roundIndex!==action.roundIndex)return room;
    let pointOverrides:NonNullable<Room["pointOverrides"]>={};
    let pointMerges:Equivalence[]=[];
    if(action.type==="point"){
      const {playerId,answerIndex,award,partner}=action;
      const first=room.submissions[playerId]?.[answerIndex];
      if(!Number.isInteger(answerIndex)||!first)throw new Error("Ответ не найден.");
      const prior=room.pointOverrides??{};
      pointMerges=room.pointMerges??[];
      if(!partner&&prior[playerId]?.[answerIndex]===award)return room;
      pointOverrides={...prior,[playerId]:{...prior[playerId],[answerIndex]:award}};
      if(partner){
        const second=room.submissions[partner.playerId]?.[partner.answerIndex];
        if(!award||room.rounds[room.roundIndex].mode!=="match"||partner.playerId===playerId||!Number.isInteger(partner.answerIndex)||!second){
          throw new Error("Выбери совпавший ответ другого игрока.");
        }
        const answers=Object.values(room.submissions).flat();
        const keyOf=answerKeys(room.rounds[room.roundIndex].topic,answers,[...(room.equivalences??[]),...pointMerges]);
        // Joining a category restores normal scoring for every member, not only
        // the two clicked players. Old single-answer overrides must not block it.
        const linked=new Set([keyOf(first),keyOf(second)]);
        if(keyOf(first)!==keyOf(second))pointMerges=[...pointMerges,[first,second]];
        pointOverrides=Object.fromEntries(Object.entries(prior).map(([pid,overrides])=>[pid,
          Object.fromEntries(Object.entries(overrides).filter(([index])=>!linked.has(keyOf(room.submissions[pid]?.[Number(index)]??""))))
        ]).filter(([,overrides])=>Object.keys(overrides).length));
      }
    }
    return recalculateResults({...room,pointOverrides,pointMerges});
  }
  if(action.type==="merge"||action.type==="resetMerges") {
    if(room.stage!=="results"||room.hostId!==id||room.roundIndex!==action.roundIndex)return room;
    const answers=Object.values(room.submissions).flat();
    let equivalences:Equivalence[]=[];
    if(action.type==="merge"){
      const {first,second}=action;
      if(first===second||!answers.includes(first)||!answers.includes(second))throw new Error("Выбери два разных ответа из этого раунда.");
      const prior=room.equivalences??[];
      const current=room.rounds[room.roundIndex];
      const keyOf=answerKeys(current.topic,answers,prior,!!room.phasePlan&&current.mode==="unique");
      if(keyOf(first)===keyOf(second))return room;
      equivalences=[...prior,[first,second]];
    }
    const totals={...room.totals};
    for(const [player,row] of Object.entries(room.results))totals[player]=(totals[player]??0)-row.points;
    return roundResults({...room,totals,equivalences},room.submissions);
  }
  if(action.type==="reveal") {
    if(id!==room.hostId||room.stage!=="round") return room;
    if(!Object.keys(room.submissions).length) throw new Error("Нужен хотя бы один сданный ответ.");
    return roundResults(room,room.submissions);
  }
  if(action.type==="resume"){
    return room.hostId===id&&room.stage==="midpoint"?advanceRound(room):room;
  }
  if(action.type!=="next"||id!==room.hostId||room.stage!=="results") return room;
  if(room.roundIndex+1>=room.rounds.length) return {...room,stage:"finished"};
  if(room.phasePlan&&room.rounds[room.roundIndex].mode==="match"&&room.rounds[room.roundIndex+1].mode==="unique"){
    return {...room,stage:"midpoint"};
  }
  return advanceRound(room);
}

function advanceRound(room:Room):Room {
  return {...room,stage:"round",roundIndex:room.roundIndex+1,submissions:{},results:{},equivalences:[],pointOverrides:{},pointMerges:[],answerCategories:{}};
}

export function refreshScoring(room:Room):Room {
  return room.stage==="results"&&room.scoringVersion!==3?recalculateResults(room):room;
}
function recalculateResults(room:Room):Room {
  const totals={...room.totals};
  for(const [player,row] of Object.entries(room.results))totals[player]=(totals[player]??0)-row.points;
  return roundResults({...room,totals},room.submissions);
}
function roundResults(room: Room, submissions: Room["submissions"]): Room {
  const {mode,topic}=room.rounds[room.roundIndex];
  const merges=[...(room.equivalences??[]),...(room.pointMerges??[])];
  const results=scoreRound(submissions,mode,topic,merges,!!room.phasePlan&&mode==="unique");
  const answerCategories=categoriesFor(room,submissions);
  const totals={...room.totals};
  for(const [id,row] of Object.entries(results)){
    const overrides=room.pointOverrides?.[id];
    if(overrides){
      // A manual award can choose the credited spelling, but may never award
      // two points to one player for the same semantic category.
      const categories=answerCategories[id];
      const used=new Set<string>();
      const order=row.answers.map((_,i)=>i).sort((a,b)=>Number(overrides[b]===true)-Number(overrides[a]===true));
      const earned=row.earned.map(()=>false);
      for(const i of order){
        const category=categories[i];
        if((overrides[i]??row.earned[i])&&!used.has(category)){earned[i]=true;used.add(category);}
      }
      row.earned=earned;
      row.points=earned.filter(Boolean).length;
    }
    totals[id]=(totals[id]??0)+row.points;
  }
  let matchConnections=room.matchConnections;
  if(mode==="match"&&room.phasePlan){
    const row=Object.fromEntries(Object.entries(submissions).map(([id,answers])=>{
      const keys=[...new Set(answerCategories[id].filter((_,i)=>results[id].earned[i]))];
      // The empty token marks a player who submitted but earned no eligible matches.
      return [id,keys.length?keys:[""]];
    }));
    matchConnections=[...(matchConnections??[])];
    matchConnections[room.roundIndex]=row;
  }
  const roundHistory={...room.roundHistory,[room.roundIndex]:{
    eligibleIds:activePlayers(room).map(p=>p.id),results,categories:answerCategories
  }};
  return {...room,stage:"results",submissions,results,totals,scoringVersion:3,matchConnections,roundHistory,answerCategories};
}
