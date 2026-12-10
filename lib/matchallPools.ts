import {meaningKey,surface} from "./matchallMeaning";

const months="январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь".split(" ");
const weekday="понедельник|monday;вторник|tuesday;среда|среду|wednesday;четверг|thursday;пятница|пятницу|friday;суббота|субботу|saturday;воскресенье|sunday";
const rainbow="красный|красная|red;оранжевый|оранжевая|orange;жёлтый|жёлтая|yellow;зелёный|зелёная|green;голубой|голубая|light blue|cyan;синий|синяя|blue|indigo;фиолетовый|фиолетовая|purple|violet";
const zodiac="овен|aries;телец|taurus;близнецы|gemini;рак|cancer;лев|leo;дева|virgo;весы|libra;скорпион|scorpio;стрелец|sagittarius;козерог|capricorn;водолей|aquarius;рыбы|pisces";
const planets="меркурий|mercury;венера|venus;земля|earth;марс|mars;юпитер|jupiter;сатурн|saturn;уран|uranus;нептун|neptune";
const notes="до|c;ре|d;ми|e;фа|f;соль|g;ля|a;си|b|h";
const directions="север|с|n|north;северо восток|св|ne|northeast;восток|в|e|east;юго восток|юв|se|southeast;юг|ю|s|south;юго запад|юз|sw|southwest;запад|з|w|west;северо запад|сз|nw|northwest";
const chess="пешка|пешку|pawn;конь|коня|knight;слон|слона|офицер|bishop;ладья|ладью|тура|rook;ферзь|королева|королеву|queen;король|короля|king";
const cards="двойка|два|2;тройка|три|3;четвёрка|четыре|4;пятёрка|пять|5;шестёрка|шесть|6;семёрка|семь|7;восьмёрка|восемь|8;девятка|девять|9;десятка|десять|10;валет|jack|j;дама|queen|q;король|king|k;туз|ace";
const continents="евразия|eurasia;африка|africa;северная америка|north america;южная америка|south america;австралия|australia;антарктида|antarctica";
const vowels="а;е;ё;и;о;у;ы;э;ю;я";
const roman="i|1|и;v|5;х|x|10;l|50;c|с|100;d|500;m|м|1000";
const heights="1|1 этаж|первый;2|2 этаж|второй;3|3 этаж|третий;4|4 этаж|четвёртый;5|5 этаж|пятый;6|6 этаж|шестой;7|7 этаж|седьмой;8|8 этаж|восьмой;9|9 этаж|девятый";
const cars="тойота|toyota;фольксваген|volkswagen|vw|фольц;бмв|bmw;мерседес|mercedes|mercedes benz|мерседес бенц;ауди|audi;шкода|skoda;рено|renault;пежо|peugeot;ситроен|citroen;вольво|volvo;хонда|honda;хендай|хендэ|хюндай|hyundai;киа|kia;мазда|mazda;ниссан|nissan;митсубиси|mitsubishi;сузуки|suzuki;ford|форд;лада|ваз|lada;порше|porsche";
const countries="россия|рф|российская федерация|russia|russian federation;сша|usa|us|америка|united states|соединенные штаты америки;великобритания|соединенное королевство|uk|united kingdom;чехия|чешская республика|czechia|czech republic;южная корея|республика корея|south korea|korea republic of;оаэ|uae|объединенные арабские эмираты|united arab emirates;турция|turkey|türkiye;нидерланды|голландия|netherlands|holland;китай|кнр|china;новая зеландия|new zealand;германия|германию|фрг|germany;греция|грецию|greece;испания|испанию|spain;италия|италию|italy;япония|японию|japan;грузия|грузию|georgia;франция|францию|france;словения|словению|slovenia;австрия|австрию|austria";

type Rule={topic:string;kind:"month"|"vowel"|"exact"|"car"|"country";keys?:string};
const rules:Rule[]=[
  {topic:"Месяцы, в которые лучше брать отпуск",kind:"month"},
  {topic:"Дни недели, подходящие для вечеринки",kind:"exact",keys:weekday},
  {topic:"Цвета радуги для оформления праздника",kind:"exact",keys:rainbow},
  {topic:"Знаки западного зодиака",kind:"exact",keys:zodiac},
  {topic:"Планеты Солнечной системы",kind:"exact",keys:planets},
  {topic:"Названия нот без диезов и бемолей",kind:"exact",keys:notes},
  {topic:"Стороны света, включая промежуточные",kind:"exact",keys:directions},
  {topic:"Шахматные фигуры, включая пешку",kind:"exact",keys:chess},
  {topic:"Достоинства карт стандартной колоды (без мастей)",kind:"exact",keys:cards},
  {topic:"Материки для большого путешествия",kind:"exact",keys:continents},
  {topic:"Гласные буквы русского алфавита",kind:"vowel",keys:vowels},
  {topic:"Основные знаки римской записи чисел",kind:"exact",keys:roman},
  {topic:"На каком этаже девятиэтажки ты бы жил?",kind:"exact",keys:heights},
  {topic:"Страны, куда хочется в отпуск",kind:"country",keys:countries},
  {topic:"Марки автомобилей для дальнего путешествия",kind:"car",keys:cars},
];

export const UNIQUE_TOPICS=rules.map(r=>r.topic);
const ruleMap=new Map(rules.map(r=>[r.topic,r]));
const aliasCache=new Map<string,Map<string,string>>();
function aliasMap(rule:Rule){
 let lookup=aliasCache.get(rule.topic);
 if(!lookup){
   lookup=new Map();
   for(const set of (rule.keys??"").split(";")){
     const variants=set.split("|").map(s=>rule.kind==="vowel"?s.normalize("NFC"):surface(s));
     for(const v of variants)lookup.set(v,variants[0]);
   }
   if(rule.kind==="country"){
     const ru=new Intl.DisplayNames("ru",{type:"region",fallback:"none"});
     const en=new Intl.DisplayNames("en",{type:"region",fallback:"none"});
     for(let i=65;i<=90;i++)for(let j=65;j<=90;j++){
       const code=String.fromCharCode(i,j), r=ru.of(code), e=en.of(code);
       if(!r||!e)continue;
       const name=lookup.get(surface(r))??lookup.get(surface(e))??surface(r);
       if(!lookup.has(surface(r)))lookup.set(surface(r),name);
       if(!lookup.has(surface(e)))lookup.set(surface(e),name);
     }
   }
   aliasCache.set(rule.topic,lookup);
 }
 return lookup;
}
/** Private recognition rules, not a list displayed to players. Rare real countries and brands remain open to host review. */
export function curatedAnswer(topic:string, raw:string):string|null {
 const rule=ruleMap.get(topic);
 if(!rule)return raw;
 const key=surface(raw);
 if(!key||meaningKey(topic,raw)==="quantifier:all")return null;
 if(rule.kind==="month"){
   const mark=meaningKey("месяц",raw);
   return mark.startsWith("month:")?months[Number(mark.slice(6))]??null:null;
 }
 if(rule.kind==="vowel"){
   const letter=aliasMap(rule).get(raw.trim().toLowerCase().normalize("NFC"));
   return letter?"буква "+letter.codePointAt(0):null;
 }
 return aliasMap(rule).get(key)??(rule.kind==="country"||rule.kind==="car"?key:null);
}
