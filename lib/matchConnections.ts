export type MatchConnectionPlayer = {id:string;name:string};
export type MatchConnectionRound = Readonly<Record<string, readonly string[]>>;
export type MatchPair = Readonly<{firstId:string;secondId:string;count:number}>;

// Keys have already been resolved with the scoring round's own topic and host merges.
export function collectMatchPairs(players:readonly MatchConnectionPlayer[], rounds:readonly MatchConnectionRound[]):MatchPair[] {
  const playerIds=[...new Set(players.map(player=>player.id))];
  const pairs:MatchPair[]=[];
  for(let i=0;i<playerIds.length;i++){
    const firstId=playerIds[i];
    for(let j=i+1;j<playerIds.length;j++){
      const secondId=playerIds[j];
      let count=0,sharedRounds=0;
      for(const round of rounds){
        const first=Object.prototype.hasOwnProperty.call(round,firstId)?round[firstId]:undefined;
        const second=Object.prototype.hasOwnProperty.call(round,secondId)?round[secondId]:undefined;
        if(!first?.length||!second?.length)continue;
        sharedRounds++;
        const secondKeys=new Set(second);
        for(const key of new Set(first)){
          if(key&&secondKeys.has(key))count++;
        }
      }
      if(sharedRounds)pairs.push({firstId,secondId,count});
    }
  }
  return pairs.sort((a,b)=>b.count-a.count);
}

export function connectionsFor(pairs:readonly MatchPair[], playerId:string) {
  return pairs.flatMap(({firstId,secondId,count})=>firstId===playerId?[{id:secondId,count}]:
    secondId===playerId?[{id:firstId,count}]:[]).sort((a,b)=>b.count-a.count);
}

