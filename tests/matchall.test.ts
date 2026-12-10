import test from "node:test";
import assert from "node:assert/strict";
import {createRoom,applyAction,scoreRound,cleanAnswers} from "../lib/matchall";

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
  assert.ok(room.rounds.every((r,i)=>i===0||r.mode!==room.rounds[i-1].mode));
  assert.ok(room.rounds.every(r=>picks.includes(r.topic)));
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
  const stale=applyAction(room,{type:"submit",id:"h",roundIndex:0,answers:["Чай","Суп","Сыр"]});
  assert.equal(stale,room);
  room=applyAction(room,{type:"submit",id:"h",roundIndex:1,answers:["Чай","Суп","Сыр"]});
  room=applyAction(room,{type:"submit",id:"p",roundIndex:1,answers:["чай","Кофе","Борщ"]});
  assert.deepEqual(room.totals,{h:3,p:3});
  room=applyAction(room,{type:"next",id:"h"});
  assert.equal(room.stage,"finished");
  assert.equal(applyAction(room,{type:"next",id:"h"}),room);
});

test("work wording is equivalent only in context and not opposite to none",()=>{
 const answers={a:["вся","электрик","почтальон"],b:["любая","ткач","шахтер"],c:["каждая","инженер","врач"],d:["никакая","дворник","садовник"]};
 const topic="Работа, которую не хочется делать";
 assert.deepEqual(scoreRound(answers,"match",topic).a.earned,[true,false,false]);
 assert.deepEqual(scoreRound(answers,"unique",topic).b.earned,[false,true,true]);
 assert.equal(scoreRound(answers,"match",topic).d.points,0);
 assert.equal(scoreRound(answers,"match","Любимый фильм").a.points,0);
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
