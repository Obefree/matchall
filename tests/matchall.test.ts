import {CHILDHOOD_UNIQUE_TOPICS,curatedAnswer as childhoodCuratedAnswer} from "../lib/matchallPools";
import test from "node:test";
import {UNIQUE_TOPICS,SHARED_TOPICS,curatedAnswer} from "../lib/matchallPools";
import assert from "node:assert/strict";
import {CHILDHOOD_TOPICS,TOPICS,buildRounds,createRoom,applyAction,scoreRound,cleanAnswers,refreshScoring} from "../lib/matchall";

test("each player sees three topics; 12 nominations yield 10 distinct shuffled rounds",()=>{
  const rng=()=>0.37;
  let room=createRoom({id:"owner",name:"Owner"},rng);
  for(let i=1;i<12;i++) room=applyAction(room,{type:"join",player:{id:"p"+i,name:"Player "+i}},rng);
  const picks:string[]=[];
  for(const p of room.players){
    assert.equal(new Set(room.offers[p.id]).size,3);
    const topic=room.offers[p.id][0];picks.push(topic);
    room=applyAction(room,{type:"pick",id:p.id,topic},rng);
  }
  assert.equal(new Set(picks).size,12);
  room=applyAction(room,{type:"begin",id:"owner"},rng);
  assert.equal(room.stage,"round");
  assert.equal(room.rounds.length,10);
  assert.equal(new Set(room.rounds.map(r=>r.topic)).size,10);
  assert.notDeepEqual(room.rounds.map(r=>r.topic),picks.slice(0,10));
  assert.deepEqual(room.rounds.map(r=>r.mode),[...Array(5).fill("match"),...Array(5).fill("unique")]);
  assert.ok(room.rounds.slice(0,5).every(r=>picks.includes(r.topic)));
  assert.ok(room.rounds.slice(5).every(r=>UNIQUE_TOPICS.includes(r.topic)));
});
test("match pays once per answer, even when two other players match; unique pays only answers with no match",()=>{
  const p={a:[" Ёлка ","Кино","Сыр"],b:["елка","Суп","Груша"],c:["Елка","Парк","Чай"]};
  assert.deepEqual(scoreRound(p,"match").a.earned,[true,false,false]);
  assert.deepEqual(scoreRound(p,"unique").a.earned,[false,true,true]);
  assert.throws(()=>cleanAnswers(["а"," А ","б"]),/отличаться/);
  assert.throws(()=>cleanAnswers(["а","б"," "]),/Заполни/);
});
test("two players finish a mixed-mode game; stale submission and double advance cannot score twice",()=>{
  const rng=()=>0;
  let room=createRoom({id:"h",name:"Host"},rng);
  room=applyAction(room,{type:"join",player:{id:"p",name:"Player"}},rng);
  assert.throws(()=>applyAction(room,{type:"begin",id:"h"},rng),/каждый/);
  for(const id of ["h","p"])room=applyAction(room,{type:"pick",id,topic:room.offers[id][0]},rng);
  room=applyAction(room,{type:"begin",id:"h"},rng);
  room=applyAction(room,{type:"submit",id:"h",roundIndex:0,answers:["Чай","Суп","Сыр"]});
  room=applyAction(room,{type:"submit",id:"p",roundIndex:0,answers:["чай","Кофе","Борщ"]});
  assert.equal(room.stage,"results");assert.deepEqual(room.totals,{h:1,p:1});
  room=applyAction(room,{type:"next",id:"h"});
  assert.equal(room.stage,"midpoint");
  assert.deepEqual(room.totals,{h:1,p:1});
  assert.equal(applyAction(room,{type:"next",id:"h"}),room);
  assert.equal(applyAction(room,{type:"resume",id:"p"}),room);
  room=applyAction(room,{type:"resume",id:"h"});
  assert.equal(room.roundIndex,1);
  assert.equal(applyAction(room,{type:"resume",id:"h"}),room);
  const stale=applyAction(room,{type:"submit",id:"h",roundIndex:0,answers:["Чай","Суп","Сыр"]});
  assert.equal(stale,room);
  room.rounds[1]={topic:"Месяцы года",mode:"unique"};
  assert.throws(()=>applyAction(room,{type:"submit",id:"h",roundIndex:1,answers:["Вторник","Суп","Нельзя"]}),/подходят к теме/);
  assert.throws(()=>applyAction(room,{type:"submit",id:"h",roundIndex:1,answers:["Март","3й","Апрель"]}),/разных варианта/);
  room=applyAction(room,{type:"submit",id:"h",roundIndex:1,answers:["Март","Май","Июнь"]});
  room=applyAction(room,{type:"submit",id:"p",roundIndex:1,answers:["3й","Август","Сентябрь"]});
  assert.deepEqual(room.totals,{h:3,p:3});
  room=applyAction(room,{type:"next",id:"h"});
  assert.equal(room.stage,"finished");
  assert.equal(applyAction(room,{type:"next",id:"h"}),room);
});

test("all-option wording is equivalent and not opposite to none",()=>{
 const answers={a:["вся","электрик","почтальон"],b:["любая","ткач","шахтер"],c:["каждая","инженер","врач"],d:["никакая","дворник","садовник"]};
 const topic="Работа, которую не хочется делать";
 assert.deepEqual(scoreRound(answers,"match",topic).a.earned,[true,false,false]);
 assert.deepEqual(scoreRound(answers,"unique",topic).b.earned,[false,true,true]);
 assert.equal(scoreRound(answers,"match",topic).d.points,0);
 assert.equal(scoreRound(answers,"match","Любимый фильм").a.points,1);
});
test("translated titles and author decorations match without merging installments",()=>{
 const answers={a:["Фрэнк Герберт — Дюна","Властелин колец","Маленький принц"],b:["Dune","The Lord of the Rings: The Fellowship of the Ring","Le Petit Prince (Saint-Exupéry)"],c:["Дюна: часть вторая","Мастер и Маргарита","Преступление и наказание"]};
 const got=scoreRound(answers,"match","Любимая книга");
 assert.deepEqual(got.a.earned,[true,false,true]);
 assert.deepEqual(got.b.earned,[true,false,true]);
 assert.equal(got.c.points,0);
});
test("manual meaning overrides recompute totals idempotently and may be undone",()=>{
 const rng=()=>0;
 let r=createRoom({id:"h",name:"Host"},rng);
 r=applyAction(r,{type:"join",player:{id:"p",name:"Player"}},rng);
 for(const id of ["h","p"]) r=applyAction(r,{type:"pick",id,topic:r.offers[id][0]},rng);
 r=applyAction(r,{type:"begin",id:"h"},rng);
 r=applyAction(r,{type:"submit",id:"h",roundIndex:0,answers:["железный конь","сон","сыр"]});
 r=applyAction(r,{type:"submit",id:"p",roundIndex:0,answers:["двухколёсный друг","еда","чай"]});
 assert.deepEqual(r.totals,{h:0,p:0});
 const merge={type:"merge",id:"h",roundIndex:0,first:"железный конь",second:"двухколёсный друг"} as const;
 assert.equal(applyAction(r,{...merge,id:"p"}),r);
 r=applyAction(r,merge);
 assert.deepEqual(r.totals,{h:1,p:1});
 assert.equal(applyAction(r,merge),r);
 r=applyAction(r,{type:"resetMerges",id:"h",roundIndex:0});
 assert.deepEqual(r.totals,{h:0,p:0});
});

test("screenshot case: Янверь, 3й, Все equals Январь, Март, Каждый",()=>{
 const topic="Самый нелюбимый месяц года";
 const answers={a:["Янверь","3й","Все"],b:["Январь","Март","Каждый"]};
 const a=scoreRound(answers,"match",topic);
 assert.deepEqual(a.a.earned,[true,true,true]); assert.deepEqual(a.b.earned,[true,true,true]);
 assert.equal(scoreRound(answers,"unique",topic).a.points,0);
 const b={a:["Марь","Янвраь","любой месяц"],b:["3-й месяц","первый","каждый"]};
 assert.equal(scoreRound(b,"match",topic).a.points,3);
 assert.equal(scoreRound({a:["3-й"],b:["март"]},"match","Любимый фильм").a.points,0);
 assert.equal(scoreRound({a:["каждый"],b:["любой"]},"match",topic).a.points,1);
});
test("host can add and remove an individual point, and reset without changing other players",()=>{
 const rng=()=>0;
 let r=createRoom({id:"h",name:"Host"},rng);
 r=applyAction(r,{type:"join",player:{id:"p",name:"Player"}},rng);
 for(const id of ["h","p"]) r=applyAction(r,{type:"pick",id,topic:r.offers[id][0]},rng);
 r=applyAction(r,{type:"begin",id:"h"},rng);
 r=applyAction(r,{type:"submit",id:"h",roundIndex:0,answers:["Чай","Суп","Сыр"]});
 r=applyAction(r,{type:"submit",id:"p",roundIndex:0,answers:["чай","вода","борщ"]});
 const point={type:"point",id:"h",roundIndex:0,playerId:"p",answerIndex:1,award:true} as const;
 assert.equal(applyAction(r,{...point,id:"p"}),r);
 assert.equal(applyAction(r,{...point,roundIndex:1}),r);
 r=applyAction(r,point);
 assert.deepEqual(r.totals,{h:1,p:2});
 assert.equal(applyAction(r,point),r);
 r=applyAction(r,{...point,answerIndex:0,award:false});
 assert.deepEqual(r.results.p.earned,[false,true,false]);
 assert.deepEqual(r.totals,{h:1,p:1});
 r=applyAction(r,{type:"resetPoints",id:"h",roundIndex:0});
 assert.deepEqual(r.results.p.earned,[true,false,false]);
 assert.deepEqual(r.totals,{h:1,p:1});
});
test("prior scoring updates the open result without double-counting",()=>{
 const room=createRoom({id:"a",name:"A"});
 room.players.push({id:"b",name:"B"});
 room.stage="results";
 room.rounds=[{topic:"Любимый месяц года",mode:"match"}];
 room.submissions={a:["3-й"],b:["Март"]};
 room.results={a:{answers:["3-й"],points:0,earned:[false]},b:{answers:["Март"],points:0,earned:[false]}};
 room.totals={a:5,b:4};
 const updated=refreshScoring(room);
 assert.deepEqual(updated.totals,{a:6,b:5});
 assert.equal(refreshScoring(updated),updated);
});

test("host can request exactly 20 rounds from two players, with both brought topics represented",()=>{
 const rng=()=>0.23;
 let room=createRoom({id:"host",name:"Host"},rng);
 room=applyAction(room,{type:"join",player:{id:"guest",name:"Guest"}},rng);
 room=applyAction(room,{type:"pick",id:"host",topic:room.offers.host[0]},rng);
 room=applyAction(room,{type:"pick",id:"guest",topic:"  Что взять   на Марс? ",custom:true},rng);
 assert.equal(room.picks.guest,"Что взять на Марс?");
 assert.equal(applyAction(room,{type:"begin",id:"guest",roundCount:20},rng),room);
 for(const roundCount of [0,1,2.1,21,Infinity])assert.throws(()=>applyAction(room,{type:"begin",id:"host",roundCount},rng),/2 до 20/);
 const playing=applyAction(room,{type:"begin",id:"host",roundCount:20},rng);
 assert.equal(playing.stage,"round");
 const topics=playing.rounds.map(r=>r.topic);
 assert.equal(topics.length,20);
 assert.equal(new Set(topics).size,20);
 assert.ok(Object.values(room.picks).every(t=>topics.includes(t)));
 assert.ok(playing.rounds.slice(0,10).every(round=>round.mode==="match"));
 assert.ok(playing.rounds.slice(10).every(round=>round.mode==="unique"&&UNIQUE_TOPICS.includes(round.topic)&&!("options" in round)));
 assert.deepEqual(applyAction(room,{type:"begin",id:"host",roundCount:5},rng).rounds.map(r=>r.mode),["match","match","match","unique","unique"]);
 assert.equal(applyAction(room,{type:"begin",id:"host",roundCount:2},rng).rounds.length,2);
});
test("custom topic is validated, immutable, and normalized duplicates get a built-in replacement",()=>{
 const rng=()=>0.27;
 let room=createRoom({id:"h",name:"Host"},rng);
 room=applyAction(room,{type:"join",player:{id:"g",name:"Guest"}},rng);
 assert.throws(()=>applyAction(room,{type:"pick",id:"h",topic:"Придуманная тема"},rng),/предложи свою/);
 for(const topic of ["  ","a".repeat(81),"?!","символ"+String.fromCharCode(0x202e)]) {
  assert.throws(()=>applyAction(room,{type:"pick",id:"h",topic,custom:true},rng),/Введи тему/);
 }
 room=applyAction(room,{type:"pick",id:"h",topic:"Ёлки",custom:true},rng);
 assert.equal(applyAction(room,{type:"pick",id:"h",topic:"Попытка сменить",custom:true},rng),room);
 room=applyAction(room,{type:"pick",id:"g",topic:"елки",custom:true},rng);
 const playing=applyAction(room,{type:"begin",id:"h",roundCount:2},rng);
 assert.equal(playing.rounds.length,2);
 assert.equal(playing.rounds.filter(r=>["Ёлки","елки"].includes(r.topic)).length,1);
});

test("round connections follow automatic and manually linked awards, removals and resets",()=>{
 let room=createRoom({id:"a",name:"A"},()=>0);
 for(const id of ["b","c"])room=applyAction(room,{type:"join",player:{id,name:id}},()=>0);
 for(const id of ["a","b","c"])room=applyAction(room,{type:"pick",id,topic:"Свободная тема "+id,custom:true});
 room=applyAction(room,{type:"begin",id:"a",roundCount:4},()=>0);
 room=applyAction(room,{type:"submit",id:"a",roundIndex:0,answers:["Тайное","сон","сыр"]});
 room=applyAction(room,{type:"submit",id:"b",roundIndex:0,answers:["секрет","Сон","каша"]});
 assert.deepEqual(room.matchConnections,[]);
 room=applyAction(room,{type:"reveal",id:"a"});
 const first=room.matchConnections![0];
 assert.deepEqual(Object.keys(first),["a","b"]);
 assert.deepEqual(first.a,first.b);
 assert.equal(first.a.length,1);
 assert.doesNotMatch(JSON.stringify(first),/Тайное|секрет|сон/iu);
 const award={type:"point",id:"a",roundIndex:0,playerId:"a",answerIndex:0,award:true,partner:{playerId:"b",answerIndex:0}} as const;
 assert.throws(()=>applyAction(room,{...award,partner:{playerId:"a",answerIndex:1}}),/другого игрока/);
 assert.equal(applyAction(room,{...award,id:"b"}),room);
 room=applyAction(room,award);
 const merged=room.matchConnections![0];
 assert.equal(merged.a.length,2);
 assert.deepEqual(merged.a,merged.b);
 assert.deepEqual(room.totals,{a:2,b:2,c:0});
 room=applyAction(room,award);
 assert.deepEqual(room.totals,{a:2,b:2,c:0});
 room=applyAction(room,{type:"point",id:"a",roundIndex:0,playerId:"a",answerIndex:0,award:false});
 assert.equal(room.matchConnections![0].a.filter(token=>room.matchConnections![0].b.includes(token)).length,1);
 room=applyAction(room,{type:"point",id:"a",roundIndex:0,playerId:"b",answerIndex:1,award:false});
 assert.equal(room.matchConnections![0].a.filter(token=>room.matchConnections![0].b.includes(token)).length,0);
 room=applyAction(room,{type:"point",id:"a",roundIndex:0,playerId:"b",answerIndex:0,award:false});
 assert.deepEqual(room.matchConnections![0].b,[""]);
 room=applyAction(room,{type:"resetPoints",id:"a",roundIndex:0});
 assert.deepEqual(room.matchConnections,[first]);
 assert.deepEqual(room.totals,{a:1,b:1,c:0});
 room=applyAction(room,{type:"point",id:"a",roundIndex:0,playerId:"a",answerIndex:2,award:true});
 assert.equal(room.matchConnections![0].a.filter(token=>room.matchConnections![0].b.includes(token)).length,1);
 room=applyAction(room,award);
 const finalFirst=room.matchConnections![0];
 room=applyAction(room,{type:"next",id:"a"});
 for(const id of ["a","b","c"])room=applyAction(room,{type:"submit",id,roundIndex:1,answers:["Город","Улица","дом"]});
 assert.equal(room.matchConnections!.length,2);
 assert.deepEqual(room.matchConnections![0],finalFirst);
 assert.deepEqual(Object.keys(room.matchConnections![1]),["a","b","c"]);
});

test("in-progress rooms from the previous release retain their current rules",()=>{
 let room=createRoom({id:"h",name:"Host"});
 room={...room,players:[...room.players,{id:"p",name:"Player"}],stage:"results",rounds:[{topic:"Первый",mode:"match"},{topic:"Второй",mode:"unique"}]};
 room=applyAction(room,{type:"next",id:"h"});
 assert.equal(room.stage,"round");
 assert.doesNotThrow(()=>applyAction(room,{type:"submit",id:"h",roundIndex:1,answers:["а","б","в"]}));
});


test("curated free-text rounds recognize equivalence without a small list of destinations or brands",()=>{
 const country="Страны мира", car="Марки автомобилей";
 assert.equal(curatedAnswer(country,"Barbados"),curatedAnswer(country,"Барбадос"));
 assert.equal(curatedAnswer(country,"Fiji"),curatedAnswer(country,"Фиджи"));
 assert.equal(curatedAnswer(country,"Czech Republic"),curatedAnswer(country,"Чехия"));
 assert.equal(curatedAnswer(car,"Škoda"),curatedAnswer(car,"Шкода"));
 assert.notEqual(curatedAnswer(car,"Koenigsegg"),null);
 assert.equal(curatedAnswer(country,"любая"),null);
 assert.equal(curatedAnswer("Цвета радуги","Бирюзовый"),null);
 const vowels="Гласные буквы русского алфавита";
 assert.deepEqual(cleanAnswers(["Е","Ё","Я"],vowels),["Е","Ё","Я"]);
 assert.throws(()=>cleanAnswers(["Ё","ё","Я"],vowels),/отличаться/);
 const result=scoreRound({a:["Е","А","Я"],b:["Ё","А","О"]},"unique",vowels,[],true);
 assert.deepEqual(result.a.earned,[true,false,true]);
 assert.deepEqual(result.b.earned,[true,false,true]);
});

test("host sets independent match and unique counts; all distinct handwritten topics are included",()=>{
 const rng=()=>0.23;
 let room=createRoom({id:"a",name:"A"},rng);
 room=applyAction(room,{type:"join",player:{id:"b",name:"B"}},rng);
 room=applyAction(room,{type:"join",player:{id:"c",name:"C"}},rng);
 room=applyAction(room,{type:"pick",id:"a",topic:"Свой вариант A",custom:true},rng);
 room=applyAction(room,{type:"pick",id:"b",topic:"Свой вариант Б",custom:true},rng);
 const suggested=room.offers.c[0];
 room=applyAction(room,{type:"pick",id:"c",topic:suggested},rng);
 for(const count of [-1,11,0.5,NaN])assert.throws(()=>applyAction(room,{type:"begin",id:"a",roundCount:20,uniqueRoundCount:count},rng),/0 до 10/);
 const playing=applyAction(room,{type:"begin",id:"a",roundCount:20,uniqueRoundCount:10},rng);
 assert.equal(playing.rounds.length,30);
 assert.equal(new Set(playing.rounds.map(r=>r.topic)).size,30);
 assert.equal(playing.rounds.filter(r=>r.mode==="match").length,20);
 assert.ok(playing.rounds.slice(20).every(r=>r.mode==="unique"));
 assert.deepEqual(new Set(playing.rounds.slice(0,2).map(r=>r.topic)),new Set(["Свой вариант A","Свой вариант Б"]));
 assert.ok(playing.rounds.slice(2).some(r=>r.topic===suggested));
 const onlyMatch=applyAction(room,{type:"begin",id:"a",roundCount:3,uniqueRoundCount:0},rng);
 assert.deepEqual(onlyMatch.rounds.map(r=>r.mode),["match","match","match"]);
});

test("zero unique rounds completes the game without an intermission",()=>{
 let room=createRoom({id:"a",name:"A"});
 room=applyAction(room,{type:"join",player:{id:"b",name:"B"}});
 for(const id of ["a","b"])room=applyAction(room,{type:"pick",id,topic:room.offers[id][0]});
 room=applyAction(room,{type:"begin",id:"a",roundCount:2,uniqueRoundCount:0});
 for(let roundIndex=0;roundIndex<2;roundIndex++){
   for(const id of ["a","b"])room=applyAction(room,{type:"submit",id,roundIndex,answers:["Чай","Лес","Песня"]});
   assert.equal(room.stage,"results");
   room=applyAction(room,{type:"next",id:"a"});
   assert.equal(room.stage,roundIndex===0?"round":"finished");
 }
 assert.deepEqual(room.totals,{a:6,b:6});
 assert.equal(room.matchConnections!.length,2);
});

test("approved topics have 79 matching prompts and 28 freely answered unique prompts",()=>{
  assert.equal(new Set(TOPICS).size,79);
  assert.equal(new Set(UNIQUE_TOPICS).size,28);
  assert.ok(!new Set<string>(TOPICS).has("Нелюбимый фильм"));
  assert.ok(!new Set<string>(TOPICS).has("Самый нелюбимый месяц года"));
  for(const name of ["Шахматные фигуры, включая пешку","Дни недели","Города Словении","Сорта яблок"]){
    assert.ok(!UNIQUE_TOPICS.includes(name),name);
  }
  assert.equal(curatedAnswer("Шахматные фигуры, включая пешку","пешка"),"пешка");
  assert.equal(curatedAnswer("Шахматные фигуры, включая пешку","маяк"),null);
  assert.equal(curatedAnswer("Виды пасты","орекьетте"),"орекьетте");
  assert.equal(curatedAnswer("Дисциплины зимних Олимпийских игр","лыжное двоеборье"),curatedAnswer("Дисциплины зимних Олимпийских игр","Nordic combined"));
});

test("shared themes are eligible in both phases, but are not repeated in one game",()=>{
  for(const [match,unique] of SHARED_TOPICS){
    assert.ok(TOPICS.includes(match));
    assert.ok(UNIQUE_TOPICS.includes(unique));
    const game=buildRounds({a:match,b:"Любимая книга"},2,()=>.5,10);
    assert.ok(game.some(r=>r.mode==="match"&&r.topic===match));
    assert.ok(!game.some(r=>r.mode==="unique"&&r.topic===unique));
    assert.equal(game.length,12);
  }
  const trip=SHARED_TOPICS[0][0];
  const result=scoreRound({a:["США","Япония","Грузия"],b:["USA","Италия","Турция"]},"match",trip);
  assert.equal(result.a.points,1);
  assert.equal(result.b.points,1);
  const winter=SHARED_TOPICS[2][0];
  const room={...createRoom({id:"a",name:"A"}),players:[{id:"a",name:"A"},{id:"b",name:"B"}],stage:"round" as const,phasePlan:1 as const,rounds:[{mode:"match" as const,topic:winter}]};
  const next=applyAction(applyAction(room,{type:"submit",id:"a",roundIndex:0,answers:["Кёрлинг","Биатлон","Хоккей"]}),{type:"submit",id:"b",roundIndex:0,answers:["Curling","Бобслей","Фристайл"]});
  assert.equal(next.results.a.points,1);
  assert.deepEqual(next.matchConnections?.[0].a,next.matchConnections?.[0].b);
});

test("letters keep alphabets and Ё separate; Chinese zodiac accepts common aliases",()=>{
  const ru="Буквы русского алфавита", en="Буквы английского алфавита", zodiac="Животные китайского зодиака";
  assert.deepEqual(cleanAnswers(["Е","Ё","Я"],ru),["Е","Ё","Я"]);
  assert.notEqual(curatedAnswer(ru,"Е"),curatedAnswer(ru,"Ё"));
  assert.equal(curatedAnswer(ru,"e"),null);
  assert.equal(curatedAnswer(en,"а"),null);
  assert.equal(curatedAnswer(en,"Y"),curatedAnswer(en,"y"));
  assert.equal(curatedAnswer(zodiac,"Коза"),curatedAnswer(zodiac,"овца"));
  assert.equal(curatedAnswer(zodiac,"кошка"),null);
  const r=scoreRound({a:["Е","Ё","Б"],b:["Е","А","Я"]},"unique",ru,[],true);
  assert.deepEqual(r.a.earned,[false,true,true]);
});

test("childhood package refreshes lobby offers, clears old picks and stays within the pack",()=>{
  const rng=()=>0.37;
  let room=createRoom({id:"h",name:"Host"},rng);
  room=applyAction(room,{type:"join",player:{id:"p",name:"Player"}},rng);
  room=applyAction(room,{type:"pick",id:"h",topic:room.offers.h[0]},rng);
  assert.throws(()=>applyAction(room,{type:"setPack",id:"p",pack:"childhood"},rng),/ведущий/);
  room=applyAction(room,{type:"setPack",id:"h",pack:"childhood"},rng);
  assert.deepEqual(room.picks,{});
  const pool=new Set<string>(CHILDHOOD_TOPICS);
  assert.equal(pool.size,30);
  assert.ok(Object.values(room.offers).flat().every(t=>pool.has(t)));
  room=applyAction(room,{type:"join",player:{id:"q",name:"Q"}},rng);
  assert.ok(room.offers.q.every(t=>pool.has(t)));
  for(const p of room.players)room=applyAction(room,{type:"pick",id:p.id,topic:room.offers[p.id][0]},rng);
  const picks=Object.values(room.picks);
  room=applyAction(room,{type:"begin",id:"h",roundCount:2,uniqueRoundCount:3},rng);
  assert.equal(room.rounds.length,5);
  assert.ok(room.rounds.filter(r=>r.mode==="match").every(r=>pool.has(r.topic)));
  assert.ok(room.rounds.filter(r=>r.mode==="unique").every(r=>(CHILDHOOD_UNIQUE_TOPICS as readonly string[]).includes(r.topic)));
  assert.equal(new Set(room.rounds.map(r=>r.topic)).size,5);
  assert.ok(room.rounds.slice(0,2).every(r=>picks.includes(r.topic)));
  assert.throws(()=>applyAction(room,{type:"setPack",id:"h",pack:"general"},rng),/лобби/);
});
test("childhood supports a custom first prompt and all thirty rounds without repeats",()=>{
  const own="Любимый запах школьной столовой";
  const rounds=buildRounds({a:own,b:CHILDHOOD_TOPICS[0]},20,()=>0.37,10,new Set(["a"]),"childhood");
  assert.equal(rounds.length,30);
  assert.equal(rounds[0].topic,own);
  assert.equal(new Set(rounds.map(r=>r.topic)).size,30);
  assert.ok(rounds.slice(1,20).every(r=>(CHILDHOOD_TOPICS as readonly string[]).includes(r.topic)));
  assert.ok(rounds.slice(20).every(r=>(CHILDHOOD_UNIQUE_TOPICS as readonly string[]).includes(r.topic)));
  const all=buildRounds({},20,()=>0.37,10,new Set(),"childhood");
  assert.equal(new Set(all.map(r=>r.topic)).size,30);
});
test("returning to general restores standard offers",()=>{
  let room=createRoom({id:"h",name:"Host"},()=>0.5);
  room=applyAction(room,{type:"setPack",id:"h",pack:"childhood"},()=>0.5);
  room=applyAction(room,{type:"setPack",id:"h",pack:"general"},()=>0.5);
  assert.ok(room.offers.h.every(t=>(TOPICS as readonly string[]).includes(t)));
});

test("custom topics are mandatory even if the host requests too few match rounds",()=>{
  const picks={a:"Тема А",b:"Тема Б",c:"Тема В",d:"тема а",e:CHILDHOOD_TOPICS[0]};
  const ids=new Set(["a","b","c","d","e"]);
  const rounds=buildRounds(picks,2,()=>0.37,2,ids,"childhood");
  assert.equal(rounds.filter(r=>r.mode==="match").length,4);
  assert.deepEqual(new Set(rounds.slice(0,4).map(r=>r.topic)),new Set(["Тема А","Тема Б","Тема В",CHILDHOOD_TOPICS[0]]));
  assert.equal(rounds.length,6);
});
test("host can disable custom topics, clearing only custom picks and rejecting new ones",()=>{
  let room=createRoom({id:"h",name:"Host"},()=>0.37);
  room=applyAction(room,{type:"join",player:{id:"p",name:"Player"}},()=>0.37);
  room=applyAction(room,{type:"pick",id:"h",topic:room.offers.h[0]});
  room=applyAction(room,{type:"pick",id:"p",topic:room.offers.p[0],custom:true});
  assert.throws(()=>applyAction(room,{type:"setAllowCustomTopics",id:"p",allow:false}),/ведущий/);
  room=applyAction(room,{type:"setAllowCustomTopics",id:"h",allow:false});
  assert.equal(room.allowCustomTopics,false);
  assert.ok(room.picks.h);
  assert.equal(room.picks.p,undefined);
  assert.throws(()=>applyAction(room,{type:"pick",id:"p",topic:"Свой вопрос",custom:true}),/отключил/);
  room=applyAction(room,{type:"pick",id:"p",topic:room.offers.p[0]});
  assert.equal(applyAction(room,{type:"begin",id:"h",roundCount:2,uniqueRoundCount:0}).rounds.length,2);
  room=applyAction(room,{type:"setAllowCustomTopics",id:"h",allow:true});
  assert.equal(room.allowCustomTopics,true);
});
test("selected topics take priority over random fillers in childhood",()=>{
  const picks={a:"Своя тема",b:CHILDHOOD_TOPICS[0],c:CHILDHOOD_TOPICS[1]};
  const rounds=buildRounds(picks,4,()=>0.37,0,new Set(["a"]),"childhood");
  assert.equal(rounds[0].topic,picks.a);
  assert.ok(Object.values(picks).every(t=>rounds.some(r=>r.topic===t)));
  assert.equal(rounds.length,4);
  assert.equal(new Set(rounds.map(r=>r.topic)).size,4);
});

test("host selects a whole group directly; each player gets one point and map is updated",()=>{
 let room=createRoom({id:"a",name:"A"});
 for(const id of ["b","c"])room=applyAction(room,{type:"join",player:{id,name:id}});
 room={...room,stage:"round",phasePlan:1,rounds:[{topic:"Любимое блюдо",mode:"match"}]};
 room=applyAction(room,{type:"submit",id:"a",roundIndex:0,answers:["Борщ","Свекольник","Хлеб"]});
 room=applyAction(room,{type:"submit",id:"b",roundIndex:0,answers:["Красный суп","Чай","Сыр"]});
 room=applyAction(room,{type:"submit",id:"c",roundIndex:0,answers:["Свекольный суп","Кофе","Каша"]});
 const action={type:"groupAnswers" as const,id:"a",roundIndex:0,selected:[{playerId:"a",answerIndex:0},{playerId:"a",answerIndex:1},{playerId:"b",answerIndex:0},{playerId:"c",answerIndex:0}]};
 assert.equal(applyAction(room,{...action,id:"b"}),room);
 assert.equal(applyAction(room,{...action,roundIndex:1}),room);
 assert.throws(()=>applyAction(room,{...action,selected:action.selected.slice(0,2)}),/двух игроков/);
 const initial=room.totals;
 room=applyAction(room,action);
 assert.deepEqual(room.totals,{a:1,b:1,c:1});
 assert.deepEqual(room.matchConnections![0].a,room.matchConnections![0].b);
 assert.deepEqual(room.matchConnections![0].b,room.matchConnections![0].c);
 room=applyAction(room,action);
 assert.deepEqual(room.totals,{a:1,b:1,c:1});
 room=applyAction(room,{type:"resetMerges",id:"a",roundIndex:0});
 assert.deepEqual(room.totals,initial);
});
test("grouping during unique rounds removes points for equivalent answers",()=>{
 let room=createRoom({id:"a",name:"A"});
 room=applyAction(room,{type:"join",player:{id:"b",name:"B"}});
 room={...room,stage:"round",phasePlan:1,rounds:[{topic:"Любимое блюдо",mode:"unique"}]};
 room=applyAction(room,{type:"submit",id:"a",roundIndex:0,answers:["Борщ","Хлеб","Чай"]});
 room=applyAction(room,{type:"submit",id:"b",roundIndex:0,answers:["Красный суп","Каша","Кофе"]});
 room=applyAction(room,{type:"groupAnswers",id:"a",roundIndex:0,selected:[{playerId:"a",answerIndex:0},{playerId:"b",answerIndex:0}]});
 assert.deepEqual(room.totals,{a:2,b:2});
});

test("host can remove an abandoned player and start with the remaining ready participants",()=>{
 let room=createRoom({id:"h",name:"Host"},()=>0.4);
 for(const id of ["a","b"])room=applyAction(room,{type:"join",player:{id,name:id}},()=>0.4);
 for(const id of ["h","a"])room=applyAction(room,{type:"pick",id,topic:room.offers[id][0]});
 assert.throws(()=>applyAction(room,{type:"begin",id:"h"}),/каждый/);
 assert.throws(()=>applyAction(room,{type:"removePlayer",id:"a",playerId:"b"}),/ведущий/);
 assert.throws(()=>applyAction(room,{type:"removePlayer",id:"h",playerId:"h"}),/нельзя/);
 const kept=room.picks;
 room=applyAction(room,{type:"removePlayer",id:"h",playerId:"b"});
 assert.deepEqual(room.players.map(p=>p.id),["h","a"]);
 assert.deepEqual(room.picks,kept);
 assert.equal(room.offers.b,undefined);
 assert.equal(room.totals.b,undefined);
 assert.equal(applyAction(room,{type:"removePlayer",id:"h",playerId:"b"}),room);
 room=applyAction(room,{type:"begin",id:"h"});
 assert.equal(room.stage,"round");
 assert.throws(()=>applyAction(room,{type:"removePlayer",id:"h",playerId:"a"}),/лобби/);
});
test("removing a ready participant removes their own nomination and allows explicit rejoin",()=>{
 let room=createRoom({id:"h",name:"Host"});
 room=applyAction(room,{type:"join",player:{id:"a",name:"A"}});
 room=applyAction(room,{type:"pick",id:"a",topic:"Собственная тема ушедшего",custom:true});
 room=applyAction(room,{type:"removePlayer",id:"h",playerId:"a"});
 assert.equal(room.picks.a,undefined);
 assert.equal(room.customPicks?.a,undefined);
 assert.throws(()=>applyAction(room,{type:"pick",id:"a",topic:"Ещё тема",custom:true}),/не в этой комнате/);
 room=applyAction(room,{type:"join",player:{id:"a",name:"A"}});
 assert.equal(room.players.length,2);
 assert.equal(room.offers.a.length,3);
 assert.equal(room.picks.a,undefined);
});

test("late join waits one round, does not block current results, and plays the next round",()=>{
 let room=createRoom({id:"h",name:"Host"});
 room=applyAction(room,{type:"join",player:{id:"a",name:"A"}});
 for(const id of ["h","a"])room=applyAction(room,{type:"pick",id,topic:room.offers[id][0]});
 room=applyAction(room,{type:"begin",id:"h",roundCount:3,uniqueRoundCount:0});
 const rounds=room.rounds;
 room=applyAction(room,{type:"submit",id:"h",roundIndex:0,answers:["Чай","Суп","Сыр"]});
 room=applyAction(room,{type:"join",player:{id:"b",name:"B"}});
 assert.equal(room.players.find(p=>p.id==="b")?.startRound,1);
 assert.equal(room.picks.b,undefined);
 assert.equal(room.offers.b,undefined);
 assert.equal(room.totals.b,0);
 assert.equal(room.rounds,rounds);
 assert.throws(()=>applyAction(room,{type:"submit",id:"b",roundIndex:0,answers:["Чай","Суп","Сыр"]}),/следующего раунда/);
 room=applyAction(room,{type:"submit",id:"a",roundIndex:0,answers:["Чай","Кофе","Хлеб"]});
 assert.equal(room.stage,"results");
 assert.equal(room.results.b,undefined);
 assert.equal(room.matchConnections?.[0].b,undefined);
 room=applyAction(room,{type:"join",player:{id:"c",name:"C"}});
 room=applyAction(room,{type:"next",id:"h"});
 assert.equal(room.roundIndex,1);
 for(const id of ["h","a","b"])room=applyAction(room,{type:"submit",id,roundIndex:1,answers:["Чай","Суп","Сыр"]});
 assert.equal(room.stage,"round");
 room=applyAction(room,{type:"submit",id:"c",roundIndex:1,answers:["Чай","Суп","Сыр"]});
 assert.equal(room.stage,"results");
 assert.equal(room.results.b.points,3);
 assert.equal(room.results.c.points,3);
 assert.equal(applyAction(room,{type:"join",player:{id:"b",name:"B"}}),room);
});
test("joining during intermission starts in the first unique round; no new entry on final round",()=>{
 let room=createRoom({id:"h",name:"Host"});
 room={...room,players:[...room.players,{id:"a",name:"A"}],stage:"midpoint",phasePlan:1,
 rounds:[{topic:"Первый",mode:"match"},{topic:"Фрукты",mode:"unique"}]};
 room=applyAction(room,{type:"join",player:{id:"b",name:"B"}});
 assert.equal(room.players.find(p=>p.id==="b")?.startRound,1);
 room=applyAction(room,{type:"resume",id:"h"});
 assert.equal(room.roundIndex,1);
 assert.throws(()=>applyAction(room,{type:"join",player:{id:"c",name:"C"}}),/Следующих раундов нет/);
 room=applyAction(room,{type:"submit",id:"b",roundIndex:1,answers:["Яблоко","Груша","Слива"]});
 assert.ok(room.submissions.b);
 assert.equal(applyAction(room,{type:"join",player:{id:"b",name:"B"}}),room);
 assert.throws(()=>applyAction({...room,stage:"finished"},{type:"join",player:{id:"c",name:"C"}}),/Следующих раундов нет/);
});

test("childhood uniqueness has exactly thirty independent approved topics and open answers",()=>{
 assert.equal(CHILDHOOD_UNIQUE_TOPICS.length,30);
 assert.equal(new Set(CHILDHOOD_UNIQUE_TOPICS).size,30);
 assert.ok(CHILDHOOD_UNIQUE_TOPICS.every(t=>!(CHILDHOOD_TOPICS as readonly string[]).includes(t)));
 assert.equal(childhoodCuratedAnswer("Детские журналы","Мурзилка"),"мурзилка");
 assert.equal(childhoodCuratedAnswer("Герои детских книг","Незнайка"),"незнайка");
 assert.equal(childhoodCuratedAnswer("Герои детских фильмов","Электроник"),"электроник");
 assert.equal(childhoodCuratedAnswer("Детские журналы","все"),null);
 const own=Object.fromEntries(Array.from({length:30},(_,i)=>["p"+i,"Моя тема "+i]));
 const rounds=buildRounds(own,20,()=>0.37,10,new Set(Object.keys(own)),"childhood");
 assert.equal(rounds.filter(r=>r.mode==="match").length,30);
 assert.equal(rounds.filter(r=>r.mode==="unique").length,10);
 assert.ok(rounds.filter(r=>r.mode==="unique").every(r=>(CHILDHOOD_UNIQUE_TOPICS as readonly string[]).includes(r.topic)));
});

test("archive captures finalized scores for every round and survives advancing",()=>{
 let room=createRoom({id:"h",name:"Host"});
 room=applyAction(room,{type:"join",player:{id:"a",name:"A"}});
 room={...room,stage:"round",phasePlan:1,rounds:[{topic:"Первый",mode:"match"},{topic:"Второй",mode:"match"}]};
 for(const id of ["h","a"])room=applyAction(room,{type:"submit",id,roundIndex:0,answers:["Чай","Суп","Сыр"]});
 assert.equal(room.roundHistory?.[0].results.h.points,3);
 room=applyAction(room,{type:"point",id:"h",roundIndex:0,playerId:"h",answerIndex:0,award:false});
 assert.equal(room.roundHistory?.[0].results.h.points,2);
 room=applyAction(room,{type:"next",id:"h"});
 assert.deepEqual(room.results,{});
 assert.equal(room.roundHistory?.[0].results.h.points,2);
 for(const id of ["h","a"])room=applyAction(room,{type:"submit",id,roundIndex:1,answers:["Чай","Суп","Сыр"]});
 room=applyAction(room,{type:"next",id:"h"});
 assert.equal(room.stage,"finished");
 assert.equal(room.roundHistory?.[1].results.a.points,3);
 assert.equal(room.totals.h,5);
});

test("joining chocolate candy to one existing candy joins every player in that category",()=>{
 let room=createRoom({id:"a",name:"A"});
 for(const id of ["b","c","d"])room=applyAction(room,{type:"join",player:{id,name:id}});
 room={...room,stage:"round",phasePlan:1,rounds:[{topic:"Любимые сладости детства",mode:"match"}]};
 const answers={a:["Конфета","Халва","Пастила"],b:["конфета","Мармелад","Ирис"],c:["Шоколадная конфета","Шоколадная конфета с орехом","Мёд"],d:["шоколадная конфета","Зефир","Леденец"]};
 for(const [id,values] of Object.entries(answers))room=applyAction(room,{type:"submit",id,roundIndex:0,answers:values});
 room=applyAction(room,{type:"point",id:"a",roundIndex:0,playerId:"b",answerIndex:0,award:false});
 const group={type:"groupAnswers" as const,id:"a",roundIndex:0,selected:[{playerId:"a",answerIndex:0},{playerId:"c",answerIndex:0},{playerId:"c",answerIndex:1}]};
 room=applyAction(room,group);
 assert.deepEqual(room.totals,{a:1,b:1,c:1,d:1});
 assert.deepEqual(room.matchConnections?.[0].a,room.matchConnections?.[0].b);
 assert.deepEqual(room.matchConnections?.[0].b,room.matchConnections?.[0].c);
 assert.deepEqual(room.matchConnections?.[0].c,room.matchConnections?.[0].d);
 assert.equal(room.answerCategories?.a[0],room.answerCategories?.c[1]);
 assert.equal(room.answerCategories?.a[0],room.answerCategories?.d[0]);
 assert.deepEqual(room.roundHistory?.[0].categories,room.answerCategories);
 room=applyAction(room,{type:"point",id:"a",roundIndex:0,playerId:"c",answerIndex:1,award:true});
 assert.equal(room.results.c.points,1);
 assert.equal(room.results.c.earned[1],true);
 room=applyAction(room,group);
 assert.deepEqual(room.totals,{a:1,b:1,c:1,d:1});
});
test("legacy pair award attaches to an entire existing category and clears stale overrides",()=>{
 let room=createRoom({id:"a",name:"A"});
 for(const id of ["b","c"])room=applyAction(room,{type:"join",player:{id,name:id}});
 room={...room,stage:"round",phasePlan:1,rounds:[{topic:"Любимые сладости детства",mode:"match"}]};
 for(const [id,answers] of Object.entries({a:["Конфета","Халва","Пастила"],b:["конфета","Мармелад","Ирис"],c:["Шоколадная конфета","Шоколад","Мёд"]}))room=applyAction(room,{type:"submit",id,roundIndex:0,answers});
 room=applyAction(room,{type:"point",id:"a",roundIndex:0,playerId:"b",answerIndex:0,award:false});
 room=applyAction(room,{type:"point",id:"a",roundIndex:0,playerId:"c",answerIndex:0,award:true,partner:{playerId:"a",answerIndex:0}});
 assert.deepEqual(room.totals,{a:1,b:1,c:1});
 assert.deepEqual(room.matchConnections?.[0].a,room.matchConnections?.[0].b);
 assert.deepEqual(room.matchConnections?.[0].b,room.matchConnections?.[0].c);
});
