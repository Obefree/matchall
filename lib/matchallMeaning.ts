// Category-aware, offline equivalences. Keep different works and installments separate.
type AliasRow=[string,string,string?];
const WORKS:AliasRow[]=[
 ["lotr","властелин колец|the lord of the rings|lord of the rings|вк|lotr","толкин|толкиен|толкина|толкиена|tolkien|j r r tolkien|дж р р толкин|джон толкин"],
 ["fellowship","братство кольца|властелин колец братство кольца|the fellowship of the ring|the lord of the rings the fellowship of the ring|lord of the rings fellowship of the ring","толкин|толкиен|толкина|tolkien"],
 ["twotowers","две крепости|две башни|властелин колец две крепости|the two towers|lord of the rings the two towers","толкин|толкиен|толкина|tolkien"],
 ["returnking","возвращение короля|властелин колец возвращение короля|the return of the king|lord of the rings the return of the king","толкин|толкиен|толкина|tolkien"],
 ["hobbit","хоббит|хоббит или туда и обратно|туда и обратно|the hobbit|hobbit|the hobbit or there and back again","толкин|толкиен|толкина|tolkien|j r r tolkien"],
 ["dune","дюна|dune","герберт|герберта|фрэнк герберт|френк герберт|фрэнка герберта|frank herbert"],
 ["dune2","дюна 2|дюна часть вторая|дюна часть 2|dune part two|dune part 2"],
 ["potter","гарри поттер|harry potter|гп","роулинг|джоан роулинг|дж к роулинг|rowling|j k rowling"],
 ["potter1","гарри поттер и философский камень|гарри поттер философский камень|философский камень|harry potter and the philosopher s stone|harry potter and the sorcerer s stone|harry potter and the philosophers stone|harry potter and the sorcerers stone","роулинг|джоан роулинг|rowling|j k rowling"],
 ["potter2","гарри поттер и тайная комната|гарри поттер тайная комната|тайная комната|harry potter and the chamber of secrets","роулинг|джоан роулинг|rowling|j k rowling"],
 ["littleprince","маленький принц|le petit prince|the little prince|little prince","экзюпери|сент экзюпери|антуан де сент экзюпери|saint exupery|antoine de saint exupery"],
 ["master","мастер и маргарита|мастер маргарита|the master and margarita|master and margarita","булгаков|булгакова|михаил булгаков|bulgakov|mikhail bulgakov"],
 ["crime","преступление и наказание|преступление наказание|crime and punishment","достоевский|достоевского|федор достоевский|dostoevsky|dostoyevsky"],
 ["idiot","идиот|the idiot","достоевский|достоевского|федор достоевский|dostoevsky|dostoyevsky"],
 ["karamazov","братья карамазовы|the brothers karamazov|brothers karamazov","достоевский|достоевского|dostoevsky|dostoyevsky"],
 ["warpeace","война и мир|война мир|war and peace","толстой|толстого|лев толстой|л н толстой|tolstoy|leo tolstoy"],
 ["anna","анна каренина|anna karenina","толстой|толстого|лев толстой|tolstoy|leo tolstoy"],
 ["1984","1984|роман 1984|nineteen eighty four","оруэлл|оруэлла|джордж оруэлл|orwell|george orwell"],
 ["animalfarm","скотный двор|скотоферма|ферма животных|animal farm","оруэлл|оруэлла|джордж оруэлл|orwell|george orwell"],
 ["brave","о дивный новый мир|дивный новый мир|brave new world","хаксли|олдос хаксли|huxley|aldous huxley"],
 ["fahrenheit","451 градус по фаренгейту|451 по фаренгейту|фаренгейт 451|fahrenheit 451","брэдбери|брэдбери рэй|рэй брэдбери|рей бредбери|bradbury|ray bradbury"],
 ["mockingbird","убить пересмешника|to kill a mockingbird","харпер ли|harper lee"],
 ["pride","гордость и предубеждение|pride and prejudice","джейн остин|остин|jane austen|austen"],
 ["gatsby","великий гэтсби|великий гэтсби фицджеральда|the great gatsby|great gatsby","фицджеральд|фицджеральда|фрэнсис скотт фицджеральд|fitzgerald|f scott fitzgerald"],
 ["sherlock","шерлок холмс|приключения шерлока холмса|the adventures of sherlock holmes|sherlock holmes","конан дойл|артур конан дойл|arthur conan doyle|conan doyle"],
 ["onehundred","сто лет одиночества|100 лет одиночества|one hundred years of solitude|cien anos de soledad","маркес|гарсиа маркес|gabriel garcia marquez|garcia marquez"],
 ["monte","граф монте кристо|the count of monte cristo|count of monte cristo","дюма|александр дюма|dumas|alexandre dumas"],
 ["musketeers","три мушкетера|3 мушкетера|the three musketeers|three musketeers","дюма|александр дюма|dumas|alexandre dumas"],
 ["donquixote","дон кихот|дон кихот ламанчский|don quixote|don quijote","сервантес|мигель де сервантес|cervantes"],
 ["alchemist","алхимик|the alchemist|o alquimista","коэльо|пауло коэльо|coelho|paulo coelho"],
 ["cuckoo","пролетая над гнездом кукушки|над кукушкиным гнездом|one flew over the cuckoo s nest","кен кизи|кизи|ken kesey"],
 ["shawshank","побег из шоушенка|the shawshank redemption|shawshank redemption","стивен кинг|кинг|stephen king"],
 ["littlewomen","маленькие женщины|little women","луиза мэй олкотт|louisa may alcott"],
 ["alice","алиса в стране чудес|приключения алисы в стране чудес|alice in wonderland|alice s adventures in wonderland","льюис кэрролл|кэрролл|lewis carroll"],
 ["greenmile","зеленая миля|the green mile|green mile","стивен кинг|кинг|stephen king"],
 ["it","оно|it","стивен кинг|кинг|stephen king"],
 ["hitch","автостопом по галактике|путеводитель автостопщика по галактике|the hitchhiker s guide to the galaxy","дуглас адамс|адамс|douglas adams"],
 ["solaris","солярис|solaris","лем|станислав лем|stanislaw lem"],
 ["roadside","пикник на обочине|roadside picnic","стругацкие|стругацких|братья стругацкие|strugatsky"],
 ["hardgod","трудно быть богом|hard to be a god","стругацкие|стругацких|братья стругацкие|strugatsky"],
 ["matrix","матрица|the matrix|matrix"],
 ["matrix2","матрица перезагрузка|the matrix reloaded|matrix reloaded|матрица 2"],
 ["interstellar","интерстеллар|interstellar"],
 ["inception","начало|inception"],
 ["fightclub","бойцовский клуб|fight club","паланик|чак паланик|chuck palahniuk"],
 ["pulpfiction","криминальное чтиво|pulp fiction"],
 ["godfather","крестный отец|the godfather|godfather"],
 ["godfather2","крестный отец 2|крестный отец часть 2|the godfather part ii|the godfather part 2"],
 ["backfuture","назад в будущее|back to the future"],
 ["starwars","звездные войны|star wars"],
 ["starwars4","новая надежда|звездные войны новая надежда|звездные войны эпизод 4|star wars episode iv a new hope"],
 ["avatar","аватар|avatar"],
 ["avatar2","аватар путь воды|аватар 2|avatar the way of water|avatar 2"],
 ["terminator","терминатор|the terminator|terminator"],
 ["terminator2","терминатор 2|терминатор 2 судный день|terminator 2 judgment day|t2"],
 ["friends","друзья|friends"],
 ["office","офис|the office"],
 ["bb","во все тяжкие|breaking bad"],
 ["got","игра престолов|game of thrones"],
 ["stranger","очень странные дела|stranger things"],
 ["spirited","унесенные призраками|spirited away"],
 ["totoro","мой сосед тоторо|my neighbor totoro|my neighbour totoro"],
 ["lionking","король лев|the lion king|lion king"],
 ["shrek","шрек|shrek"],
];
const GROUPS:Array<[RegExp,string[]]>=[
 [/работ|професс|заняти|хобби|школьн/u,[
  "вся|любая|каждая|все|всё|любое|любые|каждое|каждые|все виды|все варианты|без исключения|абсолютно все|какая угодно|какой угодно|какое угодно|вся работа|любая работа|каждая работа|все работы|любые работы|любая профессия|каждая профессия|все профессии|все варианты работы|работа вообще|работа в принципе|всякую работу|любую работу|каждую работу|all|any|every|all work|any job|every job|any kind of work|any work",
  "никакая|никакое|ничего|ничто|ни одна|никакая работа|ни одна работа|нет такой|нет таких|none|no job",
  "программист|айтишник|разработчик программ|software developer|programmer",
  "учитель|школьный преподаватель|teacher",
  "уборщик|уборщица|работа уборщиком|работа уборщицей|уборка помещений|cleaner"
 ]],
 [/месяц/u,[
  "январь|января|январе|january|jan","февраль|февраля|феврале|february|feb","март|марта|марте|march|mar",
  "апрель|апреля|апреле|april|apr","май|мая|мае|may","июнь|июня|июне|june|jun",
  "июль|июля|июле|july|jul","август|августа|августе|august|aug","сентябрь|сентября|сентябре|september|sept|sep",
  "октябрь|октября|октябре|october|oct","ноябрь|ноября|ноябре|november|nov","декабрь|декабря|декабре|december|dec"
 ]],
 [/напит|сладост|десерт|блюд|завтрак|салат|пицц|фрукт|овощ|паник|пикник|кухн|морожен|соус/u,[
  "картошка|картофель|potato|potatoes","помидор|помидоры|томат|томаты|tomato|tomatoes","клубника|strawberry|strawberries",
  "борщ|borscht|borsch","пельмени|pelmeni","шоколад|chocolate","сахарная вата|cotton candy|candy floss",
  "кофе|coffee","чай|tea","кола|кока кола|coca cola|кока-кола","сливочное мороженое|пломбир",
  "яичница глазунья|глазунья|яичница-глазунья|sunny side up eggs","сок из апельсинов|апельсиновый сок|orange juice"
 ]],
 [/вин[оа]|виноград/u,[
  "каберне совиньон|каберне савиньон|cabernet sauvignon","совиньон блан|sauvignon blanc","шардоне|chardonnay",
  "пино нуар|pinot noir","пино гри|пино гриджо|pinot gris|pinot grigio","мерло|merlot","мальбек|malbec",
  "рислинг|riesling","сира|шираз|syrah|shiraz","просекко|prosecco","саперави|saperavi","ркацители|rkatsiteli"
 ]],
 [/цвет|красн/u,["фиолетовый|лиловый|purple","белый|white","черный|black","красный|red","синий|blue","зеленый|green","желтый|yellow","розовый|pink"]],
 [/животн|морск/u,["собака|пес|песик|dog","кошка|кот|котик|cat","косатка|orca|killer whale","акула|shark","дельфин|dolphin","панда|большая панда|giant panda","красная панда|малая панда|red panda"]],
 [/город|отпуск|стран|поездк/u,["санкт петербург|санкт-петербург|питер|спб|st petersburg|saint petersburg","нью йорк|new york|new york city|nyc","москва|moscow","любляна|ljubljana","словения|slovenia","великобритания|соединенное королевство|united kingdom|uk","сша|соединенные штаты америки|америка|usa|united states|united states of america"]],
 [/спорт/u,["футбол|soccer|association football","настольный теннис|пинг понг|ping pong|table tennis","волейбол|volleyball","баскетбол|basketball","хоккей с шайбой|ice hockey"]],
 [/праздник/u,["новый год|new year|new year s day","рождество|christmas|xmas","день рождения|д р|др|birthday","хэллоуин|halloween"]],
];
export function surface(value:string){
 return value.normalize("NFKD").toLowerCase().replace(/(\p{Script=Latin})\p{M}+/gu,"$1").replace(/\u0301/gu,"")
  .normalize("NFC").replace(/ё/g,"е").replace(/[‘’']/gu," ").replace(/[^\p{L}\p{N}\p{M}]+/gu," ").trim().replace(/\s+/gu," ");
}
const allWords=new Set("все|вся|весь|всех|любая|любой|любое|любые|каждая|каждый|каждое|каждые|всякий|всякая|без исключения|абсолютно все|какой угодно|какая угодно|какое угодно|все подряд|все до одного|all|any|every|all of them|any of them|every one".split("|"));
const monthOrdinals=[
 "первый|первого|первым","второй|второго|вторым","третий|третьего|третьим","четвертый|четвертого|четвертым",
 "пятый|пятого|пятым","шестой|шестого|шестым","седьмой|седьмого|седьмым","восьмой|восьмого|восьмым",
 "девятый|девятого|девятым","десятый|десятого|десятым","одиннадцатый|одиннадцатого|одиннадцатым","двенадцатый|двенадцатого|двенадцатым"
];
const months=GROUPS.find(([p])=>p.test("месяц"))![1].map(s=>s.split("|").map(surface));
function monthNumber(key:string) {
 const cleaned=key.replace(/^(?:месяц|month) /u,"")
   .replace(/ (?:месяц|месяца|месяце|по счету|month)(?: года| of the year)?$/u,"");
 const ordinal=cleaned.match(/^(0?[1-9]|1[0-2])(?: ?(?:й|ый|ой|ий|е|го|йго|st|nd|rd|th))?$/u);
 if(ordinal)return Number(ordinal[1])-1;
 const exact=months.findIndex((list,i)=>list.includes(cleaned)||monthOrdinals[i].split("|").includes(cleaned));
 if(exact>=0)return exact;
 if(!/^\p{L}{4,12}$/u.test(cleaned))return -1;
 const candidates=months.map((items,index)=>({index,d:Math.min(...items.filter(x=>x.length>=4).map(x=>distance(cleaned,x)))}));
 candidates.sort((a,b)=>a.d-b.d);
 const best=candidates[0];
 return best.d<=(cleaned.length>=8?2:1)&&best.d<candidates[1].d?best.index:-1;
}
function distance(a:string,b:string) {
 const dp=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i===0?j:j===0?i:0));
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
  dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+Number(a[i-1]!==b[j-1]));
  if(i>=2&&j>=2&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])dp[i][j]=Math.min(dp[i][j],dp[i-2][j-2]+1);
 }
 return dp[a.length][b.length];
}
export function meaningKey(topic:string, raw:string):string {
 const key=surface(raw), context=surface(topic);
 // These phrases quantify the options, not a particular option.
 const bare=key.replace(/ (?:месяц|месяцы|месяцев|месяца|месяц года|месяцы года|работа|работы|профессия|профессии|вариант|варианты|из них)$/u,"");
 if(allWords.has(bare))return "quantifier:all";
 if(/месяц/u.test(context)){
   const n=monthNumber(key);
   if(n>=0)return "month:"+n;
 }
 for(let i=0;i<GROUPS.length;i++){
   const [pattern,sets]=GROUPS[i]; if(!pattern.test(context))continue;
   for(let j=0;j<sets.length;j++) if(sets[j].split("|").map(surface).includes(key))return "group:"+i+":"+j;
 }
 if(/книг|фильм|кино|сериал|мульт/u.test(context)){
   const clean=key.replace(/^(?:книга|роман|фильм|сериал) /u,"").replace(/ (?:книга|роман|фильм|сериал)$/u,"");
   for(const [id,names,authors] of WORKS){
     const titles=names.split("|").map(surface);
     if(titles.includes(clean)) return "work:"+id;
     if(authors?.split("|").map(surface).some(a=>titles.some(t=>clean===a+" "+t||clean===t+" "+a||clean===t+" автор "+a)))return "work:"+id;
   }
 }
 return "text:"+(key||raw.trim().toLowerCase());
}
export type Equivalence=[string,string];
export function groupsFor(topic:string,answers:string[],merges:Equivalence[]=[]){
 const keys=new Map(answers.map(a=>[a,meaningKey(topic,a)]));
 const parents=new Map<string,string>();
 const root=(key:string):string=>parents.has(key)?root(parents.get(key)!):key;
 const join=(a:string,b:string)=>{const x=root(a),y=root(b);if(x!==y)parents.set(y,x);};
 const variants=[...new Set(answers)];
 for(let i=0;i<variants.length;i++)for(let j=i+1;j<variants.length;j++){
  const a=keys.get(variants[i])!, b=keys.get(variants[j])!;
  if(a.startsWith("text:")&&b.startsWith("text:")&&sameLongWordWithTypo(a.slice(5),b.slice(5)))join(a,b);
 }
 for(const [a,b] of merges){const x=keys.get(a),y=keys.get(b);if(x&&y)join(x,y);}
 return (a:string)=>root(keys.get(a)??meaningKey(topic,a));
}
function sameLongWordWithTypo(a:string,b:string){
 const x=a.split(" "),y=b.split(" ");
 if(x.length!==y.length||/\d/u.test(a+b))return false;
 const different=x.map((word,i)=>word===y[i]?-1:i).filter(i=>i>=0);
 if(different.length!==1)return false;
 const i=different[0], left=x[i],right=y[i];
 if(Math.min(left.length,right.length)<8||left.slice(0,3)!==right.slice(0,3)||left.slice(-2)!==right.slice(-2))return false;
 if(left.length===right.length){
   const diff=[...left].map((c,p)=>c===right[p]?-1:p).filter(p=>p>=0);
   return diff.length===1||(diff.length===2&&diff[1]===diff[0]+1&&left[diff[0]]===right[diff[1]]&&left[diff[1]]===right[diff[0]]);
 }
 if(Math.abs(left.length-right.length)!==1)return false;
 const [short,long]=left.length<right.length?[left,right]:[right,left];
 for(let k=3;k<long.length-2;k++)if(long.slice(0,k)+long.slice(k+1)===short)return true;
 return false;
}
