
(function(){
"use strict";
/* 단어 vocab drill v1 (2026-12-28): small capped weekday-only FSRS drill.
   - Picks 1-10 of the research verdict: FSRS retention presets, 5 new /
     weekday, max 30 reviews + 5 new = 35 cards / 10 min ceiling, weekday-only
     presentation (weekend due rolls Mon-Wed, load-balanced), one item
     per word rotating recognition/listening/production, app-first intake,
     one meaning + example + English gloss, root field on the back only,
     Forgot/Effort/Got it/Easy + undo/bury/suspend/edit/search/history,
     leech flag at 4 lapses, export/import with dedupe preview.
   - No XP/badge/debt copy; finishing counts as the day's finished
     activity for the daily streak (pres>0 only).
   - State: prog.meta.vocabDrill (backup/snapshot/cloud-sync carry it;
     sanitize + append-only review-log union merge wired in backup code).
   - B1 words stay hidden until B1 is unlocked. Hangul only.
   - Pick 8: gated FSRS optimiser. Locked until 400 reviews, at most
     monthly, preview before applying, one-tap revert to published
     defaults, existing due dates never move. */
var NEW_CAP=5,REV_CAP=30,PRES_CAP=35,MIN_CAP=10,MAX_INTERVAL=180,LEECH_LAPSES=4;
var MODS=["recognition","listening","production"];
var MOD_LABEL={recognition:"Recognition",listening:"Listening",production:"Say it"};
var GRADE_LABEL=["","Forgot","Effort","Got it","Easy"];
/* FSRS-5 default weights (open-spaced-repetition), implemented inline so
   the hosted app needs no external library. */
var W_DEFAULT=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,
 1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,
 0.6621];
var W=W_DEFAULT.slice();
var W_BOUNDS=[[0.1,2],[0.3,4],[0.8,8],[2,40],[3,9],[0.1,1.5],
 [0.1,2],[0,0.05],[0.7,2.3],[0.02,0.4],[0.3,2],[0.5,5],[0,0.5],[0,0.6],
 [0.5,3],[0.1,1],[1,4],[0,1],[0,1]];
var OPT_MIN_REVIEWS=400,OPT_MONTH_MS=30*864e5;
var optPreview=null,optBusy=false,optMsg="";
function validWeights(x){
 if(!Array.isArray(x)||x.length!==19)return false;
 for(var i=0;i<19;i++){
  var v=+x[i];
  if(!isFinite(v)||v<W_BOUNDS[i][0]||v>W_BOUNDS[i][1])return false;
 }
 return true;
}
function sanitizeFsrs(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 if(!validWeights(raw.w))return null;
 function num(v,lo,hi){v=+v;return isFinite(v)?Math.min(hi,Math.max(lo,v)):0}
 return{w:raw.w.map(function(v){return +v}),
  at:Math.max(0,Math.floor(+raw.at)||0),
  reviews:Math.floor(num(raw.reviews,0,1000000)),
  lossBefore:num(raw.lossBefore,0,10),lossAfter:num(raw.lossAfter,0,10),
  valBefore:num(raw.valBefore,0,10),valAfter:num(raw.valAfter,0,10)};
}
var activeWeightsKey="";
function syncWeights(s){
 var target=(s&&s.fsrs&&validWeights(s.fsrs.w))?s.fsrs.w:W_DEFAULT;
 var key=target.join(",");
 if(key!==activeWeightsKey){activeWeightsKey=key;W=target.slice()}
}
var DECAY=-0.5,FACTOR=19/81;
var ROOT_MAP={"학":"학 = learn (학교, 학생, 대학)","교":"교 = school/teach (학교, 교사)",
 "병":"병 = illness (병원, 병)","약":"약 = medicine (약국, 약)","음":"음 = sound (음악, 발음)",
 "식":"식 = eat/food (음식, 식당)","어":"어 = language (한국어, 영어)","국":"국 = country (한국, 외국)",
 "인":"인 = person (한국인, 외국인)","민":"민 = people (국민, 시민)","월":"월 = month (월요일, 지난달)",
 "년":"년 = year (작년, 내년)","시":"시 = time (시간, 시계)","간":"간 = interval (시간, 기간)",
 "장":"장 = place (시장, 운동장)","관":"관 = hall (도서관, 영화관)","실":"실 = room (사무실, 교실)",
 "화":"화 = talk (전화, 대화)","동":"동 = move (운동, 동물)","문":"문 = writing (문화, 질문)",
 "생":"생 = life/birth (학생, 선생님)","사":"사 = teacher/affair (선생님 is an exception; 회사, 사무실)",
 "전":"전 = before/electricity — same sound, different roots (전화 vs 전에)",
 "주":"주 = week/owner (주말, 주인)","원":"원 = garden/institution (병원, 공원)",
 "기":"기 = energy/machine (기분, 비행기)","차":"차 = car/tea (자동차, 차)",
 "수":"수 = water/number (수영, 수요일)","금":"금 = gold/money (금요일, 요금)"};
var IRREGULAR={"듣다":"ㄷ irregular (들어요)","걷다":"ㄷ irregular (걸어요)",
 "묻다":"ㄷ irregular (물어요)","싣다":"ㄷ irregular (실어요)","춥다":"ㅂ irregular (추워요)",
 "덥다":"ㅂ irregular (더워요)","쉽다":"ㅂ irregular (쉬워요)","어렵다":"ㅂ irregular (어려워요)",
 "가깝다":"ㅂ irregular (가까워요)","맵다":"ㅂ irregular (매워요)","돕다":"ㅂ irregular (도와요)",
 "굽다":"ㅂ irregular (구워요)","낫다":"ㅅ irregular (나아요)","짓다":"ㅅ irregular (지어요)",
 "붓다":"ㅅ irregular (부어요)","모르다":"르 irregular (몰라요)","빠르다":"르 irregular (빨라요)",
 "부르다":"르 irregular (불러요)","고르다":"르 irregular (골라요)","다르다":"르 irregular (달라요)",
 "살다":"ㄹ irregular (사세요)","만들다":"ㄹ irregular (만드세요)","알다":"ㄹ irregular (아세요)",
 "놀다":"ㄹ irregular (노세요)","팔다":"ㄹ irregular (파세요)","열다":"ㄹ irregular (여세요)",
 "졸리다":"졸려요","들르다":"르 irregular (들러요)","이르다":"르 irregular (일러요)"};
/* Frequency filler only, used if app sources run dry. A2 chunks, one
   meaning, natural example. */
var FILLER=[
 ["약속을 지키다","to keep a promise","친구랑 한 약속을 꼭 지켜요.","I always keep promises I make with friends."],
 ["마음에 들다","to like (be to one's liking)","이 옷이 마음에 들어요.","I like these clothes."],
 ["시간이 걸리다","to take time","집까지 가는 데 시간이 걸려요.","It takes an hour to get home."],
 ["관심이 있다","to be interested in","한국 드라마에 관심이 있어요.","I am interested in Korean dramas."],
 ["준비가 되다","to be ready","이제 출발할 준비가 됐어요.","I am ready to leave now."],
 ["걱정이 되다","to be worried","내일 시험이 걱정이 돼요.","I am worried about tomorrow's test."],
 ["기분이 좋다","to feel good","오늘은 기분이 정말 좋아요.","I feel really good today."],
 ["배가 고프다","to be hungry","배가 고파서 밥을 먹었어요.","I was hungry, so I ate."],
 ["목이 마르다","to be thirsty","목이 말라서 물을 마셨어요.","I was thirsty, so I drank water."],
 ["자주","often","저는 영화를 자주 봐요.","I often watch movies."],
 ["가끔","sometimes","가끔 친구랑 산책해요.","Sometimes I take a walk with a friend."],
 ["벌써","already","벌써 저녁이에요.","It is already evening."],
 ["아직","still / not yet","아직 집에 안 갔어요.","I have not gone home yet."],
 ["특히","especially","특히 김치를 좋아해요.","I especially like kimchi."],
 ["천천히","slowly","천천히 말해 주세요.","Please speak slowly."],
 ["조금씩","little by little","한국어를 조금씩 공부해요.","I study Korean little by little."],
 ["같이","together","같이 점심 먹을까요?","Shall we eat lunch together?"],
 ["혼자","alone","혼자 카페에 갔어요.","I went to a cafe alone."],
 ["먼저","first","먼저 손을 씻어요.","First, I wash my hands."],
 ["나중에","later","나중에 전화할게요.","I will call you later."],
 ["요즘","these days","요즘 날씨가 추워요.","The weather is cold these days."],
 ["주말","weekend","주말에 뭐 해요?","What do you do on the weekend?"],
 ["평일","weekday","평일에는 일해요.","I work on weekdays."],
 ["휴가","holiday / vacation","다음 주에 휴가예요.","I am on holiday next week."]
].map(function(r){return{ko:r[0],en:r[1],ex:r[2],exEn:r[3],src:"frequency"}});

function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){
 return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function app(){return window.__ksbApp||{}}
function prog(){return app().prog||null}
function meta(){var a=app();return a.ensureMeta?a.ensureMeta():((prog()||{}).meta||{})}
function save(){
 /* Merge-on-write: union whatever another tab/device already stored
    before writing, so graded cards/logs can never vanish under a
    stale whole-progress overwrite. */
 try{if(window.__ksbCancelProgSave)window.__ksbCancelProgSave()}catch(e){}
 try{mergeStoredVocab()}catch(e){}
 try{if(app().saveProg)app().saveProg()}catch(e){}
}
function toast(m){try{if(window.toast)window.toast(m)}catch(e){}}
function mergeStoredVocab(){
 var raw=null;
 try{raw=localStorage.getItem("ksb_progress")}catch(e){}
 if(!raw)return;
 var stored=null;
 try{stored=JSON.parse(raw)}catch(e){return}
 var sv=stored&&stored.meta&&stored.meta.vocabDrill;
 var cur=meta().vocabDrill;
 if(!sv||!cur||sv===cur)return;
 var merged=mergeVocab({vocabDrill:cur},{vocabDrill:sv});
 if(merged){
  /* mutate in place: callers hold references across save() */
  Object.keys(cur).forEach(function(k){if(!(k in merged))delete cur[k]});
  Object.assign(cur,merged);syncWeights(cur);
 }
}
function b1Open(){try{return !!(window.__ksbB1&&window.__ksbB1.unlocked())}catch(e){return false}}
function uid(p){return p+"-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9)}
function clampNum(x,lo,hi,dflt){x=+x;return isFinite(x)?Math.min(hi,Math.max(lo,x)):dflt}
function cleanStr(x,n){return typeof x==="string"?x.slice(0,n||300):""}
function validDay(k){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(k||"");if(!m)return false;var d=new Date(+m[1],+m[2]-1,+m[3]);return d.getFullYear()==+m[1]&&d.getMonth()==+m[2]-1&&d.getDate()==+m[3]}
function cleanGloss(x){return String(x||"").trim()
 .replace(/^correct form\s*[—-]\s*/i,"")
 .replace(/\s*[—;]\s*correct form\s+[^)]+/i,"")
 .replace(/\(\s*correct form\s+[^)]+\)/i,"")
 .replace(/\(([^)]*);\s*/g,"($1, ")
 .replace(/\s*;\s*/g," / ")
 .replace(/\s*\/\s*/g," / ")
 .replace(/\s+,/g,",")
 .replace(/,(?![0-9])\s*/g,", ")
 .replace(/\(\s+/g,"(").replace(/\s+\)/g,")")
 .replace(/\s+/g," ").replace(/[.!?;:,]+$/,"").trim()}
function isLeech(c){return c&&c.lapses>=LEECH_LAPSES&&c.state!=="suspended"&&(c.level!=="B1"||b1Open())}
function matchQuery(q,fields){q=String(q||"").trim().toLowerCase().replace(/[.,!?;:'"()\[\]]/g," ");var toks=q.split(/\s+/).filter(Boolean);if(!toks.length)return true;var hay=fields.filter(Boolean).join(" ").toLowerCase();var nko=normKo(hay);return toks.every(function(t){return hay.indexOf(t)>=0||nko.indexOf(normKo(t))>=0})}
function matchReason(q,fields){
 q=String(q||"").trim().toLowerCase().replace(/[.,!?;:'"()\[\]]/g," ");
 var toks=q.split(/\s+/).filter(Boolean);if(!toks.length)return"";
 var labels=[];
 fields.forEach(function(f){
  var hay=String(f[1]||"").toLowerCase(),nko=normKo(hay);
  if(toks.some(function(t){return hay.indexOf(t)>=0||nko.indexOf(normKo(t))>=0}))
   labels.push(f[0]);
 });
 return labels.join(" + ");
}
function ensurePeriod(x){x=String(x||"").trim();return x?x.replace(/\.+$/,"")+".":""}

/* ---------- card field audit / repair ----------
   Every source (mistakes, captures, saved, 과제, story, diary, course,
   frequency, manual, import) passes the same field cleaning. A prompt
   or placeholder is never a meaning; a root note is only generated for
   a known compound, never for any syllable that happens to match. */
var PARTICLE_GLOSS={"에":"at / in / to","에서":"at / from","을":"object marker","를":"object marker",
 "이":"subject marker","가":"subject marker","은":"topic marker","는":"topic marker",
 "도":"also / too","만":"only","로":"by / to / with","으로":"by / to / with",
 "한테":"to (a person)","에게":"to (a person)","랑":"and / with","이랑":"and / with",
 "와":"and / with","과":"and / with","부터":"from","까지":"until / to","의":"of / 's",
 "보다":"than","처럼":"like / as"};
var FORM_GLOSS={"열렸어요":"opened / was opened","열려요":"opens / is open",
 "열리다":"to open / be opened","닫혔어요":"closed / was closed","닫혀요":"closes / is closed",
 "닫히다":"to close / be closed","보였어요":"was seen / showed","보여요":"is seen / shows",
 "보이다":"to be seen / show","들렸어요":"was heard","들려요":"is heard","들리다":"to be heard",
 "잡혔어요":"was caught","잡히다":"to be caught","먹혔어요":"was eaten","먹히다":"to be eaten",
 "읽혔어요":"was read","읽히다":"to be read","쓰였어요":"was used / written","쓰이다":"to be used / written",
 "놓였어요":"was placed","놓이다":"to be placed","쌓였어요":"piled up","쌓이다":"to pile up",
 "팔렸어요":"was sold / sold out","팔리다":"to be sold","켜졌어요":"turned on","켜지다":"to turn on",
 "꺼졌어요":"turned off / went out","꺼지다":"to turn off / go out","깨졌어요":"broke / was broken",
 "깨지다":"to break / be broken","먹고":"and then eat","지만":"but","해도":"even if",
 "있는지":"whether there is / is","오는지":"whether (someone) is coming","중에서":"from among",
 "중에는":"while / during","다니던":"used to attend / go to","가 본":"have been to",
 "예쁜":"pretty","맛있는":"delicious","먹는":"eating","먹은":"eaten","아는":"knowing / known",
 "본":"seen","배우기가":"learning","인 것을":"that it is","사려고":"to buy / intending to buy",
 "가지 마세요":"please do not go","읽고 있어요":"am reading","잘":"well","그렇게":"like that",
 "세 시":"three o'clock","배우지 못했어요":"couldn't learn",
 "배우지 못하다":"to be unable to learn","배우지 못해요":"can't learn",
 "못했어요":"couldn't do it","하지 못했어요":"couldn't do it","-았/었어요":"past tense","-고 있어요":"is doing",
 "-아/어 보다":"to try doing","-아/어야 하다":"must / have to","-을/를 수 있다":"can",
 "-고 싶다":"want to","-지 마세요":"please do not","-아/어 있다":"is in a state",
 "-게 되다":"come to / end up","-기로 하다":"decide to","-는 중이다":"in the middle of doing"};
var LEMMA_MAP={"열렸어요":"열리다","열려요":"열리다","닫혔어요":"닫히다","닫혀요":"닫히다",
 "보였어요":"보이다","보여요":"보이다","들렸어요":"들리다","들려요":"들리다",
 "잡혔어요":"잡히다","먹혔어요":"먹히다","읽혔어요":"읽히다","쓰였어요":"쓰이다",
 "놓였어요":"놓이다","쌓였어요":"쌓이다","팔렸어요":"팔리다","켜졌어요":"켜지다",
 "꺼졌어요":"꺼지다","깨졌어요":"깨지다","봤어요":"보다","갔어요":"가다","왔어요":"오다",
 "했어요":"하다","됐어요":"되다","먹었어요":"먹다","마셨어요":"마시다","잤어요":"자다",
 "샀어요":"사다","썼어요":"쓰다","읽었어요":"읽다","들었어요":"듣다","걸었어요":"걷다",
 "추웠어요":"춥다","더웠어요":"덥다","쉬웠어요":"쉽다","어려웠어요":"어렵다",
 "몰랐어요":"모르다","몰라요":"모르다","빨랐어요":"빠르다","불렀어요":"부르다",
 "골랐어요":"고르다","달랐어요":"다르다","좋아해요":"좋아하다","싫어해요":"싫어하다",
 "공부해요":"공부하다","운동해요":"운동하다","전화해요":"전화하다","일해요":"일하다",
 "말해요":"말하다","생각해요":"생각하다","기억해요":"기억하다","준비해요":"준비하다",
 "시작해요":"시작하다","끝나요":"끝나다","일어나요":"일어나다","기다려요":"기다리다",
 "맛있어요":"맛있다","재미있어요":"재미있다","없어요":"없다","있어요":"있다",
 "좋아요":"좋다","싫어요":"싫다","많아요":"많다","적어요":"적다","커요":"크다",
 "작아요":"작다","새로워요":"새롭다","가까워요":"가깝다","멀어요":"멀다"};
function isPlaceholderMeaning(en){
 en=String(en||"").trim().toLowerCase();
 return !en||en==="the word you missed in this sentence"||
  /^particle\s+\S+\s+in this frame$/.test(en)||
  /^(correct form|placeholder|todo|tbd|meaning|english|word|chunk|needs? (a )?meaning.*|add a meaning.*)$/.test(en)||
  /the word you missed|correct form\s*[—-]/.test(en);
}
function isPromptText(en){
 en=String(en||"").trim();
 return /^(boss question\.?\s*)?((choose|type|say|build|translate|complete|fill( in)?|write|listen( and)?|read( and)?)\b|make (a|the) sentence|use .+ in a sentence|how do you say|what does .+ mean|which .+ (is|are) correct|correct (form|sentence|answer)\b)/i.test(en)||
  /^say it in korean\b/i.test(en);
}
function promptTail(en){
 var m=/:\s*(.+)$/.exec(String(en||"").trim());
 if(!m)return "";
 var tail=m[1].trim().replace(/^['"]|['"]$/g,"");
 return tail&&!isPromptText(tail)&&/[A-Za-z]/.test(tail)?tail:"";
}
function cleanExampleMeaning(en){
 en=String(en||"").trim();
 if(!en)return "";
 if(isPromptText(en))return promptTail(en);
 if(isPlaceholderMeaning(en))return "";
 return en.replace(/\s+/g," ");
}
var _glossIndex=null,_exampleIndex=null,_aliasIndex=null;
/* Polysemous words whose sources disagree on sense: one canonical gloss
   covering the related senses, an example in the first sense, and every
   source variant kept as a search alias (약속: plan/appointment/promise). */
var SENSE_FIX={"약속":{en:"appointment / plans / promise",
  ex:"오늘 친구랑 약속이 있어요.",exEn:"I have plans with a friend today.",
  particle:"약속 + 이/가",aliases:["plan","plans","appointment","promise","promises"]},
 "회의":{en:"meeting",ex:"회의가 세 시에 있어요.",exEn:"The meeting is at three.",
  particle:"회의 + 이/가",aliases:["meeting","conference"]},
 "건강":{en:"health",ex:"건강이 제일 중요해요.",exEn:"Health is the most important thing.",
  particle:"건강 + 이/가",aliases:["health","healthy"]},
 "환경":{en:"environment",ex:"환경이 깨끗해요.",exEn:"The environment is clean.",
  particle:"환경 + 이/가",aliases:["environment","surroundings"]}};
function senseFix(ko){return SENSE_FIX[String(ko||"").trim()]||null}
var GLOSS_FIX={"어수선하다":"messy / chaotic / not organised",
 "제한":"limit / restriction","분위기":"atmosphere / mood of a place",
 "적절하다":"appropriate / suitable","판단하다":"to judge / decide",
 "조만간":"soon / before long","유행":"trend",
 "얼마":"how much (price / quantity)"};
function glossFix(ko){return GLOSS_FIX[String(ko||"").trim()]||null}
function searchAliases(ko){
 glossIndex();
 var a=(_aliasIndex&&_aliasIndex[normKo(ko)])||[];
 var fix=senseFix(ko);
 return a.concat(fix?fix.aliases.concat([fix.en]):[]).join(" ");
}
function glossIndex(){
 if(_glossIndex)return _glossIndex;
 var idx={},exIdx={},aliasIdx={};
 function add(ko,en,ex,exEn){
  ko=String(ko||"").trim();en=cleanGloss(en);
  if(!ko||!en||isPlaceholderMeaning(en)||isPromptText(en)||!/[A-Za-z]/.test(en))return;
  var k=normKo(ko);
  if(!idx[k])idx[k]=en;
  if(!aliasIdx[k])aliasIdx[k]=[];
  if(aliasIdx[k].indexOf(en)<0)aliasIdx[k].push(en);
  ex=String(ex||"").trim();exEn=cleanExampleMeaning(exEn);
  if(ex&&exEn&&!exIdx[k])exIdx[k]={ex:ex,exEn:exEn};
 }
 try{(window.__KSB_ASSIGNMENTS||[]).forEach(function(a){
  (a.preVocab||[]).forEach(function(v){
   var ex="",exEn="",sents=[];
   if(a.shadow)sents.push(a.shadow);
   (a.dictation||[]).forEach(function(d){sents.push(d)});
   for(var i=0;i<sents.length;i++)if(sents[i]&&sents[i].ko&&
    sents[i].ko.indexOf(v.ko)>=0){ex=sents[i].ko;exEn=sents[i].en;break}
   add(v.ko,v.en,ex,exEn)})})}catch(e){}
 try{(window.__KSB_READING||[]).forEach(function(st){
  (st.newWords||[]).forEach(function(w){
   var ex="",exEn="";
   (st.sentences||[]).forEach(function(sn){
    if(!ex&&sn.ko&&sn.ko.indexOf(w.ko)>=0){ex=sn.ko;exEn=sn.en}});
   add(w.ko,w.en,ex,exEn)})})}catch(e){}
 try{((window.__COURSE_DATA__||{}).lessons||[]).forEach(function(L){
  (L.coreVocab||[]).forEach(function(w){
   var ex="",exEn="";
   (L.examples||[]).forEach(function(sn){
    if(!ex&&sn.ko&&sn.ko.indexOf(w.ko)>=0){ex=sn.ko;exEn=sn.en}});
   add(w.ko,w.en,ex,exEn)})})}catch(e){}
 FILLER.forEach(function(f){add(f.ko,f.en,f.ex,f.exEn)});
 try{((window.__anki||{}).words||[]).forEach(function(w){
  add(w.ko,w.en,"","");
  (w.alias||[]).forEach(function(a){
   if(/[가-힣]/.test(a))add(a,w.en,"","")})})}catch(e){}
 Object.keys(FORM_GLOSS).forEach(function(k){idx[normKo(k)]=cleanGloss(FORM_GLOSS[k])});
 Object.keys(GLOSS_FIX).forEach(function(k){idx[normKo(k)]=GLOSS_FIX[k]});
 Object.keys(SENSE_FIX).forEach(function(k){
  idx[normKo(k)]=cleanGloss(SENSE_FIX[k].en);
  if(!exIdx[normKo(k)])exIdx[normKo(k)]={ex:SENSE_FIX[k].ex,exEn:SENSE_FIX[k].exEn};
 });
 _glossIndex=idx;_exampleIndex=exIdx;_aliasIndex=aliasIdx;
 return idx;
}
function lemmaCandidates(ko){
 ko=String(ko||"").trim().replace(/[.!?]+$/,"");
 var out=[];
 function push(x){if(x&&out.indexOf(x)<0)out.push(x)}
 if(LEMMA_MAP[ko])push(LEMMA_MAP[ko]);
 push(ko);
 var m;
 if((m=/^(.+)했어요$/.exec(ko)))push(m[1]+"하다");
 if((m=/^(.+)해요$/.exec(ko)))push(m[1]+"하다");
 if((m=/^(.+)였어요$/.exec(ko)))push(m[1]+"이다");
 if((m=/^(.+)(었|았)어요$/.exec(ko))){push(m[1]+"다");push(m[1]+"하다")}
 if((m=/^(.+)어요$/.exec(ko))){push(m[1]+"다");push(m[1]+"하다")}
 if((m=/^(.+)아요$/.exec(ko)))push(m[1]+"다");
 if((m=/^(.+)여요$/.exec(ko)))push(m[1]+"이다");
 if((m=/^(.+)입니다$/.exec(ko)))push(m[1]+"이다");
 if((m=/^(.+)습니다$/.exec(ko)))push(m[1]+"다");
 if((m=/^(.+)세요$/.exec(ko)))push(m[1]+"다");
 if((m=/^(.+)고$/.exec(ko)))push(m[1]+"다");
 if((m=/^(.+)는$/.exec(ko)))push(m[1]+"다");
 if((m=/^(.+)은$/.exec(ko)))push(m[1]+"다");
 if((m=/^(.+)던$/.exec(ko)))push(m[1]+"다");
 return out;
}
function lookupGloss(ko){
 ko=String(ko||"").trim();
 if(!ko)return "";
 if(FORM_GLOSS[ko])return cleanGloss(FORM_GLOSS[ko]);
 if(GLOSS_FIX[ko])return GLOSS_FIX[ko];
 var idx=glossIndex();
 var cands=lemmaCandidates(ko);
 for(var i=0;i<cands.length;i++){
  var g=idx[normKo(cands[i])];
  if(g)return cands[i]===ko?g:g+" ("+cands[i]+")";
 }
 /* particle frame: 학교에 -> at / in / to school (에) */
 var pm=/^(.+?)(에서|으로|한테|에게|이랑|부터|까지|처럼|보다|을|를|에|이|가|은|는|도|만|로|랑|와|과|의)$/.exec(ko);
 if(pm&&PARTICLE_GLOSS[pm[2]]){
  var stem=idx[normKo(pm[1])];
  return PARTICLE_GLOSS[pm[2]]+(stem?" "+stem.replace(/^to\s+/,""):"")+" ("+pm[2]+")";
 }
 if(PARTICLE_GLOSS[ko])return PARTICLE_GLOSS[ko]+" ("+ko+")";
 return "";
}
function cleanMeaning(en,ko){
 en=cleanGloss(en);
 /* real one-word glosses that look like placeholders */
 if({"의미":"meaning","영어":"english","단어":"word","덩어리":"chunk"}[String(ko||"").trim()]===en.toLowerCase())
  return en;
 if(en&&!isPlaceholderMeaning(en)&&!isPromptText(en)&&/[A-Za-z]/.test(en))return en;
 if(isPlaceholderMeaning(en)||isPromptText(en)||!/[A-Za-z]/.test(en))
  return lookupGloss(ko);
 return en;
}
function cleanCandidate(cand){
 if(!cand||!cand.ko)return null;
 cand.ko=String(cand.ko).trim().replace(/_{2,}|□|○/g,"").trim();
 cand.en=cleanMeaning(cand.en,cand.ko);
 cand.ex=String(cand.ex||"").trim();
 if(/_{2,}|□|○/.test(cand.ex))cand.ex=cand.ex.replace(/_{2,}|□|○/g,cand.ko);
 cand.exEn=cleanExampleMeaning(cand.exEn);
 if(!cand.ex&&cand.exEn)cand.exEn="";
 if(glossFix(cand.ko)&&["manual","import"].indexOf(cand.src)<0)
  cand.en=glossFix(cand.ko);
 var fix=senseFix(cand.ko);
 if(fix&&["manual","import"].indexOf(cand.src)<0){
  cand.en=cleanGloss(fix.en);
  if(!cand.ex||!cand.exEn){cand.ex=fix.ex;cand.exEn=fix.exEn}
 }
 if(!cand.ko||!cand.en)return null;
 /* curated notes travel with the candidate: waiting row, card back and
    Browse edit all show the same populated fields; blank only if unsure */
 if(!cand.root||isGeneratedRoot(cand.root,cand.ko))cand.root=rootFor(cand.ko);
 if(!cand.particle||isGeneratedParticle(cand.particle,cand.ko))
  cand.particle=particleFor(cand.ko,cand.en);
 return cand;
}

/* ---------- Amsterdam dates (study days) ---------- */
function nowDate(){try{return window.__ksbNow?window.__ksbNow():new Date()}catch(e){return new Date()}}
function keyOf(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+
 String(d.getDate()).padStart(2,"0")}
function todayKey(){return keyOf(nowDate())}
function parseKey(k){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(k||"");
 return m?new Date(+m[1],+m[2]-1,+m[3]):null}
function addDaysKey(k,n){var d=parseKey(k);if(!d)return k;
 d.setDate(d.getDate()+n);return keyOf(d)}
function diffDays(a,b){var da=parseKey(a),db=parseKey(b);
 if(!da||!db)return 0;return Math.round((db-da)/864e5)}
function dowOf(k){var d=parseKey(k);return d?d.getDay():1}
function isWeekdayKey(k){var d=dowOf(k);return d>=1&&d<=5}
function nextWeekdayKey(k){var x=k;while(!isWeekdayKey(x))x=addDaysKey(x,1);return x}

/* ---------- state / sanitize / merge ---------- */
function blankState(){return{v:1,retention:0.88,retentionAt:0,cards:[],logs:[],
 tomb:[],days:{},session:null,lastDay:"",newPause:0,updatedAt:0,quarantined:0,
 fsrs:null,fsrsAt:0,fsrsLastOptAt:0,logTomb:[],journal:[],exEnShown:true}}
function state(){
 var m=meta();
 if(!m.vocabDrill||typeof m.vocabDrill!=="object"||Array.isArray(m.vocabDrill))
  m.vocabDrill=blankState();
 var s=m.vocabDrill;
 if(!Array.isArray(s.cards))s.cards=[];
 if(!Array.isArray(s.logs))s.logs=[];
 if(!Array.isArray(s.tomb))s.tomb=[];
 if(!s.days||typeof s.days!=="object"||Array.isArray(s.days))s.days={};
 if([0.85,0.88,0.90].indexOf(+s.retention)<0)s.retention=0.88;
 /* corrupt optimiser params quarantine to published defaults */
 s.fsrs=sanitizeFsrs(s.fsrs);
 s.fsrsAt=Math.max(0,Math.floor(+s.fsrsAt)||0);
 s.fsrsLastOptAt=Math.max(0,Math.floor(+s.fsrsLastOptAt)||0);
 syncWeights(s);
 return s;
}
function touch(){state().updatedAt=Date.now()}
var CARD_STATES=["new","learning","review","relearning","suspended"];
function sanitizeCard(x){
 if(!x||typeof x!=="object"||Array.isArray(x))return null;
 var ko=cleanStr(x.ko,120).trim(),en=cleanGloss(cleanStr(x.en,240));
 if(!ko||!en)return null;
 var st=CARD_STATES.indexOf(x.state)>=0?x.state:"new";
 var due=validDay(x.due)?x.due:"";
 var last=validDay(x.last)?x.last:"";
 var exs=[];
 if(Array.isArray(x.examples))x.examples.slice(0,6).forEach(function(e){
  if(e&&typeof e==="object"&&cleanStr(e.ko,240).trim())
   exs.push({ko:cleanStr(e.ko,240),en:cleanStr(e.en,240),src:cleanStr(e.src,40)})});
 var card={id:cleanStr(x.id,80)||uid("vd"),ko:ko,en:en,
  ex:cleanStr(x.ex,240),exEn:cleanStr(x.exEn,240),
  src:cleanStr(x.src,40)||"manual",
  tags:Array.isArray(x.tags)?x.tags.filter(function(t){return typeof t==="string"})
   .map(function(t){return t.slice(0,40)}).slice(0,8):[],
  root:cleanStr(x.root,160),particle:cleanStr(x.particle,60),
  register:cleanStr(x.register,40),irregular:cleanStr(x.irregular,80),
  polite:cleanStr(x.polite,60),pos:cleanStr(x.pos,30),
  level:x.level==="B1"?"B1":"A2",state:st,
  S:clampNum(x.S,0,36500,0),D:clampNum(x.D,1,10,5),
  due:due,last:last,
  reps:Math.floor(clampNum(x.reps,0,100000,0)),
  lapses:Math.floor(clampNum(x.lapses,0,100000,0)),
  mod:Math.floor(clampNum(x.mod,0,2,0)),
  buried:validDay(x.buried)?x.buried:"",
  suspendedUntil:validDay(x.suspendedUntil)?x.suspendedUntil:"",
  rev:Math.floor(clampNum(x.rev,0,1000000,0)),
  editedFields:Array.isArray(x.editedFields)?x.editedFields.filter(function(f){return ["ko","en","ex","exEn","root","particle","tags"].indexOf(f)>=0}).slice(0,7):[],
  examples:exs,
  createdAt:Math.max(0,Math.floor(+x.createdAt)||0),
  updatedAt:Math.max(0,Math.floor(+x.updatedAt)||0)};
 repairCardFields(card);
 return card;
}
function sanitizeJournal(raw){
 if(!Array.isArray(raw))return[];
 return raw.slice(-20).filter(function(u){return u&&typeof u==="object"&&cleanStr(u.cardId,80)}).map(function(u){
  var pc=sanitizeCard(u.prevCard||{});
  return{kind:["grade","bury","suspend"].indexOf(u.kind)>=0?u.kind:"grade",
   cardId:cleanStr(u.cardId,80),prevCard:pc,
   prevSess:(u.prevSess&&typeof u.prevSess==="object")?(function(x){var c=JSON.parse(JSON.stringify(x));delete c.journal;delete c.undo;return c})(u.prevSess):null,
   prevRec:(u.prevRec&&typeof u.prevRec==="object")?{new:Math.floor(clampNum(u.prevRec.new,0,50,0)),rev:Math.floor(clampNum(u.prevRec.rev,0,200,0)),pres:Math.floor(clampNum(u.prevRec.pres,0,400,0)),done:u.prevRec.done?1:0,revNo:Math.floor(clampNum(u.prevRec.revNo,0,1000000,0))}:null,
   prevPresent:(u.prevPresent&&typeof u.prevPresent==="object")?{i:Math.floor(clampNum(u.prevPresent.i,0,80,0)),cardId:cleanStr(u.prevPresent.cardId,80),mod:MODS.indexOf(u.prevPresent.mod)>=0?u.prevPresent.mod:"",hint:!!u.prevPresent.hint,revealed:!!u.prevPresent.revealed,showText:!!u.prevPresent.showText,audioFallback:!!u.prevPresent.audioFallback,exEnShown:u.prevPresent.exEnShown!==false}:null,
   logId:cleanStr(u.logId,80),date:validDay(u.date)?u.date:"",at:Math.max(0,Math.floor(+u.at)||0)};
 }).filter(function(u){return u.prevCard});
}
function sanitizeState(raw){
 var s=blankState(),q=0;
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return s;
 if([0.85,0.88,0.90].indexOf(+raw.retention)>=0)s.retention=+raw.retention;
 s.retentionAt=Math.max(0,Math.floor(+raw.retentionAt)||0);
 s.fsrs=sanitizeFsrs(raw.fsrs);
 if(raw.fsrs&&!s.fsrs)q++; /* corrupt params quarantined to defaults */
 s.fsrsAt=Math.max(0,Math.floor(+raw.fsrsAt)||0);
 s.fsrsLastOptAt=Math.max(0,Math.floor(+raw.fsrsLastOptAt)||0);
 var seenId={},seenKo={};
 (Array.isArray(raw.cards)?raw.cards:[]).slice(0,5000).forEach(function(x){
  var c=sanitizeCard(x);
  if(!c){q++;return}
  if(seenId[c.id]){q++;return}
  seenId[c.id]=1;
  var k=normKo(c.ko);
  if(seenKo[k]){ /* duplicate word: merge examples into first, quarantine rest */
   var first=seenKo[k];
   if(c.ex&&first.ex===c.ex&&!first.exEn&&c.exEn)first.exEn=c.exEn;
   if(c.ex&&first.examples.length<6&&
    !first.examples.some(function(e){return e.ko===c.ex}))
    first.examples.push({ko:c.ex,en:c.exEn,src:c.src});
   q++;return}
  seenKo[k]=c;s.cards.push(c)});
 var logSeen={};
 (Array.isArray(raw.logs)?raw.logs:[]).slice(-20000).forEach(function(l){
  if(!l||typeof l!=="object"||!cleanStr(l.id,80)||!cleanStr(l.cardId,80)){q++;return}
  if(logSeen[l.id])return;logSeen[l.id]=1;
  var g=Math.floor(clampNum(l.grade,1,4,3));
  s.logs.push({id:cleanStr(l.id,80),cardId:cleanStr(l.cardId,80),
   day:validDay(l.day)?l.day:"",
   at:Math.max(0,Math.floor(+l.at)||0),grade:g,
   mod:MODS.indexOf(l.mod)>=0?l.mod:"recognition",
   elapsed:clampNum(l.elapsed,0,36500,0),
   interval:clampNum(l.interval,0,MAX_INTERVAL,0),
   due:validDay(l.due)?l.due:"",hint:!!l.hint,showText:!!l.showText,audioFallback:!!l.audioFallback})});
 s.logs.sort(function(a,b){return a.at-b.at});
 var ltSeen={};
 (Array.isArray(raw.logTomb)?raw.logTomb:[]).slice(-2000).forEach(function(t){
  if(t&&typeof t==="object"&&cleanStr(t.id,80)&&!ltSeen[t.id]){
   ltSeen[t.id]=1;
   s.logTomb.push({id:cleanStr(t.id,80),
    at:Math.max(0,Math.floor(+t.at)||0)})}});
 if(s.logTomb.length)
  s.logs=s.logs.filter(function(l){return !ltSeen[l.id]});
 var tombSeen={};
 (Array.isArray(raw.tomb)?raw.tomb:[]).slice(-2000).forEach(function(t){
  if(t&&typeof t==="object"&&cleanStr(t.id,80)&&!tombSeen[t.id]){
   tombSeen[t.id]=1;
   s.tomb.push({id:cleanStr(t.id,80),ko:cleanStr(t.ko,60),
    at:Math.max(0,Math.floor(+t.at)||0)})}});
 s.cards=s.cards.filter(function(c){
  var t=s.tomb.find(function(x){return x.id===c.id});
  return !(t&&t.at>=c.updatedAt)});
 s.tomb=s.tomb.filter(function(t){
  return !(t.ko&&s.cards.some(function(c){
   return normKo(c.ko)===normKo(t.ko)&&(c.createdAt||0)>t.at}))});
 if(raw.days&&typeof raw.days==="object"&&!Array.isArray(raw.days)){
  Object.keys(raw.days).sort().slice(-400).forEach(function(k){
   var v=raw.days[k];
   if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&v&&typeof v==="object")
    s.days[k]={new:Math.floor(clampNum(v.new,0,50,0)),
     rev:Math.floor(clampNum(v.rev,0,200,0)),
     pres:Math.floor(clampNum(v.pres,0,400,0)),
     done:v.done?1:0,revNo:Math.floor(clampNum(v.revNo,0,1000000,0))}})}
 if(raw.session&&typeof raw.session==="object"&&
  /^\d{4}-\d{2}-\d{2}$/.test(raw.session.date||"")&&
  Array.isArray(raw.session.queue)){
  var qids=raw.session.queue.filter(function(id){return typeof id==="string"})
   .map(function(id){return id.slice(0,80)}).slice(0,80);
  var mods=Array.isArray(raw.session.mods)?raw.session.mods.slice(0,qids.length).map(function(m){return MODS.indexOf(m)>=0?m:"recognition"}):[];
  var pr=(raw.session.present&&typeof raw.session.present==="object")?raw.session.present:{};
  s.session={date:raw.session.date,queue:qids,mods:mods,
   i:Math.floor(clampNum(raw.session.i,0,qids.length,0)),
   pres:Math.floor(clampNum(raw.session.pres,0,400,0)),
   ver:Math.floor(clampNum(raw.session.ver,0,1000000,0)),
   startedAt:Math.max(0,Math.floor(+raw.session.startedAt)||0),
   updatedAt:Math.max(0,Math.floor(+raw.session.updatedAt)||0),
   repeats:(raw.session.repeats&&typeof raw.session.repeats==="object"&&
    !Array.isArray(raw.session.repeats))?raw.session.repeats:{},
   present:{i:Math.floor(clampNum(pr.i,0,80,0)),cardId:cleanStr(pr.cardId,80),mod:MODS.indexOf(pr.mod)>=0?pr.mod:"",
    hint:!!pr.hint,revealed:!!pr.revealed,showText:!!pr.showText,
    audioFallback:!!pr.audioFallback,exEnShown:pr.exEnShown!==false},
   newWords:Array.isArray(raw.session.newWords)?raw.session.newWords.slice(0,10).map(function(w){return{ko:cleanStr(w&&w.ko,120),en:cleanStr(w&&w.en,240)}}).filter(function(w){return w.ko}):[],
   newWordsSeen:!!raw.session.newWordsSeen,
   journal:sanitizeJournal(raw.session.journal),
   undo:(raw.session.undo&&typeof raw.session.undo==="object")?raw.session.undo:null};
 }
 s.journal=sanitizeJournal(raw.journal);
 s.exEnShown=raw.exEnShown!==false;
 s.lastDay=validDay(raw.lastDay)?raw.lastDay:"";
 s.newPause=Math.floor(clampNum(raw.newPause,0,10,0));
 s.updatedAt=Math.max(0,Math.floor(+raw.updatedAt)||0);
 s.quarantined=q+Math.floor(clampNum(raw.quarantined,0,100000,0));
 return s;
}
window.__ksbVocabSanitize=function(m){
 try{
  if(m&&m.vocabDrill!==undefined){
   if(m.vocabDrill&&typeof m.vocabDrill==="object"&&!Array.isArray(m.vocabDrill))
    m.vocabDrill=sanitizeState(m.vocabDrill);
   else delete m.vocabDrill;
  }
 }catch(e){try{delete m.vocabDrill}catch(_){}}
};
function mergeVocab(ma,mb){
 var a=sanitizeState(ma&&ma.vocabDrill),b=sanitizeState(mb&&mb.vocabDrill);
 if(!a.cards.length&&!a.logs.length&&!b.cards.length&&!b.logs.length&&
  !a.tomb.length&&!b.tomb.length&&!a.fsrs&&!b.fsrs&&
  !a.fsrsAt&&!b.fsrsAt&&!a.fsrsLastOptAt&&!b.fsrsLastOptAt&&
  !a.logTomb.length&&!b.logTomb.length)return null;
 var out=blankState();
 var retWin=(b.retentionAt||0)>(a.retentionAt||0)?b:a;
 out.retention=retWin.retention;out.retentionAt=Math.max(a.retentionAt,b.retentionAt);
 /* optimiser params: later fsrsAt wins. Revert writes fsrs:null with a
    fresh fsrsAt, so an older tuned copy cannot resurrect it. Equal
    timestamps break ties deterministically so merge(a,b)==merge(b,a). */
 var fsrsWin;
 if((b.fsrsAt||0)!==(a.fsrsAt||0))fsrsWin=(b.fsrsAt||0)>(a.fsrsAt||0)?b:a;
 else fsrsWin=JSON.stringify(b.fsrs||null)>=JSON.stringify(a.fsrs||null)?b:a;
 out.fsrs=fsrsWin.fsrs?JSON.parse(JSON.stringify(fsrsWin.fsrs)):null;
 out.fsrsAt=Math.max(a.fsrsAt||0,b.fsrsAt||0);
 out.fsrsLastOptAt=Math.max(a.fsrsLastOptAt||0,b.fsrsLastOptAt||0);
 /* logs: append-only union by id */
 var logById={};
 a.logs.concat(b.logs).forEach(function(l){if(!logById[l.id])logById[l.id]=l});
 var ltById={};
 a.logTomb.concat(b.logTomb).forEach(function(t){
  if(!ltById[t.id]||t.at>ltById[t.id].at)ltById[t.id]=t});
 out.logTomb=Object.keys(ltById).map(function(k){return ltById[k]});
 out.logs=Object.keys(logById).map(function(k){return logById[k]})
  .filter(function(l){return !ltById[l.id]})
  .sort(function(x,y){return x.at-y.at}).slice(-20000);
 var lastLogAt={};
 out.logs.forEach(function(l){
  if(l.at>(lastLogAt[l.cardId]||0))lastLogAt[l.cardId]=l.at});
 /* tombstones union, latest per id */
 var tombById={};
 a.tomb.concat(b.tomb).forEach(function(t){
  if(!tombById[t.id]||t.at>tombById[t.id].at)tombById[t.id]=t});
 out.tomb=Object.keys(tombById).map(function(k){return tombById[k]});
 /* cards union by id; conflict: side with latest review log wins,
    else later updatedAt; examples/tags union */
 var cardById={};
 function consider(c,side){
  var cur=cardById[c.id];
  if(!cur){cardById[c.id]={card:JSON.parse(JSON.stringify(c)),side:side};return}
  var curLog=lastLogAt[c.id]||0;
  /* graded state must never be replaced by a stale ungraded copy:
     higher reps wins first, then later update */
  var winNew=(c.rev||0)!==(cur.card.rev||0)
   ?(c.rev||0)>(cur.card.rev||0)
   :(c.reps||0)!==(cur.card.reps||0)
   ?(c.reps||0)>(cur.card.reps||0)
   :(c.updatedAt||0)!==(cur.card.updatedAt||0)
    ?(c.updatedAt||0)>(cur.card.updatedAt||0)
    :JSON.stringify(c)>JSON.stringify(cur.card);
  var winner=winNew?c:cur.card,loser=winNew?cur.card:c;
  var merged=JSON.parse(JSON.stringify(winner));
  (loser.examples||[]).forEach(function(e){
   if(merged.examples.length<6&&
    !merged.examples.some(function(x){return x.ko===e.ko}))
    merged.examples.push(e)});
  merged.tags=Array.from(new Set((merged.tags||[]).concat(loser.tags||[]))).slice(0,8);
  merged.editedFields=Array.from(new Set((merged.editedFields||[]).concat(loser.editedFields||[])));
  (loser.editedFields||[]).forEach(function(f){
   if((winner.editedFields||[]).indexOf(f)<0&&loser[f]!==undefined)merged[f]=loser[f]});
  if((merged.rev||0)===(loser.rev||0)){
   merged.reps=Math.max(merged.reps||0,loser.reps||0);
   merged.lapses=Math.max(merged.lapses||0,loser.lapses||0);}
  cardById[c.id]={card:merged,side:side};
 }
 a.cards.forEach(function(c){consider(c,"a")});
 b.cards.forEach(function(c){consider(c,"b")});
 /* same word, different ids (created on two devices): keep the one with
    more reps / later update, merge examples, drop the other id */
 var byKo={};
 Object.keys(cardById).forEach(function(id){
  var c=cardById[id].card,k=normKo(c.ko),cur=byKo[k];
  if(!cur){byKo[k]=c;return}
  var keep=((c.rev||0)>(cur.rev||0)||((c.rev||0)===(cur.rev||0)&&(c.reps>cur.reps||(c.reps===cur.reps&&c.updatedAt>cur.updatedAt))))?c:cur;
  var drop=keep===c?cur:c;
  (drop.examples||[]).forEach(function(e){
   if(keep.examples.length<6&&
    !keep.examples.some(function(x){return x.ko===e.ko}))keep.examples.push(e)});
  if(drop.ex&&keep.examples.length<6&&
   !keep.examples.some(function(x){return x.ko===drop.ex}))
   keep.examples.push({ko:drop.ex,en:drop.exEn,src:drop.src});
  keep.editedFields=Array.from(new Set((keep.editedFields||[]).concat(drop.editedFields||[])));
  (drop.editedFields||[]).forEach(function(f){
   if((keep.editedFields||[]).indexOf(f)>=0&&(drop.editedFields||[]).indexOf(f)>=0&&
    (cur.editedFields||[]).indexOf(f)<0&&drop[f]!==undefined)keep[f]=drop[f]});
  byKo[k]=keep;
 });
 out.cards=Object.keys(byKo).map(function(k){return byKo[k]})
  .filter(function(c){
   var t=tombById[c.id];return !(t&&t.at>=c.updatedAt)});
 out.tomb=out.tomb.filter(function(t){
  return !(t.ko&&out.cards.some(function(c){
   return normKo(c.ko)===normKo(t.ko)&&(c.createdAt||0)>t.at}))});
 /* days counters: max per day */
 var dayKeys=new Set(Object.keys(a.days).concat(Object.keys(b.days)));
 dayKeys.forEach(function(k){
  var x=a.days[k]||{},y=b.days[k]||{};
  if((x.revNo||0)!==(y.revNo||0)){var w=(x.revNo||0)>(y.revNo||0)?x:y;
   out.days[k]={new:w.new||0,rev:w.rev||0,pres:w.pres||0,done:w.done?1:0,revNo:w.revNo||0};}
  else out.days[k]={new:Math.max(x.new||0,y.new||0),
   rev:Math.max(x.rev||0,y.rev||0),pres:Math.max(x.pres||0,y.pres||0),
   done:(x.done||y.done)?1:0,revNo:x.revNo||0}});
 /* session: furthest-progressed wins (a stale tab cannot rewind or
    resurrect a finished session with a different ungraded set) */
 var sa=a.session,sb=b.session;
 function finishedElsewhere(sess,other){
  if(!sess)return false;
  var rec=(other.days||{})[sess.date]||{};
  return (other.lastDay||"")>=sess.date&&(rec.pres||0)>=(sess.pres||0)&&
   (rec.pres||0)>0&&(sess.updatedAt||0)<(other.updatedAt||0);
 }
 if(sa&&sb){
  if((sb.ver||0)!==(sa.ver||0))out.session=(sb.ver||0)>(sa.ver||0)?sb:sa;
  else if((sb.pres||0)!==(sa.pres||0))out.session=(sb.pres||0)>(sa.pres||0)?sb:sa;
  else if((sb.updatedAt||0)!==(sa.updatedAt||0))
   out.session=(sb.updatedAt||0)>(sa.updatedAt||0)?sb:sa;
  else out.session=JSON.stringify(sb)>=JSON.stringify(sa)?sb:sa;
 }else if(sa)out.session=finishedElsewhere(sa,b)?null:sa;
 else if(sb)out.session=finishedElsewhere(sb,a)?null:sb;
 else out.session=null;
 out.exEnShown=(b.updatedAt||0)>(a.updatedAt||0)?b.exEnShown!==false:a.exEnShown!==false;
 out.lastDay=[a.lastDay,b.lastDay].sort().pop()||"";
 out.newPause=Math.max(a.newPause||0,b.newPause||0);
 out.journal=(b.updatedAt||0)>(a.updatedAt||0)?b.journal:a.journal;
 out.updatedAt=Math.max(a.updatedAt||0,b.updatedAt||0);
 out.quarantined=Math.max(a.quarantined||0,b.quarantined||0);
 return sanitizeState(out);
}
window.__ksbVocabMerge=mergeVocab;
/* Recovery for the pre-fix overwrite: graded cards that vanished from
   current state but survive in a local snapshot (ksb_snaps) come back,
   with their review logs. Only missing cards with grade evidence
   (reps>0 or a log) are restored; existing/scheduled cards are never
   touched or deleted, tombstoned deletes stay deleted, B1 stays hidden
   until unlock, and a second run changes nothing. Orphan logs whose
   card exists nowhere cannot be rebuilt (a log has no word/meaning),
   so they are left alone rather than inventing a grade or a card. */
var recovering=false;
function recoverFromSnapshots(){
 if(recovering)return{cards:0,logs:0};
 recovering=true;
 try{
  var s=state(),raw=null;
  try{raw=localStorage.getItem("ksb_snaps")}catch(e){}
  if(!raw)return{cards:0,logs:0};
  var snaps;
  try{snaps=JSON.parse(raw)}catch(e){return{cards:0,logs:0}}
  if(!Array.isArray(snaps))return{cards:0,logs:0};
  var haveId={},haveKo={},tomb={},logTomb={},haveLog={};
  s.cards.forEach(function(c){haveId[c.id]=1;haveKo[normKo(c.ko)]=1});
  (s.tomb||[]).forEach(function(t){tomb[t.id]=t.at||0});
  (s.logTomb||[]).forEach(function(t){logTomb[t.id]=1});
  s.logs.forEach(function(l){haveLog[l.id]=1});
  var best={},snapLogs={};
  snaps.slice().sort(function(a,b){return (a.t||0)-(b.t||0)}).forEach(function(e){
   var vd=e&&e.d&&e.d.prog&&e.d.prog.meta&&e.d.prog.meta.vocabDrill;
   if(!vd)return;
   var sv=sanitizeState(vd);
   sv.logs.forEach(function(l){if(!snapLogs[l.id])snapLogs[l.id]=l});
   var logged={};
   sv.logs.forEach(function(l){logged[l.cardId]=1});
   sv.cards.forEach(function(c){
    if(!(c.reps>0||logged[c.id]))return; /* grade evidence only */
    var cur=best[c.id];
    if(!cur||c.reps>cur.reps||
     (c.reps===cur.reps&&(c.updatedAt>cur.updatedAt||
      (c.updatedAt===cur.updatedAt&&JSON.stringify(c)>JSON.stringify(cur)))))
     best[c.id]=c;
   });
  });
  var add=Object.keys(best).map(function(id){return best[id]})
   .filter(function(c){
    return !haveId[c.id]&&!haveKo[normKo(c.ko)]&&
     !(tomb[c.id]!==undefined&&tomb[c.id]>=c.updatedAt)&&
     (c.level!=="B1"||b1Open())})
   .sort(function(a,b){
    return normKo(a.ko).localeCompare(normKo(b.ko))||
     String(a.id).localeCompare(String(b.id))});
  /* same word under two snapshot ids: keep the first deterministically */
  var seenKo={},cardsAdded=0;
  add.forEach(function(c){
   var k=normKo(c.ko);
   if(seenKo[k])return;seenKo[k]=1;
   s.cards.push(JSON.parse(JSON.stringify(c)));
   haveId[c.id]=1;haveKo[k]=1;cardsAdded++;
  });
  var logsAdded=0;
  Object.keys(snapLogs).sort().forEach(function(id){
   var l=snapLogs[id];
   if(haveLog[id]||logTomb[id]||!haveId[l.cardId])return;
   s.logs.push(JSON.parse(JSON.stringify(l)));
   haveLog[id]=1;logsAdded++;
  });
  if(logsAdded)s.logs.sort(function(a,b){return a.at-b.at});
  if(cardsAdded||logsAdded){
   /* day counters: never below what the recovered logs prove */
   var firstDay={},perDay={};
   s.logs.forEach(function(l){
    if(!firstDay[l.cardId]||l.day<firstDay[l.cardId])firstDay[l.cardId]=l.day});
   s.logs.forEach(function(l){
    var r=perDay[l.day]||(perDay[l.day]={pres:0,newIds:{},revIds:{}});
    r.pres++;
    if(firstDay[l.cardId]===l.day)r.newIds[l.cardId]=1;
    else r.revIds[l.cardId]=1;
   });
   Object.keys(perDay).forEach(function(day){
    var rec=dayRec(day),r=perDay[day];
    rec.pres=Math.max(rec.pres||0,r.pres);
    rec.new=Math.max(rec.new||0,Object.keys(r.newIds).length);
    rec.rev=Math.max(rec.rev||0,Object.keys(r.revIds).length);
   });
   touch();
   try{if(app().saveProg)app().saveProg()}catch(e){}
  }
  return{cards:cardsAdded,logs:logsAdded};
 }finally{recovering=false}
}

/* ---------- FSRS-5 core ---------- */
function normKo(s){return String(s||"").replace(/[\s.,?!…~'"“”‘’()[\]]/g,"").toLowerCase()}
function initS(g,w){w=w||W;return Math.max(0.1,w[g-1])}
function initD(g,w){w=w||W;return clampNum(w[4]-Math.exp(w[5]*(g-1))+1,1,10,5)}
function retrievability(S,elapsed){
 if(!(S>0))return 0;
 return Math.pow(1+FACTOR*Math.max(0,elapsed)/S,DECAY);
}
function intervalFor(S,retention){
 if(!(S>0))return 1;
 var ivl=S/FACTOR*(Math.pow(retention,1/DECAY)-1);
 return clampNum(Math.round(ivl),1,MAX_INTERVAL,1);
}
function nextDifficulty(D,g,w){
 w=w||W;
 var dD=-w[6]*(g-3);
 var dPrime=D+dD*(10-D)/9;
 var dNext=w[7]*initD(4,w)+(1-w[7])*dPrime;
 return clampNum(dNext,1,10,D);
}
function recallStability(S,D,R,g,w){
 w=w||W;
 var hard=g===2?w[15]:1,easy=g===4?w[16]:1;
 var inc=Math.exp(w[8])*(11-D)*Math.pow(S,-w[9])*
  (Math.exp(w[10]*(1-R))-1)*hard*easy;
 return Math.max(0.1,S*(1+inc));
}
function forgetStability(S,D,R,w){
 w=w||W;
 var s=w[11]*Math.pow(D,-w[12])*(Math.pow(S+1,w[13])-1)*
  Math.exp(w[14]*(1-R));
 return clampNum(Math.min(s,S),0.1,36500,0.1);
}
function shortTermStability(S,g,w){
 w=w||W;
 return Math.max(0.1,S*Math.exp(w[17]*(g-3+w[18])));
}
/* Pure preview/apply: returns {S,D,interval,state} for a grade today.
   interval 0 = 10-minute learning/relearning step (repeat in session). */
function fsrsNext(card,g,elapsed,retention,w){
 w=(w&&validWeights(w))?w:W;
 var st=card.state;
 if(st==="new"||!(card.S>0)){
  var S0=initS(g,w),D0=initD(g,w);
  if(g===1)return{S:S0,D:D0,interval:0,state:"learning"};
  return{S:S0,D:D0,interval:intervalFor(S0,retention),state:"review"};
 }
 var D=nextDifficulty(card.D||5,g,w);
 var S;
 if(elapsed<1&&(st==="learning"||st==="relearning")){
  S=shortTermStability(card.S,g,w);
  if(g===1)return{S:S,D:D,interval:0,state:st};
  return{S:S,D:D,interval:intervalFor(S,retention),state:"review"};
 }
 var R=retrievability(card.S,elapsed);
 if(g===1){
  S=forgetStability(card.S,D,R,w);
  return{S:S,D:D,interval:0,state:"relearning"};
 }
 S=recallStability(card.S,D,R,g,w);
 return{S:S,D:D,interval:intervalFor(S,retention),state:"review"};
}
function seededFuzz(card,interval){
 if(interval<3)return interval;
 var h=2166136261,str=card.id+"|"+card.reps+"|"+interval;
 for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}
 var r=((h>>>0)%1000)/1000; /* 0..1 deterministic per card+review */
 var spread=Math.max(1,Math.round(interval*0.05));
 var delta=Math.round((r*2-1)*spread);
 return clampNum(interval+delta,1,MAX_INTERVAL,interval);
}
/* Due date: today + interval, weekend rolls to Mon-Wed least loaded. */
function dueDateFor(card,interval,fromKey){
 var s=state();
 var due=addDaysKey(fromKey,Math.max(1,interval));
 if(isWeekdayKey(due))return due;
 var monday=nextWeekdayKey(due);
 var best=monday,bestLoad=Infinity;
 for(var i=0;i<3;i++){
  var day=addDaysKey(monday,i);
  var load=s.cards.filter(function(c){
   return c.id!==card.id&&c.due===day&&c.state!=="suspended"}).length;
  if(load<bestLoad){bestLoad=load;best=day}
 }
 return best;
}


/* ---------- gated FSRS optimiser (pick 8) ----------
   Honest fitting: replay every card's review sequence under candidate
   weights, score pass/fail log-loss on reviews with elapsed>=1 day,
   fit on the first 80% (chronological), accept only if the held-out
   last 20% also improves. Bounded coordinate descent from the
   published defaults with L2 regularisation toward them; same-day
   weights (17,18) stay frozen because same-day repeats carry no
   retention signal. Applying never moves existing due dates. */
function optSequences(logs){
 var s=state(),known={};
 s.cards.forEach(function(c){known[c.id]=1});
 (s.tomb||[]).forEach(function(t){known[t.id]=1});
 var byCard={};
 (logs||[]).forEach(function(l){
  if(!l||!l.cardId||!known[l.cardId])return; /* orphan merge artefact */
  (byCard[l.cardId]=byCard[l.cardId]||[]).push(l);
 });
 return Object.keys(byCard).map(function(id){
  return byCard[id].slice().sort(function(a,b){
   return (a.at-b.at)||String(a.day).localeCompare(String(b.day))});
 }).filter(function(seq){
  /* partial/imported history: first observed log must be the first review */
  if(!seq.length||(seq[0].elapsed||0)!==0)return false;
  return seq.every(function(l){
   return /^\d{4}-\d{2}-\d{2}$/.test(l.day||"")});
 });
}
function replayPoints(logs,w,retention){
 var points=[];
 optSequences(logs).forEach(function(seq){
  var S=0,D=5,st="new",scoredDay={};
  seq.forEach(function(l){
   var g=Math.floor(clampNum(l.grade,1,4,3));
   var elapsed=clampNum(l.elapsed,0,36500,0);
   if(S>0&&elapsed>=1&&elapsed<=365&&!scoredDay[l.day]&&!l.hint&&!l.showText){
    scoredDay[l.day]=1; /* two-device same-day double-score guard */
    var R=Math.min(0.999,Math.max(0.001,retrievability(S,elapsed)));
    var y=g>1?1:0;
    points.push({at:l.at||0,y:y,p:R,cardId:l.cardId,
     loss:-(y*Math.log(R)+(1-y)*Math.log(1-R))});
   }
   var nxt=fsrsNext({state:st,S:S,D:D},g,elapsed,retention,w);
   S=nxt.S;D=nxt.D;st=nxt.state;
  });
 });
 points.sort(function(a,b){return a.at-b.at});
 return points;
}
function lossSplit(points){
 var n=points.length;
 if(!n)return{train:null,val:null,all:null,n:0,trainN:0,valN:0};
 var cut=Math.max(1,Math.floor(n*0.8));
 function mean(a){return a.length?
  a.reduce(function(t,p){return t+p.loss},0)/a.length:null}
 function brier(a){return a.length?
  a.reduce(function(t,p){return t+(p.p-p.y)*(p.p-p.y)},0)/a.length:null}
 return{train:mean(points.slice(0,cut)),val:mean(points.slice(cut)),
  all:mean(points),brierVal:brier(points.slice(cut)),
  n:n,trainN:cut,valN:n-cut};
}
function fitWeights(logs,retention){
 var basePoints=replayPoints(logs,W_DEFAULT,retention);
 var base=lossSplit(basePoints);
 var fails=basePoints.filter(function(p){return !p.y}).length;
 var distinct={};basePoints.forEach(function(p){distinct[p.cardId]=1});
 var spanDays=basePoints.length?
  (basePoints[basePoints.length-1].at-basePoints[0].at)/864e5:0;
 if(base.n<200||fails<20||base.n-fails<20||
  Object.keys(distinct).length<40||spanDays<21)
  return{ok:false,reason:"not-enough-signal",points:base.n,fails:fails};
 var lambda=1/Math.max(100,base.trainN);
 /* fit only the six identifiable weights at this n; freeze the rest
    (hint-contaminated, Easy-count, difficulty-path and same-day weights) */
 var fitIdx=[0,2,8,9,10,11];
 var priorScale={0:0.2,2:1.6,8:0.35,9:0.08,10:0.35,11:1.0};
 function objective(w){
  var ls=lossSplit(replayPoints(logs,w,retention));
  if(ls.train===null||!isFinite(ls.train))return Infinity;
  var reg=0;
  fitIdx.forEach(function(i){
   var d=(w[i]-W_DEFAULT[i])/priorScale[i];reg+=d*d;
  });
  return ls.train+lambda*reg;
 }
 var w=W_DEFAULT.slice(),best=objective(w);
 [0.5,0.35,0.25,0.18,0.12,0.08,0.05,0.03].forEach(function(scale){
  var improved=true,rounds=0;
  while(improved&&rounds<2){
   improved=false;rounds++;
   fitIdx.forEach(function(i){
    var step=Math.max(0.005,Math.abs(W_DEFAULT[i]))*scale;
    [1,-1].forEach(function(dir){
     var cand=w.slice();
     cand[i]=clampNum(cand[i]+dir*step,W_BOUNDS[i][0],W_BOUNDS[i][1],
      W_DEFAULT[i]);
     var o=objective(cand);
     if(o<best-1e-7){w=cand;best=o;improved=true}
    });
   });
  }
 });
 if(!validWeights(w))return{ok:false,reason:"invalid-weights",points:base.n};
 return{ok:true,weights:w,points:base.n,fails:fails,
  base:base,fitted:lossSplit(replayPoints(logs,w,retention))};
}
function workloadPreview(wBefore,wAfter){
 var s=state(),tk=todayKey();
 var active=s.cards.filter(function(c){
  return c.state!=="suspended"&&c.state!=="new"&&c.S>0});
 function summarise(w){
  /* representative stabilities: current S values were estimated under
     the old weights and often saturate the 180-day cap, which would
     hide the real interval change */
  var ivls=[1,3,7,21,60].map(function(S){
   var nxt=fsrsNext({state:"review",S:S,D:5},3,S,s.retention,w);
   return Math.max(1,nxt.interval||1);
  });
  var sorted=ivls.slice().sort(function(a,b){return a-b});
  var median=sorted[Math.floor(sorted.length/2)];
  var perCard=ivls.reduce(function(t,x){return t+7/x},0)/ivls.length;
  var perWeek=Math.min(175,perCard*Math.max(1,active.length));
  return{meanInterval:median,perWeek:perWeek,cards:active.length};
 }
 return{before:summarise(wBefore),after:summarise(wAfter)};
}
function optimiserStatus(){
 var s=state(),now=Date.now();
 var reviews=s.logs.length;
 var nextOptAt=s.fsrsLastOptAt?s.fsrsLastOptAt+OPT_MONTH_MS:0;
 return{reviews:reviews,unlocked:reviews>=OPT_MIN_REVIEWS,
  optimised:!!s.fsrs,fsrs:s.fsrs,lastOptAt:s.fsrsLastOptAt||0,
  nextOptAt:nextOptAt,
  canOptimise:reviews>=OPT_MIN_REVIEWS&&now>=nextOptAt};
}
function computeOptimisation(){
 var s=state(),st=optimiserStatus();
 if(!st.unlocked)
  return{ok:false,reason:"locked",reviews:st.reviews,
   message:"Locked until "+OPT_MIN_REVIEWS+" reviews — you have "+
    st.reviews+"."};
 if(!st.canOptimise)
  return{ok:false,reason:"monthly",reviews:st.reviews,
   message:"Scheduling was checked recently. Next check after "+
    keyOf(new Date(st.nextOptAt))+"."};
 /* monthly clock starts at the check, not only on apply: repeated
    checking until noise passes would be fishing */
 s.fsrsLastOptAt=Date.now();touch();save();
 var fit=fitWeights(s.logs,s.retention);
 if(!fit.ok)
  return{ok:false,reason:fit.reason,reviews:st.reviews,
   message:"Not enough clear pass/fail history yet to tune safely. "+
    "Keeping the current scheduling."};
 var current=lossSplit(replayPoints(s.logs,W,s.retention));
 var improves=fit.fitted.val!==null&&current.val!==null&&
  fit.fitted.val<current.val-0.003&&fit.fitted.all<current.all&&
  (fit.fitted.brierVal===null||current.brierVal===null||
   fit.fitted.brierVal<=current.brierVal+0.001);
 if(!improves)
  return{ok:false,reason:"no-improvement",reviews:st.reviews,
   message:"Checked your "+st.reviews+" review"+(st.reviews===1?"":"s")+" — the current "+
    "scheduling already fits you as well as a tuned version would. "+
    "Nothing changed."};
 return{ok:true,weights:fit.weights,reviews:st.reviews,stateKey:optStateKey(),
  points:fit.points,lossBefore:current.all,lossAfter:fit.fitted.all,
  valBefore:current.val,valAfter:fit.fitted.val,
  workload:workloadPreview(W,fit.weights),computedAt:Date.now()};
}
function optStateKey(){var s=state();return s.logs.length+"|"+(s.logs.length?s.logs[s.logs.length-1].id:"")+"|"+s.retention+"|"+W.join(",")}
function applyOptimisation(){
 if(!optPreview||!optPreview.ok)return false;
 var s=state(),st=optimiserStatus();
 if(!st.unlocked||Date.now()-optPreview.computedAt>3600e3||optPreview.stateKey!==optStateKey()){optPreview=null;optMsg="History changed since the preview — check again.";render();return false}
 s.fsrs={w:optPreview.weights.slice(),at:Date.now(),
  reviews:optPreview.reviews,lossBefore:optPreview.lossBefore,
  lossAfter:optPreview.lossAfter,valBefore:optPreview.valBefore,
  valAfter:optPreview.valAfter};
 s.fsrsAt=Date.now(); /* monthly clock already set at check time */
 optPreview=null;optMsg="";
 touch();save();syncWeights(s);render();
 toast("Scheduling tuned. Existing due dates did not move.");
 return true;
}
function revertOptimisation(){
 var s=state();
 s.fsrs=null;s.fsrsAt=Date.now(); /* tombstone: older tuned copy loses */
 optPreview=null;optMsg="";
 touch();save();syncWeights(s);render();
 toast("Back to the published default scheduling.");
 return true;
}
function renderOptimiser(){
 var st=optimiserStatus();
 var html='<div class="vd-opt"><h4>Scheduling optimiser</h4>';
 if(!st.unlocked){
  var pct=Math.min(100,Math.round(100*st.reviews/OPT_MIN_REVIEWS));
  html+="<p>Locked until "+OPT_MIN_REVIEWS+" reviews — you have "+
   st.reviews+" of "+OPT_MIN_REVIEWS+". Then it can tune how often "+
   "words return, using your own review history. Until then the "+
   "published defaults are safer than guessing.</p>"+
  '<div class="vd-bar" role="progressbar" aria-valuemin="0" '+
   'aria-valuemax="'+OPT_MIN_REVIEWS+'" aria-valuenow="'+
   Math.min(st.reviews,OPT_MIN_REVIEWS)+
   '" aria-label="Reviews toward optimiser unlock"><span style="width:'+
   pct+'%"></span></div>';
 }else if(st.optimised){
  html+="<p>Tuned on "+esc(keyOf(new Date(st.fsrs.at)))+" from "+
   st.fsrs.reviews+" review"+(st.fsrs.reviews===1?"":"s")+". Only future scheduling uses it — "+
   "existing due dates never move.</p>";
 }else{
  html+="<p>Unlocked with "+st.reviews+" review"+(st.reviews===1?"":"s")+". It checks "+
   "whether tuning beats the published defaults on reviews it did not "+
   "train on, shows a preview first, and changes nothing unless you apply.</p>";
 }
 if(optMsg)html+='<p role="status">'+esc(optMsg)+"</p>";
 if(optPreview&&optPreview.ok){
  var wl=optPreview.workload;
  html+='<div class="vd-opt-preview" role="status">'+
   "<p><b>Preview — nothing applied yet</b></p>"+
   "<p>Prediction error on held-out reviews (lower is better): "+
   optPreview.valBefore.toFixed(3)+" → "+optPreview.valAfter.toFixed(3)+"</p>"+
   "<p>Median interval after Got it: "+
   wl.before.meanInterval.toFixed(1)+" → "+
   wl.after.meanInterval.toFixed(1)+" days</p>"+
   "<p>Estimated reviews a week: "+wl.before.perWeek.toFixed(1)+" → "+
   wl.after.perWeek.toFixed(1)+"</p>"+
   "<p>Existing due dates will not move. Revert any time.</p>"+
   '<div class="actions">'+
   '<button class="btn primary" type="button" data-vd-opt="apply">Apply tuned scheduling</button>'+
   '<button class="btn" type="button" data-vd-opt="cancel">Cancel</button>'+
   "</div></div>";
 }else{
  html+='<div class="actions">';
  if(st.unlocked&&st.canOptimise)
   html+='<button class="btn" type="button" data-vd-opt="check"'+
    (optBusy?" disabled":"")+">"+
    (optBusy?"Checking…":"Check for better scheduling")+"</button>";
  else if(st.unlocked)
   html+="<span>Next check after "+
    esc(keyOf(new Date(st.nextOptAt)))+" (monthly at most).</span>";
  if(st.optimised)
   html+='<button class="btn" type="button" data-vd-opt="revert">Revert to defaults</button>';
  html+="</div>";
 }
 return html+"</div>";
}

/* ---------- card creation / intake ---------- */
var ROOT_WORDS={
 "학교":"학 = learn · 교 = school (학교, 학생)","학생":"학 = learn · 생 = life/person (학교, 학생)",
 "대학":"학 = learn (대학, 학생)","교사":"교 = teach (교사, 학교)","중학교":"학 = learn · 교 = school (중학교, 학교)",
 "방학":"학 = learn (방학, 학교)","입학":"학 = learn (입학, 학교)","유학":"학 = learn (유학, 대학)",
 "병원":"병 = illness (병원, 피부병)","약국":"약 = medicine (약국, 약)",
 "피부병":"병 = illness (피부병, 병원)","음악":"음 = sound (음악, 발음)","발음":"음 = sound (발음, 음악)",
 "녹음":"음 = sound (녹음, 음악)","음식":"식 = eat/food (음식, 식당)","식당":"식 = eat/food (식당, 음식)",
 "식사":"식 = eat/food (식사, 음식)","간식":"식 = eat/food (간식, 음식)","조식":"식 = eat/food (조식, 식사)",
 "후식":"식 = eat/food (후식, 식사)","야식":"식 = eat/food (야식, 식사)","급식":"식 = eat/food (급식, 식사)",
 "한국어":"국 = country · 어 = language (한국어, 영어)","영어":"어 = language (영어, 한국어)",
 "일본어":"어 = language (일본어, 한국어)","중국어":"어 = language (중국어, 한국어)",
 "외국어":"어 = language (외국어, 한국어)","언어":"어 = language (언어, 한국어)",
 "외국":"국 = country (외국, 한국)","한국":"국 = country (한국, 외국)",
 "외국인":"국 = country · 인 = person (외국인, 한국인)","한국인":"국 = country · 인 = person (한국인, 외국인)",
 "국민":"국 = country · 민 = people (국민, 시민)","시민":"민 = people (시민, 국민)",
 "주민":"민 = people (주민, 시민)","월요일":"월 = moon/month (월요일)",
 "작년":"년 = year (작년, 내년)","내년":"년 = year (내년, 작년)","시간":"시 = time · 간 = interval (시간, 시계)",
 "시계":"시 = time (시계, 시간)","기간":"간 = interval (기간, 시간)","구간":"간 = interval (구간, 기간)",
 "시장":"장 = place (시장, 운동장)","운동장":"동 = move · 장 = place (운동장, 운동)",
 "주차장":"차 = car · 장 = place (주차장, 자동차)","정류장":"장 = place (정류장, 시장)",
 "수영장":"수 = water · 장 = place (수영장, 수영)","도서관":"관 = hall (도서관, 영화관)",
 "영화관":"관 = hall (영화관, 도서관)","미술관":"관 = hall (미술관, 도서관)",
 "체육관":"관 = hall (체육관, 도서관)","박물관":"관 = hall (박물관, 도서관)",
 "사무실":"사무 = office work · 실 = room (사무실)","교실":"교 = school · 실 = room (교실, 학교)",
 "미용실":"실 = room (미용실, 사무실)","거실":"실 = room (거실, 사무실)",
 "화장실":"실 = room (화장실, 사무실)",
 "침실":"실 = room (침실, 거실)","전화":"전 = electricity · 화 = talk (전화, 대화)",
 "전화번호":"전 = electricity · 화 = talk (전화번호, 전화)","대화":"화 = talk (대화, 전화)",
 "통화":"화 = talk (통화, 전화)","운동":"동 = move (운동, 동물)","동물":"동 = move (동물, 운동)",
 "문화":"문 = culture/writing (문화, 문학)","질문":"문 = ask (질문, 문제)",
 "문제":"문 = ask/problem (문제, 질문)","문장":"문 = writing · 장 = chapter (문장)",
 "문학":"문 = writing · 학 = learn (문학, 문화)","선생님":"생 = life/person (선생님, 학생)",
 "회사":"사 = company (회사, 본사)","주말":"주 = week · 말 = end (주말)",
 "주인":"주 = owner (주인)","공원":"원 = garden (공원, 국립공원)","학원":"학 = learn (학원, 학교)",
 "국립공원":"국립 = national · 원 = garden (국립공원, 공원)","기분":"기분 = mood/feeling",
 "비행기":"기 = machine (비행기, 선풍기)","선풍기":"기 = machine (선풍기, 비행기)",
 "건조기":"기 = machine (건조기, 세탁기)","세탁기":"기 = machine (세탁기, 건조기)",
 "청소기":"기 = machine (청소기, 세탁기)","계산기":"기 = machine (계산기, 청소기)",
 "자동차":"차 = car (자동차, 기차)","기차":"차 = car (기차, 자동차)",
 "수영":"수 = water (수영, 수요일)","수요일":"수 = water (수요일, 수영)",
 "금요일":"금 = gold (금요일, 요금)","요금":"금 = money (요금, 상금)","상금":"금 = money (상금, 요금)",
 "현금":"금 = money (현금, 요금)","저금":"금 = money (저금, 현금)","동생":"동 = same · 생 = birth (동생, 생일)",
 "인생":"인 = person · 생 = life (인생, 학생)","연습생":"생 = life/person (연습생, 학생)",
 "졸업생":"생 = life/person (졸업생, 학생)","신입생":"생 = life/person (신입생, 학생)",
 "성인":"인 = person (성인, 외국인)","노인":"인 = person (노인, 성인)","애인":"인 = person (애인, 외국인)",
 "의사":"의 = medical · 사 = expert (의사)","간호사":"간호 = nursing · 사 = person (간호사)",
 "본사":"본 = main · 사 = company (본사, 회사)","공사":"공사 = construction work","인사":"인사 = greeting",
 "생일":"생 = life/birth (생일, 학생)","이동":"동 = move (이동, 운동)","활동":"동 = move (활동, 운동)",
 "열리다":"열리다 = passive of 열다 (to open)","열렸어요":"열리다 = passive of 열다 (to open)",
 "열려요":"열리다 = passive of 열다 (to open)","닫히다":"닫히다 = passive of 닫다 (to close)",
 "닫혔어요":"닫히다 = passive of 닫다 (to close)","보이다":"보이다 = passive of 보다 (to see)",
 "들리다":"들리다 = passive of 듣다 (to hear)","잡히다":"잡히다 = passive of 잡다 (to catch)",
 "먹히다":"먹히다 = passive of 먹다 (to eat)","읽히다":"읽히다 = passive of 읽다 (to read)",
 "쓰이다":"쓰이다 = passive of 쓰다 (to use/write)","놓이다":"놓이다 = passive of 놓다 (to place)",
 "쌓이다":"쌓이다 = passive of 쌓다 (to pile)","팔리다":"팔리다 = passive of 팔다 (to sell)",
 "약속":"약속하다 = to promise / make plans (약속을 지키다, 약속이 있다)",
 "편의점":"점 = shop (편의점, 서점)","서점":"점 = shop (서점, 편의점)",
 "회의":"회의하다 = to hold a meeting (회의가 있다)",
 "건강":"건강하다 = to be healthy (건강이 중요하다)",
  "소원":"원 = wish (소원, 원하다)","부모님":"부모 = parents · 님 = polite (부모님, 선생님)",
 "숙소":"숙 = stay overnight · 소 = place (숙소, 장소)",
  "사진":"사 = copy · 진 = true image (사진)","우산":"우 = rain · 산 = umbrella (우산, 양산)",
 "양산":"양 = sun · 산 = umbrella (양산, 우산)",
 "횡단보도":"횡단 = crossing · 보도 = walkway (횡단보도, 건너다)",
 "햇빛":"햇 = sun · 빛 = light (햇빛, 빛)",
 "시차":"시 = time · 차 = difference (시차, 시간)",
 "재료":"재 = material · 료 = stuff (재료, 자료)","장바구니":"장 = market · 바구니 = basket (장바구니, 시장)",
 "세수하다":"세 = wash · 수 = hand (세수하다)","낮잠":"낮 = daytime · 잠 = sleep (낮잠, 자다)",
 "장갑":"장 = palm · 갑 = cover (장갑)","고향":"고 = old/home · 향 = village (고향)",
 "거짓말":"거짓 = false · 말 = words (거짓말, 말하다)","남자친구":"남자 = man · 친구 = friend (남자친구, 여자친구)",
 "여자친구":"여자 = woman · 친구 = friend (여자친구, 남자친구)",
 "할머니":"할머니 = grandmother (할아버지)","시험":"시 = test · 험 = examine (시험, 시험하다)",
 "비밀":"비 = secret · 밀 = close (비밀, 비밀이 있다)","질투":"질 = envy · 투 = jealousy (질투하다)",
 "지갑":"지 = paper · 갑 = case (지갑)","농구":"농 = basket · 구 = ball (농구, 축구)",
 "축구":"축 = kick · 구 = ball (축구, 농구)","야구":"야 = field · 구 = ball (야구, 축구)",
 "결승":"결 = decide · 승 = win (결승, 우승)","빵집":"빵 = bread · 집 = house/shop (빵집, 집)",
 "독서":"독 = read · 서 = book (독서)","삼각김밥":"삼각 = triangle · 김밥 = gimbap (삼각김밥, 김밥)",
 "유제품":"유 = milk · 제품 = product (유제품, 우유)","신호등":"신호 = signal · 등 = lamp (신호등, 신호)",
 "주유소":"주유 = refuel · 소 = place (주유소, 장소)","계좌이체":"계좌 = account · 이체 = transfer (계좌이체, 계좌)",
 "잔돈":"잔 = remaining · 돈 = money (잔돈, 돈)","젓가락":"젓 = chopsticks · 가락 = stick (젓가락, 숟가락)",
 "사계절":"사 = four · 계절 = season (사계절, 계절)","계절":"계절 = season (계절, 사계절)",
 "글자":"글 = writing · 자 = character (글자, 글)", "예약":"예 = beforehand · 약 = promise (예약하다, 약속)","선약":"선 = before · 약 = promise (선약, 약속)",
 "처방전":"처방 = prescription · 전 = slip (처방전)","재질":"재 = material · 질 = quality (재질, 재료)",
 "피부":"피 = skin · 부 = skin (피부, 피부병)","정기적":"정 = fixed · 기 = period (정기적으로)",
 "이직":"이 = move · 직 = job (이직하다, 직장)","직장":"직 = job · 장 = place (직장, 시장)",
 "당첨":"당첨되다 = to win / be drawn",
 "한국 사람":"한국 = Korea · 사람 = person (한국 사람, 외국인)",
 "일본 사람":"일본 = Japan · 사람 = person (일본 사람, 외국인)",
 "바닷가":"바다 = sea · 가 = edge (바닷가, 바다)","목걸이":"목 = neck · 걸이 = hanger (목걸이, 목)",
 "손수건":"손 = hand · 수건 = towel (손수건, 수건)","정사각형":"정 = regular · 사각 = four corners · 형 = shape (정사각형)",
 "청소":"청 = clean · 소 = sweep (청소하다)","창문":"창 = window · 문 = door (창문, 문)",
 "관객":"관 = watch · 객 = guest (관객, 관광객)","수줍음":"수줍다 = to be shy (수줍음이 많다)",
 "존댓말":"존대 = respect · 말 = words (존댓말, 반말)","문화차이":"문화 = culture · 차이 = difference (문화차이)",
 "추억":"추 = recall · 억 = remember (추억, 기억)","서점":"점 = shop (서점, 편의점)",
 "계단":"계 = steps · 단 = level (계단, 단계)","관광객":"관광 = sightseeing · 객 = guest (관광객, 관객)",
 "표현":"표 = express · 현 = appear (표현하다)","빈자리":"빈 = empty · 자리 = seat (빈자리, 자리)",
 "환기":"환 = exchange · 기 = air (환기하다)","미신":"미 = delude · 신 = believe (미신)",
 "엽서":"엽 = leaf · 서 = writing (엽서)","소풍":"소풍 = outing / picnic",
 "도시락":"도시락 = packed lunch (도시락을 싸다)","설날":"설 = New Year · 날 = day (설날, 명절)",
 "세뱃돈":"세배 = New Year bow · 돈 = money (세뱃돈)","해산물":"해 = sea · 산물 = product (해산물)",
 "미역국":"미역 = seaweed · 국 = soup (미역국, 국)","고춧가루":"고추 = chili · 가루 = powder (고춧가루)",
 "양념":"양념 = seasoning (양념하다)","미술관":"미술 = art · 관 = hall (미술관, 영화관)",
 "화가":"화 = picture · 가 = person (화가)","등산":"등 = climb · 산 = mountain (등산하다)",
 "입장료":"입장 = entry · 료 = fee (입장료)","출구":"출 = exit · 구 = mouth (출구, 입구)",
 "입구":"입 = enter · 구 = mouth (입구, 출구)","표지판":"표지 = sign · 판 = board (표지판)",
 "목적지":"목적 = purpose · 지 = place (목적지, 목적)","기찻길":"기차 = train · 길 = road (기찻길, 기차)",
 "북한":"북 = north · 한 = Korea (북한, 한국)","남한":"남 = south · 한 = Korea (남한, 한국)",
 "화장품":"화장 = makeup · 품 = goods (화장품, 화장실)","공휴일":"공 = public · 휴일 = holiday (공휴일, 휴일)",
 "휴일":"휴 = rest · 일 = day (휴일, 주말)","장식":"장식하다 = to decorate",
 "조명":"조 = shine · 명 = bright (조명)","냉장고":"냉장 = refrigeration · 고 = storehouse (냉장고)",
 "냉동실":"냉동 = freezing · 실 = room (냉동실, 냉장고)","계란후라이":"계란 = egg · 후라이 = fry (계란후라이)",
 "출근":"출 = go out · 근 = work (출근하다, 퇴근)","퇴근":"퇴 = withdraw · 근 = work (퇴근하다, 출근)",
 "자기 소개":"자기 = oneself · 소개 = introduction (자기 소개, 소개하다)",
 "가구":"가 = house · 구 = tool (가구)",
 "수제":"수 = hand · 제 = make (수제)",
 "맥주":"맥 = wheat · 주 = alcohol (맥주, 소주)","소주":"소 = burn · 주 = alcohol (소주, 맥주)",
 "배우다":"배우다 = to learn (한국어를 배우다)","가르치다":"가르치다 = to teach (한국어를 가르치다)",
 "좋아하다":"좋다 = to be good → 좋아하다 = to like","싫어하다":"싫다 = to dislike → 싫어하다",
 "미안하다":"미안하다 = to be sorry",
 "배우지 못했어요":"배우다 = to learn · -지 못하다 = cannot",
 "배우지 못하다":"배우다 = to learn · -지 못하다 = cannot",
 "배우지 못해요":"배우다 = to learn · -지 못하다 = cannot"};
/* No suffix guessing: 기관/습관/방식/지식/성실 would all lie.
   Exact curated compounds only — blank beats misleading. */
var ROOT_SUFFIX=[];
function legacyRootFor(ko){
 var found=[];
 String(ko||"").split("").forEach(function(ch){
  if(ROOT_MAP[ch]&&found.indexOf(ROOT_MAP[ch])<0)found.push(ROOT_MAP[ch])});
 return found.slice(0,3).join(" · ");
}
function rootForToken(tok){
 tok=String(tok||"").replace(/[.!?]+$/,"");
 if(ROOT_WORDS[tok])return ROOT_WORDS[tok];
 tok=tok.replace(/(에서|으로|한테|에게|이랑|부터|까지|을|를|에|이|가|은|는|도|만|로|랑|와|과|의)$/,"");
 if(ROOT_WORDS[tok])return ROOT_WORDS[tok];
 var stem=tok.replace(/(하다|되다|시키다)$/,"");
 if(stem!==tok&&ROOT_WORDS[stem])return ROOT_WORDS[stem];
 for(var i=0;i<ROOT_SUFFIX.length;i++){
  var r=ROOT_SUFFIX[i];
  if(tok.length>=2&&r[0].test(tok)&&r[2].indexOf(tok)<0)return r[1];
 }
 return "";
}
function rootFor(ko){
 var whole=String(ko||"").trim().replace(/[.!?]+$/,"");
 if(ROOT_WORDS[whole]&&ROOT_WORDS[whole].indexOf(whole+" = ")!==0)
  return ROOT_WORDS[whole];
 var found=[];
 String(ko||"").trim().split(/\s+/).forEach(function(tok){
  var r=rootForToken(tok);
  if(r&&r.indexOf(whole+" = ")!==0&&found.indexOf(r)<0)found.push(r)});
 return found.slice(0,2).join(" · ");
}
function hasBatchim(ch){
 var code=String(ch||"").charCodeAt(0);
 return code>=0xac00&&code<=0xd7a3&&(code-0xac00)%28!==0;
}
var PARTICLE_FRAMES={"약속":"약속 + 이/가","회의":"회의 + 이/가","건강":"건강 + 이/가",
 "환경":"환경 + 이/가","소원":"소원 + 이/가","편의점":"편의점 + 에","학교":"학교 + 에",
 "집":"집 + 에","시장":"시장 + 에","병원":"병원 + 에","약국":"약국 + 에",
 "영화":"영화 + 을/를","사진":"사진 + 을/를","음식":"음식 + 을/를","책":"책 + 을/를",
 "한국어":"한국어 + 을/를","영어":"영어 + 을/를","음악":"음악 + 을/를","노래":"노래 + 을/를",
 "시험":"시험 + 을/를","숙제":"숙제 + 을/를","질문":"질문 + 을/를","대답":"대답 + 을/를",
 "친구":"친구 + 이랑/랑","부모님":"부모님 + 이랑/랑","선생님":"선생님 + 이/가",
 "날씨":"날씨 + 이/가","기분":"기분 + 이/가","시간":"시간 + 이/가","돈":"돈 + 이/가",
 "좋아하다":"을/를 좋아하다","싫어하다":"을/를 싫어하다","미안하다":"한테 미안하다",
 "궁금하다":"이/가 궁금하다","편하다":"이/가 편하다",
 "쌀쌀하다":"이/가 쌀쌀하다","따뜻하다":"이/가 따뜻하다","필요하다":"이/가 필요하다",
 "중요하다":"이/가 중요하다","유명하다":"이/가 유명하다","친절하다":"이/가 친절하다",
 "복잡하다":"이/가 복잡하다","간단하다":"이/가 간단하다","이상하다":"이/가 이상하다",
 "배우다":"을/를 배우다","배우지 못했어요":"을/를 배우지 못하다",
 "배우지 못하다":"을/를 배우지 못하다","배우지 못해요":"을/를 배우지 못하다","가르치다":"을/를 가르치다","먹다":"을/를 먹다",
 "마시다":"을/를 마시다","읽다":"을/를 읽다","쓰다":"을/를 쓰다","보다":"을/를 보다",
 "듣다":"을/를 듣다","사다":"을/를 사다","팔다":"을/를 팔다","만들다":"을/를 만들다",
 "주문하다":"을/를 주문하다","공부하다":"을/를 공부하다","운동하다":"을/를 운동하다",
 "전화하다":"한테 전화하다","확인하다":"을/를 확인하다","계산하다":"을/를 계산하다",
 "예약하다":"을/를 예약하다","등록하다":"을/를 등록하다","판단하다":"을/를 판단하다",
 "의심하다":"을/를 의심하다","존중하다":"을/를 존중하다","결혼하다":"이랑 결혼하다",
 "통화하다":"이랑 통화하다","청소하다":"을/를 청소하다",
 "정리하다":"을/를 정리하다","발음하다":"을/를 발음하다","표현하다":"을/를 표현하다",
 "고민하다":"을/를 고민하다","수확하다":"을/를 수확하다","포기하다":"을/를 포기하다",
 "시작하다":"을/를 시작하다","준비하다":"을/를 준비하다","기억하다":"을/를 기억하다",
 "생각하다":"을/를 생각하다","말하다":"을/를 말하다","일하다":"에서 일하다",
 "가다":"에 가다","오다":"에 오다","있다":"이/가 있다","없다":"이/가 없다",
 "되다":"이/가 되다","이다":"이/가 아니다","아니다":"이/가 아니다",
 "같이":"이랑 같이","함께":"이랑 함께","배려하다":"을/를 배려하다",
 "질투하다":"을/를 질투하다","조심하다":"을/를 조심하다"};
function particleFor(ko,en){
 ko=String(ko||"").trim();
 var fix=senseFix(ko);
 if(fix&&fix.particle)return fix.particle;
 if(PARTICLE_FRAMES[ko])return PARTICLE_FRAMES[ko];
 if(!/\s/.test(ko)){
  var fb=particleFrameFallback(ko,en);
  if(fb)return fb;
 }
 /* chunk already carrying its particle: 관심이 있다, 약속을 지키다 */
 var parts=ko.replace(/[.!?]+$/,"").split(/\s+/);
 if(!parts.length||!parts[0])return "";
 var first=parts[0];
 var m=/(에서|으로|한테|에게|이랑|부터|까지|처럼|보다|을|를|에|이|가|은|는|도|만|로|랑|와|과|의)$/.exec(first);
 if(!m||first.length<=m[1].length)return "";
 var stem=first.slice(0,first.length-m[1].length),p=m[1];
 var batchim=hasBatchim(stem.charAt(stem.length-1));
 if(p==="을"&&!batchim)return "";
 if(p==="를"&&batchim)return "";
 if(p==="이"&&!batchim)return "";
 if(p==="가"&&batchim)return "";
 if(p==="은"&&!batchim)return "";
 if(p==="는"&&batchim)return "";
 if(p==="으로"&&!batchim)return "";
 if(p==="로"&&batchim&&stem.charAt(stem.length-1)!=="ㄹ")return "";
 if(p==="과"&&!batchim)return "";
 if(p==="와"&&batchim)return "";
 if(p==="이랑"&&!batchim)return "";
 if(p==="랑"&&batchim)return "";
 if(parts.length===1){
  /* A lexicalised single word (회의, 최근에, 고양이) is not a particle
     frame. Only a known noun + place/direction particle is. */
  if(["에","에서","으로","한테","에게","까지","부터"].indexOf(p)<0)return "";
  if(glossIndex()[normKo(first)])return "";
  if(!glossIndex()[normKo(stem)]||/적$/.test(stem))return "";
  return stem+" + "+p;
 }
 /* Chunk headword already shows its particle (살이 찌다, 관심이 있다):
    blank beats repeating the concrete first token. */
 return "";
}
function particleFrameFallback(ko,en){
 ko=String(ko||"").trim();en=String(en||"").toLowerCase();
 if(/\s/.test(ko))return "";
 /* 하다/다 verbs: object frames only from curated PARTICLE_FRAMES
    (산책하다/도착하다 would lie). Subject pattern for be-adjectives. */
 if(/하다$/.test(ko)&&/^to be\b/.test(en))return "이/가 "+ko;
 if(/되다$/.test(ko))return "이/가 "+ko;
 if(/다$/.test(ko)&&/^to be\b/.test(en))return "이/가 "+ko;
 return "";
}
function legacyParticleFor(ko){
 var parts=String(ko||"").trim().split(/\s+/);
 if(parts.length<2)return "";
 var first=parts[0];
 var m=/(을|를|에|에서|한테|에게|랑|이랑|와|과|으로|로|도|만|부터|까지)$/.exec(first);
 return m?first+" ("+m[1]+")":"";
}
function isGeneratedParticle(particle,ko){
 particle=String(particle||"").trim();
 if(!particle)return false;
 if(particle===legacyParticleFor(ko))return true;
 if(particle===particleFor(ko,""))return true;
 var m=/^(\S+) \((에서|으로|한테|에게|이랑|부터|까지|처럼|보다|을|를|에|이|가|은|는|도|만|로|랑|와|과|의)\)$/.exec(particle);
 if(m)return true;
 if(/^(을\/를|이\/가|은\/는|이랑\/랑|랑\/이랑|한테|에게|에서|에|이랑|랑) /.test(particle)||
    particle.indexOf(" + ")>0)
  return particle===particleFor(ko,"");
 /* Concrete noun + rest (날씨가 쌀쌀하다, 부모님이랑 가다/같이): the
    noun came from an example — regenerate as the general pattern. */
 var cm=/^(\S+?)(에서|으로|한테|에게|이랑|부터|까지|처럼|보다|을|를|에|이|가|은|는|도|만|로|랑|와|과|의) \S/.exec(particle);
 return !!cm&&cm[1]!==String(ko||"").trim();
}
var LEGACY_TAUTOLOGY={"편하다":"편하다 = to be comfortable",
 "궁금하다":"궁금하다 = to be curious","피곤하다":"피곤하다 = to be tired",
 "평생":"평생 = whole life (평생, 인생)","미안하다":"미안하다 = to be sorry",
 "할머니":"할머니 = grandmother (할아버지)","계절":"계절 = season (계절, 사계절)",
 "당첨되다":"당첨되다 = to win / be drawn","인사":"인사 = greeting",
 "공사":"공사 = construction work","소풍":"소풍 = outing / picnic",
 "도시락":"도시락 = packed lunch (도시락을 싸다)","양념":"양념 = seasoning (양념하다)",
 "배우다":"배우다 = to learn (한국어를 배우다)",
 "가르치다":"가르치다 = to teach (한국어를 가르치다)",
 "건강하다":"건강하다 = to be healthy (건강이 중요하다)","기분":"기분 = mood/feeling"};
function isGeneratedRoot(root,ko){
 root=String(root||"").trim();
 if(!root)return false;
 if(LEGACY_TAUTOLOGY[String(ko||"").trim()]===root)return true;
 if(root===rootFor(ko))return true;
 if(root===legacyRootFor(ko))return true;
 var vals=Object.keys(ROOT_MAP).map(function(k){return ROOT_MAP[k]})
  .concat(Object.keys(ROOT_WORDS).map(function(k){return ROOT_WORDS[k]}));
 if(root.split(" · ").every(function(x){return vals.indexOf(x)>=0}))return true;
 /* old generated style "약 = medicine · 국 = country (…)" — a
    single-syllable gloss chain. Custom notes in other words stay. */
 return /^[가-힣] = /.test(root);
}
/* A whole-sentence headword (학생은 중국어를 배우지 못했어요.) becomes its
   target chunk (배우지 못했어요 = couldn't learn) with the sentence kept
   as the example. Scheduling/id/logs untouched; user edits protected.
   No gloss for the target -> keep the sentence, flag needs-simplify. */
function repairSentenceCard(c,can){
 var ko=String(c.ko||"").trim();
 var toks=ko.replace(/[.!?]+$/,"").split(/\s+/).filter(Boolean);
 if(toks.length<3)return;
 if(!/[.!?]$/.test(ko)&&!/요$/.test(ko))return;
 if(can&&!can("ko"))return;
 var pred=toks[toks.length-1];
 var prev=toks[toks.length-2]||"";
 var target=pred;
 if(/^(못했어요|못해요|수|싶어요|싶다|있어요|없어요|됐어요|해요|했어요)$/.test(pred)&&
    prev&&!/^(은|는|이|가|을|를|에|에서)$/.test(prev.slice(-1)))
  target=prev+" "+pred;
 else if(/지$/.test(prev)&&/^(못했어요|못해요|말아요|마세요)$/.test(pred))
  target=prev+" "+pred;
 var gloss=lookupGloss(target)||lookupGloss(pred);
 var obj=toks.slice(0,toks.length-(target===pred?1:2))
  .filter(function(t){return /(을|를)$/.test(t)}).pop()||"";
 if(!c.ex||normKo(c.ex)===normKo(ko)){
  if(!can||can("ex"))c.ex=ko;
 }
 if(gloss&&target!==ko){
  c.ko=target;
  if(!can||can("en"))c.en=gloss;
  if(!can||can("particle"))c.particle=particleFor(target,gloss);
  if(!can||can("root"))c.root=rootFor(target);
  c.tags=(c.tags||[]).filter(function(t){return t!=="needs-simplify"});
 }else{
  if((c.tags||[]).indexOf("needs-simplify")<0)
   c.tags=(c.tags||[]).concat(["needs-simplify"]);
  if(!can||can("particle"))c.particle=particleFor(pred,"");
  if(!can||can("root"))c.root=rootFor(pred);
 }
}
function repairCardFields(c){
 if(!c||!c.ko)return false;
 var before=JSON.stringify([c.en,c.ex,c.exEn,c.root,c.particle,c.examples,c.tags]);
 var edited=c.editedFields||[];
 function can(f){return edited.indexOf(f)<0}
 if(can("en")){
  var en=cleanMeaning(c.en,c.ko);
  if(en)c.en=en;
  else if(cleanExampleMeaning(c.exEn)){
   c.en="in this sentence: "+cleanExampleMeaning(c.exEn).replace(/\.+$/,"");
   if((c.tags||[]).indexOf("needs-simplify")<0)c.tags=(c.tags||[]).concat(["needs-simplify"]);
  }else{
   c.en="meaning needs checking in Edit";
   if((c.tags||[]).indexOf("needs-simplify")<0)c.tags=(c.tags||[]).concat(["needs-simplify"]);
  }
 }
 if(can("ex")){
  c.ex=String(c.ex||"").trim();
  if(/_{2,}|□|○/.test(c.ex))c.ex=c.ex.replace(/_{2,}|□|○/g,c.ko);
  if(c.ko==="시간이 걸리다"&&c.ex==="집까지 한 시간 걸려요.")
   c.ex="집까지 가는 데 시간이 걸려요.";
 }
 if(can("exEn"))c.exEn=cleanExampleMeaning(c.exEn);
 repairSentenceCard(c,can);
 if(can("ex")&&can("exEn")&&(!c.ex||!c.exEn)&&
    ["manual","import"].indexOf(c.src)<0){
  glossIndex();
  var poolEx=_exampleIndex&&_exampleIndex[normKo(c.ko)];
  if(poolEx){if(!c.ex)c.ex=poolEx.ex;if(!c.exEn&&c.ex===poolEx.ex)c.exEn=poolEx.exEn}
 }
 if(!c.ex&&can("exEn"))c.exEn="";
 (c.examples||[]).forEach(function(e){
  e.en=cleanExampleMeaning(e.en);
  if(/_{2,}|□|○/.test(e.ko))e.ko=e.ko.replace(/_{2,}|□|○/g,c.ko);
 });
 if(can("en")&&glossFix(c.ko)&&["manual","import"].indexOf(c.src)<0)
  c.en=glossFix(c.ko);
 var fix=senseFix(c.ko);
 if(fix){
  if(can("en")&&["manual","import"].indexOf(c.src)<0)c.en=cleanGloss(fix.en);
  if(can("ex")&&can("exEn")&&(!c.ex||!c.exEn)){c.ex=fix.ex;c.exEn=fix.exEn}
 }
 if(c.particle&&isGeneratedParticle(c.particle,c.ko)&&
    String(c.particle).trim()!==particleFor(c.ko,c.en)){
  c.particle=particleFor(c.ko,c.en);
  c.editedFields=(c.editedFields||[]).filter(function(f){return f!=="particle"});
 }
 if((can("root")||LEGACY_TAUTOLOGY[String(c.ko||"").trim()]===String(c.root||"").trim())&&
    (isGeneratedRoot(c.root,c.ko)||!c.root)){
  c.root=rootFor(c.ko);
  if(LEGACY_TAUTOLOGY[String(c.ko||"").trim()])
   c.editedFields=(c.editedFields||[]).filter(function(f){return f!=="root"});
 }
 if(can("particle")&&(isGeneratedParticle(c.particle,c.ko)||!c.particle))
  c.particle=particleFor(c.ko,c.en);
 if(/\s/.test(c.ko)&&/[.!?]$/.test(c.ko)&&(c.tags||[]).indexOf("needs-simplify")<0)
  c.tags=(c.tags||[]).concat(["needs-simplify"]);
 return before!==JSON.stringify([c.en,c.ex,c.exEn,c.root,c.particle,c.examples,c.tags]);
}
function registerFor(ko){
 if(/니다[.!?]?$/.test(ko))return "formal";
 if(/요[.!?]?$/.test(ko))return "polite";
 return "";
}
function politeFor(ko){
 try{
  var words=window.__anki&&window.__anki.words;
  if(words){var w=words.find(function(x){return x.ko===ko});
   if(w&&w.alias&&w.alias[0]&&/[가-힣]/.test(w.alias[0]))return w.alias[0]}
 }catch(e){}
 return "";
}
function makeCard(cand){
 var now=Date.now();
 return{id:uid("vd"),ko:String(cand.ko).slice(0,120),en:cleanGloss(cand.en).slice(0,240),ex:String(cand.ex||"").slice(0,240),exEn:String(cand.exEn||"").slice(0,240),rev:1,
  src:cand.src||"manual",tags:cand.tags||[],
  root:cand.root!==undefined?cand.root:rootFor(cand.ko),
  particle:cand.particle!==undefined?cand.particle:particleFor(cand.ko),
  register:cand.register||registerFor(cand.ko),
  irregular:cand.irregular||IRREGULAR[cand.ko]||"",
  polite:cand.polite||politeFor(cand.ko),pos:cand.pos||"",
  editedFields:cand.editedFields||[],level:cand.level==="B1"?"B1":"A2",state:"new",S:0,D:5,due:"",last:"",
  reps:0,lapses:0,mod:0,buried:"",suspendedUntil:"",examples:[],
  createdAt:now,updatedAt:now};
}
function findCardByKo(ko){
 var k=normKo(ko);
 return state().cards.find(function(c){return normKo(c.ko)===k})||null;
}
function koTokens(x){return String(x||"").trim().split(/\s+/).map(normKo).filter(Boolean)}
/* Near-duplicate guard: a mistakes chunk that is the predicate suffix
   of an existing sentence headword (or whose example IS that headword)
   is already covered — never offer/add it again, never touch the
   graded card. Single words and deliberate sources stay offered. */
function coveringCard(cand,cards){
 var ct=koTokens(cand&&cand.ko);
 if(ct.length<2)return null;
 return (cards||state().cards).find(function(c){
  if(c.level==="B1"&&!b1Open())return false;
  var ht=koTokens(c.ko);
  if(ht.length<=ct.length)return false;
  if(cand.ex&&normKo(cand.ex)===normKo(c.ko))return true;
  if(cand.src!=="mistakes")return false;
  if(!(ht.length>=3||/[.!?]$/.test(String(c.ko).trim())))return false;
  return ct.every(function(t,i){return ht[ht.length-ct.length+i]===t});
 })||null;
}
/* Add one candidate; duplicate word merges its example instead. */
function addCandidate(cand,quiet){
 var s=state();
 if(!cand||!cand.ko)return{ok:false,reason:"empty"};
 if(cand.level==="B1"&&!b1Open())return{ok:false,reason:"b1-hidden"};
 cand=cleanCandidate(Object.assign({},cand));
 if(!cand){
  if(!quiet)toast("That meaning looks like a prompt or placeholder — write the actual meaning.");
  return{ok:false,reason:"meaning"}}
 var existing=findCardByKo(cand.ko);
 if(!existing){
  var covered=coveringCard(cand);
  if(covered){
   if(!quiet)toast("Already covered by "+covered.ko+" in 단어.");
   return{ok:true,merged:true,covered:true,card:covered};
  }
 }
 if(existing){
  var added=false;
  if(cand.ex&&existing.ex!==cand.ex&&existing.examples.length<6&&
   !existing.examples.some(function(e){return e.ko===cand.ex})){
   existing.examples.push({ko:cand.ex,en:cleanExampleMeaning(cand.exEn),src:cand.src||""});
   existing.updatedAt=Date.now();existing.rev=(existing.rev||0)+1;added=true;touch();save();
  }
  if(!quiet)toast(added?"Already in 단어 — added this example.":
   "Already in 단어.");
  return{ok:true,merged:true,card:existing};
 }
 var card=makeCard(cand);
 s.tomb=(s.tomb||[]).filter(function(t){
  return !(t.ko&&normKo(t.ko)===normKo(card.ko))});
 s.cards.push(card);touch();save();
 invalidateSearchCache();
 if(!quiet)toast("Added to 단어: "+ensurePeriod(card.ko)+" It joins the new-word queue (up to 5 new each weekday), so it may not appear today.");
 return{ok:true,card:card};
}
function exampleFor(ko,sentences){
 for(var i=0;i<sentences.length;i++){
  var s=sentences[i];
  if(s&&s.ko&&s.ko.indexOf(ko)>=0)return{ex:s.ko,exEn:s.en||""};
 }
 return{ex:"",exEn:""};
}
/* Words graded in the first live session then lost to the pre-fix
   overwrite, with no snapshot to restore from. They re-enter intake
   as NEW cards (reps 0, no invented grades) near the front for an
   existing learner; a fresh learner keeps the normal order. Deleted
   words (tombstone with ko) never re-enter. */
var REQUEUE=[
 {ko:"회의",en:"meeting",ex:"회의가 세 시에 있어요.",exEn:"The meeting is at three."},
 {ko:"건강",en:"health",ex:"건강이 제일 중요해요.",exEn:"Health is the most important thing."},
 {ko:"환경",en:"environment",ex:"환경이 깨끗해요.",exEn:"The environment is clean."}];
function candidates(){
 var s=state(),p=prog()||{},out=[],seen={};
 s.cards.forEach(function(c){seen[normKo(c.ko)]=1});
 (s.tomb||[]).forEach(function(t){if(t.ko)seen[normKo(t.ko)]=1});
 function push(cand,prio){
  cand=cleanCandidate(cand);
  if(!cand||cand.ko.length>60)return;
  if(cand.level==="B1"&&!b1Open())return;
  var k=normKo(cand.ko);
  if(seen[k])return;
  if(coveringCard(cand,s.cards))return; /* not seen: deliberate source may still offer it */
  seen[k]=1;
  cand._prio=prio;out.push(cand);
 }
 /* 1. mistakes: short chunks, or the correct answer with its sentence */
 try{(p.miss||[]).slice().sort(function(a,b){
   return ((b.n||1)-(a.n||1))||String(a.k||"").localeCompare(String(b.k||""))})
  .forEach(function(m){
   if(!m||!m.ko)return;
   var ans=String(m.ans||"").trim();
   var filled=String(m.ko).replace(/_{2,}|□|○/g,ans);
   var particleOnly=/^(에|에서|을|를|이|가|은|는|도|만|로|으로|한테|에게|랑|이랑|와|과|부터|까지|의|보다|처럼)$/.test(ans);
   if(ans&&ans.length<=14&&filled!==m.ko){
    var frame=filled,idx=filled.indexOf(ans);
    if(particleOnly&&idx>0){
     var before=filled.slice(0,idx).trim().split(/\s+/).pop()||"";
     frame=(before+ans).replace(/[.!?]+$/,"");
    }
    var exEn=cleanExampleMeaning(m.en||m.note||"");
    var gloss=particleOnly?lookupGloss(frame):
     (cleanMeaning(m.targetEn||m.wordEn||"",ans)||lookupGloss(ans));
    if(!gloss&&exEn)gloss="in this sentence: "+exEn.replace(/\.+$/,"");
    push({ko:particleOnly?frame:ans,en:gloss,
     ex:filled,exEn:exEn,src:"mistakes",
     tags:gloss.indexOf("in this sentence:")===0?["mistakes","needs-simplify"]:["mistakes"]},1);
   }else if(ans&&ans.length<=20&&filled.indexOf(ans)>=0){
    var exEn2=cleanExampleMeaning(m.en||m.note||"");
    var gloss2=cleanMeaning(m.targetEn||m.wordEn||"",ans)||lookupGloss(ans);
    if(!gloss2&&exEn2)gloss2="in this sentence: "+exEn2.replace(/\.+$/,"");
    push({ko:ans,en:gloss2,
     ex:filled,exEn:exEn2,src:"mistakes",
     tags:gloss2.indexOf("in this sentence:")===0?["mistakes","needs-simplify"]:["mistakes"]},1);
   }
  })}catch(e){}
 /* 2. captures (learning/saved first, then inbox) + saved phrases */
 try{
  var caps=(meta().plus&&meta().plus.captures)||[];
  caps.slice().sort(function(a,b){
   var rank={learning:0,saved:1,inbox:2};
   return ((rank[a.status]||2)-(rank[b.status]||2))||
    ((a.at||0)-(b.at||0))||String(a.id||a.ko).localeCompare(String(b.id||b.ko))})
   .forEach(function(c){
    if(c&&c.ko&&c.en)push({ko:c.ko,en:c.en,ex:"",exEn:"",
     src:c.source==="drama"?"drama":"capture",tags:["capture"]},2)});
 }catch(e){}
 try{(app().saved||[]).forEach(function(x){
  if(x&&x.ko&&x.en)
   push({ko:x.ko,en:x.en,ex:"",exEn:"",src:"saved",tags:["saved"]},2)})}catch(e){}
 /* 2.5 requeue: lost-then-absent words, existing learners only */
 if(s.cards.length||s.logs.length)
  REQUEUE.forEach(function(r){
   push({ko:r.ko,en:r.en,ex:r.ex,exEn:r.exEn,src:"requeue",
    tags:["back in queue"]},2.5)});
 /* 3. 과제 pre-vocab from open assignments, frequent words first */
 try{
  var asg=window.__KSB_ASSIGNMENTS||[];
  var freq={},firstSeen={},order=0;
  asg.forEach(function(a){
   if(!a||a.b1Lock||a.cefr==="B1 stretch")return;
   try{if(window.__ksbB1&&window.__ksbB1.lockedAssignment&&
    window.__ksbB1.lockedAssignment(a))return}catch(e){}
   (a.preVocab||[]).forEach(function(v){
    if(!v||!v.ko)return;
    freq[v.ko]=(freq[v.ko]||0)+1;
    if(!firstSeen[v.ko])firstSeen[v.ko]={v:v,a:a,order:order++};
   })});
  Object.keys(firstSeen).sort(function(x,y){
   return (freq[y]-freq[x])||(firstSeen[x].order-firstSeen[y].order)})
   .forEach(function(ko){
    var rec=firstSeen[ko],a=rec.a;
    var sents=[];
    if(a.shadow)sents.push(a.shadow);
    (a.dictation||[]).forEach(function(d){sents.push(d)});
    var ex=exampleFor(ko,sents);
    push({ko:ko,en:rec.v.en,ex:ex.ex,exEn:ex.exEn,src:"pre-vocab",
     tags:["과제"],level:/B1/.test(a.cefr||"")?"B1":"A2"},3);
   });
 }catch(e){}
 /* 4. reading story new words, example from the story */
 try{(window.__KSB_READING||[]).forEach(function(st){
   if(!st||(/B1/.test(st.level||"")&&!b1Open()))return;
   (st.newWords||[]).forEach(function(w){
    if(!w||!w.ko)return;
    var ex=exampleFor(w.ko,st.sentences||[]);
    push({ko:w.ko,en:w.en,ex:ex.ex,exEn:ex.exEn,src:"story",
     tags:["읽기"],level:/B1/.test(st.level||"")?"B1":"A2"},4);
   })})}catch(e){}
 /* 5. diary chunks with a gloss */
 try{(((meta().abg||{}).diary)||[]).forEach(function(e){
   (e.items||[]).forEach(function(it){
    if(it&&it.ko&&it.en&&it.ko.length<=40)
     push({ko:it.ko,en:it.en,ex:"",exEn:"",src:"diary",tags:["일기"]},5);
   })})}catch(e){}
 /* 6. course core vocab (Lessons 26-33 until B1 unlock) */
 try{
  var lessons=(window.__COURSE_DATA__&&window.__COURSE_DATA__.lessons)||[];
  lessons.forEach(function(L){
   if(!L||(L.n>=34&&!b1Open()))return;
   (L.coreVocab||[]).forEach(function(w){
    if(!w||!w.ko)return;
    var ex=exampleFor(w.ko,L.examples||[]);
    push({ko:w.ko,en:w.en,ex:ex.ex,exEn:ex.exEn,src:"course",
     tags:["course"],pos:w.pos||"",level:L.n>=34?"B1":"A2"},6);
   })});
 }catch(e){}
 /* 7. frequency filler */
 FILLER.forEach(function(f){push(Object.assign({},f,{tags:["frequency"]}),7)});
 out.sort(function(a,b){return a._prio-b._prio});
 return out;
}

/* ---------- queue / session ---------- */
function dayRec(key){
 var s=state();
 if(!s.days[key])s.days[key]={new:0,rev:0,pres:0};
 return s.days[key];
}
function unsuspendDue(){
 var s=state(),tk=todayKey(),changed=false;
 s.cards.forEach(function(c){
  if(c.state==="suspended"&&c.suspendedUntil&&c.suspendedUntil<=tk){
   c.state=c.reps?"review":"new";c.suspendedUntil="";
   if(!c.due||c.due<tk)c.due=nextWeekdayKey(tk);
   c.updatedAt=Date.now();changed=true}});
 if(changed){touch();save()}
}
function dueCards(){
 unsuspendDue();
 var s=state(),tk=todayKey();
 if(!isWeekdayKey(tk))return[];
 return s.cards.filter(function(c){
  return (c.state==="review"||c.state==="learning"||c.state==="relearning")&&
   c.due&&c.due<=tk&&!(c.buried&&c.buried>=tk)&&
   (c.level!=="B1"||b1Open());
 }).sort(function(a,b){
  var ra=retrievability(a.S,Math.max(0,diffDays(a.last||a.due,tk)));
  var rb=retrievability(b.S,Math.max(0,diffDays(b.last||b.due,tk)));
  return ra-rb||String(a.due).localeCompare(String(b.due));
 });
}
function sessionPlan(){
 var tk=todayKey(),rec=dayRec(tk);
 var due=dueCards();
 var revLeft=Math.max(0,REV_CAP-rec.rev);
 var revs=due.slice(0,revLeft);
 var newLeft=Math.max(0,NEW_CAP-rec.new);
 var pauseNew=state().newPause>0;
 var news=(due.length>=REV_CAP||revLeft===0||pauseNew)?0:
  Math.min(newLeft,Math.max(0,PRES_CAP-rec.pres-revs.length));
 return{date:tk,weekday:isWeekdayKey(tk),dueCount:due.length,
  reviews:revs,newCount:news,pauseNew:pauseNew,
  doneToday:rec,total:revs.length+news};
}
var lastNewWords=[];
function buildQueue(plan){
 lastNewWords=[];
 var queue=[],revs=plan.reviews.map(function(c){return c.id});
 var cands=candidates(),newIds=[],tk=todayKey();
 var rank={};REQUEUE.forEach(function(r,i){rank[normKo(r.ko)]=i});
 function take(id){
  if(newIds.length<plan.newCount&&newIds.indexOf(id)<0)newIds.push(id)}
 /* existing ungraded new cards first (requeue order, then oldest):
    created-but-unreached cards must never strand outside the queue */
 state().cards.filter(function(c){
  return c.state==="new"&&!c.reps&&!(c.buried&&c.buried>=tk)&&
   (c.level!=="B1"||b1Open())})
 .sort(function(a,b){
  var ra=rank[normKo(a.ko)],rb=rank[normKo(b.ko)];
  return (ra===undefined?99:ra)-(rb===undefined?99:rb)||
   (a.createdAt||0)-(b.createdAt||0)||
   String(a.id).localeCompare(String(b.id))})
 .forEach(function(c){take(c.id)});
 for(var i=0;i<cands.length&&newIds.length<plan.newCount;i++){
  var r=addCandidate(cands[i],true);
  if(r.ok&&r.card&&!r.merged){take(r.card.id);
   if(newIds.indexOf(r.card.id)>=0)lastNewWords.push({ko:r.card.ko,en:r.card.en});}
 }
 /* existing ungraded new cards introduced today count as new too */
 newIds.forEach(function(id){
  var c=state().cards.find(function(x){return x.id===id});
  if(c&&!lastNewWords.some(function(w){return normKo(w.ko)===normKo(c.ko)}))
   lastNewWords.push({ko:c.ko,en:c.en});
 });
 var ni=0;
 revs.forEach(function(id,idx){
  queue.push(id);
  if((idx+1)%8===0&&ni<newIds.length)queue.push(newIds[ni++]);
 });
 while(ni<newIds.length)queue.push(newIds[ni++]);
 return queue.slice(0,PRES_CAP);
}
var view="home",revealed=false,hintUsed=false,grading=false,presentToken=0;
var showText=false,audioFallback=false,audioUnavailable=false,importText="",candSearch="",browseFocusControl="";
var exEnShown=true;
function stopAudio(){try{if(window.KoreanAudio&&window.KoreanAudio.stop)window.KoreanAudio.stop()}catch(e){}}
function clearSr(){try{if(window.__ksbClearAnnounce)window.__ksbClearAnnounce();else{var el=$("sr");if(el)el.textContent=""}}catch(e){}}
function invalidateSearchCache(){try{if(window.__ksbVocab&&window.__ksbVocab.searchWords)window.__ksbVocab.searchWords._c=null}catch(e){}}
function presentOf(sess,card){
 if(!sess||!card)return null;
 if(!Array.isArray(sess.mods))sess.mods=[];
 if(!sess.mods[sess.i])sess.mods[sess.i]=MODS[card.mod%3];
 if(!sess.present||sess.present.cardId!==card.id||sess.present.i!==sess.i)
  sess.present={i:sess.i,cardId:card.id,mod:sess.mods[sess.i],hint:false,revealed:false,showText:false,audioFallback:false,exEnShown:state().exEnShown!==false};
 sess.present.mod=sess.mods[sess.i];
 return sess.present;
}
function syncPresent(){
 var sess=state().session,card=currentCardRaw();
 if(!sess||!card)return null;
 var pr=presentOf(sess,card);
 hintUsed=!!pr.hint;revealed=!!pr.revealed;showText=!!pr.showText;audioFallback=!!pr.audioFallback;exEnShown=pr.exEnShown!==false;
 return pr;
}
function persistPresent(){
 var sess=state().session,card=currentCardRaw();if(!sess||!card)return;
 var pr=presentOf(sess,card);
 pr.hint=hintUsed;pr.revealed=revealed;pr.showText=showText;pr.audioFallback=audioFallback;pr.exEnShown=exEnShown;state().exEnShown=exEnShown;
 sess.ver=(sess.ver||0)+1;sess.updatedAt=Date.now();touch();save();
}
function currentMod(card){
 var sess=state().session;
 if(sess&&card&&sess.queue[sess.i]===card.id){var pr=presentOf(sess,card);return pr.mod}
 return MODS[card.mod%3];
}
var browseQuery="",browseFilter="all",editId=null,historyId=null,browseKeep=0;
var browseFocusId="",candQuery="",candKeep=0,candFocusAdd=false,vdAdding=false,browseFocusRow=false;
function clearImportDraft(){importText="";importPreview=null}
function enterBrowse(){clearImportDraft();editId=null;browseQuery="";browseFilter="all";historyId=null;
 browseFocusId="";audioNote="";audioUnavailable=false;view="browse"}
function scrollPaneTop(){var p=pane();if(p)p.scrollTop=0}
function enterCandidates(){candQuery="";candSearch="";view="candidates"}
var editReturn="browse";
var importPreview=null,micHeard="",audioNote="";
function currentCardRaw(){
 var s=state(),sess=s.session;
 if(!sess||sess.i>=sess.queue.length)return null;
 return s.cards.find(function(c){return c.id===sess.queue[sess.i]})||null;
}
function currentCard(){
 var s=state(),sess=s.session,tk=todayKey();
 if(!sess)return null;
 while(sess.i<sess.queue.length){
  var c=currentCardRaw();
  if(c&&c.state!=="suspended"&&!(c.buried&&c.buried>=tk)&&(c.level!=="B1"||b1Open()))return c;
  sess.i++;
 }
 return null;
}
function startSession(){
 var s=state(),tk=todayKey();
 if(!isWeekdayKey(tk)){view="home";render();return}
 /* missed-week return: pause new words for 3 weekdays */
 if(s.lastDay&&diffDays(s.lastDay,tk)>=7&&s.cards.length&&!s.session){
  s.newPause=Math.max(s.newPause||0,3);
 }
 if(s.session&&s.session.date===tk&&s.session.i<s.session.queue.length){
  if(!Array.isArray(s.session.newWords)||!s.session.newWords.length)
   s.session.newWords=s.session.queue.map(function(id){
    return s.cards.find(function(c){return c.id===id})})
    .filter(function(c){return c&&c.state==="new"&&!c.reps})
    .slice(0,10).map(function(c){return{ko:c.ko,en:c.en}});
  view="session";micHeard="";audioNote="";audioUnavailable=false;
  if(Date.now()-(s.session.startedAt||0)>MIN_CAP*60000)s.session.startedAt=Date.now();
  syncPresent();clearSr();render();maybeAutoplay();return;
 }
 var plan=sessionPlan();
 var queue=buildQueue(plan);
 if(!queue.length){view="home";render();return}
 s.session={date:tk,queue:queue,mods:queue.map(function(id){
   var c=s.cards.find(function(x){return x.id===id});return c?MODS[c.mod%3]:"recognition"}),
  i:0,pres:0,ver:1,startedAt:Date.now(),updatedAt:Date.now(),repeats:{},journal:[],undo:null,present:null,newWords:lastNewWords.slice(0,10),newWordsSeen:false};
 s.journal=[];
 if(s.newPause>0)s.newPause--;
 s.lastDay=tk;touch();save();
 view="session";revealed=false;hintUsed=false;showText=false;audioFallback=false;micHeard="";audioNote="";audioUnavailable=false;syncPresent();clearSr();render();maybeAutoplay();
 if(lastNewWords.length)toast(lastNewWords.length+" new word"+
  (lastNewWords.length===1?"":"s")+" added today: "+
  lastNewWords.map(function(w){return w.ko}).join(", ")+".");
}
function finishSession(){
 var s=state();
 var sess=s.session;
 var rec=dayRec(todayKey()),counted=(rec.pres||0)>0;
 if(counted)rec.done=1;
 s.journal=(sess&&sess.journal)||s.journal||[];s.session=null;s.lastDay=todayKey();touch();save();stopAudio();
 try{if(counted&&app().touchStreak)app().touchStreak();
  if(app().paintStats)app().paintStats()}catch(e){}
 view="done";
 try{if(window.autoSnap)window.autoSnap("After 단어 · "+todayKey());
  else if(window.snap)window.snap("After 단어 · "+todayKey())}catch(e){}
 render();
 return sess;
}
function gradeCard(g){
 if(grading||!revealed)return false;
 var s=state(),sess=s.session,card=currentCard();
 if(!sess||!card)return false;
 if(hintUsed&&g>2)g=2; /* hint caps the grade at Effort */
 grading=true;
 try{
  var tk=todayKey(),rec=dayRec(tk);
  var prevCard=JSON.parse(JSON.stringify(card));
  var prevSess=sessSnapshot(sess);
  var prevRec=JSON.parse(JSON.stringify(rec));
  var wasNew=card.state==="new";
  var elapsed=card.last?Math.max(0,diffDays(card.last,tk)):0;
  var mod=currentMod(card);var prevPresent=JSON.parse(JSON.stringify(presentOf(sess,card)));
  var nxt=fsrsNext(card,g,elapsed,s.retention);
  card.S=nxt.S;card.D=nxt.D;card.state=nxt.state;
  card.reps++;if(g===1&&!wasNew)card.lapses++;
  card.last=tk;card.updatedAt=Date.now();card.rev=(card.rev||0)+1;
  var interval=nxt.interval;
  if(interval>0){
   interval=seededFuzz(card,interval);
   card.due=dueDateFor(card,interval,tk);
   card.mod=(card.mod+1)%3;
  }else{
   card.due=tk; /* 10-minute step: repeat later this session */
  }
  var log={id:uid("log"),cardId:card.id,day:tk,at:Date.now(),grade:g,
   mod:mod,elapsed:elapsed,interval:interval,due:card.due,
   hint:!!hintUsed,showText:!!showText,audioFallback:!!audioFallback};
  s.logs.push(log);
  if(s.logs.length>20000)s.logs=s.logs.slice(-20000);
  var alreadyToday=s.logs.some(function(l){
   return l.cardId===card.id&&l.day===tk&&l.id!==log.id});
  rec.pres++;sess.pres++;
  /* requeue repeats are presentations, not new words or reviews */
  if(wasNew&&!alreadyToday)rec.new++;
  else if(!wasNew&&!alreadyToday)rec.rev++;
  /* requeue learning/relearning step, max 3 repeats, session cap holds */
  var repeats=sess.repeats[card.id]||0;
  sess.i++;
  if(interval===0&&repeats<3&&sess.pres<PRES_CAP){
   sess.repeats[card.id]=repeats+1;
   sess.queue.push(card.id);
  }else if(interval===0){
   /* repeats exhausted: first thing next weekday, no debt copy */
   card.due=nextWeekdayKey(addDaysKey(tk,1));
   card.state=card.state==="learning"?"learning":"relearning";
  }
  log.due=card.due;
  sess.ver=(sess.ver||0)+1;
  if(!Array.isArray(sess.journal))sess.journal=[];
  sess.journal.push({kind:"grade",cardId:card.id,prevCard:prevCard,prevSess:prevSess,
   prevRec:prevRec,prevPresent:prevPresent,logId:log.id,date:tk,at:Date.now()});
  sess.journal=sess.journal.slice(-20);sess.undo=sess.journal[sess.journal.length-1];
  sess.present=null;optPreview=null;
  sess.updatedAt=Date.now();s.lastDay=tk;touch();save();
  revealed=false;hintUsed=false;showText=false;audioFallback=false;audioUnavailable=false;micHeard="";audioNote="";stopAudio();clearSr();
  var elapsedMin=(Date.now()-(sess.startedAt||Date.now()))/60000;
  if(sess.i>=sess.queue.length||sess.pres>=PRES_CAP||elapsedMin>=MIN_CAP){
   finishSession();
  }else{
   render();maybeAutoplay();
  }
  return true;
 }finally{grading=false}
}
function sessSnapshot(sess){
 var c=JSON.parse(JSON.stringify(sess));delete c.journal;delete c.undo;return c;
}
function journalPush(sess,entry){
 if(!Array.isArray(sess.journal))sess.journal=[];
 sess.journal.push(entry);sess.journal=sess.journal.slice(-20);
 sess.undo=sess.journal[sess.journal.length-1];
}
function undoGrade(){
 var s=state(),sess=s.session;
 var journal=sess&&Array.isArray(sess.journal)&&sess.journal.length?sess.journal:
  (Array.isArray(s.journal)&&s.journal.length?s.journal:null);
 if(!journal&&sess&&sess.undo)journal=[sess.undo];
 if(!journal||!journal.length)return false;
 var u=journal[journal.length-1];
 var idx=s.cards.findIndex(function(c){return c.id===u.cardId});
 var curRev=idx>=0?(s.cards[idx].rev||0):0;
 if(idx>=0&&u.prevCard){
  var curCard=s.cards[idx];
  s.cards[idx]=JSON.parse(JSON.stringify(u.prevCard));
  /* Undo reverts scheduling only: field edits made after the grade
     (meaning, example, example translation, root, particle, tags)
     must not be wiped by restoring the pre-grade snapshot. */
  (curCard.editedFields||[]).forEach(function(f){
   if(curCard[f]!==undefined)s.cards[idx][f]=JSON.parse(JSON.stringify(curCard[f]))});
  s.cards[idx].editedFields=Array.from(new Set(
   (s.cards[idx].editedFields||[]).concat(curCard.editedFields||[])));
  (curCard.examples||[]).forEach(function(e){
   if(s.cards[idx].examples.length<6&&
    !s.cards[idx].examples.some(function(x){return x.ko===e.ko}))
    s.cards[idx].examples.push(JSON.parse(JSON.stringify(e)))});
  s.cards[idx].rev=Math.max(curRev,s.cards[idx].rev||0)+1;
  s.cards[idx].updatedAt=Date.now();}
 if(u.logId){
  s.logs=s.logs.filter(function(l){return l.id!==u.logId});
  if(!Array.isArray(s.logTomb))s.logTomb=[];
  s.logTomb.push({id:u.logId,at:Date.now()});
 }
 if(u.date&&u.prevRec){
  var oldRec=s.days[u.date]||{};
  s.days[u.date]=JSON.parse(JSON.stringify(u.prevRec));
  s.days[u.date].revNo=Math.max(oldRec.revNo||0,s.days[u.date].revNo||0)+1;
 }
 var remaining=journal.slice(0,-1);
 if(u.prevSess){
  var curVer=sess?(sess.ver||0):(u.prevSess.ver||0);
  s.session=JSON.parse(JSON.stringify(u.prevSess));
  s.session.ver=curVer+1;s.session.updatedAt=Date.now();
  s.session.journal=remaining;
  s.session.undo=remaining.length?remaining[remaining.length-1]:null;
  if(u.prevPresent)s.session.present=JSON.parse(JSON.stringify(u.prevPresent));
 }else{
  s.session=null;
 }
 s.journal=remaining;
 optPreview=null;touch();save();stopAudio();
 try{if(window.__ksbFlushProg)window.__ksbFlushProg()}catch(e){}
 view=s.session?"session":"home";
 micHeard="";audioNote="";audioUnavailable=false;
 if(s.session)syncPresent();else{revealed=false;hintUsed=false;showText=false;audioFallback=false}
 render();
 return true;
}
function advanceAfterAction(sess,card){
 var kept=sess.queue.map(function(id,idx){return idx})
  .filter(function(idx){return idx<=sess.i||sess.queue[idx]!==card.id});
 sess.queue=kept.map(function(idx){return sess.queue[idx]});
 if(Array.isArray(sess.mods))
  sess.mods=kept.map(function(idx){return sess.mods[idx]});
 sess.i++;sess.present=null;sess.ver=(sess.ver||0)+1;sess.updatedAt=Date.now();
}
function buryCurrent(){
 var s=state(),sess=s.session,card=currentCard();
 if(!sess||!card)return;
 var prevCard=JSON.parse(JSON.stringify(card)),prevSess=sessSnapshot(sess);
 var prevPresent=JSON.parse(JSON.stringify(presentOf(sess,card)));
 card.buried=todayKey();card.due=nextWeekdayKey(addDaysKey(todayKey(),1));
 card.updatedAt=Date.now();card.rev=(card.rev||0)+1;
 journalPush(sess,{kind:"bury",cardId:card.id,prevCard:prevCard,prevSess:prevSess,
  prevRec:JSON.parse(JSON.stringify(dayRec(todayKey()))),prevPresent:prevPresent,
  logId:"",date:todayKey(),at:Date.now()});
 advanceAfterAction(sess,card);touch();save();stopAudio();
 revealed=false;hintUsed=false;showText=false;audioFallback=false;audioUnavailable=false;micHeard="";audioNote="";clearSr();
 if(sess.i>=sess.queue.length)finishSession();else{syncPresent();render();maybeAutoplay()}
 toast("Not today — it will come back on a weekday. Undo brings it back.");
}
function suspendCurrent(){
 var s=state(),sess=s.session,card=currentCard();
 if(!sess||!card)return;
 var prevCard=JSON.parse(JSON.stringify(card)),prevSess=sessSnapshot(sess);
 var prevPresent=JSON.parse(JSON.stringify(presentOf(sess,card)));
 card.state="suspended";card.suspendedUntil="";card.updatedAt=Date.now();card.rev=(card.rev||0)+1;
 journalPush(sess,{kind:"suspend",cardId:card.id,prevCard:prevCard,prevSess:prevSess,
  prevRec:JSON.parse(JSON.stringify(dayRec(todayKey()))),prevPresent:prevPresent,
  logId:"",date:todayKey(),at:Date.now()});
 advanceAfterAction(sess,card);touch();save();stopAudio();
 revealed=false;hintUsed=false;showText=false;audioFallback=false;audioUnavailable=false;micHeard="";audioNote="";clearSr();
 if(sess.i>=sess.queue.length)finishSession();else{syncPresent();render();maybeAutoplay()}
 toast("Suspended. Undo brings it back, or restore it in Browse words.");
}
function suspendCard(card,until){
 card.state="suspended";card.suspendedUntil=until||"";
 card.updatedAt=Date.now();card.rev=(card.rev||0)+1;touch();save();
 var sess=state().session;
 if(sess&&sess.queue[sess.i]!==card.id){
  var before=sess.i;
  var kept=sess.queue.map(function(id,idx){return idx})
   .filter(function(idx){return idx<before||sess.queue[idx]!==card.id});
  sess.queue=kept.map(function(idx){return sess.queue[idx]});
  if(Array.isArray(sess.mods))
   sess.mods=kept.map(function(idx){return sess.mods[idx]});
 }
}
function deleteCard(card){
 var s=state(),sess=s.session;
 s.cards=s.cards.filter(function(c){return c.id!==card.id});
 s.tomb.push({id:card.id,ko:card.ko,at:Date.now()});
 if(sess){
  var removedBefore=sess.queue.slice(0,sess.i).filter(function(id){return id===card.id}).length;
  var kept=sess.queue.map(function(id,idx){return idx})
   .filter(function(idx){return sess.queue[idx]!==card.id});
  sess.queue=kept.map(function(idx){return sess.queue[idx]});
  if(Array.isArray(sess.mods))
   sess.mods=kept.map(function(idx){return sess.mods[idx]});
  sess.i=Math.max(0,sess.i-removedBefore);
  if(sess.present&&sess.present.cardId===card.id)sess.present=null;
 }
 invalidateSearchCache();touch();save();
}

/* ---------- audio / mic (hint only, never auto-fail) ---------- */
function audioReady(ko){
 try{return !!(window.KoreanAudio&&window.KoreanAudio.has&&
  window.KoreanAudio.has(String(ko).replace(/[.!?]+$/,"")))}catch(e){return false}
}
function audioFailNote(card,failed){
 var mod=card?currentMod(card):"";
 if(view==="session"&&card&&!revealed&&mod==="listening")
  return (failed?"Audio failed to play":"No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice")+
   " — Show text will not count against you.";
 if(view==="session"&&card&&!revealed&&mod==="production")
  return (failed?"Audio failed to play":"No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice")+
   " — hearing the answer would count as a hint, so unavailable audio does not cap this grade.";
 if(view==="session"&&card&&!revealed&&mod==="recognition")
  return (failed?"Audio failed to play":"No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice")+
   " — you can still reveal and grade yourself.";
 if(view==="browse")
  return (failed?"Audio failed to play":"No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice")+
   " — the word and meaning are shown in Browse.";
 return (failed?"Audio failed to play":"No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice")+
  " — everything else still works.";
}
function playKo(ko,rate,opts){
 opts=opts||{};
 var token=presentToken,card=currentCard(),cid=card?card.id:"";
 var inSession=view==="session";
 function stale(){return token!==presentToken||
  (inSession&&(view!=="session"||!currentCard()||currentCard().id!==cid))}
 function fail(failed){
  if(stale())return;
  audioUnavailable=true;audioNote=audioFailNote(card,failed);
  if(opts.onFail)opts.onFail();
  render();
 }
 try{
  if(!window.KoreanAudio)throw new Error("no audio");
  var pr=window.KoreanAudio.playText(String(ko).replace(/[.!?]+$/,""),rate||0.9,{
   onMissing:function(){fail(false)},
   onError:function(){fail(true)}});
  if(pr&&pr.then)pr.then(function(res){
   if(stale()||(res&&res.stopped))return;
   if(res&&res.ok){
    if(audioNote||audioUnavailable){audioNote="";audioUnavailable=false;render()}
    if(opts.onOk)opts.onOk()}
   else if(!audioUnavailable)fail(false);
  },function(){if(!stale())fail(true)});
 }catch(e){fail(false)}
}
function maybeAutoplay(){
 var card=currentCard();
 if(!card||view!=="session"||revealed)return;
 if(currentMod(card)!=="listening")return;
 try{
  var ka=window.KoreanAudio;if(!ka){audioUnavailable=true;audioNote=audioFailNote(card,false);render();return}
  var cached=ka.isCached&&ka.isCached(card.ko.replace(/[.!?]+$/,""));
  var engine=ka.getEngine?ka.getEngine():"supertonic";
  if(!cached&&!(ka.supertonicReady&&ka.supertonicReady())){
   audioUnavailable=true;
   audioNote="Tap Play to hear it. No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice, or use Show text instead — it will not count against you.";
   render();return;
  }
 }catch(e){return}
 playKo(card.ko,0.9);
}
function micHint(){
 var token=presentToken,card=currentCard(),cid=card?card.id:"";
 function stale(){return token!==presentToken||view!=="session"||!currentCard()||currentCard().id!==cid}
 var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){micHeard="Microphone speech check is not available in this browser. "+
  "Say it aloud and grade yourself honestly.";render();return}
 try{
  var rec=new SR();rec.lang="ko-KR";rec.interimResults=false;rec.maxAlternatives=1;
  micHeard="Listening… say the Korean now.";
  render();
  rec.onresult=function(e){if(stale())return;
   var t=e.results&&e.results[0]&&e.results[0][0]&&e.results[0][0].transcript;
   micHeard=t?("Heard: "+String(t).replace(/\.+$/,"")+" — compare after you reveal. This never grades you.")
    :"Did not catch that. Say it aloud and grade yourself.";
   render();
  };
  rec.onerror=function(){if(stale())return;
   micHeard="Microphone did not work here. Say it aloud and grade yourself.";
   render();
  };
  rec.start();
 }catch(e){
  micHeard="Microphone did not work here. Say it aloud and grade yourself.";
  render();
 }
}

/* ---------- rendering ---------- */
function pane(){return $("pane-vocab")}
function box(){return $("vocabBox")}
function strengthLabel(c){
 if(c.state==="suspended")return "Suspended";
 if(isLeech(c)||(c.tags||[]).indexOf("needs-simplify")>=0)return "Needs fixing";
 if(c.state==="new")return "New";
 var ivl=c.due&&c.last?diffDays(c.last,c.due):0;
 if(ivl>=21)return "Strong";
 if(ivl>=7)return "Medium";
 return "Weak";
}
function stats(){
 var s=state(),tk=todayKey();
 var active=s.cards.filter(function(c){
  return c.state!=="suspended"&&(c.level!=="B1"||b1Open())});
 var young=0,mature=0;
 active.forEach(function(c){
  var ivl=c.due&&c.last?diffDays(c.last,c.due):0;
  if(ivl>=21)mature++;else if(c.reps)young++;
 });
 var since=addDaysKey(tk,-30);
 /* Retention counts only first returns: the first presentation of a
    card on a later day than it was introduced. Same-day requeues and
    day-one introductions never inflate it. */
 var firstEver={};
 s.logs.forEach(function(l){
  if(!firstEver[l.cardId]||l.day<firstEver[l.cardId])firstEver[l.cardId]=l.day});
 var introduced=Object.keys(firstEver).length;
 var firstByDay={};
 s.logs.forEach(function(l){
  if(l.day<since||firstEver[l.cardId]>=l.day)return;
  var k=l.cardId+"|"+l.day;
  if(!firstByDay[k])firstByDay[k]=l;
 });
 var first=Object.keys(firstByDay).map(function(k){return firstByDay[k]});
 var pass=first.filter(function(l){return l.grade>1}).length;
 var retention30=first.length?Math.round(100*pass/first.length):null;
 var oldest=first.length?first.map(function(l){return l.day}).sort()[0]:"";
 var span=oldest?diffDays(oldest,tk):0;
 var retentionLabel=span>=28?"remembered on return (30 days)"
  :span>=7?"remembered on return (last "+(span+1)+" days)"
  :"remembered on return so far";
 var forecast=[],d=nextWeekdayKey(tk),carry=0,prevDay="";
 for(var i=0;i<7;i++){
  var day=d;
  var n=carry+s.cards.filter(function(c){
   return c.state!=="suspended"&&c.state!=="new"&&c.due&&c.due<=day&&
    !(c.buried&&c.buried>=day)&&(c.level!=="B1"||b1Open())&&
    (i===0||c.due>prevDay)}).length;
  forecast.push({day:day,n:Math.min(n,REV_CAP)});
  carry=Math.max(0,n-REV_CAP);prevDay=day;
  d=nextWeekdayKey(addDaysKey(d,1));
 }
 var modStats={};
 MODS.forEach(function(m){
  var logs=first.filter(function(l){return l.mod===m});
  modStats[m]={n:logs.length,
   pass:logs.length?Math.round(100*logs.filter(function(l){
    return l.grade>1}).length/logs.length):null};
 });
 return{total:s.cards.filter(function(c){
   return c.level!=="B1"||b1Open()}).length,
  active:active.length,young:young,mature:mature,
  retention30:retention30,retentionLabel:retentionLabel,
  reviews30:first.length,introduced:introduced,forecast:forecast,
  modStats:modStats,
  leeches:s.cards.filter(isLeech)};
}
function statsLine(st,withReviews){
 /* Whole counter line is ONE text node with real " \u00b7 " separators,
    so inner text keeps middot spacing even when an extractor trims
    each text node and joins them with no separator. */
 var parts=[st.total+" word"+(st.total===1?"":"s"),
  st.young+" young",st.mature+" mature"];
 if(st.retention30!==null)parts.push(st.retention30+"% "+
  st.retentionLabel+(withReviews?" ("+st.reviews30+
   (st.reviews30===1?" first try on a return day":
    " first tries on return days")+")":""));
 else if(st.introduced)parts.push(st.introduced+
  " introduced \u00b7 retention shows once words return on a later day");
 return '<p class="vd-stats">'+parts.join(" \u00b7 ")+"</p>";
}
function retentionSeg(){
 var r=state().retention;
 return '<span class="seg" role="group" aria-label="Retention preset">'+
  [[0.85,"Lighter"],[0.88,"Balanced"],[0.90,"Thorough"]].map(function(o){
   return '<button type="button" data-vd-ret="'+o[0]+'" aria-pressed="'+
    (r===o[0])+'">'+o[1]+" "+Math.round(o[0]*100)+"%</button>"}).join("")+
  "</span>";
}
function renderHome(){
 var s=state(),plan=sessionPlan(),st=stats();
 var sess=s.session&&s.session.date===todayKey()&&
  s.session.i<s.session.queue.length?s.session:null;
 var html='<div class="vd-head"><div><h2>단어</h2>'+
  '<p class="hint" style="margin:0">Words you met in the app, coming back '+
  'on weekdays until you can say them. Missed days just pass — nothing piles up. '+
  'Up to '+NEW_CAP+' new + '+REV_CAP+' reviews a weekday ('+PRES_CAP+' max).</p></div></div>';
 if(!plan.weekday){
  html+='<div class="vd-card"><h3>Weekends are free</h3>'+
   '<p>단어 returns on Monday. You can still browse, add and edit words below.</p></div>';
 }else if(sess){
  html+='<div class="vd-card"><h3>Session in progress</h3>'+
   '<p>'+Math.min(sess.i+1,sess.queue.length)+" of "+sess.queue.length+
   ' cards. Stopping here is fine — progress is saved per card.</p>'+
   '<div class="actions"><button class="btn primary" type="button" data-vd="start">Continue</button></div></div>';
 }else if(plan.total>0){
  html+='<div class="vd-card"><h3>Today: up to '+MIN_CAP+' minutes</h3>'+
   '<p>'+plan.newCount+" new · "+plan.reviews.length+" review"+(plan.reviews.length===1?"":"s")+
   (plan.pauseNew?" · new words paused while you settle back in":"")+
   '. Reviews first, new words mixed in.</p>'+
   '<div class="actions"><button class="btn primary" type="button" data-vd="start">Start today\'s 단어</button></div></div>';
 }else{
  html+='<div class="vd-card"><h3>Done for today</h3>'+
   '<p>Nothing else is scheduled today. Tomorrow brings the next small set.</p></div>';
 }
 if(st.leeches.length){
  html+='<div class="vd-card vd-leech"><h3>'+st.leeches.length+
   ' word'+(st.leeches.length===1?"":"s")+' need fixing</h3>'+
   '<p>These keep slipping. Simplify the card, suspend it for 30 days, or delete it — '+
   'grinding the same card does not help.</p>'+
   st.leeches.slice(0,5).map(function(c){
    return '<div class="vd-row"><div class="vd-grow"><span class="vd-row-ko" lang="ko"><b>'+esc(c.ko)+"</b></span> · "+
     '<span class="vd-row-en">'+esc(c.en)+"</span></div> "+
     '<span class="vd-actions">'+
     '<button class="btn sm" type="button" data-vd-edit="'+esc(c.id)+'">Simplify</button>'+
     '<button class="btn sm" type="button" data-vd-suspend30="'+esc(c.id)+'">Suspend 30 days</button>'+
     '<button class="btn sm" type="button" data-vd-delete="'+esc(c.id)+'" aria-label="Delete '+esc(c.ko)+' ('+esc(c.en)+')">Delete</button>'+
     "</span></div>"}).join("")+
   (st.leeches.length>5?'<div class="actions"><button class="btn" type="button" data-vd="browse-leech">See all in Browse · Needs fixing</button></div>':"")+"</div>";
 }
 html+='<div class="vd-card"><h3>Your words</h3>'+
  statsLine(st)+
  '<div class="actions">'+
  '<button class="btn" type="button" data-vd="browse">Browse words</button>'+
  '<button class="btn" type="button" data-vd="add">Add a word</button>'+
  '<button class="btn" type="button" data-vd="candidates">Waiting pool</button>'+
  "</div>"+
  '<div class="vd-ret"><span>How much to remember when a word returns:</span>'+
  retentionSeg()+
  '<small>Changing this only affects future scheduling.</small></div>'+
  renderOptimiser()+"</div>";
 return html;
}
function clozeOf(card){
 if(!card.ex)return "";
 var out=card.ex,hit=false;
 [card.ko,card.polite].filter(Boolean).sort(function(a,b){return b.length-a.length})
  .forEach(function(w){
   if(out.indexOf(w)>=0){hit=true;out=out.split(w).join("＿＿＿")}});
 return hit?out:"";
}
function intervalPreview(card,g){
 var tk=todayKey();
 var elapsed=card.last?Math.max(0,diffDays(card.last,tk)):0;
 var nxt=fsrsNext(card,g,elapsed,state().retention);
 if(nxt.interval===0)return "10 min · again soon";
 var ivl=seededFuzz(Object.assign({},card,{reps:card.reps+1}),nxt.interval);
 /* show the actual return day (weekend roll included), matching history */
 var due=dueDateFor(card,ivl,tk);
 var days=Math.max(1,diffDays(tk,due));
 var label=days===1?"1 day":days+" days";
 var feel=g===2?" · shaky":g===3?" · solid":g===4?" · strong":"";
 return label+feel;
}
function renderSession(){
 var s=state(),sess=s.session,card=currentCard();
 if(!sess||!card){view="home";return renderHome()}
 syncPresent();var mod=currentMod(card);
 var pos=Math.min(sess.i+1,sess.queue.length);
 var html='<div class="vd-session">'+
  '<div class="vd-top"><span>'+pos+" / "+sess.queue.length+" · "+
  '<span class="vd-mod">'+MOD_LABEL[mod]+
  (card.state==="new"?" · new word":"")+"</span></span>"+
  '<span class="vd-actions">'+
  ((sess.journal&&sess.journal.length)||sess.undo?'<button class="btn sm" type="button" data-vd="undo">Undo</button>':"")+
  '<button class="btn sm" type="button" data-vd="leave">Stop for now</button>'+
  "</span></div>"+
  (sess.newWords&&sess.newWords.length&&!sess.newWordsSeen?
   '<p class="vd-note" role="status">New words added today: '+
   sess.newWords.map(function(w){return '<span lang="ko">'+esc(w.ko)+'</span>'+(w.en?' ('+esc(w.en)+')':'')}).join(", ")+
   '. <button class="btn sm ghost" type="button" data-vd="new-words-seen">Got it</button></p>':"")+
  '<div class="vd-bar" role="progressbar" aria-valuemin="0" aria-valuemax="'+
  sess.queue.length+'" aria-valuenow="'+pos+'" aria-label="Session progress">'+
  '<span style="width:'+Math.round(100*sess.i/Math.max(1,sess.queue.length))+'%"></span></div>';
 /* Front: answer is NOT rendered into the DOM before reveal. */
 if(!revealed){
  if(mod==="recognition"){
   html+='<p class="vd-prompt-label">What does this mean?</p>'+
    '<p class="vd-ko" lang="ko">'+esc(card.ko)+"</p>"+
    '<div class="actions vd-center">'+
    '<button class="btn" type="button" data-vd="hear">Hear it</button>'+
    '<button class="btn" type="button" data-vd="hint">Hint</button></div>';
   if(hintUsed){
    var cz=clozeOf(card);
    html+='<p class="vd-hint">'+(cz?
     'In a sentence: <span lang="ko">'+esc(cz)+"</span>":
     "First sound: "+esc(card.ko.charAt(0)))+
     " · using a hint caps this grade at Effort.</p>";
   }
  }else if(mod==="listening"){
   html+='<p class="vd-prompt-label">Listen. What does it mean?</p>'+
    '<div class="actions vd-center">'+
    '<button class="btn primary" type="button" data-vd="hear">Play</button>'+
    '<button class="btn" type="button" data-vd="hear-slow">Slow</button>'+
    '<button class="btn" type="button" data-vd="hint">Show text</button></div>';
   if(showText||hintUsed)
    html+='<p class="vd-ko" lang="ko">'+esc(card.ko)+"</p>"+
     '<p class="vd-hint">'+(audioFallback?
      "Audio was unavailable, so showing text does not cap this grade.":
      "Showing text caps this grade at Effort.")+"</p>";
   else html+='<p class="vd-hint">Show text caps this grade at Effort, unless audio is unavailable.</p>';
  }else{
   var cz2=clozeOf(card);
   html+='<p class="vd-prompt-label">Say it in Korean, out loud.</p>'+
    '<p class="vd-en">'+esc(card.en)+"</p>"+
    (cz2?'<p class="vd-cloze" lang="ko">'+esc(cz2)+"</p>":"")+
    '<div class="actions vd-center">'+
    '<button class="btn" type="button" data-vd="mic">Mic check (hint only)</button>'+
    '<button class="btn" type="button" data-vd="hint">Hint</button></div>';
   if(hintUsed)
    html+='<p class="vd-hint">Starts with: <span lang="ko">'+
     esc(card.ko.charAt(0))+"</span> · using a hint caps this grade at Effort.</p>";
  }
  if(micHeard)html+='<p class="vd-note" role="status">'+esc(micHeard)+"</p>";
  if(audioNote)html+='<p class="vd-note" role="status">'+esc(audioNote)+"</p>";
  html+='<div class="actions vd-center vd-reveal">'+
   '<button class="btn primary" type="button" data-vd="reveal">Reveal</button>'+
   '<button class="btn ghost" type="button" data-vd="bury">Not today</button>'+
   '<button class="btn ghost" type="button" data-vd="suspend-current">Suspend</button>'+
   "</div>"+
   '<p class="vd-keys">Space reveal · R replay · 1–4 grade · U undo</p>';
 }else{
  html+='<p class="vd-ko" lang="ko">'+esc(card.ko)+
   (card.polite&&card.polite!==card.ko?
    ' <small class="vd-polite">('+esc(card.polite)+")</small>":"")+"</p>"+
   '<p class="vd-en">'+esc(card.en)+"</p>";
  if(card.ex)
   html+='<p class="vd-ex" lang="ko">'+esc(card.ex)+"</p>"+
    (card.exEn&&exEnShown?'<p class="vd-ex-en">'+esc(card.exEn)+"</p>":"");
  (card.examples||[]).slice(0,2).forEach(function(e){
   html+='<p class="vd-ex vd-ex2" lang="ko">'+esc(e.ko)+"</p>"+
    (e.en&&exEnShown?'<p class="vd-ex-en">'+esc(e.en)+"</p>":"")});
  if(card.exEn||(card.examples||[]).some(function(e){return e.en}))
   html+='<div class="actions vd-center"><button class="btn sm ghost" type="button" data-vd="toggle-ex-en" aria-pressed="'+exEnShown+'">'+
    (exEnShown?"Hide example translation":"Show example translation")+"</button></div>";
  var fields=[];
  if(card.particle)fields.push("Particle: "+card.particle);
  if(card.irregular)fields.push(card.irregular);
  if(card.register)fields.push("Register: "+card.register);
  if(card.root)fields.push("Root: "+card.root);
  if(card.src)fields.push("From: "+card.src);
  if(fields.length)
   html+='<p class="vd-fields">'+fields.map(esc).join(" · ")+"</p>";
  if(micHeard)html+='<p class="vd-note" role="status">'+esc(micHeard)+"</p>";
  if(audioNote)html+='<p class="vd-note" role="status">'+esc(audioNote)+"</p>";
  html+='<div class="actions vd-center">'+
   '<button class="btn" type="button" data-vd="hear">Hear it</button>'+
   (card.ex?'<button class="btn" type="button" data-vd="hear-ex">Hear sentence</button>':"")+
   '<button class="btn ghost" type="button" data-vd-edit="'+esc(card.id)+'">Edit</button>'+
   "</div>"+
   '<div class="vd-grades" role="group" aria-label="Grade your recall">'+
   [1,2,3,4].map(function(g){
    var capped=hintUsed&&g>2;
    var sub=capped?"hint used":intervalPreview(card,g);
    return '<button type="button" class="vd-grade g'+g+'" data-vd-grade="'+g+'"'+
     (capped?' disabled title="Hint used — capped at Effort"':"")+
     ' aria-label="'+GRADE_LABEL[g]+", "+esc(sub)+'"><b>'+GRADE_LABEL[g]+"</b> <small>"+
     esc(sub)+"</small></button>"}).join("")+
   "</div>"+
   '<p class="vd-keys">Forgot = did not recall · Effort = recalled '+
   'with effort · Got it = recalled · Easy = instant</p>';
 }
 html+="</div>";
 return html;
}
function renderDone(){
 var rec=dayRec(todayKey()),st=stats();
 var repeats=Math.max(0,rec.pres-rec.new-rec.rev);
 return '<div class="vd-card"><h3>단어 done for today</h3>'+
  "<p>"+rec.pres+(rec.pres===1?" presentation":" presentations")+" · "+
  rec.new+" new · "+rec.rev+(rec.rev===1?" review":" reviews")+
  (repeats?" · including "+repeats+
   (repeats===1?" repeat":" repeats"):"")+
  ". Words return on weekdays when you are about to forget them.</p>"+
  '<p class="hint">Daily streak: '+(function(){try{var m=app().ensureMeta();return window.__ksbStreakDisplay?window.__ksbStreakDisplay(m):((m.streak||{}).cur||0)}catch(e){return 0}})()+
  ' day(s). 단어 has no separate streak — finishing it counts toward your daily streak.</p>'+
  statsLine(st)+
  '<div class="actions">'+(state().journal&&state().journal.length?
   '<button class="btn" type="button" data-vd="undo">Undo last</button>':"")+
  '<button class="btn" type="button" data-vd="home">Back</button>'+
  '<button class="btn" type="button" data-vd="browse">Browse words</button></div></div>';
}
function cardRow(c){
 var s=state();
 var hist=historyId===c.id?
  '<div class="vd-history">'+
  (s.logs.filter(function(l){return l.cardId===c.id}).slice(-12).reverse()
   .map(function(l){
    return "<div>"+esc(l.day)+" · "+esc(MOD_LABEL[l.mod]||l.mod)+" · "+
     GRADE_LABEL[l.grade]+(l.hint?" · hint":"")+(l.audioFallback?" · audio fallback":"")+(l.due&&l.due>l.day?
      " · next "+diffDays(l.day,l.due)+"d · returns "+l.due:
      l.interval?" · next "+l.interval+"d":" · 10 min")+
     "</div>"}).join("")||"No reviews yet.")+"</div>":"";
 return '<div class="vd-row vd-browse-row" data-vd-row="'+esc(c.id)+'" tabindex="-1" aria-label="'+esc(c.ko)+", "+esc(c.en)+", "+esc(strengthLabel(c))+'"><div class="vd-grow">'+
  '<span class="vd-row-ko" lang="ko"><b>'+esc(c.ko)+'</b></span> · <span class="vd-row-en">'+esc(c.en)+"</span>"+
  '<div class="vd-meta">'+esc(strengthLabel(c))+" · "+esc(c.src)+
  (c.due&&c.state!=="suspended"?" · returns "+esc(c.due):"")+
  (c.lapses?" · lapses "+c.lapses:"")+
  (c.tags.length?" · "+c.tags.map(esc).join(", "):"")+"</div>"+
  ((c.root||c.particle)?'<div class="vd-meta">'+
   [c.particle?"Particle: "+c.particle:"",c.root?"Root: "+c.root:""].filter(Boolean).map(esc).join(" · ")+"</div>":"")+
  hist+"</div>"+
  '<span class="vd-actions">'+
  '<button class="btn sm" type="button" data-vd-hear-card="'+esc(c.id)+'" aria-label="Hear '+esc(c.ko)+' ('+esc(c.en)+')">Hear</button>'+
  '<button class="btn sm" type="button" data-vd-history="'+esc(c.id)+'" aria-expanded="'+(historyId===c.id)+'" aria-label="History '+esc(c.ko)+' ('+esc(c.en)+')">History</button>'+
  '<button class="btn sm" type="button" data-vd-edit="'+esc(c.id)+'" aria-label="Edit '+esc(c.ko)+' ('+esc(c.en)+')">Edit</button>'+
  (c.state==="suspended"?
   '<button class="btn sm" type="button" data-vd-restore="'+esc(c.id)+'" aria-label="Restore '+esc(c.ko)+' ('+esc(c.en)+')">Restore</button>':
   '<button class="btn sm" type="button" data-vd-suspend="'+esc(c.id)+'" aria-label="Suspend '+esc(c.ko)+' ('+esc(c.en)+')">Suspend</button>')+
  '<button class="btn sm" type="button" data-vd-delete="'+esc(c.id)+'" aria-label="Delete '+esc(c.ko)+' ('+esc(c.en)+')">Delete</button>'+
  "</span></div>";
}
function renderBrowse(){
 var s=state();
 var q=browseQuery.trim().toLowerCase();
 var visible=s.cards.filter(function(c){
  return c.level!=="B1"||b1Open()});
 var list=visible.filter(function(c){
  if(browseFocusId)return c.id===browseFocusId;
  if(browseFilter==="leech"&&!isLeech(c)&&(c.tags||[]).indexOf("needs-simplify")<0)
   return false;
  if(browseFilter==="suspended"&&c.state!=="suspended")return false;
  if(browseFilter==="new"&&c.state!=="new")return false;
  return matchQuery(q,[c.ko,c.en,searchAliases(c.ko),c.ex,c.exEn,c.src,c.root,c.particle,
   (c.tags||[]).join(" "),(c.examples||[]).map(function(e){return e.ko+" "+e.en}).join(" ")]);
 }).sort(function(a,b){return String(a.due||"9999").localeCompare(String(b.due||"9999"))});
 var html='<div class="vd-head"><div><h2>Your words</h2>'+
  '<p class="hint" style="margin:0" aria-live="polite">'+(list.length!==visible.length?list.length+" of ":"")+visible.length+
   (visible.length===1?' word':' words')+' in your words. Search, edit, suspend or delete — deleting keeps a tombstone so sync does not bring it back. Words not added yet live in the waiting pool.</p></div>'+
  '<button class="btn" type="button" data-vd="home">Back</button></div>'+
  (audioNote?'<p class="vd-note" role="status">'+esc(audioNote)+"</p>":"")+
  '<div class="vd-tools"><input id="vdSearch" type="search" autocomplete="off" placeholder="Search Korean, English, source, tag" value="'+
  esc(browseQuery)+'" aria-label="Search words">'+
  '<span class="seg" role="group" aria-label="Filter words">'+
  [["all","All"],["new","New"],["leech","Needs fixing"],["suspended","Suspended"]]
   .map(function(o){
    return '<button type="button" data-vd-filter="'+o[0]+'" aria-pressed="'+
     (browseFilter===o[0])+'">'+o[1]+"</button>"}).join("")+"</span></div>";
 if(editId){
  var c=s.cards.find(function(x){return x.id===editId});
  if(c)html+=editForm(c);
 }
 html+='<div class="vd-card">'+
  (list.length?list.slice(0,100).map(cardRow).join("")+
   (list.length>100?'<p class="hint">Showing first 100 of '+list.length+
    ". Search to narrow down.</p>":"")
   :'<p>No words match. Add one, or pull words from the app.</p>')+"</div>"+
  '<div class="vd-card"><h3>Export / import</h3>'+
  '<p>JSON export keeps scheduling and review history. CSV is words plus scheduling columns. Import previews first, rejects garbage rows, and merges duplicates instead of doubling them.</p>'+
  '<div class="actions">'+
  '<button class="btn" type="button" data-vd="export-json">Export JSON</button>'+
  '<button class="btn" type="button" data-vd="export-csv">Export CSV</button>'+
  "</div>"+
  '<label class="vd-label" for="vdImportText">Import JSON or CSV (Korean, English, example, example English)</label>'+
  '<textarea id="vdImportText" rows="4" placeholder="Paste export JSON, or CSV lines">'+esc(importText)+'</textarea>'+
  '<div class="actions"><button class="btn" type="button" data-vd="import-preview">Preview import</button></div>'+
  (importPreview?'<div class="vd-import-preview" role="status"><p>'+importPreview.summary+"</p>"+
   '<div class="actions"><button class="btn primary" type="button" data-vd="import-apply"'+
   (importPreview.changes>0?"":" disabled title=\"Nothing to apply\"")+'>Apply import</button>'+
   '<button class="btn" type="button" data-vd="import-cancel">Cancel</button></div></div>':"")+
  "</div>";
 return html;
}
function editForm(c){
 return '<form class="vd-card vd-form" id="vdEditForm" data-id="'+esc(c.id)+'">'+
  "<h3>Edit word</h3>"+
  '<label class="vd-label">Korean<input name="ko" lang="ko" value="'+esc(c.ko)+'" required></label>'+
  '<label class="vd-label">Meaning (one meaning)<input name="en" value="'+esc(c.en)+'" required></label>'+
  '<label class="vd-label">Example sentence<input name="ex" lang="ko" value="'+esc(c.ex)+'"></label>'+
  '<label class="vd-label">Example meaning<input name="exEn" value="'+esc(c.exEn)+'"></label>'+
  '<label class="vd-label">Root note (back only)<input name="root" value="'+esc(c.root)+'"></label>'+
  '<label class="vd-label">Particle frame<input name="particle" value="'+esc(c.particle)+'"></label>'+
  '<label class="vd-label">Tags (comma separated)<input name="tags" value="'+esc(c.tags.join(", "))+'"></label>'+
  ((/\s/.test(c.ko)&&/[.!?]$/.test(c.ko))||(c.ex&&c.ex.indexOf(c.ko)<0)?
   '<p class="vd-hint">Check this card: the headword looks like a sentence, or the example does not contain it, so cloze may not work. Simplify the headword to the target word/chunk.</p>':"")+
  '<div class="actions"><button class="btn primary" type="submit">Save</button>'+
  '<button class="btn" type="button" data-vd="edit-cancel">Cancel</button></div></form>';
}
function renderAdd(){
 return '<div class="vd-head"><div><h2>Add a word</h2>'+
  '<p class="hint" style="margin:0">One meaning per card. It joins the new-word queue — up to 5 new words each weekday, so it may not appear today.</p></div>'+
  '<button class="btn" type="button" data-vd="home">Back</button></div>'+
  '<form class="vd-card vd-form" id="vdAddForm">'+
  '<label class="vd-label">Korean word or chunk<input name="ko" lang="ko" required placeholder="약속을 지키다"></label>'+
  '<label class="vd-label">Meaning<input name="en" required placeholder="to keep a promise"></label>'+
  '<label class="vd-label">Example sentence<input name="ex" lang="ko" placeholder="친구랑 한 약속을 꼭 지켜요."></label>'+
  '<label class="vd-label">Example meaning<input name="exEn" placeholder="I always keep promises with friends."></label>'+
  '<div class="actions"><button class="btn primary" type="submit">Add to 단어</button></div></form>';
}
function renderCandidates(){
 var all=candidates();
 var exact=candQuery?all.filter(function(c){return normKo(c.ko)===normKo(candQuery)}):[];
 var filtered=candSearch?all.filter(function(c){
  return matchQuery(candSearch,[c.ko,c.en,searchAliases(c.ko),c.ex,c.exEn,c.src,c.root,c.particle,(c.tags||[]).join(" ")])}):all;
 var cands=candQuery?exact:filtered.slice(0,30);
 var srcLabel={mistakes:"Mistakes",capture:"Capture",drama:"Drama line",
  saved:"Saved","pre-vocab":"과제 pre-vocab",story:"읽기 story",diary:"일기",
  course:"Course",frequency:"Frequency",requeue:"Back in queue"};
 var already=candQuery&&!exact.length?findCardByKo(candQuery):null;
 return '<div class="vd-head"><div><h2>Waiting pool</h2>'+
  '<p class="hint" style="margin:0">'+(candQuery?
   "In the waiting pool — not in your words yet. Adding joins the new-word queue (up to 5 new each weekday), so it may not appear today.":
   !all.length?"Nothing waiting right now. New words will appear here as you study.":
   candSearch&&!filtered.length?
    all.length+" word"+(all.length===1?"":"s")+" waiting. No matches for \u201c"+esc(candSearch)+"\u201d.":
   all.length+" word"+(all.length===1?"":"s")+" waiting. Showing "+cands.length+" of "+filtered.length+
   (candSearch?" matching":"")+". Mistakes first, then captures, 과제 pre-vocab, stories, diary and course words. "+
   "New sessions draw from this list automatically, five a weekday.")+'</p></div>'+
   (candQuery&&cands.length?'<button class="btn primary" type="button" id="vdDirectAdd" data-vd-add-cand="'+esc(cands[0].ko)+'" aria-label="Add '+esc(cands[0].ko)+" ("+esc(cands[0].en)+') to 단어">Add '+esc(cands[0].ko)+'</button>':"")+
   '<button class="btn" type="button" data-vd="home">Back</button></div>'+
   (candQuery?"":'<div class="vd-tools"><input id="vdCandSearch" type="search" autocomplete="off" placeholder="Search waiting pool — word, meaning, example, source or tag" value="'+esc(candSearch)+'" aria-label="Search waiting pool"></div>')+
   '<div class="vd-card">'+
   (cands.length?cands.map(function(c){
   return '<div class="vd-row" aria-label="'+esc(c.ko)+", "+esc(c.en)+'"><div class="vd-grow"><span class="vd-row-ko" lang="ko"><b>'+
    esc(c.ko)+'</b></span> · <span class="vd-row-en">'+esc(c.en)+"</span>"+
    '<div class="vd-meta">waiting pool · '+esc(srcLabel[c.src]||c.src)+
    (c.ex?' · <span lang="ko">'+esc(c.ex)+"</span>":"")+
    ((c.root||c.particle)?"<br>"+[c.particle?"Particle: "+c.particle:"",c.root?"Root: "+c.root:""].filter(Boolean).map(esc).join(" · "):"")+
    (candSearch?'<br>Matched: '+esc(matchReason(candSearch,
      [["Korean",c.ko],["meaning",c.en+" "+searchAliases(c.ko)],["example",c.ex],
       ["example meaning",c.exEn],["source",srcLabel[c.src]||c.src],
       ["root note",c.root],["particle frame",c.particle],
       ["tag",(c.tags||[]).join(" ")]])||"search"):"")+"</div></div>"+
    (candQuery?"":'<button class="btn sm" type="button" data-vd-add-cand="'+esc(c.ko)+'" aria-label="Add '+esc(c.ko)+" ("+esc(c.en)+') to 단어">Add</button>')+'</div>'
  }).join(""):already?
   "<p>That word is already in your words.</p>"+
   '<div class="actions"><button class="btn" type="button" data-vd="browse">Open Browse words</button></div>'
   :candSearch?"<p>No waiting words match that search.</p>"
   :"<p>Nothing waiting. New words will appear here as you study.</p>")+
  "</div>";
}
function render(){
 var b=box();if(!b)return;
 presentToken++;
 var html;
 if(view==="session")html=renderSession();
 else if(view==="browse")html=renderBrowse();
 else if(view==="add")html=renderAdd();
 else if(view==="candidates")html=renderCandidates();
 else if(view==="done")html=renderDone();
 else html=renderHome();
 b.innerHTML=html;
 wire();
  if(candFocusAdd&&view==="candidates"){
   candFocusAdd=false;
   var _da=$("vdDirectAdd");
   if(_da&&document.activeElement!==_da)_da.focus({preventScroll:true})}
  if(browseFocusRow&&view==="browse"){
   browseFocusRow=false;
   var _row=b.querySelector('[data-vd-row="'+browseFocusId+'"]');
   if(_row)_row.focus({preventScroll:true});}
  paintProgressStats();
}
function download(name,text,type){
 try{
  var blob=new Blob([text],{type:type||"application/json"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},400);
 }catch(e){toast("Export failed in this browser.")}
}
function exportJSON(){
 var s=state();
 return JSON.stringify({app:"oneul-vocab-drill",v:1,
  exportedAt:new Date().toISOString(),retention:s.retention,
  fsrs:s.fsrs,fsrsAt:s.fsrsAt,fsrsLastOptAt:s.fsrsLastOptAt,
  cards:s.cards,logs:s.logs,tomb:s.tomb,logTomb:s.logTomb},null,1);
}
function csvCell(x){return '"'+String(x==null?"":x).replace(/"/g,'""')+'"'}
function exportCSV(){
 var rows=[["ko","en","ex","exEn","src","tags","state","due","reps","lapses","root","particle","editedFields"]];
 state().cards.forEach(function(c){
  rows.push([c.ko,c.en,c.ex,c.exEn,c.src,c.tags.join(" "),c.state,c.due,
   c.reps,c.lapses,c.root,c.particle,(c.editedFields||[]).join(" ")])});
 return rows.map(function(r){return r.map(csvCell).join(",")}).join("\n");
}
function validImportCard(c){
 if(!c||typeof c!=="object")return "not a card";
 if(typeof c.ko!=="string"||typeof c.en!=="string")return "Korean/meaning must be text";
 var ko=c.ko.trim(),en=c.en.trim();
 if(!/[\uac00-\ud7a3]/.test(ko))return "Korean has no Hangul";
 if(!/[A-Za-z]/.test(en))return "meaning has no English";
 if(!cleanMeaning(en,ko))return "meaning is a prompt or placeholder";
 if(ko.length>120||en.length>240)return "too long";
 if(/^(ko|korean)$/i.test(ko)||/^english$/i.test(en))return "header row";
 return "";
}
function parseCSVRows(text){
 var rows=[],row=[],cur="",inQ=false;
 for(var i=0;i<text.length;i++){
  var ch=text[i];
  if(inQ){
   if(ch==='"'&&text[i+1]==='"'){cur+='"';i++}
   else if(ch==='"')inQ=false;else cur+=ch;
  }else if(ch==='"')inQ=true;
  else if(ch===","){row.push(cur);cur=""}
  else if(ch==="\n"||ch==="\r"){
   if(ch==="\r"&&text[i+1]==="\n")i++;
   row.push(cur);cur="";if(row.some(function(x){return x.trim()})||row.length>1)rows.push(row);row=[];
  }else cur+=ch;
 }
 row.push(cur);if(row.some(function(x){return x.trim()})||row.length>1)rows.push(row);
 return rows;
}
function parseImport(text){
 text=String(text||"").trim();
 if(!text)return{error:"Paste something first."};
 if(text.charAt(0)==="{"||text.charAt(0)==="["){
  var data;
  try{data=JSON.parse(text)}catch(e){return{error:"That JSON did not parse."}}
  var cards=Array.isArray(data)?data:(data.cards||[]);
  if(!Array.isArray(cards))return{error:"No cards found in that JSON."};
  if(!cards.length&&!(Array.isArray(data.logs)&&data.logs.length)&&
     !(Array.isArray(data.tomb)&&data.tomb.length)&&
     !(Array.isArray(data.logTomb)&&data.logTomb.length)&&!data.fsrs)
   return{error:"No cards found in that JSON."};
  return{cards:cards,logs:Array.isArray(data.logs)?data.logs:[],
   tomb:Array.isArray(data.tomb)?data.tomb:[],fsrs:data.fsrs||null,
   fsrsAt:+data.fsrsAt||0,fsrsLastOptAt:+data.fsrsLastOptAt||0,
   logTomb:Array.isArray(data.logTomb)?data.logTomb:[],dropped:0};
 }
 var rows=parseCSVRows(text),cards=[],dropped=0,rejected=[];
 rows.forEach(function(cells,i){
  cells=cells.map(function(x){return x.trim()});
  if(i===0&&/^(ko|korean)$/i.test(cells[0]||""))return;
  if(!cells[0]||!cells[1]){dropped++;
   if(rejected.length<5)rejected.push((cells.join(",")||"blank row")+
    " — "+(!cells[0]?"no Korean word":"no English meaning"));return}
  cards.push({ko:cells[0],en:cells[1],ex:cells[2]||"",exEn:cells[3]||"",
   src:cells[4]||"import",tags:(cells[5]||"").split(/\s+/).filter(Boolean),
   state:CARD_STATES.indexOf(cells[6])>=0?cells[6]:"new",
   due:validDay(cells[7])?cells[7]:"",reps:Math.floor(clampNum(cells[8],0,100000,0)),
   lapses:Math.floor(clampNum(cells[9],0,100000,0)),
   root:cells[10]||"",particle:cells[11]||"",
   editedFields:(cells[12]||"").split(/\s+/).filter(Boolean)});
 });
 if(!cards.length&&!dropped)
  return{error:"No CSV rows with Korean and English found."};
 return{cards:cards,logs:[],tomb:[],dropped:dropped,rejected:rejected};
}
function previewImport(){
 var ta=$("vdImportText");importText=ta?ta.value:importText;
 var parsed=parseImport(importText);
 if(parsed.error){toast(parsed.error);importPreview=null;render();
  var again=$("vdImportText");if(again)again.focus();return}
 var s=state(),fresh=0,merge=0,skip=parsed.dropped||0,seen={},seenId={},samples=[],rejected=(parsed.rejected||[]).slice();
 var tombAt={};
 (s.tomb||[]).concat(parsed.tomb||[]).forEach(function(t){
  if(t&&typeof t.id==="string"&&t.id)tombAt[t.id]=Math.max(tombAt[t.id]||0,+t.at||0)});
 parsed.cards.forEach(function(c){
  var why=validImportCard(c);
  if(why){skip++;if(rejected.length<5)rejected.push(String((c&&c.ko)||"?")+" — "+why);return}
  if(c.id&&typeof c.id==="string"){
   if(seenId[c.id]){skip++;if(rejected.length<5)rejected.push(c.ko+" — duplicate id in import");return}
   seenId[c.id]=1;
   if(tombAt[c.id]!==undefined&&tombAt[c.id]>=(+c.updatedAt||0)){
    skip++;if(rejected.length<5)rejected.push(c.ko+" — deleted (tombstone)");return}
  }
  var k=normKo(c.ko);
  if(samples.length<5)samples.push(c.ko+" — "+cleanGloss(c.en));
  if(seen[k]||findCardByKo(c.ko)||s.cards.some(function(x){return x.id===c.id}))merge++;
  else fresh++;
  seen[k]=1;
 });
 function dedupeIds(list,needCard){
  var seen={},out=[],bad=0,dup=0;
  (list||[]).forEach(function(x){
   if(!x||typeof x.id!=="string"||!x.id||(needCard&&(typeof x.cardId!=="string"||!x.cardId))){bad++;return}
   if(seen[x.id]){dup++;return}seen[x.id]=1;out.push(x)});
  return{list:out,bad:bad,dup:dup}}
 var logD=dedupeIds(parsed.logs,true),tombD=dedupeIds(parsed.tomb),ltD=dedupeIds(parsed.logTomb);
 var validLogList=logD.list;
 var badLogs=logD.bad+logD.dup;
 var knownLogs={},knownTomb={},knownLogTomb={};
 s.logs.forEach(function(l){knownLogs[l.id]=1});
 (s.logTomb||[]).forEach(function(t){knownLogTomb[t.id]=1});
 (s.tomb||[]).forEach(function(t){knownTomb[t.id]=1});
 var newLogs=validLogList.filter(function(l){
  return !knownLogs[l.id]&&!knownLogTomb[l.id]}).length;
 var newTomb=tombD.list.filter(function(t){return !knownTomb[t.id]}).length;
 var newLogTomb=ltD.list.filter(function(t){return !knownLogTomb[t.id]}).length;
 var knownCount=(validLogList.length-newLogs)+(tombD.list.length-newTomb)+(ltD.list.length-newLogTomb);
 skip+=badLogs+tombD.bad+tombD.dup+ltD.bad+ltD.dup;
 var fsrsChange=parsed.fsrs&&sanitizeFsrs(parsed.fsrs)&&
  (+parsed.fsrsAt||0)>(s.fsrsAt||0)?1:0;
 var changes=fresh+merge+newLogs+newTomb+newLogTomb+fsrsChange;
 importPreview={data:parsed,fresh:fresh,merge:merge,changes:changes,
  source:importText,
  summary:fresh+" new · "+merge+" merged into existing words · "+skip+" skipped"+
   (newLogs?" · "+newLogs+" new review logs":"")+(knownCount?" · "+knownCount+" already present":"")+
   (changes?". B1 cards import hidden until B1 unlock. Nothing changes until you apply."
    :". Nothing to apply.")+
   (samples.length?"<br>First rows: "+samples.map(esc).join(" · "):"")+
   (rejected.length?"<br>Rejected: "+rejected.map(esc).join(" · "):"")};
 render();
 if(changes>0){
  var apply=document.querySelector('[data-vd="import-apply"]');
  if(apply)apply.focus({preventScroll:true});
 }else{
  var taAgain=$("vdImportText");
  if(taAgain)taAgain.focus({preventScroll:true});
 }
}
function applyImport(){
 if(!importPreview||!(importPreview.changes>0))return;
 var parsed=importPreview.data,s=state(),before=s.cards.length;
 var cleanCards=parsed.cards.filter(function(c){return !validImportCard(c)});
 var incoming=sanitizeState({retention:s.retention,cards:cleanCards,
  logs:parsed.logs,tomb:parsed.tomb,fsrs:parsed.fsrs||null,
  fsrsAt:parsed.fsrsAt||0,fsrsLastOptAt:parsed.fsrsLastOptAt||0,
  logTomb:parsed.logTomb||[]});
 var merged=mergeVocab({vocabDrill:s},{vocabDrill:incoming});
 if(merged)meta().vocabDrill=merged;
 var added=state().cards.length-before;
 importPreview=null;importText="";optPreview=null;invalidateSearchCache();touch();save();
 toast(added>0||cleanCards.length?"Import applied. Duplicates were merged, not doubled.":
  "Nothing valid to import — nothing changed.");
 render();
}
function wire(){
 var b=box();if(!b)return;
 b.querySelectorAll("[data-vd]").forEach(function(el){
  el.onclick=function(){
   var act=el.dataset.vd,card=currentCard();
   if(act==="start")startSession();
   else if(act==="home"){stopAudio();clearImportDraft();editId=null;historyId=null;candSearch="";view="home";render();scrollPaneTop()}
   else if(act==="browse"){stopAudio();enterBrowse();render();scrollPaneTop()}
   else if(act==="browse-leech"){enterBrowse();browseFilter="leech";render();scrollPaneTop()}
   else if(act==="add"){clearImportDraft();view="add";render();scrollPaneTop()}
   else if(act==="candidates"){clearImportDraft();enterCandidates();render();scrollPaneTop()}
   else if(act==="reveal"){
    revealed=true;persistPresent();render();
    if(card&&window.KoreanAudio&&
     ((KoreanAudio.isCached&&KoreanAudio.isCached(card.ko.replace(/[.!?]+$/,"")))||
      (KoreanAudio.supertonicReady&&KoreanAudio.supertonicReady())))
     playKo(card.ko,0.9);
    var g=b.querySelector("[data-vd-grade='3']:not(:disabled)")||
     b.querySelector("[data-vd-grade]:not(:disabled)");
    if(g)g.focus({preventScroll:true});
   }
   else if(act==="hint"){
    if(card&&currentMod(card)==="listening"&&audioUnavailable){
     showText=true;audioFallback=true;
    }else{hintUsed=true;if(card&&currentMod(card)==="listening")showText=true}
    persistPresent();render();
   }
   else if(act==="hear"&&card)playKo(card.ko,0.9);
   else if(act==="hear-slow"&&card)playKo(card.ko,0.65);
   else if(act==="hear-ex"&&card&&card.ex)playKo(card.ex,0.9);
   else if(act==="mic")micHint();
   else if(act==="new-words-seen"){var ss=state().session;
    if(ss){ss.newWordsSeen=true;ss.ver=(ss.ver||0)+1;touch();save()}render()}
   else if(act==="toggle-ex-en"){exEnShown=!exEnShown;persistPresent();
    try{if(window.__ksbFlushProg)window.__ksbFlushProg()}catch(e){}render()}
   else if(act==="undo")undoGrade();
   else if(act==="bury")buryCurrent();
   else if(act==="suspend-current")suspendCurrent();
   else if(act==="leave"){stopAudio();clearImportDraft();editId=null;historyId=null;candSearch="";view="home";render();scrollPaneTop()}
   else if(act==="export-json")
    download("oneul-vocab-drill.json",exportJSON());
   else if(act==="export-csv")
    download("oneul-vocab-drill.csv",exportCSV(),"text/csv");
   else if(act==="import-preview")previewImport();
   else if(act==="import-apply")applyImport();
   else if(act==="import-cancel"){importPreview=null;render();var ta2=$("vdImportText");if(ta2)ta2.focus()}
   else if(act==="edit-cancel"){
    editId=null;
    view=(editReturn==="session"&&state().session)?"session":"browse";
    render();
   }
  };
 });
 b.querySelectorAll("[data-vd-grade]").forEach(function(el){
  el.onclick=function(){gradeCard(+el.dataset.vdGrade)};
 });
 b.querySelectorAll("[data-vd-opt]").forEach(function(el){
  el.onclick=function(){
   var act=el.dataset.vdOpt;
   if(act==="check"&&!optBusy){
    optBusy=true;optMsg="";render();
    setTimeout(function(){
     var r;
     try{r=computeOptimisation()}
     catch(e){r={ok:false,message:"The check failed safely. Nothing changed."}}
     optBusy=false;
     if(r.ok){optPreview=r;optMsg=""}
     else{optPreview=null;optMsg=r.message||"Nothing changed."}
     render();
    },30);
   }
   else if(act==="apply")applyOptimisation();
   else if(act==="cancel"){optPreview=null;optMsg="";render()}
   else if(act==="revert")revertOptimisation();
  };
 });
 b.querySelectorAll("[data-vd-ret]").forEach(function(el){
  el.onclick=function(){
   var s=state();s.retention=+el.dataset.vdRet;
   s.retentionAt=Date.now();optPreview=null;touch();save();render();
   toast("Retention preset saved. Future scheduling only.");
  };
 });
 b.querySelectorAll("[data-vd-filter]").forEach(function(el){
  el.onclick=function(){browseFilter=el.dataset.vdFilter;browseFocusId="";render();var n=b.querySelector('[data-vd-filter="'+browseFilter+'"]');if(n)n.focus({preventScroll:true})};
 });
 var imp=$("vdImportText");
 if(imp)imp.oninput=function(){
  importText=imp.value;
  if(importPreview&&importPreview.source!==importText){
   importPreview=null;
   var stale=b.querySelector(".vd-import-preview");
   if(stale)stale.remove();
  }
 };
 var candS=$("vdCandSearch");
 if(candS)candS.oninput=function(){
  candSearch=candS.value;var pos=candS.selectionStart;render();
  var again=$("vdCandSearch");
  if(again){again.focus();try{again.setSelectionRange(pos,pos)}catch(e){}}
 };
 var search=$("vdSearch");
 if(search)search.oninput=function(){
  browseQuery=search.value;browseFocusId="";
  var pos=search.selectionStart;
  render();
  var again=$("vdSearch");
  if(again){again.focus();try{again.setSelectionRange(pos,pos)}catch(e){}}
 };
 function cardById(id){
  return state().cards.find(function(c){return c.id===id})||null;
 }
 b.querySelectorAll("[data-vd-edit]").forEach(function(el){
  el.onclick=function(){
   editReturn=view;
   browseQuery="";browseFilter="all"; /* stale search must not hide it */
   editId=el.dataset.vdEdit;view="browse";render();
   var f=$("vdEditForm");
   if(f)f.scrollIntoView({block:"start"});
  };
 });
 b.querySelectorAll("[data-vd-history]").forEach(function(el){
  el.onclick=function(){
   historyId=historyId===el.dataset.vdHistory?null:el.dataset.vdHistory;
   render();var n=b.querySelector('[data-vd-history="'+el.dataset.vdHistory+'"]');
   if(n)n.focus({preventScroll:true});
  };
 });
 b.querySelectorAll("[data-vd-hear-card]").forEach(function(el){
  el.onclick=function(){var c=cardById(el.dataset.vdHearCard);
   if(c)playKo(c.ko,0.9)};
 });
 b.querySelectorAll("[data-vd-suspend]").forEach(function(el){
  el.onclick=function(){var c=cardById(el.dataset.vdSuspend);
   if(c){suspendCard(c,"");render();var n=b.querySelector('[data-vd-restore="'+c.id+'"]');if(n)n.focus({preventScroll:true})}};
 });
 b.querySelectorAll("[data-vd-suspend30]").forEach(function(el){
  el.onclick=function(){var c=cardById(el.dataset.vdSuspend30);
   if(c){suspendCard(c,addDaysKey(todayKey(),30));render();
    toast("Suspended for 30 days. It will return on a weekday after that.")}};
 });
 b.querySelectorAll("[data-vd-restore]").forEach(function(el){
  el.onclick=function(){var c=cardById(el.dataset.vdRestore);
   if(c){c.state=c.reps?"review":"new";c.suspendedUntil="";
    if(c.state==="review"&&(!c.due||c.due<todayKey()))
     c.due=nextWeekdayKey(todayKey());
    c.updatedAt=Date.now();c.rev=(c.rev||0)+1;touch();save();render();
    var n=b.querySelector('[data-vd-suspend="'+c.id+'"]');if(n)n.focus({preventScroll:true})}};
 });
 b.querySelectorAll("[data-vd-delete]").forEach(function(el){
  el.onclick=function(){var c=cardById(el.dataset.vdDelete);
   if(c&&confirm("Delete "+c.ko+" from 단어? Sync will keep it deleted."))
    {deleteCard(c);render();var h=b.querySelector("h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}};
 });
 b.querySelectorAll("[data-vd-add-cand]").forEach(function(el){
  el.onclick=function(){
   if(vdAdding)return;vdAdding=true;candFocusAdd=false;
   b.querySelectorAll("[data-vd-add-cand]").forEach(function(x){x.disabled=true});
   var cand=candidates().find(function(c){
    return normKo(c.ko)===normKo(el.dataset.vdAddCand)});
   if(!cand){vdAdding=false;render();
    var cs0=$("vdCandSearch");
    if(cs0)cs0.focus({preventScroll:true});
    else{var h0=b.querySelector("h2");if(h0){h0.tabIndex=-1;h0.focus({preventScroll:true})}}
    return}
   var wasFiltered=!!candQuery;
   var r=addCandidate(cand,false);
   vdAdding=false;
   if(wasFiltered&&r.ok&&r.card){
    enterBrowse();browseQuery=r.card.ko;browseFocusId=r.card.id;
    browseKeep=Date.now()+2000;browseFocusRow=true;render();
   }else{render();
    /* Never focus the next Add: a stray Enter would add another word. */
    var cs=$("vdCandSearch");
    if(cs){cs.focus({preventScroll:true});
     try{cs.setSelectionRange(cs.value.length,cs.value.length)}catch(e){}}
    else{var h=b.querySelector("h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
   }
  };
 });
 var addForm=$("vdAddForm");
 if(addForm)addForm.onsubmit=function(e){
  e.preventDefault();
  var fd=new FormData(addForm);
  var r=addCandidate({ko:String(fd.get("ko")||"").trim(),
   en:String(fd.get("en")||"").trim(),
   ex:String(fd.get("ex")||"").trim(),
   exEn:String(fd.get("exEn")||"").trim(),src:"manual",tags:["manual"]},false);
  if(r.ok){enterBrowse();if(r.card){browseQuery=r.card.ko;browseFocusId=r.card.id;browseFocusRow=true}render()}
 };
 var editFormEl=$("vdEditForm");
 if(editFormEl)editFormEl.onsubmit=function(e){
  e.preventDefault();
  var c=cardById(editFormEl.dataset.id);if(!c)return;
  var fd=new FormData(editFormEl);
  var ko=String(fd.get("ko")||"").trim(),en=String(fd.get("en")||"").trim();
  if(!ko||!en){toast("Korean and meaning are both needed.");return}
  var dup=state().cards.find(function(x){
   return x.id!==c.id&&normKo(x.ko)===normKo(ko)});
  if(dup){toast("Another card already has "+ensurePeriod(ko)+" Edit that one instead.");return}
  var next={ko:ko,en:en,
   ex:String(fd.get("ex")||"").trim(),
   exEn:String(fd.get("exEn")||"").trim(),
   root:String(fd.get("root")||"").trim(),
   particle:String(fd.get("particle")||"").trim(),
   tags:String(fd.get("tags")||"").split(",")
    .map(function(t){return t.trim()}).filter(Boolean).slice(0,8)};
  c.editedFields=Array.from(new Set((c.editedFields||[]).concat(
   Object.keys(next).filter(function(f){
    return JSON.stringify(c[f])!==JSON.stringify(next[f])}))));
  /* An example edit must never let repair/sync drop or replace the
     translation the user kept in the form. */
  if(next.exEn&&c.editedFields.indexOf("exEn")<0&&
     (c.editedFields.indexOf("ex")>=0||next.exEn===c.exEn))
   c.editedFields.push("exEn");
  Object.assign(c,next);
  c.irregular=IRREGULAR[ko]||c.irregular;
  c.updatedAt=Date.now();c.rev=(c.rev||0)+1;editId=null;invalidateSearchCache();touch();save();
  try{if(window.__ksbFlushProg)window.__ksbFlushProg()}catch(e){}
  /* back to the session card, hint cap and reveal state intact */
  view=(editReturn==="session"&&state().session)?"session":"browse";
  render();
  toast("Saved.");
 };
}
function paintProgressStats(){
 var host=$("pg");if(!host)return;
 var el=$("vdProgressStats");
 if(!el){
  el=document.createElement("section");
  el.id="vdProgressStats";el.className="card vd-progress";
  var acts=host.querySelector(".pg-actions");
  if(acts)host.insertBefore(el,acts);else host.appendChild(el);
 }
 var st=stats();
 if(!st.total){
  el.innerHTML="<h2>단어 · app vocab drill</h2><p class=\"hint\">No words yet. "+
   "과제 → 단어 (under 과제) starts with words from your mistakes, 과제 and saved phrases.</p>";
  return;
 }
 el.innerHTML="<h2>단어 · app vocab drill</h2>"+
  statsLine(st,true)+
  '<p class="hint" aria-label="Review forecast, up to '+REV_CAP+
  ' reviews a day plus up to '+NEW_CAP+' new. '+
  st.forecast.map(function(f){return f.day+": "+f.n}).join(", ")+
  '">Next weekdays (today included; holidays count as '+
  "weekdays here — missed days just move along, no debt), up to "+
  REV_CAP+" reviews a day (plus up to "+NEW_CAP+" new = "+PRES_CAP+
  " max): "+
  st.forecast.map(function(f){
   var d=parseKey(f.day);
   var lbl=f.day===todayKey()?"Today":
    d?d.toLocaleDateString([],{weekday:"short",day:"numeric",month:"short"}):f.day;
   return esc(lbl)+": "+f.n}).join(" · ")+"</p>"+
  '<p class="hint">Scheduling optimiser: '+
  (function(){var o=optimiserStatus();
   return o.optimised?("tuned from "+o.fsrs.reviews+
     " review"+(o.fsrs.reviews===1?"":"s")+" — revert in 과제 → 단어 (under 과제)")
    :o.unlocked?"unlocked — check in 과제 → 단어 (under 과제)"
    :("locked until "+OPT_MIN_REVIEWS+" reviews ("+o.reviews+" review"+(o.reviews===1?"":"s")+" so far)")})()+
  "</p>"+
  (st.reviews30?
   '<p class="hint">By type (first try on each return day): '+MODS.map(function(m){
    var ms=st.modStats[m];
    return MOD_LABEL[m]+" "+(ms.pass===null?"—":ms.pass+"%")+
     " ("+ms.n+(ms.n===1?" first try on a return day":" first tries on return days")+")"}).join(" · ")+"</p>"
   :'<p class="hint">By type: no return days yet — today\'s introductions '+
    "count here when they come back on a later weekday.</p>");
}
document.addEventListener("keydown",function(e){
 var p=pane();
 if(!p||p.hidden||view!=="session")return;
 var t=e.target;
 if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||
  t.isContentEditable))return;
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 var card=currentCard();if(!card)return;
 if((e.key===" "||e.key==="Enter")&&!revealed){
  e.preventDefault();revealed=true;persistPresent();render();
  if(window.KoreanAudio&&
   ((KoreanAudio.isCached&&KoreanAudio.isCached(card.ko.replace(/[.!?]+$/,"")))||
    (KoreanAudio.getEngine&&KoreanAudio.getEngine()==="builtin"&&
     KoreanAudio.supertonicReady&&KoreanAudio.supertonicReady())))
   playKo(card.ko,0.9);
  var g=pane().querySelector("[data-vd-grade='3']:not(:disabled)")||
   pane().querySelector("[data-vd-grade]:not(:disabled)");
  if(g)g.focus({preventScroll:true});
 }else if(revealed&&["1","2","3","4"].indexOf(e.key)>=0){
  e.preventDefault();
  if(hintUsed&&+e.key>2){toast("Hint used — capped at Effort.");return}
  gradeCard(+e.key);
 }else if(e.key==="r"||e.key==="R"){
  if(!revealed&&currentMod(card)==="production"&&!hintUsed){
   var cid=card.id;
   playKo(card.ko,0.9,{onOk:function(){
    var c=currentCard();
    if(c&&c.id===cid&&!revealed&&!hintUsed){hintUsed=true;persistPresent();render();
     toast("Hearing the answer counts as a hint — capped at Effort.")}}});
   /* cap as soon as audio is known available, not only after it ends */
   if(audioReady(card.ko)&&!revealed&&!hintUsed){
    hintUsed=true;persistPresent();
    toast("Hearing the answer counts as a hint — capped at Effort.")}
  }else playKo(card.ko,0.9);
 }else if(e.key==="u"||e.key==="U"){
  undoGrade();
 }
});
window.addEventListener("ksb-supertonic-status",function(e){
 if(audioUnavailable&&e.detail&&e.detail.state==="ready"){
  audioUnavailable=false;audioNote="";render()}});
function openVocab(){
 var nav=document.querySelector('[data-screen="practice"]');
 if(nav)nav.click();
 var tab=$("tab-vocab");
 if(tab)tab.click();
}
function paintHomeLink(){
 var card=$("opHomeCard");if(!card||$("vdHomeBtn"))return;
 var row=card.querySelector(".op-home-row")||card;
 var b=document.createElement("button");
 b.type="button";b.className="btn";b.id="vdHomeBtn";
 b.textContent="단어";
 b.title="단어 — up to "+NEW_CAP+" new + "+REV_CAP+" reviews on weekdays";
 b.onclick=openVocab;
 row.appendChild(b);
}
function repairSentenceCards(){
 var changed=false;
 state().cards.forEach(function(c){
  if(repairCardFields(c)){c.rev=(c.rev||0)+1;c.updatedAt=Date.now();changed=true}
 });
 if(changed){touch();save();invalidateSearchCache()}
}
function resetEntry(){
 /* Entering 단어 lands on the landing, not a stale sub-view: clear
    searches/filters/edit/import draft and scroll. An in-progress
    session itself is preserved (Continue on the landing).
    Intentional global-search landings set browseKeep/candKeep. */
 if(Date.now()<=Math.max(browseKeep,candKeep))return false;
 view="home";browseQuery="";browseFilter="all";browseFocusId="";
 historyId=null;editId=null;candQuery="";candSearch="";
 importText="";importPreview=null;candFocusAdd=false;micHeard="";audioNote="";optMsg="";optPreview=null;
 clearSr();stopAudio();
 var p=pane();if(p)p.scrollTop=0;
 return true;
}
function init(){
 state();repairSentenceCards(); /* create/sanitize namespace early so backup carries it */
 try{recoverFromSnapshots()}catch(e){}
 browseQuery="";browseFilter="all";importText="";importPreview=null;
 clearSr();render();
 var p0=pane();if(p0)p0.scrollTop=0;
 paintHomeLink();
 var grid=$("dashGrid");
 if(grid&&window.MutationObserver)
  new MutationObserver(function(){paintHomeLink()})
   .observe(grid,{childList:true,subtree:true});
 var p=pane();
 if(p&&window.MutationObserver)
  new MutationObserver(function(){
   if(!p.hidden){
    try{recoverFromSnapshots()}catch(e){}
    resetEntry();
    p.scrollTop=0;
    render();
   }else{
    clearSr();
    /* switchTab/showScreen already stopped audio; stopping in this async
       observer would kill the next tab autoplay. */
    importText="";importPreview=null;micHeard="";audioNote="";optMsg="";optPreview=null;
   }})
   .observe(p,{attributes:true,attributeFilter:["hidden"]});
 var pg=$("pane-progress");
 if(pg&&window.MutationObserver){
  new MutationObserver(function(){if(!pg.hidden)paintProgressStats()})
   .observe(pg,{attributes:true,attributeFilter:["hidden"]});
  /* renderProgress rewrites #pg; re-seat the stats card after it */
  var pgBox=$("pg");
  if(pgBox)new MutationObserver(function(){
   if(!pg.hidden&&!$("vdProgressStats"))paintProgressStats();
  }).observe(pgBox,{childList:true});
 }
 document.addEventListener("click",function(e){
  var scr=e.target.closest?e.target.closest("[data-screen]"):null;
  if(scr&&scr.dataset.screen!=="practice")clearImportDraft();
  var t=e.target.closest?e.target.closest("[data-tab]"):null;
  if(t&&t.dataset.tab!=="vocab"){
   clearImportDraft();
   /* switchTab/showScreen stop audio; stopping here kills next-tab autoplay */}
  /* Re-tapping 단어 while already in it returns to the landing. */
  var nav=e.target.closest?
   e.target.closest('[data-tab="vocab"],[data-vocab-nav]'):null;
  if(nav&&pane()&&!pane().hidden&&resetEntry()){
   render();pane().scrollTop=0;
  }
 });
 document.addEventListener("visibilitychange",function(){
  if(document.hidden){
   try{if(window.KoreanAudio)window.KoreanAudio.stop()}catch(e){}
   save();
  }
 });
}
window.__ksbVocab={state:state,render:render,start:startSession,
 candidates:candidates,add:addCandidate,plan:sessionPlan,stats:stats,
 grade:gradeCard,undo:undoGrade,exportJSON:exportJSON,exportCSV:exportCSV,
 parseImport:parseImport,fsrsNext:fsrsNext,intervalFor:intervalFor,
 retrievability:retrievability,dueDateFor:dueDateFor,
 sanitize:sanitizeState,merge:mergeVocab,repairCard:repairCardFields,
 rootFor:rootFor,particleFor:particleFor,cleanCandidate:cleanCandidate,searchAliases:searchAliases,
 optimiser:{status:optimiserStatus,compute:computeOptimisation,
  apply:applyOptimisation,revert:revertOptimisation,
  fit:fitWeights,replayLoss:function(logs,w,retention){
   return lossSplit(replayPoints(logs,w||W,retention||state().retention))},
  validWeights:validWeights,
  defaults:function(){return W_DEFAULT.slice()},
  weights:function(){return W.slice()},
  preview:function(){return optPreview}},
 setView:function(v){if(v==="browse")enterBrowse();else view=v;render()},
 recover:recoverFromSnapshots,
 searchWords:function(q){
  q=String(q||"").trim();if(!q)return[];
  var out=[],seen={};
  state().cards.forEach(function(c){
   if(c.level==="B1"&&!b1Open())return;
   if(matchQuery(q,[c.ko,c.en,searchAliases(c.ko),c.ex,c.exEn,c.src,c.root,c.particle,(c.tags||[]).join(" ")])){
    seen[normKo(c.ko)]=1;
    out.push({ko:c.ko,en:c.en,pool:"words",id:c.id,src:c.src})}});
  candidates().forEach(function(c){
   if(seen[normKo(c.ko)])return;
   if(matchQuery(q,[c.ko,c.en,searchAliases(c.ko),c.ex,c.exEn,c.src,c.root,c.particle,(c.tags||[]).join(" ")]))
    out.push({ko:c.ko,en:c.en,pool:"waiting",src:c.src})});
  return out.slice(0,10);
 },
 search:function(hit){
  if(hit&&typeof hit==="object"&&hit.pool==="waiting"){
   view="candidates";candQuery=hit.ko;candKeep=Date.now()+2000;candFocusAdd=true;render();return;
  }
  enterBrowse();
  browseQuery=String((hit&&hit.ko)||hit||"");
  browseFocusId=(hit&&hit.id)||"";
  browseKeep=Date.now()+2000;render();
 },
 get view(){return view},get revealed(){return revealed}};
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();
