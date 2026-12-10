import test from "node:test";
import assert from "node:assert/strict";
import {collectMatchPairs,connectionsFor} from "../lib/matchConnections";

const players=[{id:"a",name:"Аня"},{id:"b",name:"Боря"},{id:"c",name:"Вера"},{id:"d",name:"Дима"}];
test("equal canonical keys count once per pair per round, but never across rounds",()=>{
 const pairs=collectMatchPairs(players,[
   {a:["1","1","2"],b:["1","1","3"],c:["9"],outside:["1","2","3"]},
   {a:["3","4"],b:["3"],c:["2","3"]},
 ]);
 assert.deepEqual(pairs,[
  {firstId:"a",secondId:"b",count:2},
  {firstId:"a",secondId:"c",count:1},
  {firstId:"b",secondId:"c",count:1},
 ]);
 assert.deepEqual(connectionsFor(pairs,"c"),[{id:"a",count:1},{id:"b",count:1}]);
 assert.deepEqual(connectionsFor(pairs,"d"),[]);
});
test("only shared answered rounds can yield zero; no co-participation is not comparable",()=>{
 assert.deepEqual(collectMatchPairs(players,[{a:["1"]},{b:["1"]},{a:["1"],b:["2"],c:[]}]),[{firstId:"a",secondId:"b",count:0}]);
 assert.deepEqual(collectMatchPairs(players,[{a:["1"]},{b:["1"]},{c:[]}]),[]);
});
test("a full room preserves all 435 tied pairs without a self-pair",()=>{
 const full=Array.from({length:30},(_,i)=>({id:String(i),name:"Игрок "+i}));
 const pairs=collectMatchPairs(full,[Object.fromEntries(full.map(p=>[p.id,["x","y","z"]]))]);
 assert.equal(pairs.length,435);
 assert.ok(pairs.every(p=>p.count===3&&p.firstId!==p.secondId));
 assert.equal(connectionsFor(pairs,"1").length,29);
});

