
"use strict";
/* ================= helpers ================= */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* blank-fill (___) prompts: feedback must show the completed sentence, never the raw blank */
window.fillBlankText=(ko,ans)=>{ko=String(ko||"");ans=String(ans||"").split(" / ")[0].trim();
 if(!ko.includes("___")||!ans)return ko;
 if(/[.!?]$/.test(ans))return ans; /* full-sentence answer (type/build): it IS the completed sentence */
 return ko.split("___").join(ans)};
window.fillBlankHTML=(ko,ans)=>{ko=String(ko||"");ans=String(ans||"").split(" / ")[0].trim();
 if(!ko.includes("___")||!ans)return esc(ko);
 if(/[.!?]$/.test(ans))return esc(ans);
 return ko.split("___").map(esc).join(`<b class="blank-fill">${esc(ans)}</b>`)};
const hasFinal=w=>{const c=w.charCodeAt(w.length-1);return c>=0xAC00&&c<=0xD7A3?((c-0xAC00)%28)!==0:false};
const rand=a=>a[Math.floor(Math.random()*a.length)];
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const reduceMotion=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const scrollToEl=(el,block)=>{if(!el)return;el.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:block||"center"})};
let srTimer=null,srClearTimer=null;
function clearAnnounce(){clearTimeout(srTimer);clearTimeout(srClearTimer);const el=$("sr");if(el)el.textContent=""}
window.__ksbClearAnnounce=clearAnnounce;
function announce(msg){
 const text=String(msg||"").replace(/\.{2,}/g,".").replace(/([.!?])\s+\./g,"$1").trim();
 clearTimeout(srTimer);clearTimeout(srClearTimer);
 if(!text){clearAnnounce();return}
 srTimer=setTimeout(()=>{const el=$("sr");if(!el)return;el.textContent="";
  setTimeout(()=>{el.textContent=text;
   /* Announcements are transient: never leave a stale sentence in the
      live region to be read on unrelated surfaces. */
   clearTimeout(srClearTimer);
   srClearTimer=setTimeout(()=>{if(el.textContent===text)el.textContent=""},5000)},30)},350)}

/* ================= Korean morphology engine ================= */
const HG={dec(ch){const c=ch.charCodeAt(0)-0xAC00;return{l:Math.floor(c/588),v:Math.floor((c%588)/28),t:c%28}},comp(l,v,t){return String.fromCharCode(0xAC00+l*588+v*28+t)}};
const lastCh=s=>s[s.length-1];
const isHangul=ch=>{const c=ch.charCodeAt(0);return c>=0xAC00&&c<=0xD7A3};
const finalOf=s=>isHangul(lastCh(s))?HG.dec(lastCh(s)).t:0;
// replace the final consonant of the last syllable
const withFinal=(s,t)=>{const d=HG.dec(lastCh(s));return s.slice(0,-1)+HG.comp(d.l,d.v,t)};
const dropFinal=s=>withFinal(s,0);
const T_RIEUL=8,T_BIEUP=17,T_SSANGSIOS=20;
// verb class: "ha" (…하), "l" (ㄹ stem), "d" (ㄷ irregular), "b" (ㅂ irregular), "reg"
const clsOf=p=>p.irr||(p.stem.endsWith("하")?"ha":finalOf(p.stem)===T_RIEUL?"l":"reg");
// stem + 아/어 (contracted), no ending. Returns {text, h} where h names the vowel that was attached
function aoForm(stem,cls){
 if(cls==="ha")return{text:stem.slice(0,-1)+"해",h:"여"};
 if(cls==="d"){const s=withFinal(stem,T_RIEUL);return{text:s+"어",h:"어"}}
 if(cls==="reu"){const prev=stem[stem.length-2],pv=HG.dec(prev).v,a=(pv===0||pv===8);return{text:stem.slice(0,-2)+withFinal(prev,T_RIEUL)+(a?"라":"러"),h:a?"아":"어"}}
 if(cls==="b"){const base=dropFinal(stem);const wa=stem==="돕"||stem==="곱";return{text:base+(wa?"와":"워"),h:wa?"와":"우 + 어"}}
 const d=HG.dec(lastCh(stem));
 if(d.t!==0){const a=(d.v===0||d.v===8);return{text:stem+(a?"아":"어"),h:a?"아":"어"}}
 const head=stem.slice(0,-1);
 switch(d.v){
  case 0:case 4:case 1:case 5:case 6:return{text:stem,h:d.v===0?"아":"어"};
  case 8:return{text:head+HG.comp(d.l,9,0),h:"아"};
  case 13:return{text:head+HG.comp(d.l,14,0),h:"어"};
  case 20:return{text:head+HG.comp(d.l,6,0),h:"어"};
  case 18:{
   if(stem.length===1)return{text:HG.comp(d.l,4,0),h:"어"};
   const p=HG.dec(stem[stem.length-2]),a=(p.v===0||p.v===8);
   return{text:head+HG.comp(d.l,a?0:4,0),h:a?"아":"어"};
  }
  default:return{text:stem+"어",h:"어"};
 }
}
const pastStem=(stem,cls)=>withFinal(aoForm(stem,cls).text,T_SSANGSIOS);
// stem + (으)ㄹ
function eulForm(stem,cls){
 if(cls==="l")return stem;
 if(cls==="d")return withFinal(stem,T_RIEUL)+"을";
 if(cls==="b")return dropFinal(stem)+"울";
 if(cls==="reu")return withFinal(stem,T_RIEUL);
 if(finalOf(stem)===0)return withFinal(stem,T_RIEUL);
 return stem+"을";
}
// honorific base: stem + (으)시, always ends with 시
function honBaseOf(stem,cls){
 if(cls==="l")return withFinal(stem,0)+"시";
 if(cls==="d")return withFinal(stem,T_RIEUL)+"으시";
 if(cls==="b")return dropFinal(stem)+"우시";
 if(finalOf(stem)===0)return stem+"시";
 return stem+"으시";
}
// stem + ㅂ니다/습니다
const formalPres=(stem,cls)=>{
 if(cls==="l")return withFinal(withFinal(stem,0),T_BIEUP)+"니다";
 if(finalOf(stem)===0)return withFinal(stem,T_BIEUP)+"니다";
 return stem+"습니다";
};
// stem + (으)ㅂ시다
const sugFormal=(stem,cls)=>{
 if(cls==="l")return withFinal(withFinal(stem,0),T_BIEUP)+"시다";
 if(cls==="d")return withFinal(stem,T_RIEUL)+"읍시다";
 if(finalOf(stem)===0)return withFinal(stem,T_BIEUP)+"시다";
 return stem+"읍시다";
};
const toQuestionFormal=s=>s.replace(/니다$/,"니까");
/* Inflect a stem into a sentence-final form.
   t: pres | past | fut ; level: polite | casual | formal ; hon: honorific base (ends in 시) or null */
function inflect(stem,cls,t,level,hon){
 if(hon){
  const h=hon.slice(0,-1);
  if(t==="pres")return level==="polite"?h+"세요":level==="casual"?h+"셔":h+"십니다";
  if(t==="past")return level==="polite"?h+"셨어요":level==="casual"?h+"셨어":h+"셨습니다";
  return level==="polite"?h+"실 거예요":level==="casual"?h+"실 거야":h+"실 겁니다";
 }
 if(t==="pres"){
  if(level==="formal")return formalPres(stem,cls);
  const a=aoForm(stem,cls).text;return level==="polite"?a+"요":a;
 }
 if(t==="past"){
  const p=pastStem(stem,cls);
  return level==="polite"?p+"어요":level==="casual"?p+"어":p+"습니다";
 }
 const e=eulForm(stem,cls);
 return level==="polite"?e+" 거예요":level==="casual"?e+" 거야":e+" 겁니다";
}
/* forms: aux (none, prog, want, can, cannot, should, try) x tense (pres, past, fut) */
const AUX_IDS=["none","prog","want","can","cannot","should","try"];
const mkKey=(aux,t)=>aux==="none"?t:aux==="prog"?t+"Prog":aux+t[0].toUpperCase()+t.slice(1);
function keyInfo(key){
 if(key==="pres"||key==="past"||key==="fut")return{aux:"none",t:key};
 let m=key.match(/^(pres|past|fut)Prog$/);if(m)return{aux:"prog",t:m[1]};
 m=key.match(/^(want|cannot|can|should|try)(Pres|Past|Fut)$/);
 return{aux:m[1],t:m[2].toLowerCase()};
}
/* p: {stem, irr?, hon? (lexical honorific base ending in 시)}   o: {hon, third} */
function conj(p,key,level,o){
 o=o||{};
 const {aux,t}=keyInfo(key),cls=clsOf(p),stem=p.stem,hon=!!o.hon,lex=p.hon||null;
 const mainHon=hon?(lex||honBaseOf(stem,cls)):null;
 const plainMain=hon&&lex?lex:stem,plainCls=hon&&lex?"reg":cls;
 switch(aux){
  case"none":return inflect(stem,cls,t,level,mainHon);
  case"prog":return plainMain+"고 "+(hon?inflect("계시","reg",t,level,"계시"):inflect("있","reg",t,level,null));
  case"want":
   if(o.third||hon)return plainMain+"고 싶어 "+(hon?inflect("하","ha",t,level,"하시"):inflect("하","ha",t,level,null));
   return plainMain+"고 "+inflect("싶","reg",t,level,null);
  case"can":case"cannot":{
   const main=hon?mainHon.slice(0,-1)+"실":eulForm(stem,cls);
   return main+" 수 "+inflect(aux==="can"?"있":"없","reg",t,level,hon?(aux==="can"?"있으시":"없으시"):null);
  }
  case"should":{
   const m=hon?aoForm(mainHon,"reg").text:aoForm(stem,cls).text;
   return m+"야 "+inflect("하","ha",t,level,null);
  }
  case"try":return aoForm(plainMain,plainCls).text+" "+inflect("보","reg",t,level,hon?"보시":null);
 }
}
/* sentence moods: statement, yn (yes/no question), wh (question word), shall (-ㄹ까요?), suggest (let's) */
function conjMood(p,key,level,o){
 o=o||{};const mood=o.mood||"statement",cls=clsOf(p),stem=p.stem;
 if(mood==="shall"){const e=eulForm(stem,cls);return level==="casual"?e+"까":e+"까요"}
 if(mood==="suggest"){
  if(level==="polite")return aoForm(stem,cls).text+"요";
  if(level==="casual")return stem+"자";
  return sugFormal(stem,cls);
 }
 const s=conj(p,key,level,o);
 return(mood==="yn"||mood==="wh")&&level==="formal"?toQuestionFormal(s):s;
}

/* ================= vocabulary ================= */
const S=[
 {ko:"저",en:"I",gl:"I (polite)",p:1},
 {ko:"친구",en:"My friend",gl:"friend",p:3},
 {ko:"동생",en:"My younger sibling",gl:"younger sibling",p:3},
 {ko:"엄마",en:"My mom",gl:"mom",p:3},
 {ko:"아빠",en:"My dad",gl:"dad",p:3},
 {ko:"학생",en:"The student",gl:"student",p:3},
 {ko:"우리",en:"We",gl:"we",p:"pl"},
 {ko:"선생님",en:"The teacher",gl:"teacher (honored)",p:3,hon:1},
 {ko:"할머니",en:"My grandmother",gl:"grandmother (honored)",p:3,hon:1},
 {ko:"사장님",en:"The boss",gl:"boss (honored)",p:3,hon:1},
 {ko:"날씨",en:"The weather",gl:"weather",p:3,thing:1,tag:"weather"},
 {ko:"커피",en:"The coffee",gl:"coffee",p:3,thing:1,tag:"food"},
 {ko:"음식",en:"The food",gl:"food",p:3,thing:1,tag:"food"},
 {ko:"영화",en:"The movie",gl:"movie",p:3,thing:1,tag:"media"},
 {ko:"책",en:"The book",gl:"book",p:3,thing:1,tag:"media"},
 {ko:"한국어",en:"Korean",enm:"Korean",gl:"Korean",p:3,thing:1,tag:"lang"},
 {ko:"방",en:"The room",gl:"room",p:3,thing:1,tag:"place"},
 {ko:"형",en:"My older brother",gl:"older brother",p:3},
 {ko:"누나",en:"My older sister",gl:"older sister",p:3},
 {ko:"언니",en:"My older sister",gl:"older sister",p:3},
 {ko:"오빠",en:"My older brother",gl:"older brother",p:3},
 {ko:"할아버지",en:"My grandfather",gl:"grandfather (honored)",p:3,hon:1},
 {ko:"남편",en:"My husband",gl:"husband",p:3},
 {ko:"아내",en:"My wife",gl:"wife",p:3},
 {ko:"의사",en:"The doctor",gl:"doctor",p:3}
];
const T=[
 {ko:"오늘",en:"today",gl:"today",e:0,t:"any"},
 {ko:"어제",en:"yesterday",gl:"yesterday",e:0,t:"past"},
 {ko:"내일",en:"tomorrow",gl:"tomorrow",e:0,t:"future"},
 {ko:"지금",en:"now",gl:"now",e:0,t:"present"},
 {ko:"매일",en:"every day",gl:"every day",e:0,t:"any"},
 {ko:"매일 아침",en:"every morning",gl:"every morning",e:0,t:"any"},
 {ko:"매일 저녁",en:"every evening",gl:"every evening",e:0,t:"any"},
 {ko:"아침",en:"in the morning",gl:"the morning",e:1,t:"any"},
 {ko:"저녁",en:"in the evening",gl:"the evening",e:1,t:"any"},
 {ko:"밤",en:"at night",gl:"night",e:1,t:"any"},
 {ko:"주말",en:"on the weekend",gl:"on the weekend",e:1,t:"any"},
 {ko:"오후",en:"in the afternoon",gl:"the afternoon",e:1,t:"any"},
 {ko:"오전",en:"in the morning",gl:"morning / a.m.",e:1,t:"any"},
 {ko:"점심",en:"at lunchtime",gl:"lunchtime",e:1,t:"any"},
 {ko:"새벽",en:"at dawn",gl:"dawn",e:1,t:"any"},
 {ko:"그제",en:"the day before yesterday",gl:"the day before yesterday",e:0,t:"past"},
 {ko:"모레",en:"the day after tomorrow",gl:"the day after tomorrow",e:0,t:"future"},
 {ko:"지난주",en:"last week",gl:"last week",e:0,t:"past"},
 {ko:"다음주",en:"next week",gl:"next week",e:0,t:"future"},
 {ko:"이번주",en:"this week",gl:"this week",e:0,t:"any"},
 {ko:"매주",en:"every week",gl:"every week",e:0,t:"any"},
 {ko:"나중에",en:"later",gl:"later",e:0,t:"any"},
 {ko:"가끔",en:"sometimes",gl:"sometimes",e:0,t:"any"},
 {ko:"자주",en:"often",gl:"often",e:0,t:"any"},
 {ko:"항상",en:"always",gl:"always",e:0,t:"any"},
 {ko:"매일 오후",en:"every afternoon",gl:"every afternoon",e:0,t:"any"}
];
const M=[
 {ko:"친구",en:"with a friend",gl:"with a friend"},
 {ko:"가족",en:"with family",gl:"with family"},
 {ko:"엄마",en:"with Mom",gl:"with Mom"},
 {ko:"아빠",en:"with Dad",gl:"with Dad"},
 {ko:"동생",en:"with my younger sibling",gl:"with my younger sibling"},
 {ko:"선생님",en:"with my teacher",gl:"with teacher"},
 {ko:"혼자",en:"by myself",gl:"alone / by myself"},
 {ko:"오빠",en:"with my older brother",gl:"with my older brother"},
 {ko:"언니",en:"with my older sister",gl:"with my older sister"},
 {ko:"형",en:"with my older brother",gl:"with my older brother"},
 {ko:"누나",en:"with my older sister",gl:"with my older sister"},
 {ko:"남편",en:"with my husband",gl:"with my husband"}
];
const P=[
 {ko:"집",en:"at home",to:"home",gl:"home"},
 {ko:"학교",en:"at school",gl:"school"},
 {ko:"카페",en:"at a cafe",gl:"a cafe"},
 {ko:"식당",en:"at a restaurant",gl:"a restaurant"},
 {ko:"도서관",en:"at the library",gl:"the library"},
 {ko:"공원",en:"at the park",gl:"the park"},
 {ko:"회사",en:"at work",gl:"work"},
 {ko:"한국",en:"in Korea",gl:"Korea"},
 {ko:"슈퍼마켓",en:"at the supermarket",gl:"the supermarket"},
 {ko:"시장",en:"at the market",gl:"the market"},
 {ko:"역",en:"at the station",gl:"the station"},
 {ko:"병원",en:"at the hospital",gl:"the hospital"},
 {ko:"은행",en:"at the bank",gl:"the bank"},
 {ko:"우체국",en:"at the post office",gl:"the post office"},
 {ko:"영화관",en:"at the cinema",gl:"the cinema"},
 {ko:"헬스장",en:"at the gym",gl:"the gym"},
 {ko:"해변",en:"at the beach",gl:"the beach"},
 {ko:"공항",en:"at the airport",gl:"the airport"},
 {ko:"호텔",en:"at the hotel",gl:"the hotel"},
 {ko:"사무실",en:"at the office",gl:"the office"},
 {ko:"서점",en:"at the bookshop",gl:"the bookshop"},
 {ko:"약국",en:"at the pharmacy",gl:"the pharmacy"},
 {ko:"백화점",en:"at the department store",gl:"the department store"}
];
const CAT={food:"Food",drink:"Drinks",media:"Watch",book:"Read",lang:"Languages",skill:"Skills",music:"Listen",item:"Things",person:"People",write:"Writing"};
const O=[
 {ko:"라면",en:"ramen",gl:"ramen",cat:"food"},
 {ko:"김밥",en:"gimbap",gl:"gimbap",cat:"food"},
 {ko:"비빔밥",en:"bibimbap",gl:"bibimbap",cat:"food"},
 {ko:"사과",en:"an apple",gl:"apple",cat:"food"},
 {ko:"빵",en:"bread",gl:"bread",cat:"food"},
 {ko:"커피",en:"coffee",gl:"coffee",cat:"drink"},
 {ko:"물",en:"water",gl:"water",cat:"drink"},
 {ko:"차",en:"tea",gl:"tea",cat:"drink"},
 {ko:"주스",en:"juice",gl:"juice",cat:"drink"},
 {ko:"영화",en:"a movie",gl:"movie",cat:"media"},
 {ko:"드라마",en:"a drama",gl:"TV drama",cat:"media"},
 {ko:"책",en:"a book",gl:"book",cat:"book"},
 {ko:"신문",en:"the newspaper",gl:"newspaper",cat:"book"},
 {ko:"한국어",en:"Korean",gl:"Korean",cat:"lang"},
 {ko:"영어",en:"English",gl:"English",cat:"lang"},
 {ko:"피아노",en:"the piano",gl:"piano",cat:"skill"},
 {ko:"태권도",en:"taekwondo",gl:"taekwondo",cat:"skill"},
 {ko:"요리",en:"cooking",gl:"cooking",cat:"skill"},
 {ko:"음악",en:"music",gl:"music",cat:"music"},
 {ko:"노래",en:"a song",gl:"song",cat:"music"},
 {ko:"선물",en:"a gift",gl:"gift",cat:"item"},
 {ko:"옷",en:"clothes",gl:"clothes",cat:"item"},
 {ko:"가방",en:"a bag",gl:"bag",cat:"item"},
 {ko:"친구",en:"a friend",gl:"friend",cat:"person"},
 {ko:"선생님",en:"my teacher",gl:"teacher",cat:"person"},
 {ko:"편지",en:"a letter",gl:"letter",cat:"write"},
 {ko:"일기",en:"a diary",gl:"diary",cat:"write"},
 {ko:"밥",en:"rice",gl:"rice / a meal",cat:"food"},
 {ko:"김치",en:"kimchi",gl:"kimchi",cat:"food"},
 {ko:"과일",en:"fruit",gl:"fruit",cat:"food"},
 {ko:"우유",en:"milk",gl:"milk",cat:"drink"},
 {ko:"맥주",en:"beer",gl:"beer",cat:"drink"},
 {ko:"사진",en:"a photo",gl:"photo",cat:"media",look:1},
 {ko:"잡지",en:"a magazine",gl:"magazine",cat:"book"},
 {ko:"만화",en:"a comic",gl:"comic",cat:"book"},
 {ko:"중국어",en:"Chinese",gl:"Chinese",cat:"lang"},
 {ko:"일본어",en:"Japanese",gl:"Japanese",cat:"lang"},
 {ko:"수영",en:"swimming",gl:"swimming",cat:"skill"},
 {ko:"축구",en:"football",gl:"football / soccer",cat:"skill"},
 {ko:"라디오",en:"the radio",gl:"radio",cat:"music"},
 {ko:"핸드폰",en:"a mobile phone",gl:"mobile phone",cat:"item"},
 {ko:"열쇠",en:"keys",gl:"keys",cat:"item"},
 {ko:"우산",en:"an umbrella",gl:"umbrella",cat:"item"},
 {ko:"신발",en:"shoes",gl:"shoes",cat:"item"},
 {ko:"모자",en:"a hat",gl:"hat",cat:"item"},
 {ko:"이메일",en:"an email",gl:"email",cat:"write"},
 {ko:"의사",en:"the doctor",gl:"doctor",cat:"person"}
];
const H=[
 {ko:"빨리",en:"quickly",gl:"quickly",v:null,manner:1},
 {ko:"천천히",en:"slowly",gl:"slowly",v:null,manner:1},
 {ko:"열심히",en:"diligently",gl:"hard / diligently",v:["공부하다","연습하다","배우다","읽다","만들다","요리하다","운동하다"]},
 {ko:"잘",en:"well",gl:"well",v:["먹다","만들다","공부하다","연습하다","배우다","읽다","요리하다","운동하다"]},
 {ko:"많이",en:"a lot",gl:"a lot",v:["먹다","마시다","사다","읽다","공부하다","연습하다","운동하다","걷다"]},
 {ko:"같이",en:"together",gl:"together",v:null}
,
 {ko:"정말",en:"really",gl:"really",a:true,v:null},
 {ko:"아주",en:"very",gl:"very",a:true,v:null},
 {ko:"너무",en:"so",gl:"so / too",a:true,v:null},
 {ko:"조용히",en:"quietly",gl:"quietly",v:null,manner:1},
 {ko:"크게",en:"loudly",gl:"loudly",v:null,manner:1},
 {ko:"조금",en:"a little",gl:"a little",v:null},
 {ko:"조금씩",en:"little by little",gl:"little by little",v:null,manner:1}
];
const mkV=o=>Object.assign({kind:"v",tr:true,cats:[]},o);
const V=[
 mkV({ko:"먹다",gl:"to eat",stem:"먹",hon:"드시",cats:["food"],en:["eat","eats","ate","eating"],
  note:"먹다 is a regular verb. Its stem 먹 ends in a consonant and its last vowel (ㅓ) isn't ㅏ or ㅗ, so it takes -어요 / -었어요, and 을 before 거예요. The honorific verb is 드시다."}),
 mkV({ko:"마시다",gl:"to drink",stem:"마시",hon:"드시",cats:["drink"],en:["drink","drinks","drank","drinking"],
  note:"The stem 마시 ends in a vowel. ㅣ + ㅓ contracts to ㅕ (마셔요, 마셨어요), and a vowel-ending stem adds just ㄹ before 거예요. The honorific verb is 드시다 (the same one as for 먹다)."}),
 mkV({ko:"만들다",gl:"to make",stem:"만들",cats:["food", "item", "abstract"],en:["make","makes","made","making"],
  note:"The stem 만들 already ends in ㄹ, so before 거예요 you don't add another ㄹ: 만들 거예요. Before ㅂ, ㄴ or ㅅ the ㄹ drops out (만듭니다, 만드세요). This ㄹ-ending pattern is common, e.g. 살다, 놀다."}),
 mkV({ko:"보다",gl:"to see / watch",stem:"보",cats:["media", "app"],en:["watch","watches","watched","watching"],
  note:"The stem 보 ends in ㅗ, so it takes 아요 / 았어요, and ㅗ + ㅏ merges into ㅘ (봐요, 봤어요)."}),
 mkV({ko:"읽다",gl:"to read",stem:"읽",cats:["book"],en:["read","reads","read","reading"],
  note:"A regular verb. The stem 읽 ends in a consonant and its vowel is ㅣ, so it takes 어요 / 었어요 and 을 before 거예요. Honorific: 읽으시."}),
 mkV({ko:"사다",gl:"to buy",stem:"사",cats:["food","drink","book","item"],en:["buy","buys","bought","buying"],
  note:"The stem 사 ends in ㅏ, so it takes 아요 / 았어요. When two ㅏ sounds meet they merge into one: 사요, 샀어요."}),
 mkV({ko:"만나다",gl:"to meet",stem:"만나",cats:["person"],en:["meet","meets","met","meeting"],
  note:"The stem 만나 ends in ㅏ, so ㅏ + ㅏ merges: 만나요, 만났어요. Before 거예요 a vowel-ending stem adds ㄹ."}),
 mkV({ko:"공부하다",gl:"to study",stem:"공부하",cats:["lang"],en:["study","studies","studied","studying"],
  note:"Every 하다 verb follows the same pattern: 하 becomes 해 (해요, 했어요, 할 거예요). 공부 is a noun + 하다, “do studying”."}),
 mkV({ko:"연습하다",gl:"to practice",stem:"연습하",cats:["lang","skill"],en:["practice","practices","practiced","practicing"],
  note:"Every 하다 verb follows the same pattern: 하 becomes 해 (해요, 했어요, 할 거예요). 연습 is a noun + 하다, “do practice”."}),
 mkV({ko:"배우다",gl:"to learn",stem:"배우",cats:["lang","skill"],en:["learn","learns","learned","learning"],
  note:"The stem 배우 ends in ㅜ. ㅜ + ㅓ merges into ㅝ (배워요, 배웠어요), and a vowel-ending stem adds ㄹ before 거예요."}),
 mkV({ko:"듣다",gl:"to listen",stem:"듣",irr:"d",cats:["music"],en:["listen to","listens to","listened to","listening to"],
  note:"듣다 is a ㄷ-irregular verb: the final ㄷ becomes ㄹ before a vowel (들어요, 들었어요, 들을 거예요). Before a consonant, as in -고 있어요 or -습니다, it stays ㄷ: 듣고 있어요, 듣습니다."}),
 mkV({ko:"가다",gl:"to go",stem:"가",tr:false,need:"P",dest:true,en:["go","goes","went","going"],
  note:"The stem 가 ends in ㅏ, so ㅏ + ㅏ merges: 가요, 갔어요. With 가다 the destination takes 에 (학교에 가요), not 에서."}),
 mkV({ko:"오다",gl:"to come",stem:"오",tr:false,need:"P",dest:true,en:["come","comes","came","coming"],
  note:"The stem 오 ends in ㅗ, so ㅗ + ㅏ merges into ㅘ: 와요, 왔어요. The destination takes 에 (집에 와요), not 에서."}),
 mkV({ko:"있다",gl:"to be (at a place)",stem:"있",hon:"계시",tr:false,need:"P",en:["be","is","was","being"],be:1,stative:1,
  note:"있다 here means “to be at a place”: 집에 있어요. The place takes 에. Its honorific form is the special verb 계시다 (계세요), not 있으세요."}),
 mkV({ko:"자다",gl:"to sleep",stem:"자",hon:"주무시",tr:false,en:["sleep","sleeps","slept","sleeping"],
  note:"The stem 자 ends in ㅏ, so ㅏ + ㅏ merges: 자요, 잤어요. The honorific verb is the special word 주무시다 (주무세요)."}),
 mkV({ko:"주다",gl:"to give",stem:"주",cats:["item", "abstract"],en:["give","gives","gave","giving"],
  note:"The stem 주 ends in ㅜ, so ㅜ + ㅓ merges into ㅝ: 줘요, 줬어요. Honorific: 주시다 (주세요) is used when the giver is someone you respect."}),
 mkV({ko:"말하다",gl:"to speak",stem:"말하",hon:"말씀하시",cats:["lang"],en:["speak","speaks","spoke","speaking"],
  note:"A 하다 verb: 하 becomes 해 (말해요). The honorific verb is 말씀하시다 (말씀하세요), with the special noun 말씀 instead of 말."}),
 mkV({ko:"쓰다",gl:"to write",stem:"쓰",cats:["write"],en:["write","writes","wrote","writing"],
  note:"쓰다 is a ㅡ-stem verb: the ㅡ drops before 아/어 (쓰 + 어요 → 써요, 썼어요). The same happens with 크다, 바쁘다 and 예쁘다."}),
 /* adjectives */
 mkV({ko:"좋다",kind:"adj",tr:false,gl:"good",stem:"좋",ok:["weather","food","media","lang","place"],en:["good"],
  note:"좋다 is an adjective (a descriptive verb): it takes the same endings as verbs, but there is no object and no progressive. 좋 ends in ㅗ, so it takes 아요: 좋아요, 좋았어요."}),
 mkV({ko:"춥다",kind:"adj",tr:false,gl:"cold",stem:"춥",irr:"b",ok:["weather","place","person"],en:["cold"],
  note:"춥다 is a ㅂ-irregular adjective: the ㅂ turns into 우 before a vowel (추워요, 추웠어요, 추울 거예요). Before a consonant it stays: 춥습니다."}),
 mkV({ko:"덥다",kind:"adj",tr:false,gl:"hot",stem:"덥",irr:"b",ok:["weather","place","person"],en:["hot"],
  note:"덥다 is a ㅂ-irregular adjective: ㅂ turns into 우 before a vowel (더워요, 더웠어요, 더울 거예요). Before a consonant it stays: 덥습니다."}),
 mkV({ko:"크다",kind:"adj",tr:false,gl:"big",stem:"크",ok:["place","person","media"],en:["big"],
  note:"크다 is a ㅡ-stem adjective: the ㅡ drops before 어 (커요, 컸어요). Before ㄹ or ㅂ it contracts too: 클 거예요, 큽니다."}),
 mkV({ko:"작다",kind:"adj",tr:false,gl:"small",stem:"작",ok:["place","person","media"],en:["small"],
  note:"작다 is a regular adjective. Its vowel ㅏ makes it take 아요: 작아요, 작았어요."}),
 mkV({ko:"바쁘다",kind:"adj",tr:false,gl:"busy",stem:"바쁘",ok:["person"],en:["busy"],
  note:"바쁘다 is a ㅡ-stem adjective: the ㅡ drops and the vowel before it decides 아/어: 바 has ㅏ, so 바빠요, 바빴어요."}),
 mkV({ko:"예쁘다",kind:"adj",tr:false,gl:"pretty",stem:"예쁘",ok:["person","place"],en:["pretty"],
  note:"예쁘다 is a ㅡ-stem adjective: the ㅡ drops and the vowel before it decides 아/어: 예 has ㅖ, so it takes 어: 예뻐요, 예뻤어요."}),
 mkV({ko:"맛있다",kind:"adj",tr:false,gl:"tasty",stem:"맛있",ok:["food"],en:["tasty"],
  note:"맛있다 (tasty) is regular: 있 has ㅣ, so it takes 어요: 맛있어요, 맛있었어요."}),
 mkV({ko:"재미있다",kind:"adj",tr:false,gl:"fun / interesting",stem:"재미있",ok:["media","lang"],en:["fun"],
  note:"재미있다 (fun) is regular: 재미있어요, 재미있었어요."}),
 mkV({ko:"어렵다",kind:"adj",tr:false,gl:"difficult",stem:"어렵",irr:"b",ok:["lang","media"],en:["difficult"],
  note:"어렵다 is a ㅂ-irregular adjective: ㅂ turns into 우 before a vowel (어려워요, 어려웠어요, 어려울 거예요). Before a consonant it stays: 어렵습니다."}),
 mkV({ko:"쉽다",kind:"adj",tr:false,gl:"easy",stem:"쉽",irr:"b",ok:["lang","media"],en:["easy"],
  note:"쉽다 is a ㅂ-irregular adjective: ㅂ turns into 우 before a vowel (쉬워요, 쉬웠어요, 쉬울 거예요). Before a consonant it stays: 쉽습니다."}),
 mkV({ko:"걷다",gl:"to walk",stem:"걷",irr:"d",tr:false,en:["walk","walks","walked","walking"],
  note:"걷다 is a ㄷ-irregular verb: the final ㄷ becomes ㄹ before a vowel (걸어요, 걸었어요, 걸을 거예요). Before a consonant it stays ㄷ: 걷고 있어요, 걷습니다."}),
 mkV({ko:"뛰다",gl:"to run",stem:"뛰",tr:false,en:["run","runs","ran","running"],
  note:"The stem 뛰 ends in ㅟ, so it takes 어요: 뛰어요, 뛰었어요. A vowel-ending stem adds just ㄹ before 거예요: 뛸 거예요."}),
 mkV({ko:"일어나다",gl:"to wake up / get up",stem:"일어나",tr:false,en:["wake up","wakes up","woke up","waking up"],
  note:"The stem 일어나 ends in ㅏ, so ㅏ + ㅏ merges: 일어나요, 일어났어요. A vowel-ending stem adds ㄹ before 거예요: 일어날 거예요."}),
 mkV({ko:"씻다",gl:"to wash",stem:"씻",tr:false,en:["wash","washes","washed","washing"],
  note:"씻다 is a regular verb. Its stem 씻 ends in a consonant and its last vowel is ㅣ, so it takes 어요 / 었어요: 씻어요, 씻었어요, and 을 before 거예요: 씻을 거예요."}),
 mkV({ko:"요리하다",gl:"to cook",stem:"요리하",cats:["food"],en:["cook","cooks","cooked","cooking"],
  note:"Every 하다 verb follows the same pattern: 하 becomes 해 (요리해요, 요리했어요, 요리할 거예요). 요리 is a noun + 하다, “do cooking”."}),
 mkV({ko:"청소하다",gl:"to clean",stem:"청소하",tr:false,en:["clean","cleans","cleaned","cleaning"],
  note:"Every 하다 verb follows the same pattern: 하 becomes 해 (청소해요, 청소했어요, 청소할 거예요). 청소 is a noun + 하다, “do cleaning”."}),
 mkV({ko:"전화하다",gl:"to call (on the phone)",stem:"전화하",tr:false,en:["make a call","makes a call","made a call","making a call"],
  note:"Every 하다 verb follows the same pattern: 하 becomes 해 (전화해요, 전화했어요, 전화할 거예요). 전화 is a noun + 하다, “do a phone call”."}),
 mkV({ko:"운동하다",gl:"to exercise",stem:"운동하",tr:false,en:["exercise","exercises","exercised","exercising"],
  note:"Every 하다 verb follows the same pattern: 하 becomes 해 (운동해요, 운동했어요, 운동할 거예요). 운동 is a noun + 하다, “do exercise”."}),
 mkV({ko:"멋있다",kind:"adj",tr:false,gl:"cool",stem:"멋있",ok:["person","place","media"],en:["cool"],
  note:"멋있다 (cool) is a regular adjective: 있 has ㅣ, so it takes 어요: 멋있어요, 멋있었어요."}),
 mkV({ko:"비싸다",kind:"adj",tr:false,gl:"expensive",stem:"비싸",ok:["food","media"],en:["expensive"],
  note:"비싸다 is a regular adjective. Its stem 비싸 ends in ㅏ, so it takes 아요: 비싸요. In the past the final syllable 싸 takes ㅆ: 비쌌어요."}),
 mkV({ko:"싸다",kind:"adj",tr:false,gl:"cheap",stem:"싸",ok:["food","media"],en:["cheap"],
  note:"싸다 is a regular adjective. Its stem 싸 ends in ㅏ, so it takes 아요: 싸요. In the past the final syllable 싸 takes ㅆ: 쌌어요."}),
 mkV({ko:"피곤하다",kind:"adj",tr:false,gl:"tired",stem:"피곤하",ok:["person"],en:["tired"],
  note:"피곤하다 is a 하다 adjective: 하 becomes 해, so 피곤해요, 피곤했어요, 피곤할 거예요 — the same pattern as 하다 verbs."})
];
const DB={S,T,M,P,O,H,V};
/* Anki deck words added to builder banks (append-only: saved indices stay valid) */
DB.V.push(mkV({"ko": "모르다", "gl": "to not know", "kind": "v", "tr": true, "cats": ["lang", "abstract", "person"], "stem": "모르", "en": ["know", "knows", "knew", "knowing"], "enNeg": 1, "noProg": 1, "stative": 1, "alias": ["몰라요", "don't know", "do not know"], "irr": "reu"}));
DB.V.push(mkV({"ko": "준비하다", "gl": "to prepare", "kind": "v", "tr": true, "cats": ["item", "food", "abstract"], "stem": "준비하", "en": ["prepare", "prepares", "prepared", "preparing"], "alias": ["준비해요", "get ready"]}));
DB.V.push(mkV({"ko": "여행하다", "gl": "to travel", "kind": "v", "tr": false, "stem": "여행하", "en": ["travel", "travels", "traveled", "traveling"], "alias": ["여행해요", "trip"]}));
DB.V.push(mkV({"ko": "시작하다", "gl": "to start", "kind": "v", "tr": true, "cats": ["media", "app", "skill", "abstract"], "stem": "시작하", "en": ["start", "starts", "started", "starting"], "alias": ["시작해요", "begin"]}));
DB.V.push(mkV({"ko": "끝나다", "gl": "to finish / end", "kind": "v", "tr": false, "stem": "끝나", "en": ["finish", "finishes", "finished", "finishing"], "alias": ["끝나요", "end", "be over"]}));
DB.V.push(mkV({"ko": "기다리다", "gl": "to wait", "kind": "v", "tr": true, "cats": ["person"], "stem": "기다리", "en": ["wait for", "waits for", "waited for", "waiting for"], "alias": ["기다려요", "wait for"]}));
DB.V.push(mkV({"ko": "이해하다", "gl": "to understand", "kind": "v", "tr": true, "cats": ["lang", "media", "app", "abstract"], "stem": "이해하", "en": ["understand", "understands", "understood", "understanding"], "alias": ["이해해요"]}));
DB.V.push(mkV({"ko": "물어보다", "gl": "to ask", "kind": "v", "tr": true, "cats": ["person", "abstract"], "stem": "물어보", "en": ["ask", "asks", "asked", "asking"], "alias": ["물어봐요", "ask a question"]}));
DB.V.push(mkV({"ko": "추천하다", "gl": "to recommend", "kind": "v", "tr": true, "cats": ["media", "app", "food", "item", "book"], "stem": "추천하", "en": ["recommend", "recommends", "recommended", "recommending"], "alias": ["추천해요", "recommendation"]}));
DB.V.push(mkV({"ko": "사용하다", "gl": "to use", "kind": "v", "tr": true, "cats": ["item", "app", "lang"], "stem": "사용하", "en": ["use", "uses", "used", "using"], "alias": ["사용해요"]}));
DB.V.push(mkV({"ko": "좋아하다", "gl": "to like", "kind": "v", "tr": true, "cats": ["food", "drink", "media", "app", "music", "book", "skill", "item", "abstract", "person", "lang"], "stative": 1, "stem": "좋아하", "en": ["like", "likes", "liked", "liking"], "alias": ["좋아해요", "like"]}));
DB.V.push(mkV({"ko": "알다", "gl": "to know", "kind": "v", "tr": true, "cats": ["lang", "abstract", "person"], "noProg": 1, "stative": 1, "stem": "알", "en": ["know", "knows", "knew", "knowing"], "alias": ["알아요", "know"]}));
DB.V.push(mkV({"ko": "기억하다", "gl": "to remember", "kind": "v", "tr": true, "cats": ["item", "abstract", "person", "lang", "media", "app"], "stem": "기억하", "en": ["remember", "remembers", "remembered", "remembering"], "alias": ["기억해요", "memory"]}));
DB.V.push(mkV({"ko": "맞다", "gl": "to be correct / right", "kind": "v", "tr": false, "stem": "맞", "en": ["correct", "correct", "correct", "correct"], "be": 1, "noProg": 1, "stative": 1, "alias": ["맞아요", "that's right", "correct"]}));
DB.V.push(mkV({"ko": "싫다", "gl": "to dislike / not want", "kind": "adj", "tr": false, "stem": "싫", "ok": ["person"], "en": ["against it"], "alias": ["싫어요", "dislike", "don't like"]}));
DB.V.push(mkV({"ko": "행복하다", "gl": "happy", "kind": "adj", "tr": false, "stem": "행복하", "ok": ["person"], "en": ["happy"], "alias": ["행복해요", "happiness"]}));
DB.V.push(mkV({"ko": "심심하다", "gl": "bored", "kind": "adj", "tr": false, "stem": "심심하", "ok": ["person"], "en": ["bored"], "alias": ["심심해요", "bored"]}));
DB.V.push(mkV({"ko": "아프다", "gl": "sick / hurting", "kind": "adj", "tr": false, "stem": "아프", "ok": ["person"], "en": ["sick"], "alias": ["아파요", "hurts", "ill", "pain"]}));
DB.V.push(mkV({"ko": "배고프다", "gl": "hungry", "kind": "adj", "tr": false, "stem": "배고프", "ok": ["person"], "en": ["hungry"], "alias": ["배고파요", "hungry"]}));
DB.V.push(mkV({"ko": "목마르다", "gl": "thirsty", "kind": "adj", "tr": false, "stem": "목마르", "ok": ["person"], "en": ["thirsty"], "alias": ["목말라요", "thirsty"], "irr": "reu"}));
DB.V.push(mkV({"ko": "무섭다", "gl": "scary / scared", "kind": "adj", "tr": false, "stem": "무섭", "irr": "b", "ok": ["person", "media"], "en": ["scary"], "enPerson": "scared", "alias": ["무서워요", "scared", "afraid"]}));
DB.V.push(mkV({"ko": "맛없다", "gl": "not tasty / tastes bad", "kind": "adj", "tr": false, "stem": "맛없", "ok": ["food"], "en": ["bad-tasting"], "alias": ["맛없어요", "tastes bad"]}));
DB.V.push(mkV({"ko": "재미없다", "gl": "boring / not fun", "kind": "adj", "tr": false, "stem": "재미없", "ok": ["media", "lang"], "en": ["boring"], "alias": ["재미없어요", "not fun"]}));
DB.V.push(mkV({"ko": "필요하다", "gl": "needed / necessary", "kind": "adj", "tr": false, "stem": "필요하", "ok": ["food", "media", "lang", "place"], "en": ["needed"], "alias": ["필요해요", "need", "necessary"]}));
DB.O.push({"ko": "한국 드라마", "gl": "K-drama / Korean drama", "en": "a K-drama", "cat": "media", "alias": ["K-drama", "Korean drama", "kdrama"]});
DB.O.push({"ko": "넷플릭스", "gl": "Netflix", "en": "Netflix", "cat": "app", "alias": ["Netflix"]});
DB.O.push({"ko": "마인크래프트", "gl": "Minecraft", "en": "Minecraft", "cat": "app", "alias": ["Minecraft"]});
DB.O.push({"ko": "디스코드", "gl": "Discord", "en": "Discord", "cat": "app", "look": 1, "alias": ["Discord"]});
DB.O.push({"ko": "노트북", "gl": "laptop", "en": "a laptop", "cat": "item", "alias": ["laptop", "notebook computer"]});
DB.O.push({"ko": "컴퓨터", "gl": "computer", "en": "a computer", "cat": "item", "alias": ["computer"]});
DB.O.push({"ko": "게임", "gl": "game", "en": "a game", "cat": "app", "alias": ["game", "video game"]});
DB.O.push({"ko": "유튜브", "gl": "YouTube", "en": "YouTube", "cat": "app", "alias": ["YouTube", "youtube"]});
DB.O.push({"ko": "문제", "gl": "problem / question", "en": "a problem", "cat": "abstract", "alias": ["problem", "question (test)"]});
DB.O.push({"ko": "계획", "gl": "plan", "en": "a plan", "cat": "abstract", "alias": ["plan"]});
DB.O.push({"ko": "감기", "gl": "a cold (illness)", "en": "a cold", "cat": "illness", "alias": ["cold (illness)", "flu-like cold"]});
DB.O.push({"ko": "고기", "gl": "meat", "en": "meat", "cat": "food", "alias": ["meat"]});
DB.P.push({"ko": "바다", "gl": "at the sea / beach", "en": "at the sea", "to": "to the sea", "alias": ["sea", "ocean", "beach"]});
DB.P.push({"ko": "대학", "gl": "at university", "en": "at university", "to": "to university", "alias": ["university", "college"]});
DB.P.push({"ko": "교실", "gl": "in the classroom", "en": "in the classroom", "to": "to the classroom", "alias": ["classroom"]});
DB.P.push({"ko": "편의점", "gl": "at the convenience store", "en": "at the convenience store", "to": "to the convenience store", "alias": ["convenience store"]});
DB.P.push({"ko": "가게", "gl": "at the shop / store", "en": "at the shop", "to": "to the shop", "alias": ["shop", "store"]});
DB.S.push({"ko": "사람", "gl": "person", "en": "The person", "p": 3, "alias": ["person", "people"]});
DB.S.push({"ko": "간호사", "gl": "nurse", "en": "The nurse", "p": 3, "alias": ["nurse"]});
DB.S.push({"ko": "경찰", "gl": "police officer / the police", "en": "The police officer", "p": 3, "alias": ["police", "police officer"]});
DB.T.push({"ko": "생일", "gl": "birthday", "en": "on my birthday", "e": 1, "t": "any", "alias": ["birthday"]});
DB.T.push({"ko": "처음", "gl": "first time", "en": "for the first time", "e": 0, "t": "any", "alias": ["first time", "first"]});
DB.H.push({"ko": "진짜", "gl": "really", "en": "really", "a": true, "v": null, "alias": ["really", "truly"]});
DB.H.push({"ko": "먼저", "gl": "first / before others", "en": "first", "v": null, "alias": ["first", "before"]});
DB.H.push({"ko": "다시", "gl": "again", "en": "again", "v": null, "alias": ["again"]});
DB.H.push({"ko": "아직", "gl": "still / yet", "en": "still", "v": null, "alias": ["still", "yet", "not yet"]});
const slotCls={S:"k-S",T:"k-W",M:"k-W",P:"k-W",O:"k-O",H:"k-H",V:"k-V",N:"k-N"};
const slotName={S:"subject",T:"when",M:"with whom",P:"where",O:"object",H:"how",V:"verb",N:"negation"};

/* ================= forms, levels, moods ================= */
const AUXG=[
 {id:"none",title:"Simple tenses"},
 {id:"prog",title:"Progressive (-고 있어요)"},
 {id:"want",title:"Want to (-고 싶어요)"},
 {id:"can",title:"Can (-ㄹ 수 있어요)"},
 {id:"cannot",title:"Can't (-ㄹ 수 없어요)"},
 {id:"should",title:"Should (-아/어야 해요)"},
 {id:"try",title:"Try (-아/어 봐요)"}
];
const TENSES3=["pres","past","fut"],TGRP={pres:"present",past:"past",fut:"future"};
const EGS={
 none:{pres:"eat / am eating",past:"ate",fut:"will eat"},
 prog:{pres:"am eating",past:"was eating",fut:"will be eating"},
 want:{pres:"want to eat",past:"wanted to eat",fut:"will want to eat"},
 can:{pres:"can eat",past:"could eat",fut:"will be able to eat"},
 cannot:{pres:"can't eat",past:"couldn't eat",fut:"won't be able to eat"},
 should:{pres:"should eat",past:"had to eat",fut:"will have to eat"},
 try:{pres:"try eating",past:"tried eating",fut:"will try eating"}
};
const AUXL={want:"Want",can:"Can",cannot:"Can't",should:"Should",try:"Try"};
const AUXD={
 want:"Want: verb stem + -고 싶어요 says you want to do something. For another person it becomes -고 싶어 해요 (“wants to”).",
 can:"Can: -(으)ㄹ 수 있어요 means “it is possible / I am able to”. The -(으)ㄹ is added to the verb stem (ㄹ after a vowel, 을 after a consonant).",
 cannot:"Can't: -(으)ㄹ 수 없어요 means “it is impossible / I am unable to”.",
 should:"Should / must: -아/어야 해요 means “have to” or “should”.",
 try:"Try: -아/어 봐요 means “try doing”. In the past, -아/어 봤어요 means “have tried doing”."
};
const TN={};
for(const g of AUXG)for(const t of TENSES3){
 const k=mkKey(g.id,t);
 let label,desc;
 if(g.id==="none"){
  label={pres:"Present",past:"Past",fut:"Future"}[t];
  desc={pres:"Present tense. It covers habits, facts, and things happening around now.",past:"Past tense (-았/었-). It describes an action that is finished.",fut:"Future tense (-(으)ㄹ 거예요). It means “will…” or “am going to…”."}[t];
 }else if(g.id==="prog"){
  label={pres:"Present progressive",past:"Past progressive",fut:"Future progressive"}[t];
  desc={pres:"Present progressive: verb stem + -고 있어요. The action is in progress right now (“is/am …ing”).",past:"Past progressive: verb stem + -고 있었어요. The action was in progress at a past moment (“was/were …ing”).",fut:"Future progressive: verb stem + -고 있을 거예요. The action will be in progress at a future moment (“will be …ing”)."}[t];
 }else{
  label=`${AUXL[g.id]} · ${TGRP[t]}`;
  desc=AUXD[g.id]+(t==="pres"?"":` The ${TGRP[t]} tense goes on the last word of the pattern.`);
 }
 TN[k]={label,eg:EGS[g.id][t],grp:TGRP[t],aux:g.id,desc};
}
const TSIMPLE=["pres","past","fut"],TPROG=["presProg","pastProg","futProg"];
const TALL=AUXG.flatMap(g=>TENSES3.map(t=>mkKey(g.id,t)));
const LV={
 polite:{label:"Polite",short:"해요",desc:"Polite style (해요체): the friendly everyday default. Statements end in -요, and it is safe with strangers, colleagues and older people."},
 casual:{label:"Casual",short:"반말",desc:"Casual style (반말): for close friends, family, and people younger than you. Take the polite ending and drop the 요 (거예요 becomes 거야). Avoid it with elders or people you've just met. 저 becomes 나."},
 formal:{label:"Formal",short:"합니다",desc:"Formal style (합쇼체): used in presentations, news broadcasts, announcements, the military and formal service speech. Statements end in -ㅂ니다 (after a vowel) or -습니다 (after a consonant); the future uses -(으)ㄹ 겁니다. Questions end in -ㅂ니까 / -습니까."}
};
const STRUCT_LABEL={basic:"SOV",details:"SWOV",how:"SWOHV",full:"STPOV",adj:"SA"};
const MOODS={statement:"Statement",yn:"Yes/no question",wh:"Question word",shall:"Shall we?",suggest:"Let's…"};
const WHW={who:"누구 · who",what:"뭐 · what",where:"어디 · where",when:"언제 · when",why:"왜 · why",how:"어떻게 · how"};
const WHSLOT={who:"S",what:"O",where:"P",when:"T",why:"H",how:"H"};

/* ================= state ================= */
let structure="basic",tense="pres",activeTok=null;
const DEF_ST={level:"polite",neg:"none",negForm:"short",subj:"topic",whom:"hago",obj:"obj",mood:"statement",wh:"what"};
const st={...DEF_ST};
let autoP=store.get("ksb_autop")==="teach"?"teach":"on";
const sel={S:null,T:null,M:null,P:null,O:null,H:null,V:null};
const ACTIVE={basic:["S","O","V"],details:["S","T","M","P","O","V"],how:["S","T","M","P","O","H","V"],full:["S","T","M","P","O","V"],adj:["S","T","H","V"]};
const isAdj=v=>!!v&&v.kind==="adj";
const unusedSlot=slot=>(st.mood==="suggest"&&slot==="S")||(st.mood==="wh"&&WHSLOT[st.wh]===slot);
const activeSel=()=>{
 const a={};for(const k in sel)a[k]=ACTIVE[structure].includes(k)?sel[k]:null;
 if(a.V!=null&&(V[a.V].tr===false||isAdj(V[a.V])))a.O=null;
 for(const k in a)if(unusedSlot(k))a[k]=null;
 return a;
};

/* ================= conjugation (uses the morphology engine) ================= */
const pEntry=v=>({stem:v.stem,irr:v.irr,hon:v.hon});
function ctxOf(a){
 const s=a&&a.S!=null?S[a.S]:null,whoQ=st.mood==="wh"&&st.wh==="who";
 const honOk=st.mood!=="suggest"&&st.mood!=="shall"&&!whoQ;
 return{hon:!!(s&&s.hon&&honOk),third:!!(s&&s.p===3)||whoQ,mood:st.mood};
}
function effNeg(v,k,ctx){
 if(!v||v.enNeg)return null;
 if(st.neg==="none")return null;
 if(ctx.mood==="shall"||ctx.mood==="suggest")return null;
 const {aux}=keyInfo(k);
 if(aux==="none"){if(isAdj(v)&&st.neg==="mot")return null;return{neg:st.neg,form:st.negForm}}
 if(aux==="prog"&&!ctx.hon&&!isAdj(v))return{neg:st.neg,form:st.negForm};
 return null;
}
const posText=(v,k,ctx)=>conjMood(pEntry(v),k,st.level,{hon:ctx.hon,third:ctx.third,mood:ctx.mood});
function predicate(v,k,ctx){
 ctx=ctx||ctxOf(activeSel());
 const en=effNeg(v,k,ctx),lvl=st.level,{aux,t}=keyInfo(k);
 const fin=x=>((ctx.mood==="yn"||ctx.mood==="wh")&&lvl==="formal")?toQuestionFormal(x):x;
 if(!en)return[{t:posText(v,k,ctx),slot:"V"}];
 if(en.form==="long"){
  const main=(ctx.hon&&v.hon)?v.hon:v.stem;
  const neg=en.neg==="an"?inflect("않","reg",t,lvl,ctx.hon?"않으시":null):inflect("못하","ha",t,lvl,ctx.hon?"못하시":null);
  return[{t:fin((aux==="prog"?main+"고 있지 ":main+"지 ")+neg),slot:"V"}];
 }
 const w=en.neg==="an"?"안":"못",pos=posText(v,k,ctx);
 if(!isAdj(v)&&v.stem.endsWith("하")){
  const noun=(ctx.hon&&v.hon&&v.hon.endsWith("하시"))?v.hon.slice(0,-2):v.stem.slice(0,-1);
  return[{t:noun,slot:"V"},{t:w,slot:"N"},{t:pos.slice(noun.length),slot:"V"}];
 }
 return[{t:w,slot:"N"},{t:pos,slot:"V"}];
}
const predText=(v,k,ctx)=>predicate(v,k,ctx).map(p=>p.t).join(" ");
function formBlocked(k,a){
 const v=a.V!=null?V[a.V]:null,{aux}=keyInfo(k);
 if(st.mood==="shall"||st.mood==="suggest")return k==="pres"?"":"“Shall we?” and “Let's” use the plain present only";
 if(!v)return"";
 if(isAdj(v)&&aux!=="none")return `${v.ko} is an adjective, so this form doesn't apply`;
 if(v.ko==="있다"&&aux==="prog")return "있다 (to be somewhere) isn't used with -고 있어요";
 if(v.noProg&&aux==="prog")return `${v.ko} describes a state, so -고 있어요 isn't used here`;
 if((v.ko==="맞다"||v.enNeg)&&aux==="try")return `${v.ko} isn't used with -아/어 봐요 here`;
 if(ctxOf(a).hon&&k==="tryPres"&&st.mood==="statement")return "For an honored subject this present form reads like a polite request";
 return"";
}
const AUXLAB={prog:"-고 있어요",want:"-고 싶어요",can:"-(으)ㄹ 수 있어요",cannot:"-(으)ㄹ 수 없어요",should:"-아/어야 해요",try:"-아/어 봐요"};
function levelBd(v,k,ctx){
 const p=pEntry(v),cls=clsOf(p),lvl=st.level,{aux,t}=keyInfo(k),res=posText(v,k,ctx);
 if(ctx.mood==="shall")return `${v.stem} → ${eulForm(v.stem,cls)} + ${lvl==="casual"?"까":"까요"} → ${res}`;
 if(ctx.mood==="suggest")return lvl==="polite"?`${v.stem} + ${aoForm(v.stem,cls).h}요 → ${res}`:lvl==="casual"?`${v.stem} + 자 → ${res}`:`${v.stem} + (으)ㅂ시다 → ${res}`;
 const L={polite:{pres:"아/어요",past:"았/었어요",fut:"(으)ㄹ 거예요"},casual:{pres:"아/어",past:"았/었어",fut:"(으)ㄹ 거야"},formal:{pres:"ㅂ니다/습니다",past:"았/었습니다",fut:"(으)ㄹ 겁니다"}}[lvl][t];
 const base=ctx.hon?`${v.hon||honBaseOf(v.stem,cls)} (honorific)`:v.stem;
 if(aux==="none")return ctx.hon?`${v.ko} → ${v.hon?v.hon+" (special honorific verb)":honBaseOf(v.stem,cls)+" (-(으)시-)"} → ${res}`:`${v.stem} + -${L} → ${res}`;
 const lab=aux==="want"&&(ctx.third||ctx.hon)?"-고 싶어 해요":AUXLAB[aux];
 const auxName={try:"Try",prog:"Ongoing",want:"Want",can:"Can",cannot:"Cannot",should:"Should"}[aux]||aux;
 const helper=ctx.hon?" (honorific -(으)시- and tense sit on the helper verb, not the main verb)":"";
 return `${v.stem} + ${lab} — ${auxName} · ${TGRP[t]}${helper} → ${res}`;
}

/* subject / particles */
const subKo=s=>(s.ko==="저"&&st.level==="casual")?"나":s.ko;
const subGl=s=>s.ko==="저"?(st.level==="casual"?"I (casual)":"I (polite)"):s.gl;
const honSubj=s=>!!s.hon&&st.mood!=="shall"&&st.mood!=="suggest";
function subjMark(s){
 const k=subKo(s);
 if(st.subj==="topic"){const p=hasFinal(k)?"은":"는";return{p,text:k+p}}
 if(honSubj(s))return{p:"께서",text:k+"께서",hon:true};
 if(k==="저")return{p:"가",text:"제가",irr:true};
 if(k==="나")return{p:"가",text:"내가",irr:true};
 const p=hasFinal(k)?"이":"가";return{p,text:k+p};
}
function whomPart(m){
 const f=hasFinal(m.ko);
 return st.whom==="hago"?"하고":st.whom==="rang"?(f?"이랑":"랑"):(f?"과":"와");
}
const whomText=m=>m.ko==="혼자"?"혼자":m.ko+whomPart(m);
function objPart(o){
 if(st.obj==="omit")return "";
 const f=hasFinal(o.ko);
 return st.obj==="topic"?(f?"은":"는"):(f?"을":"를");
}
const placePart=v=>(v&&v.need==="P")?"에":"에서";
const whWord={who:()=>"누가",what:()=>st.level==="formal"?"무엇을":"뭘",where:v=>"어디"+placePart(v),when:()=>"언제",why:()=>"왜",how:()=>"어떻게"};

/* ================= pairing rules ================= */
const adjOk=(v,s)=>v.ok.includes(s.tag||"person");
const verbGl=v=>v.gl.replace(/^to /,"").split(" / ")[0];
function blocked(slot,i,a,struct){
 struct=struct||structure;
 if(unusedSlot(slot))return st.mood==="wh"?"Replaced by the question word":"Suggestions drop the subject";
 const it=DB[slot][i];
 const g=k=>a[k]==null||k===slot?null:DB[k][a[k]];
 const s=g("S"),m=g("M"),o=g("O"),h=g("H"),v=g("V");
 if(slot==="O"){
  if(v&&(isAdj(v)||v.tr===false))return `${v.ko} doesn't take an object`;
  if(v&&!v.cats.includes(it.cat))return `${it.ko} doesn't go naturally with ${v.ko}`;
  if(m&&m.ko===it.ko)return `${it.ko} is already your “with whom”`;
  if(s&&s.ko===it.ko)return `${it.ko} is already your subject`;
 }
 if(slot==="V"){
  const adj=isAdj(it);
  if(adj&&struct!=="adj")return `${it.ko} is an adjective: use the “Subject + Adjective” structure`;
  if(!adj&&struct==="adj")return `${it.ko} is a verb: pick a verb structure (SOV, SWOV…)`;
  if(it.need==="P"&&struct==="basic")return `${it.ko} needs a place: use SWOV or a longer structure`;
  if(adj&&(st.mood==="shall"||st.mood==="suggest"))return `Adjectives can't be used for “Shall we?” or “Let's”`;
  if(!adj&&it.tr!==false&&o&&!it.cats.includes(o.cat))return `${it.ko} doesn't go naturally with ${o.ko}`;
  if(h&&h.v&&!h.v.includes(it.ko))return `${it.ko} doesn't pair with ${h.ko}`;
  if(h&&h.a&&!adj)return `${h.ko} is only used with adjectives`;
  if(s&&adj&&!adjOk(it,s))return `${it.ko} (${it.gl}) doesn't fit ${s.gl.replace(/ \(honored\)/,"")}`;
  if(s&&!adj&&s.thing)return `${s.ko} is a thing, so it can't do that: ${verbGl(it)}`;
  if(st.mood==="wh"&&st.wh==="what"&&!adj&&it.tr===false)return "뭐 (what) needs a verb with an object";
  if(it.enNeg&&(st.mood==="shall"||st.mood==="suggest"))return `${it.ko} is already negative, so it doesn't fit “Shall we?” or “Let's”`;
  if(h&&h.manner&&it.stative)return `${it.ko} doesn't pair with ${h.ko}`;
 }
 if(slot==="M"){
  if(s&&s.ko===it.ko)return `${it.ko} is already your subject`;
  if(o&&o.ko===it.ko)return `${it.ko} is already your object`;
  if(it.ko==="혼자"&&s&&s.p==="pl")return "혼자 (alone) doesn't fit “we”";
  if(it.ko==="혼자"&&h&&h.ko==="같이")return "혼자 (alone) can't combine with 같이 (together)";
  if(it.ko==="혼자"&&st.mood==="suggest")return "혼자 (alone) doesn't fit “Let's”";
  if(it.ko==="혼자"&&st.mood==="shall"&&s&&s.ko==="우리")return "혼자 (alone) doesn't fit “Shall we?”";
 }
 if(slot==="H"){
  if(v&&it.v&&!it.v.includes(v.ko))return `${it.ko} doesn't pair naturally with ${v.ko}`;
  if(it.a&&struct!=="adj")return `${it.ko} is only used with adjectives`;
  if(!it.a&&struct==="adj")return `${it.ko} describes how an action is done, not an adjective`;
  if(it.a&&v&&!isAdj(v))return `${it.ko} is only used with adjectives`;
  if(it.ko==="같이"&&m&&m.ko==="혼자")return "같이 (together) can't combine with 혼자 (alone)";
  if(it.manner&&v&&v.stative)return `${it.ko} doesn't pair naturally with ${v.ko}`;
 }
 if(slot==="S"){
  if(it.thing&&struct!=="adj")return `${it.ko} can only be a subject in “Subject + Adjective” sentences`;
  if(m&&m.ko===it.ko)return `${it.ko} is already your “with whom”`;
  if(o&&o.ko===it.ko)return `${it.ko} is already your object`;
  if(m&&m.ko==="혼자"&&it.p==="pl")return "“We” can't be 혼자 (alone)";
  if(st.mood==="shall"&&it.ko!=="저"&&it.ko!=="우리")return "“Shall we / shall I?” needs 저 or 우리 as the subject";
  if(v&&isAdj(v)&&!adjOk(v,it))return `${v.ko} (${v.gl}) doesn't fit ${it.gl.replace(/ \(honored\)/,"")}`;
  if(v&&!isAdj(v)&&it.thing)return `${it.ko} is a thing, so it can't do that: ${verbGl(v)}`;
 }
 return "";
}
function cleanup(){
 const cleared=[];
 for(let n=0;n<6;n++){
  let changed=false;
  for(const slot of ACTIVE[structure]){
   if(unusedSlot(slot))continue;
   if(sel[slot]!=null&&blocked(slot,sel[slot],activeSel())){cleared.push(DB[slot][sel[slot]].ko);sel[slot]=null;changed=true}
  }
  if(!changed)break;
 }
 return cleared;
}

/* ================= building the sentence ================= */
const destEn=p=>p.to||p.en.replace(/^(at|in) /,"to ");
function buildTokens(k,a){
 const tk=[],add=(slot,text,ph,wh)=>tk.push({slot,text,ph:!!ph,wh:!!wh});
 const m=st.mood,w=m==="wh"?st.wh:null,v=a.V!=null?V[a.V]:null;
 if(m!=="suggest"){
  if(w==="who")add("S",whWord.who(),0,1);
  else a.S!=null?add("S",subjMark(S[a.S]).text):add("S","subject",1);
 }
 if(structure==="adj"){
  if(w==="when")add("T",whWord.when(),0,1);else if(a.T!=null){const t=T[a.T];add("T",t.ko+(t.e?"에":""))}
  if(w==="why")add("H",whWord.why(),0,1);else if(a.H!=null)add("H",H[a.H].ko);
 }else{
  if(structure!=="basic"){
   let hasT=false,hasM=false,hasP=false;
   if(w==="when"){add("T",whWord.when(),0,1);hasT=true}else if(a.T!=null){const t=T[a.T];add("T",t.ko+(t.e?"에":""));hasT=true}
   if(a.M!=null){add("M",whomText(M[a.M]));hasM=true}
   if(w==="where"){add("P",whWord.where(v),0,1);hasP=true}else if(a.P!=null){add("P",P[a.P].ko+placePart(v));hasP=true}
   if(structure==="full"){if(!hasT)add("T","when",1);if(!hasP)add("P","where",1)}
   else if(!hasT&&!hasM&&!hasP)add("T","when / who with / where",1);
   else if(v&&v.need==="P"&&!hasP)add("P","where",1);
  }
  if(!(v&&(v.tr===false||isAdj(v)))){
   if(w==="what")add("O",whWord.what(),0,1);
   else a.O!=null?add("O",O[a.O].ko+objPart(O[a.O])):add("O","object",1);
  }
  if(structure==="how"){
   if(w==="why")add("H",whWord.why(),0,1);else if(w==="how")add("H",whWord.how(),0,1);
   else a.H!=null?add("H",H[a.H].ko):add("H","how",1);
  }
 }
 if(v)predicate(v,k,ctxOf(a)).forEach(p=>add(p.slot,p.t));else add("V",structure==="adj"?"adjective":"verb",1);
 return tk;
}
function missing(a){
 const out=[],w=st.mood==="wh"?st.wh:null,v=a.V!=null?V[a.V]:null;
 if(a.S==null&&st.mood!=="suggest"&&w!=="who")out.push("a subject");
 if(a.V==null)out.push(structure==="adj"?"an adjective":"a verb");
 const needO=structure!=="adj"&&(!v||(v.tr!==false&&!isAdj(v)))&&w!=="what";
 if(needO&&a.O==null)out.push("an object");
 const has=k=>a[k]!=null||(w==="where"&&k==="P")||(w==="when"&&k==="T");
 if(structure==="details"||structure==="how"){if(!has("T")&&!has("M")&&!has("P"))out.push("at least one detail (when, with whom, or where)")}
 if(structure==="full"){if(!has("T"))out.push("a time (when)");if(!has("P"))out.push("a place (where)")}
 if(v&&v.need==="P"&&(structure==="details"||structure==="how")&&!has("P"))out.push("a place (where)");
 if(structure==="how"&&a.H==null&&w!=="why"&&w!=="how")out.push("a “how” word");
 return out;
}
const isComplete=a=>missing(a).length===0;
const punct=()=>(st.mood==="yn"||st.mood==="wh"||st.mood==="shall")?"?":".";
const plain=(tk,done)=>tk.map(t=>t.text).join(" ")+(done?punct():"");
/* English */
const cap=s=>s[0].toUpperCase()+s.slice(1);
const lowerFirst=s=>s.replace(/^[A-Z]/,c=>c.toLowerCase());
const beW=(past,pp)=>past?(pp==="pl"?"were":"was"):(pp===1?"am":pp==="pl"?"are":"is");
const beN=(past,pp)=>past?(pp==="pl"?"weren't":"wasn't"):(pp===1?"am not":pp==="pl"?"aren't":"isn't");
function enVP(v,k,neg,pp,hw,adjWord,alt){
 const {aux:ax,t}=keyInfo(k),past=t==="past",fut=t==="fut",third=pp===3;
 const R=(s,aux,rest)=>({st:s,aux,rest});
 if(isAdj(v)||(v.be&&(ax==="none"||ax==="prog"))){
  const w=(hw?hw+" ":"")+(adjWord||v.en[0]);
  if(neg==="an"){
   if(fut)return R("won't be "+w,"Won't","be "+w);
   if(!past&&pp===1)return R("am not "+w,"Am","not "+w);
   return R(beN(past,pp)+" "+w,cap(beN(past,pp)),w);
  }
  if(fut)return R("will be "+w,"Will","be "+w);
  return R(beW(past,pp)+" "+w,cap(beW(past,pp)),w);
 }
 const [b,th,pa,ing]=alt||v.en;
 if(v.enNeg&&ax==="none"&&neg==="none"){
  if(fut)return R("won't know","Won't","know");
  if(past)return R("didn't know","Didn't","know");
  return R(third?"doesn't know":"don't know",third?"Doesn't":"Don't","know");
 }
 switch(ax){
  case"none":
   if(neg==="none"){if(fut)return R("will "+b,"Will",b);if(past)return R(pa,"Did",b);return R(third?th:b,third?"Does":"Do",b)}
   if(neg==="an"){if(fut)return R("won't "+b,"Won't",b);if(past)return R("didn't "+b,"Didn't",b);return R((third?"doesn't ":"don't ")+b,third?"Doesn't":"Don't",b)}
   if(fut)return R("won't be able to "+b,"Won't","be able to "+b);
   if(past)return R("couldn't "+b,"Couldn't",b);
   return R("can't "+b,"Can't",b);
  case"prog":
   if(neg==="none"){if(fut)return R("will be "+ing,"Will","be "+ing);return R(beW(past,pp)+" "+ing,cap(beW(past,pp)),ing)}
   if(neg==="an"){if(fut)return R("won't be "+ing,"Won't","be "+ing);if(!past&&pp===1)return R("am not "+ing,"Am","not "+ing);return R(beN(past,pp)+" "+ing,cap(beN(past,pp)),ing)}
   if(fut)return R("will be unable to "+b,"Will","be unable to "+b);
   return R(beW(past,pp)+" unable to "+b,cap(beW(past,pp)),"unable to "+b);
  case"want":
   if(fut)return R("will want to "+b,"Will","want to "+b);
   if(past)return R("wanted to "+b,"Did","want to "+b);
   return R((third?"wants to ":"want to ")+b,third?"Does":"Do","want to "+b);
  case"can":
   if(fut)return R("will be able to "+b,"Will","be able to "+b);
   if(past)return R("could "+b,"Could",b);
   return R("can "+b,"Can",b);
  case"cannot":
   if(fut)return R("won't be able to "+b,"Won't","be able to "+b);
   if(past)return R("couldn't "+b,"Couldn't",b);
   return R("can't "+b,"Can't",b);
  case"should":
   if(fut)return R("will have to "+b,"Will","have to "+b);
   if(past)return R("had to "+b,"Did","have to "+b);
   return R((third?"has to ":"have to ")+b,third?"Does":"Do","have to "+b);
  default:
   if(fut)return R("will try "+ing,"Will","try "+ing);
   if(past)return R("tried "+ing,"Did","try "+ing);
   return R((third?"tries ":"try ")+ing,third?"Does":"Do","try "+ing);
 }
}
function english(k,a){
 const m=st.mood,w=m==="wh"?st.wh:null,v=V[a.V],ctx=ctxOf(a),s=a.S!=null?S[a.S]:null;
 const pp=w==="who"?3:(s?s.p:"pl");
 const en=effNeg(v,k,ctx),neg=en?en.neg:"none";
 const hw=(isAdj(v)&&a.H!=null&&w!=="why")?H[a.H].en:null;
 const adjWord=isAdj(v)?(v.enPerson&&(!s||!s.thing)?v.enPerson:v.en[0]):(v.be?v.en[0]:null);
 const alt=(a.O!=null&&O[a.O].look&&v.ko==="보다")?["look at","looks at","looked at","looking at"]:null;
 const vp=enVP(v,k,neg,pp,hw,adjWord,alt);
 const others=[];
 if(!isAdj(v)){
  if(w!=="what"&&a.O!=null)others.push(O[a.O].en);
  if(structure==="how"&&a.H!=null&&w!=="why"&&w!=="how"&&H[a.H].ko!=="아직"&&!(H[a.H].ko==="같이"&&a.M!=null&&M[a.M].ko!=="혼자"))others.push(H[a.H].en);
  if(structure!=="basic"){
   if(a.M!=null){const mm=M[a.M];others.push(mm.ko==="혼자"?(pp===1?"by myself":"alone"):mm.en)}
   if(w!=="where"&&a.P!=null)others.push(v.dest?destEn(P[a.P]):P[a.P].en);
  }
 }
 if(structure!=="basic"&&w!=="when"&&a.T!=null){const poss=pp===1?"my":pp==="pl"?"our":"their";
  others.push(T[a.T].ko==="생일"?T[a.T].en.replace(/\bmy\b/,poss):T[a.T].en)}
 const mid=s?(s.enm||(s.en==="I"?"I":lowerFirst(s.en))):"";
 let txt;
 const still=(structure==="how"&&a.H!=null&&H[a.H].ko==="아직"&&w!=="why"&&w!=="how")?"still":null;
 if(m==="suggest")txt=["Let's",still,v.be?"be":(alt?alt[0]:v.en[0]),...others].filter(Boolean).join(" ")+".";
 else if(m==="shall")txt=["Shall",s&&s.ko==="저"?"I":"we",still,v.be?"be":(alt?alt[0]:v.en[0]),...others].filter(Boolean).join(" ")+"?";
 else if(m==="yn")txt=[vp.aux,mid,still,vp.rest,...others].filter(Boolean).join(" ")+"?";
 else if(m==="wh"){
  if(w==="who")txt=["Who",still,enVP(v,k,neg,3,hw,adjWord,alt).st,...others].filter(Boolean).join(" ")+"?";
  else txt=[{what:"What",where:"Where",when:"When",why:"Why",how:"How"}[w],lowerFirst(vp.aux||""),mid,still,vp.rest,...others].filter(Boolean).join(" ")+"?";
 }else{const stTxt=still?(vp.st.includes(" ")?vp.st.replace(" "," still "):"still "+vp.st):vp.st;
  txt=[s.en,stTxt,...others].filter(Boolean).join(" ")+"."}
 return cap(txt);
}

/* ================= explanations ================= */
function explain(slot,a){
 const cls=slotCls[slot];
 if(slot==="S"){
  const s=S[a.S],mk=subjMark(s),k=subKo(s),f=hasFinal(k);
  let extra="";
  if(s.hon)extra+=" As someone you respect, the verb gets the honorific ending -(으)시-.";
  if(s.ko==="저")extra=st.level==="casual"?" In casual speech, 저 (polite “I”) is replaced by 나.":" 저 is the polite word for “I”; with close friends in casual speech you'd use 나.";
  if(st.subj==="topic")return{cls,label:"Subject · topic",word:mk.text,rows:[
   ["Breakdown",`${k} + ${mk.p}`],
   ["Meaning",`${k} means “${subGl(s)}”.${extra}`],
   ["Why it's used",`${mk.p} is the topic particle: it marks who or what the sentence is about. ${k} ends in a ${f?"consonant":"vowel"} sound, so it takes ${mk.p} (은 after a consonant, 는 after a vowel). Korean often drops an obvious subject completely.`]]};
  if(mk.hon)return{cls,label:"Subject · honored",word:mk.text,rows:[
   ["Breakdown",`${k} + 께서`],["Meaning",`${k} means “${subGl(s)}”.${extra}`],
   ["Why it's used","께서 is the honorific subject particle. It replaces 이/가 for a person you respect. It looks the same after vowels and consonants. With 은/는 the particle stays 은/는 (선생님은)."]]};
  return{cls,label:"Subject",word:mk.text,rows:[
   ["Breakdown",mk.irr?`${k} → ${mk.text.slice(0,-1)} + 가`:`${k} + ${mk.p}`],
   ["Meaning",`${k} means “${subGl(s)}”.${extra}`],
   ["Why it's used",`${mk.irr?"With 이/가, 저 changes to the special form 제 and 나 changes to 내. ":""}이/가 is the subject particle: it marks who does the action, often with new information or emphasis. ${k} ends in a ${f?"consonant":"vowel"} sound, so it takes ${mk.p}${mk.irr?"":" (이 after a consonant, 가 after a vowel)"}. Switch the 은/는 ↔ 이/가 toggle to compare.`]]};
 }
 if(slot==="T"){
  const t=T[a.T];let why;
  if(t.e)why=`에 marks a point in time (“at / in / on”). Time words like ${t.ko} need 에. In SWOV sentences, time words usually come right after the topic.`;
  else if(t.ko.startsWith("매일 "))why="매일 (every day) + a time of day. Words built with 매일 work as adverbs, so they don't need 에. Time words usually come right after the topic.";
  else why=`${t.ko} works like an adverb of time, so it needs no 에. Time words usually come right after the topic.`;
  return{cls,label:"When",word:t.ko+(t.e?"에":""),rows:[
   ["Breakdown",t.e?`${t.ko} + 에`:t.ko],["Meaning",`${t.ko} means “${t.gl}”.`],["Why it's used",why]]};
 }
 if(slot==="M"){
  const m=M[a.M];
  if(m.ko==="혼자")return{cls,label:"With whom",word:"혼자",rows:[
   ["Breakdown","혼자"],["Meaning","혼자 means “alone” or “by oneself”."],
   ["Why it's used","혼자 is already an adverb, so it takes no particle (you wouldn't say 혼자하고). It sits in the details area, before the object."]]};
  const part=whomPart(m),f=hasFinal(m.ko);
  const why={
   hago:"하고 is the everyday particle for “with” (it also means “and”). It looks the same after vowels and consonants.",
   rang:`(이)랑 means “with” (and “and”) and is very common in casual conversation: 이랑 after a consonant, 랑 after a vowel. ${m.ko} ends in a ${f?"consonant":"vowel"} sound, so it takes ${part}.`,
   wa:`와/과 means “with” (and “and”) and sounds more formal or written: 과 after a consonant, 와 after a vowel. ${m.ko} ends in a ${f?"consonant":"vowel"} sound, so it takes ${part}. Try the 하고 / (이)랑 / 와·과 toggle to compare.`
  }[st.whom];
  return{cls,label:"With whom",word:m.ko+part,rows:[
   ["Breakdown",`${m.ko} + ${part}`],["Meaning",`${m.ko}${part} means “${m.en}”.`],["Why it's used",why]]};
 }
 if(slot==="P"){
  const p=P[a.P],pp=placePart(V[a.V]);
  return{cls,label:pp==="에"?"Where to / at":"Where",word:p.ko+pp,rows:[
   ["Breakdown",`${p.ko} + ${pp}`],["Meaning",`${p.ko}${pp} means “${a.V!=null&&V[a.V].dest?destEn(p):p.en}”.`],
   ["Why it's used",pp==="에"?`에 marks a destination (with 가다 “to go” and 오다 “to come”) or the place where someone is (with 있다 “to be”). 에서 would be wrong here. It looks the same after vowels and consonants.`:"에서 marks the place where an action happens. It looks the same after vowels and consonants. (With 가다 “to go” and 오다 “to come” you'd use 에 for the destination instead.)"]]};
 }
 if(slot==="O"){
  const o=O[a.O],mk=objPart(o),f=hasFinal(o.ko);
  const why=st.obj==="obj"?`${mk} is the object particle: it marks the thing the verb acts on. ${o.ko} ends in a ${f?"consonant":"vowel"} sound, so it takes ${mk} (을 after a consonant, 를 after a vowel).`
   :st.obj==="topic"?`Here 은/는 is attached to the object instead of 을/를. It turns ${o.ko} into a topic and adds contrast: it spotlights this item compared with others (“${o.gl}, at least…”). ${o.ko} ends in a ${f?"consonant":"vowel"} sound, so it takes ${mk}. Switch back to 을/를 for a neutral statement.`
   :"The particle is dropped. In casual speech, 을/를 is often left out when the meaning is obvious (커피 마셔요). In writing and formal speech, keep it.";
  return{cls,label:st.obj==="topic"?"Object · contrast":"Object",word:o.ko+mk,rows:[
   ["Breakdown",mk?`${o.ko} + ${mk}`:`${o.ko} (no particle)`],["Meaning",`${o.ko} means “${o.gl}”.`],["Why it's used",why]]};
 }
 if(slot==="H"){
  const h=H[a.H];
  return{cls,label:"How",word:h.ko,rows:[
   ["Breakdown",h.ko],["Meaning",`${h.ko} means “${h.gl}”.`],
   ["Why it's used","This is an adverb describing how the action is done. Adverbs take no particle and sit right before the verb, after the object (S-W-O-H-V)."]]};
 }
 if(slot==="N"){
  const an=st.neg==="an";
  return{cls,label:"Negation",word:an?"안":"못",rows:[
   ["Breakdown",`${an?"안":"못"} + verb`],
   ["Meaning",an?"안 means “not”. It makes a simple negative: doesn't / didn't / won't / isn't.":"못 means “cannot”. It says you are unable to do it (because of ability or circumstances): can't / couldn't / won't be able to."],
   ["Why it's used",`Put ${an?"안":"못"} directly before the verb.${a.V!=null&&isAdj(V[a.V])?" With 하다 adjectives it goes before the whole word: 안 피곤해요, not 피곤 안 해요. The noun+안+하다 split is only for 하다 verbs.":" With 하다 verbs it goes between the noun and 하다:"} 공부 ${an?"안":"못"} 해요, not ${an?"안":"못"} 공부해요. ${an?"안 covers choice or plain fact; 못 would mean “can't”.":"못 is about inability; 안 would mean “doesn't / won't”."} The long form works too: switch to “long” to see -지 ${an?"않다":"못하다"}.`]]};
 }
 const v=V[a.V],ctx=ctxOf(a),txt=predText(v,tense,ctx),adj=isAdj(v);
 const rows=[
  ["Dictionary form → this sentence",`${v.ko} → ${txt}`],
  ["Breakdown",levelBd(v,tense,ctx)],
  ["Meaning",`${v.ko} means “${v.gl}”${adj?" (an adjective)":""}.`]];
 if(ctx.mood!=="shall"&&ctx.mood!=="suggest")rows.push(["Tense / form",TN[tense].desc]);
 if(ctx.mood!=="statement")rows.push(["Sentence type",MOODD[ctx.mood]]);
 rows.push(["Speech level",LV[st.level].desc]);
 if(ctx.hon)rows.push(["Honorific",`The subject is someone you respect, so the verb gets -(으)시- (polite -(으)세요).${v.hon?` ${v.ko} has the special honorific verb ${v.hon}다.`:""}${keyInfo(tense).aux==="prog"?" In -고 있어요 the helper becomes 계시다 (-고 계세요).":""}`]);
 if(ctx.third&&keyInfo(tense).aux==="want"&&ctx.mood!=="shall"&&ctx.mood!=="suggest")rows.push(["Third person","-고 싶어요 is for “I”. For someone else you say -고 싶어 해요 (“wants to”)."]);
 const en=effNeg(v,tense,ctx);
 if(en)rows.push(["Negation",en.form==="long"
  ?`Long negation: verb stem + ${keyInfo(tense).aux==="prog"?"고 있지":"지"} + ${en.neg==="an"?"않다 (“not”)":"못하다 (“cannot”)"}. The helper ${en.neg==="an"?"않다":"못하다"} carries the tense and speech level, while the main verb stays as a stem.`
  :`Short negation: ${en.neg==="an"?"안":"못"} comes right before the verb${!adj&&v.stem.endsWith("하")?" (between the noun and 하다 for 하다 verbs)":""}. Tap ${en.neg==="an"?"안":"못"} in the sentence for details.`]);
 else if(st.neg!=="none")rows.push(["Negation","안 / 못 isn't applied here: "+(adj&&st.neg==="mot"?"못 is only for verbs.":ctx.mood==="shall"||ctx.mood==="suggest"?"this sentence type doesn't take it.":"it works with simple tenses and the progressive. For “can't”, use the -(으)ㄹ 수 없어요 form.")]);
 rows.push(["Stem changes",v.note+" The verb always comes last in a Korean sentence."]);
 return{cls,label:`${adj?"Adjective":"Verb"} · ${TN[tense].label.toLowerCase()} · ${LV[st.level].label.toLowerCase()}`,word:txt,rows};
}
const MOODD={
 yn:"Yes/no question: the ending is the same as a statement, said with rising intonation and written with “?”. In formal speech -ㅂ니다/-습니다 becomes -ㅂ니까/-습니까.",
 wh:"Question word: it takes the place of the thing you are asking about. The verb ending is the same as in a statement; in formal speech it ends in -ㅂ니까/-습니까.",
 shall:"“Shall we / shall I …?”: verb stem + -(으)ㄹ까요? (casual: -(으)ㄹ까?). It offers or invites. The subject is 우리 or 저.",
 suggest:"“Let's …”: casual -자, polite -아/어요 (said as a suggestion), formal -(으)ㅂ시다. The subject is normally dropped."
};
const WHEX={
 who:["누구 means “who”. As the subject it becomes 누가 (not 누구가). It replaces the subject.","누구 + 가 → 누가"],
 what:["뭐 / 무엇 means “what”. In speech 뭘 (뭐 + 를) is common; 무엇을 is the formal, written form. It replaces the object.","뭐 + 를 → 뭘 (formal: 무엇 + 을)"],
 where:["어디 means “where”. It takes the same particle as the place it replaces: 에서 for where an action happens, 에 for a destination or location (가다, 오다, 있다).","어디 + 에서 / 에"],
 when:["언제 means “when”. Like most time question words it takes no 에. It replaces the time word.","언제"],
 why:["왜 means “why”. It is an adverb: no particle. It sits before the verb.","왜"],
 how:["어떻게 means “how”. It is an adverb: no particle. It sits right before the verb.","어떻게"]
};
function explainWh(slot){
 const w=st.wh,word=whWord[w](activeSel().V!=null?V[activeSel().V]:null);
 return{cls:slotCls[slot],label:"Question word",word,rows:[["Breakdown",WHEX[w][1]],["Meaning",WHEX[w][0]],["Sentence type",MOODD.wh]]};
}
function slotValid(slot,a){if(st.mood==="wh"&&WHSLOT[st.wh]===slot&&a.V!=null)return true;return slot==="N"?(st.neg!=="none"&&st.negForm==="short"&&a.V!=null):a[slot]!=null}
function showExplain(slot){
 const box=$("explain"),a=activeSel();
 if(!slot||!slotValid(slot,a)){box.className="explain empty";box.textContent="Tap a highlighted word in your sentence to see its meaning and the grammar behind it.";return}
 const e=(st.mood==="wh"&&WHSLOT[st.wh]===slot)?explainWh(slot):explain(slot,a);
 box.className="explain "+e.cls;
 box.innerHTML=`<div class="eh"><span class="ew" lang="ko">${esc(e.word)}</span><span class="el">${esc(e.label)}</span><button class="btn sm" type="button" data-speak="${esc(e.word)}" aria-label="Hear ${esc(e.word)}">Hear it</button></div><dl>${e.rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>`;
}

/* ================= audio (embedded AI-generated clips) ================= */
function showAudioNote(msg){const n=$("audioNote");if(!n)return;if(msg){n.textContent=""+msg;n.hidden=false}else n.hidden=true}
function speak(text,rate,opts){
 opts=opts||{};showAudioNote("");
 if(!window.KoreanAudio){showAudioNote("Korean audio couldn't load in this browser.");
  if(opts.onMissing)opts.onMissing();return Promise.resolve({ok:false})}
 return window.KoreanAudio.playText(text,rate==null?.9:rate,{
  onEnd:()=>{showAudioNote("");if(opts.onEnd)opts.onEnd()},
  onMissing:()=>{showAudioNote("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice → Sound & motion → Download voice, or add a Gemini key. Listening will not count as wrong.");
   if(opts.onMissing)opts.onMissing()},
  onError:e=>{showAudioNote("Korean audio couldn't play here"+(e&&e.message?": "+e.message:"")+" — tap Play to try again. Listening will not count as wrong.");
   if(opts.onError)opts.onError(e)}
 });
}
const stopSpeak=()=>{try{window.KoreanAudio&&window.KoreanAudio.stop()}catch(e){}};
const currentText=()=>{const a=activeSel();return isComplete(a)?plain(buildTokens(tense,a),true):""};

/* ================= rendering ================= */
function nuances(a){
 const out=[],v=V[a.V],ctx=ctxOf(a),s=a.S!=null?S[a.S]:null,aux=keyInfo(tense).aux;
 const hasO=a.O!=null&&!(v.tr===false||isAdj(v));
 if(st.level==="casual")out.push("Casual style (반말) is for close friends, family, and people younger than you."+(s&&s.ko==="저"?" 저 becomes 나.":""));
 if(st.level==="formal")out.push("Formal style (합쇼체) is used in presentations, news, announcements and formal service speech.");
 if(st.subj==="subject"&&s&&!ctx.hon)out.push("이/가 highlights who does the action (often new information), while 은/는 sets the topic.");
 if(st.subj==="subject"&&ctx.hon)out.push("께서 is the honorific form of 이/가 for someone you respect.");
 if(st.obj==="topic"&&hasO)out.push(`은/는 on the object adds contrast: ${O[a.O].gl} in particular, compared with other things.`);
 if(st.obj==="omit"&&hasO)out.push("Dropping 을/를 is natural in casual speech, but keep it in writing and formal speech.");
 if(structure!=="basic"&&structure!=="adj"&&a.M!=null&&M[a.M].ko!=="혼자"){
  if(st.whom==="rang")out.push("(이)랑 is casual and conversational.");
  if(st.whom==="wa")out.push("와/과 sounds more formal and is common in writing.");
 }
 if(v.need==="P")out.push(`${v.ko} takes 에 for the place, not 에서.`);
 const en=effNeg(v,tense,ctx);
 if(en&&en.neg==="an")out.push("안 = simply not doing it (doesn't / won't).");
 if(en&&en.neg==="mot")out.push("못 = unable to do it (can't / couldn't).");
 if(!en&&st.neg!=="none"&&ctx.mood!=="shall"&&ctx.mood!=="suggest")out.push(isAdj(v)&&st.neg==="mot"?"못 is only used with verbs, so negation is off here.":"안 / 못 isn't used with this form, so negation is off here.");
 if(ctx.hon)out.push(`Honorific: the subject is someone you respect, so the verb takes the honorific form${v.hon?` (${v.ko} → ${v.hon}다)`:" with -(으)시-"}.`);
 if(ctx.third&&aux==="want"&&ctx.mood!=="shall"&&ctx.mood!=="suggest")out.push("For someone else, -고 싶어요 becomes -고 싶어 해요.");
 if(ctx.mood==="shall"&&st.level==="formal")out.push("-(으)ㄹ까요 is already polite, so it looks the same at the polite and formal levels.");
 if(ctx.mood==="suggest")out.push("A suggestion usually drops the subject: the “we” is understood.");
 if(ctx.mood==="wh"&&st.wh==="who")out.push("The question word 누가 replaces the subject.");
 return out;
}
function renderLegend(){
 const k=(c,l,t)=>`<span><i class="key ${c}">${l}</i> ${t}</span>`;
 let h={
  basic:k("k-S","S","Subject")+k("k-O","O","Object")+k("k-V","V","Verb"),
  details:k("k-S","S","Subject")+k("k-W","W","When / with whom / where")+k("k-O","O","Object")+k("k-V","V","Verb"),
  how:k("k-S","S","Subject")+k("k-W","W","Details")+k("k-O","O","Object")+k("k-H","H","How")+k("k-V","V","Verb"),
  full:k("k-S","S","Subject")+k("k-W","W","Time + place (+ with whom)")+k("k-O","O","Object")+k("k-V","V","Verb"),
  adj:k("k-S","S","Subject")+k("k-W","W","When (optional)")+k("k-H","H","Degree (optional)")+k("k-V","A","Adjective")}[structure];
 if(st.neg!=="none"&&st.negForm==="short")h+=k("k-N","안","Negation");
 $("legend").innerHTML=h;
}
function renderSentence(){
 const a=activeSel(),done=isComplete(a),tk=buildTokens(tense,a);
 const _ae=document.activeElement,_tokFocus=_ae&&_ae.closest&&_ae.closest("#sentence")?(_ae.dataset.tok||_ae.dataset.goto||null):null;
 $("live").innerHTML=tk.map(t=>t.ph?`<span class="ph">${esc(t.text)}</span>`:`<span class="lt ${slotCls[t.slot]}">${esc(t.text)}</span>`).join(" ")+(done?punct():"");
 $("sentence").innerHTML=tk.map(t=>t.ph
   ?`<button type="button" class="ph-big ${slotCls[t.slot]}" lang="en" data-goto="${(t.slot==="T"||t.slot==="M"||t.slot==="P")?"W":t.slot}">${esc(t.text)}</button>`
   :`<button type="button" class="token ${slotCls[t.slot]}${activeTok===t.slot?" active":""}" data-tok="${t.slot}" aria-label="${esc(t.text)}, ${slotName[t.slot]}. Press for explanation.">${esc(t.text)}</button>`).join(" ")+(done?`<span class="dot" aria-hidden="true">${punct()}</span>`:"");
 ["copy","play","playSlow","save"].forEach(id=>$(id).disabled=!done);
 $("allWrap").hidden=!done;
 const tip=$("tip");tip.hidden=true;
 const nl=$("nuance");nl.hidden=true;nl.innerHTML="";
 if(done){
  const en=english(tense,a),v=V[a.V];
  $("translation").dataset.en=en;
  $("translation").innerHTML=`<strong>English</strong>${esc(en)}`;
  $("tenseNote").textContent=`${TN[tense].label} · ${LV[st.level].label} (${LV[st.level].short}) · ${v.ko} → ${predText(v,tense,ctxOf(a))}`;
  const ns=nuances(a);if(ns.length){nl.innerHTML=ns.map(x=>`<li>${esc(x)}</li>`).join("");nl.hidden=false}
  if(a.T!=null&&structure!=="basic"){
   const t=T[a.T];
   if(t.t!=="any"&&typeof timeFits==="function"&&!timeFits({structure,st,sel:a},tense)){
    let sug={past:"past",future:"fut",present:"presProg"}[t.t];
    if(formBlocked(sug,a))sug=t.t==="present"?"pres":sug;
    tip.hidden=false;
    tip.innerHTML=`${esc(t.ko)} means “${esc(t.gl)}”, so a ${t.t} tense usually fits better. <button type="button" data-settense="${sug}">Switch to ${esc(TN[sug].label.toLowerCase())}</button>`;
   }
  }
  $("allTenses").innerHTML=TALL.filter(k=>!formBlocked(k,a)).map(k=>{
   const t2=buildTokens(k,a);
   const s=t2.map(t=>(t.slot==="V"||t.slot==="N")?`<i class="${slotCls[t.slot]}">${esc(t.text)}</i>`:esc(t.text)).join(" ")+punct();
   return `<button type="button" class="trow${k===tense?" cur":""}" data-settense="${k}" aria-pressed="${k===tense}"><span class="tl">${TN[k].label}</span><span class="ts" lang="ko">${s}</span></button>`;
  }).join("");
  if(window.__screen==="build")announce(`Korean: ${plain(tk,true)} English: ${en}`);
  trackSeen(a);
 }else{
  const miss=missing(a);
  delete $("translation").dataset.en;
  $("translation").textContent="";
  const msg=a.S==null&&a.O==null&&a.V==null?"Pick words and your sentence will start to appear here.":"Still needed: "+miss.join(", ")+".";
  $("tenseNote").textContent=msg;
  if(window.__screen==="build")announce(plain(tk.filter(t=>!t.ph),false)+(plain(tk.filter(t=>!t.ph),false)?". ":"")+msg);
 }
 if(_tokFocus&&document.activeElement!==_ae){
  const _nt=document.querySelector('#sentence [data-tok="'+_tokFocus+'"],#sentence [data-goto="'+_tokFocus+'"]')||document.querySelector("#sentence .token,#sentence .ph-big");
  if(_nt)_nt.focus({preventScroll:true});
 }
 if(activeTok&&!slotValid(activeTok,a))activeTok=null;
 showExplain(activeTok);
 renderNudge(done);
 renderTeach(a,done);
}
function refreshSegs(){
 document.querySelectorAll("[data-seg]").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.seg==="autoP"?autoP:st[b.dataset.seg])===b.dataset.val));
 $("negFormCtl").hidden=st.neg==="none";
 $("whRow").hidden=st.mood!=="wh";
}
function refreshChips(){
 const a=activeSel(),v=sel.V!=null?V[sel.V]:null;
 document.querySelectorAll(".chip").forEach(c=>{
  const slot=c.dataset.slot,i=+c.dataset.i,on=sel[slot]===i;
  const why=on?"":blocked(slot,i,a);
  c.classList.toggle("sel",on);c.classList.toggle("dis",!!why);
  c.setAttribute("aria-pressed",on);c.setAttribute("aria-disabled",!!why);c.dataset.why=why;c.title=why;
  const it=DB[slot][i];
  let ko=it.ko,gl=it.gl;
  if(slot==="S"){ko=subKo(it);gl=subGl(it);c.querySelector("b").textContent=ko;c.querySelector("small").textContent=gl}
  c.setAttribute("aria-label",`${ko}, ${gl}${on?", selected":""}${why?", unavailable: "+why:""}`);
 });
 document.querySelectorAll(".tense").forEach(b=>{
  const on=b.dataset.t===tense;b.classList.toggle("sel",on);b.setAttribute("aria-pressed",on);
  const why=formBlocked(b.dataset.t,a),txt=v&&!why?predText(v,b.dataset.t,ctxOf(a)):"—";
  b.classList.toggle("dis",!!why);b.dataset.why=why;b.title=why;b.setAttribute("aria-disabled",!!why);
  b.querySelector(".tk").textContent=txt;
  b.setAttribute("aria-label",`${TN[b.dataset.t].label}${v&&!why?": "+txt:""}${why?", unavailable: "+why:""}`);
 });
 document.querySelectorAll("[data-rove]").forEach(g=>{
  const cs=[...g.querySelectorAll(".chip")];if(!cs.length)return;
  let idx=cs.findIndex(c=>c===document.activeElement);
  if(idx<0)idx=cs.findIndex(c=>c.classList.contains("sel"));
  if(idx<0)idx=Math.min(+g.dataset.cur||0,cs.length-1);
  g.dataset.cur=idx;
  cs.forEach((c,i)=>c.tabIndex=i===idx?0:-1);
 });
 refreshSegs();
}
function fmt(n){return n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,"")+" million":n>=1e3?Math.round(n/1e3).toLocaleString()+",000":n.toLocaleString()}
function renderCombos(){
 let base=0;const subs=S.filter(x=>!x.thing).length;
 V.forEach(v=>{if(isAdj(v))return;if(v.tr===false)base+=1;else O.forEach(o=>{if(v.cats.includes(o.cat))base++})});
 let n=base*subs*TALL.length*3*5;
 if(structure==="adj"){n=V.filter(isAdj).length*S.length*(T.length+1)*(H.filter(h=>h.a).length+1)*2*3*3}
 else{
  if(structure!=="basic")n*=(T.length+1)*(M.length+1)*(P.length+1)-1;
  if(structure==="how")n*=H.length;
 }
 $("combos").innerHTML=`With this structure you can build well over <b>${fmt(n)}</b> different sentences, counting every form, 3 speech levels, negation and sentence types. Mix and match to find them!`;
}
function renderStructure(){
 document.querySelectorAll("[data-structure]").forEach(b=>{const on=b.dataset.structure===structure;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on)});
 $("bank-W").hidden=structure==="basic";
 $("bank-H").hidden=structure!=="how"&&structure!=="adj";
 $("bank-O").hidden=structure==="adj";
 document.querySelectorAll("#bank-W .sub[data-wsub]").forEach(x=>x.hidden=structure==="adj"&&x.dataset.wsub!=="T");
 $("whenTitle").textContent=structure==="full"?"When? (needed)":"When?";
 $("wherTitle").textContent=structure==="full"?"Where? (needed)":"Where?";
 $("wMini").textContent=structure==="adj"?"Optional":structure==="full"?"Time and place are both needed":"Pick one, two, or all three";
 $("hTitle").textContent=structure==="adj"?"Degree":"How";
 $("hMini").textContent=structure==="adj"?"How much? (optional)":"How is it done?";
 $("vTitle").textContent=structure==="adj"?"Adjective":"Verb";
 $("vMini").textContent=structure==="adj"?"What is it like?":"What happens? (it always goes last in Korean)";
 $("structureExample").innerHTML={
  basic:"<b>Example (SOV):</b> <span lang=ko style='color:inherit'>저는 한국어를 연습해요.</span> <span>(I practice Korean.)</span>",
  details:"<b>Example (SWOV):</b> <span lang=ko style='color:inherit'>저는 매일 저녁 혼자 한국어를 연습해요.</span> <span>(I practice Korean by myself every evening.)</span>",
  how:"<b>Example (SWOHV):</b> <span lang=ko style='color:inherit'>저는 매일 저녁 혼자 한국어를 열심히 연습해요.</span> <span>(I practice Korean diligently by myself every evening.)</span>",
  full:"<b>Example (STPOV, full sentence):</b> <span lang=ko style='color:inherit'>저는 오늘 도서관에서 책을 읽어요.</span> <span>(I read a book at the library today.)</span>",
  adj:"<b>Example (SA, adjective):</b> <span lang=ko style='color:inherit'>오늘은 날씨가 정말 좋아요.</span> <span>(The weather is really good today.) Adjectives describe a subject: no object, no 을/를.</span>"
 }[structure];
 renderCombos();
}
function fixForm(a){
 const why=formBlocked(tense,a);
 if(!why)return"";
 const old=TN[tense].label;tense="pres";
 return `Switched from “${old}” to present: ${why}.`;
}
function update(msg){const r=update_(msg);if(typeof saveUI==="function")saveUI();return r}
function update_(msg){
 const cleared=cleanup();
 const swNote=fixForm(activeSel());
 renderLegend();refreshChips();renderSentence();
 if(cleared.length)$("note").textContent=`Removed ${cleared.join(", ")} because it doesn't pair with your new choice.`;
 else if(swNote)$("note").textContent=swNote;
 else if(msg!==undefined)$("note").textContent=msg;
 $("savedBtn").textContent=`Saved (${saved.length})`;
}

/* ================= build banks ================= */
const chip=(slot,i)=>{const it=DB[slot][i];return `<button type="button" class="chip" data-slot="${slot}" data-i="${i}" aria-pressed="false"><b lang="ko">${esc(it.ko)}</b><small>${esc(it.gl)}</small></button>`};
const chipsFor=slot=>DB[slot].map((_,i)=>chip(slot,i)).join("");
const chipsWhere=(slot,fn)=>DB[slot].map((it,i)=>fn(it)?chip(slot,i):"").join("");
const seg=(key,label,opts)=>`<div class="seg" role="group" aria-label="${label}">${opts.map(([v,t])=>`<button type="button" data-seg="${key}" data-val="${v}" aria-pressed="false">${t}</button>`).join("")}</div>`;
function buildBanks(){
 $("moodBox").innerHTML=`<div class="ctl-row" style="margin-top:12px"><div class="ctl"><span>Sentence type</span>${seg("mood","Sentence type",[["statement","Statement"],["yn","Yes/no question?"],["wh","Question word?"],["shall","Shall we? -ㄹ까요?"],["suggest","Let's… -자"]])}</div></div>
  <div class="ctl-row" id="whRow" hidden><div class="ctl"><span>Question word</span>${seg("wh","Question word",Object.entries(WHW))}</div></div>`;
 $("autoBox").innerHTML=`<span>Auto-particles</span>${seg("autoP","Auto-particles",[["on","On"],["teach","Teach me"]])}<span class="hint" style="margin:0;font-size:.85rem">Particles (이/가, 을/를, 에/에서…) are chosen for you from the final consonant (받침). “Teach me” shows why.</span>`;
 $("bank-S").innerHTML=`<div class="bhead"><span class="key" aria-hidden="true">S</span><h3>Subject</h3><span class="mini">Who does it?</span>
  ${seg("subj","Subject particle",[["topic","은/는 topic"],["subject","이/가 subject"]])}</div>
  <div class="sub"><h4>People</h4><div class="chips" role="group" aria-label="Subject people" data-rove>${chipsWhere("S",x=>!x.thing)}</div></div>
  <div class="sub"><h4>Things (for adjective sentences)</h4><div class="chips" role="group" aria-label="Subject things" data-rove>${chipsWhere("S",x=>x.thing)}</div></div>`;
 $("bank-W").innerHTML=`<div class="bhead"><span class="key" aria-hidden="true">W</span><h3>Details</h3><span class="mini" id="wMini">Pick one, two, or all three</span></div>
  <div class="sub" data-wsub="T"><h4 id="whenTitle">When?</h4><div class="chips" role="group" aria-label="When words" data-rove>${chipsFor("T")}</div></div>
  <div class="sub" data-wsub="M"><div class="subh"><h4>With whom?</h4>${seg("whom","“With” particle",[["hago","하고"],["rang","(이)랑"],["wa","와/과"]])}</div><div class="chips" role="group" aria-label="With whom words" data-rove>${chipsFor("M")}</div></div>
  <div class="sub" data-wsub="P"><h4 id="wherTitle">Where?</h4><div class="chips" role="group" aria-label="Where words" data-rove>${chipsFor("P")}</div></div>`;
 let oh=`<div class="bhead"><span class="key" aria-hidden="true">O</span><h3>Object</h3><span class="mini">What is it done to?</span>
  ${seg("obj","Object particle",[["obj","을/를 object"],["topic","은/는 contrast"],["omit","omit"]])}</div>`;
 for(const c in CAT)oh+=`<div class="sub"><h4>${CAT[c]}</h4><div class="chips">${O.map((o,i)=>o.cat===c?chip("O",i):"").join("")}</div></div>`;
 const bo=$("bank-O");bo.innerHTML=oh;bo.setAttribute("data-rove","");bo.setAttribute("role","group");bo.setAttribute("aria-label","Object words");
 $("bank-H").innerHTML=`<div class="bhead"><span class="key" aria-hidden="true">H</span><h3 id="hTitle">How</h3><span class="mini" id="hMini">How is it done?</span></div><div class="chips" role="group" aria-label="How words" data-rove>${chipsFor("H")}</div>`;
 const tb=k=>`<button type="button" class="tense" data-t="${k}" aria-pressed="false"><span class="tl">${TN[k].label}</span><span class="tk" lang="ko">—</span><span class="te">${TN[k].eg}</span></button>`;
 $("bank-V").innerHTML=`<div class="bhead"><span class="key" aria-hidden="true">V</span><h3 id="vTitle">Verb</h3><span class="mini" id="vMini">What happens? (it always goes last in Korean)</span></div>
  <div class="sub"><h4>Verbs</h4><div class="chips" role="group" aria-label="Verb words" data-rove>${chipsWhere("V",v=>!isAdj(v))}</div></div>
  <div class="sub"><h4>Adjectives (use the SA structure)</h4><div class="chips" role="group" aria-label="Adjective words" data-rove>${chipsWhere("V",isAdj)}</div></div>
  <div class="ctl-row">
   <div class="ctl"><span>Speech level</span>${seg("level","Speech level",[["polite","Polite 해요"],["casual","Casual 반말"],["formal","Formal 합니다"]])}</div>
   <div class="ctl"><span>Negation</span>${seg("neg","Negation",[["none","Off"],["an","안 (not)"],["mot","못 (can't)"]])}</div>
   <div class="ctl" id="negFormCtl" hidden><span>Form</span>${seg("negForm","Negation form",[["short","Short 안 먹어요"],["long","Long -지 않아요"]])}</div>
  </div>
  ${AUXG.map(g=>`<div class="tgroup"><h4>${g.title}</h4><div class="tenses">${TENSES3.map(t=>tb(mkKey(g.id,t))).join("")}</div></div>`).join("")}`;
}
/* ----- auto-particle teaching ----- */
const FIN=["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const VOW=["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
function endsDesc(w){
 const ch=w[w.length-1];
 if(!isHangul(ch))return `${w} ends in a vowel sound`;
 const d=HG.dec(ch);
 return d.t?`${w} ends in a consonant (받침 ${FIN[d.t]})`:`${w} ends in a vowel (${VOW[d.v]})`;
}
function teachItems(a){
 const out=[],v=a.V!=null?V[a.V]:null,m=st.mood,w=m==="wh"?st.wh:null;
 if(m!=="suggest"&&w!=="who"&&a.S!=null){
  const s=S[a.S],mk=subjMark(s),k=subKo(s);
  let why;
  if(st.subj==="topic")why=`${endsDesc(k)}, so the topic particle is ${mk.p} (은 after a consonant, 는 after a vowel).`;
  else if(mk.hon)why=`${k} is a person you respect, so 께서 replaces 이/가.`;
  else if(mk.irr)why=`${k} + 가 becomes the special form ${mk.text} (저 → 제, 나 → 내 before 가).`;
  else why=`${endsDesc(k)}, so the subject particle is ${mk.p} (이 after a consonant, 가 after a vowel).`;
  out.push([mk.text,why]);
 }
 if(structure!=="adj"){
  if(structure!=="basic"){
   if(a.T!=null){const t=T[a.T];out.push([t.ko+(t.e?"에":""),t.e?`${t.ko} is a point in time, so it takes 에 (the same after vowels and consonants).`:`${t.ko} already works as an adverb of time, so it takes no particle.`])}
   if(a.M!=null&&M[a.M].ko!=="혼자"){const mm=M[a.M],p=whomPart(mm);out.push([mm.ko+p,{hago:"하고 is the same after every word.",rang:`${endsDesc(mm.ko)}, so “with” is ${p} (이랑 after a consonant, 랑 after a vowel).`,wa:`${endsDesc(mm.ko)}, so “with” is ${p} (과 after a consonant, 와 after a vowel).`}[st.whom]])}
   if(a.P!=null){const pp=placePart(v);out.push([P[a.P].ko+pp,pp==="에"?`${v.ko} points to a destination or a location, so the place takes 에, not 에서.`:"An action happens at this place, so it takes 에서 (the same after vowels and consonants)."])}
  }
  if(a.O!=null&&v&&v.tr!==false&&!isAdj(v)){
   const o=O[a.O],p=objPart(o);
   out.push([o.ko+p,st.obj==="omit"?"The particle is dropped, which is common in casual speech.":st.obj==="topic"?`${endsDesc(o.ko)}, so the contrast particle is ${p} (은 after a consonant, 는 after a vowel).`:`${endsDesc(o.ko)}, so the object particle is ${p} (을 after a consonant, 를 after a vowel).`]);
  }
 }
 return out;
}
function renderTeach(a,done){
 const box=$("teach");
 if(autoP!=="teach"||!done){box.hidden=true;return}
 const items=teachItems(a);
 if(!items.length){box.hidden=true;return}
 box.hidden=false;
 box.innerHTML=`<h4>Why these particles?</h4><ul>${items.map(x=>`<li><span lang="ko"><b>${esc(x[0])}</b></span>: ${esc(x[1])}</li>`).join("")}</ul>`;
}

/* ================= saved sentences ================= */
let saved=[];try{saved=JSON.parse(store.get("ksb_saved")||"[]");if(!Array.isArray(saved))saved=[]}catch(e){saved=[]}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
saved=saved.filter(x=>x&&typeof x==="object"&&typeof x.ko==="string");
saved.forEach(s=>{if(!s.id)s.id=uid();if(!s.box){s.box=1;s.due=0}
 try{if(s.cfg&&typeof withCfg==="function")s.en=withCfg(s.cfg,()=>english(s.cfg.tense||"pres",activeSel()))}catch(e){}});
const persist=()=>{try{const inc=JSON.parse(store.get("ksb_saved")||"[]");if(Array.isArray(inc)){const ids=new Set(saved.map(x=>x.id||x.ko+"|"+x.en));inc.forEach(x=>{if(x&&x.ko&&!ids.has(x.id||x.ko+"|"+x.en))saved.push(x)})}}catch(e){}store.set("ksb_saved",JSON.stringify(saved))};
window.addEventListener("storage",e=>{if(e.key!=="ksb_saved"||!e.newValue)return;try{const inc=JSON.parse(e.newValue);if(!Array.isArray(inc))return;const ids=new Set(saved.map(x=>x.id||x.ko+"|"+x.en));let added=0;inc.forEach(x=>{if(x&&x.ko&&!ids.has(x.id||x.ko+"|"+x.en)){saved.push(x);added++}});if(added){try{renderSaved()}catch(_){}try{paintStats()}catch(_){}}}catch(_){}});
function currentMeta(){
 const a=activeSel(),v=a.V!=null?V[a.V]:null,ctx=ctxOf(a);
 let m=`${STRUCT_LABEL[structure]} · ${TN[tense].label} · ${LV[st.level].label}`;
 if(st.mood!=="statement")m+=` · ${MOODS[st.mood]}${st.mood==="wh"?" ("+st.wh+")":""}`;
 const en=v?effNeg(v,tense,ctx):null;
 if(en)m+=` · ${en.neg==="an"?"안":"못"} negation (${en.form})`;
 if(ctx.hon)m+=" · honorific";
 return m;
}
function saveCurrent(){
 const a=activeSel();if(!isComplete(a))return;
 const ko=plain(buildTokens(tense,a),true),en=english(tense,a);
 if(saved.some(s=>s.ko===ko)){$("copyStatus").textContent="Already saved";announce("Already saved");setTimeout(()=>$("copyStatus").textContent="",1800);return}
 const cfg={structure,tense,st:{...st},sel:{...a}};
 const toks=tokParts(a).map(p=>({s:p.slot,h:p.head,t:p.tail}));
 saved.unshift({id:uid(),ko,en,meta:currentMeta(),cfg,toks,box:1,due:0});persist();renderSaved();update();
 $("copyStatus").textContent="Saved";announce("Sentence saved");setTimeout(()=>$("copyStatus").textContent="",1800);
}
const savedRevealed=new Set();
function renderSaved(){
 const l=$("slist");
 const enMode=typeof window.__ksbEnglishMode==="function"?window.__ksbEnglishMode():"blur";
 if(!saved.length){l.innerHTML='<li class="empty-saved">Nothing saved yet. Build a sentence and press Save.</li>';$("printBtn").disabled=$("dlBtn").disabled=$("clearBtn").disabled=true;{const q=$("savedSearch");if(q){q.disabled=true;q.value=""}}refreshDue();return}
 $("printBtn").disabled=$("dlBtn").disabled=$("clearBtn").disabled=false;{const q=$("savedSearch");if(q)q.disabled=false}
 refreshDue();
 l.innerHTML=saved.map((s,i)=>{
  const key=s.id||s.ko,rev=savedRevealed.has(key);
  const enHTML=enMode==="show"?`<div class="se">${esc(s.en)}</div>`
   :enMode==="hide"?`<div class="se" hidden>${esc(s.en)}</div>`
   :`<button type="button" class="se reveal-btn" data-sreveal="${i}" aria-expanded="${rev}" aria-label="${rev?"English meaning shown. Activate to hide.":"English meaning hidden for "+esc(s.ko)+". Activate to reveal."}" title="${rev?"Tap to hide":"Tap to reveal"}"><span class="blur-en${rev?" revealed":""}"${rev?"":' aria-hidden="true"'}>${esc(s.en)}</span><span class="reveal-cap" aria-hidden="true">${rev?"tap to hide":"tap to reveal"}</span></button>`;
  return `<li class="sitem"><div><div class="sk" lang="ko">${esc(s.ko)}</div>${enHTML}<div class="sm">${esc(s.meta)}</div><div class="sm rv no-print">Review: ${(s.due||0)<=Date.now()?"due now":relTime(s.due)}</div></div>
  <div class="sb no-print">${s.cfg?`<button type="button" class="btn sm" data-sopen="${i}" aria-label="Open ${esc(s.ko)} in the builder">Edit</button>`:""}<button type="button" class="btn sm" data-sspeak="${i}" aria-label="Listen to ${esc(s.ko)}">Listen</button><button type="button" class="btn sm" data-sdel="${i}" aria-label="Delete ${esc(s.ko)}">Delete</button></div></li>`}).join("");
}
function printSaved(){
 if(!saved.length)return;
 $("printDate").textContent=new Date().toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"})+` · ${saved.length} sentence${saved.length>1?"s":""}`;
 document.body.classList.add("print-saved");
 setTimeout(()=>{window.print()},60);
 setTimeout(()=>document.body.classList.remove("print-saved"),90000);
}
window.addEventListener("afterprint",()=>document.body.classList.remove("print-saved"));
function downloadTxt(){
 const txt="오늘의 문장\n"+new Date().toLocaleDateString()+"\n\n"+saved.map((s,i)=>`${i+1}. ${s.ko}\n   ${s.en}\n   (${s.meta})`).join("\n\n")+"\n";
 const blob=new Blob([txt],{type:"text/plain;charset=utf-8"}),a=document.createElement("a");
 a.href=URL.createObjectURL(blob);a.download="todays-sentence.txt";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

/* ================= actions ================= */
function validSel(a,struct){
 const sv={...sel},ss=structure;
 try{
  structure=struct;for(const k in sel)sel[k]=a[k]==null?null:a[k];
  const b=activeSel();
  for(const k of ACTIVE[struct])if(b[k]!=null&&blocked(k,b[k],b,struct))return false;
  return missing(b).length===0;
 }finally{structure=ss;Object.assign(sel,sv)}
}
function genSelInner(struct,opts){
 const alone=M.findIndex(m=>m.ko==="혼자"),ri=n=>Math.floor(Math.random()*n),f=()=>Math.random()<.55;
 const verbs=V.map((v,i)=>i).filter(i=>struct==="adj"?isAdj(V[i]):!isAdj(V[i]));
 const degs=H.map((h,i)=>h.a?i:-1).filter(i=>i>=0);
 for(let n=0;n<900;n++){
  const a={S:null,T:null,M:null,P:null,O:null,H:null,V:null};
  a.V=rand(verbs);const vv=V[a.V];a.S=ri(S.length);
  if(struct==="adj"){
   if(f())a.T=ri(T.length);
   if(Math.random()<.4)a.H=rand(degs);
  }else{
   if(vv.tr!==false){const os=O.map((o,i)=>vv.cats.includes(o.cat)?i:-1).filter(i=>i>=0);a.O=rand(os)}
   if(struct!=="basic"){
    if(struct==="full"){a.T=ri(T.length);a.P=ri(P.length);if(f())a.M=ri(M.length)}
    else{if(f())a.T=ri(T.length);if(f())a.M=ri(M.length);if(f()||vv.need==="P")a.P=ri(P.length)}
    if(opts.needM)a.M=rand(M.map((m,i)=>i!==alone?i:-1).filter(i=>i>=0));
    if(a.T==null&&a.M==null&&a.P==null)a.P=ri(P.length);
   }
   if(struct==="how")a.H=ri(H.length);
  }
  if(validSel(a,struct))return a;
 }
 return null;
}
function genSel(struct,opts){
 opts=opts||{};
 return withCfg({structure:struct,tense:"pres",st:{...DEF_ST,...(opts.st||{})},sel:{}},()=>genSelInner(struct,opts));
}
function randomize(){
 const a=genSelInner(structure,{});if(!a)return;
 for(const k in sel)sel[k]=a[k]!==undefined?a[k]:null;
 activeTok=null;update("Random sentence! Tap any word to change it.");
}
function resetAll(){
 for(const k in sel)sel[k]=null;
 tense="pres";activeTok=null;Object.assign(st,DEF_ST);
 structure="basic";renderStructure();update("Started over.");
}
const whOK=(w,sx)=>({who:true,what:sx!=="adj",where:["details","how","full"].includes(sx),when:sx!=="basic",why:sx==="how"||sx==="adj",how:sx==="how"}[w]);
function setStructure(sx){
 structure=sx;let note="";
 if(st.mood==="wh"&&!whOK(st.wh,sx)){st.wh="who";note="Question word reset to 누구 (who) because the new structure doesn't have that slot."}
 if((st.mood==="shall"||st.mood==="suggest")&&sx==="adj"){st.mood="statement";note="Adjectives can't be used for “Shall we?” or “Let's”, so the sentence type is back to statement."}
 renderStructure();update(note);
}
function whChanged(){
 const w=st.wh;
 if(w==="where"&&(structure==="basic"||structure==="adj"))structure="details";
 else if(w==="when"&&structure==="basic")structure="details";
 else if(w==="why"&&(structure==="basic"||structure==="details"||structure==="full"))structure="how";
 else if(w==="how"&&structure!=="how")structure="how";
 else if(w==="what"&&structure==="adj")structure="basic";
 renderStructure();
}
function moodChanged(){
 if(st.mood==="shall"||st.mood==="suggest"){tense="pres";if(structure==="adj"){structure="basic";renderStructure()}if(sel.V!=null&&isAdj(V[sel.V]))sel.V=null;if(st.subj==="subject")st.subj="topic"}
 if(st.mood==="wh")whChanged();
}
function cycle(arr,cur,d){return arr[(arr.indexOf(cur)+d+arr.length)%arr.length]}
async function copySentence(){
 const txt=currentText();if(!txt)return;
 try{await navigator.clipboard.writeText(txt)}catch(e){
  const ta=document.createElement("textarea");ta.value=txt;document.body.appendChild(ta);ta.select();
  try{document.execCommand("copy")}catch(_){}ta.remove();
 }
 $("copyStatus").textContent="Copied!";announce("Copied");setTimeout(()=>$("copyStatus").textContent="",1800);
}

/* ================= theme & text size ================= */
let themeMode=store.get("ksb_theme")||"dark";
const mq=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null;
function applyTheme(){
 const dark=themeMode==="dark"||(themeMode==="auto"&&mq&&mq.matches);
 document.documentElement.dataset.theme=dark?"dark":"light";
 const _tq=document.getElementById("themeQuick");if(_tq){_tq.innerHTML=dark?'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>':'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/></svg>';const _next={auto:"dark",dark:"light",light:"auto"}[themeMode];_tq.setAttribute("aria-label","Colour theme: "+themeMode+(themeMode==="auto"?" ("+(dark?"dark":"light")+" now)":"")+". Press for "+_next+".");_tq.title="Theme: "+themeMode+" — press for "+_next}
 document.querySelectorAll('[data-set="theme"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.val===themeMode)));
}
window.__ksbSetThemeMode=function(v){if(["auto","dark","light"].includes(v)){themeMode=v;applyTheme()}};
function cycleTheme(){themeMode=cycle(["auto","dark","light"],themeMode,1);store.set("ksb_theme",themeMode);store.set("ksb_prefs_at",String(Date.now()));applyTheme();document.querySelectorAll('[data-set="theme"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.val===themeMode)));const _tq=document.getElementById("themeQuick");if(_tq){_tq.setAttribute("aria-label","Colour theme: "+themeMode+". Press to change.");_tq.title="Theme: "+themeMode}announce("Theme: "+themeMode)}
if(mq)(mq.addEventListener?mq.addEventListener("change",applyTheme):mq.addListener(applyTheme));
function setFs(v){
 v=Math.max(.85,Math.min(1.5,Math.round(v*20)/20));
 document.documentElement.style.setProperty("--fs",v);const _fs=$("fs"),_fo=$("fsOut");if(_fs)_fs.value=v;if(_fo)_fo.textContent=Math.round(v*100)+"%";store.set("ksb_fs",v);
}

/* ================= tour ================= */
const TOUR=[
 {id:"screen-home",t:"1 · Home",b:"Your dashboard: Continue where you left off, a recommended 3-minute session tuned to your weakest topics, streak and XP. Solid A2 first — B1 comes later as its own units."},
 {id:"screen-build",t:"2 · Build",b:"One step at a time: structure, who, details, what, verb and form. Tap chips and watch the sentence build at the top (or in the dock on your phone). Particles and endings are added for you; colours show which part is which."},
 {id:"sentenceBar",t:"3 · Say it",b:"Listen, slow it down, save it, copy it. The English is blurred — guess first, tap to reveal. Tap any Korean word to see why it looks that way."},
 {id:"screen-practice",t:"4 · Practice",b:"Recommended mixes Translate, Listen, Read, Type, Speak, Review and your mistakes. Hints come before answers, explanations after mistakes, and missed items return later in the session."},
 {id:"topbar",t:"5 · Make it yours",b:"Search words, grammar and saved sentences with Ctrl+K. Theme, text size, sounds and backup live in Settings. Your data stays in this browser; Korean audio uses your device's built-in voice by default, and online conversation replies you send to your chosen AI provider."}
];
let tourOn=false,tourI=0,tourPrevFocus=null;
function tourShow(){
 document.querySelectorAll(".tour-hl").forEach(e=>e.classList.remove("tour-hl"));
 const s=TOUR[tourI];
 const _scr={"screen-home":"home","screen-build":"build","sentenceBar":"build","screen-practice":"practice","topbar":"home"}[s.id]||"home";
 const _sch=window.__ksbSchedule;
 const _locked=_sch&&!_sch.free()&&_scr!=="home"&&!_sch.allowed(_scr);
 if(window.__ksbApp&&window.__ksbApp.showScreen)window.__ksbApp.showScreen(_locked?"home":_scr,false);
 try{history.replaceState(null,"","#"+(_locked?"home":_scr))}catch(e){}
 const el=$(_locked?"topbar":s.id)||$("topbar");el.classList.add("tour-hl");
 $("tourTitle").textContent=s.t;$("tourBody").textContent=s.b;
 $("tourDots").innerHTML=TOUR.map((_,i)=>`<i class="${i===tourI?"on":""}"></i>`).join("");
 $("tourBack").hidden=tourI===0;$("tourNext").textContent=tourI===TOUR.length-1?"Done":"Next";
 try{el.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"nearest"})}catch(e){}
 announce(`${s.t}. ${s.b}`);
}
function startTour(){if(!window.__ksbApp||!window.__ksbApp.showScreen){if((startTour._wait=(startTour._wait||0)+1)<=50){setTimeout(startTour,100);return}}startTour._wait=0;if(window.__ksbApp&&window.__ksbApp.micStopAll)window.__ksbApp.micStopAll();tourPrevFocus=document.activeElement;tourOn=true;tourI=0;if(window.__ksbApp&&window.__ksbApp.showScreen)window.__ksbApp.showScreen("home",false);$("tour").hidden=false;tourShow();$("tourNext").focus()}
function endTour(){
 tourOn=false;try{history.replaceState(null,"","#home")}catch(e){}$("tour").hidden=true;document.querySelectorAll(".tour-hl").forEach(e=>e.classList.remove("tour-hl"));
 store.set("ksb_tour_done","1");
 if(tourPrevFocus&&tourPrevFocus.focus)try{tourPrevFocus.focus()}catch(e){}
}
const tourNext=()=>{if(tourI>=TOUR.length-1)endTour();else{tourI++;tourShow()}};
const tourBack=()=>{if(tourI>0){tourI--;tourShow()}};

/* ================= practice: shared helpers ================= */
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function withCfg(cfg,fn){
 const sv={structure,tense,activeTok,st:{...st},sel:{...sel}};
 try{
  structure=cfg.structure;tense=cfg.tense;activeTok=null;Object.assign(st,{...DEF_ST,...cfg.st});
  for(const k in sel)sel[k]=cfg.sel[k]==null?null:cfg.sel[k];
  return fn();
 }finally{
  structure=sv.structure;tense=sv.tense;activeTok=sv.activeTok;Object.assign(st,sv.st);
  for(const k in sel)sel[k]=sv.sel[k];
 }
}
function loadConfig(cfg,msg){
 structure=cfg.structure;tense=cfg.tense;Object.assign(st,{...DEF_ST,...cfg.st});
 for(const k in sel)sel[k]=cfg.sel[k]==null?null:cfg.sel[k];
 activeTok=null;renderStructure();update(msg||"");
}
// split each token of a complete sentence into a fixed head and a tail (particle / ending) that can be hidden
function tokParts(a){
 const tk=buildTokens(tense,a),out=[],v=a.V!=null?V[a.V]:null;
 for(const t of tk){
  let head=t.text,tail="";
  if(t.ph){out.push({slot:t.slot,head,tail,ph:true});continue}
  if(t.wh){out.push({slot:t.slot,head:"",tail:t.text,wh:true});continue}
  if(t.slot==="S"){const mk=subjMark(S[a.S]);if(mk.irr){head="";tail=t.text}else{head=t.text.slice(0,t.text.length-mk.p.length);tail=mk.p}}
  else if(t.slot==="O"){const p=objPart(O[a.O]);if(p){head=t.text.slice(0,-p.length);tail=p}}
  else if(t.slot==="M"){if(M[a.M].ko!=="혼자"){const p=whomPart(M[a.M]);head=t.text.slice(0,-p.length);tail=p}}
  else if(t.slot==="T"&&a.T!=null&&T[a.T].e){head=t.text.slice(0,-1);tail="에"}
  else if(t.slot==="P"){const pp=placePart(v);head=t.text.slice(0,-pp.length);tail=pp}
  else if(t.slot==="N"){head="";tail=t.text}
  else if(t.slot==="V"&&v){let i=0;while(i<t.text.length&&i<v.stem.length&&t.text[i]===v.stem[i])i++;head=t.text.slice(0,i);tail=t.text.slice(i)}
  out.push({slot:t.slot,head,tail});
 }
 return out;
}
function fillRandom(){
 const ri=l=>Math.floor(Math.random()*l.length);
 for(let n=0;n<700;n++){
  const a={...activeSel()},need=ACTIVE[structure].filter(k=>!unusedSlot(k));
  if(a.V==null)a.V=ri(V);
  const v=V[a.V];
  if(a.O==null&&!unusedSlot("O")&&structure!=="adj"&&!isAdj(v)&&v.tr!==false){const os=O.map((o,i)=>v.cats.includes(o.cat)?i:-1).filter(i=>i>=0);a.O=rand(os)}
  if(a.S==null&&!unusedSlot("S"))a.S=ri(S);
  if(structure==="full"){if(a.T==null&&!unusedSlot("T"))a.T=ri(T);if(a.P==null&&!unusedSlot("P"))a.P=ri(P)}
  else if(structure==="details"||structure==="how"){if(a.T==null&&a.M==null&&a.P==null&&!unusedSlot("P"))a.P=ri(P);if(v.need==="P"&&a.P==null&&!unusedSlot("P"))a.P=ri(P)}
  if(structure==="how"&&a.H==null&&!unusedSlot("H"))a.H=ri(H);
  need.forEach(k=>{if(a[k]===undefined)a[k]=null});
  if(need.every(k=>a[k]==null||!blocked(k,a[k],a))&&isComplete(a)){need.forEach(k=>sel[k]=a[k]);return true}
 }
 return false;
}

/* ================= progress tracking ================= */
let prog={seen:{},quiz:{},ch:{done:0,gaveUp:0},rv:{reviewed:0},conf:{},hist:[],miss:[],time:null,meta:null,resume:null};
try{const rawProg=store.get("ksb_progress");const p=JSON.parse(rawProg||"null");
 if(rawProg&&(!p||typeof p!=="object"||Array.isArray(p))){try{localStorage.setItem("ksb_progress_corrupt",rawProg.slice(0,200000))}catch(e){}}if(p&&typeof p==="object"){prog.seen=p.seen||{};prog.quiz=p.quiz||{};Object.assign(prog.ch,p.ch||{});Object.assign(prog.rv,p.rv||{});prog.conf=p.conf||{};prog.hist=Array.isArray(p.hist)?p.hist.filter(h=>Array.isArray(h)&&isFinite(h[0])).slice(-1500):[];prog.miss=Array.isArray(p.miss)?[...new Map(p.miss.filter(m=>m&&typeof m==="object"&&m.ko).map(m=>[m.k||(m.type+"|"+m.ko),m])).values()].sort((a,b)=>(b.t||0)-(a.t||0)).slice(0,300):[];Object.keys(prog.quiz||{}).forEach(k=>{const q=prog.quiz[k];if(!Array.isArray(q))delete prog.quiz[k]});if(Array.isArray(prog.seen))prog.seen={};if(Array.isArray(prog.quiz))prog.quiz={};if(Array.isArray(prog.conf))prog.conf={};prog.time=p.time&&typeof p.time==="object"?p.time:null;prog.meta=p.meta&&typeof p.meta==="object"?p.meta:null;prog.resume=p.resume&&typeof p.resume==="object"?p.resume:null}}catch(e){try{const r=store.get("ksb_progress");if(r)localStorage.setItem("ksb_progress_corrupt",r.slice(0,200000))}catch(e2){}}
let __quotaWarned=false,__saveTimer=null;
const saveProgSync=()=>{__saveTimer=null;try{try{const st=JSON.parse(localStorage.getItem("ksb_progress")||"null");
 if(st&&st.time&&prog.time){prog.time.days=prog.time.days||{};for(const k in (st.time.days||{}))prog.time.days[k]=Math.max(prog.time.days[k]||0,st.time.days[k]||0);
  prog.time.sessions=Math.max(prog.time.sessions||0,st.time.sessions||0);prog.time.sessionsLegacy=Math.max(prog.time.sessionsLegacy||0,st.time.sessionsLegacy||0);
  prog.time.lastSessionAt=Math.max(prog.time.lastSessionAt||0,st.time.lastSessionAt||0)}
 const ss=st&&st.meta&&st.meta.b1plus&&st.meta.b1plus.study&&st.meta.b1plus.study.days,ds=prog.meta&&prog.meta.b1plus&&prog.meta.b1plus.study&&prog.meta.b1plus.study.days;
 if(ss&&ds)for(const k in ss){const x=ds[k]||{auto:0,manual:0},y=ss[k]||{};ds[k]={auto:Math.max(x.auto||0,y.auto||0),manual:(Math.abs(y.manual||0)>Math.abs(x.manual||0)?y.manual:x.manual)||0}}
}catch(e2){}localStorage.setItem("ksb_progress",JSON.stringify(prog))}
 catch(e){if(!__quotaWarned){__quotaWarned=true;
  setTimeout(()=>{try{if(window.toast)toast("Storage full — progress could not be saved. Download a backup and free space.")}catch(e2){}},500)}}};
const saveProg=()=>{if(__saveTimer)clearTimeout(__saveTimer);__saveTimer=setTimeout(saveProgSync,80)};
const flushProg=()=>{if(__saveTimer){clearTimeout(__saveTimer);saveProgSync()}};
const cancelProgSave=()=>{if(__saveTimer){clearTimeout(__saveTimer);__saveTimer=null}};
window.__ksbFlushProg=flushProg;window.__ksbCancelProgSave=cancelProgSave;
window.addEventListener("pagehide",flushProg,{passive:true});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushProg()});
const isEuStem=v=>{const s=v.stem,c=s[s.length-1];if(!/[가-힣]/.test(c))return false;const d=HG.dec(c);return d.v===18&&d.t===0&&clsOf(pEntry(v))==="reg"};
function verbPats(v){
 const cls=clsOf(pEntry(v)),p=[isEuStem(v)?"eu":cls];
 if(isAdj(v))p.push("adj");
 return p;
}
const FEATS=[
 {key:"subj:topic",g:"Particles",label:"은/는 on the subject",desc:"the topic marker"},
 {key:"subj:subject",g:"Particles",label:"이/가 on the subject",desc:"the subject marker (also 제가 and 내가)"},
 {key:"obj:obj",g:"Particles",label:"을/를 on the object",desc:"the object marker"},
 {key:"obj:topic",g:"Particles",label:"은/는 on the object",desc:"adds contrast"},
 {key:"obj:omit",g:"Particles",label:"Dropping 을/를",desc:"common in casual speech"},
 {key:"whom:hago",g:"Particles",label:"하고 (with)",desc:"the everyday “with”"},
 {key:"whom:rang",g:"Particles",label:"(이)랑 (with)",desc:"the casual “with”"},
 {key:"whom:wa",g:"Particles",label:"와/과 (with)",desc:"the formal, written “with”"},
 ...TALL.map(k=>({key:"tense:"+k,g:"Tenses and forms",label:TN[k].label,desc:"“"+TN[k].eg+"”"})),
 {key:"level:polite",g:"Speech levels",label:"Polite 해요",desc:"the everyday default"},
 {key:"level:casual",g:"Speech levels",label:"Casual 반말",desc:"for close friends and younger people"},
 {key:"level:formal",g:"Speech levels",label:"Formal 합니다",desc:"for news, speeches and formal service"},
 {key:"neg:an-short",g:"Negation",label:"안 + verb",desc:"“not”, short form"},
 {key:"neg:an-long",g:"Negation",label:"-지 않아요",desc:"“not”, long form"},
 {key:"neg:mot-short",g:"Negation",label:"못 + verb",desc:"“cannot”, short form"},
 {key:"neg:mot-long",g:"Negation",label:"-지 못해요",desc:"“cannot”, long form"},
 {key:"struct:basic",g:"Sentence structure",label:"SOV",desc:"subject, object, verb"},
 {key:"struct:details",g:"Sentence structure",label:"SWOV",desc:"adds when, with whom, where"},
 {key:"struct:how",g:"Sentence structure",label:"SWOHV",desc:"adds a “how” word"},
 {key:"struct:full",g:"Sentence structure",label:"STPOV",desc:"subject, time, place, object, verb"},
 {key:"struct:adj",g:"Sentence structure",label:"SA",desc:"subject + adjective, like 날씨가 좋아요"},
 {key:"mood:yn",g:"Sentence types",label:"Yes/no question",desc:"“Do you eat rice?”"},
 {key:"mood:wh",g:"Sentence types",label:"Question words",desc:"누구, 뭐, 어디, 언제, 왜, 어떻게"},
 {key:"mood:shall",g:"Sentence types",label:"Shall we? (-ㄹ까요?)",desc:"offers and invitations"},
 {key:"mood:suggest",g:"Sentence types",label:"Let's… (-아요, -자)",desc:"suggestions"},
 {key:"hon:verb",g:"Honorifics",label:"Honorific verbs",desc:"가시다, 드시다, 계시다, 주무시다"},
 {key:"hon:kkeseo",g:"Honorifics",label:"께서 (honored subject)",desc:"the honorific subject particle"},
 {key:"verb:reg",g:"Verb patterns",label:"Regular verbs",desc:"먹다, 보다, 사다 and similar"},
 {key:"verb:ha",g:"Verb patterns",label:"하다 verbs",desc:"공부하다, 연습하다"},
 {key:"verb:l",g:"Verb patterns",label:"ㄹ-stem verb",desc:"만들다 (the ㄹ drops before ㅂ)"},
 {key:"verb:d",g:"Verb patterns",label:"ㄷ-irregular verb",desc:"듣다 (ㄷ becomes ㄹ before a vowel)"},
 {key:"verb:eu",g:"Verb patterns",label:"ㅡ-stem verbs",desc:"쓰다, 크다, 바쁘다 (the ㅡ drops)"},
 {key:"verb:b",g:"Verb patterns",label:"ㅂ-irregular",desc:"춥다 → 추워요"},
 {key:"verb:adj",g:"Verb patterns",label:"Adjectives",desc:"좋다, 크다, 맛있다 (they work like verbs)"},
 {key:"skill:listen",g:"Skills",label:"Listening",desc:"understand a spoken sentence"},
 {key:"skill:read",g:"Skills",label:"Reading",desc:"read Korean without help"},
 {key:"skill:fix",g:"Skills",label:"Spotting mistakes",desc:"fix a wrong sentence"},
 {key:"skill:type",g:"Skills",label:"Typing",desc:"type Korean with the Hangul keyboard"},
 {key:"skill:dictation",g:"Skills",label:"Dictation",desc:"type a short sentence you hear"},
 {key:"skill:speak",g:"Skills",label:"Speaking",desc:"shadow a sentence out loud"}
];
const FEAT=Object.fromEntries(FEATS.map(f=>[f.key,f]));
const NUDGE_FIRST=["subj:subject","tense:past","tense:fut","struct:details","whom:rang","neg:an-short","level:casual","neg:mot-short","mood:yn","struct:adj","level:formal","whom:wa","tense:presProg","tense:wantPres","tense:canPres","mood:wh","obj:topic","neg:an-long","neg:mot-long","struct:how","struct:full","hon:verb","mood:shall","mood:suggest","tense:shouldPres","tense:tryPres","verb:ha","verb:l","verb:d","verb:eu","verb:b","tense:pastProg","tense:futProg","hon:kkeseo","obj:omit"];
const ORDERED=[...NUDGE_FIRST.map(k=>FEAT[k]),...FEATS.filter(f=>!NUDGE_FIRST.includes(f.key))];
const mastered=k=>{const q=prog.quiz[k];return !!q&&q[1]>=3&&q[0]/q[1]>=.7};
const weak=k=>{const q=prog.quiz[k];return !!q&&q[1]>=3&&q[0]/q[1]<.7};
const touched=k=>!!prog.seen[k]||(!!prog.quiz[k]&&prog.quiz[k][1]>0);
/* adaptive weight: missed often or never seen means more likely */
const featW=k=>{const q=prog.quiz[k];if(mastered(k))return .5;if(weak(k))return 4;if(q&&q[1]>0)return 1+2*(1-q[0]/q[1]);return touched(k)?2.5:3};
let FORCE_FEAT=null;
function pickW(items,keyFn){
 if(FORCE_FEAT){const m=items.find(x=>keyFn(x)===FORCE_FEAT);if(m!==undefined)return m}
 if(!ADAPT)return rand(items);
 const w=items.map(x=>featW(keyFn(x))),tot=w.reduce((s,x)=>s+x,0);let r=Math.random()*tot;
 for(let i=0;i<items.length;i++){r-=w[i];if(r<=0)return items[i]}
 return items[items.length-1];
}
let ADAPT=true;
function featuresOf(a){
 const v=V[a.V],ctx=ctxOf(a),f=["tense:"+tense,"level:"+st.level,"struct:"+structure];
 verbPats(v).forEach(p=>f.push("verb:"+p));
 f.push("subj:"+st.subj);
 if(a.O!=null&&!isAdj(v)&&v.tr!==false)f.push("obj:"+st.obj);
 if(st.mood!=="statement")f.push("mood:"+st.mood);
 if(ctx.hon){f.push("hon:verb");if(st.subj==="subject"&&a.S!=null&&honSubj(S[a.S]))f.push("hon:kkeseo")}
 const en=effNeg(v,tense,ctx);
 if(en)f.push(`neg:${en.neg}-${en.form}`);
 if(structure!=="basic"&&structure!=="adj"&&a.M!=null&&M[a.M].ko!=="혼자")f.push("whom:"+st.whom);
 return f;
}
function trackSeen(a){
 let ch=false;
 featuresOf(a).forEach(k=>{if(FEAT[k]&&!prog.seen[k]){prog.seen[k]=Date.now();ch=true}});
 if(ch){saveProg();if(curTab==="progress")renderProgress()}
}
function recordQuiz(key,ok){
 if(!FEAT[key])return;
 const q=prog.quiz[key]||(prog.quiz[key]=[0,0]);q[1]++;if(ok)q[0]++;
 prog.hist.push([Date.now(),key,ok?1:0]);if(prog.hist.length>1500)prog.hist.splice(0,prog.hist.length-1500);
 saveProg();
}
function renderNudge(done){
 const n=$("nudge");
 if(!done||store.get("ksb_nudge_off")==="1"){n.hidden=true;return}
 const f=ORDERED.find(f=>!touched(f.key)&&f.g!=="Skills");
 if(!f){n.hidden=true;return}
 n.hidden=false;
 n.innerHTML=`Not tried yet: ${esc(f.label)}, ${esc(f.desc)}. <button type="button" data-try="${f.key}">Try it</button><button type="button" data-nudgeoff="1">Hide suggestions</button>`;
}
const SKILL_TAB={listen:"listen",read:"read",fix:"fix"};
function applyFeature(key){
 const [k,v]=key.split(":");
 if(k==="skill"){switchTab(SKILL_TAB[v],true);scrollToEl($("practiceCard"),"start");return}
 if(k!=="mood"&&st.mood!=="statement"){st.mood="statement"}
 let forceS=null,forceV=null;
 if(k==="subj")st.subj=v;
 else if(k==="obj"){st.obj=v;if(structure==="adj"){structure="basic";renderStructure()}}
 else if(k==="whom"){st.whom=v;if(structure==="basic"||structure==="adj"){structure="details";renderStructure()}}
 else if(k==="tense"){tense=v;if(keyInfo(v).aux!=="none"&&structure==="adj"){structure="basic";renderStructure()}}
 else if(k==="level")st.level=v;
 else if(k==="neg"){const [n,f]=v.split("-");st.neg=n;st.negForm=f;if(n==="mot"&&structure==="adj"){structure="basic";renderStructure()}if(keyInfo(tense).aux!=="none"&&keyInfo(tense).aux!=="prog")tense="pres"}
 else if(k==="struct"){structure=v;renderStructure()}
 else if(k==="mood"){st.mood=v;if(v==="wh")st.wh="who";moodChanged()}
 else if(k==="hon"){
  const hs=S.map((s,i)=>s.hon?i:-1).filter(i=>i>=0);forceS=rand(hs);
  if(v==="kkeseo")st.subj="subject";
 }
 else if(k==="verb"){
  const c=V.map((x,i)=>verbPats(x).includes(v)?i:-1).filter(i=>i>=0);forceV=rand(c);
  if(isAdj(V[forceV])){structure="adj";renderStructure()}
  else{if(structure==="adj"){structure="basic";renderStructure()}if(V[forceV].need==="P"&&structure==="basic"){structure="details";renderStructure()}}
 }
 if(forceS!=null)sel.S=forceS;
 if(forceV!=null)sel.V=forceV;
 if(k==="obj"&&sel.V!=null&&(V[sel.V].tr===false||isAdj(V[sel.V])))sel.V=null;
 for(let i=0;i<80;i++){
  cleanup();
  if(fillRandom()){
   let a=activeSel();
   if(k==="whom"&&(a.M==null||M[a.M].ko==="혼자")){
    const c=M.map((m,j)=>m.ko!=="혼자"&&!blocked("M",j,{...a,M:null})?j:-1).filter(j=>j>=0);
    if(c.length)sel.M=rand(c);a=activeSel();
   }
   const bad=formBlocked(tense,a)||(k==="obj"&&a.O==null)||(k==="whom"&&(a.M==null||M[a.M].ko==="혼자"||!isComplete(a)))||(k==="hon"&&!(a.S!=null&&S[a.S].hon));
   if(!bad)break;
   if(k==="tense"){sel.V=null;sel.S=null}
   else if(formBlocked(tense,a))tense="pres";
   else if(k==="obj"){sel.V=null}
   else if(k==="whom"){sel.M=null}
   else if(k==="hon"){sel.S=forceS;sel.O=null;sel.M=null}
  }else{
   for(const s in sel)if(s!=="V"&&s!=="S")sel[s]=null;
   if(forceS==null)sel.S=null;if(forceV==null)sel.V=null;
  }
 }
 update("Trying: "+FEAT[key].label);
 scrollToEl($("stepFinal"),"start");
}

/* ================= practice: tabs ================= */
let curTab="session";window.__ksbTabName="session";
function switchTab(name,focus){
 try{if(window.KoreanAudio)window.KoreanAudio.stop()}catch(e){}
 const _tabEl=document.querySelector('.tab[data-tab="'+name+'"]');
 if(!_tabEl||(_tabEl.hidden&&name!=="backup")||_tabEl.style.display==="none")return false;
 const _sch=window.__ksbSchedule;
 if(_sch&&!["strengths","progress","backup","dictation","vocab"].includes(name)&&!_sch.allowed(name)){
  if(window.toast)toast("🔒 "+((_sch.MODES[name]&&_sch.MODES[name].label)||name)+(_sch.free()?" is locked until B1 is unlocked":" unlocks "+_sch.unlockText(name)+" — strict schedule"));
  return false}
 if(window.__ksbApp&&window.__ksbApp.micStopAll)window.__ksbApp.micStopAll();
 if(curTab!==name){if(window.__ksbClearToast)window.__ksbClearToast();if(window.__ksbClearAnnounce)window.__ksbClearAnnounce()}
 curTab=name;window.__ksbTabName=name;window.__ksbNavGen=(window.__ksbNavGen||0)+1;try{history.replaceState(null,"","#practice/"+name)}catch(e){}
 const bkTab=document.getElementById("tab-backup");if(bkTab)bkTab.hidden=name!=="backup";
 let selTab=null;
 document.querySelectorAll(".tab").forEach(b=>{const on=b.dataset.tab===name;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;if(on)selTab=b});
 const _ae=document.activeElement;
 if(_ae&&_ae.classList&&_ae.classList.contains("tab")&&_ae!==selTab)_ae.blur();
 document.querySelectorAll("#practiceCard [role=tabpanel]").forEach(p=>p.hidden=p.id!=="pane-"+name);
 if(window.__ksbPaintNav)window.__ksbPaintNav();
 if(selTab&&!selTab.hidden){
  if(focus)selTab.focus({preventScroll:true});
  selTab.scrollIntoView({inline:"center",block:"nearest",behavior:"auto"});
 }
 if(name==="predict"){if(!pq)newQuestion();else renderPredict()}
 if(name==="review")renderReview();
 if(name==="progress")renderProgress();
 if(name==="mistakes")renderMistakes();
 if(name==="strengths")renderStrengths();
 if(name==="backup")renderBackup();
 if(typeof saveUI==="function")saveUI();
 if(name==="translate")renderChStats();
 if(name==="session")renderSession();
 if(name==="listen"&&!ls)newListen();
 if(name==="read"&&!rd)newRead();
 if(name==="story"&&window.__ksbStoryStart)window.__ksbStoryStart();
 if(name==="fix"&&!fx)newFix();
 if(name==="diary"&&window.__ksbABG)window.__ksbABG.renderDiary();
 if(name==="clause"&&window.__ksbClause&&!document.getElementById("clauseBox").dataset.started){document.getElementById("clauseBox").dataset.started=1;window.__ksbClause()}
 if(name==="modifier"&&window.__ksbModifier&&!document.getElementById("modifierBox").dataset.started){document.getElementById("modifierBox").dataset.started=1;window.__ksbModifier()}
 if(name==="progress"&&window.__ksbABG)setTimeout(()=>window.__ksbABG.injectProgress(true),60);
 window.__ksbTabName=name;if(window.__ksbPaintNav)window.__ksbPaintNav();
 return true;
}

/* ================= practice: predict ================= */
const MIXS=["basic","basic","details","how","full","adj"];
const NOADJ=["basic","basic","details","how","full"];
function newCfg(struct,over){
 over=over||{};
 const a=genSel(struct,{needM:!!over.needM,st:over.st});
 if(!a)return null;
 return{structure:struct,tense:over.tense||"pres",st:{...DEF_ST,...(over.st||{})},sel:a};
}
function mkCfg(structs,over,ok,tries){
 for(let i=0;i<(tries||80);i++){const c=newCfg(rand(structs),over);if(c&&(!ok||ok(c)))return c}
 throw new Error("no cfg");
}
const okForms=cfg=>withCfg(cfg,()=>{const a=activeSel();return TALL.filter(k=>!formBlocked(k,a))});
const rowsOf=(slot,labels)=>a=>explain(slot,a).rows.filter(r=>labels.includes(r[0]));
function buildQ(o){
 return withCfg(o.cfg,()=>{
  const a=activeSel(),parts=tokParts(a),pn=punct();
  const ko=plain(buildTokens(tense,a),true),en=english(tense,a);
  const view=[];let answer;
  if(o.target==="pred"){
   answer=predText(V[a.V],tense);let placed=false;
   for(const p of parts){
    if(p.slot==="V"||p.slot==="N"){if(!placed){view.push({slot:"V",head:"",blank:true});placed=true}}
    else view.push({slot:p.slot,text:p.head+p.tail});
   }
  }else if(o.target==="wh"){
   for(const p of parts){
    if(p.wh){view.push({slot:p.slot,head:"",blank:true});answer=p.tail}
    else view.push({slot:p.slot,text:p.head+p.tail});
   }
  }else{
   for(const p of parts){
    if(p.slot===o.target){view.push({slot:p.slot,head:p.head,blank:true});answer=p.tail}
    else view.push({slot:p.slot,text:p.head+p.tail});
   }
  }
  if(!answer)throw new Error("no answer");
  let _dist=o.dist(a,answer);
  /* irregular verbs: include the regularised error form learners actually make */
  try{if(o.target==="pred"&&V[a.V]&&V[a.V].irr){
   const _fake=conjMood({stem:V[a.V].stem,irr:null,hon:V[a.V].hon},tense,st.level,{third:true,mood:st.mood});
   if(_fake&&_fake!==answer)_dist=[_fake,..._dist];
  }}catch(e){}
  const d=[...new Set(_dist)].filter(x=>x&&x!==answer).slice(0,3);
  if(d.length<3)throw new Error("few choices");
  return{type:o.type,feat:o.feat,cfg:o.cfg,prompt:o.prompt,view,answer,pn,choices:shuffle([answer,...d]),ko,en,rows:o.rows(a),answered:null};
 });
}
const VROWS=["Dictionary form → this sentence","Breakdown"];
const allRows=a=>explain("V",a).rows;
const QGEN={
 subj(){
  const role=pickW(["topic","subject"],r=>"subj:"+r);const cfg=mkCfg(MIXS,{st:{subj:role,obj:"obj"}},c=>timeFits(c,"pres"));
  const hon=role==="subject"&&cfg.sel.S!=null&&honSubj(S[cfg.sel.S]);
  return buildQ({type:"subj",cfg,feat:"subj:"+role,target:"S",
   prompt:role==="topic"?"Mark the subject as the topic.":hon?"Mark the respected subject with the honorific subject particle.":"Mark the subject with the subject particle.",
   dist:a=>{const s=S[a.S],k=subKo(s),f=hasFinal(k);
    if(role==="subject"&&honSubj(s))return[f?"이":"가",f?"가":"이","는","은"];
    if((k==="저"||k==="나")&&role==="subject")return[k+"가",k+"는",k+"이"];
    return role==="topic"?[f?"는":"은",f?"이":"가",f?"가":"이"]:[f?"가":"이",f?"은":"는",f?"는":"은"]},
   rows:rowsOf("S",["Breakdown","Why it's used"])});
 },
 obj(){
  const role=pickW(["obj","topic"],r=>"obj:"+r);const cfg=mkCfg(NOADJ,{st:{obj:role,subj:role==="topic"?"subject":"topic"}},c=>timeFits(c,"pres"));
  return buildQ({type:"obj",cfg,feat:"obj:"+role,target:"O",
   prompt:role==="obj"?"Mark the object in the normal way.":"Mark the object for contrast.",
   dist:a=>{const f=hasFinal(O[a.O].ko);
    return role==="obj"?[f?"를":"을",f?"은":"는",f?"는":"은"]:[f?"는":"은",f?"을":"를",f?"를":"을"]},
   rows:rowsOf("O",["Breakdown","Why it's used"])});
 },
 whom(){
  const w=pickW(["hago","rang","wa"],x=>"whom:"+x);const cfg=mkCfg(["details","how","full"],{needM:true,st:{whom:w,obj:"obj"}},c=>timeFits(c,"pres"));
  return buildQ({type:"whom",cfg,feat:"whom:"+w,target:"M",
   prompt:{hago:"Use the everyday “with” particle.",rang:"Use the casual “with” particle.",wa:"Use the formal “with” particle."}[w],
   dist:a=>{const f=hasFinal(M[a.M].ko);
    const right={hago:"하고",rang:f?"이랑":"랑",wa:f?"과":"와"},wrong={hago:null,rang:f?"랑":"이랑",wa:f?"와":"과"};
    const others=["hago","rang","wa"].filter(x=>x!==w);
    return shuffle([wrong[w],...others.map(x=>right[x]),...others.map(x=>wrong[x])].filter(Boolean)).sort((x,y)=>(x===wrong[w]?-1:0)-(y===wrong[w]?-1:0))},
   rows:rowsOf("M",["Breakdown","Why it's used"])});
 },
 tense(){
  const c0=mkCfg(MIXS,{st:{obj:"obj"}}),k=pickW(okForms(c0).filter(x=>timeFits(c0,x)),x=>"tense:"+x),cfg={...c0,tense:k};
  return buildQ({type:"tense",cfg,feat:"tense:"+k,target:"pred",
   prompt:"Pick the form that matches the English.",
   dist:a=>shuffle(okForms(cfg).filter(x=>x!==k)).map(x=>withCfg({...cfg,tense:x},()=>predText(V[a.V],x))),
   rows:rowsOf("V",[...VROWS,"Tense / form"])});
 },
 level(){
  const lv=pickW(["polite","casual","formal"],x=>"level:"+x),c0=mkCfg(MIXS,{st:{level:lv,obj:"obj"}}),k=rand(okForms(c0).filter(x=>timeFits(c0,x))),cfg={...c0,tense:k};
  return buildQ({type:"level",cfg,feat:"level:"+lv,target:"pred",
   prompt:`Use the ${LV[lv].label.toLowerCase()} speech level.`,
   dist:a=>{const v=V[a.V],k2=rand(okForms(cfg).filter(x=>x!==k).concat(["pres"]));
    return shuffle([...["polite","casual","formal"].filter(x=>x!==lv).map(x=>withCfg({...cfg,st:{...cfg.st,level:x}},()=>predText(v,k))),predText(v,k2)])},
   rows:rowsOf("V",[...VROWS,"Speech level"])});
 },
 neg(){
  const combos=[["an","short"],["an","long"],["mot","short"],["mot","long"]],forms=["pres","past","fut","presProg","pastProg","futProg"];
  let cfg,n,nf,k;
  for(let i=0;i<80&&!cfg;i++){
   [n,nf]=pickW(combos,x=>`neg:${x[0]}-${x[1]}`);k=rand(forms);
   const c=newCfg(rand(MIXS),{tense:k,st:{neg:n,negForm:nf}});
   if(c&&timeFits(c,k)&&withCfg(c,()=>{const a=activeSel();return !formBlocked(k,a)&&!!effNeg(V[a.V],k,ctxOf(a))}))cfg=c;
  }
  if(!cfg)throw new Error("no neg cfg");
  const other=n==="an"?"mot":"an",of=nf==="short"?"long":"short";
  return buildQ({type:"neg",cfg,feat:`neg:${n}-${nf}`,target:"pred",
   prompt:`Make it negative (${n==="an"?"not":"cannot"}) in the ${nf} form.`,
   dist:a=>{const v=V[a.V],pt=(neg,form)=>withCfg({...cfg,st:{...cfg.st,neg,negForm:form}},()=>predText(v,k));
    return shuffle([pt(other,nf),pt(n,of),pt(other,of),pt("none","short")])},
   rows:a=>{
    const dict=explain("V",a).rows.filter(r=>r[0]===VROWS[0]);
    if(nf==="short")return[...dict,...explain("N",a).rows.filter(r=>["Meaning","Why it's used"].includes(r[0]))];
    return[...dict,...explain("V",a).rows.filter(r=>r[0]==="Negation")];
   }});
 },
 honor(){
  const cfg0=mkCfg(MIXS,{st:{level:rand(["polite","polite","formal"]),obj:"obj"}},c=>S[c.sel.S].hon);
  const k=pickW(okForms(cfg0).filter(x=>timeFits(cfg0,x)),x=>"tense:"+x),cfg={...cfg0,tense:k};
  return buildQ({type:"honor",cfg,feat:"hon:verb",target:"pred",
   prompt:"The subject deserves respect. Make the verb honorific.",
   dist:a=>{const v=V[a.V],base={third:true,mood:"statement"};
    const plain=predText(v,k,{...base,hon:false});
    const fake=conjMood({stem:v.stem,irr:v.irr,hon:null},k,st.level,{...base,hon:true});
    const others=okForms(cfg).filter(x=>x!==k).map(x=>predText(v,x,{...base,hon:true}));
    return[plain,...(["말하다","자다","있다"].includes(v.ko)?[]:[fake]),...shuffle(others)]},
   rows:a=>allRows(a)});
 },
 mood(){
  const m=pickW(["yn","shall","suggest"],x=>"mood:"+x);
  const level=m==="yn"?"formal":rand(["polite","casual","formal"]);
  const c0=mkCfg(m==="yn"?MIXS:["basic","details","how","full"],{st:{mood:m,level}});
  const k=m==="yn"?pickW(okForms(c0).filter(x=>timeFits(c0,x)),x=>"tense:"+x):"pres",cfg={...c0,tense:k};
  return buildQ({type:"mood",cfg,feat:"mood:"+m,target:"pred",
   prompt:{yn:"Make it a formal yes/no question.",shall:"Offer or invite: “Shall we / shall I …?”",suggest:"Make it a suggestion: “Let's …”"}[m],
   dist:a=>{const v=V[a.V],out=[];
    for(const x of ["statement","yn","shall","suggest"]){
     if(x===m||(isAdj(v)&&(x==="shall"||x==="suggest")))continue;
     out.push(withCfg({...cfg,tense:x==="yn"||x==="statement"?k:"pres",st:{...cfg.st,mood:x}},()=>predText(v,tense)));
    }
    for(const lv of ["polite","casual","formal"].filter(x=>x!==level))out.push(withCfg({...cfg,st:{...cfg.st,level:lv}},()=>predText(v,k)));
    return shuffle(out)},
   rows:a=>[["Sentence type",MOODD[m]],...explain("V",a).rows.filter(r=>r[0]===VROWS[0])]});
 },
 wh(){
  const WHS=["who","what","where","when","why","how"],w=rand(WHS);
  const structs=MIXS.filter(sx=>whOK(w,sx)),lv=rand(["polite","polite","casual","formal"]);
  const c0=mkCfg(structs,{st:{mood:"wh",wh:w,level:lv,obj:"obj"}}),k=rand(okForms(c0).filter(x=>TSIMPLE.includes(x)&&timeFits(c0,x))),cfg={...c0,tense:k};
  return buildQ({type:"wh",cfg,feat:"mood:wh",target:"wh",
   prompt:"Pick the question word that matches the English.",
   dist:a=>WHS.filter(x=>x!==w).map(x=>whWord[x](V[a.V])),
   rows:()=>[["Breakdown",WHEX[w][1]],["Meaning",WHEX[w][0]]]});
 }
};
const QTYPES=Object.keys(QGEN);
const TYPEFEATS={
 subj:["subj:topic","subj:subject"],obj:["obj:obj","obj:topic"],whom:["whom:hago","whom:rang","whom:wa"],
 tense:TALL.map(k=>"tense:"+k),level:["level:polite","level:casual","level:formal"],
 neg:["neg:an-short","neg:an-long","neg:mot-short","neg:mot-long"],honor:["hon:verb","hon:kkeseo"],
 mood:["mood:yn","mood:shall","mood:suggest"],wh:["mood:wh"]
};
const typeW=t=>{const l=TYPEFEATS[t];return l.reduce((s,k)=>s+featW(k),0)/l.length};
function pickType(){
 if(!ADAPT)return rand(QTYPES);
 const w=QTYPES.map(typeW),tot=w.reduce((s,x)=>s+x,0);let r=Math.random()*tot;
 for(let i=0;i<QTYPES.length;i++){r-=w[i];if(r<=0)return QTYPES[i]}
 return QTYPES[QTYPES.length-1];
}
let pq=null,pstat={ok:0,n:0,streak:0};
/* mix-ups: which wrong answer you pick instead of the right one */
function diffTail(a,b){let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return[a.slice(i),b.slice(i)]}
const showTail=t=>t?t:"nothing";
function confMatch(q,c){return q.feat===c.feat&&q.choices.some(ch=>{const d=diffTail(q.answer,ch);return d[0]===c.r&&d[1]===c.w})}
function noteAnswer(q,ok,chosen){
 const now=Date.now();
 if(ok){for(const k in prog.conf){const c=prog.conf[k];if(confMatch(q,c)){c.n=Math.max(0,c.n-1);if(!c.n)delete prog.conf[k]}}}
 else{
  const [r,w]=diffTail(q.answer,chosen);
  if(r.length<=6&&w.length<=6){const k=q.feat+"|"+r+"|"+w,c=prog.conf[k]||(prog.conf[k]={feat:q.feat,r,w,n:0,t:now});c.n++;c.t=now}
 }
 saveProg();
}
const topMixups=()=>Object.values(prog.conf).filter(c=>c.n>=2&&Date.now()-c.t<30*864e5).sort((a,b)=>b.n-a.n||b.t-a.t);
function makeQuestion(f){
 let q=null;
 if(f==="adaptive"&&Math.random()<.3){
  const m=topMixups()[0];
  if(m){
   FORCE_FEAT=m.feat;
   try{for(let i=0;i<25&&!q;i++){try{const t=practiceTypeOf(m.feat);const c=t?QGEN[t]():null;if(c&&confMatch(c,m))q=c}catch(e){}}}finally{FORCE_FEAT=null}
  }
 }
 for(let i=0;i<30&&!q;i++){try{q=QGEN[f==="mixed"||f==="adaptive"?pickType():f]()}catch(e){q=null}}
 return q;
}
function newQuestion(){
 const f=$("pfocus").value;ADAPT=f!=="mixed";
 if(f==="b2nuance"){pq=makeNuanceQuestion();renderPredict();return}
 try{pq=makeQuestion(f)}finally{ADAPT=true}
 renderPredict();
}
function makeNuanceQuestion(){
 if(!(window.__ksbB1&&window.__ksbB1.unlocked())){
  const st=window.__ksbB1?window.__ksbB1.status():null;
  return{custom:true,empty:true,prompt:"🔒 B2 Nuance & Quotes",ko:"",en:"",answer:"",choices:[],
   rows:[["B1 content locked","B2 Nuance unlocks after B1 content is unlocked — ready to start B1. "+(st?st.remainingText:"")]],
   view:[],pn:".",feat:"grammar:b2nuance",answered:null};
 }
 const items=window.__ksbCustomNuance?window.__ksbCustomNuance():[];
 if(!items.length)return{custom:true,empty:true,prompt:"B2 Nuance & Quotes",ko:"",en:"",answer:"",choices:[],rows:[["No custom examples yet","Import a content pack in Settings → Custom Content Packs, then come back here."]],view:[],pn:".",feat:"grammar:b2nuance",answered:null};
 const it=items[Math.floor(Math.random()*items.length)];
 const idx=it.ko.indexOf(it.target);
 const before=it.ko.slice(0,idx),after=it.ko.slice(idx+it.target.length);
 const spoken=it.spoken||spokenText(it.ko);
 const sTarget=spokenText(it.target);
 const fw=it.target.split(" ")[0];
 const cands=[sTarget,it.target,it.target.replace(/요$/,""),fw,...Array.from({length:Math.max(0,fw.length-2)},(_,i)=>fw.slice(0,fw.length-1-i))].filter((v,i,a)=>v&&v.length>=2&&a.indexOf(v)===i);
 let sIdx=-1,sLen=0,exact=false;
 for(const c of cands){const i=spoken.indexOf(c);if(i>=0){sIdx=i;sLen=c.length;exact=(c===sTarget||c===it.target);break}}
 let sBefore,sAfter;
 if(sIdx<0){sBefore=spoken;sAfter=""}
 else if(!after.replace(/[.?!\s]/g,"")){
  const trail=(spoken.match(/[.?!]+$/)||[""])[0];
  sBefore=spoken.slice(0,sIdx);sAfter=trail;
 }else if(exact){sBefore=spoken.slice(0,sIdx);sAfter=spoken.slice(sIdx+sLen)}
 else{
  const rest=spoken.slice(sIdx);const sp=rest.indexOf(" ");
  sBefore=spoken.slice(0,sIdx);sAfter=sp>=0?rest.slice(sp):"";
 }
 const choices=shuffle([it.target,...it.distractors].filter((v,i,a)=>a.indexOf(v)===i));
 return{custom:true,prompt:"B2 Nuance & Quotes — pick the ending that fits.",ko:it.ko,spoken,en:it.en,answer:it.target,choices,
  rows:[[it.category||"Nuance",it.contrastNote||""]],view:[{slot:"V",text:before},{slot:"V",head:"",blank:true},{slot:"V",text:after}],
  spokenView:[{slot:"V",text:sBefore},{slot:"V",head:"",blank:true},{slot:"V",text:sAfter}],
  pn:/[.?]$/.test(it.ko)?"":".",feat:"grammar:b2nuance",answered:null,contrastNote:it.contrastNote||""};
}

function qSentHTML(q){
 const done=q.answered!=null;
 const view=q.custom&&spokenOn&&q.spokenView?q.spokenView:q.view;
 /* Question sentences already end in "?"; a "?" blank placeholder made
    "? ?" at the end. Use an empty dashed blank there instead. */
 const blankMark=(q.pn==="?"||/\?\s*$/.test(q.ko||""))?"\u00a0":"?";
 const h=view.map(p=>p.blank
  ?`<span class="token ${slotCls[p.slot]}">${esc(p.head)}<span class="blank${done?" right":""}" aria-label="${done?"answer: "+esc(q.answer):"blank"}">${done?esc(q.answer):blankMark}</span></span>`
  :`<span class="token ${slotCls[p.slot]}">${esc(p.text)}</span>`).join(" ");
 return h+`<span class="dot" aria-hidden="true">${esc(q.pn===undefined?".":q.pn)}</span>`;
}
function renderPredict(){
 const box=$("pq");
 if(!pq){box.innerHTML='<p class="note">Couldn\'t build a question. Try again.</p>';return}
 const q=pq,done=q.answered!=null,ok=done&&q.choices[q.answered]===q.answer;
 let fb="";
 if(done){
  fb=`<div class="fb${ok?"":" bad"}"><p class="fbh">${ok?"✓ Correct.":`✗ Not quite. You chose “${esc(q.choices[q.answered])}”. The answer is “${esc(q.answer)}”.`}</p>
  <dl>${q.rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>
  <p class="hint" style="margin:10px 0 0">Full sentence: <span lang="ko">${esc(q.ko)}</span></p>
  <div class="actions"><button class="btn primary" id="qNext" type="button">Next question (N)</button>
  <button class="btn sm" type="button" data-speak="${esc(q.ko.replace(/[.?]$/,""))}" aria-label="Hear the sentence">Hear it</button>
  ${q.custom?"":(()=>{const _s=window.__ksbSchedule,_l=_s&&_s.allowed&&!_s.allowed("build");return '<button class="btn sm'+(_l?" ghost":"")+'" id="qOpen" type="button"'+(_l?' disabled title="Build unlocks Saturday (weekend, free)"':"")+'>Open in builder'+(_l?" — Saturday":"")+"</button>"})()}</div></div>`;
 }
 if(q.empty){box.innerHTML=`<div class="qcard"><p class="qprompt">${esc(q.prompt)}</p><p class="hint">${esc(q.rows[0][1])}</p></div>`;$("pstats").textContent="";return}
 box.innerHTML=`<div class="qcard"><p class="qprompt">${esc(q.prompt)}</p>
  <div class="qsent" lang="ko"><span class="sr">Sentence with a gap. </span>${qSentHTML(q)}</div>
  ${done||(typeof window.__ksbEnglishMode==="function"?window.__ksbEnglishMode():"blur")!=="hide"?`<div class="translation${(typeof window.__ksbEnglishMode==="function"?window.__ksbEnglishMode():"blur")==="blur"&&!done&&!q.enRevealed?" blur-en-wrap":""}"${(typeof window.__ksbEnglishMode==="function"?window.__ksbEnglishMode():"blur")==="blur"&&!done&&!q.enRevealed?' role="button" tabindex="0" title="Tap to reveal English" aria-label="English hidden. Activate to reveal."':""}><strong>English</strong>${esc(q.en)}${(typeof window.__ksbEnglishMode==="function"?window.__ksbEnglishMode():"blur")==="blur"&&!done&&!q.enRevealed?'<span class="blur-hint">tap to reveal</span>':""}</div>`:""}
  <div class="opts" role="group" aria-label="Answer choices">${q.choices.map((c,i)=>`<button type="button" class="opt${done?(c===q.answer?" right":i===q.answered?" wrong":""):""}" data-opt="${i}" lang="ko"${done?" disabled":""}><kbd>${i+1}</kbd>${esc(c)}</button>`).join("")}</div>
  ${fb}</div>`;
 try{const _sch=window.__ksbSchedule;let _today="";
  if(_sch&&_sch.requiredToday&&_sch.requiredToday().includes("predict")){
   const _rec=_sch.state().days[_sch.nowDate().getFullYear()+"-"+String(_sch.nowDate().getMonth()+1).padStart(2,"0")+"-"+String(_sch.nowDate().getDate()).padStart(2,"0")]||{};
   const _done=_sch.doneToday("predict")?10:Math.min(10,(_rec.counts&&_rec.counts.predict)||0);
   _today=`Today ${_done}/10${_done>=10?" ✓":""} · `;}
  $("pstats").textContent=_today+(pstat.n?`Correct ${pstat.ok}/${pstat.n} · streak ${pstat.streak}`:"session just started");
 }catch(e){$("pstats").textContent=pstat.n?`Correct ${pstat.ok}/${pstat.n} · streak ${pstat.streak}`:""}
}
function answerQ(i){
 if(!pq||pq.answered!=null||i<0||i>=pq.choices.length)return;
 pq.answered=i;
 const ok=pq.choices[i]===pq.answer;
 pstat.n++;if(ok){pstat.ok++;pstat.streak++}else pstat.streak=0;
 recordQuiz(pq.feat,ok);noteAnswer(pq,ok,pq.choices[i]);mqPredict(pq,ok,pq.choices[i]);
 try{const _s=window.__ksbSchedule,_m=typeof ensureMeta==="function"?ensureMeta():null;if(_s&&_s.countProgress&&_m&&_m.xpModes&&_m.xpModes.counts)_s.countProgress("predict",_m.xpModes.counts.predict||0)}catch(e){}
 renderPredict();
 announce(ok?"Correct.":`Not quite. The answer is ${pq.answer}.`);
 const nb=$("qNext");if(nb)nb.focus();
 if(curTab==="progress")renderProgress();
}

/* ================= practice: translate challenge ================= */
let ch=null;
const LEVELS_W=["polite","polite","casual","formal"];
const WHS=["who","what","where","when","why","how"];
const PRT={hago:"하고",rang:"(이)랑",wa:"와/과"};
function chInfo(cfg){
 return withCfg(cfg,()=>{
  const a=activeSel(),tk=buildTokens(tense,a),ctx=ctxOf(a);
  return{
   slots:ACTIVE[structure].filter(k=>!unusedSlot(k)),
   hasS:tk.some(t=>t.slot==="S"&&!t.wh),hasO:tk.some(t=>t.slot==="O"&&!t.wh),
   hasM:a.M!=null&&M[a.M].ko!=="혼자",kkeseo:!!(a.S!=null&&st.subj==="subject"&&honSubj(S[a.S])),
   neg:!!effNeg(V[a.V],tense,ctx),hon:ctx.hon
  };
 });
}
function chSettings(c){
 const s=c.st,i=ch?ch.info:chInfo(c),p=[`Speech level: ${LV[s.level].label}`];
 if(s.mood!=="statement")p.push(`Sentence type: ${MOODS[s.mood]}${s.mood==="wh"?" ("+WHW[s.wh]+")":""}`);
 if(i.hasS)p.push(`Subject: ${s.subj==="topic"?"은/는 (topic)":"이/가 (subject)"}`);
 if(i.hasO)p.push(`Object: ${s.obj==="obj"?"을/를":"은/는 (contrast)"}`);
 if(i.neg)p.push(`Negation: ${s.neg==="an"?"안":"못"}, ${s.negForm} form`);
 if(i.hasM)p.push(`With: ${PRT[s.whom]}`);
 return p.join(" · ");
}
function startChallenge(){
 const diff=$("chLevel").value;let cfg=null;
 for(let i=0;i<40&&!cfg;i++){
  const adj=diff==="adj",mood=rand(adj?["statement","statement","yn","wh"]:["statement","statement","statement","yn","wh","shall","suggest"]);
  const wh=rand(WHS.filter(w=>whOK(w,diff)));
  const neg=(mood==="shall"||mood==="suggest")?"none":rand(["none","none","none","an","mot"]);
  const c=newCfg(diff,{st:{level:LEVELS_W[Math.floor(Math.random()*4)],subj:rand(["topic","topic","topic","subject"]),obj:rand(["obj","obj","obj","topic"]),whom:rand(["hago","rang","wa"]),neg,negForm:neg==="none"?"short":rand(["short","short","long"]),mood,wh}});
  if(!c)continue;
  const forms=((mood==="shall"||mood==="suggest")?["pres"]:okForms(c)).filter(k=>timeFits(c,k));
  if(!forms.length)continue;
  c.tense=rand(forms);
  const info=chInfo(c);
  if(!info.neg){c.st.neg="none";c.st.negForm="short"}
  if(mood!=="wh")c.st.wh="what";
  cfg=c;
 }
 if(!cfg)return;
 const ko=withCfg(cfg,()=>plain(buildTokens(tense,activeSel()),true)),en=withCfg(cfg,()=>english(tense,activeSel()));
 ch={cfg,ko,en,info:chInfo(cfg),recorded:false,done:false};
 for(const k in sel)sel[k]=null;
 Object.assign(st,DEF_ST);tense="pres";structure=diff;activeTok=null;
 renderStructure();update("");
 renderChallenge();
 $("chMsg").textContent="Build this sentence in the builder below, then press Check.";
 scrollToEl($("step1"),"start");
}
function renderChallenge(){
 const b=$("challenge");
 if(!ch){b.hidden=true;document.documentElement.style.removeProperty("--livetop");return}
 b.hidden=false;
 $("chEn").textContent=ch.en;
 $("chSet").textContent=chSettings(ch.cfg)+" · Tense and word choice come from the English.";
 requestAnimationFrame(()=>{if(!ch)return;const sticky=getComputedStyle(b).position==="sticky";document.documentElement.style.setProperty("--livetop",sticky?(b.offsetHeight+16)+"px":"8px")});
}
function chCompare(){
 const c=ch.cfg,i=ch.info,a=activeSel(),out=[],add=(label,ok,hint)=>out.push({label,ok,hint});
 const names={S:"Subject",T:"When",M:"With whom",P:"Where",O:"Object",H:"How",V:"Verb"};
 add("Structure",structure===c.structure,`Use the ${STRUCT_LABEL[c.structure]} structure.`);
 add("Sentence type",st.mood===c.st.mood&&(c.st.mood!=="wh"||st.wh===c.st.wh),c.st.mood==="statement"?"Use the statement type.":`Sentence type: ${MOODS[c.st.mood]}${c.st.mood==="wh"?", "+WHW[c.st.wh]:""}.`);
 for(const k of i.slots)add(names[k],a[k]===c.sel[k],c.sel[k]==null?`Leave ${names[k]} empty.`:`${names[k]}: ${DB[k][c.sel[k]].ko} (${DB[k][c.sel[k]].gl})`);
 add("Tense",tense===c.tense,`Tense: ${TN[c.tense].label}.`);
 add("Speech level",st.level===c.st.level,`Speech level: ${LV[c.st.level].label}.`);
 add("Negation",st.neg===c.st.neg&&(c.st.neg==="none"||st.negForm===c.st.negForm),c.st.neg==="none"?"Turn negation off.":`Negation: ${c.st.neg==="an"?"안":"못"}, ${c.st.negForm} form.`);
 if(i.hasS)add("Subject particle",st.subj===c.st.subj,`Subject particle: ${c.st.subj==="topic"?"은/는":"이/가"}.`);
 if(i.hasO)add("Object particle",st.obj===c.st.obj,`Object particle: ${c.st.obj==="obj"?"을/를":"은/는 (contrast)"}.`);
 if(i.hasM)add("“With” particle",st.whom===c.st.whom,`“With” particle: ${PRT[c.st.whom]}.`);
 return out;
}
function chRecord(overallOk){
 if(ch.recorded)return;ch.recorded=true;
 window.__xpSuppress=(window.__xpSuppress||0)+1;
 const c=ch.cfg,i=ch.info;
 /* particle feats NOT recorded here: challenge header prints the required
    particles, so recording them would farm the B1 particles gate */
 recordQuiz("tense:"+c.tense,tense===c.tense);
 recordQuiz("level:"+c.st.level,st.level===c.st.level);
 if(i.neg)recordQuiz(`neg:${c.st.neg}-${c.st.negForm}`,st.neg===c.st.neg&&st.negForm===c.st.negForm);
 if(c.st.mood!=="statement")recordQuiz("mood:"+c.st.mood,st.mood===c.st.mood&&(c.st.mood!=="wh"||st.wh===c.st.wh));
 recordQuiz("struct:"+c.structure,structure===c.structure);
 window.__xpSuppress--;
 if(window.__ksbApp&&window.__ksbApp.awardXP)window.__ksbApp.awardXP(overallOk?8:2,null,{mode:"translate",kind:"builder",feat:"tense:"+c.tense,correct:!!overallOk});
}

function checkChallenge(){
 if(!ch)return;
 const msg=$("chMsg"),a=activeSel();
 if(!isComplete(a)){msg.textContent="Your sentence isn't complete yet. Fill every colored slot in the builder, then check again.";return}
 const ko=plain(buildTokens(tense,a),true);
 if(!ch.recorded)logMiss({type:"translate",feat:"tense:"+ch.cfg.tense,ko:ch.ko,en:ch.en,wrong:ko},ko===ch.ko||!chCompare().some(x=>!x.ok));
 chRecord(ko===ch.ko);
 if(ko===ch.ko){
  if(!ch.done){prog.ch.done++;saveProg()}
  ch.done=true;
  msg.innerHTML=`<span class="ok">✓ Correct!</span> <span lang="ko">${esc(ko)}</span> <button class="btn sm primary" type="button" data-chnext="1">Next challenge</button>`;
  announce("Correct. "+ko);renderChStats();return;
 }
 const cmp=chCompare();
 msg.innerHTML="Not yet: "+cmp.map(x=>`${x.ok?"✓":"✗"} ${esc(x.label)}`).join(" · ")+". Use Hint for help.";
 announce("Not yet. "+cmp.filter(x=>!x.ok).map(x=>x.label).join(", ")+" need changing.");
}
function hintChallenge(){
 if(!ch)return;
 const bad=chCompare().find(x=>!x.ok);
 $("chMsg").textContent=bad?"Hint: "+bad.hint:"Everything matches. Press Check.";
}
function showChallenge(){
 if(!ch)return;
 loadConfig(ch.cfg,"Here is the answer.");
 if(!ch.done){prog.ch.gaveUp++;saveProg();
  if(!ch.recorded){logMiss({type:"translate",feat:"tense:"+ch.cfg.tense,ko:ch.ko,en:ch.en},false);chRecord(false)}}
 ch.done=true;
 $("chMsg").innerHTML=`Answer: <span lang="ko">${esc(ch.ko)}</span> <button class="btn sm primary" type="button" data-chnext="1">Next challenge</button>`;
 renderChStats();
}
function renderChStats(){
 $("chStats").textContent=prog.ch.done||prog.ch.gaveUp?`Solved ${prog.ch.done} · answer revealed ${prog.ch.gaveUp}`:"";
}

/* ================= practice: spaced review ================= */
const DAY=864e5,BOX_DAYS=[0,1,3,7,16,35];
const dueItems=()=>saved.filter(s=>(s.due||0)<=Date.now()).sort((a,b)=>(a.due||0)-(b.due||0));
function relTime(ts){
 const d=ts-Date.now();if(d<=0)return"now";
 const m=Math.round(d/6e4);if(m<60)return`in ${Math.max(1,m)} min`;
 const h=Math.round(d/36e5);if(h<24)return`in ${h} h`;
 const dd=Math.round(d/DAY);return dd===1?"tomorrow":`in ${dd} days`;
}
function refreshDue(){
 const n=dueItems().length,b=$("dueBadge");
 b.hidden=!n;b.textContent=n;
 $("tab-review").setAttribute("aria-label",n?`Review, ${n} due`:"Review");
}
let rv=null;
function rvStart(all){
 const items=all?shuffle(saved):dueItems();
 if(!items.length)return;
 rv={queue:items.map(s=>s.id),i:0,revealed:false,mode:$("rvMode").value,got:0,miss:0,retried:{},type:null};
 rvPick();renderReview();
}
function rvItem(){return rv?saved.find(s=>s.id===rv.queue[rv.i]):null}
function rvPick(){
 while(rv.i<rv.queue.length&&!rvItem())rv.i++;
 const it=rvItem();if(!it)return;
 let t=rv.mode;
 if(t==="mixed")t=rand(["en2ko","ko2en",...(it.toks?["blank","blank"]:[])]);
 if(t==="blank"&&!it.toks)t="en2ko";
 rv.type=t;rv.revealed=false;
}
function maskedHTML(it,reveal){
 return it.toks.map(p=>{
  if(!p.t)return esc(p.h);
  return esc(p.h)+(reveal?`<mark>${esc(p.t)}</mark>`:'<span class="blank" style="min-width:1.2em">?</span>');
 }).join(" ").replace(/ +/g," ");
}
function renderReview(){
 const box=$("rv");
 if(!saved.length){box.innerHTML='<p class="note">Save some sentences with Save in step 3 and they will show up here as flashcards. Each one comes back after 1, 3, 7, 16 and 35 days, as long as you keep getting it right.</p>';return}
 const due=dueItems();
 if(!rv){
  const next=saved.map(s=>s.due||0).sort((a,b)=>a-b)[0];
  box.innerHTML=`<p class="hint">${saved.length} saved sentence${saved.length>1?"s":""} · <b>${due.length}</b> due now${due.length?"":`. Next one is due ${esc(relTime(next))}`}.</p>
  <div class="pbar"><label for="rvMode">Card type</label><select id="rvMode"><option value="mixed">Mixed</option><option value="blank">Fill the particles and endings</option><option value="en2ko">English to Korean</option><option value="ko2en">Korean to English</option></select>
  <button class="btn primary" id="rvStartBtn" type="button"${due.length?"":" disabled"}>Start review (${due.length})</button>
  <button class="btn" id="rvAllBtn" type="button">Review everything (${saved.length})</button></div>
  ${saved.some(s=>!s.toks)?'<p class="note">Sentences saved before this update can only be used for the English and Korean card types.</p>':""}`;
  return;
 }
 if(rv.i>=rv.queue.length){
  const next=saved.map(s=>s.due||0).sort((a,b)=>a-b)[0];
  box.innerHTML=`<div class="rvcard"><p class="rvbig">Session done</p><p>Got it: ${rv.got} · Not yet: ${rv.miss}. Next review ${esc(relTime(next))}.</p><button class="btn primary" id="rvDone" type="button">Back to review</button></div>`;
  return;
 }
 const it=rvItem(),t=rv.type,r=rv.revealed;
 let lab,front,back;
 if(t==="en2ko"){lab="Say it in Korean";front=`<div class="rvbig">${esc(it.en)}</div><p class="hint">${esc(it.meta)}</p>`;back=`<div class="rvbig" lang="ko">${esc(it.ko)}</div>`}
 else if(t==="ko2en"){lab="What does it mean?";front=`<div class="rvbig" lang="ko">${esc(it.ko)}</div>`;back=`<div class="rvbig">${esc(it.en)}</div><p class="hint">${esc(it.meta)}</p>`}
 else{lab="Fill in the particles and endings";front=`<div class="rvbig" lang="ko">${maskedHTML(it,false)}.</div><p>${esc(it.en)}</p><p class="hint">${esc(it.meta)}</p>`;back=`<div class="rvbig" lang="ko">${maskedHTML(it,true)}.</div><p>${esc(it.en)}</p>`}
 box.innerHTML=`<div class="rvcard"><p class="rvlab">Card ${Math.min(rv.i+1,rv.queue.length)} of ${rv.queue.length} · ${lab}</p>
  ${r?`<div class="rvans" id="rvAns" tabindex="-1">${t==="ko2en"?`<div class="rvbig" lang="ko">${esc(it.ko)}</div><div class="rvbig" style="font-size:1.2rem">${esc(it.en)}</div><p class="hint">${esc(it.meta)}</p>`:t==="en2ko"?`<div class="rvbig">${esc(it.en)}</div><div class="rvbig" lang="ko">${esc(it.ko)}</div>`:back}</div>
  <div class="actions"><button class="btn sm" type="button" data-speak="${esc(it.ko.replace(/[.?]$/,""))}">Hear it</button>
  <button class="btn" id="rvMiss" type="button">Not yet (1)</button><button class="btn primary" id="rvGot" type="button">Got it (2)</button></div>`
  :`${front}<div class="actions"><button class="btn primary" id="rvShow" type="button">Show answer</button>${t==="ko2en"?`<button class="btn sm" type="button" data-speak="${esc(it.ko.replace(/[.?]$/,""))}">Hear it</button>`:""}</div>`}</div>`;
 const f=r?$("rvAns"):$("rvShow");if(f)f.focus({preventScroll:true});
}
function rvGrade(ok){
 const it=rvItem();if(!it)return;
 if(ok){it.box=Math.min(6,(it.box||1)+1);it.due=Date.now()+BOX_DAYS[it.box-1]*DAY;rv.got++}
 else{it.box=1;it.due=Date.now()+10*6e4;rv.miss++;if(!rv.retried[it.id]){rv.retried[it.id]=1;rv.queue.push(it.id)}}
 prog.rv.reviewed++;saveProg();persist();
 if(window.__ksbApp&&window.__ksbApp.awardXP)window.__ksbApp.awardXP(ok?8:2,null,{mode:"review",kind:"production",correct:ok});
 rv.i++;rvPick();renderSaved();renderReview();
 announce(ok?"Got it.":"Marked for another try.");
}

/* ================= practice: progress ================= */
function practiceTypeOf(key){
 const [k,v]=key.split(":");
 if(k==="mood")return v==="wh"?"wh":"mood";
 if(k==="hon")return "honor";
 return QGEN[k]?k:null;
}
function backupData(){
 const d={app:"ksb",v:1,date:new Date().toISOString(),prog,saved,theme:store.get("ksb_theme"),fs:store.get("ksb_fs"),autop:store.get("ksb_autop"),nudgeOff:store.get("ksb_nudge_off")};
 const blob=new Blob([JSON.stringify(d)],{type:"application/json"}),a=document.createElement("a");
 a.href=URL.createObjectURL(blob);a.download="korean-builder-backup-"+new Date().toISOString().slice(0,10)+".json";
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 announce("Backup downloaded");
}
function restoreData(){
 const inp=document.createElement("input");inp.type="file";inp.accept=".json,application/json";
 inp.onchange=()=>{
  const f=inp.files&&inp.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{
   try{
    const d=JSON.parse(r.result);
    if(!d||d.app!=="ksb"||!d.prog||typeof d.prog!=="object"||!Array.isArray(d.saved)||!d.saved.every(x=>x&&typeof x.ko==="string"&&typeof x.en==="string"))throw new Error("bad");
    if(!confirm(`Replace your current progress and saved sentences with this backup (${d.saved.length} saved sentence${d.saved.length===1?"":"s"}, made ${String(d.date||"").slice(0,10)})?`))return;
    window.__reloading=true;try{cancelProgSave()}catch(e){}store.set("ksb_progress",JSON.stringify(d.prog));store.set("ksb_saved",JSON.stringify(d.saved));
    if(d.theme)store.set("ksb_theme",d.theme);if(d.fs)store.set("ksb_fs",d.fs);if(d.autop)store.set("ksb_autop",d.autop);
    if(d.nudgeOff!=null)store.set("ksb_nudge_off",d.nudgeOff);
    location.reload();
   }catch(e){alert("That file isn't a backup from this app.")}
  };
  r.readAsText(f);
 };
 inp.click();
}
function weekSummary(){
 const now=Date.now(),W=7*864e5,cur={},prev={},days=new Set();let n=0,ok=0,pn=0,pok=0;
 for(const [t,k,o] of prog.hist){
  if(t>=now-W){n++;ok+=o;cur[k]=cur[k]||[0,0];cur[k][1]++;cur[k][0]+=o;days.add(new Date(t).toDateString())}
  else if(t>=now-2*W){pn++;pok+=o;prev[k]=prev[k]||[0,0];prev[k][1]++;prev[k][0]+=o}
 }
 if(!n)return"";
 const lab=k=>FEAT[k]?FEAT[k].label:k;
 const missing=Object.entries(cur).filter(([k,v])=>v[1]>=2&&v[0]/v[1]<.7).sort((a,b)=>(b[1][1]-b[1][0])-(a[1][1]-a[1][0])).slice(0,3);
 const better=Object.entries(cur).filter(([k,v])=>v[1]>=2&&v[0]/v[1]>=.8&&prev[k]&&prev[k][1]>=2&&prev[k][0]/prev[k][1]<.6).slice(0,2);
 const mix=topMixups().slice(0,2);
 const acc=Math.round(ok/n*100),cmp=pn>=5?` (${Math.round(pok/pn*100)}% the week before)`:"";
 let h=`<div class="week"><h3 class="pgh" style="margin-top:0">This week</h3><p>${n} answer${n===1?"":"s"} on ${days.size} day${days.size===1?"":"s"} · ${acc}% correct${cmp}</p>`;
 if(missing.length)h+=`<p><b>Still getting wrong:</b> ${missing.map(([k,v])=>`${esc(lab(k))} (${v[1]-v[0]} of ${v[1]} wrong)`).join(", ")}</p>`;
 if(better.length)h+=`<p><b>Improving:</b> ${better.map(([k])=>esc(lab(k))).join(", ")}</p>`;
 if(mix.length)h+=`<p><b>Mix-ups:</b> ${mix.map(c=>`${esc(lab(c.feat))}: you pick <span lang="ko">${esc(showTail(c.w))}</span> instead of <span lang="ko">${esc(showTail(c.r))}</span> (${c.n}×)`).join("; ")}</p>`;
 if(missing.length||mix.length)h+=`<div class="actions"><button class="btn sm primary" id="pgFocus" type="button">Practice these in a session</button></div>`;
 return h+"</div>";
}
function renderProgress(){
 const el=$("pg"),total=FEATS.length,tn=FEATS.filter(f=>touched(f.key)).length,solid=FEATS.filter(f=>mastered(f.key)).length;
 let qr=0,qt=0;Object.values(prog.quiz).forEach(q=>{qr+=q[0];qt+=q[1]});
 const nextUp=ORDERED.filter(f=>!touched(f.key)).slice(0,3);
 const pct=Math.round(tn/total*100);
 const wasOpen=!!(el.querySelector&&el.querySelector("#pgDetails[open]"));
 /* A2 mastery ring: adaptive estimate, honest about coverage.
    credit per core topic = adj * min(1, evidence/2) so untouched topics
    count 0 (raw adaptive a2Mastery reads 50% for a brand-new user). */
 const core=FEATS.filter(f=>!f.key.startsWith("skill:"));
 let ringFrac=0,cov=0,evSum=0;
 try{
  const A=window.__ksbAdaptive;
  if(A&&A.state&&A.eff){
   const st=A.state(),now=Date.now();let credit=0;
   for(const f of core){const e=A.eff(st.tags[f.key],now);
    credit+=e.adj*Math.min(1,e.evidence/2);evSum+=e.evidence;if(e.evidence>=2)cov++}
   ringFrac=core.length?credit/core.length:0;
  }
 }catch(e){}
 const ringReady=cov>=1||evSum>=2;
 const ringPct=ringReady?Math.min(99,Math.round(ringFrac*100)):0;
 const C=326.73,dash=(C*(ringReady?ringFrac:0)).toFixed(1);
 let calm="";
 try{
  const app=window.__ksbApp||{},m=app.ensureMeta?app.ensureMeta():(prog.meta||{}),lv=app.levelOf?app.levelOf(m.xp||0):{level:1};
  calm=`<p class="pg-calm">${(window.__ksbStreakDisplay?window.__ksbStreakDisplay(m):m.streak.cur)}-day daily streak · XP Level ${lv.level} (${lv.into||0}/${lv.need||0} XP in this level)</p>`;
 }catch(e){}
 let h=`<div class="pg-ring-card">
  <div class="pg-ring" role="progressbar" aria-label="A2 grammar mastery" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${ringPct}" aria-valuetext="${ringReady?ringPct+" percent, coverage "+cov+" of "+core.length+" topics":"Not enough answers yet"}">
   <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="52"></circle>${ringReady&&ringFrac>0?`<circle class="fg" cx="60" cy="60" r="52" stroke-dasharray="${dash} ${C}" transform="rotate(-90 60 60)"></circle>`:""}</svg>
   <span class="pg-ring-c" aria-hidden="true">${ringReady?ringPct+"%":"—"}</span></div>
  <div class="pg-ring-meta"><h3>A2 grammar mastery</h3>
   <p>${ringReady?`Estimate from your answers across ${core.length} A2 grammar topics · coverage ${cov}/${core.length} with enough evidence · ${solid} solid in quizzes`:"Not enough answers yet — answer a few questions and this fills in."}</p>
   ${calm}</div></div>`;
 try{
  const b1=window.__ksbB1?window.__ksbB1.status():null;
  if(b1){
   const leg=(name,done,detail,pct)=>`<div style="margin:10px 0"><p style="margin:0 0 4px;font-weight:600">${done?"✓":"○"} ${name} · ${detail}</p>
    <div class="meter" role="progressbar" aria-label="${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div></div>`;
   const weak=FEATS.filter(f=>f.g==="Particles").map(f=>{
     const q=prog.quiz[f.key]||[0,0];return{f,ok:q[0]||0,n:q[1]||0,pct:q[1]?Math.round(q[0]/q[1]*100):null};
    }).filter(x=>x.n>=3).sort((a,b)=>a.pct-b.pct).slice(0,4);
   h+=`<div class="pg-ring-card" style="display:block" id="pgGate">
    <h3 style="margin-top:0">B1 Entry Test</h3>
    ${leg("B1 Entry Test",b1.unlocked,b1.unlocked?"passed — B1 content unlocked":"not passed yet",b1.unlocked?100:0)}
    <p class="hint">${b1.unlocked?"🔓 B1 content unlocked — ready to start B1.":"The only way to unlock B1: 80% overall, 70% in every section, and 9/10 particles. B1 content stays hidden until you pass."}</p>
    <h4>Weak particles</h4>
    ${weak.length?`<ul class="feats">${weak.map(x=>`<li class="feat"><span class="fl">${esc(x.f.label)}<small>${esc(x.f.desc)}</small></span><span>${x.pct}% (${x.ok}/${x.n})</span></li>`).join("")}</ul>`
      :`<p class="hint">Not enough particle answers yet — Predict will fill this in.</p>`}
   </div>`;
  }
 }catch(e){}
 let d=weekSummary()+`<p class="pgsum">Tried ${tn} of ${total} grammar features · ${solid} solid in quizzes · quiz accuracy ${qt?Math.round(qr/qt*100)+"% ("+qr+"/"+qt+")":"none yet"}</p>
 <div class="meter" role="progressbar" aria-label="Features tried" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${tn}"><i style="width:${pct}%"></i></div>`;
 if(nextUp.length)d+=`<h3 class="pgh">Try next</h3><ul class="feats">${nextUp.map(f=>`<li class="feat"><span class="fdot" aria-hidden="true">○</span><span class="fl">${esc(f.label)}<small>${esc(f.desc)}</small></span><span></span><button class="btn sm" type="button" data-try="${f.key}">Try it</button></li>`).join("")}</ul>`;
 else d+=`<p class="note">You've tried every feature. Keep using Predict to make them stick.</p>`;
 const groups=[...new Set(FEATS.map(f=>f.g))];
 for(const g of groups){
  d+=`<h3 class="pgh">${esc(g)}</h3><ul class="feats">`+FEATS.filter(f=>f.g===g).map(f=>{
   const q=prog.quiz[f.key],st_=mastered(f.key)?["●","Solid"]:touched(f.key)?["◐","Tried"]:["○","Not tried"];
   return `<li class="feat"><span class="fdot" aria-hidden="true">${st_[0]}</span><span class="fl">${esc(f.label)}<small>${esc(f.desc)}</small></span><span class="fq"><span class="sr">${st_[1]}. </span>${q?`quiz ${q[0]}/${q[1]}`:st_[1]}</span>${touched(f.key)?"<span></span>":`<button class="btn sm" type="button" data-try="${f.key}">Try it</button>`}</li>`;
  }).join("")+"</ul>";
 }
 h+=`<details class="pg-details" id="pgDetails"${wasOpen?" open":""}><summary>Detailed stats</summary>${(typeof timeHTML==="function"?timeHTML():"")+d}</details>`;
 h+=`<div class="actions pg-actions"><button class="btn sm" id="pgNudge" type="button">${store.get("ksb_nudge_off")==="1"?"Show suggestions in step 3":"Hide suggestions in step 3"}</button><button class="btn sm" id="pgBackup" type="button">Back up</button><button class="btn sm" id="pgRestore" type="button">Restore</button><button class="btn sm" id="pgReset" type="button">Reset progress</button></div>`;
 el.innerHTML=h;
}

/* ================= practice: shared sentence helpers, listening, reading ================= */
function anyCfg(){
 const mood=rand(["statement","statement","statement","statement","yn","yn","wh","shall","suggest"]),wh=rand(WHS);
 let structs=MIXS;
 if(mood==="shall"||mood==="suggest")structs=NOADJ;else if(mood==="wh")structs=MIXS.filter(sx=>whOK(wh,sx));
 const neg=(mood==="shall"||mood==="suggest")?"none":rand(["none","none","none","none","an","mot"]);
 const s={level:rand(["polite","polite","polite","casual","formal"]),mood,wh:mood==="wh"?wh:"what",subj:rand(["topic","topic","subject"]),obj:rand(["obj","obj","obj","topic"]),whom:rand(["hago","rang","wa"]),neg,negForm:rand(["short","short","long"])};
 return mkCfg(structs,{st:s});
}
function sentOf(cfg){return withCfg(cfg,()=>{const a=activeSel();return{ko:plain(buildTokens(tense,a),true),en:english(tense,a)}})}
const timeFits=(cfg,k)=>{
 const a=cfg?cfg.sel:null,tt=a&&a.T!=null&&ACTIVE[cfg.structure].includes("T")&&!(cfg.st.mood==="wh"&&cfg.st.wh==="when")?T[a.T]:null;
 if(!tt)return true;
 const{aux,t}=keyInfo(k);
 if(tt.ko==="처음"&&t==="pres"&&(aux==="none"||aux==="prog"))return false;
 if(tt.t==="past")return t==="past";
 if(tt.t==="future")return !(t==="past"&&["none","prog","try"].includes(aux));
 if(tt.t==="present")return !(t==="past"&&["none","prog"].includes(aux));
 return true;
};
function genSentence(){
 const c0=anyCfg(),m=c0.st.mood;
 let forms=(m==="shall"||m==="suggest")?["pres"]:okForms(c0).filter(k=>(TSIMPLE.includes(k)||Math.random()<.25)&&timeFits(c0,k));
 if(!forms.length)forms=okForms(c0).filter(k=>timeFits(c0,k));
 const k=pickW(forms.length?forms:["pres"],x=>"tense:"+x),cfg={...c0,tense:k};
 return{cfg,...sentOf(cfg)};
}
function variantOf(cfg){
 for(let i=0;i<40;i++){
  const kind=rand(["tense","S","V","T","P","O","M","H"]);let c=null;
  if(kind==="tense"){const f=okForms(cfg).filter(x=>x!==cfg.tense&&TSIMPLE.includes(x)&&timeFits(cfg,x));if(f.length&&cfg.st.mood!=="shall"&&cfg.st.mood!=="suggest")c={...cfg,tense:rand(f)}}
  else if(cfg.sel[kind]!=null&&ACTIVE[cfg.structure].includes(kind)){
   const idx=rand(DB[kind].map((_,j)=>j).filter(j=>j!==cfg.sel[kind])),sel2={...cfg.sel,[kind]:idx};
   if(withCfg(cfg,()=>validSel(sel2,cfg.structure))&&timeFits({...cfg,sel:sel2},cfg.tense))c={...cfg,sel:sel2};
  }
  if(c)return{cfg:c,...sentOf(c)};
 }
 return null;
}
function meaningQ(){
 const base=genSentence(),ens=[base.en];
 for(let i=0;i<30&&ens.length<4;i++){const v=variantOf(base.cfg);if(v&&!ens.includes(v.en))ens.push(v.en)}
 if(ens.length<4)throw new Error("few variants");
 return{cfg:base.cfg,ko:base.ko,en:base.en,choices:shuffle(ens),answered:null};
}
function tokGlosses(cfg){
 return withCfg(cfg,()=>{
  const a=activeSel(),tk=buildTokens(tense,a),v=a.V!=null?V[a.V]:null;
  return tk.map(t=>{
   let g="";
   if(t.wh)g=WHW[st.wh];
   else if(t.slot==="S"){const s=S[a.S],mk=subjMark(s);g=`${subGl(s)} · ${mk.hon?"honored subject":st.subj==="topic"?"topic":"subject"}`}
   else if(t.slot==="T")g=T[a.T].gl;
   else if(t.slot==="M")g=M[a.M].ko==="혼자"?M[a.M].gl:M[a.M].en;
   else if(t.slot==="P")g=v&&v.dest?destEn(P[a.P]):P[a.P].en;
   else if(t.slot==="O")g=`${O[a.O].gl} · object`;
   else if(t.slot==="H")g=H[a.H].gl;
   else if(t.slot==="N")g=st.neg==="an"?"not":"cannot";
   else if(t.slot==="V")g=`${v.gl} · ${TN[tense].label.toLowerCase()}`;
   return{text:t.text,slot:t.slot,gl:g};
  });
 });
}
const plainKo=s=>s.replace(/[.?]$/,"");
const normKo=s=>s.replace(/[\s.,?!]/g,"");
function diffHTML(typed,ans){
 const a=ans.replace(/[.?]$/,"").split(/\s+/),t=typed.replace(/[.,?!]/g,"").trim().split(/\s+/);
 return a.map((w,i)=>t[i]===w?`<mark class="ok">${esc(w)}</mark>`:`<mark class="no">${esc(w)}</mark>`).join(" ");
}
function playKo(s,rate,opts){try{return speak(plainKo(s),rate||.9,opts)}catch(e){}}

/* ---- listening ---- */
let ls=null,lsSpeed=1;
function paintLsSpeed(){document.querySelectorAll("[data-lspeed]").forEach(b=>b.setAttribute("aria-pressed",String(parseFloat(b.dataset.lspeed)===lsSpeed)))}
function lsRate(){const g=window.__ksbAudioSpeed?window.__ksbAudioSpeed():1;return .9*lsSpeed/(g||1)}
function newListen(){
 let q=null;for(let i=0;i<20&&!q;i++){try{q=meaningQ()}catch(e){q=null}}
 ls=q;if(ls){ls.audioUnavailable=!(window.KoreanAudio&&KoreanAudio.has(plainKo(ls.ko)));ls.mode=$("lsMode").value;ls.typed="";ls.ok=null;ls.hint=false;ls.gl=tokGlosses(ls.cfg)}
 renderListen();paintLsSpeed();
 if(ls)playListen(ls,lsRate());
}
function playListen(q,rate){
 /* Autoplay never burns Gemini quota: only cached clips or the Supertonic
    voice auto-play. Manual Play (force) may generate as fallback. */
 const ka=window.KoreanAudio;
 const autoOk=ka&&((ka.isCached&&ka.isCached(plainKo(q.ko)))||
  (ka.supertonicReady&&ka.supertonicReady()));
 if(rate&&rate.force!==true&&!autoOk){
  if(q.audioUnavailable)showAudioNote("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice → Sound & motion → Download voice. This one will not count.");
  else showAudioNote("Tap Play to hear it.");
  return;
 }
 const r=rate&&rate.rate!=null?rate.rate:rate;
 playKo(q.ko,r,{
  onEnd:()=>{if(ls===q&&q.audioUnavailable){q.audioUnavailable=false;renderListen()}},
  onMissing:()=>{if(ls===q&&q.answered==null&&q.ok==null){q.audioUnavailable=true;renderListen()}},
  onError:()=>{if(ls===q&&q.answered==null&&q.ok==null){q.audioUnavailable=true;renderListen()}}
 });
}
function glossListHTML(gl){return`<dl>${gl.map(g=>`<dt lang="ko">${esc(g.text)}</dt><dd>${esc(g.gl)}</dd>`).join("")}</dl>`}
function renderListen(){
 const box=$("ls");
 if(!ls){box.innerHTML='<p class="note">Couldn\'t build a question. Try again.</p>';return}
 const q=ls,done=q.answered!=null||q.ok!=null;
 let h=`<div class="qcard"><p class="qprompt">${q.mode==="pick"?"Listen, then choose the meaning.":"Listen, then type what you heard in Korean."}</p>
 <div class="actions"><button class="btn primary" type="button" data-lplay="1">Play</button><button class="btn" type="button" data-lplay="slow">Slow</button></div>`+
 (q.audioUnavailable&&!done?`<div class="fb bad"><p>Audio is unavailable on this device, so this one will not count. Tap Play to retry, or download the Supertonic voice in Settings → Sound & motion → Download voice.</p></div>`:"");
 if(q.mode==="pick"){
  h+=`<div class="opts" role="group" aria-label="Answer choices">${q.choices.map((c,i)=>`<button type="button" class="opt${done&&!q.audioUnavailable?(c===q.en?" right":i===q.answered?" wrong":""):""}" data-lopt="${i}"${done?" disabled":""}><kbd>${i+1}</kbd>${esc(c)}</button>`).join("")}</div>`;
 }else if(!done){
  const app=window.__ksbApp||{};
  if(!q.composer&&app.makeComposer){q.composer=app.makeComposer();q.composer.set(q.typed||"")}
  h+=`<div class="typebox" style="margin-top:12px"><div class="typeout" id="lsTypeOut" lang="ko" tabindex="0" aria-label="Type the Korean sentence">${q.composer&&app.typeOutHTML?app.typeOutHTML(q.composer):esc(q.typed)}</div></div>
  <p class="hint">No Korean keyboard needed — click the keys, or type on your English keyboard (q=ㅂ w=ㅈ e=ㄷ … like a Korean 2-set keyboard).</p>
  <div class="actions"><button class="btn primary" id="lsCheck" type="button">Check</button></div>
  ${app.hangulKeyboardHTML?app.hangulKeyboardHTML("lsKb"):""}
  ${q.hint?`<div class="translation"><strong>English</strong>${esc(q.en)}</div>`:`<button class="btn sm" type="button" data-lhint="1">Show the English as a hint</button>`}`;
 }
 if(done){
  const ok=q.ok!=null?q.ok:q.choices[q.answered]===q.en;
  h+=q.audioUnavailable?`<div class="fb"><p class="fbh">Audio unavailable — not counted.</p>`
   :`<div class="fb${ok?"":" bad"}"><p class="fbh">${ok?"✓ Correct.":"✗ Not quite."}</p>`;
  h+=`${q.mode==="type"&&q.typed?`<p class="hint">You typed: <span lang="ko">${diffHTML(q.typed,q.ko)}</span></p>`:""}
  <p class="rvbig" lang="ko" style="margin:6px 0">${esc(q.ko)}</p><p>${esc(q.en)}</p>${glossListHTML(q.gl)}
  <div class="actions"><button class="btn primary" id="lsNext" type="button">Next (N)</button><button class="btn sm" type="button" data-lplay="1">Again</button></div></div>`;
 }
 box.innerHTML=h+"</div>";
 const lsOut=$("lsTypeOut");
 if(lsOut&&q.composer&&!done){
  const app=window.__ksbApp||{};
  const paint=()=>{lsOut.innerHTML=app.typeOutHTML?app.typeOutHTML(q.composer):esc(q.composer.value)};
  if(app.wireKeyboard)app.wireKeyboard("lsKb",q.composer,()=>{paint();lsOut.focus({preventScroll:true})});
  lsOut.onkeydown=e=>{
   if(e.key==="Enter"){e.preventDefault();lsCheck()}
   else if(e.key==="Backspace"){e.preventDefault();q.composer.backspace();paint()}
   else if(e.key===" "){e.preventDefault();q.composer.space();paint()}
   else if(app.QWERTY&&app.QWERTY[e.key]){e.preventDefault();q.composer.input(app.QWERTY[e.key]);paint()}
  };
 }
 $("lsStats").textContent=lstat.n?`Correct ${lstat.ok}/${lstat.n}`:"";
}
let lstat={ok:0,n:0};
window.addEventListener("ksb-voices-changed",()=>{
 if(ls&&ls.audioUnavailable&&window.KoreanAudio&&KoreanAudio.has(plainKo(ls.ko))){
  ls.audioUnavailable=false;renderListen()}});
function finishListen(ok){
 if(ls&&ls.audioUnavailable){renderListen();const b=$("lsNext");if(b)b.focus();announce("Audio unavailable — not counted.");return}
 lstat.n++;if(ok)lstat.ok++;recordQuiz("skill:listen",ok);logMiss({type:"listen",feat:"skill:listen",ko:ls.ko,en:ls.en,wrong:ls.typed||(ls.answered!=null&&ls.choices?ls.choices[ls.answered]:"")},ok);renderListen();
 const b=$("lsNext");if(b)b.focus();announce(ok?"Correct.":"Not quite. "+ls.ko);
 if(curTab==="progress")renderProgress();
}
function lsAnswer(i){if(!ls||ls.answered!=null||ls.mode!=="pick"||i<0||i>=ls.choices.length)return;ls.answered=i;finishListen(ls.choices[i]===ls.en)}
function lsCheck(){
 if(!ls||ls.ok!=null)return;
 const typed=ls.composer?ls.composer.value.trim():"";if(!typed){announce("Type what you heard first.");return}
 const app=window.__ksbApp||{};
 const gv=app.micGrade?app.micGrade(ls.composer,typed,[ls.ko]):null;
 if(gv&&gv.verdict==="close"&&app.micCloseProtect(ls.composer)){
  announce("Close — the mic may have misheard. Edit it or say it again; that try didn't count.");
  if(window.toast)toast("Close — "+(gv.explanation||"check the ending/particle.")+" Edit it or say it again; that try didn't count.");
  return;
 }
 ls.typed=typed;ls.ok=gv?gv.verdict==="correct":normKo(typed)===normKo(ls.ko);finishListen(ls.ok);
}

/* ---- split clauses: stacked lines after connectors, hinge + final-ending underline ---- */
let splitOn=true;
const HINGE_NOUN=new Set(["최고","광고","사고","신고","창고","라면","화면","장면","순서","문서","에서","에게서","한테서","으로서","그리고","그런데","그래서","그러니까","그렇지만"]);
function hingeOf(word){
 const w=word.replace(/[.?!,]$/,"");
 if(HINGE_NOUN.has(w))return null;
 for(const h of ["더라고요","거든요","잖아요","텐데","는데도","인데도","다가","지만","니까","면서","려고","길래","더니","는데","은데","인데","한데"]){
  if(w.length>=h.length&&w.endsWith(h))return h;
 }
 if(w.length>=3&&w.endsWith("데"))return "데";
 if(w.length>=2&&w.endsWith("서"))return "서";
 if(w.length>=2&&w.endsWith("면"))return "면";
 if(w.length>=2&&w.endsWith("고"))return "고";
 if(w==="겸")return "겸";
 return null;
}
let spokenOn=false;
const SPOKEN_RULES=[
 [/그러니까/g,"그니까"],[/그런데/g,"근데"],[/재미있/g,"재밌"],[/라고 하는/g,"라는"],[/다고 하는/g,"다는"],
 [/(?<![가-힣])것은/g,"건"],[/(?<![가-힣])것을/g,"걸"],[/(?<![가-힣])것이/g,"게"],
 [/이것은/g,"이건"],[/그것은/g,"그건"],[/저것은/g,"저건"],[/이것을/g,"이걸"],[/그것을/g,"그걸"],[/저것을/g,"저걸"],
 [/이것이/g,"이게"],[/그것이/g,"그게"],[/저것이/g,"저게"],[/이것/g,"이거"],[/그것/g,"그거"],[/저것/g,"저거"],
 [/무엇이/g,"뭐가"],[/무엇을/g,"뭘"],[/무엇/g,"뭐"],[/여기에서/g,"여기서"],[/거기에서/g,"거기서"],[/저기에서/g,"저기서"],[/어디에서/g,"어디서"],
 [/그러면/g,"그럼"],[/아니에요/g,"아녜요"],[/해야 해요/g,"해야 돼요"],[/해야 합니다/g,"해야 돼요"],
 [/감사합니다/g,"감사해요"],[/죄송합니다/g,"죄송해요"],[/알겠습니다/g,"알겠어요"],[/모르겠습니다/g,"모르겠어요"],
 [/^(저는|나는|제가|내가)\s+/,""]
];
function spokenText(text){let t=String(text);for(const [re,to] of SPOKEN_RULES)t=t.replace(re,to);return t}
function paintSpoken(){document.querySelectorAll("[data-spoken-toggle]").forEach(b=>b.setAttribute("aria-pressed",String(spokenOn)))}
window.__ksbSpokenText=spokenText;window.__ksbSpokenOn=()=>spokenOn;
function splitWordHTML(word,isFinal){
 const punct=/[.?!,]$/.test(word)?word.slice(-1):"";
 const core=punct?word.slice(0,-1):word;
 const h=hingeOf(word);
 if(h)return esc(core.slice(0,core.length-h.length))+'<span class="split-hinge">'+esc(h)+'</span>'+esc(punct);
 if(isFinal){
  const m=core.match(/(군요|세요|입니다|니까|요|다|까|죠|네)$/);
  if(m)return esc(core.slice(0,core.length-m[1].length))+'<span class="split-end">'+esc(m[1])+'</span>'+esc(punct);
 }
 return esc(word);
}
function splitHTML(text){
 if(!splitOn)return esc(text);
 const sentences=String(text).match(/[^.?]+[.?]?/g)||[String(text)];
 return sentences.map(sent=>{
  const words=sent.trim().split(/\s+/).filter(Boolean);
  return words.map((w,i)=>{
   const last=i===words.length-1;
   let html=splitWordHTML(w,last);
   const auxNext=words[i+1]&&/^(싶|있)/.test(words[i+1]);
   if(!last&&hingeOf(w)&&!(hingeOf(w)==="고"&&auxNext))html+='<span class="split-sep" aria-hidden="true"> /</span><br>';
   return html;
  }).join(" ");
 }).join(" ");
}
function paintSplit(){document.querySelectorAll("[data-split-toggle]").forEach(b=>b.setAttribute("aria-pressed",String(splitOn)))}
window.__ksbSplitHTML=splitHTML;window.__ksbSplitOn=()=>splitOn;window.__ksbHingeOf=hingeOf;
/* ---- reading ---- */
let rd=null,rstat={ok:0,n:0}; /* Speed Read timer removed 2026-12-26 */
function newRead(){
 let q=null;for(let i=0;i<20&&!q;i++){try{q=meaningQ()}catch(e){q=null}}
 rd=q;if(rd){rd.gl=tokGlosses(rd.cfg);rd.open=new Set()}
 renderRead();
}
function renderRead(){
 const box=$("rdq");
 if(!rd){box.innerHTML='<p class="note">Couldn\'t build a question. Try again.</p>';return}
 const q=rd,done=q.answered!=null;
 const words=q.gl.map((g,i)=>{const on=done||q.open.has(i);const btn=`<button type="button" class="token ${slotCls[g.slot]} rword${on?" open":""}" data-rword="${i}" lang="ko" aria-expanded="${on}"><span>${splitOn?splitWordHTML(g.text,i===q.gl.length-1):esc(g.text)}</span>${on?`<small>${esc(g.gl)}</small>`:""}</button>`;return splitOn&&i<q.gl.length-1&&hingeOf(g.text)?btn+'<span class="split-sep" aria-hidden="true"> /</span><br>':btn}).join(" ");
  let h=`<div class="qcard"><p class="qprompt">Read the sentence. Tap a word if you need help, then choose the meaning.</p>
  <div class="qsent" lang="ko">${words}<span class="dot" aria-hidden="true">${esc(q.ko.slice(-1))}</span></div>
  <p class="hint">${q.open.size?`You looked up ${q.open.size} word${q.open.size>1?"s":""}.`:"No words looked up yet."}</p>
  <div class="opts" role="group" aria-label="Answer choices">${q.choices.map((c,i)=>`<button type="button" class="opt${done?(c===q.en?" right":i===q.answered?" wrong":""):""}" data-ropt="${i}"${done?" disabled":""}><kbd>${i+1}</kbd>${esc(c)}</button>`).join("")}</div>`;
 if(done){
  const ok=q.choices[q.answered]===q.en;
  h+=`<div class="fb${ok?"":" bad"}"><p class="fbh">${ok?"✓ Correct.":`✗ Not quite. It means “${esc(q.en)}”.`}</p>
  <div class="actions"><button class="btn primary" id="rdNext" type="button">Next (N)</button><button class="btn sm" type="button" data-speak="${esc(plainKo(q.ko))}">Hear it</button></div></div>`;
 }
 box.innerHTML=h+"</div>";
 $("rdStats").textContent=rstat.n?`Correct ${rstat.ok}/${rstat.n}`:"";
}
function rdAnswer(i){
 if(!rd||rd.answered!=null||i<0||i>=rd.choices.length)return;
 rd.answered=i;const ok=rd.choices[i]===rd.en;
 rstat.n++;if(ok)rstat.ok++;recordQuiz("skill:read",ok);logMiss({type:"read",feat:"skill:read",ko:rd.ko,en:rd.en,wrong:ok?"":rd.choices[i]},ok);renderRead();
 const b=$("rdNext");if(b)b.focus();announce(ok?"Correct.":"Not quite. It means "+rd.en);
 if(curTab==="progress")renderProgress();
}

/* ================= practice: spot the mistake ================= */
const PAIRS={"은":"는","는":"은","이":"가","가":"이","을":"를","를":"을","이랑":"랑","랑":"이랑","과":"와","와":"과"};
const FIXKINDS=["batchim","batchim","place","stray","order","order","irreg","honor"];
function fixItem(kind){
 const struct=kind==="place"?["details","how","full"]:kind==="order"?["details","how","full","basic"]:MIXS;
 const lv=rand(["polite","polite","polite","casual","formal"]),fsubj=rand(["topic","topic","subject"]),sst={level:lv,subj:fsubj,obj:(kind==="batchim"&&fsubj==="subject"&&Math.random()<.5)?"topic":"obj",whom:rand(["hago","rang","wa"])};
 let ok=null;
 if(kind==="irreg")ok=c=>["d","b","l"].includes(clsOf(pEntry(V[c.sel.V])));
 if(kind==="honor")ok=c=>S[c.sel.S].hon;
 const c0=mkCfg(struct,{st:sst,needM:kind==="batchim"&&Math.random()<.3},ok,kind==="irreg"||kind==="honor"?200:80);
 const forms=okForms(c0).filter(k=>TSIMPLE.includes(k)&&timeFits(c0,k)),k=rand(forms.length?forms:["pres"]),cfg={...c0,tense:k};
 return withCfg(cfg,()=>{
  const a=activeSel(),parts=tokParts(a),words=parts.map(p=>p.head+p.tail),v=V[a.V],ctx=ctxOf(a);
  const en=english(tense,a),ko=plain(buildTokens(tense,a),true);
  const base={kind,cfg,en,ko,words,miss:false,done:false,step:1,wrongTaps:[],hint:"",expl:""};
  const lastI=words.length-1,single=!parts.some(p=>p.slot==="N")&&parts[lastI].slot==="V";
  if(kind==="batchim"){
   const cs=parts.map((p,i)=>({p,i})).filter(({p})=>!p.wh&&!p.ph&&p.head&&PAIRS[p.tail]&&["S","O","M"].includes(p.slot));
   if(!cs.length)return null;
   const {p,i}=rand(cs),fam=p.slot==="S"?(st.subj==="topic"?["은","는"]:["이","가"]):p.slot==="O"?(st.obj==="obj"?["을","를"]:["은","는"]):(st.whom==="wa"?["과","와"]:["이랑","랑"]);
   const hint=p.slot==="S"?(st.subj==="topic"?"The subject should be the topic (은/는).":"The subject should take 이/가."):p.slot==="O"?(st.obj==="obj"?"The object should take 을/를.":"The object should take 은/는 for contrast."):(st.whom==="wa"?"“With” should be 와/과.":"“With” should be (이)랑.");
   const wrong=words.slice();wrong[i]=p.head+PAIRS[p.tail];
   return{...base,wrong,idx:i,options:fam.map(t=>p.head+t),answer:p.head+p.tail,hint,expl:`${p.head} ends in ${hasFinal(p.head)?"a consonant (받침)":"a vowel"}, so the particle is ${p.tail}. After a consonant: 은, 이, 을, 과, 이랑. After a vowel: 는, 가, 를, 와, 랑.`};
  }
  if(kind==="place"){
   if(["전화하다","주다","알다","모르다","좋아하다","맞다","기억하다","이해하다"].includes(v.ko))return null;
   const i=parts.findIndex(p=>p.slot==="P"&&!p.wh&&p.head);if(i<0)return null;
   const p=parts[i],right=placePart(v),wr=right==="에"?"에서":"에",wrong=words.slice();wrong[i]=p.head+wr;
   return{...base,wrong,idx:i,options:["에","에서","에게","의"].map(t=>p.head+t),answer:p.head+right,hint:["가다","오다"].includes(v.ko)?"The place is the destination — where to, not where from.":`Choose the particle that fits the verb ${v.ko}.`,
    expl:right==="에"?`${v.ko} is about a destination or a location, so the place takes 에.`:`${v.ko} is an action done at a place, so the place takes 에서.`};
  }
  if(kind==="stray"){
   const w=words[lastI];
   if(!single||/\s/.test(w)||/거예요|거야|겁니다/.test(w))return null;
   const wrong=words.slice();wrong[lastI]=w+"를";
   return{...base,wrong,idx:lastI,options:[w,w+"를",w+"가",w+"에"],answer:w,hint:"Particles attach to nouns, not to the verb ending.",expl:"Particles attach to nouns. The verb ending never takes one."};
  }
  if(kind==="order"){
   let g=parts.length;while(g>0&&(parts[g-1].slot==="V"||parts[g-1].slot==="N"))g--;
   const non=words.slice(0,g),grp=words.slice(g);if(non.length<2||!grp.length)return null;
   const arr=(list,pos)=>[...list.slice(0,pos),...grp,...list.slice(pos)].join(" "),right=words.join(" ");
   const wrongs=[];
   for(let pos=0;pos<non.length;pos++){wrongs.push(arr(non,pos));const sw=non.slice();[sw[0],sw[1]]=[sw[1],sw[0]];wrongs.push(arr(sw,pos))}
   const p=Math.floor(Math.random()*non.length),wrongWords=[...non.slice(0,p),...grp,...non.slice(p)],shown=wrongWords.join(" ");
   const opts=[...new Set(shuffle(wrongs.filter(x=>x!==right&&x!==shown)))].slice(0,2);
   return{...base,wrong:wrongWords,idx:p,orderFrom:p,orderLen:grp.length,options:[...new Set([right,shown,...opts])],answer:right,hint:"",expl:"In Korean the verb goes at the very end of the sentence. The other parts can move around, but the verb stays last."};
  }
  if(kind==="irreg"){
   if(ctx.hon||!single||st.neg!=="none")return null;
   const correct=predText(v,tense),naive=conjMood({stem:v.stem,irr:"reg",hon:v.hon},tense,st.level,{hon:false,third:ctx.third,mood:"statement"});
   if(naive===correct)return null;
   const wrong=words.slice();wrong[lastI]=naive;
   const others=forms.filter(x=>x!==tense&&!(a.T!=null&&((tense==="pres"&&x==="fut")||(tense==="fut"&&x==="pres")))).map(x=>predText(v,x));
   const opts=[...new Set([correct,naive,...shuffle(others)])].slice(0,4);if(opts.length<3)return null;
   return{...base,wrong,idx:lastI,options:opts,answer:correct,hint:"The English tells you the tense.",expl:`${v.ko} is irregular: ${v.note}`};
  }
  if(kind==="honor"){
   if(!ctx.hon||!single||st.neg!=="none"||st.mood!=="statement")return null;
   const correct=predText(v,tense),base2={third:true,mood:"statement"},plainT=predText(v,tense,{...base2,hon:false});
   if(plainT===correct)return null;
   const fake=conjMood({stem:v.stem,irr:v.irr,hon:null},tense,st.level,{...base2,hon:true});
   const others=forms.filter(x=>x!==tense&&!(a.T!=null&&((tense==="pres"&&x==="fut")||(tense==="fut"&&x==="pres")))).map(x=>predText(v,x,{...base2,hon:true}));
   const opts=[...new Set([correct,plainT,...(["말하다","자다","있다"].includes(v.ko)?[]:[fake]),...shuffle(others)])].slice(0,4);if(opts.length<3)return null;
   const wrong=words.slice();wrong[lastI]=plainT;
   return{...base,wrong,idx:lastI,options:opts,answer:correct,hint:"The subject is someone you respect.",expl:`${S[a.S].ko} is someone you respect, so the verb is honorific${v.hon?`: ${v.ko} becomes ${v.hon}`:": add -(으)시- to the stem"}.`};
  }
  return null;
 });
}
function validFixItem(it){
 if(!it||!it.ko||!it.en||!it.answer||!it.options||it.options.length<2||it.options.length>4)return false;
 if(new Set(it.options).size!==it.options.length||it.options.filter(o=>o===it.answer).length!==1)return false;
 if(!Number.isInteger(it.idx)||it.idx<0||it.idx>=it.wrong.length)return false;
 if(it.wrong.join(" ")===it.ko.replace(/[.?!]$/,""))return false;
 const badEnd=/(거예요|거야|겁니다|이에요|예요|어요|아요|여요|세요|십니다|입니다|니다|해요|돼요)(을|를|이|가|은|는|에|에서|에게|도|만|과|와|랑)(\s|[.?!]|$)/;
 if(badEnd.test(it.ko)||/(은는|는은|이가|가이|을를|를을|에에|도도)/.test(it.ko))return false;
 if(it.ko.replace(/[.?!]$/,"").split(" ").filter(w=>/(은|는)$/.test(w)).length>1)return false;
 if(it.kind==="stray"&&(it.idx!==it.wrong.length-1||/\s/.test(it.answer)||/거예요|거야|겁니다/.test(it.answer)||(it.cfg&&it.cfg.st&&it.cfg.st.obj!=="obj")))return false;
 if(it.kind!=="order"){
  const fixed=it.wrong.slice();fixed[it.idx]=it.answer;
  if(fixed.join(" ")!==it.ko.replace(/[.?!]$/,""))return false;
 }
 return true;
}
let fx=null,fstat={ok:0,n:0};
function newFix(){
 let it=null;
 for(let i=0;i<60&&!it;i++){try{it=fixItem(rand(FIXKINDS));if(it&&!validFixItem(it))it=null}catch(e){it=null}}
 if(it)it.options=shuffle(it.options);
 fx=it;renderFix();
}
function renderFix(){
 const box=$("fxq");
 if(!fx){box.innerHTML='<p class="note">Couldn\'t build a question. Try again.</p>';return}
 const q=fx,orderK=q.kind==="order";
 const words=q.wrong.map((w,i)=>{
  const bad=q.wrongTaps.includes(i),good=q.step>=2&&(orderK?(i>=q.idx&&i<q.idx+(q.orderLen||1)):i===q.idx);
  return`<button type="button" class="token fword${bad?" no":""}${good?" hit":""}" data-fword="${i}" lang="ko"${q.step>=2||q.done?" disabled":""}>${esc(w)}</button>`}).join(" ");
 let h=`<div class="qcard"><p class="qprompt">${q.done?"Here is how it should read.":q.step===1?"This sentence has one mistake. Tap the wrong word.":orderK?"Which sentence puts the verb where it belongs?":"Choose the correct word to fix the sentence."}</p>
 <div class="qsent" lang="ko">${words}</div>
 <div class="translation"><strong>Meant to say</strong>${esc(q.en)}</div>${q.hint?`<p class="hint">${esc(q.hint)}</p>`:""}`;
 if(q.step===1&&!q.done&&q.wrongTaps.length)h+=`<p class="hint" role="status">Not that one. That word is fine. Look again.</p>`;
 if(q.step===2&&!q.done)h+=`<div class="opts" role="group" aria-label="Choices">${q.options.map((c,i)=>`<button type="button" class="opt" data-fopt="${i}" lang="ko"><kbd>${i+1}</kbd>${esc(c)}</button>`).join("")}</div>`;
 if(q.done){
  const ok=!q.miss;
  h+=`<div class="fb${ok?"":" bad"}"><p class="fbh">${ok?"✓ Correct.":"✗ Not quite."}</p>
  <p class="rvbig" lang="ko" style="margin:6px 0">${esc(q.ko)}</p><p>${esc(q.expl)}</p>
  <div class="actions"><button class="btn primary" id="fxNext" type="button">Next (N)</button><button class="btn sm" type="button" data-speak="${esc(plainKo(q.ko))}">Hear it</button></div></div>`;
 }
 box.innerHTML=h+"</div>";
 $("fxStats").textContent=fstat.n?`Correct ${fstat.ok}/${fstat.n}`:"";
}
function fxFinish(){
 fx.done=true;fstat.n++;if(!fx.miss)fstat.ok++;recordQuiz("skill:fix",!fx.miss);logMiss({type:"fix",feat:"skill:fix",ko:fx.ko,en:fx.en,wrong:(fx.wrong||[]).join(" "),note:fx.expl},!fx.miss);renderFix();
 const b=$("fxNext");if(b)b.focus();announce(fx.miss?"Not quite. Correct sentence: "+fx.ko:"Correct.");
 if(curTab==="progress")renderProgress();
}
function fxTap(i){
 if(!fx||fx.done||fx.step!==1)return;
 const good=fx.kind==="order"?(i>=fx.idx&&i<fx.idx+(fx.orderLen||1)):i===fx.idx;
 if(good){fx.step=2;renderFix();const b=document.querySelector("#fxq .opt");if(b)b.focus();announce("Right. Now choose the fix.")}
 else{fx.miss=true;if(!fx.wrongTaps.includes(i))fx.wrongTaps.push(i);const hadFocus=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.fword!==undefined;renderFix();if(hadFocus){const b=document.querySelector('#fxq [data-fword="'+i+'"]');if(b)b.focus({preventScroll:true})}announce("Not that word. Look again.")}
}
function fxOpt(i){
 if(!fx||fx.done||fx.step!==2||i<0||i>=fx.options.length)return;
 if(fx.options[i]!==fx.answer){fx.miss=true;noteAnswer({feat:"skill:fix",answer:fx.answer,choices:fx.options},false,fx.options[i])}
 fxFinish();
}

/* ================= practice: session (10 mixed questions) ================= */
const SESSION_PLAN=["predict","translate","predict","review","predict","translate","predict","review","predict","translate"];
let ss=null;
function leitnerGrade(it,ok){
 if(ok){it.box=Math.min(6,(it.box||1)+1);it.due=Date.now()+BOX_DAYS[it.box-1]*DAY}
 else{it.box=1;it.due=Date.now()+10*6e4}
 prog.rv.reviewed++;saveProg();persist();renderSaved();refreshDue();
}
function arrangeItem(){
 const g=genSentence(),gl=tokGlosses(g.cfg),words=gl.map(x=>x.text);
 let g0=gl.length;while(g0>0&&(gl[g0-1].slot==="V"||gl[g0-1].slot==="N"))g0--;
 const decoys=[];
 for(let i=0;i<25&&decoys.length<2;i++){
  const v=variantOf(g.cfg);if(!v)continue;
  const w=rand(tokGlosses(v.cfg).map(x=>x.text));
  if(!words.includes(w)&&!decoys.includes(w))decoys.push(w);
 }
 const chips=shuffle([...words,...decoys].map((w,i)=>({id:i,w})));
 return{type:"translate",en:g.en,ko:g.ko,cfg:g.cfg,words,tail:words.slice(g0),chips,picked:[],done:false,ok:null};
}
function arrangeOK(c){
 const p=c.picked.map(id=>c.chips.find(x=>x.id===id).w);
 if(p.length!==c.words.length)return false;
 if([...p].sort().join("|")!==[...c.words].sort().join("|"))return false;
 return c.tail.every((w,i)=>p[p.length-c.tail.length+i]===w);
}
function ssMake(type){
 if(type==="predict"){const q=makeQuestion("adaptive");if(!q)throw new Error("q");return{type,q}}
 if(type==="translate")return arrangeItem();
 const due=dueItems(),pool=due.length?due:saved,it=rand(pool);
 return{type:"review",id:it.id,revealed:false,ok:null};
}
function ssStart(){
 const plan=SESSION_PLAN.map(t=>t==="review"&&!saved.length?"predict":t);
 ss={plan,i:0,res:[],cur:null,done:false};
 ssNext(true);
}
function ssNext(first){
 if(!first)ss.i++;
 if(ss.i>=ss.plan.length){ss.done=true;ss.cur=null;renderSession();return}
 let c=null;
 for(let n=0;n<20&&!c;n++){try{c=ssMake(ss.plan[ss.i])}catch(e){c=null}}
 if(!c){c=ssMake("predict")}
 ss.cur=c;renderSession();
}
function ssLog(ok,label,answer){ss.res.push({type:ss.cur.type,ok,label,answer})}
const TYPE_LABEL={predict:"Predict",translate:"Translate",review:"Review"};
function renderSession(){
 const box=$("ss");
 if(!ss){
  box.innerHTML=`<p class="hint">Ten questions in a row: fill in the gap (Predict), build a sentence from words (Translate)${saved.length?`, and recall your saved sentences (Review)`:""}. Predict questions favor what you miss or haven't seen yet. You get a short results page at the end.</p>
  <div class="actions"><button class="btn primary" id="ssStart" type="button">Start a 10-question session</button></div>
  ${saved.length?"":'<p class="note">Save a few sentences with Save and Review cards will join the mix.</p>'}`;
  return;
 }
 if(ss.done){
  const n=ss.res.length,ok=ss.res.filter(r=>r.ok).length,by={};
  ss.res.forEach(r=>{const b=by[r.type]||(by[r.type]=[0,0]);b[1]++;if(r.ok)b[0]++});
  const missed=ss.res.filter(r=>!r.ok);
  box.innerHTML=`<div class="rvcard"><p class="rvbig">${ok} / ${n} correct</p>
  <div class="meter" role="progressbar" aria-label="Score" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${ok}"><i style="width:${n?Math.round(ok/n*100):0}%"></i></div>
  <p>${Object.keys(by).map(t=>`${TYPE_LABEL[t]} ${by[t][0]}/${by[t][1]}`).join(" · ")}</p>
  ${missed.length?`<h3 class="pgh">To look at again</h3><ul class="feats">${missed.map(r=>`<li class="feat"><span class="fdot" aria-hidden="true">✗</span><span class="fl">${esc(r.label)}<small lang="ko">${esc(r.answer)}</small></span><span></span><span></span></li>`).join("")}</ul>`:`<p class="note">No mistakes. Well done!</p>`}
  <div class="actions"><button class="btn primary" id="ssStart" type="button">New session</button></div></div>`;
  announce(`Session finished. ${ok} of ${n} correct.`);
  return;
 }
 const c=ss.cur,n=ss.plan.length;
 let h=`<p class="rvlab">Question ${ss.i+1} of ${n} · ${TYPE_LABEL[c.type]}</p><div class="meter" aria-hidden="true"><i style="width:${Math.round(ss.i/n*100)}%"></i></div>`;
 if(c.type==="predict"){
  const q=c.q,done=q.answered!=null,ok=done&&q.choices[q.answered]===q.answer;
  h+=`<div class="qcard"><p class="qprompt">${esc(q.prompt)}</p><div class="qsent" lang="ko">${qSentHTML(q)}</div><div class="translation"><strong>English</strong>${esc(q.en)}</div>
  <div class="opts" role="group" aria-label="Answer choices">${q.choices.map((x,i)=>`<button type="button" class="opt${done?(x===q.answer?" right":i===q.answered?" wrong":""):""}" data-sopt="${i}" lang="ko"${done?" disabled":""}><kbd>${i+1}</kbd>${esc(x)}</button>`).join("")}</div>
  ${done?`<div class="fb${ok?"":" bad"}"><p class="fbh">${ok?"✓ Correct.":`✗ The answer is “${esc(q.answer)}”.`}</p><dl>${q.rows.slice(0,2).map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl><div class="actions"><button class="btn primary" id="ssNext" type="button">${ss.i===n-1?"See results":"Next (N)"}</button></div></div>`:""}</div>`;
 }else if(c.type==="translate"){
  const used=new Set(c.picked);
  h+=`<div class="qcard"><p class="qprompt">Build the Korean sentence. Tap the words in order. Some words are extras.</p>
  <div class="translation"><strong>English</strong>${esc(c.en)}</div>
  <div class="qsent" lang="ko" aria-live="polite">${c.picked.length?c.picked.map(id=>`<span class="token k-N">${esc(c.chips.find(x=>x.id===id).w)}</span>`).join(" "):'<span class="hint">Your sentence appears here.</span>'}</div>
  <div class="opts chips" role="group" aria-label="Words">${c.chips.map(x=>`<button type="button" class="opt" data-schip="${x.id}" lang="ko"${used.has(x.id)||c.done?" disabled":""}>${esc(x.w)}</button>`).join("")}</div>
  ${c.done?`<div class="fb${c.ok?"":" bad"}"><p class="fbh">${c.ok?"✓ Correct.":"✗ Not quite."}</p><p class="rvbig" lang="ko" style="margin:6px 0">${esc(c.ko)}</p><div class="actions"><button class="btn sm" type="button" data-speak="${esc(plainKo(c.ko))}">Hear it</button><button class="btn primary" id="ssNext" type="button">${ss.i===n-1?"See results":"Next (N)"}</button></div></div>`
  :`<div class="actions"><button class="btn" id="ssUndo" type="button"${c.picked.length?"":" disabled"}>Undo</button><button class="btn primary" id="ssCheck" type="button"${c.picked.length?"":" disabled"}>Check</button><button class="btn sm" id="ssGive" type="button">Show answer</button></div>`}</div>`;
 }else{
  const it=saved.find(s=>s.id===c.id);
  h+=`<div class="rvcard"><p class="rvlab">Say it in Korean</p><div class="rvbig">${esc(it.en)}</div><p class="hint">${esc(it.meta)}</p>
  ${c.revealed?`<div class="rvans"><div class="rvbig" lang="ko">${esc(it.ko)}</div></div><div class="actions"><button class="btn sm" type="button" data-speak="${esc(plainKo(it.ko))}">Hear it</button><button class="btn" id="ssMiss" type="button">Not yet (1)</button><button class="btn primary" id="ssGot" type="button">Got it (2)</button></div>`
  :`<div class="actions"><button class="btn primary" id="ssShow" type="button">Show answer</button></div>`}</div>`;
 }
 box.innerHTML=h;
 const f=box.querySelector(".opt:not([disabled]),#ssShow,#ssNext,#ssGot");if(f)f.focus({preventScroll:true});
}
function ssPredict(i){
 const c=ss&&ss.cur;if(!c||c.type!=="predict"||c.q.answered!=null||i<0||i>=c.q.choices.length)return;
 const q=c.q;q.answered=i;const ok=q.choices[i]===q.answer;
 recordQuiz(q.feat,ok);noteAnswer(q,ok,q.choices[i]);mqPredict(q,ok,q.choices[i]);ssLog(ok,FEAT[q.feat]?FEAT[q.feat].label:q.feat,q.ko);
 renderSession();announce(ok?"Correct.":"Not quite. The answer is "+q.answer);
}
function ssChip(id){
 const c=ss&&ss.cur;if(!c||c.type!=="translate"||c.done||c.picked.includes(id))return;
 c.picked.push(id);renderSession();
}
function ssFinishArrange(ok,gave){
 const c=ss.cur;c.done=true;c.ok=ok;
 if(!gave){window.__xpModeOverride="translate";try{recordQuiz("tense:"+c.cfg.tense,ok)}finally{window.__xpModeOverride=null}}logMiss({type:"arrange",feat:"tense:"+c.cfg.tense,ko:c.ko,en:c.en},ok);
 ssLog(ok,c.en,c.ko);renderSession();announce(ok?"Correct.":"Not quite. "+c.ko);
}
function ssReviewGrade(ok){
 const c=ss.cur,it=saved.find(s=>s.id===c.id);if(!it)return;
 leitnerGrade(it,ok);ssLog(ok,it.en,it.ko);ssNext();
}
function ssClick(t){
 if(t.id==="ssStart"){ssStart();return true}
 if(!ss)return false;
 if(t.dataset.sopt!==undefined){ssPredict(+t.dataset.sopt);return true}
 if(t.dataset.schip!==undefined){ssChip(+t.dataset.schip);return true}
 switch(t.id){
  case"ssNext":ssNext();return true;
  case"ssUndo":ss.cur.picked.pop();renderSession();return true;
  case"ssCheck":ssFinishArrange(arrangeOK(ss.cur),false);return true;
  case"ssGive":ssFinishArrange(false,true);return true;
  case"ssShow":ss.cur.revealed=true;renderSession();return true;
  case"ssGot":ssReviewGrade(true);return true;
  case"ssMiss":ssReviewGrade(false);return true;
 }
 return false;
}

/* ================= practice: events ================= */
function practiceClick(t){
 if(t.dataset.tab){switchTab(t.dataset.tab,false);return true}
 if(t.dataset.opt!==undefined){answerQ(+t.dataset.opt);return true}
 if(ssClick(t))return true;
 if(t.dataset.lspeed){lsSpeed=parseFloat(t.dataset.lspeed);paintLsSpeed();if(typeof saveUI==="function")saveUI();announce("Listening speed "+lsSpeed+"×");return true}
  if(t.dataset.lplay){if(ls)playListen(ls,{force:true,rate:t.dataset.lplay==="slow"?lsRate()*0.61:lsRate()});return true}
 if(t.dataset.lopt!==undefined){lsAnswer(+t.dataset.lopt);return true}
 if(t.dataset.lhint){if(ls){ls.hint=true;ls.typed=ls.composer?ls.composer.value:"";renderListen();const i=$("lsTypeOut");if(i)i.focus({preventScroll:true})}return true}
 if(t.dataset.spokenToggle!==undefined){spokenOn=!spokenOn;paintSpoken();if(typeof saveUI==="function")saveUI();if(curTab==="predict")renderPredict();if(window.__ksbStoryRefresh)window.__ksbStoryRefresh();announce(spokenOn?"Spoken form on":"Spoken form off");return true}
  if(t.dataset.splitToggle!==undefined){splitOn=!splitOn;paintSplit();if(typeof saveUI==="function")saveUI();renderRead();if(window.__ksbClauseRefresh)window.__ksbClauseRefresh();if(window.__ksbStoryRefresh)window.__ksbStoryRefresh();announce(splitOn?"Split clauses on":"Split clauses off");return true}
  if(t.dataset.rword!==undefined){if(rd&&rd.answered==null){const i=+t.dataset.rword;if(rd.open.has(i))rd.open.delete(i);else rd.open.add(i);renderRead();const b=document.querySelector(`#rdq [data-rword="${i}"]`);if(b)b.focus({preventScroll:true})}return true}
 if(t.dataset.ropt!==undefined){rdAnswer(+t.dataset.ropt);return true}
 if(t.dataset.fword!==undefined){fxTap(+t.dataset.fword);return true}
 if(t.dataset.fopt!==undefined){fxOpt(+t.dataset.fopt);return true}
 if(t.id==="qNext"){newQuestion();const f=document.querySelector("#pq .opt");if(f)f.focus({preventScroll:true});return true}
 if(t.id==="qOpen"){if(pq){loadConfig(pq.cfg,"Opened the practice sentence.");scrollToEl($("stepFinal"),"start")}return true}
 if(t.dataset.try){applyFeature(t.dataset.try);return true}
 if(t.dataset.nudgeoff){store.set("ksb_nudge_off","1");renderNudge(false);announce("Suggestions hidden");return true}
 if(t.dataset.practice){$("pfocus").value=t.dataset.practice;pstat={ok:0,n:0,streak:0};switchTab("predict",true);newQuestion();scrollToEl($("practiceCard"),"start");return true}
 if(t.dataset.sopen!==undefined){
  const s=saved[+t.dataset.sopen];if(!s||!s.cfg)return true;
  const same=withCfg(s.cfg,()=>plain(buildTokens(tense,activeSel()),true))===s.ko;
  if(!same){announce("This saved sentence can't be reopened because the word lists changed.");$("copyStatus").textContent="Can't reopen this one";return true}
  loadConfig(s.cfg,"Opened your saved sentence.");scrollToEl($("stepFinal"),"start");return true;
 }
 switch(t.id){
  case"lsNext":newListen();return true;
  case"lsCheck":lsCheck();return true;
  case"rdNext":newRead();return true;
  case"fxNext":newFix();return true;
  case"chStart":startChallenge();return true;
  case"chCheck":checkChallenge();return true;
  case"chHint":hintChallenge();return true;
  case"chShow":showChallenge();return true;
  case"chNew":startChallenge();return true;
  case"chExit":ch=null;renderChallenge();return true;
  case"rvStartBtn":rvStart(false);return true;
  case"rvAllBtn":rvStart(true);return true;
  case"rvShow":rv.revealed=true;renderReview();return true;
  case"rvGot":rvGrade(true);return true;
  case"rvMiss":rvGrade(false);return true;
  case"rvDone":rv=null;renderReview();return true;
  case"pgNudge":store.set("ksb_nudge_off",store.get("ksb_nudge_off")==="1"?"0":"1");renderProgress();update();return true;
  case"pgBackup":backupData();return true;
  case"pgRestore":restoreData();return true;
  case"pgFocus":switchTab("session",true);ssStart();return true;
  case"pgReset":if(confirm("Reset your progress? Your saved sentences are not affected.")){if(typeof snap==="function")snap("Before reset");prog={seen:{},quiz:{},ch:{done:0,gaveUp:0},rv:{reviewed:0},conf:{},hist:[],miss:[],time:null,meta:null,resume:null};saveProg();flushProg();if(typeof paintMiss==="function")paintMiss();renderProgress();update()}return true;
 }
 if(t.dataset.chnext){startChallenge();return true}
 return false;
}
function practiceKey(e){
 const k=e.key;
 if(k==="?"){$("helpBtn").click();return}
 if(curTab==="predict"&&pq){
  if(pq.answered==null&&/^[1-4]$/.test(k)&&+k<=pq.choices.length){e.preventDefault();answerQ(+k-1)}
  else if(pq.answered!=null&&k.toLowerCase()==="n"){e.preventDefault();newQuestion();const o=document.querySelector("#pq .opt:not(:disabled)");if(o)o.focus({preventScroll:true})}
 }
 const lk=k.toLowerCase(),num=/^[1-4]$/.test(k)?+k-1:-1;
 if(curTab==="listen"&&ls){if(ls.mode==="pick"&&ls.answered==null&&num>=0){e.preventDefault();lsAnswer(num)}else if((ls.answered!=null||ls.ok!=null)&&lk==="n"){e.preventDefault();newListen()}}
 if(curTab==="read"&&rd){if(rd.answered==null&&num>=0){e.preventDefault();rdAnswer(num)}else if(rd.answered!=null&&lk==="n"){e.preventDefault();newRead()}}
 if(curTab==="story"){const nx=document.querySelector("#storyNext");if(nx&&lk==="n"){e.preventDefault();nx.click()}else if(num>=0&&num<3){const o=document.querySelectorAll("#storyBox [data-story-opt]:not([disabled])")[num];if(o){e.preventDefault();o.click()}}}
  if(curTab==="fix"&&fx){if(fx.step===2&&!fx.done&&num>=0){e.preventDefault();fxOpt(num)}else if(fx.done&&lk==="n"){e.preventDefault();newFix()}}
 if(curTab==="session"&&ss&&ss.cur){
  const c=ss.cur;
  if(c.type==="predict"){if(c.q.answered==null&&num>=0){e.preventDefault();ssPredict(num)}else if(c.q.answered!=null&&lk==="n"){e.preventDefault();ssNext()}}
  else if(c.type==="translate"){if(c.done&&lk==="n"){e.preventDefault();ssNext()}}
  else if(c.type==="review"&&c.revealed){if(k==="1"){e.preventDefault();ssReviewGrade(false)}else if(k==="2"){e.preventDefault();ssReviewGrade(true)}}
 }
 if(curTab==="session"&&typeof RS!=="undefined"&&RS&&!RS.done&&RS.cur&&(RS.cur.kind==="predict"||RS.cur.kind==="read"||RS.cur.kind==="listen")&&!RS.cur.done&&num>=0){
  const b=document.querySelector(`#ss [data-rs="opt"][data-i="${num}"]:not([disabled])`);
  if(b){e.preventDefault();b.click();return}
 }
 if(curTab==="session"&&typeof AKQ!=="undefined"&&AKQ&&AKQ.answered==null&&num>=0){
  const b=document.querySelector(`#ss [data-anki-opt="${num}"]:not([disabled])`);
  if(b){e.preventDefault();b.click();return}
 }
 if(curTab==="review"&&rv&&rv.i<rv.queue.length&&rv.revealed){
  if(k==="1"){e.preventDefault();rvGrade(false)}else if(k==="2"){e.preventDefault();rvGrade(true)}
 }
}
function initPractice(){
 $("pfocus").addEventListener("change",()=>{pstat={ok:0,n:0,streak:0};newQuestion()});
 $("lsMode").addEventListener("change",()=>{lstat={ok:0,n:0};newListen()});
 $("ls").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="lsTypeOut"){e.preventDefault();lsCheck()}});
 document.querySelector(".tabs").addEventListener("keydown",e=>{
   const _sch=window.__ksbSchedule;
   const tabs=[...document.querySelectorAll(".tab:not([hidden])")].filter(b=>b.style.display!=="none"&&getComputedStyle(b).display!=="none"&&(!_sch||["strengths","progress","dictation","vocab"].includes(b.dataset.tab)||_sch.allowed(b.dataset.tab)));
   if(!tabs.length)return;
   const i=Math.max(0,tabs.findIndex(b=>b.dataset.tab===curTab));
  let n=-1;
  if(e.key==="ArrowRight")n=(i+1)%tabs.length;else if(e.key==="ArrowLeft")n=(i-1+tabs.length)%tabs.length;
  else if(e.key==="Home")n=0;else if(e.key==="End")n=tabs.length-1;
  if(n>=0){e.preventDefault();switchTab(tabs[n].dataset.tab,true)}
 });
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshDue();if(curTab==="review"&&!rv)renderReview();}});
 try{newQuestion()}catch(e){}
 refreshDue();renderChStats();
}

/* ================= events ================= */
document.addEventListener("click",e=>{
 const t=e.target.closest("button");if(!t)return;
 if(practiceClick(t))return;
 if(t.matches(".chip")){
  const slot=t.dataset.slot,i=+t.dataset.i;
  if(t.classList.contains("dis")){$("note").textContent=t.dataset.why;announce(t.dataset.why);return}
  sel[slot]=sel[slot]===i?null:i;
  if(sel[slot]!=null&&ACTIVE[structure].includes(slot))activeTok=slot;
  update("");return;
 }
 if(t.matches(".tense")){if(t.classList.contains("dis")){$("note").textContent=t.dataset.why;announce(t.dataset.why);return}tense=t.dataset.t;update("");return}
 if(t.dataset.settense){tense=t.dataset.settense;update("");return}
 if(t.dataset.structure){setStructure(t.dataset.structure);return}
 if(t.dataset.seg){
  const key=t.dataset.seg,val=t.dataset.val;
  if(key==="autoP"){autoP=val;store.set("ksb_autop",val);update("");return}
  st[key]=val;
  if(key==="mood")moodChanged();else if(key==="wh")whChanged();
  update("");return;
 }
 if(t.dataset.tok){activeTok=t.dataset.tok;renderSentence();const ex=$("explain");scrollToEl(ex,"nearest");return}
 if(t.dataset.goto){const el=$("bank-"+t.dataset.goto);if(el){scrollToEl(el,"center");const c=el.querySelector(".chip[tabindex='0']")||el.querySelector(".chip");if(c)c.focus({preventScroll:true})}return}
 if(t.dataset.speak){speak(t.dataset.speak,.85);return}
 if(t.dataset.sreveal!==undefined){
  const sv=saved[+t.dataset.sreveal];if(!sv)return;
  const key=sv.id||sv.ko,rev=!savedRevealed.has(key);
  if(rev)savedRevealed.add(key);else savedRevealed.delete(key);
  const span=t.querySelector(".blur-en"),cap=t.querySelector(".reveal-cap");
  if(span){span.classList.toggle("revealed",rev);if(rev)span.removeAttribute("aria-hidden");else span.setAttribute("aria-hidden","true")}
  if(cap)cap.textContent=rev?"tap to hide":"tap to reveal";
  t.setAttribute("aria-expanded",rev);t.title=rev?"Tap to hide":"Tap to reveal";
  t.setAttribute("aria-label",rev?"English meaning shown. Activate to hide.":"English meaning hidden for "+sv.ko+". Activate to reveal.");
  if(rev)announce("English: "+sv.en);
  return;
 }
 if(t.dataset.sspeak!==undefined){speak(saved[+t.dataset.sspeak].ko.replace(/[.?]$/,""),.85);return}
 if(t.dataset.sdel!==undefined){saved.splice(+t.dataset.sdel,1);persist();renderSaved();update();announce("Deleted");return}
 if(t.dataset.act==="random"){randomize();return}
 if(t.dataset.act==="reset"){resetAll();return}
});
$("play").onclick=()=>{const x=currentText();if(x)speak(x.replace(/[.?]$/,""),.9)};
$("playSlow").onclick=()=>{const x=currentText();if(x)speak(x.replace(/[.?]$/,""),.55)};
$("copy").onclick=copySentence;
$("save").onclick=saveCurrent;
$("printBtn").onclick=printSaved;
$("dlBtn").onclick=downloadTxt;
$("clearBtn").onclick=()=>{if(saved.length&&confirm("Delete all saved sentences?")){saved=[];persist();renderSaved();update()}};
$("savedBtn").onclick=()=>scrollToEl($("savedCard"),"start");
$("practiceBtn").onclick=()=>scrollToEl($("practiceCard"),"start");
if($("themeBtn"))$("themeBtn").onclick=cycleTheme;
if($("fs"))$("fs").addEventListener("input",e=>setFs(parseFloat(e.target.value)));
window.openHelp=function(){if(window.__ksbApp)window.__ksbApp.micStopAll();
 const h=$("help");
 if(!h.showModal){alert("Shortcuts: 1/2/3 structure, [ ] tense, L level, N negation, P listen, S save, R random, X reset, D theme, +/- text size, T tour");return}
 if(!h.open)h.showModal();
 h.scrollTop=0;
 const t=$("helpTitle");if(t)t.focus({preventScroll:true});
 h.scrollTop=0;
};
$("helpBtn").onclick=()=>window.openHelp();
$("helpClose").onclick=()=>$("help").close();
$("help").addEventListener("click",e=>{if(e.target===$("help"))$("help").close()});
$("tourBtn").onclick=startTour;$("tourNext").onclick=tourNext;$("tourBack").onclick=tourBack;$("tourSkip").onclick=endTour;
window.addEventListener("beforeunload",stopSpeak);

// roving focus inside vocabulary banks
document.addEventListener("focusin",e=>{
 const c=e.target.closest&&e.target.closest(".chip");if(!c)return;
 const g=c.closest("[data-rove]");if(!g)return;
 const cs=[...g.querySelectorAll(".chip")];g.dataset.cur=cs.indexOf(c);cs.forEach(x=>x.tabIndex=x===c?0:-1);
});
document.addEventListener("keydown",e=>{
 const c=e.target.closest&&e.target.closest(".chip");
 if(c&&["ArrowRight","ArrowLeft","ArrowDown","ArrowUp","Home","End"].includes(e.key)){
  const g=c.closest("[data-rove]");if(!g)return;
  const cs=[...g.querySelectorAll(".chip")],i=cs.indexOf(c);
  let n=i;
  if(e.key==="ArrowRight"||e.key==="ArrowDown")n=Math.min(cs.length-1,i+1);
  if(e.key==="ArrowLeft"||e.key==="ArrowUp")n=Math.max(0,i-1);
  if(e.key==="Home")n=0;if(e.key==="End")n=cs.length-1;
  e.preventDefault();cs[n].focus();return;
 }
});
// global shortcuts
document.addEventListener("keydown",e=>{
 if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
 const tag=(e.target.tagName||"").toLowerCase();
 if(tag==="input"||tag==="textarea"||tag==="select"||e.target.isContentEditable||(e.target.closest&&e.target.closest(".typeout")))return;
 if(document.querySelector("dialog[open]"))return;
 const _ov=document.getElementById("searchOverlay");if(_ov&&!_ov.hidden)return;
 const _hub=document.getElementById("hubSheet");if(_hub&&!_hub.hidden)return;
 if(!tourOn&&window.__screen==="practice"&&e.target.closest&&(e.target.closest("#practiceCard")||window.__ksbTabName==="predict")){practiceKey(e);return}
 if(!tourOn&&window.__screen&&window.__screen!=="build"&&e.key!=="?")return;
 if(tourOn){
  if(e.key==="Escape"){e.preventDefault();endTour()}
  else if(e.key==="ArrowRight"&&tag!=="button"){tourNext()}
  else if(e.key==="ArrowLeft"&&tag!=="button"){tourBack()}
  return;
 }
 const k=e.key;
 if(k==="Escape"){if(activeTok){activeTok=null;showExplain(null);renderSentence()}return}
 if(/^[1-5]$/.test(k)){setStructure(["basic","details","how","full","adj"][+k-1]);announce("Structure "+STRUCT_LABEL[structure]);return}
 if(k==="["||k==="]"){tense=cycle(TALL,tense,k==="]"?1:-1);update("");announce(TN[tense].label);return}
 const lk=k.toLowerCase();
 if(lk==="l"){st.level=cycle(["polite","casual","formal"],st.level,1);update("");announce("Speech level: "+LV[st.level].label);return}
 if(lk==="n"){st.neg=cycle(["none","an","mot"],st.neg,1);update("");announce("Negation: "+({none:"off",an:"안",mot:"못"}[st.neg]));return}
 if(lk==="f"){st.negForm=st.negForm==="short"?"long":"short";update("");announce("Negation form: "+st.negForm);return}
 if(k==="P"){const x=currentText();if(x)speak(x.replace(/[.?]$/,""),.55);return}
 if(lk==="p"){const x=currentText();if(x)speak(x.replace(/[.?]$/,""),.9);return}
 if(lk==="s"){saveCurrent();return}
 if(lk==="c"){copySentence();return}
 if(lk==="r"){randomize();return}
 if(lk==="x"){resetAll();return}
 if(lk==="d"){cycleTheme();return}
 if(k==="+"||k==="="){setFs((parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fs"))||1)+.1);return}
 if(k==="-"||k==="_"){setFs((parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fs"))||1)-.1);return}
 if(lk==="q"){if(window.__ksbApp)window.__ksbApp.showScreen("practice");return}
 if(lk==="t"){startTour();return}
 if(k==="?"){$("helpBtn").click();return}
});



/* ===== Mistakes log, saved UI state, snapshots, backup / import ===== */
(function(){
"use strict";
const KEYS=["ksb_progress","ksb_saved","ksb_theme","ksb_fs","ksb_autop","ksb_nudge_off","ksb_ui","ksb_reduction"];
const MAXMISS=300,TYPE={predict:"Predict",listen:"Listening",read:"Reading",fix:"Fix it",arrange:"Arrange",translate:"Translate",type:"Typing",speak:"Speaking",game:"편의점 game",story:"Story Chain",clause:"Clause Combiner",modifier:"Noun-Modifier",diary:"일기 Diary",dictation:"Dictation"};
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);if(m<1)return"just now";if(m<60)return m+" min ago";const h=Math.round(m/60);if(h<24)return h+" h ago";const d=Math.round(h/24);return d+(d===1?" day ago":" days ago")};
const jget=k=>{try{return JSON.parse(store.get(k)||"null")}catch(e){return null}};
const featLabel=k=>(typeof FEAT!=="undefined"&&FEAT[k])?FEAT[k].label:k;
const spk=s=>{try{return esc(typeof plainKo==="function"?plainKo(s):s).replace(/[.?]$/,"")}catch(e){return esc(s)}};

/* ---------- storage health ---------- */
let storageOK=true;
try{localStorage.setItem("ksb_probe","1");localStorage.removeItem("ksb_probe")}catch(e){storageOK=false}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}

/* ---------- mistakes ---------- */
function missList(){if(!Array.isArray(prog.miss))prog.miss=[];return prog.miss}
window.logMiss=function(o,ok){
 try{
  if(!o||!o.ko)return;
  const L=missList(),k=o.type+"|"+o.ko,now=Date.now();let e=L.find(x=>x.k===k);
  if(!ok){
   if(e){e.n++;e.t=now;e.streak=0;if(o.wrong)e.wrong=o.wrong}
   else{L.push({k,type:o.type,feat:o.feat||"",ko:o.ko,en:o.en||"",ans:o.ans||"",wrong:o.wrong||"",rows:o.rows||null,note:o.note||"",n:1,t:now,streak:0});if(L.length>MAXMISS)L.sort((a,b)=>b.t-a.t).length=MAXMISS}
  }else if(e){e.streak=(e.streak||0)+1;if(e.streak>=3){L.splice(L.indexOf(e),1);
   prog.meta=prog.meta||{};prog.meta.mistakesCleared=(+prog.meta.mistakesCleared||0)+1}}
  saveProg();paintMiss();if(curTab==="mistakes"&&!md)renderMistakes();
 }catch(err){}
};
window.mqPredict=function(q,ok,chosen){logMiss({type:"predict",feat:q.feat,ko:q.ko,en:q.en,ans:q.answer,wrong:chosen,rows:q.rows,note:q.prompt},ok)};
function paintMiss(){
 const n=missList().length,b=$("missBadge"),t=$("mistakesBtn");
 const _locked=window.__ksbSchedule&&!window.__ksbSchedule.allowed("mistakes");
 if(b){b.hidden=!n||_locked;b.textContent=n;b.title=_locked?n+" mistakes — locked until Friday":""}
 if(t)t.textContent="Mistakes ("+n+")";
}
let md=null;
const MS_OPEN='<svg class="ms-status" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/></svg>';
function mItem(e,i){
 const rows=Array.isArray(e.rows)&&e.rows.length?`<dl>${e.rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>`:"";
 const typeLab=TYPE[e.type]||e.type;
 const featLab=e.feat&&featLabel(e.feat)!==typeLab?featLabel(e.feat):"";
 const labels=[typeLab,featLab,e.streak?`streak ${e.streak}/3`:""].filter(Boolean)
  .map(l=>`<span class="ms-label">${esc(l)}</span>`).join("");
 const diff=(e.wrong||e.ans)?`<div class="ms-diff" aria-label="Your answer compared with the correct answer">
  ${e.wrong?`<p class="ms-diff-line del"><span class="ms-sign" aria-hidden="true">-</span><span>You answered: <span lang="ko">${esc(e.wrong)}</span></span></p>`:""}
  ${e.ans?`<p class="ms-diff-line add"><span class="ms-sign" aria-hidden="true">+</span><span>Correct: <b lang="ko">${esc(e.ans)}</b></span></p>`:""}</div>`:"";
 return `<li class="mitem ms-row">
 <span class="ms-status-wrap" title="Open mistake">${MS_OPEN}</span>
 <div class="ms-main">
  <p class="ms-title" lang="ko">${fillBlankHTML(e.ko,e.ans)}</p>
  ${e.en?`<p class="mitem-en">${esc(e.en)}</p>`:""}
  <p class="ms-meta">${esc(typeLab)} · missed ${e.n}x · <time datetime="${new Date(e.t).toISOString()}">${ago(e.t)}</time></p>
  ${labels?`<p class="ms-labels">${labels}</p>`:""}
  ${diff}
  ${e.note&&(e.type==="fix"||e.type==="dictation")?`<p>${esc(e.note)}</p>`:""}${rows}
  <div class="actions ms-actions"><button class="btn sm primary" type="button" data-mspractice="${i}">Practice</button><button class="btn sm" type="button" data-speak="${spk(fillBlankText(e.ko,e.ans))}">Hear it</button><button class="btn sm" type="button" data-msdel="${i}">Dismiss</button></div>
 </div></li>`;
}
window.renderMistakes=function(){
 const box=$("ms");if(!box)return;const L=missList().slice().sort((a,b)=>b.t-a.t);
 if(md){return renderDrill(box)}
 if(!L.length){box.innerHTML=`<div class="ms-empty"><svg class="ms-empty-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5.5"/></svg><p class="rvlab">All clear</p><p class="rvbig">No open mistakes.</p><p class="hint">Every question you get wrong in Predict, Listening, Reading, Fix it, Arrange or Translate is saved here with the correct answer. Get one right three times in a row in the drill and it clears itself.</p></div>`;return}
 const byF={};L.forEach(e=>{const f=featLabel(e.feat)||TYPE[e.type];byF[f]=(byF[f]||0)+1});
 const top=Object.entries(byF).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>`${esc(x[0])} (${x[1]})`).join(", ");
 box.innerHTML=`<div class="ms-issues">
 <div class="ms-head"><span class="ms-head-count">${MS_OPEN} ${L.length} open mistake${L.length===1?"":"s"}</span><span class="pstats">Most missed: ${top}</span><span class="spacer"></span><button class="btn primary" type="button" id="msDrill">Drill ${L.length} mistake${L.length===1?"":"s"}</button><button class="btn sm" type="button" id="msClear">Clear all</button></div>
 <p class="hint ms-hint">Get a mistake right three times in a row in the drill and it leaves the list. Your mistakes are included in backups.</p>
 <ul class="slist ms-list">${L.map(e=>mItem(e,missList().indexOf(e))).join("")}</ul></div>`;
};
function startDrill(){
 const L=shuffle(missList()).sort((a,b)=>b.n-a.n+(Math.random()-.5)*.8);
 md={q:L.map(e=>e.k),i:0,rev:false,got:0,miss:0};renderMistakes();
}
function renderDrill(box){
 if(md.i>=md.q.length){box.innerHTML=`<div class="qcard"><p class="rvlab">Drill finished</p><p class="rvbig">${md.got} got it, ${md.miss} missed.</p><p class="hint">${missList().length} left in your mistakes list.</p><div class="actions"><button class="btn primary" type="button" id="msDone">Back to list</button></div></div>`;return}
 const e=missList().find(x=>x.k===md.q[md.i]);
 if(!e){md.i++;return renderDrill(box)}
 const rows=Array.isArray(e.rows)&&e.rows.length?`<dl>${e.rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>`:"";
 box.innerHTML=`<div class="qcard"><div class="meter" aria-hidden="true"><i style="width:${Math.round(md.i/md.q.length*100)}%"></i></div>
 <p class="rvlab">${md.i+1} of ${md.q.length} / ${esc(TYPE[e.type]||e.type)}${e.feat&&featLabel(e.feat)!==(TYPE[e.type]||e.type)?" / "+esc(featLabel(e.feat)):""}</p>
 <p class="qprompt">Say or write this in Korean, then reveal.</p><p class="rvbig">${esc(e.en)}</p>
 ${md.rev?`<div class="fb"><p class="rvbig" lang="ko" style="margin:0 0 6px">${fillBlankHTML(e.ko,e.ans)}</p>${e.wrong?`<p class="hint" style="margin:0">Last time you answered <span lang="ko" class="struck">${esc(e.wrong)}</span></p>`:""}${rows}<div class="actions"><button class="btn sm" type="button" data-speak="${spk(fillBlankText(e.ko,e.ans))}">Hear it</button></div></div>
 <div class="actions"><button class="btn primary" type="button" id="msGot">Got it</button><button class="btn" type="button" id="msNo">Missed it</button></div>`
 :`<div class="actions"><button class="btn primary" type="button" id="msRev">Reveal answer</button><button class="btn sm" type="button" id="msDone">Stop drill</button></div>`}</div>`;
 const f=box.querySelector("#msRev,#msGot");if(f)f.focus({preventScroll:true});
}
function drillGrade(ok){
 const e=missList().find(x=>x.k===md.q[md.i]);
 if(e){if(ok){e.streak=(e.streak||0)+1;md.got++;if(e.streak>=3){missList().splice(missList().indexOf(e),1);
  prog.meta=prog.meta||{};prog.meta.mistakesCleared=(+prog.meta.mistakesCleared||0)+1}}else{e.streak=0;e.n++;e.t=Date.now();md.miss++}}
 md.i++;md.rev=false;saveProg();paintMiss();renderMistakes();
 if(window.__ksbApp&&window.__ksbApp.awardXP)window.__ksbApp.awardXP(ok?8:2,null,{mode:"mistakes",kind:"production",feat:e&&e.feat,correct:ok});
}
document.addEventListener("click",ev=>{
 const t=ev.target.closest?ev.target.closest("#ms button"):null;if(!t)return;
 if(t.id==="msDrill")startDrill();
 else if(t.id==="msRev"){md.rev=true;renderMistakes()}
 else if(t.id==="msGot")drillGrade(true);
 else if(t.id==="msNo")drillGrade(false);
 else if(t.id==="msDone"){md=null;renderMistakes()}
 else if(t.id==="msClear"){if(confirm("Remove all "+missList().length+" mistakes from the list?")){snap("before clearing mistakes");prog.miss=[];saveProg();paintMiss();renderMistakes()}}
 else if(t.dataset.mspractice!=null){const e=missList()[+t.dataset.mspractice];if(e){md={q:[e.k],i:0,rev:false,got:0,miss:0};renderMistakes()}}
 else if(t.dataset.msdel!=null){missList().splice(+t.dataset.msdel,1);saveProg();paintMiss();renderMistakes()}
});

/* ---------- builder + UI state ---------- */
const STRUCTS=["basic","details","how","full","adj"];
window.saveUI=function(){
 try{
  const prev=jget("ksb_ui")||{};
  const core={structure,tense,st:{...st},sel:{...sel}};
  const changed=JSON.stringify({structure:prev.structure,tense:prev.tense,st:prev.st,sel:prev.sel})!==JSON.stringify(core);
  const ui={...core,tab:curTab==="backup"?(prev.tab&&prev.tab!=="backup"?prev.tab:"session"):curTab,pfocus:$("pfocus").value,chLevel:$("chLevel").value,lsMode:$("lsMode").value,lsSpeed,splitOn,spokenOn,updatedAt:changed?Date.now():(prev.updatedAt||Date.now()),stepIdx:(typeof stepIdx!=="undefined"?stepIdx:prev.stepIdx)};
  store.set("ksb_ui",JSON.stringify(ui));
 }catch(e){}
};
window.restoreUI=function(){
 try{
  const u=jget("ksb_ui");if(!u||typeof u!=="object")return;
  window.__ksbTab=u.tab;
  if(STRUCTS.includes(u.structure))structure=u.structure;
  if(typeof TN!=="undefined"&&TN[u.tense])tense=u.tense;
  if(u.st&&typeof u.st==="object")for(const k in DEF_ST)if(typeof u.st[k]==="string")st[k]=u.st[k];
  if(u.sel&&typeof u.sel==="object")for(const k in sel){const v=u.sel[k];sel[k]=(Number.isInteger(v)&&DB[k]&&v>=0&&v<DB[k].length)?v:null}
  ["pfocus","chLevel","lsMode"].forEach(id=>{const s=$(id);if(s&&u[id]&&[...s.options].some(o=>o.value===u[id]))s.value=u[id]});
  if([0.85,1,1.2].includes(u.lsSpeed))lsSpeed=u.lsSpeed;/* old Speed Read saved values ignored */if(typeof u.splitOn==="boolean")splitOn=u.splitOn;if(typeof u.spokenOn==="boolean")spokenOn=u.spokenOn;paintLsSpeed();paintSplit();paintSpoken();
  window.__ksbUiUpdatedAt=u.updatedAt||null;window.__ksbUiStepIdx=Number.isInteger(u.stepIdx)?u.stepIdx:null;
 }catch(e){}
};
window.restoreTab=function(){
 try{const t=window.__ksbTab;if(typeof t==="string"&&document.querySelector('.tab[data-tab="'+t+'"]'))switchTab(t,false)}catch(e){}
};
["pfocus","chLevel","lsMode"].forEach(id=>{const s=$(id);if(s)s.addEventListener("change",()=>saveUI())});

/* ---------- data collect / merge ---------- */
function stripSecrets(x){ /* API keys/tokens never enter a snapshot or backup file */
 if(!x||typeof x!=="object")return x;
 if(Array.isArray(x)){x.forEach(stripSecrets);return x}
 for(const k of Object.keys(x)){
  if(/^(api[-_]?key|api[-_]?secret|access[-_]?token|refresh[-_]?token|auth[-_]?token|client[-_]?secret|secret|password|token|authorization|bearer|x-api-key|sync[-_]?code)$/i.test(k)||(/[-_]key$/i.test(k)&&typeof x[k]==="string"&&x[k].length>20))delete x[k];else if(k==="key"&&typeof x[k]==="string"&&/^(AIza|AQ\.|sk-)/.test(x[k]))delete x[k];
  else stripSecrets(x[k]);
 }
 return x;
}
function collect(){
 try{flushProg()}catch(e){}
 try{const inc=JSON.parse(store.get("ksb_saved")||"[]");if(Array.isArray(inc)){const ids=new Set(saved.map(x=>x.id||x.ko+"|"+x.en));inc.forEach(x=>{if(x&&x.ko&&!ids.has(x.id||x.ko+"|"+x.en))saved.push(x)})}}catch(e){}
 const d={app:"ksb",v:2,date:new Date().toISOString(),
  prog:JSON.parse(JSON.stringify(prog)),saved:JSON.parse(JSON.stringify(saved)),
  theme:store.get("ksb_theme"),fs:store.get("ksb_fs"),autop:store.get("ksb_autop"),
  nudgeOff:store.get("ksb_nudge_off"),ui:jget("ksb_ui"),settings:jget("ksb_settings"),reduction:store.get("ksb_reduction"),
  prefsAt:+store.get("ksb_prefs_at")||0};
 stripSecrets(d);sanitizeProg(d.prog);
 return d;
}
const clampGameBest=v=>{const n=Math.floor(+v);return Number.isFinite(n)?Math.max(0,Math.min(6,n)):0};
function sanitizeProg(prog){if(prog&&prog.meta&&typeof prog.meta==="object"){if(window.__ksbB1PlusSanitize)window.__ksbB1PlusSanitize(prog.meta);if(window.__ksbPlusSanitize)window.__ksbPlusSanitize(prog.meta);if(window.__ksbVocabSanitize)window.__ksbVocabSanitize(prog.meta);prog.meta.gameBest=clampGameBest(prog.meta.gameBest);
 const sp=prog.meta.speaking;if(sp&&typeof sp==="object"&&sp.byId&&typeof sp.byId==="object"){
  const clean={};Object.entries(sp.byId).slice(0,500).forEach(([id,v])=>{if(!v||typeof v!=="object")return;
   const n=x=>Math.max(0,Math.min(1000000,Math.floor(+x)||0)),tags={};
   Object.entries(v.tags||{}).forEach(([t,c])=>{if(/^[a-z-]+$/.test(t))tags[t]=n(c)});
   clean[String(id).slice(0,120)]={attempts:n(v.attempts),correct:n(v.correct),close:n(v.close),wrong:n(v.wrong),best:Math.min(2,n(v.best)),streak:n(v.streak),bestStreak:n(v.bestStreak),tags,lastAt:n(v.lastAt)}});
  prog.meta.speaking={v:1,byId:clean};
 }else if(sp)delete prog.meta.speaking;
  const dc=prog.meta.dictation;
  if(dc&&typeof dc==="object"&&!Array.isArray(dc)){
   const n=x=>Math.max(0,Math.min(1000000,Math.floor(+x)||0)),days={};
   Object.entries(dc.days&&typeof dc.days==="object"?dc.days:{}).sort((a,b)=>a[0]<b[0]?-1:1).slice(-400).forEach(([k,v])=>{
    if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&v&&typeof v==="object")
     days[k]={correct:Math.min(50,n(v.total),n(v.correct)),total:Math.min(50,n(v.total)),at:Math.max(0,Math.floor(+v.at)||0)}});
   const t=dc.total&&typeof dc.total==="object"?dc.total:{};
   prog.meta.dictation={v:1,days,total:{done:n(t.done),correct:n(t.correct),attempts:n(t.attempts)},lastAt:Math.max(0,Math.floor(+dc.lastAt)||0)};
  }else if(dc)delete prog.meta.dictation;
 }stripSecrets(prog);return prog}
function valid(d){const ok=d&&d.app==="ksb"&&d.prog&&typeof d.prog==="object"&&!Array.isArray(d.prog)&&Array.isArray(d.saved)&&d.saved.every(x=>x&&typeof x.ko==="string"&&typeof x.en==="string");if(ok){if(Array.isArray(d.prog.hist))d.prog.hist=d.prog.hist.filter(h=>Array.isArray(h));if(Array.isArray(d.prog.miss))d.prog.miss=d.prog.miss.filter(m=>m&&typeof m==="object"&&m.k);["seen","quiz","conf"].forEach(k=>{if(Array.isArray(d.prog[k]))d.prog[k]={}});sanitizeProg(d.prog)}return ok}
function writeAll(d){ try{saveProg();flushProg()}catch(e){} /* replace semantics; never touches ksb_snaps, ksb_lastbackup,
   ksb_conv_key_*, ksb_conv_prefs, ksb_fixit_reports — keys survive a restore */
 stripSecrets(d);sanitizeProg(d.prog);
 try{const inc=JSON.parse(store.get("ksb_saved")||"[]");if(Array.isArray(inc)&&Array.isArray(d.saved)){const ids=new Set(d.saved.map(x=>x.id||x.ko+"|"+x.en));inc.forEach(x=>{if(x&&x.ko&&x.en&&!ids.has(x.id||x.ko+"|"+x.en))d.saved.push(x)})}
  const st=JSON.parse(store.get("ksb_progress")||"null");if(st&&st.time&&d.prog.time){d.prog.time.days=d.prog.time.days||{};for(const k in (st.time.days||{}))d.prog.time.days[k]=Math.max(d.prog.time.days[k]||0,st.time.days[k]||0);d.prog.time.sessions=Math.max(d.prog.time.sessions||0,st.time.sessions||0);d.prog.time.lastSessionAt=Math.max(d.prog.time.lastSessionAt||0,st.time.lastSessionAt||0)}}catch(e){}
 const pj=JSON.stringify(d.prog),sj=JSON.stringify(d.saved);
 try{cancelProgSave()}catch(e){}store.set("ksb_progress",pj);store.set("ksb_saved",sj);
 if(store.get("ksb_progress")!==pj||store.get("ksb_saved")!==sj)
  throw new Error("storage write failed");
 const opt=(k,v)=>{if(v!=null&&v!=="")store.set(k,typeof v==="string"?v:JSON.stringify(v));
  else try{localStorage.removeItem(k)}catch(e){}};
 opt("ksb_theme",d.theme);opt("ksb_fs",d.fs);opt("ksb_autop",d.autop);
 opt("ksb_nudge_off",d.nudgeOff);opt("ksb_ui",d.ui);opt("ksb_settings",d.settings);if(d.reduction!=null)opt("ksb_reduction",d.reduction);
 if(d.prefsAt)store.set("ksb_prefs_at",String(d.prefsAt));
}
function tot(q){return q&&q[1]||0}
function mergeTime(x,y){
 x=x||{};y=y||{};const d={};for(const k of new Set([...Object.keys(x.days||{}),...Object.keys(y.days||{})]))d[k]=Math.max((x.days||{})[k]||0,(y.days||{})[k]||0);
 return {days:d,sessions:Math.max(x.sessions||0,y.sessions||0),sessionsV2:Math.max(x.sessionsV2||0,y.sessionsV2||0),sessionsLegacy:Math.max(x.sessionsLegacy||0,y.sessionsLegacy||0),lastSessionAt:Math.max(x.lastSessionAt||0,y.lastSessionAt||0),first:Math.min(x.first||Infinity,y.first||Infinity)===Infinity?Date.now():Math.min(x.first||Infinity,y.first||Infinity)}
}
function merge(a,b){ /* a = current, b = imported */
 const p={seen:{},quiz:{},ch:{done:0,gaveUp:0},rv:{reviewed:0},conf:{},hist:[],miss:[]},pa=a.prog||{},pb=b.prog||{};
 for(const k of new Set([...Object.keys(pa.seen||{}),...Object.keys(pb.seen||{})])){const x=(pa.seen||{})[k],y=(pb.seen||{})[k];p.seen[k]=Math.min(x||Infinity,y||Infinity)}
 for(const k of new Set([...Object.keys(pa.quiz||{}),...Object.keys(pb.quiz||{})])){const x=(pa.quiz||{})[k],y=(pb.quiz||{})[k];p.quiz[k]=tot(x)>=tot(y)?x:y}
 p.ch.done=Math.max((pa.ch||{}).done||0,(pb.ch||{}).done||0);p.ch.gaveUp=Math.max((pa.ch||{}).gaveUp||0,(pb.ch||{}).gaveUp||0);
 p.rv.reviewed=Math.max((pa.rv||{}).reviewed||0,(pb.rv||{}).reviewed||0);
 for(const k of new Set([...Object.keys(pa.conf||{}),...Object.keys(pb.conf||{})])){const x=(pa.conf||{})[k],y=(pb.conf||{})[k];p.conf[k]=!x?y:!y?x:(x.n>=y.n?x:y)}
 const hs=new Set();[...(Array.isArray(pa.hist)?pa.hist:[]),...(Array.isArray(pb.hist)?pb.hist:[])].forEach(h=>{if(!Array.isArray(h))return;const key=h.join("|");if(!hs.has(key)){hs.add(key);p.hist.push(h)}});
 p.hist.sort((x,y)=>x[0]-y[0]);if(p.hist.length>1500)p.hist.splice(0,p.hist.length-1500);
 const mm=new Map();[...(Array.isArray(pb.miss)?pb.miss:[]),...(Array.isArray(pa.miss)?pa.miss:[])].forEach(m=>{if(!m||!m.k)return;const o=mm.get(m.k);if(!o||(m.t||0)>=(o.t||0))mm.set(m.k,m)});p.miss=[...mm.values()];
 p.time=mergeTime(pa.time,pb.time);
 const ma=pa.meta||{},mb=pb.meta||{};
 p.meta={...mb,...ma,xp:Math.max(ma.xp||0,mb.xp||0),sessionCount:Math.max(ma.sessionCount||0,mb.sessionCount||0),
  mistakesCleared:Math.max(+ma.mistakesCleared||0,+mb.mistakesCleared||0),
  gameBest:clampGameBest(Math.max(clampGameBest(ma.gameBest),clampGameBest(mb.gameBest))),
  streak:((ma.streak||{}).last||"")>=((mb.streak||{}).last||"")?(ma.streak||mb.streak||null):(mb.streak||null),
  seeded:true};
 if(window.__ksbB1PlusMerge)window.__ksbB1PlusMerge(ma,mb,p.meta);
 if(!p.meta.streak)delete p.meta.streak;
 /* XP daily state: import never rewinds today's diminishing/cap counters */
 (function(){const xa=ma.xpModes,xb=mb.xpModes;
  if(xa&&xb){if(xa.date===xb.date){const counts={};for(const k of new Set([...Object.keys(xa.counts||{}),...Object.keys(xb.counts||{})]))counts[k]=Math.max((xa.counts||{})[k]||0,(xb.counts||{})[k]||0);p.meta.xpModes={date:xa.date,counts}}
   else p.meta.xpModes=(xb.date||"")>(xa.date||"")?xb:xa}
  const da=ma.xpDay,db=mb.xpDay;
  if(da&&db)p.meta.xpDay=da.date===db.date?{date:da.date,xp:Math.max(da.xp||0,db.xp||0)}:((db.date||"")>(da.date||"")?db:da);
 })();
 /* ANKI-BEGIN backup merge: deck state lives in prog.meta.anki (already inside
    every backup/snapshot via prog). Deep-merge it so an import can never
    un-seed the one-time XP grant or rewind the weekly-check gate. */
 (function(){
  const aa=ma.anki||{},ab=mb.anki||{},out={word:{},sent:{}};
  const seeded=[aa.seeded,ab.seeded].filter(Boolean).sort((x,y)=>(y.xp||0)-(x.xp||0))[0];
  if(seeded)out.seeded=seeded;
  const wa=aa.weekly||{},wb=ab.weekly||{};
  out.weekly={lastPromptAt:Math.max(wa.lastPromptAt||0,wb.lastPromptAt||0),
   lastDoneAt:Math.max(wa.lastDoneAt||0,wb.lastDoneAt||0),
   lastScore:(wa.lastDoneAt||0)>=(wb.lastDoneAt||0)?(wa.lastScore||null):(wb.lastScore||null)};
  ["word","sent"].forEach(kind=>{
   const A=aa[kind]||{},B=ab[kind]||{};
   for(const id of new Set([...Object.keys(A),...Object.keys(B)])){
    const x=A[id],y=B[id];
    out[kind][id]=!x?y:!y?x:((x.n||0)>=(y.n||0)?x:y);
   }
  });
  if(aa.seeded||ab.seeded||Object.keys(out.word).length||Object.keys(out.sent).length||out.weekly.lastDoneAt||out.weekly.lastPromptAt)p.meta.anki=out;
 })();
 /* ANKI-END backup merge */
 /* COURSE backup merge: keep the course state with more completed lessons
    (tie: later updatedAt) so import never rewinds chapter progress. */
 (function(){
  const ca=ma.course,cb=mb.course;
  const score=c=>c?Object.values(c.lessons||{}).filter(l=>l&&l.completedAt).length*1e13+(c.updatedAt||0):-1;
  const win=score(ca)>=score(cb)?ca:cb;
  if(win){p.meta.course=JSON.parse(JSON.stringify(win));
   /* per-lesson union: never lose a lesson completed on the other device */
   const lessons={};
   [ca,cb].forEach(c=>{Object.entries((c&&c.lessons)||{}).forEach(([k,v])=>{
    const cur=lessons[k];
    const rank=x=>x?((x.completedAt?4:0)+(x.homeworkDone?2:0)+(x.checksDone?1:0))*1e13+(x.completedAt||x.updatedAt||0):-1;
    if(!cur||rank(v)>rank(cur))lessons[k]=JSON.parse(JSON.stringify(v));
   })});
   p.meta.course.lessons=lessons;
   const lv=[ca,cb].map(c=>c&&c.lessonView).filter(Boolean)
    .sort((x,y)=>(y.updatedAt||0)-(x.updatedAt||0))[0];
   if(lv)p.meta.course.lessonView=JSON.parse(JSON.stringify(lv));
   else delete p.meta.course.lessonView;
   p.meta.course.updatedAt=Math.max((ca&&ca.updatedAt)||0,(cb&&cb.updatedAt)||0);
   /* Legacy cleared flag is sticky: OR across backups so import can't re-lock B1 */
   const cleared=!!((ca&&ca.lockin&&ca.lockin.cleared)||(cb&&cb.lockin&&cb.lockin.cleared));
   if(cleared){p.meta.course.lockin=p.meta.course.lockin||{attempts:0,wins:0,best:0};p.meta.course.lockin.cleared=true;
    p.meta.course.lockin.wins=Math.max(p.meta.course.lockin.wins||0,(ca&&ca.lockin&&ca.lockin.wins)||0,(cb&&cb.lockin&&cb.lockin.wins)||0)}}
  if(ma.b1UnlockedAt||mb.b1UnlockedAt)p.meta.b1UnlockedAt=Math.min(ma.b1UnlockedAt||Infinity,mb.b1UnlockedAt||Infinity);
 })();
 /* ASSIGNMENTS backup merge: per-item best-of so import never rewinds a
    pass, double-pays XP, or loses the weekly due-date anchor. */
 (function(){
  const aa=ma.assignments,ab=mb.assignments;
  if(!aa&&!ab)return;
  const out={items:{},review:[],startedAt:Math.min((aa&&aa.startedAt)||Infinity,(ab&&ab.startedAt)||Infinity)};
  if(out.startedAt===Infinity)delete out.startedAt;
  const ids=new Set([...Object.keys((aa&&aa.items)||{}),...Object.keys((ab&&ab.items)||{})]);
  for(const id of ids){
   const x=(aa&&aa.items||{})[id]||{},y=(ab&&ab.items||{})[id]||{};
   const win=(x.passedAt||0)>=(y.passedAt||0)?x:y;
   /* best carries its denominator (legacy /10, current /12): keep the
      higher fraction's score+total pair, never a bare max relabelled */
   const bestFrac=o=>(o.best||0)/(o.bestTotal||10);
   const bestWin=bestFrac(x)>=bestFrac(y)?x:y;
   out.items[id]={...win,
    passedAt:Math.min(x.passedAt||Infinity,y.passedAt||Infinity)===Infinity?undefined:Math.min(x.passedAt||Infinity,y.passedAt||Infinity),
    best:bestWin.best||0,bestTotal:bestWin.best!=null?(bestWin.bestTotal||10):undefined,
    lastScore:(x.lastAt||0)>=(y.lastAt||0)?x.lastScore:y.lastScore,
    lastTotal:(x.lastAt||0)>=(y.lastAt||0)?x.lastTotal:y.lastTotal,
    lastAt:Math.max(x.lastAt||0,y.lastAt||0)||undefined,
    selfPct:(x.lastAt||0)>=(y.lastAt||0)?x.selfPct:y.selfPct,
    attempts:Math.max(x.attempts||0,y.attempts||0),
    xpAwarded:!!(x.xpAwarded||y.xpAwarded),
    reviewDueAt:Math.max(x.reviewDueAt||0,y.reviewDueAt||0)||undefined};
   delete out.items[id].draft;
  }
  const rm=new Map();
  [...((ab&&ab.review)||[]),...((aa&&aa.review)||[])].forEach(r=>{
   const o=rm.get(r.key);if(!o||(r.misses||0)>=(o.misses||0))rm.set(r.key,r)});
  out.review=[...rm.values()];
  out.updatedAt=Math.max((aa&&aa.updatedAt)||0,(ab&&ab.updatedAt)||0);
  p.meta.assignments=out;
 })();
 /* ADAPTIVE backup merge: per-tag/item best-of, never rewind mastery. */
 (function(){
  const aa=ma.adaptive,ab=mb.adaptive; if(!aa&&!ab)return;
  const out={v:1,tags:{},items:{},seededAt:Math.min((aa&&aa.seededAt)||Infinity,(ab&&ab.seededAt)||Infinity)};
  if(out.seededAt===Infinity)delete out.seededAt;
  for(const k of new Set([...Object.keys((aa&&aa.tags)||{}),...Object.keys((ab&&ab.tags)||{})])){
   const x=((aa&&aa.tags)||{})[k]||{},y=((ab&&ab.tags)||{})[k]||{};
   out.tags[k]={a:Math.max(x.a||1,y.a||1),b:Math.max(x.b||1,y.b||1),lastAt:Math.max(x.lastAt||0,y.lastAt||0)||null,
    attempts:Math.max(x.attempts||0,y.attempts||0),first:Math.max(x.first||0,y.first||0),
    hint:Math.max(x.hint||0,y.hint||0),close:Math.max(x.close||0,y.close||0),wrong:Math.max(x.wrong||0,y.wrong||0)};
  }
  for(const k of new Set([...Object.keys((aa&&aa.items)||{}),...Object.keys((ab&&ab.items)||{})])){
   const x=((aa&&aa.items)||{})[k]||{},y=((ab&&ab.items)||{})[k]||{};
   const win=(x.seen||0)>=(y.seen||0)?x:y;
   out.items[k]={seen:Math.max(x.seen||0,y.seen||0),lastAt:Math.max(x.lastAt||0,y.lastAt||0)||null,
    dueAt:Math.min(x.dueAt||Infinity,y.dueAt||Infinity)===Infinity?null:Math.min(x.dueAt||Infinity,y.dueAt||Infinity),
    intervalDays:Math.max(x.intervalDays||1,y.intervalDays||1),lapses:Math.max(x.lapses||0,y.lapses||0),streak:win.streak||0};
  }
  p.meta.adaptive=out;
 })();
 /* CONVERSATION backup merge: per-scenario best-of, review union, no draft, never any key */
 (function(){
  const ca=(ma&&ma.conversation)||{},cb=(mb&&mb.conversation)||{};
  const out={scenarios:{},review:[]};
  const ids=new Set([...Object.keys(ca.scenarios||{}),...Object.keys(cb.scenarios||{})]);
  for(const id of ids){
   const x=(ca.scenarios||{})[id]||{},y=(cb.scenarios||{})[id]||{};
   out.scenarios[id]={done:!!(x.done||y.done),attempts:Math.max(x.attempts||0,y.attempts||0),
    lastAt:Math.max(x.lastAt||0,y.lastAt||0)||null};
  }
  const seenR=new Set();
  for(const r of [...(ca.review||[]),...(cb.review||[])]){
   if(r&&r.ko&&!seenR.has(r.ko)){seenR.add(r.ko);out.review.push(r)}
  }
  out.review=out.review.slice(-60);
  p.meta.conversation=out;
 })();
 /* READING backup merge: per-story best-of, review union, no draft */
 (function(){
  const ra=(ma&&ma.reading)||{},rb=(mb&&mb.reading)||{};
  const out={items:{},review:[],startedAt:Math.min(ra.startedAt||Infinity,rb.startedAt||Infinity),
   updatedAt:Math.max(ra.updatedAt||0,rb.updatedAt||0),totalReadMs:Math.max(ra.totalReadMs||0,rb.totalReadMs||0)};
  if(!isFinite(out.startedAt))delete out.startedAt;
  const ids=new Set([...Object.keys(ra.items||{}),...Object.keys(rb.items||{})]);
  for(const id of ids){
   const x=(ra.items||{})[id]||{},y=(rb.items||{})[id]||{};
   out.items[id]={passedAt:Math.min(x.passedAt||Infinity,y.passedAt||Infinity),
    best:Math.max(x.best||0,y.best||0),attempts:Math.max(x.attempts||0,y.attempts||0),
    lastScore:(x.lastAt||0)>=(y.lastAt||0)?x.lastScore:y.lastScore,
    lastAt:Math.max(x.lastAt||0,y.lastAt||0)||null,
    xpAwarded:!!(x.xpAwarded||y.xpAwarded),
    reviewDueAt:Math.max(x.reviewDueAt||0,y.reviewDueAt||0)||null,
    readMs:Math.max(x.readMs||0,y.readMs||0)};
   if(!isFinite(out.items[id].passedAt))delete out.items[id].passedAt;
  }
  const seenR=new Map();
  for(const r of [...(ra.review||[]),...(rb.review||[])]){
   if(r&&r.key){const ex=seenR.get(r.key);if(!ex||(r.misses||0)>(ex.misses||0))seenR.set(r.key,r)}
  }
  out.review=[...seenR.values()].slice(-120);
  p.meta.reading=out;
 })();
 /* old speed-mode data in backups is carried untouched in prog.meta */
 /* GAME2 backup merge: best-of per location, never rewound */
 (function(){
  const ga=(ma&&ma.game2)||{},gb=(mb&&mb.game2)||{},loc={};
  ["store","cafe","food","subway","mix"].forEach(id=>{
   const x=(ga.loc||{})[id]||{},y=(gb.loc||{})[id]||{};
   loc[id]={done:Math.max(x.done||0,y.done||0),best:Math.max(x.best||0,y.best||0),
    tier:Math.max(x.tier||1,y.tier||1),
    recent:((x.recent||[]).length>=(y.recent||[]).length?(x.recent||[]):(y.recent||[])).slice(-20)};
  });
  const nd={};[ga,gb].forEach(g=>{const d=g.nodeDone||{};for(const k in d){const x=nd[k]||{done:0,best:0};
   nd[k]={done:Math.max(x.done||0,d[k].done||0),best:Math.max(x.best||0,d[k].best||0),mastery:Math.max(x.mastery||0,d[k].mastery||0),masteryRuns:Math.max(x.masteryRuns||0,d[k].masteryRuns||0),corrupted:Math.max(x.corrupted||0,d[k].corrupted||0)}}});
  p.meta.game2={loc,best:Math.max(ga.best||0,gb.best||0),
   treeV:Math.max(ga.treeV||0,gb.treeV||0),points:Math.max(ga.points||0,gb.points||0),
   unlockedNodes:[...new Set([...(ga.unlockedNodes||[]),...(gb.unlockedNodes||[])])],nodeDone:nd,choices:{...(gb.choices||{}),...(ga.choices||{})},prestige:Math.max(ga.prestige||0,gb.prestige||0)};
 })();
 /* ABG backup merge: diary/benchmark/understood union, never lose entries on import */
 (function(){
  const aa=ma.abg||{},ab=mb.abg||{},out={diary:[],skips:[],understood:[],benchmarks:[],enjoy:[]};
  const byId=new Map();[...(ab.diary||[]),...(aa.diary||[])].forEach(e=>{if(e&&e.id)byId.set(e.id,e)});
  out.diary=[...byId.values()].sort((x,y)=>(x.at||0)-(y.at||0)).slice(-200);
  out.skips=[...new Set([...(aa.skips||[]),...(ab.skips||[])])].slice(-120);
  const uk=new Map();[...(ab.understood||[]),...(aa.understood||[])].forEach(u=>{if(u&&u.id&&u.at)uk.set(u.id+"|"+u.at,u)});
  out.understood=[...uk.values()].sort((x,y)=>x.at-y.at).slice(-300);
  const bm=new Map();[...(ab.benchmarks||[]),...(aa.benchmarks||[])].forEach(b=>{
   if(!b||!b.month)return;const cur=bm.get(b.month);
   const score=x=>(x.at||0)+((x.listenPct!=null?1:0)+(x.ease?1:0)+(x.retellSec?1:0))*1e13;
   if(!cur||score(b)>=score(cur))bm.set(b.month,b)});
  out.benchmarks=[...bm.values()].sort((x,y)=>x.month<y.month?-1:1);
  out.enjoy=((aa.enjoy||[]).length>=(ab.enjoy||[]).length?(aa.enjoy||[]):(ab.enjoy||[])).slice(-60);
  const pd=[aa.promptDay,ab.promptDay].filter(x=>x&&typeof x.date==="string"&&x.ko).sort((x,y)=>x.date<y.date?-1:1).pop();
  if(pd)out.promptDay={date:pd.date,ko:String(pd.ko)};
  const dem=Math.max(aa.demotionDismissedAt||0,ab.demotionDismissedAt||0);
  if(dem)out.demotionDismissedAt=dem;
  if(out.diary.length||out.understood.length||out.benchmarks.length||out.skips.length||out.promptDay)p.meta.abg=out;
 })();
 /* SCHEDULE backup merge: union days/done, confirmation never lost */
 (function(){
  const sa=ma.schedule||{},sb=mb.schedule||{};
  const days={};
  const norm=rec=>{
   if(rec&&rec.need){const out={need:{...(rec.need||{})},carry:{...(rec.carry||{})},
     done:{...(rec.done||{})},counts:{...(rec.counts||{})},
     partialBase:{...(rec.partialBase||{})}};
    Object.keys(rec).forEach(k=>{if(k.startsWith("dom_"))out[k]=rec[k]?1:0});
    if(rec.credited)out.credited={...rec.credited};
    if(rec.orig)out.orig={...rec.orig};
    if(rec.at)out.at=rec.at;return out}
   const need={},carry={},done={};
   ((rec&&rec.modes)||[]).forEach(m=>{need[m]=(need[m]||0)+1});
   ((rec&&rec.carry)||[]).forEach(m=>{carry[m]=(carry[m]||0)+1});
   Object.entries((rec&&rec.done)||{}).forEach(([m,v])=>{done[m]=v?1:0});
   const out={need,carry,done,counts:(rec&&rec.counts)||{},partialBase:(rec&&rec.partialBase)||{}};
   Object.keys(rec||{}).forEach(k=>{if(k.startsWith("dom_"))out[k]=rec[k]?1:0});
   return out;
  };
  const b1Merged=!!(p.meta.b1UnlockedAt||ma.b1UnlockedAt||mb.b1UnlockedAt||
   (ma.course&&ma.course.lockin&&ma.course.lockin.cleared)||
   (mb.course&&mb.course.lockin&&mb.course.lockin.cleared)||
   (ma.b1plus&&ma.b1plus.entry&&ma.b1plus.entry.passed)||
   (mb.b1plus&&mb.b1plus.entry&&mb.b1plus.entry.passed));
  /* Canonicalise A2 substitutes vs B1 modes by weekday, so a pre-unlock
     Monday (Course+Predict) merged with a post-unlock Monday
     (Course+Clause) never requires both. Only the scheduled part
     (need minus carry) converts; carried debt keeps its mode. */
  const canonDay=(k,rec)=>{
   const dow=new Date(k+"T12:00:00").getDay();
   const moveMax=(src,dst,amt)=>{
    if(amt<=0)return;
    rec.need[dst]=Math.max(rec.need[dst]||0,(rec.carry[dst]||0)+amt);
    rec.need[src]-=amt;if(rec.need[src]<=0)delete rec.need[src];
    if(rec.done[src])rec.done[dst]=Math.max(rec.done[dst]||0,Math.min(rec.done[src],amt));
    ["counts","partialBase"].forEach(f=>{if(rec[f][src])
     rec[f][dst]=Math.max(rec[f][dst]||0,rec[f][src])});
    if(rec["dom_"+src])rec["dom_"+dst]=1;
   };
   const moveAll=(src,dst)=>{
    if(!rec.need[src]&&!rec.carry[src]&&!rec.done[src]&&!rec.counts[src])return;
    rec.need[dst]=(rec.need[dst]||0)+(rec.need[src]||0);delete rec.need[src];
    rec.carry[dst]=(rec.carry[dst]||0)+(rec.carry[src]||0);delete rec.carry[src];
    if(rec.done[src])rec.done[dst]=Math.max(rec.done[dst]||0,rec.done[src]);
    delete rec.done[src];
    ["counts","partialBase"].forEach(f=>{if(rec[f][src])
     rec[f][dst]=Math.max(rec[f][dst]||0,rec[f][src]);delete rec[f][src]});
    if(rec["dom_"+src])rec["dom_"+dst]=1;delete rec["dom_"+src];
   };
   if(!b1Merged&&dow===4){
    const schedP=Math.max(0,(rec.need.predict||0)-(rec.carry.predict||0));
    if(schedP>1)rec.need.predict-=schedP-1;
   }
   if(b1Merged){
    const sched=m=>Math.max(0,(rec.need[m]||0)-(rec.carry[m]||0));
    if(dow===1)moveMax("predict","clause",Math.min(1,sched("predict")));
    if(dow===3)moveMax("read","story",Math.min(1,sched("read")));
    if(dow===4&&sched("predict")>1)moveMax("predict","modifier",sched("predict")-1);
   }else{moveAll("clause","predict");moveAll("modifier","predict");moveAll("story","read")}
   Object.keys(rec.done).forEach(m=>{if(rec.need[m])rec.done[m]=Math.min(rec.done[m],rec.need[m])});
   return rec;
  };
  [sb,sa].forEach(sc=>{Object.entries(sc.days||{}).forEach(([k,raw])=>{
   if(!/^\d{4}-\d{2}-\d{2}$/.test(k))return;
   const rec=canonDay(k,norm(raw)),cur=days[k]||{need:{},carry:{},done:{},counts:{},partialBase:{}};
   Object.entries(rec.need).forEach(([m,n])=>{cur.need[m]=Math.max(cur.need[m]||0,n)});
   Object.entries(rec.carry).forEach(([m,n])=>{cur.carry[m]=Math.max(cur.carry[m]||0,n)});
   Object.entries(rec.done).forEach(([m,n])=>{cur.done[m]=Math.max(cur.done[m]||0,n)});
   Object.entries(rec.counts||{}).forEach(([m,n])=>{cur.counts[m]=Math.max(cur.counts[m]||0,n)});
   Object.entries(rec.partialBase||{}).forEach(([m,n])=>{cur.partialBase[m]=Math.max(cur.partialBase[m]||0,n)});
   Object.keys(rec).forEach(key=>{if(key.startsWith("dom_")&&rec[key])cur[key]=1});
   if(rec.credited){cur.credited=cur.credited||{};
    Object.entries(rec.credited).forEach(([m,v])=>{
     cur.credited[m]=Math.max(cur.credited[m]||0,v)})}
   if(rec.orig)cur.orig=Object.assign({},cur.orig||{},rec.orig);
   if(rec.at)cur.at=Math.max(cur.at||0,rec.at);
   days[k]=cur;
  })});
  /* Chronological carry cap: carried debt today cannot exceed what was
     actually left unfinished on the previous recorded day. A stale
     device that created today before the debt was cleared therefore
     cannot resurrect completed debt. */
  (function(){let prev=null;
   Object.keys(days).sort().forEach(k=>{const rec=days[k];
    if(prev)Object.keys(rec.carry).forEach(m=>{
     const allowed=Math.max(0,(prev.need[m]||0)-(prev.done[m]||0));
     if(rec.carry[m]>allowed){const excess=rec.carry[m]-allowed;
      rec.carry[m]=allowed;if(!allowed)delete rec.carry[m];
      rec.need[m]=Math.max(rec.done[m]||0,(rec.need[m]||0)-excess);
      if(!rec.need[m])delete rec.need[m]}});
    Object.keys(rec.carry).forEach(m=>{rec.carry[m]=Math.min(rec.carry[m],rec.need[m]||0);
     if(!rec.carry[m])delete rec.carry[m]});
    prev=rec})})();
  const lastSeen=[sa.lastSeen,sb.lastSeen].filter(Boolean).sort().pop()||null;
  if(Object.keys(days).length||lastSeen){
   /* Pending is derived, never max-unioned: if the last-seen day already
      has a record its carry is inside it; otherwise pending is that
      day's predecessor's leftover. Stale pending cannot resurrect. */
   let pend={};
   if(!(lastSeen&&days[lastSeen])){
    const keys=Object.keys(days).filter(k=>!lastSeen||k<lastSeen).sort();
    const last=keys.length?days[keys[keys.length-1]]:null;
    if(last)Object.entries(last.need).forEach(([m,n])=>{
     const left=n-(last.done[m]||0);if(left>0)pend[m]=left});
    if(!b1Merged){const conv={clause:"predict",modifier:"predict",story:"read"};
     const out={};Object.entries(pend).forEach(([m,n])=>{const x=conv[m]||m;
      out[x]=(out[x]||0)+n});pend=out}
   }
   const tomb={};
   [sa.tombstone,sb.tombstone].forEach(t=>{if(t&&typeof t==="object")
    Object.entries(t).forEach(([m,k])=>{if(!tomb[m]||k>tomb[m])tomb[m]=k})});
   Object.entries(tomb).forEach(([m,tk2])=>{
    Object.entries(days).forEach(([k,rec])=>{
     if(k>tk2&&rec.carry[m]){
      const prevKeys=Object.keys(days).filter(x=>x<k).sort();
      const prev=prevKeys.length?days[prevKeys[prevKeys.length-1]]:null;
      const left=prev?Math.max(0,(prev.need[m]||0)-(prev.done[m]||0)):0;
      if(!left){rec.need[m]=Math.max(rec.done[m]||0,(rec.need[m]||0)-rec.carry[m]);
       if(!rec.need[m])delete rec.need[m];delete rec.carry[m]}}})});
   Object.values(days).forEach(rec=>{["need","carry","done","counts","partialBase","credited"].forEach(f=>{if(rec[f]){const o={};Object.keys(rec[f]).sort().forEach(m=>{if(rec[f][m])o[m]=rec[f][m]});rec[f]=o}})});
   const sortedDays={};Object.keys(days).sort().forEach(k=>sortedDays[k]=days[k]);
   p.meta.schedule={days:sortedDays,pending:pend,lastSeen,tombstone:tomb};
  }
  const conf=[ma.scheduleConfirmed,mb.scheduleConfirmed].filter(Boolean)
   .sort((x,y)=>(x.at||0)-(y.at||0))[0];
  if(conf)p.meta.scheduleConfirmed=conf;
  const skip=[ma.scheduleSkip,mb.scheduleSkip].filter(Boolean).sort().pop();
  if(skip)p.meta.scheduleSkip=skip;
 })();
 /* SPEAKING backup merge: per-exercise best-of, tags union-max */
 (function(){
  const sa=ma.speaking||{},sb=mb.speaking||{},byId={};
  for(const id of new Set([...Object.keys(sa.byId||{}),...Object.keys(sb.byId||{})])){
   const x=(sa.byId||{})[id]||{},y=(sb.byId||{})[id]||{},tags={};
   for(const t of new Set([...Object.keys(x.tags||{}),...Object.keys(y.tags||{})]))tags[t]=Math.max((x.tags||{})[t]||0,(y.tags||{})[t]||0);
   byId[id]={attempts:Math.max(x.attempts||0,y.attempts||0),correct:Math.max(x.correct||0,y.correct||0),
    close:Math.max(x.close||0,y.close||0),wrong:Math.max(x.wrong||0,y.wrong||0),
    best:Math.max(x.best||0,y.best||0),streak:(x.lastAt||0)>=(y.lastAt||0)?(x.streak||0):(y.streak||0),
    bestStreak:Math.max(x.bestStreak||0,y.bestStreak||0),tags,lastAt:Math.max(x.lastAt||0,y.lastAt||0)};
  }
  if(Object.keys(byId).length)p.meta.speaking={v:1,byId};
 })();
 /* DICTATION backup merge: union days best-of, totals max */
 (function(){
  const da=ma.dictation||{},db=mb.dictation||{},days={};
  [db,da].forEach(d=>{Object.entries(d.days||{}).forEach(([k,v])=>{
   if(!v||typeof v!=="object")return;const cur=days[k];
   if(!cur||(v.correct||0)>=(cur.correct||0))days[k]=v;})});
  const ta=da.total||{},tb=db.total||{};
  if(Object.keys(days).length||ta.done||tb.done||ta.attempts||tb.attempts||ta.correct||tb.correct)
   p.meta.dictation={v:1,days,total:{done:Math.max(ta.done||0,tb.done||0),
    correct:Math.max(ta.correct||0,tb.correct||0),
    attempts:Math.max(ta.attempts||0,tb.attempts||0)},
    lastAt:Math.max(da.lastAt||0,db.lastAt||0)};
 })();
 /* PLUS STUDIO backup merge: union records, never rewind */
 (function(){if(window.__ksbPlusMerge){var merged=window.__ksbPlusMerge(ma,mb);
  if(merged)p.meta.plus=merged}})();
 /* VOCAB DRILL backup merge: append-only review-log union, tombstones */
 (function(){if(window.__ksbVocabMerge){var merged=window.__ksbVocabMerge(ma,mb);
  if(merged)p.meta.vocabDrill=merged}})();
 /* Explicit dated counters + symmetric resolver for unhandled meta keys:
    merge(a,b) must equal merge(b,a), or devices flip-flop forever. */
 (function(){
  const dated=(x,y,field)=>{if(!x)return y;if(!y)return x;
   if(x.date===y.date)return{date:x.date,[field]:Math.max(x[field]||0,y[field]||0)};
   return (y.date||"")>(x.date||"")?y:x};
  if(ma.answersDay||mb.answersDay)p.meta.answersDay=dated(ma.answersDay,mb.answersDay,"n");
  const sta=ma.streak||{},stb=mb.streak||{};
  if(ma.streak||mb.streak){const win=(stb.last||"")>(sta.last||"")?stb:sta;
   p.meta.streak={cur:win.cur||0,longest:Math.max(sta.longest||0,stb.longest||0,win.cur||0),
    last:win.last||""}}
  if(ma.scheduleSkip||mb.scheduleSkip)
   p.meta.scheduleSkip=[ma.scheduleSkip,mb.scheduleSkip].filter(Boolean).sort().pop();
  ["b1CardSeen","resumeClearedAt"].forEach(k=>{
   if(ma[k]||mb[k])p.meta[k]=Math.max(+ma[k]||0,+mb[k]||0)});
  const handled=new Set(["xp","sessionCount","mistakesCleared","gameBest","streak",
   "seeded","b1plus","xpModes","xpDay","anki","course","b1UnlockedAt","assignments",
   "adaptive","conversation","reading","game2","abg","schedule","scheduleConfirmed",
   "scheduleSkip","speaking","dictation","plus","answersDay","b1CardSeen","resumeClearedAt","vocabDrill"]);
  const stamp=v=>{if(!v||typeof v!=="object")return 0;
   return Math.max(+v.updatedAt||0,+v.lastAt||0,+v.at||0,+v.ts||0,
    typeof v.date==="string"?Date.parse(v.date)||0:0)};
  for(const k of new Set([...Object.keys(ma),...Object.keys(mb)])){
   if(handled.has(k))continue;
   const x=ma[k],y=mb[k];
   if(x===undefined){p.meta[k]=y;continue}
   if(y===undefined){p.meta[k]=x;continue}
   const jx=JSON.stringify(x),jy=JSON.stringify(y);
   if(jx===jy){p.meta[k]=x;continue}
   const sx=stamp(x),sy=stamp(y);
   p.meta[k]=sx!==sy?(sx>sy?x:y):(jx>jy?x:y);
  }
 })();
 /* Resume: newest wins; a recorded clear beats a stale resume. */
 (function(){const ra=pa.resume,rb=pb.resume;
  const at=r=>r?Math.max(+r.updatedAt||0,+r.startedAt||0):0;
  let win=at(rb)>at(ra)?rb:ra;
  if(win&&(p.meta.resumeClearedAt||0)>at(win))win=null;
  p.resume=win||null})();
 const sv=a.saved.slice(),seen=new Set(sv.map(s=>s.ko+"|"+s.en));b.saved.forEach(s=>{const k=s.ko+"|"+s.en;if(!seen.has(k)){seen.add(k);sv.push(s)}});
 /* Settings / UI / prefs: newest timestamp wins, so remote changes
    actually apply instead of local always overwriting them. */
 const prefsWin=(+b.prefsAt||0)>(+a.prefsAt||0)?b:a;
 const setAt=d=>Math.max(+((d.settings||{}).updatedAt)||0,+d.prefsAt||0);
 const settings=setAt(b)>setAt(a)?(b.settings||a.settings):(a.settings||b.settings);
 const uiAt=d=>+((d.ui||{}).updatedAt)||0;
 const ui=uiAt(b)>uiAt(a)?(b.ui||a.ui):(a.ui||b.ui);
 const pickPref=k=>prefsWin[k]!=null?prefsWin[k]:(prefsWin===a?b:a)[k];
 return {...a,prog:p,saved:sv,settings,ui,
  theme:pickPref("theme"),fs:pickPref("fs"),autop:pickPref("autop"),
  nudgeOff:pickPref("nudgeOff"),reduction:pickPref("reduction"),
  prefsAt:Math.max(+a.prefsAt||0,+b.prefsAt||0)||undefined};
}

/* Cloud sync bridge: reuse exact backup collect/merge/write logic.
   applyInPlace: hot-apply a merged backup without reloading the page.
   prog/saved are mutated in place so every closure/module holding the
   same object sees the new state; Home/stats/saved re-render. This is
   what stops the reload loop: Monday rollover (schedule/dictation/
   queue/streak) makes every device/tab produce a "newer" merge, and
   reloading for that ping-ponged forever. */
function applyInPlace(d,write){
 stripSecrets(d);sanitizeProg(d.prog);
 if(write!==false)writeAll(d);
 const np=JSON.parse(JSON.stringify(d.prog||{}));
 Object.keys(prog).forEach(k=>{if(!(k in np))delete prog[k]});
 Object.assign(prog,np);
 const ns=JSON.parse(JSON.stringify(d.saved||[]));
 saved.splice(0,saved.length,...ns);
 try{if(window.__ksbRefreshPrefs)window.__ksbRefreshPrefs()}catch(e){}
 try{renderDashboard()}catch(e){}
 try{paintStats()}catch(e){}
 try{renderSaved()}catch(e){}
 try{if(window.__ksbSchedule)window.__ksbSchedule.injectToday(true)}catch(e){}
 try{if(window.__ksbDictation)window.__ksbDictation.paintHome()}catch(e){}
 try{if(window.__ksbPlus)window.__ksbPlus.paintHome()}catch(e){}
 try{if(window.__ksbVocab)window.__ksbVocab.render()}catch(e){}
 try{if(window.__ksbHomeAssemble)window.__ksbHomeAssemble()}catch(e){}
 return true;
}
window.__ksbSyncBridge={collect:collect,merge:merge,writeAll:writeAll,valid:valid,stripSecrets:stripSecrets,applyInPlace:applyInPlace};

/* ---------- snapshots ---------- */
const SNAP_AUTO_KEEP=5,SNAP_KEEP_KEEP=5,SNAP_BUDGET=1800000,SNAP_MIN_GAP=60000;
function snaps(){const s=jget("ksb_snaps");return Array.isArray(s)?s.filter(e=>e&&typeof e.t==="number"&&valid(e.d)):[]}
function snapKind(s){return s&&s.kind?s.kind:/^(Manual|Before|before)/.test((s&&s.label)||"")?"keep":"auto"}
function hasData(d){const p=d.prog||{};return !!(d.saved.length||(p.time&&Object.keys(p.time.days||{}).length)||Object.keys(p.seen||{}).length||(p.hist||[]).length||(p.miss||[]).length||(p.meta&&(p.meta.xp||p.meta.sessionCount)))}
function snapHash(d){ /* cyrb53 over canonical JSON, volatile fields excluded */
 const c={...d};delete c.date;delete c.prefsAt;if(c.settings){c.settings={...c.settings};delete c.settings.updatedAt}
 const p=c.prog?{...c.prog}:{};delete p.time;c.prog=p;
 if(p.meta){p.meta=JSON.parse(JSON.stringify(p.meta));delete p.meta.xpLast;if(p.meta.plus)delete p.meta.plus.lastAt;if(p.meta.dictation)delete p.meta.dictation.lastAt;
  const sd=p.meta.b1plus&&p.meta.b1plus.study&&p.meta.b1plus.study.days;if(sd)for(const k in sd)sd[k]={auto:Math.floor((+sd[k].auto||0)/60),manual:+sd[k].manual||0}}
 delete c.ui;
 const sortO=o=>Array.isArray(o)?o.map(sortO):o&&typeof o==="object"?Object.fromEntries(Object.keys(o).filter(k=>!["updatedAt","lastAt","at","orig"].includes(k)).sort().map(k=>[k,sortO(o[k])])):o;
 const str=JSON.stringify(sortO(c));
 let h1=0xdeadbeef^str.length,h2=0x41c6ce57^str.length;
 for(let i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);
  h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}
 h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
 h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
 return (h2>>>0).toString(16).padStart(8,"0")+(h1>>>0).toString(16).padStart(8,"0")+":"+str.length;
}
function pruneSnaps(s,protect){
 const _seen=new Set();for(let i=0;i<s.length;i++){const e=s[i];let k;try{k=/^(Before cloud sync|Schedule date confirmed)/.test(e.label||"")?String(e.label).split(" · ")[0]:e.label+"|"+JSON.stringify(sum(e.d))}catch(_){k=e.label+"|"+e.hash}
  if(_seen.has(k)&&e!==protect){s.splice(i,1);i--}else _seen.add(k)}
 const count=k=>s.filter(e=>snapKind(e)===k).length;
 const dropOldest=k=>{for(let i=s.length-1;i>=0;i--){if(s[i]!==protect&&snapKind(s[i])===k){s.splice(i,1);return true}}return false};
 while(count("auto")>SNAP_AUTO_KEEP&&dropOldest("auto")){}
 while(count("keep")>SNAP_KEEP_KEEP&&dropOldest("keep")){}
 const total=()=>s.reduce((n,e)=>n+(e.bytes||JSON.stringify(e.d).length),0);
 while(s.length>2&&total()>SNAP_BUDGET&&(dropOldest("auto")||dropOldest("keep"))){}
 return s;
}
function pruneExisting(){
 try{const s=snaps(),n=s.length;pruneSnaps(s,null);
  if(s.length!==n)store.set("ksb_snaps",JSON.stringify(s));return s}
 catch(e){return snaps()}}
function writeSnaps(s,protect){ /* store.set swallows quota errors: verify by readback, prune+retry */
 for(;;){
  store.set("ksb_snaps",JSON.stringify(s));
  if(snaps().some(e=>e.t===protect.t&&e.hash===protect.hash))return true;
  const before=s.length;
  for(let i=s.length-1;i>=0;i--){if(s[i]!==protect&&snapKind(s[i])==="auto"){s.splice(i,1);break}}
  if(s.length===before)for(let i=s.length-1;i>=0;i--){if(s[i]!==protect){s.splice(i,1);break}}
  if(s.length===before)return false;
 }
}
function takeSnap(label,kind){ /* returns "saved"|"dup"|"empty"|"fail" */
 try{
  const d=collect();if(!hasData(d))return "empty";
  const hash=snapHash(d),s=snaps();
  if(s.some(e=>e.hash===hash||snapHash(e.d)===hash)){pruneExisting();return "dup"}
  const _lab=String(label||"Automatic").slice(0,64);
  if(s[0]&&s[0].label===_lab&&JSON.stringify(sum(s[0].d))===JSON.stringify(sum(d))){pruneExisting();return "dup"}
  const entry={t:Date.now(),label:String(label||"Automatic").slice(0,64),
   kind:kind||"keep",hash,bytes:JSON.stringify(d).length,d};
  s.unshift(entry);pruneSnaps(s,entry);
  if(!writeSnaps(s,entry))return "fail";
  const el=document.getElementById("setSnapWhen");
  if(el)el.textContent=window.__ksbSnapWhen();
  return "saved";
 }catch(e){return "fail"}
}
function snap(label,kind){
 return takeSnap(label,kind||(/^(Manual|Before|Daily|before)/.test(label||"")?"keep":"auto"));
}
window.snap=snap;
let snapTimer=null,snapPendingLabel=null,lastAutoSnapAt=0;
function flushAutoSnap(){
 if(snapTimer){clearTimeout(snapTimer);snapTimer=null}
 const label=snapPendingLabel;snapPendingLabel=null;
 if(!label)return false;
 const r=takeSnap(label,"auto");
 if(r==="saved"||r==="fail")lastAutoSnapAt=Date.now();
 return r;
}
window.autoSnap=function(label){ /* finish hooks: delayed + coalesced, see lane doc */
 snapPendingLabel=String(label||"Automatic").slice(0,64);
 const wait=Math.max(350,lastAutoSnapAt?SNAP_MIN_GAP-(Date.now()-lastAutoSnapAt):0);
 if(snapTimer)clearTimeout(snapTimer);
 snapTimer=setTimeout(flushAutoSnap,wait);
 return true;
};
window.__ksbFlushAutoSnap=flushAutoSnap;
window.__ksbCancelAutoSnap=function(){if(snapTimer)clearTimeout(snapTimer);snapTimer=null;snapPendingLabel=null};
window.__ksbLastSnap=function(){const s=snaps();
 return s.length?{t:s[0].t,label:s[0].label,kind:snapKind(s[0]),count:s.length}:null};
window.__ksbSnapWhen=function(){
 const s=snaps();if(!s.length)return "Last snapshot: none yet.";
 const e=s[0],when=new Date(e.t).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
 return "Last snapshot: "+when+" ("+ago(e.t)+", "+e.label+") · "+s.length+" kept in this browser.";
};
["pagehide"].forEach(ev=>window.addEventListener(ev,()=>{
 if(!window.__reloading&&snapPendingLabel)flushAutoSnap()}));
document.addEventListener("visibilitychange",()=>{
 if(document.hidden&&!window.__reloading&&snapPendingLabel)flushAutoSnap()});
(function(){ /* scrub any legacy key out of stored snapshots, seed throttle, daily */
 try{const raw=store.get("ksb_snaps")||"";
  if(/api[-_]?key|access[-_]?token|refresh[-_]?token|auth[-_]?token|secret|password/i.test(raw)){
   const s=snaps();s.forEach(e=>stripSecrets(e.d));
   try{localStorage.setItem("ksb_snaps",JSON.stringify(s))}catch(e){}
  }}catch(e){}
 const s=pruneExisting(),la=s.find(e=>snapKind(e)==="auto");
 if(la)lastAutoSnapAt=la.t;
 if(!s.length||Date.now()-s[0].t>20*36e5)snap("Daily automatic");
})();

/* ---------- backup panel ---------- */
let pending=null,focusPending=false;
window.backupData=function(){
 const d=collect(),blob=new Blob([JSON.stringify(d,null,1)],{type:"application/json"}),a=document.createElement("a");
 a.href=URL.createObjectURL(blob);a.download="korean-builder-backup-"+new Date().toISOString().slice(0,10)+".json";
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 store.set("ksb_lastbackup",String(Date.now()));announce("Backup downloaded");if(curTab==="backup")renderBackup();
};
window.restoreData=function(){
 const inp=document.createElement("input");inp.type="file";inp.accept=".json,application/json";
 inp.onchange=()=>{
  const f=inp.files&&inp.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);if(!valid(d))throw 0;pending=d;focusPending=true;if(window.__ksbApp)window.__ksbApp.showScreen("practice");switchTab("backup");renderBackup()}catch(e){alert("That file isn't a backup from this app.")}};
  r.readAsText(f);
 };
 inp.click();
};
function sum(d){const p=d.prog||{};return `${d.saved.length} saved sentence${d.saved.length===1?"":"s"}, ${(p.hist||[]).length} practice answers, ${(p.miss||[]).length} open mistakes`}
window.renderBackup=function(){
 const box=$("bk");if(!box)return;
 const _pendingFocus=!!(pending&&(focusPending||(document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#bkPending"))));const d=collect(),lb=+store.get("ksb_lastbackup")||0,S=pruneExisting();
 const stale=hasData(d)&&(!lb||Date.now()-lb>7*864e5);
 box.innerHTML=`<h2>Backup</h2>${storageOK?"":`<div class="fb bad"><p class="fbh">Saving is blocked in this browser</p><p>Your browser isn't letting this page store data (private window or blocked browser storage). Download a backup before you close the tab.</p></div>`}
 ${timeHTML()}
 <p class="hint">Everything saves automatically in this browser as you go: progress, mistakes, saved sentences, your current sentence and settings. A backup file protects you if you clear browser data or switch device.</p>
 <div class="week"><p><b>Right now:</b> ${esc(sum(d))}, ${esc(fmt(totalMs()))} on the app.</p><p>${lb?"Last backup file: "+ago(lb)+".":"You haven't downloaded a backup file yet."}${stale?" A fresh backup is a good idea.":""}</p></div>
 <div class="actions"><button class="btn primary" type="button" id="bkDl">Download backup</button><button class="btn" type="button" id="bkImp">Import backup</button><button class="btn" type="button" id="bkSnap">Snapshot now</button></div>
 ${pending?`<div class="fb" id="bkPending" tabindex="-1" style="margin-top:18px"><p class="fbh">Import this backup?</p><p>${esc(sum(pending))}, made ${esc(String(pending.date||"").slice(0,10))}.</p><p class="hint">Merge keeps what you have and adds what's missing. Replace swaps everything for the backup. A snapshot of your current data is taken first either way.</p><div class="actions"><button class="btn primary" type="button" id="bkMerge">Merge</button><button class="btn" type="button" id="bkReplace">Replace</button><button class="btn sm" type="button" id="bkCancel">Cancel</button></div></div>`:""}
 <h3 class="pgh">Snapshots (kept in this browser)</h3>
 ${S.length?`<ul class="slist">${S.map((s,i)=>`<li class="sitem"><div><div class="sk" style="font-size:1.1rem">${esc(s.label)} / ${ago(s.t)}</div><div class="sm">${esc(sum(s.d))}</div></div><div class="sb"><button class="btn sm" type="button" data-snaprest="${i}">Restore</button></div></li>`).join("")}</ul>`:`<p class="empty-saved">No snapshots yet. One is taken automatically after you finish a session, mission, lesson, story, conversation, assignment — plus daily, and before any reset, import or restore.</p>`}`;
 if(pending&&_pendingFocus){focusPending=false;const card=$("bkPending"),mergeBtn=$("bkMerge");
  if(card)card.scrollIntoView({block:"nearest",behavior:"auto"});
  if(mergeBtn)mergeBtn.focus({preventScroll:true});else if(card)card.focus({preventScroll:true});}
};
document.addEventListener("click",ev=>{
 const t=ev.target.closest?ev.target.closest("#bk button"):null;if(!t)return;
 const safetySnap=()=>{ /* flush pending finish snapshot, then Before-*; false = abort */
  if(window.__ksbFlushAutoSnap)window.__ksbFlushAutoSnap();
  const r=snap("Before "+(t.dataset.snaprest!=null?"restore":"import"));
  if(r==="fail"&&hasData(collect())){
   alert("Couldn't snapshot your current data first (browser storage is full). Download a backup file, then try again.");
   return false;
  }
  return true;
 };
 if(t.id==="bkDl")backupData();
 else if(t.id==="bkImp")restoreData();
 else if(t.id==="bkSnap"){
  const r=snap("Manual");renderBackup();
  announce(r==="saved"?"Snapshot saved":r==="dup"?"Already snapshotted — nothing changed since the last one":"Snapshot failed — browser storage is full");
 }
 else if(t.id==="bkCancel"){pending=null;renderBackup()}
 else if(t.id==="bkMerge"&&pending){if(!safetySnap())return;
  try{window.__reloading=true;writeAll(merge(collect(),pending));location.reload()}catch(e){announce("Merge failed — backup data could not be read. Nothing was replaced.")}}
 else if(t.id==="bkReplace"&&pending){
  if(confirm("Replace ALL current progress with this backup?")&&safetySnap()){
   try{localStorage.removeItem("ksb_conv_draft")}catch(e){}
   try{window.__reloading=true;writeAll(pending);location.reload()}catch(e){announce("Restore failed — browser storage is full. Nothing was replaced.")}}}
 else if(t.dataset.snaprest!=null){
  const s=snaps()[+t.dataset.snaprest];
  if(s&&valid(s.d)&&confirm("Restore this snapshot? Your current data is snapshotted first.")&&safetySnap()){
   try{localStorage.removeItem("ksb_conv_draft")}catch(e){}
   try{window.__reloading=true;writeAll(s.d);location.reload()}catch(e){announce("Restore failed — browser storage is full.")}}}
});

/* ---------- strengths by topic ---------- */
const MINN=5;
function tier(a,n){if(n<MINN)return["Too early","early"];if(a>=.85)return["Strong","strong"];if(a>=.7)return["Good","good"];return["Needs practice","weak"]}
function practiceBtn(key){
 const ty=practiceTypeOf(key);
 if(ty)return `<button class="btn sm" type="button" data-practice="${ty}">Practice</button>`;
 if(key.startsWith("skill:"))return `<button class="btn sm" type="button" data-try="${key}">Practice</button>`;
 return `<button class="btn sm" type="button" data-try="${key}">Try it</button>`;
}
window.renderStrengths=function(){
 const box=$("sg");if(!box)return;
 const groups=[...new Set(FEATS.map(f=>f.g))],now=Date.now(),R=14*864e5;
 const rec={},old={};
 (prog.hist||[]).forEach(h=>{const f=FEAT[h[1]];if(!f)return;const o=now-h[0]<R?rec:old;const a=o[f.g]||(o[f.g]=[0,0]);a[1]++;a[0]+=h[2]});
 const mg={};missList().forEach(m=>{const f=FEAT[m.feat];if(f)mg[f.g]=(mg[f.g]||0)+1});
 const G=groups.map(g=>{
  const fs=FEATS.filter(f=>f.g===g);let c=0,n=0,tried=0;
  fs.forEach(f=>{const q=prog.quiz[f.key];if(q){c+=q[0];n+=q[1]}if(touched(f.key))tried++});
  const a=n?c/n:0,r=rec[g],o=old[g];let trend="";
  if(r&&o&&r[1]>=5&&o[1]>=5){const d=Math.round((r[0]/r[1]-o[0]/o[1])*100);trend=d>=8?`up ${d} points lately`:d<=-8?`down ${-d} points lately`:"steady lately"}
  return {g,name:g==="Skills"?"Listening, reading, fix-it":g,fs,c,n,a,tried,trend,miss:mg[g]||0,t:tier(a,n)};
 });
 const withData=G.filter(x=>x.n>0).sort((x,y)=>(y.n>=MINN)-(x.n>=MINN)||y.a-x.a),noData=G.filter(x=>!x.n);
 const TN_=G.reduce((s,x)=>s+x.n,0),TC=G.reduce((s,x)=>s+x.c,0);
 if(!TN_){box.innerHTML=`<div class="qcard"><p class="rvlab">No data yet</p><p class="rvbig">Answer some practice questions.</p><p class="hint">This page ranks your Korean topics (particles, tenses, speech levels, negation, honorifics, verb patterns, listening, reading and more) by how well you answer them. It needs at least ${MINN} answers in a topic before it judges it.</p><div class="actions"><button class="btn primary" type="button" data-practice="adaptive">Start practicing</button></div></div>`;return}
 const rated=withData.filter(x=>x.n>=MINN),best=rated[0],worst=rated.length>1?rated[rated.length-1]:null;
 const row=x=>{
  let weakest=null;x.fs.forEach(f=>{const q=prog.quiz[f.key];if(q&&q[1]>=3){const r=q[0]/q[1];if(!weakest||r<weakest.r)weakest={f,r}}});
  let cta="";if(x.n>=MINN&&x.t[1]!=="strong"&&weakest)cta=practiceBtn(weakest.f.key);
  return `<li class="sgrow sg-${x.t[1]}"><div class="sghead"><h4>${esc(x.name)}</h4><span class="sgtier">${esc(x.t[0])}</span></div>
  <div class="meter sgmeter" role="img" aria-label="${esc(x.name)}: ${Math.round(x.a*100)} percent correct"><i style="width:${Math.round(x.a*100)}%"></i></div>
  <p class="sgmeta"><b>${Math.round(x.a*100)}%</b> correct / ${x.c} of ${x.n} answers / ${x.tried} of ${x.fs.length} skills tried${x.trend?" / "+esc(x.trend):""}${x.miss?` / ${x.miss} open mistake${x.miss===1?"":"s"}`:""}</p>
  ${x.n<MINN?`<p class="hint" style="margin:4px 0 0">Answer ${MINN-x.n} more to get a rating.</p>`:""}${cta?`<div class="actions" style="margin-top:8px">${cta}${weakest?`<span class="hint" style="margin:0 0 0 12px;align-self:center">weakest here: ${esc(weakest.f.label)} (${prog.quiz[weakest.f.key][0]}/${prog.quiz[weakest.f.key][1]})</span>`:""}</div>`:""}</li>`;
 };
 const ind=FEATS.map(f=>({f,q:prog.quiz[f.key]})).filter(x=>x.q&&x.q[1]>=3).map(x=>({...x,r:x.q[0]/x.q[1]}));
 const strong=ind.filter(x=>x.r>=.8).sort((a,b)=>b.r-a.r||b.q[1]-a.q[1]).slice(0,5),weakI=ind.filter(x=>x.r<.7).sort((a,b)=>a.r-b.r||b.q[1]-a.q[1]).slice(0,6);
 const li=(x,btn)=>`<li class="feat"><span class="fdot" aria-hidden="true">${btn?"!":"●"}</span><span class="fl">${esc(x.f.label)}<small>${esc(x.f.g==="Skills"?"Listening, reading, fix-it":x.f.g)} / ${esc(x.f.desc)}</small></span><span class="fq">${x.q[0]}/${x.q[1]} (${Math.round(x.r*100)}%)</span>${btn?practiceBtn(x.f.key):"<span></span>"}</li>`;
 box.innerHTML=`<div class="week sgsum"><p class="rvlab">Where you stand</p>
 <p class="sgbig">${Math.round(TC/TN_*100)}% correct</p><p class="hint" style="margin:0">${TC} of ${TN_} quiz answers across ${withData.length} topic${withData.length===1?"":"s"}.${best?` Strongest: <b>${esc(best.name)}</b> (${Math.round(best.a*100)}%).`:""}${worst&&worst.a<.85?` Needs most work: <b>${esc(worst.name)}</b> (${Math.round(worst.a*100)}%).`:""}</p></div>
 <h3 class="pgh">Topics, strongest first</h3><ul class="sglist">${withData.map(row).join("")}</ul>
 ${noData.length?`<h3 class="pgh">Not practiced yet</h3><p class="hint">${noData.map(x=>esc(x.name)).join(", ")}</p>`:""}
 ${strong.length?`<h3 class="pgh">Your strongest skills</h3><ul class="feats">${strong.map(x=>li(x,false)).join("")}</ul>`:""}
 ${weakI.length?`<h3 class="pgh">Skills to practice most</h3><ul class="feats">${weakI.map(x=>li(x,true)).join("")}</ul>`:`<p class="note">No weak individual skills yet (a skill needs 3 answers to be judged).</p>`}
 <p class="hint" style="margin-top:16px">Quiz-topic strengths only: Predict, Translate, Listening, Reading, Fix it, Speak, Type and Session. 과제, Course, Diary, Dictation, Story and Conversation are not in these ratings. A topic needs ${MINN} answers before it's rated. Accuracy of 85% or more is Strong, 70% or more is Good, below that is Needs practice. It's saved with your progress and backups.</p>`;
};

/* ---------- unified study minutes ----------
   Two historical auto ledgers exist: prog.time.days (ms) and
   b1plus.study.days {auto:seconds, manual:minutes}. Every surface reads
   through __ksbDayMinutes: max(auto ledgers) + manual, rounded once,
   Amsterdam/schedule day keys, future days excluded. */
if(!window.__ksbAmsKey)window.__ksbAmsKey=function(t){try{var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(t)),o={};p.forEach(function(x){o[x.type]=x.value});return o.year+"-"+o.month+"-"+o.day}catch(e){var d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}};
window.__ksbAmsToday=function(){if(window.__ksbNow){var d=window.__ksbNow();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}return window.__ksbAmsKey(Date.now())};
window.__ksbAutoMinutes=function(k){var a=Math.min(864e5,Math.max(0,+(prog.time&&prog.time.days&&prog.time.days[k])||0))/60000;var sd=prog.meta&&prog.meta.b1plus&&prog.meta.b1plus.study&&prog.meta.b1plus.study.days&&prog.meta.b1plus.study.days[k]||{};var b=Math.min(86400,Math.max(0,+sd.auto||0))/60;return Math.max(a,b)};
window.__ksbDayMinutes=function(k){if(!/^\d{4}-\d{2}-\d{2}$/.test(k||"")||k>window.__ksbAmsToday())return 0;var sd=prog.meta&&prog.meta.b1plus&&prog.meta.b1plus.study&&prog.meta.b1plus.study.days&&prog.meta.b1plus.study.days[k]||{};var man=Math.max(-1440,Math.min(1440,+sd.manual||0));return Math.min(1440,Math.max(0,Math.round(window.__ksbAutoMinutes(k)+man)))};
window.__ksbDayKeys=function(n){var base=Date.parse(window.__ksbAmsToday()+"T12:00:00Z"),out=[];for(var i=n-1;i>=0;i--)out.push(new Date(base-i*864e5).toISOString().slice(0,10));return out};
window.__ksbStudyKeys=function(){var set={};Object.keys((prog.time&&prog.time.days)||{}).forEach(function(k){set[k]=1});var sd=prog.meta&&prog.meta.b1plus&&prog.meta.b1plus.study&&prog.meta.b1plus.study.days||{};Object.keys(sd).forEach(function(k){set[k]=1});return Object.keys(set).filter(function(k){return /^\d{4}-\d{2}-\d{2}$/.test(k)&&k<=window.__ksbAmsToday()}).sort()};
window.__ksbStudyMins=function(keys){return (keys||window.__ksbStudyKeys()).reduce(function(t,k){return t+window.__ksbDayMinutes(k)},0)};
/* ---------- time on app ---------- */
const dayKey=t=>window.__ksbAmsKey?window.__ksbAmsKey(t):(()=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")})();
function tm(){const t=prog.time;if(!t||typeof t!=="object"||typeof t.days!=="object"||!t.days)prog.time={days:{},sessions:0,first:Date.now()};if(!prog.time.first)prog.time.first=Date.now();return prog.time}
const totalMs=()=>window.__ksbStudyMins()*60000;
function fmt(ms){
 const m=Math.floor(ms/6e4),d=Math.floor(m/1440),h=Math.floor(m%1440/60),mi=m%60;
 if(m<1)return Math.floor(ms/1000)+" sec";
 return (d?d+(d===1?" day ":" days "):"")+((d||h)?h+(h===1?" hr ":" hrs "):"")+mi+" min";
}
function sinceMs(n){return window.__ksbStudyMins(window.__ksbDayKeys(n))*60000}
window.timeHTML=function(){
 const T=tm(),keys=window.__ksbStudyKeys().reverse().slice(0,14),today=window.__ksbDayMinutes(window.__ksbAmsToday())*60000;
 return `<div class="week timebox"><h3 class="pgh" style="margin-top:0">Time on the app</h3>
 <p class="timebig" data-tm="total">${esc(fmt(totalMs()))}</p><p class="hint" style="margin:0 0 8px">total study time since ${esc(window.__ksbAmsKey(T.first))} / ${T.sessions} session${T.sessions===1?"":"s"} / only counts while the app is open and you're active</p>
 <p style="margin:2px 0">Today: <b data-tm="today">${esc(fmt(today))}</b> &nbsp; Last 7 days: <b data-tm="week">${esc(fmt(sinceMs(7)))}</b> &nbsp; Last 30 days: <b data-tm="month">${esc(fmt(sinceMs(30)))}</b></p>
 ${keys.length?`<details><summary>Day by day</summary><ul class="slist">${keys.map(k=>`<li class="sitem"><span>${esc(k)}</span><b>${esc(fmt(window.__ksbDayMinutes(k)*60000))}</b></li>`).join("")}</ul></details>`:""}</div>`;
};
let lastAct=Date.now(),lastTick=Date.now(),lastSave=Date.now();
["pointerdown","keydown","touchstart","focusin","wheel","scroll","pointermove"].forEach(e=>window.addEventListener(e,()=>{lastAct=Date.now()},{passive:true,capture:true}));
const __tabId=Math.random().toString(36).slice(2);
function tick(force){
 const now=Date.now();let dt=Math.min(now-lastTick,5000);lastTick=now;
 try{const hb=JSON.parse(localStorage.getItem("ksb_tab_leader")||"null");
  var __lead=!hb||hb.id===__tabId||now-hb.at>=12000;
  if(__lead&&!document.hidden)localStorage.setItem("ksb_tab_leader",JSON.stringify({id:__tabId,at:now,act:lastAct}));
  else if(hb&&hb.id!==__tabId&&now-hb.at<12000&&(hb.act||0)<now-60000&&now-lastAct<5000&&!document.hidden){__lead=true;localStorage.setItem("ksb_tab_leader",JSON.stringify({id:__tabId,at:now,act:lastAct}))}
 }catch(e){var __lead=false}
 if(__lead&&!window.__ksbWasLead)dt=0;window.__ksbWasLead=__lead;
 if(__lead&&!document.hidden&&now-lastAct<60000&&dt>0){const T=tm(),k=dayKey(now);try{const sd=prog.meta&&prog.meta.b1plus&&prog.meta.b1plus.study;if(sd&&sd.days){const cur=sd.days[k]||(sd.days[k]={auto:0,manual:0});T.days[k]=Math.max(T.days[k]||0,(cur.auto||0)*1000)+dt;cur.auto=Math.max(cur.auto||0,Math.round(T.days[k]/1000))}else T.days[k]=(T.days[k]||0)+dt}catch(e){T.days[k]=(T.days[k]||0)+dt}T.lastSessionAt=now}
 if(__lead&&(force||now-lastSave>=20000)){lastSave=now;if(!window.__reloading){try{saveProg()}catch(e){}}}
 document.querySelectorAll("[data-tm]").forEach(el=>{const w=el.dataset.tm;el.textContent=fmt(w==="total"?totalMs():w==="today"?window.__ksbDayMinutes(window.__ksbAmsToday())*60000:sinceMs(w==="week"?7:30))});
 try{if(window.__ksbB1Plus&&window.__ksbB1Plus.refreshStudyUI)window.__ksbB1Plus.refreshStudyUI()}catch(e){}
} /* live-polish2b */
window.ksbTick=tick;
(function(){var t=tm(),now=Date.now();if(!t.sessionsV2){t.sessionsLegacy=t.sessions||0;t.sessions=1;t.sessionsV2=1;t.lastSessionAt=now}else if(!t.lastSessionAt||now-t.lastSessionAt>30*60000){t.sessions=(t.sessions||0)+1;t.lastSessionAt=now}saveProg()})();
setInterval(()=>tick(false),5000);
document.addEventListener("visibilitychange",()=>{if(document.hidden){tick(true);try{flushProg()}catch(e){}}else lastTick=Date.now()});
window.addEventListener("pagehide",()=>{if(!window.__reloading){tick(true);try{flushProg()}catch(e){}}});

/* ---------- toolbar + init ---------- */
$("mistakesBtn").addEventListener("click",()=>{if(window.__ksbApp)window.__ksbApp.showScreen("practice");switchTab("mistakes")});
$("backupBtn").addEventListener("click",()=>{if(window.__ksbApp)window.__ksbApp.showScreen("practice");switchTab("backup")});
window.paintMiss=paintMiss;paintMiss();
if(!storageOK){const b=document.createElement("div");b.className="storewarn";b.setAttribute("role","alert");b.textContent="Your browser is blocking storage, so progress cannot be saved here. Use Settings > Your data to download a backup before closing.";document.body.insertBefore(b,document.body.firstChild)}
window.addEventListener("pagehide",()=>{if(window.__reloading)return;try{saveUI()}catch(e){}});
})();


/* ================= init ================= */
restoreUI();
buildBanks();
applyTheme();
setFs(parseFloat(store.get("ksb_fs"))||1);
renderStructure();renderSaved();update("");
initPractice();
/* dashboard first; old practice tab restores when Practice opens */
if(!store.get("ksb_tour_done"))setTimeout(startTour,500);
