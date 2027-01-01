
/* ===== Course module: school chapters (2026-12-16; B1 Entry Test replaces placement/chapter test) =====
   Curriculum order/topics follow HowtoStudyKorean (credited in UI, lessons
   linked out). All in-app explanations, examples and questions are original.
   State: prog.meta.course (rides in backups via prog). */
(function(){
"use strict";
const D=window.__COURSE_DATA__||{};
const LESSONS=D.lessons||[], PLACEMENT=(D.placement&&D.placement.questions)||[],
      LOCKIN=D.lockin||[], MAP=D.map||{units:[]}, AUDIO=D.audio||{};
const $id=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const DAY=864e5;
const lessonByN=n=>LESSONS.find(l=>l.n===n);
const mapLesson=n=>{for(const u of MAP.units)for(const c of u.chapters)for(const l of c.lessons)if(l.n===n)return l;return null};
const QBYID={};
PLACEMENT.forEach(q=>QBYID[q.id]=q);
LESSONS.forEach(l=>{l.checks.forEach(q=>QBYID[q.id]=q);l.homework.forEach(q=>QBYID[q.id]=q)});
LOCKIN.forEach(q=>{QBYID[q.id]=q;if(q.repair)QBYID[q.id+"-repair"]=Object.assign({id:q.id+"-repair",lesson:q.lesson},q.repair)});

function C(){
 const m=window.__ksbApp.ensureMeta();
 if(!m.course||typeof m.course!=="object")m.course={};
 const c=m.course;
 c.lessons=c.lessons&&typeof c.lessons==="object"?c.lessons:{};
 c.lockin=c.lockin&&typeof c.lockin==="object"?c.lockin:{attempts:0,wins:0,best:0,cleared:false};
 c.review=Array.isArray(c.review)?c.review:[];
 return c;
}
function save(){const c=C();c.updatedAt=Date.now();if(c.run)c.run.updatedAt=Date.now(); try{window.__ksbApp.saveProg()}catch(e){}}
function courseResumeInfo(){const c=C();
 if(c.run&&Array.isArray(c.run.ids)&&c.run.ids.length&&c.run.kind!=="placement"&&c.run.kind!=="lockin"){const r=c.run;
  const title=r.kind==="lesson"?("Lesson "+r.lesson+" "+(r.phase||"checks")):r.kind==="repair"?"Repair round":"Course review";
  return{title,detail:"Question "+Math.min((r.index||0)+1,r.ids.length)+" of "+r.ids.length,updatedAt:r.updatedAt||r.startedAt||c.updatedAt}}
 if(c.lessonView&&LESSONS.some(l=>l.n===c.lessonView.n))return{title:"Lesson "+c.lessonView.n,detail:"Step: "+(c.lessonView.step||"vocab"),updatedAt:c.lessonView.updatedAt||c.updatedAt};
 return null}
function courseXpWeight(run){try{const qs=(run.ids||[]).map(id=>QBYID[id]).filter(Boolean);if(!qs.length)return 0.5;
 const w=qs.reduce((s,q)=>s+(q.type==="type"?1:q.type==="build"?0.25:0.5),0)/qs.length;return Math.round(w*100)/100}catch(e){return 0.5}}
function award(n,opts){try{return window.__ksbApp.awardXP(n,null,Object.assign({mode:"course",kind:"completion",round:true},opts||{}))}catch(e){return 0}}
function noteAnswer(){try{window.__ksbApp.noteAnswerDay()}catch(e){}}
const sfx={good:()=>window.__ksbSfx&&window.__ksbSfx.correct(),
 bad:()=>window.__ksbSfx&&window.__ksbSfx.wrong(),
 combo:()=>window.__ksbSfx&&window.__ksbSfx.delayed("combo",100),
 done:()=>window.__ksbSfx&&window.__ksbSfx.xp(),
 unlock:()=>window.__ksbSfx&&window.__ksbSfx.delayed("unlock",220,{force:true})};

let courseAudioEl=null;
function playKo(text){
 if(AUDIO[text]){
  try{ if(courseAudioEl)courseAudioEl.pause();
   courseAudioEl=new Audio(""+AUDIO[text]);if(window.__ksbApplyAudioSpeed)window.__ksbApplyAudioSpeed(courseAudioEl);
   courseAudioEl.play(); return;
  }catch(e){}
 }
 if(window.KoreanAudio&&window.KoreanAudio.has(text)){
  window.KoreanAudio.playText(text,.9,{onMissing:()=>toastNoAudio()}); return;
 }
 toastNoAudio();
}
function toastNoAudio(){if(window.toast)window.toast("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice, or use the linked lesson recordings.")}
function hearBtn(text,label){return `<button class="btn sm" type="button" data-course-hear="${E(text)}">▶ ${E(label||"Hear it")}</button>`}

/* ---------- progress helpers ---------- */
const lessonState=n=>C().lessons[n]||{};
const lessonDone=n=>!!lessonState(n).completedAt;
const chapterLessonsDone=()=>LESSONS.filter(l=>l.n<=33&&lessonDone(l.n)).length;
const placementDone=()=>!!(C().placement&&C().placement.done);
const chapterUnlocked=()=>true; /* placement test replaced by B1 Entry Test: Chapter 1 lessons are open in order */
function lessonUnlocked(n){
 if(n>=34&&!(window.__ksbB1&&window.__ksbB1.status().unlocked))return false;
 if(!chapterUnlocked())return false;
 const idx=LESSONS.findIndex(l=>l.n===n);
 return idx<=0||lessonDone(LESSONS[idx-1].n)||lessonDone(n);
}
function queueReview(q,lesson){
 const c=C(),id=q.id;
 if(!c.review.some(r=>r.id===id))c.review.push({id,lesson:lesson||q.lesson||null,due:Date.now()+DAY,misses:1});
 else c.review.forEach(r=>{if(r.id===id){r.misses++;r.due=Date.now()+DAY}});
}
function clearReview(id){const c=C();c.review=c.review.filter(r=>r.id!==id)}

/* ---------- views ---------- */
let view={name:"home"};
function root(){return $id("courseRoot")}
function render(){
 const r=root(); if(!r)return;
 try{const c=C();if(c.run&&(c.run.kind==="placement"||c.run.kind==="lockin")){c.run=null;save();if(view.name==="quiz")view={name:"home"}}
  if(view.name==="lesson"){const lv={n:view.n,step:view.step||"vocab",updatedAt:Date.now()};
  if(!c.lessonView||c.lessonView.n!==lv.n||c.lessonView.step!==lv.step){c.lessonView=lv;save()}}}catch(e){}
 if(view.name==="lesson")return renderLesson(view.n,view.step||"vocab");
 if(view.name==="quiz")return renderQuiz();
 if(view.name==="result")return renderResult(view.result);
 renderHome();
}
function creditLine(){
 return `<p class="asg-credit">Lesson order and topics follow HowtoStudyKorean; explanations, examples and questions here are original.</p>`;
}
function renderHome(){
 const c=C(),done=chapterLessonsDone();
 const due=c.review.filter(r=>r.due<=Date.now()).length;
 const nextLesson=LESSONS.find(l=>l.n<=33&&!lessonDone(l.n));
 const _resume=courseResumeInfo();
 const startCard=`<div class="card"><span class="eyebrow">Start here · Chapter 1</span>
   <h2>${nextLesson?`Lesson ${nextLesson.n} · ${E(nextLesson.title)}`:"Chapter 1 complete"}</h2>
   <p>${done}/8 lessons done. Work through Lessons 26–33 in order — study, checks and homework in each lesson.</p>
   <div class="course-actions">${nextLesson?`<button class="btn ${_resume?"":"primary"}" data-course-lesson="${nextLesson.n}" type="button">${_resume?"Lesson":"Start Lesson"} ${nextLesson.n}</button>`
    :`<button class="btn ${_resume?"":"primary"}" data-course-act="entry" type="button">B1 Entry Test</button>`}</div></div>`;
 const lessonRows=LESSONS.filter(l=>l.n<34||(window.__ksbB1&&window.__ksbB1.unlocked())).map(l=>{
  const st=lessonState(l.n),un=lessonUnlocked(l.n);
  return `<button class="lesson-row ${st.completedAt?"done":""}" type="button" data-course-lesson="${l.n}" ${un?"":"disabled"}>
   <span class="lesson-num">${st.completedAt?"✓":l.n}</span>
   <span class="lr-main"><b>Lesson ${l.n} · ${E(l.title)}${l.n>=34?" · B1":""}</b><small>${l.n>=34&&!un?"🔒 B1 content — unlocks when B1 content is unlocked (ready to start B1)":E(l.topic)+" — "+E(l.goal)}</small></span>
   <span class="chev">${un?"›":"🔒"}</span></button>`;
 }).join("");
 const b1Open=!!(window.__ksbB1&&window.__ksbB1.unlocked());
 const entryCard=`<div class="card lockin-banner"><span class="eyebrow">B1 Entry Test</span>
  <h2>${b1Open?"B1 unlocked":"Unlock B1"}</h2>
  <p>${b1Open?"B1 content is unlocked — ready to start B1. Lessons 34–49 are open below."
    :"The only way to unlock B1. Listening 15% · Reading 30% · Writing 30% · Speaking 25%. Pass with 80% overall, 70% in every section, and 9/10 particles. Starting counts as an attempt; a retake needs 3 days and 30 more study minutes."}</p>
  <div class="course-actions"><button class="btn" data-course-act="entry" type="button">B1 Entry Test</button></div></div>`;
 const reviewCard=due?`<div class="card"><span class="eyebrow">Homework review</span>
  <h2>${due} item${due===1?"":"s"} due</h2><p>Mistakes you made, back for another try.</p>
  <div class="course-actions"><button class="btn" data-course-act="review" type="button">Review now</button></div></div>`:"";
 root().innerHTML=`<div class="course-wrap">
  <h1 class="scr">Course</h1>
  <p class="sub">Lessons with chapters, like school. Study the lesson, do the checks and homework. B1 unlocks with the B1 Entry Test.</p>
  ${creditLine()}
  ${_resume?`<div class="card"><span class="eyebrow">In progress</span><h2>${E(_resume.title)}</h2><p>${E(_resume.detail)}</p><div class="course-actions"><button class="btn primary" data-course-resume type="button">Continue</button></div></div>`:""}
  <div class="course-grid">${startCard}${entryCard}${reviewCard}</div>
  <div class="card course-hero"><span class="eyebrow">Unit 2 · Lower-Intermediate · Chapter 1</span>
   <h2>Lessons 26–33: describing nouns and more</h2>
   <div class="meter"><i style="width:${Math.round(done/8*100)}%"></i></div>
   <p>${done} of 8 lessons complete</p>
   <div class="course-lessons">${lessonRows}</div>
  </div>
  ${renderMap()}
 </div>`;
 bindHome();
}
function renderMap(){
 const units=MAP.units.map(u=>{
  const chapters=u.chapters.filter(ch=>ch.range[0]<34||(window.__ksbB1&&window.__ksbB1.unlocked())).map(ch=>{
   const isCh1=u.unit===2&&ch.range[0]===26;
   const isNext=u.unit===2&&ch.range[0]===34;
   const status=isCh1?"· in the app now":isNext?((window.__ksbB1&&window.__ksbB1.unlocked())?"· 🔓 unlocked — in the app (B1)":"· 🔒 pass the B1 Entry Test"):"· coming later";
   const b1open=window.__ksbB1&&window.__ksbB1.unlocked();
   const items=ch.lessons.map(l=>{
     if(l.n>=50)return `<li>Lesson ${l.n}: ${E(l.topic)} — coming later</li>`;
     if(l.n>=34&&!b1open)return "";
     if(l.n>=34)return `<li>Lesson ${l.n}: ${E(l.topic)} — in the app (B1) · <a href="${E(l.url)}" target="_blank" rel="noopener">HowtoStudyKorean</a></li>`;
     return `<li>Lesson ${l.n}: ${E(l.topic)} — <a href="${E(l.url)}" target="_blank" rel="noopener">study on HowtoStudyKorean</a></li>`;
    }).join("");
   return `<details ${isCh1?"open":""}><summary>Chapter ${ch.chapter} · Lessons ${ch.range[0]}–${ch.range[1]}: ${E(ch.title)} ${status}</summary><ul>${items}</ul></details>`;
  }).join("");
  return `<h3>Unit ${u.unit}: ${E(u.name)}</h3>${chapters}
   ${u.unitTestUrl?`<p class="course-credit"><a href="${E(u.unitTestUrl)}" target="_blank" rel="noopener">Their unit test</a> (HowtoStudyKorean).</p>`:""}`;
 }).join("");
 return `<div class="course-map" style="margin-top:22px"><h2>Full course map</h2>${units}</div>`;
}
function bindHome(){
 root().querySelectorAll("[data-course-lesson]").forEach(b=>b.onclick=()=>{const n=+b.dataset.courseLesson,c=C(),st=lessonState(n);let step="vocab";if(c.run&&c.run.kind==="lesson"&&c.run.lesson===n){view={name:"quiz"};render();return}if(c.lessonView&&c.lessonView.n===n)step=c.lessonView.step||"vocab";else if(st.checksDone&&!st.homeworkDone)step="homework";if(step==="homework"&&!st.checksDone)step="checks";view={name:"lesson",n,step};render()});
 root().querySelectorAll("[data-course-act]").forEach(b=>b.onclick=()=>{
  const a=b.dataset.courseAct;
  if(a==="entry"||a==="placement"||a==="lockin"){if(window.__ksbB1Plus&&window.__ksbB1Plus.open)window.__ksbB1Plus.open("entry")}
  if(a==="review")startReview();
 });
 const rb=root().querySelector("[data-course-resume]");if(rb)rb.onclick=()=>window.__ksbCourse.resume();
 bindHear();
}
function bindHear(){
 root().querySelectorAll("[data-course-hear]").forEach(b=>b.onclick=()=>playKo(b.dataset.courseHear));
}

/* ---------- lesson view ---------- */
function renderLesson(n,step){
 if(!lessonUnlocked(n)){view={name:"home"};return render()}
 const l=lessonByN(n); if(!l){view={name:"home"};return render()}
 const st=lessonState(n),ml=mapLesson(n);
 const steps=[["vocab","1 · Vocab"],["study","2 · Study"],["checks","3 · Checks"+(st.checksDone?" ✓":"")],["homework","4 · Homework"+(st.homeworkDone?" ✓":"")]];
 let body="";
 if(step==="vocab"){
  body=`<p>Core words for this lesson. Tap a card to hear it. The full word list is in the linked lesson.</p>
   <div class="vocab-grid">${l.coreVocab.map(v=>`<button class="vocab-card" type="button" data-course-hear="${E(v.ko)}">
    <span class="pos">${E(v.pos||"")}</span><div class="ko" lang="ko">${E(v.ko)}</div><div class="en">${E(v.en)}</div></button>`).join("")}</div>
   <div class="course-actions"><button class="btn primary" data-course-step="study" type="button">Next: study the lesson</button></div>`;
 }else if(step==="study"){
  body=`<p><b>Goal:</b> ${E(l.goal)}</p>
   <div class="course-actions">${ml?`<a class="btn speak" href="${E(ml.url)}" target="_blank" rel="noopener">📖 Study Lesson ${n} on HowtoStudyKorean</a>`:""}</div>
   <p>Read the full lesson there, then come back and prove it here. Key examples:</p>
   ${l.examples.map(ex=>`<div class="example"><div class="ko" lang="ko">${E(ex.ko)}</div>
     <div class="en">${E(ex.en)}</div><div class="note">${E(ex.note)}</div>
     <div class="course-actions">${hearBtn(ex.ko)}</div></div>`).join("")}
   <div class="q-fb bad"><b>Common mistake:</b> ${E(l.commonMistake)}</div>
   <div class="course-actions"><button class="btn primary" data-course-step="checks" type="button">Next: checks</button></div>`;
 }else if(step==="checks"){
  body=`<p>8 questions. Hints are free here — this is learning, not the test. Mistakes get explained and you redo them correctly before moving on.</p>
   <div class="course-actions"><button class="btn primary" data-course-start="checks" type="button">${st.checksDone?"Redo checks":"Start checks"}</button></div>`;
 }else{
  body=`<p>Short workbook homework, a bit harder. Finish this and the lesson is complete.</p>
   <div class="course-actions"><button class="btn primary" data-course-start="homework" type="button" ${st.checksDone?"":"disabled"}>${st.homeworkDone?"Redo homework":"Start homework"}</button>
   ${st.checksDone?"":"<span>Do the checks first.</span>"}</div>`;
 }
 root().innerHTML=`<div class="course-wrap">
  <button class="btn ghost sm" data-course-home type="button">‹ Course</button>
  <h1 class="scr" style="margin-top:10px">Lesson ${n} · ${E(l.title)}</h1>
  <p class="sub">${E(l.topic)}${st.completedAt?" · ✓ complete":""}</p>
  <div class="course-steps">${steps.map(([k,label])=>`<button type="button" data-course-step="${k}" class="${step===k?"on":""}"${k==="homework"&&!st.checksDone?' disabled title="Do the checks first"':""}>${E(label)}</button>`).join("")}</div>
  ${body}
  ${creditLine()}
 </div>`;
 root().querySelector("[data-course-home]").onclick=()=>{view={name:"home"};render()};
 root().querySelectorAll("[data-course-step]").forEach(b=>b.onclick=()=>{view={name:"lesson",n,step:b.dataset.courseStep};render()});
 root().querySelectorAll("[data-course-start]").forEach(b=>b.onclick=()=>{
  const phase=b.dataset.courseStart;
  startQuiz({kind:"lesson",lesson:n,phase,ids:(phase==="checks"?l.checks:l.homework).map(q=>q.id)});
 });
 bindHear();
}

/* ---------- quiz engine ---------- */
function shuffleSeeded(arr,seed){
 const a=arr.slice();let s=2166136261>>>0;
 for(const ch of String(seed)){s^=ch.charCodeAt(0);s=Math.imul(s,16777619)}
 const rand=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function startQuiz(run){const _ex=C().run;if(_ex&&_ex.kind===run.kind&&_ex.lesson===run.lesson&&_ex.phase===run.phase&&((_ex.index||0)>0||_ex.current)&&!run.force){view={name:"quiz"};render();return}
 const ex=C().run;
 if(ex&&(ex.kind!==run.kind||ex.lesson!==run.lesson||ex.phase!==run.phase)){
  if(!confirm("You have work in progress. Starting this will abandon it. Continue?"))return;
 }
 run.index=0;run.correct=0;run.missed=[];run.combo=0;run.bestCombo=0;
 run.startedAt=Date.now();run.optSeed=Math.random().toString(36).slice(2);run.saltByIndex={};run.current=null;run.hintUsed=false;run.phase2=null;
 if(run.kind==="lockin"){run.hearts=3}
 C().run=run;save();
 view={name:"quiz"};render();
}
function startLockin(){
 const byLesson={};
 LOCKIN.forEach(q=>{(byLesson[q.lesson]=byLesson[q.lesson]||[]).push(q)});
 const picked=[];
 Object.keys(byLesson).sort().forEach(ln=>{
  const pool=shuffleSeeded(byLesson[ln],Date.now()+ln);
  picked.push(pool[0]);
 });
 const rest=shuffleSeeded(LOCKIN.filter(q=>!picked.includes(q)),Date.now());
 while(picked.length<9)picked.push(rest.pop());
 const boss=rest.find(q=>q.difficulty===3&&q.production)||rest.find(q=>q.difficulty===3)||rest[0];
 picked.push(boss);
 let prod=picked.filter(q=>q.production).length;
 for(let i=0;prod<5&&i<picked.length-1;i++){
  if(!picked[i].production){
   const swap=rest.find(q=>q.production&&!picked.includes(q));
   if(swap){picked[i]=swap;prod++}
  }
 }
 const body=picked.slice(0,9).sort((a,b)=>(a.difficulty||2)-(b.difficulty||2));
 startQuiz({kind:"lockin",ids:body.concat([picked[9]]).map(q=>q.id)});
}
function startReview(){
 const due=C().review.filter(r=>r.due<=Date.now()&&QBYID[r.id]);
 if(!due.length)return;
 startQuiz({kind:"review",ids:due.slice(0,10).map(r=>r.id)});
}
let qState=null; // {built:[],feedback:null|{ok,redoDone},hintShown,confidence}
function renderQuiz(){
 const run=C().run;
 if(!run||run.index>=run.ids.length)return finishQuiz();
 const q=QBYID[run.ids[run.index]];
 if(!q){run.index++;save();return renderQuiz()}
 if(!qState||qState.id!==q.id+"|"+run.index){qState={id:q.id+"|"+run.index,built:[],feedback:null,hintShown:false,confidence:null,typed:""};
  const cur=run.current;if(cur&&cur.index===run.index&&cur.id===q.id){qState.feedback=cur.feedback||null;qState.hintShown=!!cur.hintShown;qState.confidence=cur.confidence||null;qState.built=cur.built||[]}}
 const hearts=run.kind==="lockin"?`<span class="hearts" aria-label="${run.hearts} hearts left">${[0,1,2].map(i=>`<span class="${i<run.hearts?"":"lost"} ${qState.justLost&&i===run.hearts?"crack":""}">♥</span>`).join("")}</span>`:"";
 const title={placement:"B1 Entry Test",lockin:"B1 Entry Test",review:"Review",repair:"Repair round"}[run.kind]||
   `Lesson ${run.lesson} · ${run.phase==="homework"?"Homework":"Checks"}`;
 let answerHtml="";
 if(q.type==="choice"){
  const redoPending=!!(qState.feedback&&!qState.feedback.ok&&!qState.feedback.redoDone);
  const opts=shuffleSeeded(q.options,(run.optSeed||run.startedAt)+q.id+"|"+((run.saltByIndex||{})[run.index]||0));
  answerHtml=`<div class="q-opts">${opts.map(o=>{
   let cls="q-opt";
   if(qState.feedback&&!redoPending){if(o===q.answer)cls+=" right";else if(o===qState.feedback.given)cls+=" wrong"}
   return `<button type="button" class="${cls}" data-course-opt="${E(o)}" ${qState.feedback&&qState.feedback.ok?"disabled":""} lang="ko">${E(o)}</button>`;
  }).join("")}</div>`;
 }else if(q.type==="build"){
  const used=qState.built.slice();
  answerHtml=`<div class="chunk-built" aria-label="Your sentence">${used.length?used.map((c,i)=>`<button type="button" class="chunk" data-course-unbuild="${i}" lang="ko">${E(c)}</button>`).join(""):"<span style='color:var(--muted)'>Tap the chunks in order…</span>"}</div>
   <div class="chunk-bank">${shuffleSeeded(q.options,(run.optSeed||run.startedAt)+q.id+"|"+((run.saltByIndex||{})[run.index]||0)).map(c=>{
     const left=q.options.filter(x=>x===c).length-used.filter(x=>x===c).length;
     return `<button type="button" class="chunk" data-course-chunk="${E(c)}" ${left<=0?"disabled":""} lang="ko">${E(c)}</button>`;
   }).join("")}</div>
   ${!qState.feedback||!qState.feedback.ok?`<div class="course-actions"><button class="btn primary" data-course-check type="button" ${used.length?"":"disabled"}>Check</button></div>`:""}`;
 }else{ // type
  const app=window.__ksbApp||{};
  if(!qState.composer&&app.makeComposer){qState.composer=app.makeComposer();qState.composer.set(qState.typed||"")}
  const doneOk=qState.feedback&&qState.feedback.ok;
  answerHtml=`<div class="typebox"><div class="typeout" id="courseTypeOut" lang="ko" tabindex="0" aria-label="Your Korean typing">${qState.composer&&app.typeOutHTML?app.typeOutHTML(qState.composer):E(qState.typed)}</div></div>
   ${doneOk?"":`<p class="hint">No Korean keyboard needed — click the keys, or type on your English keyboard (q=ㅂ w=ㅈ e=ㄷ … like a Korean 2-set keyboard).</p>
   <div class="course-actions"><button class="btn primary" data-course-check type="button">Check</button></div>
   ${app.hangulKeyboardHTML?app.hangulKeyboardHTML("courseKb"):""}`}`;
 }
 let fb="";
 if(qState.feedback){
  const f=qState.feedback;
  fb=`<div class="q-fb ${f.ok?"good":"bad"}">
   <b>${f.ok?"✓ Correct":"✗ Not quite"}${run.kind==="lockin"&&!f.ok?" — heart lost":""}</b>
   ${!f.ok&&!f.redoDone?"":`<div class="ans" lang="ko">${window.fillBlankHTML?window.fillBlankHTML(q.promptKo||q.answer,q.answer):E(q.answer)}</div> <div>${E(q.explain||"")}</div>`}
   ${!f.ok&&!f.redoDone?`<div style="margin-top:6px"><b>Redo it correctly to continue</b> — that's where the learning happens.</div>`:""}
  </div>
  ${f.ok||f.redoDone?`<div class="course-actions"><button class="btn primary" data-course-next type="button">${run.index+1>=run.ids.length?"Finish":"Next question"}</button></div>`:""}`;
 }
 root().innerHTML=`<div class="course-wrap">
  <div class="course-meta"><span>${E(title)}</span><span>Question ${run.index+1} / ${run.ids.length}</span>
   ${run.combo>1?`<span>🔥 combo ×${run.combo}</span>`:""}${hearts}</div>
  <div class="meter"><i style="width:${Math.round(run.index/run.ids.length*100)}%"></i></div>
  <div class="card">
   ${run.kind==="lesson"?`<div class="course-actions" style="margin:0 0 6px">
     <button class="btn sm ${qState.confidence==="sure"?"primary":"ghost"}" data-course-conf="sure" type="button">Sure</button>
     <button class="btn sm ${qState.confidence==="unsure"?"primary":"ghost"}" data-course-conf="unsure" type="button">Unsure</button></div>`:""}
   <div class="q-prompt">${E(q.prompt)}</div>
   ${q.promptKo?`<div class="q-ko" lang="ko">${qState.feedback&&(qState.feedback.ok||qState.feedback.redoDone)&&window.fillBlankHTML?window.fillBlankHTML(q.promptKo,q.answer):E(q.promptKo)}</div>`:""}
   ${qState.hintShown?`<p>💡 ${E(q.hint||"")}</p>`:""}
   ${answerHtml}${fb}
   <div class="course-actions">
    ${!qState.feedback&&run.kind!=="placement"?`<button class="btn ghost sm" data-course-hint type="button">Hint${run.kind==="lockin"?" (kills perfect bonus)":""}</button>`:""}
    ${!qState.feedback&&run.kind==="lockin"?`<button class="btn ghost sm" data-course-skip type="button">Skip (costs a heart)</button>`:""}
    <button class="btn ghost sm" data-course-quit type="button">Quit${run.kind==="lockin"?" (run is saved — hearts stay lost)":""}</button>
   </div>
  </div>
 </div>`;
 bindQuiz(run,q);
 const inp=$id("courseTypeOut"); if(inp&&!(qState.feedback&&qState.feedback.ok))inp.focus({preventScroll:true});
}
function norm(s){return String(s||"").trim().replace(/\s+/g,"").replace(/[.!?。]+$/,"")}
function normType(s){return String(s||"").replace(/[\s.,!?…~'"“”‘’()]/g,"").trim()}
function isCorrect(q,given){
 if(q.type==="build")return norm(given)===norm(q.answer);
 if(q.type==="type"){
  const app=window.__ksbApp||{};
  const gv=app.micGrade&&qState&&qState.composer?app.micGrade(qState.composer,String(given||"").trim(),[q.answer].concat(q.accept||[])):null;
  if(gv)return gv.verdict==="correct";
  return [q.answer].concat(q.accept||[]).some(a=>normType(given)===normType(a));
 }
 return given===q.answer;
}
function submitAnswer(run,q,given){
 const ok=isCorrect(q,given);
 if(qState.feedback){ // redo attempt: reshuffle so position memory doesn't help
  if(ok){qState.feedback.redoDone=true;sfx.good()}
  else{sfx.bad();run.saltByIndex=run.saltByIndex||{};run.saltByIndex[run.index]=(run.saltByIndex[run.index]||0)+1}
  run.current={index:run.index,id:q.id,feedback:qState.feedback,hintShown:qState.hintShown,confidence:qState.confidence,built:qState.built};
  C().run=run;save();renderQuiz();return;
 }
 qState.feedback={ok,given,redoDone:ok};
 if(!ok){run.saltByIndex=run.saltByIndex||{};run.saltByIndex[run.index]=(run.saltByIndex[run.index]||0)+1}
 run.current={index:run.index,id:q.id,feedback:qState.feedback,hintShown:qState.hintShown,confidence:qState.confidence,built:qState.built};
 noteAnswer();
 try{if(window.__ksbAdaptive)window.__ksbAdaptive.record({id:'course:'+q.id,tags:['course:lesson'+(run.lesson||q.lesson||'')],skill:q.type==='type'?'production':'grammar',level:'A2',difficulty:2.8},ok?'first':'wrong')}catch(e){}
 if(ok){
  if(!run.missed.includes(q.id))run.correct++;
  run.combo++;run.bestCombo=Math.max(run.bestCombo,run.combo);sfx.good();if(run.combo>=2)sfx.combo();
  if(run.kind==="review")clearReview(q.id);
 }else{
  run.combo=0;sfx.bad();
  run.missed.push(q.id);
  queueReview(q,run.lesson||q.lesson);
  try{if(window.logMiss)window.logMiss({type:"course",feat:"",ko:q.promptKo||q.answer,en:q.prompt,ans:q.answer,wrong:String(given)},false)}catch(e){}
  if(run.kind==="lockin"){run.hearts--;qState.justLost=true}
 }
 if(qState.confidence==="unsure"&&ok)queueReview(q,run.lesson||q.lesson);
 C().run=run;save();
 renderQuiz();
}
function bindQuiz(run,q){
 root().querySelectorAll("[data-course-opt]").forEach(b=>b.onclick=()=>submitAnswer(run,q,b.dataset.courseOpt));
 root().querySelectorAll("[data-course-chunk]").forEach(b=>b.onclick=()=>{qState.built.push(b.dataset.courseChunk);renderQuiz()});
 root().querySelectorAll("[data-course-unbuild]").forEach(b=>b.onclick=()=>{
  if(qState.feedback&&qState.feedback.ok)return;
  qState.built.splice(+b.dataset.courseUnbuild,1);renderQuiz()});
 const chk=root().querySelector("[data-course-check]");
 if(chk)chk.onclick=()=>{
  if(q.type==="build")submitAnswer(run,q,qState.built.join(" "));
  else{qState.typed=qState.composer?qState.composer.value.trim():"";
   const app=window.__ksbApp||{};
   const gv=app.micGrade&&qState.composer?app.micGrade(qState.composer,qState.typed,[q.answer].concat(q.accept||[])):null;
   if(gv&&gv.verdict==="close"&&!qState.feedback&&app.micCloseProtect(qState.composer)){
    if(window.toast)toast("Close — "+(gv.explanation||"the mic may have misheard.")+" Edit it or say it again; no heart lost, that try didn't count.");
    return;
   }
   submitAnswer(run,q,qState.typed)}
 };
 const out=$id("courseTypeOut");
 if(out&&qState.composer){
  const app=window.__ksbApp||{};
  const paint=()=>{out.innerHTML=app.typeOutHTML?app.typeOutHTML(qState.composer):E(qState.composer.value)};
  if(app.wireKeyboard)app.wireKeyboard("courseKb",qState.composer,()=>{paint();out.focus({preventScroll:true})});
  out.onkeydown=e=>{
   if(e.key==="Enter"&&chk){e.preventDefault();chk.click()}
   else if(e.key==="Backspace"){e.preventDefault();qState.composer.backspace();paint()}
   else if(e.key===" "){e.preventDefault();qState.composer.space();paint()}
   else if(app.QWERTY&&app.QWERTY[e.key]){e.preventDefault();qState.composer.input(app.QWERTY[e.key]);paint()}
  };
 }
 root().querySelectorAll("[data-course-conf]").forEach(b=>b.onclick=()=>{qState.confidence=b.dataset.courseConf;if(run.current&&run.current.index===run.index)run.current.confidence=qState.confidence;C().run=run;save();renderQuiz()});
 const hint=root().querySelector("[data-course-hint]");
 if(hint)hint.onclick=()=>{qState.hintShown=true;run.hintUsed=true;run.current={index:run.index,id:q.id,feedback:qState.feedback,hintShown:true,confidence:qState.confidence,built:qState.built};C().run=run;save();renderQuiz()};
 const skip=root().querySelector("[data-course-skip]");
 if(skip)skip.onclick=()=>submitAnswer(run,q,"(skipped)");
 const next=root().querySelector("[data-course-next]");
 if(next)next.onclick=()=>{
  qState=null;run.current=null;run.index++;
  if(run.kind==="lockin"&&run.hearts<=0)return finishQuiz();
  C().run=run;save();renderQuiz();
 };
 root().querySelector("[data-course-quit]").onclick=()=>{view={name:"home"};render()};
 bindHear();
}
function finishQuiz(){
 const run=C().run; if(!run){view={name:"home"};return render()}
 const c=C();if(run._finished)return;run._finished=true;
 let result={kind:run.kind,correct:run.correct,total:run.ids.length,missed:run.missed.slice()};
 c.run=null;save();
 if(run.kind==="placement"){
  const pct=Math.round(run.correct/run.ids.length*100);
  const weak={};run.missed.forEach(id=>{const t=QBYID[id]&&QBYID[id].topic;if(t)weak[t]=(weak[t]||0)+1});
  const weakTopics=Object.keys(weak).sort((a,b)=>weak[b]-weak[a]);
  const band=pct>=80?["Ready","Start Unit 2 Chapter 1 (Lessons 26–33)."]:
             pct>=50?["Almost ready","Start Chapter 1, and review your weak topics alongside it."]:
                      ["Review first","Review Unit 1 basics first (map below), then retake before Chapter 1."];
  c.placement={done:true,score:pct,result:band[0],recommendation:band[1],weakTopics,at:Date.now(),override:false};
  result.title=`Placement: ${pct}% — ${band[0]}`;result.body=band[1]+(weakTopics.length?` Weak topics: ${weakTopics.join(", ")}.`:"");
  award(20,{weight:0.5});
 }else if(run.kind==="lesson"){
  const st=c.lessons[run.lesson]=c.lessons[run.lesson]||{};
  if(run.phase==="checks"){st.checksDone=true;st.checksBest=Math.max(st.checksBest||0,run.correct)}
  if(run.phase==="homework"){st.homeworkDone=true}
  let xp=run.phase==="checks"?15:10;
  if(st.checksDone&&st.homeworkDone&&!st.completedAt){
   st.completedAt=Date.now();xp+=15;result.lessonComplete=true;
  }
  result.xp=award(xp,{weight:courseXpWeight(run)});
  result.title=`Lesson ${run.lesson} ${run.phase==="homework"?"homework":"checks"} done`;
  result.body=`${run.correct}/${run.ids.length} first try.${result.lessonComplete?" Lesson complete — next lesson unlocked.":""}`;
  result.lesson=run.lesson;
 }else if(run.kind==="review"){
  result.xp=award(10,{weight:courseXpWeight(run)});result.title="Review done";
  result.body=`${run.correct}/${run.ids.length} first try. Missed items come back tomorrow.`;
 }else if(run.kind==="repair"){
  result.xp=award(5,{weight:courseXpWeight(run),correct:run.correct>0});
  result.title="Repair round done";
  result.body="Missed grammar, fixed in a different format. That's the part that makes it stick.";
  result.afterRepair=true;
 }else if(run.kind==="lockin"){
  const lk=c.lockin;lk.attempts++;
  const cleared=run.hearts>0&&run.index>=run.ids.length;
  lk.best=Math.max(lk.best,run.correct);
  result.hearts=run.hearts;result.combo=run.bestCombo;
  if(cleared){
   lk.wins++;lk.cleared=true;
   const perfect=run.missed.length===0&&!run.hintUsed;
   const xp=50+run.hearts*15+(perfect?30:0)+Math.min(20,run.bestCombo*2);
   result.xp=award(xp,{weight:courseXpWeight(run),correct:true});result.perfect=perfect;
   result.title="🔓 Chapter cleared!";
   result.body=`${run.correct}/10 with ${run.hearts} heart${run.hearts===1?"":"s"} left${perfect?", perfect run":""}. Next chapter unlocked on the course map.`;
   sfx.unlock();
  }else{
   result.xp=award(10,{weight:courseXpWeight(run),correct:false});
   result.title="💔 Out of hearts";
   result.body=`${run.correct} correct before the hearts ran out. Review the missed lessons below, then retake with fresh questions.`;
   result.weakLessons=[...new Set(run.missed.map(id=>QBYID[id]&&QBYID[id].lesson).filter(Boolean))];
  }
  result.missedRepair=run.missed.filter(id=>QBYID[id+"-repair"]).map(id=>id+"-repair");
 }
 c.run=null;save();
 try{if(window.__ksbB1)window.__ksbB1.check()}catch(e){}
 if(window.autoSnap&&(run.kind==="lesson"||run.kind==="lockin"))autoSnap(run.kind==="lockin"?"After B1 Entry Test":"After Lesson "+run.lesson+" "+run.phase);
 view={name:"result",result};render();
}
function renderResult(r){
 if(!r){view={name:"home"};return render()}
 const weak=r.weakLessons&&r.weakLessons.length?
  `<div class="course-lessons">${r.weakLessons.map(n=>{const l=lessonByN(n);return l?`<button class="lesson-row" type="button" data-course-lesson="${n}"><span class="lesson-num">${n}</span><span class="lr-main"><b>Review Lesson ${n} · ${E(l.title)}</b><small>${E(l.topic)}</small></span><span class="chev">›</span></button>`:""}).join("")}</div>`:"";
 root().innerHTML=`<div class="course-wrap"><div class="card" style="text-align:center;padding:34px 22px">
  <div class="result-big">${E(r.title||"Done")}</div>
  <p>${E(r.body||"")}</p>
  ${r.xp?`<p><b>${E((window.__ksbXpLast&&window.__ksbXpLast.label)||("+"+r.xp+" XP"))}</b></p>`:""}
  ${weak}
  <div class="course-actions" style="justify-content:center">
   ${r.missedRepair&&r.missedRepair.length&&!r.afterRepair?`<button class="btn speak" data-course-repair type="button">Repair round (${r.missedRepair.length})</button>`:""}
   ${r.lesson?`<button class="btn primary" data-course-lesson="${r.lesson}" type="button">Back to Lesson ${r.lesson}</button>`:""}
   <button class="btn primary" data-course-home type="button">Course home</button>
  </div></div></div>`;
 root().querySelector("[data-course-home]").onclick=()=>{view={name:"home"};render()};
 root().querySelectorAll("[data-course-lesson]").forEach(b=>b.onclick=()=>{view={name:"lesson",n:+b.dataset.courseLesson,step:"study"};render()});
 const rep=root().querySelector("[data-course-repair]");
 if(rep)rep.onclick=()=>startQuiz({kind:"repair",ids:r.missedRepair});
}

window.__ksbCourse={
 render,
 resumeInfo:courseResumeInfo,
 resume(){const c=C();if(c.run){qState=null;view={name:"quiz"};render()}
  else if(c.lessonView){view={name:"lesson",n:c.lessonView.n,step:c.lessonView.step||"vocab"};render()}else render()},
 discard(){const c=C();c.run=null;c.lessonView=null;save();view={name:"home"};render()},
 openLesson(n){view={name:"lesson",n:n,step:"study"};render()},
 openPlacement(){if(window.__ksbB1Plus&&window.__ksbB1Plus.open)window.__ksbB1Plus.open("entry");else{view={name:"home"};render()}},
 nextInfo(){const l=LESSONS.find(x=>(x.n<34||(window.__ksbB1&&window.__ksbB1.unlocked()))&&!lessonDone(x.n));
  if(l)return{kind:"lesson",n:l.n,title:"Lesson "+l.n+": "+(l.title||l.topic||"")};
  return{kind:"entry",title:"B1 Entry Test"}},
 dashSub(){
  const done=chapterLessonsDone();
  if(window.__ksbB1&&window.__ksbB1.unlocked())return `Chapter 1: ${done}/8 lessons done. B1 unlocked — Lessons 34–49 are open.`;
  return `Chapter 1: ${done}/8 lessons done. Pass the B1 Entry Test to unlock B1.`;
 }
};
})();



/* ===== Listening 과제 module: YouTube segment assignments (2026-12-16) =====
   Separate online-only section. Videos stay on YouTube (click-to-load embed,
   short segment only, channel credited + linked); all questions/explanations
   are original. Data: window.__KSB_ASSIGNMENTS (see integration-audit.md).
   State: prog.meta.assignments (rides in backups via prog).
   Hooks for integrator: screen #screen-assignments > #assignmentsRoot,
   showScreen hook -> window.__ksbAssignments.render(), onLeave() when
   leaving the screen, dashSub() for an optional dashboard card. */
(function(){
"use strict";
const DATA=Array.isArray(window.__KSB_ASSIGNMENTS)?window.__KSB_ASSIGNMENTS:[];
const $id=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const DAY=864e5, XP_PASS=25, XP_REVIEW=10;
const passNeed=total=>Math.ceil(total*2/3); /* pass 10/14 (was 8/12) */
const byId=id=>DATA.find(a=>a.id===id)||null;
const idxOf=id=>DATA.findIndex(a=>a.id===id);
/* CEFR categorisation 2026-12-21: A2 slow learner-paced; A2+ above A2
   (native-ish pace / poetic / abstract); B1 stretch native-speed. */
const cefrOf=a=>(a&&a.cefr)||"A2+";
const cefrBadge=a=>{const c=cefrOf(a);return `<span class="asg-tag ${c==="A1 Review"?"lvl-a1":c==="A2"?"lvl-a2":c==="B1 stretch"?"lvl-b1":"lvl-a2p"}">${E(c)}</span>`};
const cefrNote=a=>cefrOf(a)==="A1 Review"?"A1 Review · below A2, review what you know":cefrOf(a)==="A2"?"A2 · slow, learner-paced":cefrOf(a)==="B1 stretch"?"B1 stretch · native speed":"A2+ · above A2";
/* Answer-option language: A1/A2/A2+ default English (Korean toggle);
   B1 and above always Korean options. Progress keys/answers unchanged. */
const isB1Asg=a=>cefrOf(a)==="B1 stretch";
let asgOptLang="en";try{asgOptLang=localStorage.getItem("ksb_asg_opt_lang")==="ko"?"ko":"en"}catch(e){}
const optLangFor=a=>isB1Asg(a)?"ko":asgOptLang;
const optText=(a,q,oi)=>{const en=q&&q.optionsEn;return optLangFor(a)==="en"&&Array.isArray(en)&&en[oi]?en[oi]:(q&&q.options?q.options[oi]:"")};
const optLangHTML=a=>isB1Asg(a)?"":`<div class="asg-optlang" role="group" aria-label="Answer language"><span>Answers:</span>${[["en","English"],["ko","한국어"]].map(([v,l])=>`<button class="asg-chip${asgOptLang===v?" on":""}" data-asg-optlang="${v}" type="button" aria-pressed="${asgOptLang===v}">${l}</button>`).join("")}</div>`;
function wireOptLang(a,rerender){root().querySelectorAll("[data-asg-optlang]").forEach(b=>b.onclick=()=>{asgOptLang=b.dataset.asgOptlang==="ko"?"ko":"en";try{localStorage.setItem("ksb_asg_opt_lang",asgOptLang)}catch(e){}rerender()})}
let asgFilter="all"; /* all | a2 | above — view only, unlock logic untouched */
let asgDoneOpen={a1:false,a2:false,b1:false}; /* completed-collapse open state per section; view only */

/* ---------- state ---------- */
function S(){
 const m=window.__ksbApp.ensureMeta();
 if(!m.assignments||typeof m.assignments!=="object")m.assignments={};
 const s=m.assignments;
 s.items=s.items&&typeof s.items==="object"?s.items:{};
 s.review=(Array.isArray(s.review)?s.review:[]).filter(r=>r&&r.kind!=="d"); /* dictation removed 2026-12-21 */
 if(!s.startedAt)s.startedAt=Date.now(); /* weekly due dates anchor here */
 return s;
}
function save(){
 S().updatedAt=Date.now();
 try{ /* saveProg is not exported by the app; awardXP(0) persists prog.
         Integrator should export saveProg (see audit) — used if present. */
  if(window.__ksbApp.saveProg)window.__ksbApp.saveProg();
  else window.__ksbApp.awardXP(0,null);
 }catch(e){}
}
const item=id=>S().items[id]||{};
const passed=id=>!!item(id).passedAt;
const b1Locked=a=>!!(window.__ksbB1&&window.__ksbB1.lockedAssignment(a));
const b1Remaining=()=>window.__ksbB1?window.__ksbB1.status().remainingText:"";
function unlocked(i){if(b1Locked(DATA[i]))return false; /* B1 lock beats sequential/passed replay */
 if(DATA[i]&&DATA[i].drama){return passed(DATA[i].id)||!(DATA[i-1]&&DATA[i-1].drama)||passed(DATA[i-1].id)}
 if(DATA[i]&&DATA[i].track){return passed(DATA[i].id)||!(DATA[i-1]&&DATA[i-1].track===DATA[i].track)||passed(DATA[i-1].id)}
 return i<=0||passed(DATA[i].id)||passed(DATA[i-1].id)}
const dueAt=i=>S().startedAt+(i+1)*7*DAY; /* assignment n due end of week n */
const overdue=i=>!DATA[i].noDue&&!passed(DATA[i].id)&&Date.now()>dueAt(i);
const dueLabel=i=>DATA[i].noDue?"":"Due "+fmtDate(dueAt(i));
const reviewDue=id=>{const r=item(id).reviewDueAt;return passed(id)&&r&&Date.now()>=r};
const fmtDate=t=>new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short"});
const segLen=a=>Math.max(0,(a.end||0)-(a.start||0));
const fmtSeg=a=>{const s=segLen(a);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const chanUrl=a=>"https://www.youtube.com/@"+String(a.handle||"").replace(/^@/,"");
const watchUrl=a=>"https://www.youtube.com/watch?v="+encodeURIComponent(a.videoId)+"&t="+Math.floor(a.start||0)+"s";
function queueReview(assignmentId,kind,index){
 const s=S(),key=assignmentId+":"+kind+index;
 const ex=s.review.find(r=>r.key===key);
 if(ex){ex.misses=(ex.misses||1)+1;ex.due=Date.now()+DAY}
 else s.review.push({key,assignmentId,kind,index,due:Date.now()+DAY,misses:1});
}
function clearReviewKey(key){const s=S();s.review=s.review.filter(r=>r.key!==key)}

/* ---------- generated answer types (2026-12-24): which-did-you-hear +
   true/false-with-correction. Content is generated at runtime from the
   assignment's own data, deterministically seeded by assignment id, so
   redo / mistake-review / drafts always see the same two turns.
   Hear: correct line is a dictation/shadow line from the segment; the
   distractor is ONE whitelist minimal-pair mutation (particle / tense /
   negation / word swap) — grammar-correct by construction, never a
   number/calculation change. A1 Review prefers an obvious word/negation
   swap. TF: statement is a comprehension question's correct option
   (true) or an incorrect option (false, then pick the correction). */
function hashSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let t=seed>>>0;return function(){t+=0x6D2B79F5;let r=Math.imul(t^(t>>>15),1|t);r^=r+Math.imul(r^(r>>>7),61|r);return((r^(r>>>14))>>>0)/4294967296}}
function shuffled(arr,rand){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const hasBatchim=ch=>{const c=ch.charCodeAt(0)-0xAC00;return c>=0&&c<11172&&(c%28)!==0};
const lastHangul=s=>{for(let i=s.length-1;i>=0;i--){const c=s.charCodeAt(i);if(c>=0xAC00&&c<0xAC00+11172)return s[i]}return ''};
const topicP=stem=>hasBatchim(lastHangul(stem))?'은':'는';
const subjP=stem=>hasBatchim(lastHangul(stem))?'이':'가';
const objP=stem=>hasBatchim(lastHangul(stem))?'을':'를';

// Whitelist word swaps: both directions, grammar-safe in same slot.
// [a,b,kind] kind: time/place/adverb/antonym/person
const WORD_SWAPS=[
 ['지금','오늘'],['오늘','내일'],['아침','저녁'],['여기','저기'],['이거','저거'],['이것','저것'],
 ['많이','조금'],['조금','많이'],['빨리','천천히'],['천천히','빨리'],['자주','가끔'],['가끔','자주'],
 ['항상','가끔'],['먼저','나중에'],['같이','혼자'],['혼자','같이'],['정말','조금'],['너무','조금'],
 ['아주','조금'],['매일','가끔'],['요즘','오늘'],['이제','지금'],['다시','먼저'],['집','학교'],
 ['학교','집'],['카페','식당'],['식당','카페'],['친구','동생'],['동생','친구'],['엄마','아빠'],
 ['아빠','엄마'],['선생님','친구'],['고양이','강아지'],['강아지','고양이'],['커피','물'],['물','커피'],
 ['밥','빵'],['빵','밥'],['책','영화'],['영화','책'],['음악','영화'],['날씨','음식'],
 ['좋아해요','싫어해요'],['싫어해요','좋아해요'],['좋아요','싫어요'],['맛있어요','맛없어요'],
 ['있어요','없어요'],['없어요','있어요'],['있습니다','없습니다'],['없습니다','있습니다'],
 ['있었어요','없었어요'],['없었어요','있었어요'],['많아요','적어요'],['적어요','많아요'],
 ['많았어요','적었어요'],['커요','작아요'],['작아요','커요'],['길어요','짧아요'],['짧아요','길어요'],
 ['쉬워요','어려워요'],['어려워요','쉬워요'],['싸요','비싸요'],['비싸요','싸요'],
 ['더워요','추워요'],['추워요','더워요'],['빠른','느린'],['느린','빠른'],['큰','작은'],['작은','큰'],
 ['새로운','오래된'],['오래된','새로운'],['행복해요','슬퍼요'],['재미있어요','재미없어요'],
 ['재미없어요','재미있어요'],['바빠요','한가해요'],['한가해요','바빠요'],['가까워요','멀어요'],
 ['멀어요','가까워요'],['일찍','늦게'],['늦게','일찍'],['오전','오후'],['오후','오전'],
 ['어제','오늘'],['내일','오늘'],['작년','올해'],['올해','작년'],['지난주','이번주'],['이번주','지난주'],
 ['왼쪽','오른쪽'],['오른쪽','왼쪽'],
];
// Tense whitelist: exact final-token (punct stripped) present<->past polite/formal.
// Only listed forms; 하다-verbs and common irregulars spelled out.
const TENSE=[
 ['해요','했어요'],['가요','갔어요'],['와요','왔어요'],['봐요','봤어요'],['사요','샀어요'],
 ['자요','잤어요'],['먹어요','먹었어요'],['마셔요','마셨어요'],['읽어요','읽었어요'],['들어요','들었어요'],
 ['입어요','입었어요'],['앉아요','앉았어요'],['일어나요','일어났어요'],['걸어요','걸었어요'],['살아요','살았어요'],
 ['좋아해요','좋아했어요'],['싫어해요','싫어했어요'],['필요해요','필요했어요'],['행복해요','행복했어요'],
 ['있어요','있었어요'],['없어요','없었어요'],['많아요','많았어요'],['적어요','적었어요'],['좋아요','좋았어요'],
 ['맛있어요','맛있었어요'],['재미있어요','재미있었어요'],['돼요','됐어요'],['줘요','줬어요'],['주세요','주셨어요'],
 ['싶어요','싶었어요'],['배고파요','배고팠어요'],['아파요','아팠어요'],['바빠요','바빴어요'],['예뻐요','예뻤어요'],
 ['추워요','추웠어요'],['더워요','더웠어요'],['쉬워요','쉬웠어요'],['어려워요','어려웠어요'],['가까워요','가까웠어요'],
 ['멀어요','멀었어요'],['길어요','길었어요'],['짧아요','짧았어요'],['커요','컸어요'],['작아요','작았어요'],
 ['합니다','했습니다'],['갑니다','갔습니다'],['옵니다','왔습니다'],['있습니다','있었습니다'],['없습니다','없었습니다'],
 ['먹습니다','먹었습니다'],['좋아합니다','좋아했습니다'],['입니다','이었습니다'],['예요','였어요'],['이에요','이었어요'],
 ['거예요','거였어요'],['편이에요','편이었어요'],['걸려요','걸렸어요'],['바뀌어요','바뀌었어요'],['늘어요','늘었어요'],
 ['줄어요','줄었어요'],['웃어요','웃었어요'],['울어요','울었어요'],['놀아요','놀았어요'],['만나요','만났어요'],
 ['배워요','배웠어요'],['가르쳐요','가르쳤어요'],['기다려요','기다렸어요'],['시작해요','시작했어요'],['끝나요','끝났어요'],
 ['도착해요','도착했어요'],['출발해요','출발했어요'],['운동해요','운동했어요'],['공부해요','공부했어요'],['일해요','일했어요'],
 ['요리해요','요리했어요'],['청소해요','청소했어요'],['쇼핑해요','쇼핑했어요'],['산책해요','산책했어요'],['노래해요','노래했어요'],
 ['생각해요','생각했어요'],['기억해요','기억했어요'],['준비해요','준비했어요'],['연습해요','연습했어요'],['설명해요','설명했어요'],
 ['소개해요','소개했어요'],['질문해요','질문했어요'],['대답해요','대답했어요'],['전화해요','전화했어요'],['운전해요','운전했어요'],
 ['타요','탔어요'],['내려요','내렸어요'],['올라가요','올라갔어요'],['내려가요','내려갔어요'],['들어가요','들어갔어요'],
 ['나와요','나왔어요'],['돌아가요','돌아갔어요'],['돌아와요','돌아왔어요'],['다녀와요','다녀왔어요'],['쉬어요','쉬었어요'],
 ['씻어요','씻었어요'],['입어요','입었어요'],['벗어요','벗었어요'],['신어요','신었어요'],['써요','썼어요'],
 ['열어요','열었어요'],['닫아요','닫았어요'],['켜요','켰어요'],['꺼요','껐어요'],['찾아요','찾았어요'],
 ['잃어요','잃었어요'],['받어요','받았어요'],['보내요','보냈어요'],['말해요','말했어요'],['이야기해요','이야기했어요'],
 ['물어봐요','물어봤어요'],['대답해요','대답했어요'],['웃어요','웃었어요'],['사랑해요','사랑했어요'],['미워해요','미워했어요'],
 ['걱정해요','걱정했어요'],['기뻐요','기뻤어요'],['슬퍼요','슬펐어요'],['무서워요','무서웠어요'],['즐거워요','즐거웠어요'],
 ['편해요','편했어요'],['불편해요','불편했어요'],['조용해요','조용했어요'],['시끄러워요','시끄러웠어요'],['깨끗해요','깨끗했어요'],
 ['친절해요','친절했어요'],['똑똑해요','똑똑했어요'],['건강해요','건강했어요'],['피곤해요','피곤했어요'],['졸려요','졸렸어요'],
 ['심심해요','심심했어요'],['궁금해요','궁금했어요'],['중요해요','중요했어요'],['유명해요','유명했어요'],['특별해요','특별했어요'],
 ['단순해요','단순했어요'],['복잡해요','복잡했어요'],['뻣뻣해요','뻣뻣했어요'],['매워요','매웠어요'],['달아요','달았어요'],
 ['짜요','짰어요'],['싱거워요','싱거웠어요'],['뜨거워요','뜨거웠어요'],['차가워요','차가웠어요'],['따뜻해요','따뜻했어요'],
 ['시원해요','시원했어요'],['밝아요','밝았어요'],['어두워요','어두웠어요'],['넓어요','넓었어요'],['좁아요','좁았어요'],
 ['높아요','높았어요'],['낮아요','낮았어요'],['무거워요','무거웠어요'],['가벼워요','가벼웠어요'],['강해요','강했어요'],
 ['약해요','약했어요'],['괜찮아요','괜찮았어요'],['괜찮아','괜찮았어'],['좋아','좋았어'],['있어','있었어'],
 ['없어','없었어'],['가','갔어'],['와','왔어'],['해','했어'],['먹어','먹었어'],['봐','봤어'],
 ['싶어','싶었어'],['돼','됐어'],['아니에요','아니었어요'],['아닙니다','아니었습니다'],
];
// suffix tense for noun+이에요/예요/입니다 and noun+해요 compounds handled separately
function tenseMutate(tok){
  const m=tok.match(/^(.*?)([.!?…]*)$/);const core=m[1],punct=m[2];
  for(const [pres,past] of TENSE){
    if(core===pres)return past+punct;
    if(core===past)return pres+punct;
  }
  // noun + 이에요/예요/입니다/이었어요/였어요/이었습니다 (stem >=1 hangul, not 거 handled above exact)
  let mm=core.match(/^(.+?)(이에요|이었어요|입니다|이었습니다)$/);
  if(mm&&/[가-힣]$/.test(mm[1])){
    const map={'이에요':'이었어요','이었어요':'이에요','입니다':'이었습니다','이었습니다':'입니다'};
    return mm[1]+map[mm[2]]+punct;
  }
  mm=core.match(/^(.+?)(예요|였어요)$/);
  if(mm&&/[가-힣]$/.test(mm[1])&&!hasBatchim(lastHangul(mm[1]))){
    return mm[1]+(mm[2]==='예요'?'였어요':'예요')+punct;
  }
  // X해요 / X했어요 compound (noun+하다): stem ending hangul, exclude 좋아/싫어 handled exact? 좋아해요 exact above.
  mm=core.match(/^(.+?)(해요|했어요|합니다|했습니다)$/);
  if(mm&&/[가-힣]$/.test(mm[1])){
    const map={'해요':'했어요','했어요':'해요','합니다':'했습니다','했습니다':'합니다'};
    return mm[1]+map[mm[2]]+punct;
  }
  // X싶어요 / X싶었어요, X돼요 handled? 먹고 싶어요 is two tokens; 붙은 forms:
  mm=core.match(/^(.+?)(싶어요|싶었어요)$/);
  if(mm)return mm[1]+(mm[2]==='싶어요'?'싶었어요':'싶어요')+punct;
  return null;
}

const PRONOUN_TOPIC={'저는':'친구는','나는':'친구는','저희는':'친구들은','우리는':'친구들은','그는':'친구는','그녀는':'친구는','이분은':'저분은','저분은':'이분은'};
const PRONOUN_SUBJ={'제가':'친구가','내가':'친구가','저희가':'친구들이','우리가':'친구들이'};

/* Whitelist noun stems for particle mutation: topic/subject/object/comitative
   particles only mutate on stems known to be nouns (curated from the 102
   assignments' lines + each assignment's preVocab nouns). Verb/adverb stems
   that merely end in 은/는/이/가 (이사하는, 원래는, 내가) never mutate. */
const NOUN_STEMS=new Set(('가격 가구 가을 간식 개선 게임 결혼 경우 계란 계절 고추 고춧가루 관심 교육부 권 귀 귤 기분 김밥 김치 날씨 눈 단풍 마음 말 맛 머리 명 목적지 몸 문화 미역국 바람 배 배추김치 배터리 백김치 벚꽃 부모님 비 빈자리 사람 사진 산자락 생각 서점 선생님 세월 소희 수업 수레 쉼표 시간 신 신의주 신호 씨 아빠 여기 여러분 연애 오늘 옷 윷놀이 음식 이거 이름 이유 익선동 인형 자리 장소 정답 제한 종류 집 책 철쭉 추위 축제 취미 치즈 친구 캐릭터 커피 크리스마스 통 폭죽 피부 피부병 하늘 학교 허락 허리 겨울 여름 봄 음악 영화 음식점 도서관 병원 시장 공원 바다 산 강 마을 도시 한국 서울 부산 일본 미국 중국 영국 프랑스 독일 호주 캐나다 베트남 태국 동네 아파트 교실 건물 방 부엌 화장실 마트 편의점 영화관 호텔 사무실 회사 은행 약국 우체국 공항 역 가게 서점 빵집 꽃집 동물원 박물관 미술관 체육관 수영장 해변 섬 다리 길 거리 게스트하우스 펜션 캠핑장 경기장 극장 백화점 쇼핑몰 터미널 항구 성 탑 문 창문 의자 책상 침대 소파 식탁 주방 욕실 베란다 마당 정원 옥상 지하 복도 현관 거실 침실 서재 창고 주차장 정류장 횡단보도 신호등 우체통 엄마 동생 선생 학생 아이 어른 남자 여자 할머니 할아버지 아기 고양이 강아지 새 물고기 나무 꽃 잎 열매 사과 바나나 귤 포도 딸기 수박 복숭아 배추 무 양파 마늘 고추 감자 고구마 당근 오이 토마토 계란 우유 치즈 버터 빵 밥 국 찌개 김치 불고기 비빔밥 냉면 떡볶이 김밥 라면 치킨 피자 햄버거 샌드위치 케이크 아이스크림 커피 차 주스 물 맥주 소주 와인 음식 맛 냄새 소리 빛 색 모양 크기 무게 길이 높이 속도 거리 시간 날짜 요일 주말 휴일 방학 여행 사진 그림 노래 춤 운동 축구 야구 농구 수영 등산 캠핑 낚시 독서 영화 드라마 뉴스 날씨 비 눈 바람 구름 하늘 바다 산 강 호수 숲 섬 도시 마을 시골 길 다리 건물 집 학교 병원 약국 은행 시장 가게 식당 카페 호텔 공항 역 터미널 항구 공원 도서관 박물관 미술관 영화관 체육관 수영장 동물원 놀이공원 백화점 쇼핑몰 편의점 마트 서점 빵집 꽃집 옷가게 미용실 세탁소 우체국 경찰서 소방서 시청 대사관 교회 절 성당 궁궐 한옥 아파트 기숙사 사무실 회사 공장 농장 밭 논 정원 마당 옥상 지하 주차장 정류장 횡단보도 신호등 우체통 엘리베이터 계단 복도 현관 거실 침실 부엌 화장실 욕실 베란다 창고 서재 방 문 창문 의자 책상 침대 소파 식탁 옷 신발 모자 가방 안경 시계 반지 목걸이 귀걸이 팔찌 장갑 목도리 우산 지갑 열쇠 휴대폰 컴퓨터 텔레비전 냉장고 세탁기 에어컨 선풍기 히터 전등 거울 수건 칫솔 치약 비누 샴푸 화장품 향수 약 병원 의사 간호사 환자 선생님 학생 교수 경찰 소방관 요리사 가수 배우 작가 화가 운동선수 회사원 공무원 농부 어부 상인 손님 친구 가족 부모 형제 자매 남편 아내 아들 딸 아이 아기 할머니 할아버지 아저씨 아줌마 언니 오빠 누나 형 동생').split(' '));
const OBJ_STEMS=new Set(('감자 게임 겨울 계란 고개 골목 곳 귤 김장철 나 너 노래 뇌 단풍 동생 떡 떡국 떡볶이 라떼 머리 먹방 물 미역국 바구니 바지 밥 변화 병원 부모님 분위기 비행기 빵 사람들 산책 샌드위치 생각 선풍기 세수 소리 손 쇼츠 스마트폰 스트레스 아기 아메리카노 약 어른들 여름휴가 옷 우산 음료 음악 이사 인도 잠 저녁 절 절정 존댓말 짜장면 찜 청소 친구들 커피 컵라면 택시 팀 파 파마 평가 표 표현 하늘 하루 한국어 핫도그 행동 호숫가 가챠 동기들 반려동물 관리 치킨 시간 한국사람').split(' '));
const DOMAN_STEMS=new Set(('나 저 오늘 하나 수 반려견 선제골 수영 영화관 식당가 통제 겨울에 도쿄에 물로 반 반쪽 요리 산책 김치들 음식들').split(' '));
function prevocabNouns(a){
  const out=new Set();
  if(a&&Array.isArray(a.preVocab))for(const v of a.preVocab){
    if(!v||!/^[가-힣]+$/.test(v.ko))continue;
    if(/다$|요$|에$|에서$|로$|으로$|부터$|까지$|마다$|처럼$/.test(v.ko))continue;
    if(/^to\s/i.test(v.en||'')||/ly(\s|\/|$)/.test(v.en||''))continue;
    out.add(v.ko);
  }
  return out;
}
function isNounStem(stem,a,pv){
  return NOUN_STEMS.has(stem)||OBJ_STEMS.has(stem)||(pv&&pv.has(stem))||/(들|님)$/.test(stem)&&stem.length>1;
}

function mutationsForLine(ko,a){
  const out=[]; // {text,kind,detail}
  const toks=ko.trim().split(/\s+/);
  const join=t=>t.join(' ');
  const pv=prevocabNouns(a);
  const finalCore=toks[toks.length-1].replace(/[.!?…]+$/,'');
  const isPast=/(었어요|았어요|였어요|었습니다|았습니다|했습니다|이었어요|이었습니다|갔어요|왔어요|했어요|됐어요|샀어요|봤어요|잤어요|탔어요|컸어요|짰어요)$/.test(finalCore);
  const TIME_FWD={'오늘':'내일','어제':'오늘'}; /* blocked with past predicate for 오늘->내일 */
  const TIME_BACK={'올해':'작년','이번주':'지난주'}; /* blocked with present predicate */
  // word swaps (exact token, punctuation stripped compare)
  toks.forEach((tok,i)=>{
    const m=tok.match(/^(.*?)([.!?…]*)$/);const core=m[1],punct=m[2];
    for(const [x,y] of WORD_SWAPS){
      if(core!==x)continue;
      if(x==='오늘'&&y==='내일'&&(isPast||/(했|었|았|였)/.test(ko)))continue;
      if(TIME_BACK[x]===y&&!isPast)continue;
      const t=toks.slice();t[i]=y+punct;out.push({text:join(t),kind:'word',detail:x+' → '+y,obvious:true});
    }
    // pronoun swap
    if(PRONOUN_TOPIC[core]){const t=toks.slice();t[i]=PRONOUN_TOPIC[core]+punct;out.push({text:join(t),kind:'word',detail:core+' → '+PRONOUN_TOPIC[core],obvious:true})}
    if(PRONOUN_SUBJ[core]){const t=toks.slice();t[i]=PRONOUN_SUBJ[core]+punct;out.push({text:join(t),kind:'word',detail:core+' → '+PRONOUN_SUBJ[core],obvious:true})}
    // particle swaps on non-final tokens (final token is predicate usually)
    if(i<toks.length-1){
      // topic -> subject, subject -> topic (stem>=1, exclude pronouns handled, exclude 것/거/수/때/줄 dependent nouns?)
      let mm=core.match(/^(.+?)(은|는|이|가)$/);
      if(mm&&isNounStem(mm[1],a,pv)){
        const stem=mm[1],p=mm[2];
        const correct=(p==='은'||p==='는')?topicP(stem):subjP(stem);
        if(p===correct){ // only mutate well-formed originals
          const np=(p==='은'||p==='는')?subjP(stem):topicP(stem);
          const t=toks.slice();t[i]=stem+np+punct;
          out.push({text:join(t),kind:'particle',detail:p+' → '+np});
        }
      }
      // object -> topic
      mm=core.match(/^(.+?)(을|를)$/);
      if(mm&&(OBJ_STEMS.has(mm[1])||isNounStem(mm[1],a,pv))&&mm[2]===objP(mm[1])){
        const t=toks.slice();t[i]=mm[1]+topicP(mm[1])+punct;
        out.push({text:join(t),kind:'particle',detail:mm[2]+' → '+topicP(mm[1])});
      }
      // 도 <-> 만 (stem + 도/만, exclude 너무? token exact suffix; stem not adverb ending?)
      mm=core.match(/^(.+?)(도|만)$/);
      if(mm&&(DOMAN_STEMS.has(mm[1])||pv.has(mm[1])||/(들|님)$/.test(mm[1]))){
        const np=mm[2]==='도'?'만':'도';
        const t=toks.slice();t[i]=mm[1]+np+punct;
        out.push({text:join(t),kind:'particle',detail:mm[2]+' → '+np});
      }
      // 에 <-> 에서 : only when stem looks like place noun? whitelist stems
      const PLACES=['집','학교','카페','식당','빵집','시장','공원','도서관','병원','약국','은행','우체국','공항','역','호텔','사무실','회사','방','부엌','화장실','마트','슈퍼마켓','편의점','영화관','바다','산','강','마을','도시','한국','서울','부산','일본','미국','중국','영국','프랑스','독일','호주','캐나다','베트남','태국','여기','저기','거기','어디','안','밖','위','아래','앞','뒤','옆','사이','가게','서점','빵집','떡집','꽃집','옷가게','시장','놀이공원','동물원','박물관','미술관','체육관','수영장','해변','섬','다리','길','거리','동네','아파트','기숙사','교실','강의실','연구실','실험실','공장','농장','밭','논','숲','호수','계곡','폭포','온천','절','교회','성당','궁궐','한옥','게스트하우스','펜션','캠핑장','스키장','골프장','경기장','극장','공연장','전시장','백화점','쇼핑몰','아울렛','면세점','터미널','항구','부두','등대','성','탑','문','창문','의자','책상','침대','소파','식탁','주방','욕실','베란다','마당','정원','옥상','지하','층','건물','엘리베이터','계단','복도','현관','거실','침실','서재','창고','주차장','정류장','횡단보도','신호등','우체통','ATM'];
      mm=core.match(/^(.+?)(에서|에)$/);
      const ESE0_VERBS=['가요','갔어요','와요','왔어요','살아요','살았어요','갑니다','옵니다','도착해요','출발해요','다녀왔어요','돌아가요','돌아와요','들어가요','나와요','올라가요','내려가요','가','와','간다','온다','산다','갈','올'];
      if(mm&&PLACES.includes(mm[1])&&ESE0_VERBS.includes(finalCore)){
        const np=mm[2]==='에'?'에서':'에';
        const t=toks.slice();t[i]=mm[1]+np+punct;
        out.push({text:join(t),kind:'particle',detail:mm[2]+' → '+np});
      }
      // (으)로 -> (으)로 alternate? skip. 와/과/하고/이랑 -> 도
      mm=core.match(/^(.+?)(하고|이랑|와|과|랑)$/);
      if(mm&&/[가-힣]$/.test(mm[1])&&mm[1].length>=1){
        // only if particle allomorph plausible: 와 after vowel, 과 after batchim
        const p=mm[2];
        const okAllo = isNounStem(mm[1],a,pv)&&(p==='와'?!hasBatchim(lastHangul(mm[1])):p==='과'?hasBatchim(lastHangul(mm[1])):true);
        if(okAllo){const t=toks.slice();t[i]=mm[1]+'도'+punct;out.push({text:join(t),kind:'particle',detail:p+' → 도'})}
      }
      // 에게/한테/께 -> 도? skip (person)
      // 의 -> ? skip
    }
  });
  // tense on final token
  const last=toks[toks.length-1];
  const tm=tenseMutate(last);
  if(tm&&tm!==last){const t=toks.slice();t[t.length-1]=tm;out.push({text:join(t),kind:'tense',detail:last.replace(/[.!?…]+$/,'')+' → '+tm.replace(/[.!?…]+$/,'')})}
  // negation: remove 안/못 before predicate; insert 안 before final predicate if safe
  const anIdx=toks.findIndex((t,i)=>i<toks.length-1&&(t==='안'||t==='못'));
  if(anIdx>=0){const t=toks.slice();const removed=t.splice(anIdx,1)[0];out.push({text:join(t),kind:'negation',detail:removed+' removed',obvious:true})}
  else{
    const core=last.replace(/[.!?…]+$/,'');
    const unsafe=/(해요|했어요|합니다|했습니다|이에요|예요|이었어요|였어요|입니다|이었습니다|아니에요|있어요|없어요|있습니다|없습니다|싶어요|싶었어요|돼요|됐어요|주세요|거예요|거였어요|있다|없다|같다|같아요|같습니다|같았어요)$/.test(core)
      || !/(요|다)$/.test(core) || /(세요|십시오)$/.test(core) || toks.length<2;
    if(!unsafe){const t=toks.slice();t.splice(t.length-1,0,'안');out.push({text:join(t),kind:'negation',detail:'안 added',obvious:true})}
  }
  // preVocab noun swap: replace a preVocab word occurring as token stem (with particle) by another preVocab noun, fixing particle allomorph.
  if(a&&Array.isArray(a.preVocab)){
    const vocab=[...pv];
    toks.forEach((tok,i)=>{
      if(i===toks.length-1)return;
      const m=tok.match(/^(.*?)([.!?…]*)$/);const core=m[1],punct=m[2];
      for(const w of vocab){
        if(core===w||core.startsWith(w)){
          const rest=core.slice(w.length);
          if(!['은','는','이','가','을','를','도','만','에','에서','로','으로','와','과','하고','이랑','랑','의','에게','한테','께','부터','까지','보다'].includes(rest))continue;
          for(const w2 of vocab){
            if(w2===w||w2.length<2)continue;
            let np=rest;
            if(['은','는'].includes(rest))np=topicP(w2);
            else if(['이','가'].includes(rest))np=subjP(w2);
            else if(['을','를'].includes(rest))np=objP(w2);
            else if(rest==='와'||rest==='과')np=hasBatchim(lastHangul(w2))?'과':'와';
            else if(rest==='로'||rest==='으로')np=hasBatchim(lastHangul(w2))?'으로':'로';
            const t=toks.slice();t[i]=w2+np+punct;
            out.push({text:join(t),kind:'word',detail:w+' → '+w2,obvious:true,prevocab:true});
          }
        }
      }
    });
  }
  // dedupe, remove identical
  const seen=new Set();return out.filter(o=>o.text!==ko&&!seen.has(o.text)&&seen.add(o.text));
}

function cleanLine(ko){
  if(!ko)return false;
  const s=ko.trim();
  if(/\d/.test(s))return false;
  if(/[A-Za-z]/.test(s))return false;
  if(/["“”()\/~]/.test(s))return false;
  const terms=(s.match(/[.!?]/g)||[]).length;
  if(terms>1)return false;
  const toks=s.split(/\s+/);
  if(toks.length<2||toks.length>9)return false;
  return true;
}

function hearItem(a){
  const rand=rng(hashSeed(a.id+':hear'));
  const cands=[];
  (a.dictation||[]).forEach((d,i)=>cands.push({ko:d.ko,en:d.en||'',src:'dictation'+i}));
  if(a.shadow&&a.shadow.ko)cands.push({ko:a.shadow.ko,en:a.shadow.en||'',src:'shadow'});
  const allLines=new Set(cands.map(c=>c.ko.trim()));
  const isA1=a.cefr==='A1 Review';
  // score candidates: clean first, then seeded shuffle within tiers
  const scored=cands.map(c=>{
    const muts=mutationsForLine(c.ko.trim(),a).filter(m=>!allLines.has(m.text));
    return {...c,ko:c.ko.trim(),muts,clean:cleanLine(c.ko)};
  }).filter(c=>c.muts.length);
  if(!scored.length)return null;
  const rank=c=>c.clean?0:(/\d|[A-Za-z]/.test(c.ko)?2:1);
  const tiers=[0,1,2].map(r=>scored.filter(c=>rank(c)===r));
  for(const tier of tiers){
    if(!tier.length)continue;
    const ordered=shuffled(tier,rand);
    /* A1: obvious word/negation swap anywhere in the tier beats a subtle
       particle/tense mutation on an earlier candidate. */
    if(isA1)ordered.sort((x,y)=>(y.muts.some(m=>m.obvious)?1:0)-(x.muts.some(m=>m.obvious)?1:0));
    for(const cand of ordered){
      let pool=cand.muts;
      if(isA1){
        const obvious=pool.filter(m=>m.obvious);
        if(obvious.length)pool=obvious;
        else if(tier.some(c=>c.muts.some(m=>m.obvious)))continue;
      }else{
        // prefer minimal-pair particle/tense/negation over obvious word swap, but keep variety seeded:
        // 70% minimal, 30% any
        const minimal=pool.filter(m=>m.kind!=='word'||!m.prevocab);
        if(minimal.length&&rand()<0.75)pool=minimal;
      }
      const mut=pool[Math.floor(rand()*pool.length)];
      return {correct:cand.ko,en:cand.en,src:cand.src,distractor:mut.text,kind:mut.kind,detail:mut.detail,obvious:!!mut.obvious};
    }
  }
  return null;
}

function tfItem(a){
  const rand=rng(hashSeed(a.id+':tf'));
  const qs=(a.questions||[]).map((q,i)=>({q,i})).filter(({q})=>q&&Array.isArray(q.options)&&q.options.length>=3&&typeof q.answer==='number');
  if(!qs.length)return null;
  const numericRe=/\d|how many|how much|what time/i;
  const nonNum=qs.filter(({q})=>!numericRe.test(q.q+' '+q.options.join(' ')));
  const pool=nonNum.length?nonNum:qs;
  const pick=pool[Math.floor(rand()*pool.length)];
  const q=pick.q;
  const statementTrue=(hashSeed(a.id+':tf:true')%2)===0;
  const wrongIdx=q.options.map((_,i)=>i).filter(i=>i!==q.answer);
  const stmtIdx=statementTrue?q.answer:wrongIdx[Math.floor(rand()*wrongIdx.length)];
  // correction options: correct + a wrong option different from statement (if false)
  const corrWrongPool=wrongIdx.filter(i=>i!==stmtIdx);
  const corrWrong=corrWrongPool.length?corrWrongPool[Math.floor(rand()*corrWrongPool.length)]:wrongIdx[0];
  const correctionOptions=[q.options[q.answer],q.options[corrWrong]];
  const en=q.optionsEn||[];
  return {qIndex:pick.i,question:q.q,statementOption:q.options[stmtIdx],statementOptionEn:en[stmtIdx]||"",statementTrue,
    correctOption:q.options[q.answer],correctOptionEn:en[q.answer]||"",correctionOptions,correctionOptionsEn:[en[q.answer]||"",en[corrWrong]||""],correctionAnswer:0,explain:q.explain||'',
    numeric:numericRe.test(q.q+' '+q.options.join(' '))};
}

const genCache=new Map();
const __KSB_BETTER={"asg-jaerim-1":{"detail":{"q":"Which exact time-and-meal pairing is correct?","options":["오전 8시, 아침으로 먹을 빵이에요","오후 8시, 저녁으로 먹을 빵이에요","오전 7시, 점심으로 먹을 빵이에요","오전 9시, 간식으로 먹을 빵이에요"],"answer":0,"explain":"지금은 오전 8시예요, bread for breakfast.","optionsEn":["8 a.m., bread to eat for breakfast","8 p.m., bread to eat for dinner","7 a.m., bread to eat for lunch","9 a.m., bread to eat as a snack"]},"inference":{"q":"Why mention both rain and cloud, not just one?","options":["카드로 계산하는 이유를 설명해 줘요","우산을 쓰는 흐린 아침을 설명해 줘요","빵 두 개를 사는 이유를 설명해 줘요","빵집이 여는 이유를 설명해 줘요"],"answer":1,"explain":"비가 와요 and 하늘이 흐려요 explain the umbrella.","optionsEn":["It explains the reason she pays by card","It explains the cloudy morning and umbrella","It explains the reason she buys two breads","It explains the reason the bakery opens up"]}},"asg-mina-1":{"detail":{"q":"Which exact detail shows reading has slowed down, not stopped?","options":["책을 자주 읽지 않는다고 말해요","산책을 좋아한다고 말하고 있어요","몸이 뻣뻣하다고 말하고 있어요","거의 매일 달렸다고 말하고 있어요"],"answer":0,"explain":"자주 안 읽어요 means she does not read often now, while still liking books.","optionsEn":["She says she does not read books often","She says she likes going for walks now","She says her body is quite stiff now","She says she ran almost every day then"]},"inference":{"q":"What can you infer about Mina's tastes changing over time?","options":["매일 산책하던 사람이 달리기를 좋아하게 됐어요","매일 달리던 사람이 산책을 좋아하게 됐어요","독서 모임 대신 수영을 좋아하게 됐어요","취미가 많던 사람이 아무것도 안 해요"],"answer":1,"explain":"She ran 거의 매일매일, now likes 산책, and finds yoga 힘들어서 재밌어요.","optionsEn":["Someone who walked daily came to like running instead","Someone who ran daily came to like walking instead","She came to like swimming instead of the book group","Someone with many hobbies now does nothing at all"]}},"asg-jaerim-2":{"detail":{"q":"How many 얼음컵 does she take with her 복숭아 아이스티?","options":["복숭아 아이스티와 함께 얼음컵을 하나 꺼냈어요.","복숭아 아이스티와 함께 얼음컵을 두 개 꺼냈어요.","복숭아 아이스티와 함께 얼음컵을 세 개 꺼냈어요.","얼음컵은 꺼내지 않고 아이스티만 꺼냈어요."],"answer":0,"explain":"얼음컵도 하나 꺼내요 — she takes one ice cup too.","optionsEn":["With the 복숭아 아이스티, she took out one 얼음컵","With the 복숭아 아이스티, she took out two 얼음컵","With the 복숭아 아이스티, she took out three 얼음컵","She took no 얼음컵 and only took out the 아이스티"]},"inference":{"q":"What is true about how she decides, though she never says it directly?","options":["할인하는 음식만 보고 그 음식들을 골랐어요.","매운맛과 참치처럼 자기가 좋아하는 맛을 골랐어요.","다른 손님이 고른 음식을 그대로 따라 골랐어요.","가격만 보고 가장 싼 음식만 계속 골랐어요."],"answer":1,"explain":"She chooses spicy 라면 because 저는 매운 라면 좋아해요 and 참치 because 저는 참치 좋아해요.","optionsEn":["She only looked at discounted food and chose those foods","She chose flavours she likes, like spicy and 참치","She simply copied the food another customer had chosen","She only looked at prices and kept choosing the cheapest"]}},"asg-mina-2":{"detail":{"q":"Where exactly was Mina when the game with friends happened?","options":["그날 카페에서 친구들과 같이 있었어요","그날 학교에서 반 친구들과 같이 있었어요","그날 게임 가게에서 혼자 구경하고 있었어요","그날 집에서 혼자 휴대전화를 보고 있었어요"],"answer":0,"explain":"She played together with her friends at a café about a week earlier. Korean evidence: '그날 카페에서 친구들과 같이 있었어요'","optionsEn":["That day, she was together with her friends at a café","That day, she was together with classmates at her school","That day, she was browsing alone at a game shop nearby","That day, she was looking at her phone alone at home"]},"inference":{"q":"Why would saying 광고가 아니에요 matter to her viewers?","options":["나사 게임을 어떻게 하는지 설명해 줘요","돈을 받고 하는 소개가 아니라는 것을 보여 줘요","게임 안에 광고가 없다는 것을 보여 줘요","두 게임을 오늘 다운로드하라고 부탁해요"],"answer":1,"explain":"광고가 아니에요 means 'this is not an ad', so viewers know she is not sponsored.","optionsEn":["It explains how to play the screw game to her viewers","It shows this is not an introduction done for money","It shows there are no ads inside the game at all","It asks viewers to download both games today themselves"]}},"asg-jaerim-3":{"detail":{"q":"Exactly how many pieces of sandwich cheese go into her cart?","options":["샌드위치 치즈 두 개를 넣어요","샌드위치 치즈 세 개를 넣어요","샌드위치 치즈 네 개를 넣어요","샌드위치 치즈 한 개를 넣어요"],"answer":3,"explain":"After saying 샌드위치 치즈가 필요해요, she puts one in the cart.","optionsEn":["She puts in two pieces of sandwich cheese","She puts in three pieces of sandwich cheese","She puts in four pieces of sandwich cheese","She puts in one piece of sandwich cheese"]},"inference":{"q":"Why can she skip whole sections without missing anything she needs?","options":["이 마트에 좋아하는 게 없어요","계란은 집에 있고 채소는 샀어요","친구가 계란이랑 채소를 사 줘요","치즈랑 두부랑 요거트만 요리해요"],"answer":1,"explain":"계란은 집에 많아요 and 오늘 채소는 안 사요, 시장에서 샀어요 — those needs are already covered.","optionsEn":["This supermarket has nothing that she likes at all","The eggs are at home and vegetables are bought","A friend buys the eggs and vegetables for her","She only cooks cheese, 두부, and yogurt dishes"]}},"asg-mina-3":{"detail":{"q":"What exact thing helps her avoid sunlight while waiting to cross?","options":["지금 쓰고 있는 어두운 선글라스예요","신호등에 있는 파라솔이에요","병원 건물이 만드는 그늘이에요","집에서 가져온 넓은 모자예요"],"answer":1,"explain":"햇빛을 피할 수 있어요 — the parasol at the traffic light lets her avoid the sunlight.","optionsEn":["The dark sunglasses she is wearing right now","The parasol that is at the traffic light","The shade made by the hospital building itself","The wide hat she brought from home today"]},"inference":{"q":"Why is that parasol useful at this crossing, not just decoration?","options":["기다리는 사람들에게 그늘을 줘요","운전자에게 병원을 알려 줘요","신호를 더 빨리 바꿔 줘요","카페 안 사람들에게 비를 막아 줘요"],"answer":0,"explain":"She waits at the light in sunny weather and can avoid the sunlight under it. 근거: 기다리는 사람들에게 그늘을 줘요","optionsEn":["It gives shade to the people who are waiting","It tells drivers where the hospital building is","It makes the signal change more quickly there","It blocks rain for people inside the café"]}},"asg-jaerim-4":{"detail":{"q":"Exactly how much are the tomatoes she asks for, and at what price?","options":["1kg에 5,000원이고 현금으로 계산해요","500g에 3,000원이고 계좌이체로 내요","2kg에 10,000원이고 현금으로 계산해요","한 바구니에 5,000원이고 카드로 내요"],"answer":0,"explain":"Tomatoes are 1kg에 5,000원; 저 이거 1kg만 주세요, and 현금으로 계산해요.","optionsEn":["1kg for 5,000원, and she pays in cash","500g for 3,000원, and she pays by bank transfer","2kg for 10,000원, and she pays in cash","One basket for 5,000원, and she pays by card"]},"inference":{"q":"Why is asking about taste, rather than price, her mango question?","options":["토마토와 파프리카를 사서 현금이 없어요","파는 사람이 두 종류를 공짜로 맛보게 해요","가격은 이미 알고 있고 종류를 골라야 해요","망고가 포도보다 싸서 맛을 물어봐요"],"answer":2,"explain":"The price is stated, 한 바구니에 만 원, and two kinds exist — so 뭐가 더 맛있어요? is about choosing.","optionsEn":["She bought tomatoes and peppers, so she has no cash","The seller lets her taste both kinds for free there","She already knows the price and must choose a kind","Mangoes are cheaper than grapes, so she asks about taste"]}},"asg-mina-4":{"detail":{"q":"Which exact utensils does he name for Indonesia?","options":["포크와 숟가락으로 먹어요","칼과 숟가락으로 먹어요","젓가락과 숟가락으로 먹어요","포크와 젓가락으로 먹어요"],"answer":0,"explain":"Fork and spoon in Indonesia versus 젓가락 in Korea.","optionsEn":["She eats with a fork and a spoon","She eats with a knife and a spoon","She eats with 젓가락 and a spoon","She eats with a fork and 젓가락"]},"inference":{"q":"What is true now, though he never says 'I adapted'?","options":["젓가락이 아직 어려워서 한국 음식을 피해요","젓가락이 이제 익숙하고 편해졌어요","젓가락은 대구에서만 편하게 느껴져요","젓가락이 손을 아프게 해서 포크를 좋아해요"],"answer":1,"explain":"지금은 잘 써요 and 젓가락 편해요.","optionsEn":["젓가락 are still difficult, so she avoids Korean food","젓가락 have now become familiar and comfortable for her","젓가락 only feel comfortable when she is in 대구","젓가락 hurt her hand, so she prefers using a fork"]}},"asg-didi-1":{"detail":{"q":"Besides jajangmyeon, which food could be delivered in the old days?","options":["초밥도 집으로 배달할 수 있었어요","치킨도 집으로 배달할 수 있었어요","피자도 집으로 배달할 수 있었어요","햄버거도 집으로 배달할 수 있었어요"],"answer":2,"explain":"Only pizza or jajangmyeon could be delivered home.","optionsEn":["Sushi could also be delivered to your home then.","Chicken could also be delivered to your home then.","Pizza could also be delivered to your home then.","Burgers could also be delivered to your home then."]},"inference":{"q":"Why does she buy jajangmyeon for the two friends?","options":["근처 짜장면 식당의 주인이기 때문이에요","자신들도 막 이사를 했기 때문이에요","배달을 시켜 달라고 부탁했기 때문이에요","청소와 짐 정리를 도와줬기 때문이에요"],"answer":3,"explain":"The friends helped her clean and unpack.","optionsEn":["Because she is the owner of the nearby 짜장면 restaurant.","Because they themselves had also just moved house recently.","Because they asked her to order delivery for them all.","Because they helped her with cleaning and unpacking things."]}},"asg-didi-2":{"detail":{"q":"Which exact food group does Didi list as plentiful at harvest?","options":["빵과 치즈, 우유와 달걀이 많아요","국수와 떡, 국과 김치가 많아요","곡식과 과일, 고기와 해산물이 많아요","사과와 배, 포도와 감만 많아요"],"answer":2,"explain":"She lists grains, fruit, meat and seafood as plentiful during harvest — evidence: 곡식과 과일, 고기와 해산물이 많아요","optionsEn":["There is plenty of bread, cheese, milk, and eggs then.","There is plenty of noodles, rice cakes, soup, and kimchi.","There is plenty of grain, fruit, meat, and seafood then.","There are only plenty of apples, pears, grapes, and persimmons."]},"inference":{"q":"What overall picture does 천고마비 imply about autumn life?","options":["춥고 흐리고 먹을 것이 적은 계절이에요","비가 많고 바빠서 음식이 부족한 계절이에요","하늘이 맑지만 사람과 말이 적게 먹는 계절이에요","하늘이 맑고 먹을 것이 많은 계절이에요"],"answer":3,"explain":"The sky looks high and clear while harvest food is plentiful, so people eat well — evidence: 하늘이 맑고 먹을 것이 많은 계절이에요","optionsEn":["It is a cold, cloudy season with very little to eat.","It is a rainy, busy season with not enough food around.","The sky is clear, but people and horses eat very little.","It is a season of clear skies and plenty of food to eat."]}},"asg-didi-3":{"detail":{"q":"How many 글자 do most names have, which made forms a problem?","options":["대부분의 이름은 일곱 글자로 이루어져 있어요.","대부분의 이름은 두 글자로 이루어져 있어요.","대부분의 이름은 세 글자로 이루어져 있어요.","대부분의 이름은 다섯 글자로 이루어져 있어요."],"answer":2,"explain":"Most names are three characters, which is why very long names caused form problems. Note 보통 이름 두 글자인 경우가 많고요 is also said about common two-character names; the form explanation uses three.","optionsEn":["Most names are made up of seven characters in total.","Most names are made up of two characters in total.","Most names are made up of three characters in total.","Most names are made up of five characters in total."]},"inference":{"q":"Why were sentence-like names a problem, even if families liked them?","options":["영어로만 써서 서류에 넣기 어려웠어요.","성이 없어서 서류를 어디에 둘지 몰랐어요.","매년 바뀌어서 서류가 늘 오래됐어요.","서류는 보통 이름에 맞춰져서 긴 이름을 넣기 어려웠어요."],"answer":3,"explain":"Most names are three characters and forms could not be stretched for one extremely long name.","optionsEn":["They were written only in English, so forms were hard.","They had no family name, so filing them was unclear.","They changed every year, so documents were always old.","Forms suited ordinary names, so long ones hardly fit."]}},"asg-didi-4":{"detail":{"q":"When, exactly, does Didi say this skill is unnecessary?","options":["옆 사람이 속상해 보일 때는 필요 없어요","직장에서 다른 사람들과 있을 때는 필요 없어요","집에서 혼자 있을 때는 필요 없어요","집에서 가까운 친구들과 있을 때는 필요 없어요"],"answer":2,"explain":"눈치 is for getting along with others, so alone at home you do not need it.","optionsEn":["You do not need it when the person beside you looks upset.","You do not need it with other people at work during the day.","You do not need it when you are at home alone by yourself.","You do not need it with close friends at home together."]},"inference":{"q":"Why does reading have to come before acting?","options":["먼저 행동하면 반응을 더 쉽게 읽을 수 있어요","먼저 읽으면 아무도 말하기 전에 떠날 수 있어요","분위기는 행동한 뒤에만 중요해져요","읽은 기분에 따라 맞는 행동이 달라져요"],"answer":3,"explain":"Step two reads situation, expressions, reactions and mood; step three acts appropriately for that situation. Korean evidence: '읽은 기분에 따라 맞는 행동이 달라져요'","optionsEn":["Acting first makes the reaction much easier to read well.","Reading first lets you leave before anyone speaks at all.","The atmosphere only becomes important after you have acted.","The right action changes with the mood you have read."]}},"asg-summer-1":{"detail":{"q":"What are the two temperatures she gives, in order?","options":["지금 18도 정도이고 오후에는 20도 정도예요","지금 20도 정도이고 오후에는 18도 정도예요","지금 8도 정도이고 오후에는 10도 정도예요","지금 28도 정도이고 오후에는 30도 정도예요"],"answer":0,"explain":"지금 기온이 18도 정도예요, and 오후에는 최고 기온이 20도 정도인 것 같아요.","optionsEn":["It is about 18 degrees now and about 20 in the afternoon.","It is about 20 degrees now and about 18 in the afternoon.","It is about 8 degrees now and about 10 in the afternoon.","It is about 28 degrees now and about 30 in the afternoon."]},"inference":{"q":"Why does she end up with a second drink she did not plan to buy?","options":["점원이 실수해서 돈을 두 번 받았어요","실수로 음료수 두 개 값을 냈어요","친구가 음료수 하나를 더 사 줬어요","음료수가 원 플러스 원 행사 중이었어요"],"answer":3,"explain":"음료수를 하나만 샀는데 두 개를 받았어요 because the drink was 원 플러스 원.","optionsEn":["The clerk made a mistake and charged her twice for it.","She accidentally paid the price of two drinks in total.","A friend bought one more drink for her as a gift.","The drink was on a buy-one-get-one-free offer then."]}},"asg-summer-2":{"detail":{"q":"Besides a knit sweater and jeans, which pair does she also mention?","options":["따뜻한 장갑과 긴 목도리예요","겨울 코트와 따뜻한 부츠예요","여름 원피스와 햇빛 모자예요","후드 집업과 운동복이에요"],"answer":3,"explain":"Along with 니트하고 청바지, she also mentions a zip-up hoodie and workout clothes.","optionsEn":["Warm gloves and a long scarf for the cold weather outside.","A winter coat and warm boots for the cold weather.","A summer dress and a sun hat for warm weather outside.","A zip-up hoodie and workout clothes for exercising."]},"inference":{"q":"Why does buying online make her choice harder, not easier?","options":["겨울이 끝난 뒤에 배송되기 때문이에요","가격을 비교하려고 가게를 다녀야 해요","사기 전에 옷을 입어 볼 수 없어요","가게에 여름 옷만 있기 때문이에요"],"answer":2,"explain":"옷을 입어 볼 수 없어서 — she cannot try on the clothes online.","optionsEn":["Because they would be delivered after winter had ended.","She has to visit stores to compare the prices first.","She cannot try the clothes on before buying them.","Because the stores only have summer clothes in stock."]}},"asg-summer-3":{"detail":{"q":"Exactly how long did the perm take, and what time was it after?","options":["여덟 시간이 걸렸고 여섯 시 반이 넘었어요","한 시간이 걸렸고 아직 다섯 시 전이에요","세 시간이 걸렸고 운동이 이미 시작됐어요","세 시간이 걸렸고 벌써 다섯 시가 넘었어요"],"answer":3,"explain":"파마를 해서 3시간이나 걸렸어요 and 벌써 5시가 넘었어요; workout is at 6:30.","optionsEn":["It took eight hours and it was already past 6:30 then.","It took one hour and it was still before five o'clock.","It took three hours and exercise had already started then.","It took three hours and it was already past five o'clock."]},"inference":{"q":"How does she feel about the unplanned perm, and what proves it?","options":["계획을 바꾼 것을 후회한다고 말해요","정말 마음에 들어요라고 말해요","잘 모르겠고 되돌리고 싶다고 말해요","다듬는 것보다 마음에 안 든다고 말해요"],"answer":1,"explain":"근데 정말 마음에 들어요 — but I really like it.","optionsEn":["She says she regrets having changed her original plan.","She says she really likes how it turned out now.","She is unsure and says she wants to undo it all.","She says she likes it less than a simple trim."]}},"asg-summer-4":{"detail":{"q":"Exact flight length and type back to Korea?","options":["아침 비행기를 여섯 시간 탔어요","낮 비행기를 열두 시간 탔어요","밤 비행기를 열두 시간 탔어요","밤 비행기를 스무 시간 탔어요"],"answer":2,"explain":"밤 비행기를 탔는데 12시간 동안 탔어요.","optionsEn":["She took a morning flight for six hours in total.","She took a daytime flight for twelve hours in total.","She took a night flight for twelve hours in total.","She took a night flight for twenty hours in total."]},"inference":{"q":"Why is registering right away a change?","options":["시차 적응이 끝나서 에너지가 생겨 등록했어요","수업이 계속 무료라서 돈이 들지 않아 등록했어요","친구가 대신 등록해서 어쩔 수 없이 등록했어요","시간 핑계를 대다가 재미있어서 바로 등록했어요"],"answer":3,"explain":"Excuses gave way; 너무 재미있어서 바로 등록했어요.","optionsEn":["Her jet lag ended and she had energy, so she registered then.","The class stayed free, so it cost nothing to register.","A friend registered for her, so she had no choice then.","She made time excuses, then had fun and registered at once."]}},"asg-summer-5":{"detail":{"q":"On what kind of day does she go to the big hospital?","options":["일을 쉬는 날에 큰 병원에 가요","일하는 날 점심시간에 병원에 가요","학교에 가는 날 수업 후에 가요","한국에 도착하는 날 바로 병원에 가요"],"answer":0,"explain":"The visit happens on her day off.","optionsEn":["She goes to the big hospital on a day off work","She goes to the hospital at lunch on a workday","She goes after class on a day she goes to school","She goes straight there the day she arrives in Korea"]},"inference":{"q":"Why was the pharmacy faster than the hospital?","options":["약이 오기 전에 미리 만들어져 있었어요","약국에는 사람이 별로 없었고 병원은 붐볐어요","약국이 붐비는 병원 안에 있었어요","약국만 예약하고 병원은 예약하지 않았어요"],"answer":1,"explain":"병원: 사람이 너무 많아서 50분; 약국: 사람이 별로 없어서 5분 정도.","optionsEn":["The medicine was already made before she arrived","The pharmacy had few people and the hospital was crowded","The pharmacy was inside the crowded hospital building","Only the pharmacy was booked, not the hospital visit"]}},"asg-summer-6":{"detail":{"q":"Exactly when were the wanted light jeans worn and washed?","options":["어제 입고 빨아서 아직 마르지 않았어요","오늘 아침 입고 빨아서 아직 젖어 있어요","지난주에 빨아서 찾을 수 없어요","아직 빨지 않아서 입을 수 없어요"],"answer":0,"explain":"그 청바지를 어제 입어서 빨았어요 and 아직 다 안 말랐어요.","optionsEn":["She wore and washed them yesterday and they aren't dry yet","She wore and washed them this morning and they're still wet","She washed them last week and can't find them anywhere now","She hasn't washed them yet, so she can't wear them today"]},"inference":{"q":"Why would roomy, wide-leg pants fit Summer's stated preference?","options":["통이 작고 허리가 꽉 끼는 바지를 선호해요","통이 크고 허리가 넉넉한 바지를 선호해요","두꺼운 겨울 니트와 짧은 옷을 선호해요","젖은 연한 청바지를 그래도 선호해요"],"answer":1,"explain":"저는 이렇게 통이 크고 허리가 넉넉한 바지를 선호해요.","optionsEn":["She prefers narrow pants with a tight waist","She prefers wide pants with a roomy waist","She prefers thick winter knits and short clothes","She still prefers the wet light-colored jeans"]}},"asg-cheat-1":{"detail":{"q":"At the end, what exact contact method does she promise?","options":["카톡할게요라고 하고 조심히 가라고 했어요.","이메일할게요라고 하고 조심히 가라고 했어요.","편지를 쓸게요라고 하고 조심히 가라고 했어요.","회사로 전화할게요라고 하고 인사했어요."],"answer":0,"explain":"그래 그래 카톡할게. 조심해서 가.","optionsEn":["She says she'll 카톡 and tells her to get home safely.","She says she'll email and tells her to get home safely.","She promises a letter and tells her to get home safely.","She says she'll call work and says goodbye to her."]},"inference":{"q":"What is true but not said directly about the job change?","options":["재택근무가 새 회사에서 가장 좋았어요.","집과 가까운 것이 새 회사에서 가장 좋았어요.","옛 친구가 있는 것이 새 회사에서 가장 좋았어요.","월급이 많은 것이 새 회사에서 가장 좋았어요."],"answer":1,"explain":"She moved 집 근처로 and adds 집이 가까운 게 더 좋더라고 — being close to home is better.","optionsEn":["Working from home was the best part of the new company.","Being close to home was the best part of the new company.","Having an old friend there was best at the new company.","The high pay was the best part of the new company."]}},"asg-cheat-2":{"detail":{"q":"In the final role-play, which day is turned down, and why?","options":["토요일은 이미 선약이 있어서 안 돼요","일요일은 이미 선약이 있어서 안 돼요","토요일은 일요일에 만나고 싶어서 안 돼요","금요일은 이미 선약이 있어서 안 돼요"],"answer":0,"explain":"토요일은 좀 그래. 선약이 있거든. Then Sunday is suggested and accepted: 오, 일요일 좋아.","optionsEn":["Saturday won't work because she already has prior plans","Sunday won't work because she already has prior plans","Saturday won't work because she wants to meet Sunday","Friday won't work because she already has prior plans"]},"inference":{"q":"Why is one short phrase better than a long reason here?","options":["사실은 그날 시간이 된다는 뜻을 숨길 수 있어요","자연스럽게 거절하고 약속 정하기를 계속할 수 있어요","직장에서 말할 만큼 격식 있게 들릴 수 있어요","친구가 혼자 다른 날을 고르게 만들 수 있어요"],"answer":1,"explain":"이유를 길게 말 안 해도 돼요. 이 한 마디면 자연스럽게 넘어가거든요.","optionsEn":["It can hide the fact that she is actually free that day","It lets her decline naturally and keep making plans","It can sound formal enough to use at work","It makes her friend choose another day alone"]}},"asg-cheat-3":{"detail":{"q":"Which exact ask-back follows 어머, 진짜? in her example?","options":["내일 몇 시에 만날까?","그래서 어디에서 샀어?","그래서 누구랑 갔어?","그래서 어떻게 됐어?"],"answer":3,"explain":"Her example of 반응 + 다시 물어보기 is 어머, 진짜? 그래서 어떻게 됐어?","optionsEn":["What time shall we meet tomorrow morning?","So where did you buy that thing from?","So who did you go with that time?","그래서 어떻게 됐어? (So what happened?)"]},"inference":{"q":"Why does short comfort beat a long speech, according to her?","options":["길이보다 진심이 닿는 게 더 중요해요","길게 말하면 항상 화난 것처럼 들려요","짧은 말은 외우기가 더 쉬워서 좋아요","힘든 소식 뒤에는 조용한 게 예의예요"],"answer":0,"explain":"짧아도 진심이 잘 전달되는 게 중요해요 — what matters is that sincerity gets across, even briefly.","optionsEn":["Sincerity reaching them matters more than length","Talking for long always sounds angry to people","Short words are better because they're easier to memorize","Being quiet after hard news is polite behavior"]}},"asg-cheat-4":{"detail":{"q":"While eating 떡볶이, what exactly does she tend to watch?","options":["샐러드에 대한 요리 방송을 봐요","텔레비전으로 재미있는 영상을 봐요","강아지가 산책하는 영상을 봐요","텔레비전으로 저녁 뉴스를 봐요"],"answer":1,"explain":"TV로 좀 재밌는 영상을 보면서 떡볶이를 먹는 편이고요.","optionsEn":["She watches a cooking show about salads on TV","She watches fun videos on TV while eating","She watches videos of her dog out walking","She watches the evening news on TV then"]},"inference":{"q":"Why is craving spicy food surprising for her specifically?","options":["못 먹는데도 스트레스 때문에 먹고 싶어져요","의사가 매운 음식으로 살을 빼라고 했어요","매운 음식이 스트레스받을 때 살을 빼 줘요","혼자 있기 싫어서 강아지 옆에서만 먹어요"],"answer":0,"explain":"저는 매운 걸 잘 못 먹는 맵찔이예요, but stress still makes her crave it.","optionsEn":["She craves it from stress even though she can't handle it","Her doctor told her to lose weight with spicy food","Spicy food helps her lose weight when she's stressed","She only eats beside her dog because she hates being alone"]}},"asg-cheat-5":{"detail":{"q":"What exactly does she do in her example stress answer?","options":["하루 종일 자고 밖에 나가지 않아요","매운 음식을 먹어서 스트레스를 풀어요","음악을 들으면서 걷고, 걸으면 기분이 좋아져요","친구에게 전화해서 마음이 편해질 때까지 말해요"],"answer":2,"explain":"보통은 음악 들으면서 걸어요. 걸으면 기분이 좋아지거든요.","optionsEn":["She sleeps all day and doesn't go outside at all","She eats spicy food to relieve her stress that way","She walks while listening to music and feels better","She calls a friend and talks until she feels calm"]},"inference":{"q":"Why is 'it depends, but usually' safer than one fixed answer?","options":["하나만 골라서 말해도 자연스럽고 충분해요","상대가 원래 질문을 잊어버리게 돼요","사실은 대답이 매번 사실임을 증명할 수 있어요","실제 예를 하나도 들지 않아도 돼요"],"answer":0,"explain":"하나만 골라서 말해도 자연스러워요 — picking just one sounds natural.","optionsEn":["Picking just one thing sounds natural and is enough","It makes the other person forget the original question","It proves her answer is actually true every single time","She doesn't have to give any real example at all"]}},"asg-cheat-6":{"detail":{"q":"Which two groups does he name from 2016?","options":["샤이니와 원더걸스를 좋아했어요","드라마 배우 두 명을 좋아했어요","택시에서 본 그룹 하나를 좋아했어요","샤이니만 좋아하고 다른 그룹은 없었어요"],"answer":0,"explain":"샤이니랑 원더걸스 그런 아이돌 그룹에 관심이 생겨서."},"inference":{"q":"What is true about his first real conversation?","options":["기사가 한국어를 안 써서 완전히 실패했어요","한국말로 대답하니 생각보다 편했어요","선생님 없이는 누구와도 말할 수 없었어요","매일 쓰는 표현을 배우기 전에 일어났어요"],"answer":1,"explain":"생각보다 편했어요."}},"asg-tofu-1":{"detail":{"q":"Which exact pairing of person and job is correct?","options":["간호사는 일본 사람이고 선생님은 김혜리예요","두 사람 모두 학교에서 가르치는 선생님이에요","선생님은 일본 사람이고 간호사는 김혜리예요","두 사람 모두 병원에서 일하는 간호사예요"],"answer":2,"explain":"저는 선생님이에요 and 저는 간호사예요.","optionsEn":["The nurse is Japanese and the teacher is 김혜리","Both women are teachers who teach at a school","The teacher is Japanese and the nurse is 김혜리","Both women are nurses who work at a hospital"]},"inference":{"q":"What can you infer from her two short sentences?","options":["자기 출신을 잘 모르고 있는 거예요","출신 이야기를 피하려고 하는 거예요","상대방이 한국 사람인지 묻는 거예요","잘못된 생각을 바로잡고 있는 거예요"],"answer":3,"explain":"아니요. 한국 사람이 아니에요, then 저는 일본 사람이에요.","optionsEn":["She doesn't really know her own origin herself","She is trying to avoid talking about her origin","She is asking if the other person is Korean","She is correcting a mistaken idea right away"]}},"asg-tofu-2":{"detail":{"q":"Which exact pairing of place and activity is correct?","options":["바닷가에는 올라가고 산에서는 수영했어요","산에서는 낚시하고 바닷가에서는 쇼핑했어요","산에는 올라가고 바닷가에서는 수영했어요","바닷가에서는 자고 마을에서는 수영했어요"],"answer":2,"explain":"산에 올라 갔어요 and 바닷가에서 수영도 했어요.","optionsEn":["She climbed the beach and swam in the mountain","She fished in the mountain and shopped at the beach","She climbed the mountain and swam at the beach","She slept at the beach and swam in the village"]},"inference":{"q":"How does 다녀왔어요 change the 제주도 trip's timing?","options":["제주도에 갈 예정이고 아직 안 떠났어요","제주도에 살고 집에 놀러 왔어요","제주도에 가서 아직 거기 있어요","제주도에 갔다가 이미 돌아왔다는 뜻이에요"],"answer":3,"explain":"제주도에 다녀왔어요 — 다녀왔어요 means went and came back.","optionsEn":["She plans to go to 제주도 and hasn't left yet","She lives in 제주도 and came to visit home","She went to 제주도 and is still there now","It means she went to 제주도 and already returned"]}},"asg-tofu-3":{"detail":{"q":"Which colour pairing is correct for the two questions?","options":["고추도 옥수수도 둘 다 빨간색이에요.","고추는 노란색이고 옥수수는 빨간색이에요.","고추는 빨간색이고 옥수수는 노란색이에요.","고추는 초록색이고 옥수수는 하얀색이에요."],"answer":2,"explain":"고추는 무슨 색이에요? — 빨간색; 옥수수는 무슨 색이에요? — 노란색.","optionsEn":["Both pepper and corn are red in colour.","The pepper is yellow and the corn is red.","The pepper is red and the corn is yellow.","The pepper is green and the corn is white."]},"inference":{"q":"Why ask 도와줄 수 있어? near the end, not at the start?","options":["옥수수를 못 찾아서 도움을 청했어요.","아빠가 파를 싫어해서 빼 달라고 했어요.","감자를 더 사 오라고 도움을 청했어요.","같이 요리를 시작하려고 도움을 청했어요."],"answer":3,"explain":"도와줄 수 있어? then 요리를 시작할까요? — getting ready to cook together.","optionsEn":["She asked for help because she could not find the corn anywhere.","She asked to leave out spring onions Dad dislikes.","She asked for help buying more potatoes to bring.","She asked for help so they could start cooking together."]}},"asg-iu-1":{"detail":{"q":"Besides everyone else, who is named as loving her?","options":["친구 한 명도 모두라고 말해요","아무도 모두라는 말을 하지 않아요","노래하는 사람 자신도 나도라고 말해요","그 사람의 애인도 나도라고 말해요"],"answer":2,"explain":"모두 사랑하네, 나도 사랑하네 — 나도 means 'me too.'","optionsEn":["One friend also says 모두, meaning everyone","Nobody says the word 모두 in the song at all","The singer herself also says 나도, meaning me too","That person's lover also says 나도, meaning me too"]},"inference":{"q":"Why does twice seeing her not end the wish?","options":["모르는 이름 때문에 다시 묻고 싶어져요","모두의 사랑 때문에 다시 겨루고 싶어져요","애인이 누구인지 다시 확인하고 싶어져요","아름다운 모습 때문에 다시 보고 싶어져요"],"answer":3,"explain":"아름다운 그 모습을 자꾸만 보고 싶네.","optionsEn":["Because of her unknown name, she wants to ask again","Because of everyone's love, she wants to compete again","Because of whose lover she is, she wants to check again","Because of her beauty, she wants to see her again"]}},"asg-tofu-4":{"detail":{"q":"Where exactly is 아린, according to the person who answered?","options":["자리에 앉아서 긴 회의를 하고 있어요","학교에 있어서 늦게 돌아올 거예요","휴가를 가서 다음 주에 돌아와요","머리가 아파서 집으로 돌아갔어요"],"answer":3,"explain":"지금 자리에 안 계세요 because 머리가 아파서 집에 갔어 — she went home.","optionsEn":["She is sitting at her seat in a long meeting","She is at school and will return late today","She is on holiday and will return next week","Her head hurt, so she went back home"]},"inference":{"q":"Why is tomorrow, not later today, the suggested time to call?","options":["전화 소리가 잘 들리지 않아서예요","머리가 아파서 집에 가고 없어요","전화하는 사람이 아린 이름을 몰라요","아린이 한 시간 안에 돌아올 거예요"],"answer":1,"explain":"She went home because 머리가 아파서, so 내일 다시 전화해 주세요 — call again tomorrow.","optionsEn":["Because the phone sound is not heard well","Because her head hurt and she went home","Because the caller does not know 아린's name","Because 아린 will return within an hour today"]}},"asg-iu-2":{"detail":{"q":"What colour is the moon drawn on the necklace she will wear?","options":["받은 목걸이에 빨간 달이 그려져 있어요","산 목걸이에 노란 달이 그려져 있어요","찾은 목걸이에 하얀 달이 그려져 있어요","받은 목걸이에 파란 달이 그려져 있어요"],"answer":3,"explain":"The necklace with a blue moon drawn on it, worn with the funny T-shirt. 근거: 받은 목걸이에 파란 달이 그려져 있어요","optionsEn":["The necklace she received has a red moon drawn on it","The necklace she bought has a yellow moon drawn on it","The necklace she found has a white moon drawn on it","The necklace she received has a blue moon drawn on it"]},"inference":{"q":"What does dreaming of two strange grandmas together show?","options":["늙으면 이상함을 멈춰야 한다고 생각해요","다음 여름에 해외로 여행 가고 싶어요","평생 이상하게 함께 있고 싶어요","다른 사람에게 이상함을 숨겨야 해요"],"answer":2,"explain":"넌 내 앞에선 평생 이상해도 돼 — strange for your whole life before me.","optionsEn":["She thinks they must stop being strange when old","She wants to travel abroad next summer together","She wants to stay strange together for life","She must hide her strangeness from other people"]}},"asg-ria-1":{"detail":{"q":"Which four fruits does she name before the keyring draw?","options":["파인애플, 딸기, 복숭아, 사과예요","바나나, 포도, 멜론, 레몬이에요","사과, 배, 오렌지, 키위예요","딸기, 블루베리, 복숭아, 자두예요"],"answer":0,"explain":"파인애플, 딸기, 복숭아, 사과 — and she wants one of these four.","optionsEn":["They are pineapple, strawberry, peach and apple","They are banana, grape, melon and lemon","They are apple, pear, orange and kiwi fruit","They are strawberry, blueberry, peach and plum"]},"inference":{"q":"Why does 'smaller than I thought' keep mattering in this video?","options":["회색 캐릭터가 갈색보다 작아요","일본의 기계가 생각보다 작아요","과일 키링도 손수건도 생각보다 작아요","사실은 가방이 이긴 것들을 넣기에 작아요"],"answer":2,"explain":"She says 생각한 것보다 작아요 about both the fruit keyring and the handkerchief.","optionsEn":["The grey character is smaller than the brown one she wanted","The machines in Japan are smaller than expected","Both fruit keyring and handkerchief are smaller than expected","Her bag is actually too small for the things she won"]}},"asg-tofu-5":{"detail":{"q":"Through exactly what did she escape last time?","options":["조금 이따가 하겠다고 하고 현관문으로 도망쳤어요","조금 이따가 하겠다고 하고 엄마 방으로 도망쳤어요","조금 이따가 하겠다고 하고 창문으로 도망쳤어요","조금 이따가 하겠다고 하고 정원 문으로 도망쳤어요"],"answer":2,"explain":"너는 창문으로 도망쳤어.","optionsEn":["She said she would do it a little later and escaped through the front door","She said she would do it a little later and escaped to Mum's room","She said she would do it a little later and escaped through the window","She said she would do it a little later and escaped through the garden gate"]},"inference":{"q":"What can you infer from Mum's 'princess' ending?","options":["포기하고 오늘 밤 방을 직접 청소하기로 했어요","방이 깨끗해서 남은 일이 없다고 믿었어요","딸이 정말 피곤해서 쉬어야 한다고 생각했어요","또 미루는 것을 받지 않고 지금 청소하라고 단호했어요"],"answer":3,"explain":"이제 가서 청소를 끝내라, 우리 공주님.","optionsEn":["She gave up and decided to clean the room herself tonight","She believed the room was clean and no work remained","She thought her daughter was really tired and needed rest","She refused more delay and told her firmly to clean now"]}},"asg-iu-3":{"detail":{"q":"Which style comes between Ballad and Hip-Hop?","options":["디스코가 세 가지 중 가운데에 있어요","재즈가 세 가지 중 가운데에 있어요","트로트가 세 가지 중 가운데에 있어요","오페라가 세 가지 중 가운데에 있어요"],"answer":0,"explain":"Order: Ballad, Disco, Hip-Hop.","optionsEn":["Disco is in the middle of the three styles","Jazz is in the middle of the three styles","트로트 is in the middle of the three styles","Opera is in the middle of the three styles"]},"inference":{"q":"Why does the style not matter to her?","options":["음악 스타일의 차이를 듣지 못하기 때문이에요","숨지 말고 끌리는 대로 해야 하기 때문이에요","무대에서는 한 가지 스타일만 허용되기 때문이에요","음악을 그만두기를 바라기 때문이에요"],"answer":1,"explain":"상관없어 너 끌리는 대로 해, with 널 숨기지 마.","optionsEn":["Because she cannot hear differences between music styles","Because you must not hide; follow what draws you","Because only one style is allowed on the stage","Because she hopes you will give up music altogether"]}},"asg-ria-2":{"detail":{"q":"Besides an older person, who exactly must get 존댓말?","options":["처음 보는 사람에게도 무조건 존댓말을 써요","같은 나이의 친한 친구에게 존댓말을 써요","매일 보는 아는 아이에게 존댓말을 써요","집에 있는 동생에게 존댓말을 써요"],"answer":0,"explain":"처음 보는 사람한테는 무조건 존댓말을 써요.","optionsEn":["You always use 존댓말 with someone you meet for the first time too","You use 존댓말 with a close friend of exactly the same age as you are","You use 존댓말 with a child you know and see every single day","You use 존댓말 with a younger sibling who lives at home with you"]},"inference":{"q":"Why would supporting with the other hand count as respectful?","options":["물건을 손으로 만지면 안 되기 때문이에요","행동으로도 존중을 보여 주기 때문이에요","물건이 비싸고 무겁다는 것을 보이기 때문이에요","상대방이 물건을 못 보게 하기 때문이에요"],"answer":1,"explain":"말뿐만 아니라 행동도 좀 조심해야 돼요, so actions carry respect too.","optionsEn":["Because you must not touch the object directly with your hand","Because it shows respect through your actions as well","Because it shows the object is expensive and heavy","Because it stops the other person seeing the object"]}},"asg-tofu-6":{"detail":{"q":"Which man changes his answer about speaking Korean well?","options":["언어가 문제라고 말한 남자가 답을 바꿨어요.","부모님 허락을 강조한 남자가 답을 바꿨어요.","문화차이를 걱정한 남자가 답을 바꿨어요.","마음에 들면 된다고 한 남자가 답을 바꿨어요."],"answer":0,"explain":"솔직히 문제가 언어예요, then 그러면, 네 할 수 있어요.","optionsEn":["The man who said language was the problem changed his answer.","The man who stressed his parents' permission changed his answer.","The man who worried about cultural differences changed his answer.","The man who said liking her was enough changed his answer."]},"inference":{"q":"How does that change show his real worry?","options":["부모님 결정이 말보다 더 큰 걱정이었어요.","외국인과의 결혼보다 말이 통하는지가 걱정이었어요.","결혼하면 문화차이가 사라진다고 생각했어요.","어디 사는지가 말보다 더 큰 걱정이었어요."],"answer":1,"explain":"He is not good at languages, but good Korean from her makes it possible.","optionsEn":["His parents' decision worried him more than the language did.","Being able to communicate worried him more than marrying a foreigner.","He thought cultural differences would disappear after marriage.","Where they would live worried him more than the language did."]}},"asg-iu-4":{"detail":{"q":"What exact kind of words does she want left out?","options":["여름을 멀리 보내면서 어려운 말을 빼고 싶어요","여름에게 있어 달라고 하면서 거친 말을 빼고 싶어요","여름에게 편지를 쓰면서 슬픈 말을 빼고 싶어요","작별 파티를 하면서 멋진 말을 빼고 싶어요"],"answer":0,"explain":"어려운 말 없이 이대로 보내 주자 멀리 — 어려운 말 means 'difficult words.'","optionsEn":["She wants to leave out difficult words as she sends summer far away.","She wants to leave out harsh words as she asks summer to stay.","She wants to leave out sad words as she writes summer a letter.","She wants to leave out fancy words as she holds a farewell party."]},"inference":{"q":"Why ask summer not to look back if she will miss it?","options":["그 여름이 내일 다시 돌아올 거라고 생각해요","붙잡지 않고 부드럽고 깨끗하게 헤어지고 싶어요","긴 여름을 이미 완전히 잊어버렸어요","화가 나서 여름을 다시 기억하고 싶지 않아요"],"answer":1,"explain":"뒤돌아보지 마 and 어려운 말 없이 보내 주자, but also 그리울 거야 — letting go while still caring.","optionsEn":["She thinks that summer will come back again tomorrow.","She wants to part gently and cleanly, without holding on.","She has already completely forgotten her long summer.","She is angry and does not want to remember summer again."]}},"asg-iu-5":{"detail":{"q":"What does she say they are running away from?","options":["마을에 있는 학교에서 도망쳐요","밖에 내리는 비에서 도망쳐요","가까운 시끄러운 파티에서 도망쳐요","우리 주변의 세상에서 도망쳐요"],"answer":3,"explain":"세상에게서 도망쳐 Run on — run away from the world.","optionsEn":["They are running away from the school in the village.","They are running away from the rain falling outside.","They are running away from a loud party nearby.","They are running away from the world around them."]},"inference":{"q":"Why is 'together' repeated in different forms through the song?","options":["마을 밖으로 가는 길을 잘 몰라요","연인이 대답을 계속 피하고 있어요","혼자 가는 여행이 아니라 같이 가는 거예요","도착할 때 옆에 있을 사람이 필요해요"],"answer":2,"explain":"꼭 같이 가줄래?, 나와 저 끝까지 가줘 and 나와 함께 겁 없이 all frame the escape as shared.","optionsEn":["She does not really know the way out of the village.","Her lover keeps avoiding giving her an answer.","It is not a solo trip; they are going together.","She needs someone beside her when she arrives."]}},"asg-iu-6":{"detail":{"q":"The familiar wind passes over which exact object?","options":["창문 옆에 있는 작은 탁자예요","너와 머물던 작은 의자예요","발 근처 바닥에 있는 편지예요","문 옆에 있는 작은 가방이에요"],"answer":1,"explain":"너와 머물던 작은 의자 위에 같은 모습의 바람이 지나네.","optionsEn":["It is the small table beside the window.","It is the small chair where she stayed with you.","It is the letter on the floor near her feet.","It is the small bag beside the door."]},"inference":{"q":"Why compare a future meeting to a movie?","options":["그리움이 영화처럼 만남이 되길 바라요","의자가 언젠가 영화에 나올 거라고 생각해요","영화에 나와서 화면에서 만나고 싶어요","언제 어디서 만날지 정확히 알고 있어요"],"answer":0,"explain":"그리워하면 언젠가 만나게 되는 어느 영화와 같은 일들이 이뤄져 가기를.","optionsEn":["She hopes her longing will become a meeting, like in a movie.","She thinks the small chair will appear in a movie someday soon.","She wants to be in a movie and meet you on the big screen.","She knows exactly when and where the two of them will meet."]}},"asg-ria-3":{"detail":{"q":"The cheese she does not choose, on the right, is just…","options":["오른쪽 치즈는 체다만 들어 있어요","오른쪽 치즈는 모차렐라만 들어 있어요","오른쪽 치즈는 세 가지가 섞여 있어요","오른쪽 치즈는 크림치즈만 들어 있어요"],"answer":1,"explain":"She chooses 세 가지 치즈가 들어있어요; the one on the right is just mozzarella.","optionsEn":["The cheese on the right contains only cheddar.","The cheese on the right contains only mozzarella.","The cheese on the right is a mix of three kinds.","The cheese on the right contains only cream cheese."]},"inference":{"q":"Why does the recipe still work despite the cheese tteokbokki?","options":["소시지 행사가 매운맛을 대신해 줘요","사실은 언니의 초콜릿 음료가 매운맛을 더해요","보라색 뚜껑 얼음 컵이 맛을 바꿔요","꼭 사야 하는 스파게티 컵라면은 샀어요"],"answer":3,"explain":"The spicy tteokbokki was missing, but 무조건 스파게티 맛 컵라면을 사야 돼요 — the key point — is kept.","optionsEn":["The sausage offer takes the place of the spiciness.","Her sister's chocolate drink actually adds the spiciness.","The purple-lidded ice cup changes the flavour.","She bought the spaghetti cup noodles she absolutely had to."]}},"asg-summer2-1":{"detail":{"q":"Which time pair is exact?","options":["아침은 열 시쯤 먹었고 지금은 저녁 여섯 시예요","아침은 여섯 시에 먹었고 지금은 밤 열 시예요","아침은 열 시쯤 먹었고 지금은 낮 열두 시예요","아침은 낮에 먹었고 지금은 밤 열 시예요"],"answer":0,"explain":"오늘 아침에 10시쯤에 아침을 먹고; already 6 p.m.","optionsEn":["She ate breakfast around ten, and now it is six in the evening.","She ate breakfast at six in the morning, and now it is ten at night.","She ate breakfast around ten in the morning, and now it is twelve noon.","She ate breakfast at noon today, and now it is ten at night."]},"inference":{"q":"What is true but not said directly?","options":["배고픔 때문에 가장 복잡한 요리에 도전했어요","배고픔과 습관 모두 빠르고 간단한 요리를 가리켜요","습관 때문에 하루 종일 굶고도 저녁을 건너뛰었어요","아보카도를 샐러드와 먹을 수 없어서 파스타를 골랐어요"],"answer":1,"explain":"Nothing since breakfast; 간단하고 쉬운 요리만 해요.","optionsEn":["Her hunger made her take on the most complicated dish.","Both her hunger and her habits point to quick, simple cooking.","Her habits made her skip dinner even after starving all day.","She chose pasta because avocado cannot go with salad."]}},"asg-ria-4":{"detail":{"q":"Which exit does she use in the new neighbourhood?","options":["9번 출구로 나가서 계단을 많이 올라가요","6번 출구로 나가서 계단을 많이 내려가요","3번 출구로 나가서 계단을 많이 올라가요","2번 출구로 나가서 짧은 에스컬레이터를 타요"],"answer":2,"explain":"Exit 3 and 계단이 엄청 많네요.","optionsEn":["She leaves by Exit 9 and climbs a lot of stairs.","She leaves by Exit 6 and goes down a lot of stairs.","She leaves by Exit 3 and climbs a lot of stairs.","She leaves by Exit 2 and takes a short escalator."]},"inference":{"q":"How does the snack solve her problem?","options":["서점에 가는 것을 포기하고 집에 있게 해 줘요","저녁 6시 전에 제대로 된 저녁을 줘요","지하철을 탈 필요가 없게 해 줘요","배고픔을 빨리 달래고 서점에 갈 시간을 남겨 줘요"],"answer":3,"explain":"Hungry but 시간이 별로 없어요: 그냥 치킨이랑 물을 샀어요.","optionsEn":["It lets her give up going to the bookstore and stay home.","It gives her a proper dinner before six in the evening.","It means she does not need to take the subway.","It quickly eases her hunger and leaves time for the bookstore."]}},"asg-summer2-2":{"detail":{"q":"Who exactly does she say there are really many of inside?","options":["학교 여행 온 아이들이 많다고 말해요","문을 닫기 기다리는 직원이 많다고 말해요","외국인 관광객이 정말 많다고 말해요","식당 문 열기를 기다리는 사람이 많아요"],"answer":2,"explain":"여기에는 외국인 관광객이 정말 많아요, probably because of the famous library.","optionsEn":["She says there are many children on a school trip.","She says there are many staff waiting to close up.","She says there are really many foreign tourists.","There are many people waiting for restaurants to open."]},"inference":{"q":"Why did she expect many people before seeing the basement?","options":["친구가 큰 모임을 데려올 거라고 생각했어요","식당이 곧 점심시간에 닫을 거라고 생각했어요","건물 안에 비가 많이 올 거라고 생각했어요","주말이라 사람이 많을 거라고 생각했어요"],"answer":3,"explain":"오늘 주말이라서 사람이 많을 거라고 생각했는데 생각보다 괜찮아요.","optionsEn":["She thought her friend would bring a big group along.","She thought the restaurants would close at lunchtime.","She thought it would rain heavily inside the building.","She thought there would be many people because it is the weekend."]}},"asg-ria-5":{"detail":{"q":"Which pair is correct versus actually said?","options":["맞는 말도 당겨요이고 사람들도 당겨요라고 해요.","맞는 말은 땡겨요인데 사람들은 당겨요라고 해요.","맞는 말은 당겨요인데 사람들은 땡겨요라고 해요.","맞는 말도 땡겨요이고 사람들도 땡겨요라고 해요."],"answer":2,"explain":"원래는 '땡겨요'가 아니라 '당겨요'예요, but 다 그냥 땡겨요라고 해요.","optionsEn":["The correct form is 당겨요, and people also say 당겨요.","The correct form is 땡겨요, but people say 당겨요.","The correct form is 당겨요, but people say 땡겨요.","The correct form is 땡겨요, and people also say 땡겨요."]},"inference":{"q":"What inference follows from teaching a wrong expression?","options":["맞는 표현은 실제로 전혀 쓰이지 않아요.","배우는 사람은 실제 말을 무시해야 해요.","세게 말하면 어떤 표현도 맞아져요.","실제로 말하는 모습이 맞는 표현과 다를 수 있어요."],"answer":3,"explain":"이거는 사실 틀린 표현이에요, but 실제로는 사람들이 그렇게 발음 안 해요.","optionsEn":["The correct expression is never actually used by anyone at all.","Learners should simply ignore how people really speak every day.","Saying it strongly enough makes any expression correct in the end.","How people actually speak can differ from the correct expression."]}},"asg-summer2-3":{"detail":{"q":"When was the earlier visit that ended with only a photo?","options":["어젯밤에는 거기서 친구를 만났어요","지난여름에는 도서관이 닫혀 있었어요","지난겨울에도 자리가 없어서 사진만 찍었어요","지난봄에는 하루 종일 거기서 공부했어요"],"answer":2,"explain":"지난번에 제가 겨울에 그 도서관에 한번 가봤어요, but 자리가 없어서 사진만 찍고 그냥 나왔어요.","optionsEn":["Last night, she met a friend there for a while","Last summer, the library was closed for a while","Last winter too, no seat, so she only took a photo","Last spring, she studied there all day long"]},"inference":{"q":"How could she improve her chance next time?","options":["저녁 사람들이 온 뒤에 더 늦게 와요","사진만 다시 찍고 빨리 도서관을 떠나요","날씨가 따뜻해질 때까지 다시 가지 않아요","도서관에 사람이 차기 전에 더 일찍 와요"],"answer":3,"explain":"항상 자리가 없어요 and 빈자리가 하나도 없었어요, so 다음에는 더 일찍 와야겠어요.","optionsEn":["Come later, after the evening people have arrived","Only take a photo again and leave the library quickly","Do not go again until the weather becomes warm","Come earlier, before the library fills up with people"]}},"asg-summer2-4":{"detail":{"q":"Exactly what time does she say it is when she wakes?","options":["아홉 시가 조금 넘었고 졸리고 얼굴이 부었어요","정확히 일곱 시이고 옷을 다 입었어요","정확히 낮 열두 시이고 아침 내내 잤어요","자정이고 영화를 보느라 늦게 잤어요"],"answer":0,"explain":"지금 아홉 시가 조금 넘었어요, 조금 졸려요, 얼굴도 조금 부었어요.","optionsEn":["It is a little past nine, and she is sleepy with a puffy face","It is exactly seven, and she is already fully dressed","It is exactly noon, and she slept all morning","It is midnight, and she stayed up late watching a film"]},"inference":{"q":"Why does she go out before eating, instead of eating first?","options":["집 근처 카페에서 커피를 마시고 싶어요","매일 아침 먹기 전에 운동을 해요","친구가 같이 아침 먹으려고 기다려요","집에 아침으로 먹을 빵이 없어요"],"answer":3,"explain":"지금 집에 빵이 없어서 빵을 사러 갈 거예요 — no bread at home, so she goes to buy some.","optionsEn":["She wants to drink coffee at a cafe near home","She exercises before breakfast every single morning","A friend is waiting to eat breakfast with her","There is no bread at home to eat for breakfast"]}},"asg-ria-6":{"detail":{"q":"The person asking 안 추워? wears a hoodie of which colour?","options":["트렌치코트 옆 하얀색이에요","옆 목도리와 같은 빨간색이에요","패딩과 같은 검은색이에요","민소매 옆 분홍색이에요"],"answer":3,"explain":"분홍색 후드티 is a pink hoodie; the red item is a scarf worn by someone else.","optionsEn":["White, beside the trench coat","Red, the same as the scarf beside it","Black, the same as the padded jacket","Pink, beside the sleeveless top"]},"inference":{"q":"Why does she agonise every morning about what to wear?","options":["겨울 옷을 전부 새로 사야 해요","아침과 점심 비 때문에 마른 옷이 필요해요","추운 아침과 따뜻한 점심에 맞는 옷이 필요해요","사진에 계절 옷이 가득한 옷장이 나와요"],"answer":2,"explain":"너무 쌀쌀해서 놀랐어요 in the morning, but 점심에는 또 엄청 따뜻해요.","optionsEn":["She has to buy all her winter clothes new","She needs dry clothes because of morning and lunchtime rain","She needs clothes that suit a cold morning and warm lunchtime","The photo shows a closet full of seasonal clothes"]}},"asg-summer2-5":{"detail":{"q":"What exactly did she order at the quiet cafe?","options":["베이글이 다 팔려서 라떼만 시켰어요","사실은 공휴일이라 베이글과 아이스티를 시켰어요","가족과 함께 케이크와 커피를 시켰어요","조용한 카페에서 베이글과 라떼를 시켰어요"],"answer":3,"explain":"The cafe is not very popular but peaceful; she ordered a bagel and a latte. 베이글과 라떼를 시켰어요.","optionsEn":["The bagels had sold out, so she ordered only a latte","Actually, because it was a public holiday, she ordered a bagel and iced tea","She ordered cake and coffee together with her family","She ordered a bagel and a latte at the quiet cafe"]},"inference":{"q":"Why do she and her father always celebrate birthdays together?","options":["두 사람이 생일이 완전히 똑같아요","두 사람의 생일이 서로 비슷해요","파티를 한 번 하면 더 싸요","두 사람이 같은 집에 살아요"],"answer":1,"explain":"제 생일하고 아버지의 생일이 비슷해서 항상 같이 생일 파티를 해요.","optionsEn":["The two of them have exactly the same birthday","Their birthdays are close to each other","Holding one party is cheaper","The two of them live in the same house"]}},"asg-summer2-6":{"detail":{"q":"About how long did she rest at the cafe?","options":["엽서를 쓰고 책을 읽으며 십 분 정도 쉬었어요","엽서를 쓰고 책을 읽으며 삼십 분 정도 쉬었어요","엽서를 쓰고 책을 읽으며 두 시간 정도 쉬었어요","엽서를 쓰고 책을 읽으며 한 시간 정도 쉬었어요"],"answer":2,"explain":"카페에서 한 2시간 정도 쉬다가.","optionsEn":["She rested for about 10 minutes, writing a postcard and reading a book","She rested for about 30 minutes, writing a postcard and reading a book","She rested for about two hours, writing a postcard and reading a book","She rested for about one hour, writing a postcard and reading a book"]},"inference":{"q":"Why does 'did almost nothing, already evening' make sense?","options":["일찍 일어나고 관광이 저녁까지 모든 시간을 채웠어요","하루 종일 쇼핑해서 브런치와 카페 시간이 없었어요","하루 종일 비가 와서 저녁까지 실내에 있었어요","늦게 일어나고 더위와 긴 카페 휴식이 하루를 채웠어요"],"answer":3,"explain":"아무것도 안 했는데 벌써 저녁 시간이에요.","optionsEn":["She woke early, and sightseeing filled all the time until evening","She shopped all day, so there was no time for brunch or a cafe","It rained all day, so she stayed indoors until evening","She woke late, and the heat and long cafe rest filled the day"]}},"asg-lina-5":{"detail":{"q":"Which statement about the children's 김밥 is correct?","options":["재료가 다르고 서로 나눠 먹기도 해요","재료는 다르지만 아무도 나눠 먹지 않아요","재료가 모두 같아서 나눠도 달라지지 않아요","가게에서 다른 김밥을 사서 나눠 먹어요"],"answer":0,"explain":"오이/불고기 fillings differ, 서로 나눠 먹기도 해요.","optionsEn":["The ingredients differ, and they sometimes share and eat together","The ingredients differ, but nobody shares and eats together","The ingredients are all the same, so sharing changes nothing","They buy different 김밥 at a shop and share it"]},"inference":{"q":"Why is sharing especially enjoyable here?","options":["김밥은 가을 소풍에서만 먹을 수 있기 때문이에요","도시락마다 맛이 다를 수 있기 때문이에요","아무도 소풍 장소에 도시락을 가져오지 않기 때문이에요","아이들이 소풍에서 함께 앉을 수 없기 때문이에요"],"answer":1,"explain":"Different fillings let them taste more than one kind.","optionsEn":["Because 김밥 can only be eaten at an autumn picnic","Because each lunchbox can taste different","Because nobody brings a lunchbox to the picnic place","Because the children cannot sit together at the picnic"]}},"asg-lina-3":{"detail":{"q":"When a 연 flies high, what exact action follows, and why?","options":["줄을 끊어서 나쁜 운을 멀리 보내요","줄을 당겨서 윷놀이를 하게 해요","줄을 길게 해서 좋은 운을 받아요","줄을 묶어서 집 위에 머물게 해요"],"answer":0,"explain":"줄을 끊어버려요 because 연에 나쁜 운을 실어서 멀리멀리 날려보낼 수 있다고 믿었어요.","optionsEn":["They cut the string and send bad luck far away","They pull the string to make them play 윷놀이","They lengthen the string and receive good luck","They tie the string and keep it above the house"]},"inference":{"q":"Why does 세뱃돈 make children especially happy in context?","options":["절 대신 인사를 해서 받는 돈이기 때문이에요","좋은 말 뒤에 새해 복을 나누기 때문이에요","떡국과 전통 놀이를 안 해도 되기 때문이에요","좋은 말보다 먼저 돈을 받기 때문이에요"],"answer":1,"explain":"Adults give 덕담 then 세뱃돈; money shares new year's luck.","optionsEn":["Because it is money received for greeting instead of bowing","Because it shares New Year luck after the good words","Because they do not have to eat 떡국 or play traditional games","Because they receive the money before the good words"]}},"asg-lina-1":{"detail":{"q":"Which spring scene does she describe in 제주?","options":["바다 근처에 노란 유채꽃이 많이 피어 있어요.","바다 근처 귤나무에 하얀 눈이 쌓여 있어요.","겨울 산에 빨간 꽃이 많이 피어 있어요.","가을에 노란 꽃 옆에서 귤을 따요."],"answer":0,"explain":"봄이 되면 lots of 유채꽃 bloom near the 제주 seaside.","optionsEn":["Lots of yellow 유채꽃 are in bloom near the sea.","White snow is piled on 귤 trees near the sea.","Lots of red flowers are in bloom on a winter mountain.","In autumn, people pick 귤 beside yellow flowers."]},"inference":{"q":"What is true but not said directly about 제주 food?","options":["제주에서는 해산물을 먹지 않는 것이 좋아요.","귤만이 아니라 제주 음식도 방문할 이유가 돼요.","제주에서는 음식보다 사진이 더 중요해요.","귤만 제주에서 먹을 가치가 있는 음식이에요."],"answer":1,"explain":"흑돼지, 갈치조림 and 해산물들을 꼭 먹어보세요 alongside famous 귤.","optionsEn":["In 제주, it is better not to eat seafood.","Not only 귤, but 제주 food too is a reason to visit.","In 제주, photos are more important than food.","귤 are the only food worth eating in 제주."]}},"asg-lina-4":{"detail":{"q":"How exactly is 잉어빵 different from 붕어빵?","options":["찹쌀과 기름과 버터가 더 많고 더 쫄깃하고 고소해요","찹쌀과 버터가 더 적고 더 마르고 밋밋해요","팥 대신 보라색 고구마 빵이 들어 있어요","설탕과 계피와 땅콩이 든 납작한 모양이에요"],"answer":0,"explain":"붕어빵보다 쫄깃하고 고소한 맛이 나요, because it contains more glutinous rice, oil and butter.","optionsEn":["It has more glutinous rice, oil and butter, and is chewier and nuttier","It has less glutinous rice and butter overall, and is drier and blander","It has purple sweet-potato bread inside instead of the usual 팥 filling","It is flat in shape, with sugar, cinnamon and peanuts inside it"]},"inference":{"q":"How could you spot the sweet-potato version before a bite?","options":["다른 종류보다 훨씬 더 납작해요","빵이 밖에서부터 이미 보라색이에요","물고기가 아니라 도미 모양이에요","빵 밖에 씨앗이 덮여 있어요"],"answer":1,"explain":"고구마 붕어빵은 빵이 보라색이라 예쁘기도 합니다.","optionsEn":["It is much flatter than the other kinds are","The bread is already purple on the outside","It is sea-bream shaped, not fish shaped at all","The outside of the bread is covered with seeds"]}},"asg-lina-2":{"detail":{"q":"Which birthday table matches her description exactly?","options":["케이크만 있고 국이랑 다른 음식은 없어요","잡채랑 갈비찜은 있고 미역국은 빠져 있어요","잡채랑 갈비찜이 있고 미역국은 꼭 있어요","미역국만 있고 다른 음식은 전혀 없어요"],"answer":2,"explain":"이 생일상에는 미역국이 꼭 들어가야 돼요, and tasty foods like 잡채 and 갈비찜 are served too.","optionsEn":["There is only cake, with no soup or other food","There are 잡채 and 갈비찜, but 미역국 is missing","There are 잡채 and 갈비찜, and 미역국 is definitely there","There is only 미역국, with no other food at all"]},"inference":{"q":"How has who eats the birthday soup changed over time?","options":["사람들이 생일에 먹는 걸 완전히 그만뒀어요","엄마를 위한 음식이었는데 이제 생일인 사람이 먹어요","아이들을 위한 음식이었는데 이제 조부모만 먹어요","케이크랑 같이 먹었는데 이제 케이크는 안 돼요"],"answer":1,"explain":"미역국은 아기를 낳은 엄마에게 좋은 음식이에요, but these days 생일날 그냥 내가 미역국을 챙겨먹기도 해요.","optionsEn":["People have completely stopped eating it on their birthdays now","It was food for the mother, but now the birthday person eats it","It was food for children, but now only grandparents eat it","It was eaten with cake, but now cake is not allowed at all"]}},"asg-lina-6":{"detail":{"q":"Which exact pairing does she give for the two easier kinds?","options":["백김치는 고춧가루가 많고, 채식 김치는 젓갈이 가득해요","백김치는 고춧가루가 없고, 채식 김치는 젓갈이 없어요","두 종류 모두 깍둑썰기한 무로만 만들어요","백김치는 젓갈이 없고, 채식 김치는 고춧가루가 없어요"],"answer":1,"explain":"백김치는 고춧가루가 들어가지 않아요; vegetarian 김치 has no 젓갈.","optionsEn":["백김치 has lots of chilli powder, and vegetarian 김치 is full of 젓갈","백김치 has no chilli powder, and vegetarian 김치 has no 젓갈","Both kinds are made only from cubed radish pieces","백김치 has no 젓갈, and vegetarian 김치 has no chilli powder"]},"inference":{"q":"Why start with people who find 김치 hard to eat?","options":["종류가 많으면 매운맛이나 냄새 문제를 피할 수 있어요","모두 배추김치만 먹어야 한다고 보여 줘요","국물 음식과 절대 어울리지 않는다고 경고해요","모든 종류가 먹어 보면 똑같다고 말해요"],"answer":0,"explain":"매운맛이나 젓갈의 향 때문에 힘들어하시는 분들, but there are kinds without each.","optionsEn":["With many kinds, people can avoid spice or smell problems","It shows everyone must eat only 배추김치 and nothing else","It warns it never goes well with soupy foods at all","It says every kind tastes the same when you try it"]}},"asg-news-1":{"detail":{"q":"Where exactly will waves rise very high, up to 5 m?","options":["동해와 남해에서 파도가 매우 높게 일겠습니다","강원 동해안에서만 파도가 높게 일겠습니다","사실은 서울 근처 바다에서 파도가 높게 일겠습니다","나라 둘레 모든 바다에서 똑같이 높겠습니다"],"answer":0,"explain":"바다의 물결은 동해와 남해상에서 최고 5m까지 매우 높게 일겠습니다."},"inference":{"q":"Why thick clothes for Seoul tomorrow morning in particular?","options":["서울에 아침 내내 폭설이 내릴 거예요","흐린 하늘 때문에 공기가 따뜻하게 느껴져요","실제 온도보다 더 춥게 느껴질 거예요","높은 파도가 찬 공기를 도시로 가져와요"],"answer":2,"explain":"영하 6도, 체감 온도는 영하 9도 — feels-like drops below actual."}},"asg-news-2":{"detail":{"q":"Exact minute and half of opening goal?","options":["전반 이십 분에 김주찬이 첫 골을 넣었어요","후반 십구 분에 루이스가 첫 골을 넣었어요","후반 이십 분에 김주찬이 첫 골을 넣었어요","경기 마지막 분에 김주찬이 첫 골을 넣었어요"],"answer":0,"explain":"전반 20분 김주찬이."},"inference":{"q":"Why is this win more than promotion news?","options":["승격이 아직 정해지지 않았고 이 승리로 확정했어요","승격은 이미 했고 이 승리로 리그 우승까지 확정했어요","우승은 이미 했고 이 승리로 승격만 추가했어요","둘 다 정해지지 않아 최종전에 달려 있었어요"],"answer":1,"explain":"승격 earlier; 3-1 win으로 2부리그 우승을 확정했습니다."}},"asg-news-3":{"detail":{"q":"Which pairing of place and service is correct?","options":["한 시장은 아이 도서관이 있고 도매시장은 재료를 요리해 줘요","두 시장 모두 집에서 요리할 재료만 팔아요","한 시장은 재료를 요리해 주고 도매시장은 아이 도서관이 있어요","도매시장은 해산물을 요리하고 한 시장은 부모에게 책을 빌려줘요"],"answer":2,"explain":"First market: 대신 조리해 줍니다. 농산물 도매시장: 아이들을 위한 공간."},"inference":{"q":"Why do parents like the market library?","options":["아이가 혼자 장을 보는 동안 요리책을 빌릴 수 있어요","부모가 장을 보는 동안 아이 음식을 팔아 줘요","아이들이 시장 다른 곳에 갈 수 없기 때문이에요","아이가 안전하고 도움을 받는 동안 편하게 장을 봐요"],"answer":3,"explain":"대학생 숙제 도우미가 상주하고, 안전한 곳에 아이를 데려다 놓고 편하게 장을 볼 수 있어 좋다."}},"asg-news-4":{"detail":{"q":"Which exact music belonged to which team?","options":["한국 팀은 영화 음악, 영국 팀은 바람이 분다예요","두 팀 모두 바람이 분다를 썼어요","영국 팀은 영화 음악, 한국 팀은 바람이 분다예요","미국 팀은 영화 음악, 영국 팀은 바람이 분다예요"],"answer":2,"explain":"영국팀이 OST에 맞춰 막을 열었고 대한민국팀은 '바람이 분다'를 배경으로 대미를 장식했습니다."},"inference":{"q":"Why block vehicles if people came to enjoy light?","options":["주요 도로에서 불꽃을 쏘기 때문이에요","자동차로 오는 사람이 없기 때문이에요","올해 축제가 실내에서 열리기 때문이에요","많은 사람을 안전하게 하고 교통을 관리하려고요"],"answer":3,"explain":"주최 측 추산 100만 인파, with strengthened safety and traffic controls."}},"asg-news-5":{"detail":{"q":"What was behind the children posing like models?","options":["사진을 찍는 아이들 뒤에 연못과 정자가 있었어요.","사진을 찍는 아이들 뒤에 벚나무가 있었어요.","사진을 찍는 아이들 뒤에 곰 인형이 있었어요.","사진을 찍는 아이들 뒤에 음악 무대가 있었어요."],"answer":2,"explain":"곰 인형을 배경으로 모델이 된 아이들."},"inference":{"q":"Why still crowded though chilly and blossoms fell early?","options":["사람들은 추위를 피해 실내에만 있으려고 왔어요.","벚꽃이 모든 곳에서 아직 가장 예뻤어요.","눈이 봄꽃을 덮어서 더 예쁘게 보였어요.","맑은 공기와 봄꽃과 행사가 아직 남아 있었어요."],"answer":3,"explain":"맑은 공기와 화사한 봄꽃, 음악공연까지, festivals all weekend."}},"asg-news-6":{"detail":{"q":"Which benefit-and-receiver pairing is correct?","options":["방문객은 안정적인 판로, 농가는 공짜 김치를 얻어요","고령 주민은 배추 판매, 방문객은 축제 일자리를 얻어요","농가는 안정적인 판로, 고령 주민은 농한기 일자리를 얻어요","농가는 농한기 일자리, 고령 주민은 안정적인 판로를 얻어요"],"answer":2,"explain":"지역 농가에는 안정적 판로를, 농한기 고령 주민들에게는 일자리를 창출하는."},"inference":{"q":"How can a visit be more than making 김치?","options":["구경하기 전에 절임 배추를 집으로 가져가요","다른 사람이 김치 만드는 것을 보고 맛만 봐요","자기 배추와 양념과 장갑을 집에서 가져와요","근처를 구경하고 완성된 김치를 집으로 보내요"],"answer":3,"explain":"Visitors can combine the experience with nearby sightseeing, and 완성된 김장은 각자의 가정이나 가족들에게 현장에서 바로 부칠 수 있습니다."}},"asg-news-7":{"detail":{"q":"Which pairing of person and reading story is correct?","options":["신발 세탁 주인은 어휘력이 늘었고 다른 상인은 책을 제일 많이 읽었어요","신발 세탁 주인은 다독왕이고 다른 상인은 말이 좋아졌어요","두 상인 모두 같은 권수로 다독왕이 됐어요","사서가 책을 제일 많이 읽었고 상인은 아이들 책만 빌려요"],"answer":1,"explain":"지난해에만 72권을 읽어 다독왕으로 뽑히기도 했습니다 is the shoe-laundry owner; the other merchant mentions 어휘력 and 예쁜 말."},"inference":{"q":"What do the membership numbers show about the cart's effect?","options":["상인 110명이 모두 가입해서 꾸준히 읽어요","72명이 가입했고 43명이 꾸준히 읽어요","20명만 가입했는데 40명이 꾸준히 읽어요","40명 정도가 가입했고 20명 정도가 꾸준히 읽어요"],"answer":3,"explain":"시장 상인 110여 명 가운데 40여 명이 도서관 회원으로 등록돼 있고 이 가운데 20명 안팎은 꾸준히 책을 읽는 애독자."}},"asg-news-8":{"detail":{"q":"For whom will this trip be an unforgettable memory?","options":["연못과 정자를 찍는 사진작가예요","산길 근처에서 음식을 파는 상인이에요","사진 때문에 휴대전화 용량이 터질 것 같은 방문객이에요","처음 여행에서 단풍을 보는 아이예요"],"answer":3,"explain":"잊을 수 없는 추억 — for a child seeing autumn leaves on a trip for the first time."},"inference":{"q":"Why did so many people come to 내장산 last weekend?","options":["연못 옆에서 불꽃 축제가 열렸어요","평일에는 산이 문을 닫았어요","단풍이 마침내 색색으로 절정에 이르렀어요","단풍이 지고 길이 비어 있었어요"],"answer":2,"explain":"전북 내장산이 색색의 단풍으로 물들었습니다 and 단풍이 절정을 맞았습니다."}},"asg-news-9":{"detail":{"q":"Which school levels does the 200-school pilot cover?","options":["전국의 고등학교에서만 해요","수도권 초등학교에서만 해요","그때는 사실 중학교에서만 하고 내년에 늘려요","전국 초등학교와 중학교, 고등학교에서 해요"],"answer":3,"explain":"전국 초중고 200곳 — elementary, middle and high schools nationwide."},"inference":{"q":"How can strong student support and weak effectiveness both be true?","options":["학생은 찬성했지만 예시 학교 선생님은 반대했어요","한 학교는 찬성했지만 시행은 자율이고 학교 밖 사용은 그대로예요","교육부는 찬성하지만 참여한 학교가 하나도 없어요","처음에는 사실 청소년이 위험해서 학교 밖 사용까지 이미 금지됐어요"],"answer":1,"explain":"10명 중 9명 찬성 at one school, yet 시행 여부 is left to each school and 학교 밖 사용은 그대로."}},"asg-news-10":{"detail":{"q":"Exact number reached after one month?","options":["허용한 곳이 140곳쯤까지 늘었어요","허용한 곳이 400곳쯤까지 늘었어요","허용한 곳이 1,400곳쯤까지 늘었어요","허용한 곳이 1,000곳쯤까지 늘었어요"],"answer":2,"explain":"천4백여 곳까지 늘었습니다."},"inference":{"q":"Why do screens, spacing and movement limits belong together?","options":["반려동물이 주방과 모든 테이블 사이를 자유롭게 다녀요","목줄을 대신해서 개가 아무것도 안 해도 돼요","음식이나 다른 손님과 관계없는 장식일 뿐이에요","반려동물을 주방과 다른 손님 테이블에서 떨어뜨려요"],"answer":3,"explain":"주방 가림막, spaced tables, restricted movement."}},"asg-drama-1":{"detail":{"q":"Which exact pairing is correct?","options":["최 주임님은 얼마 전에 해킹을 당했고 박 주임님은 지난달에 털렸어요","최 주임님은 지난달에 털렸고 박 주임님은 얼마 전에 해킹을 당했어요","두 사람 모두 지난달 같은 날에 해킹을 당했어요","두 사람 모두 스미싱을 당해서 계좌를 잃었어요"],"answer":0,"explain":"얼마전에 폰 해킹 당했잖아요 vs 지난 달에 스미싱 낚여가지고 계좌 털렸죠?"},"inference":{"q":"What does the pushback really imply?","options":["새 휴대폰이 팀 전체에게 너무 비싸요","보안 습관이 나아지기 전에는 새 휴대폰이 위험해요","삐삐는 아무도 훔치고 싶어 하지 않아서 안전해요","팀은 직장에서 휴대폰을 전혀 쓰지 말아야 해요"],"answer":1,"explain":"Hacking + smishing: people with no concept of security."}},"asg-drama-2":{"detail":{"q":"Someone says longest driving must mean most pay. What exact fact refutes it?","options":["주행 시간은 가장 긴데 수입은 가장 적어요","주행 시간은 가장 짧고 수입도 가장 적어요","정비하는 날에만 수입이 가장 많아요","차를 정비해서 수입이 전혀 없어요"],"answer":0,"explain":"주행 시간에 제일 긴데 수입은 제일 적을까요?"},"inference":{"q":"How should the 횡령 accusation be read in context?","options":["운전을 그만하게 할 정식 신고예요","이상한 숫자를 놀리는 말이지 정식 신고가 아니에요","회사 돈을 썼다고 인정했다는 증거예요","회사에 자기 돈을 빌려 달라는 부탁이에요"],"answer":1,"explain":"She jokes 횡령, he says 모함, she says 억울하면 시정하세요 — banter, not confession."}},"asg-drama-3":{"detail":{"q":"Which pairing of machine and side is correct?","options":["공기청정기는 오른쪽에 있고 산소발생기는 왼쪽에 있어요.","산소발생기는 오른쪽에 있고 공기청정기는 왼쪽에 있어요.","공기청정기는 방의 양쪽에 모두 있어요.","산소발생기는 문 옆에 있고 공기청정기는 책상 아래에 있어요."],"answer":0,"explain":"이 오른쪽에 공기청정기, 저 왼쪽에 산소발생기."},"inference":{"q":"What is the boss really doing with instant-success claims?","options":["김 과장의 새 자리가 위험하다고 경고했어요.","사무실을 과장해서 재미있게 소개하고 있었어요.","김 과장에게 회사 승진 규칙을 설명했어요.","김 과장이 유명해질 거라고 진지하게 약속했어요."],"answer":1,"explain":"명당, 대박났잖아 and 천만 관객 감독 just for joining 전략기획실 — playful exaggeration, not a promise."}},"asg-drama-4":{"detail":{"q":"Which pairing matches what he actually said?","options":["2등은 불편하고, 회사는 한국 웹하드 회사 1등이에요","집이 가깝고, 회사는 한국 웹하드 회사 1등이에요","2등은 불편하고, 부모님이 1등 회사를 원했어요","월급이 아주 좋고, 2등은 항상 불편했어요"],"answer":0,"explain":"2등을 하면 마음이 좀 불편해서요 and 유데이터가 우리나라 대한민국에서 웹하드 회사 1등이라는 소리를 들었습니다."},"inference":{"q":"Why is he surprised at the end?","options":["2등이 그를 불편하게 하면 안 된다고 말해요","이미 뽑힌 것처럼 김 과장이라고 불러요","그가 말한 집이 가깝다는 이유를 거절해요","동기를 칭찬하지만 그에게 떠나라고 말해요"],"answer":1,"explain":"After 지원 동기가 좋다 they correct themselves to 김 과장; he repeats 김 과장이요? in surprise."}},"asg-drama-5":{"detail":{"q":"Which pairing of the book and the meal is correct?","options":["책을 황 쌤에게 맡겼고 밥은 주인에게 감사로 제안했어요","책을 황 쌤에게 돌려줬고 밥 이야기는 없어요","책을 복도에 뒀고 밥은 책을 찾은 상이었어요","책을 주인에게 돌려줬고 사과하면서 밥을 제안했어요"],"answer":3,"explain":"책은 주인한테 잘 돌려줬어요, and 내가 밥 살게 follows an apology to 황 쌤, so the meal is not payment for the book."},"inference":{"q":"What attitude does the reassurance-plus-warning show?","options":["이미 일어난 모든 일에 완전히 책임이 있어요","과거는 네 잘못이 아니지만 계속하면 네 잘못이에요","뭘 해도 절대 학생 잘못이 안 된다고 약속해요","지금부터 학생이 뭘 하는지 관심이 없어요"],"answer":1,"explain":"괜찮아, 네 잘못 아닌 거 알아, then 근데 이 시간 이후로도 계속 그러면 네 잘못도 되는 거야 — a chance, with responsibility from now."}},"asg-drama-6":{"detail":{"q":"Which exact set of demands does the caller combine?","options":["전화를 끊고, 은행 공식 번호로 걸고, 신고해요","비밀로 하고, 통화 중에 행동하고, 전액을 안전계좌에 넣어요","가족에게 말하고, 일주일 기다리고, 조금만 자기 계좌에 넣어요","은행에 가고, 공식으로 확인하고, 조사를 결정해요"],"answer":1,"explain":"어느 누구에게도 발설하시면 안 됩니다, urgency, and 통장 전액을 입금 into a 국가안전계좌."},"inference":{"q":"Why are secrecy and urgency together so dangerous here?","options":["돈을 보내기 전에 이야기를 확인하지 못하게 해요","격식 있는 말투를 더 공손하게 들리게 해요","은행이 모든 계좌를 동결할 시간을 줘요","공무원이 조사를 더 빨리 끝내게 해요"],"answer":0,"explain":"Fear plus secrecy plus hurry leaves no time to verify. 근거: 돈을 보내기 전에 이야기를 확인하지 못하게 해요"}},"asg-morip-1":{"detail":{"q":"Exactly when does this museum walk take place?","options":["4월의 첫 주말이고 비가 와요","5월의 첫 주말이고 하늘이 흐려요","5월의 마지막 주말이고 날씨가 정말 좋아요","사실은 6월의 마지막 주말이고 햇빛이 뜨거워요"],"answer":2,"explain":"5월의 마지막 주말이에요 and 날씨가 정말 좋아요.","optionsEn":["It is the first weekend of April and it is raining","It is the first weekend of May and the sky is cloudy","It is the last weekend of May and the weather is really good","Actually it is the last weekend of June and the sunlight is hot"]},"inference":{"q":"Why does naming 이응노 matter for where she is going?","options":["미술관이 유명한 화가의 이름을 가지고 있어요","시립미술관이 그 주말에 닫았어요","이응노가 미술관에서 그녀를 기다려요","사실은 밖에 있는 조각이 모두 이응노 작품이에요"],"answer":0,"explain":"이응노는 한국의 유명한 화가예요, and she is going to 이응노미술관, not 시립미술관.","optionsEn":["The museum carries the name of a famous painter","시립미술관 was closed on that particular weekend","이응노 is waiting for her at the art museum","Actually all the outdoor sculptures are works by 이응노"]}},"asg-morip-2":{"detail":{"q":"How many national parks in Korea?","options":["한국에는 국립공원이 스물네 개 있어요","한국에는 국립공원이 네 개 있어요","한국에는 국립공원이 열네 개 있어요","한국에는 국립공원이 마흔 개 있어요"],"answer":0,"explain":"한국에는 24개의 국립공원이 있어요.","optionsEn":["Korea has 24 national parks in total","Korea has 4 national parks in total","Korea has 14 national parks in total","Korea has 40 national parks in total"]},"inference":{"q":"What kind of outing does she actually want?","options":["부드러운 절 산책보다 힘든 정상 등산을 원해요","힘든 등산보다 부드럽고 편안한 자연 산책을 원해요","조용한 자연 산책보다 붐비는 주말 등산을 원해요","혼자 절까지 걷기보다 유료 안내 투어를 원해요"],"answer":1,"explain":"She skips hike; 마음이 편안해져요.","optionsEn":["She wants a hard summit hike more than a gentle temple stroll","She wants a gentle, peaceful nature walk more than a hard hike","She wants a crowded weekend hike more than a quiet nature walk","She wants a paid guided tour more than walking alone to the temple"]}},"asg-morip-3":{"detail":{"q":"Which exact pairing is correct?","options":["한의원은 침으로 동물을 치료하고 동물 병원은 책을 빌려줘요","동물 병원은 한약으로 사람을 치료하고 한의원은 동물을 위한 곳이에요","한의원은 한약과 침으로 치료하고 동물 병원은 동물을 위한 곳이에요","두 곳 모두 전통 의학으로 사람만 치료해요"],"answer":2,"explain":"한의원은 한약과 침 등 한국의 전통 의학으로 병을 치료하는 곳이에요.","optionsEn":["한의원 treats animals with acupuncture, and the animal hospital lends out books","The animal hospital treats people with herbal medicine, and 한의원 is a place for animals","한의원 treats with herbal medicine and acupuncture, and the animal hospital is for animals","Both places treat only people, using traditional medicine for every patient"]},"inference":{"q":"What does investigating 양녕로 suggest about her?","options":["도서관 길을 찾지 못해서 헤매는 사람이에요","장소에 빨리 도착하는 것만 신경 쓰는 사람이에요","근처 거리 이름을 이미 다 아는 사람이에요","동네의 역사에 관심이 있는 사람이에요"],"answer":3,"explain":"She looked into 양녕로 and learned about the tomb nearby.","optionsEn":["She is someone lost because she cannot find the library","She is someone who only cares about arriving somewhere quickly","She is someone who already knows all the nearby street names","She is someone interested in the neighbourhood's history"]}},"asg-morip-4":{"detail":{"q":"Which exact pairing about the old line is correct?","options":["연남동과 뉴욕에 있는 공원을 연결했어요","서울과 바다를 연결하고 기차가 다녀요","서울과 지금 북한에 있는 신의주를 연결했어요","걷기 위해 만들었고 기차는 없었어요"],"answer":2,"explain":"Line connected 서울–신의주; 신의주는 북한에 있는 도시예요.","optionsEn":["It connected 연남동 with a park located in New York","It connects 서울 with the sea and trains still run","It connected 서울 with 신의주, now in North Korea","It was made for walking and there was never a train"]},"inference":{"q":"Why can a park now occupy a route to another city?","options":["뉴욕 사람들이 이름을 바꿔서 공원이 됐어요","연남동이 인기 많아서 기차가 지하로 갔어요","신의주가 남쪽이 돼서 길이 짧아졌어요","나뉘어서 기차가 없어지고 옛길이 공원이 됐어요"],"answer":3,"explain":"전쟁 후 분단되었어요, no train now; 기찻길이었던 곳을 공원으로 만들었어요.","optionsEn":["People from New York renamed it, so it became a park","연남동 became popular, so the train went underground","신의주 became southern, so the route grew much shorter","Division ended the trains and the old route became a park"]}},"asg-morip-5":{"detail":{"q":"Which brands prove 아모레퍼시픽 is a cosmetics company?","options":["음식점과 카페 같은 유명한 브랜드가 있어요.","쇼핑과 식당가 같은 유명한 브랜드가 있어요.","라네즈와 헤라 같은 유명한 브랜드가 있어요.","아이맥스와 영화관 같은 유명한 브랜드가 있어요."],"answer":2,"explain":"라네즈, 헤라 등의 브랜드로 유명한 한국의 화장품 기업이에요.","optionsEn":["It has famous brands such as restaurants and cafés.","It has famous brands such as shopping and restaurant areas.","It has famous brands such as 라네즈 and 헤라.","It has famous brands such as IMAX and cinemas."]},"inference":{"q":"Why does keeping old 느낌 matter to its popularity?","options":["동네에서 세월이 지나가는 것을 잊을 수 있어요.","동네에서 더 빨리 쇼핑할 수 있어요.","동네에서 젊은 사람들을 피할 수 있어요.","동네에서 세월이 지나가는 것을 느낄 수 있어요."],"answer":3,"explain":"오래된 동네의 느낌을 그대로 살리면서 새롭게 단장한 가게들, 그래서 세월이 느껴져요.","optionsEn":["You can forget time passing by in the neighbourhood.","You can shop more quickly in the neighbourhood.","You can avoid young people in the neighbourhood.","You can feel time passing by in the neighbourhood."]}},"asg-morip-6":{"detail":{"q":"Which pairing of reasons is exactly right?","options":["저녁은 공휴일 때문, 계단은 동화 같은 분위기 때문이에요","저녁은 12월 추위 때문, 계단은 쇼핑몰에 가기 위해서예요","저녁은 더 예쁜 조명, 계단은 주말 사람들을 피하기 위해서예요","저녁은 사람들을 피하기 위해서, 계단은 더 예쁜 조명 때문이에요"],"answer":2,"explain":"조명이 켜졌을 때 더 예쁘다고 들어서 they came in the evening; 주말이라서 사람이 너무 많았어요, so 사람들을 피해서 계단을 올라갔어요.","optionsEn":["The evening was for the public holiday, and the stairs for the fairytale-like mood","The evening was for the December cold, and the stairs to get to a shopping mall","The evening was for prettier lights, and the stairs to avoid the weekend crowds","The evening was to avoid the crowds, and the stairs for the prettier lights"]},"inference":{"q":"What does her description suggest about Christmas in Korea?","options":["사회적 나들이보다 종교적인 날에 더 가까워요","주로 혼자 집에서 보내는 조용한 날이에요","주로 서울 근처 몰에서 쇼핑하는 날이에요","종교적인 날보다 즐거운 사회적 날에 더 가까워요"],"answer":3,"explain":"종교적인 의미가 크지 않아요; instead 오히려 연인이나 친구들과 만나서 놀고, eating something delicious and having fun.","optionsEn":["It is closer to a religious day than to a social outing","It is mainly a quiet day spent alone at home","It is mainly a day for shopping at malls near 서울","It is closer to a fun social day than to a religious day"]}},"asg-hayden-1":{"detail":{"q":"Which pairing of usual drink and drink these days is correct?","options":["보통 아이스를 마시고 요즘 추워서 따뜻한 걸 마셔요","보통 차를 마시고 요즘 추워서 주스를 마셔요","보통 따뜻한 걸 마시고 요즘 추워서 아이스를 마셔요","보통 아이스를 마시고 추워도 절대 안 바꿔요"],"answer":0,"explain":"보통은 아이스 아메리카노를 자주 마시는데, 요즘에는 날씨가 추워서 따뜻한 아메리카노를 마셔요.","optionsEn":["Usually iced, but hot these days because it is cold","Usually tea, but juice these days because it is cold","Usually hot, but iced these days because it is cold","Usually iced, and he never changes even when cold"]},"inference":{"q":"Why does the egg come after the coffee in his routine?","options":["앉아서 먼저 마시고 그다음에 아침을 준비해요","커피가 식는 동안 계란을 튀겨야 해요","커피를 다 마신 뒤에 친구가 계란을 가져와요","커피를 안 마시는 날에만 계란을 먹어요"],"answer":0,"explain":"의자에 앉아서 커피를 마셔요 comes before peeling the boiled egg to dip in salt for breakfast.","optionsEn":["He sits and drinks first, and then prepares breakfast","He has to fry the egg while the coffee cools","A friend brings an egg after he finishes the coffee","He only eats an egg on days he skips coffee"]}},"asg-hayden-2":{"detail":{"q":"Which exact order avoids mixing up the two 'firsts'?","options":["주방이 첫 일이고, 이불이 두 번째예요","이불 뒤 음악, 돌돌이 전 주방이에요","이불이 전체 첫 일이고, 음악이 두 번째예요","청소 전 음악, 첫 일 이불, 나중 주방이에요"],"answer":3,"explain":"음악부터 before starting; 가장 먼저 이불부터 as first task.","optionsEn":["The kitchen is the first job, and the bedding is second","Music after the bedding, kitchen before the lint roller","The bedding is the very first job, and music is second","Music before cleaning, bedding first, kitchen later"]},"inference":{"q":"Why does the music matter to his cleaning routine?","options":["주방이 언제 끝나는지 알려 줘요","이불과 베개 정리를 대신해요","심심한 일을 귀에 더 즐겁게 만들어요","돌돌이가 먼지와 머리카락을 줍게 도와요"],"answer":2,"explain":"청소하는 동안 귀가 심심하니까 음악을 틀어 놓고 청소를 합니다.","optionsEn":["It tells him when the kitchen will be finished","It tidies the bedding and pillow for him","It makes a boring job more enjoyable for his ears","It helps the lint roller pick up dust and hair"]}},"asg-hayden-3":{"detail":{"q":"Exactly how many eggs does he take out, and from where?","options":["냉장고에서 계란 한 개를 꺼내요","냉동실에서 계란 두 개를 꺼내요","식탁에서 계란 한 개를 가져와요","집 근처 가게에서 계란 여섯 개를 사요"],"answer":0,"explain":"냉장고 문을 열고 계란을 한 개 꺼내 줄게요 — one egg from the fridge.","optionsEn":["He takes one egg out of the fridge","He takes two eggs out of the freezer","He brings one egg from the table","He buys six eggs from a shop near home"]},"inference":{"q":"Why is 동안 the key word for how this breakfast is organised?","options":["처음에는 계란을 굽기 전에 토스트를 먹는다는 뜻이에요","월요일 아침이 평소보다 크다는 뜻이에요","토스트와 계란후라이를 동시에 한다는 것을 보여 줘요","빵을 냉동실에서 먼저 꺼냈다는 뜻이에요"],"answer":2,"explain":"토스트기로 빵을 굽는 동안 저는 계란후라이를 만들어 줄게요.","optionsEn":["At first it means he eats the toast before frying the egg","It means Monday breakfast is bigger than usual","It shows he makes toast and a fried egg at the same time","It means he took the bread from the freezer first"]}},"asg-hayden-4":{"detail":{"q":"Exact shape comparison he makes?","options":["쿠키 모양이 아니라 네모난 마시멜로 같아요","쿠키 모양이 아니라 동그란 초콜릿 바 같아요","쿠키 모양이 아니라 동그란 마시멜로 같아요","쿠키 모양이 아니라 긴 떡 같아요"],"answer":2,"explain":"동그란 마시멜로 같이 생겼는데.","optionsEn":["Not cookie-shaped, but like a square marshmallow","Not cookie-shaped, but like a round chocolate bar","Not cookie-shaped, but like a round marshmallow","Not cookie-shaped, but like a long rice cake"]},"inference":{"q":"What is true but not said directly about name?","options":["두바이 이름 자체가 원산지를 증명하는 것 같아요","두바이 여행에서 원산지를 확인한 것 같아요","이름 때문에 한국에서 유행할 수 없는 것 같아요","원산지가 아니라 방식이 두바이 이름을 설명하는 것 같아요"],"answer":3,"explain":"두바이 식으로 만들어서 이름이 그렇게 만들어진 거 같아요.","optionsEn":["The Dubai name itself seems to prove its origin","He seems to have confirmed its origin on a Dubai trip","The name seems to stop it becoming trendy in Korea","Style, not origin, seems to explain the Dubai name"]}},"asg-hayden-5":{"detail":{"q":"Which one is NOT true about his day today?","options":["나중에 친구를 만날 예정이에요","오늘 특별한 약속이 없어요","오늘 아무 데도 가지 않아요","아무 일도 하고 싶지 않아요"],"answer":0,"explain":"약속도 없고 아무데도 안 가고 아무 일도 하고 싶지 않은 날.","optionsEn":["He is planning to meet a friend later","He has no particular plans today","He is not going anywhere today","He does not want to do anything at all"]},"inference":{"q":"Why try long videos instead of short ones?","options":["긴 영상이 짧은 영상보다 항상 더 재미있어요","짧은 영상은 시간을 너무 쉽게 사라지게 해요","짧은 영상은 휴대폰에서 재생되지 않아요","긴 영상이 훨씬 빨리 잠들게 해 줘요"],"answer":1,"explain":"시간이 금방 가요 with shorts; 긴 영상을 보려고 노력합니다.","optionsEn":["Long videos are always more fun than short videos","Short videos make time disappear too easily","Short videos do not play on his phone","Long videos make him fall asleep much faster"]}},"asg-hayden-6":{"detail":{"q":"Exactly what time gap does he describe that morning?","options":["여섯 시에 깼고 해는 일곱 시 반쯤 떠요","일곱 시 반에 깼고 해는 여섯 시에 떴어요","자정에 깼고 해는 아홉 시쯤 떠요","아홉 시에 깼고 해는 다섯 시에 떴어요"],"answer":0,"explain":"새벽 6시 and 7시 반 정도에 뜬다고 하네요.","optionsEn":["He woke at 6, and the sun rises around 7:30","He woke at 7:30, and the sun rose at 6","He woke at midnight, and the sun rises around 9","He woke at 9, and the sun rose at 5"]},"inference":{"q":"Why coffee in the lobby, not just work there?","options":["이른 투어 전에 아침을 대신해요","일하면서 잠도 깨는 데 도움이 돼요","텔레비전을 보면서 몸을 따뜻하게 해요","해 뜨기 전에만 공짜이기 때문이에요"],"answer":1,"explain":"잠도 깰 겸 커피 마시면서 맥북으로 일하고 있습니다.","optionsEn":["It replaces breakfast before an early tour","It helps him wake up while he works","It warms him up while he watches television","It is free only before sunrise"]}},"asg-mina-5":{"detail":{"q":"What happened when she was twenty, not in 중학교?","options":["스무 살에 쓴 아이스 아메리카노를 마셨어요.","스무 살에 단 믹스 커피를 처음 마셨어요.","스무 살에 커피를 완전히 그만 마셨어요.","스무 살에 커피 때문에 호주로 이사했어요."],"answer":0,"explain":"Sweet mix coffee was middle school; at twenty, bitter iced Americano.","optionsEn":["At twenty, she drank bitter iced Americano","At twenty, she first drank sweet mix coffee","At twenty, she stopped drinking coffee completely","At twenty, she moved to Australia because of coffee"]},"inference":{"q":"Why is 얼죽아 a joke about habit, not weather sense?","options":["날이 추워지면 커피를 완전히 그만 마셔요.","얼어 죽을 만큼 추워도 아이스 커피를 계속 마셔요.","날이 더울 때만 아이스 커피를 마셔요.","얼어 죽을 만큼 추워도 따뜻한 커피를 계속 마셔요."],"answer":1,"explain":"얼어 죽어도 아이스 아메리카노, even in 겨울.","optionsEn":["When it gets cold, she stops drinking coffee completely","Even when it is freezing cold, she keeps drinking iced coffee","She drinks iced coffee only when the weather is hot","Even when it is freezing cold, she keeps drinking hot coffee"]}},"asg-mina-6":{"detail":{"q":"What is the correct order of places in her life?","options":["평택이 고향, 서울에서 대학교, 지금은 강릉이에요","서울이 고향, 평택에서 대학교, 지금은 강릉이에요","평택이 고향, 강릉에서 대학교, 지금은 서울이에요","강릉이 고향, 서울에서 대학교, 지금은 평택이에요"],"answer":0,"explain":"평택이 고향이에요, university in 서울, and 저는 지금 강릉에 살아요.","optionsEn":["평택 is her hometown, university in 서울, and now 강릉","서울 is her hometown, university in 평택, and now 강릉","평택 is her hometown, university in 강릉, and now 서울","강릉 is her hometown, university in 서울, and now 평택"]},"inference":{"q":"What can we infer about her life now?","options":["옛 대학교 근처 서울에서 살아요","부모님과 떨어져 다른 도시에서 살아요","고향에서 부모님과 같이 살아요","대학교가 끝난 뒤 평택으로 돌아왔어요"],"answer":1,"explain":"부모님은 평택에 살아요, but she lives in 강릉 and likes the sea there.","optionsEn":["She lives in 서울, near her old university","She lives in a different city, away from her parents","She lives with her parents in her hometown","She returned to 평택 after university ended"]}},"asg-mina-7":{"detail":{"q":"Which does she do before washing up in the bathroom?","options":["창문 옆 책상에서 책을 읽어요","음악이 시작된 뒤 이불을 정리해요","얼굴에 가벼운 화장을 해요","배우려고 마인드셋 영상을 들어요"],"answer":1,"explain":"She turns on her laptop for music and tidies her 이불 before washing up; reading and makeup come later.","optionsEn":["She reads a book at the desk by the window","She tidies her 이불 after the music starts","She puts on light makeup on her face","She listens to mindset videos to learn"]},"inference":{"q":"Why does she switch from music to 자기계발 videos later?","options":["이불 정리하기 전에 잠을 깨려고 바꿔요","스킨케어랑 화장하면서 배우려고 바꿔요","앉아서 읽기 전에 뉴스를 보려고 바꿔요","아침 수업 단어를 연습하려고 바꿔요"],"answer":1,"explain":"She switches to 자기계발 videos about 뇌과학 or 마인드셋 and listens while doing makeup.","optionsEn":["She switches to wake herself up before tidying her 이불","She switches to learn while doing skincare and makeup","She switches to watch the news before sitting down to read","She switches to practice vocabulary for her morning class"]}},"asg-mina-8":{"detail":{"q":"Who exactly did she travel to Tokyo with?","options":["워킹홀리데이로 사는 친구와 갔어요","다른 친구와 사는 친구를 만나러 갔어요","아무와도 가지 않고 혼자 갔어요","새집 근처 수업 친구와 갔어요"],"answer":1,"explain":"She went with another friend to visit the friend in Tokyo. 근거: 다른 친구와 사는 친구를 만나러 갔어요","optionsEn":["She went with the friend living there on a working holiday","She went with another friend to visit the friend living there","She went alone, without going with anyone else at all","She went with a class friend who lives near her new home"]},"inference":{"q":"What can we infer about her new home from the echo?","options":["아직 정착 중이고 가구를 다 채우지 못했어요","가구를 다 채웠고 수업 때문에 바빠요","도쿄타워가 예뻐서 거실이 커요","디즈니씨 비 때문에 가구 사기가 늦어졌어요"],"answer":0,"explain":"거실에 가구가 별로 없어요 and she needs to buy furniture soon.","optionsEn":["She is still settling in, without all her furniture yet","She has filled it with furniture and is busy with classes","Her living room is big because Tokyo Tower was pretty","Buying furniture was delayed because of rain at DisneySea"]}},"asg-mina-9":{"detail":{"q":"When on Saturday did she meet her university friends?","options":["카페에 가기 전 이른 아침에 만났어요","먼저 카페에 들른 뒤 저녁에 만났어요","대학교에서 점심시간에 만났어요","카페가 닫은 뒤 늦은 밤에 만났어요"],"answer":1,"explain":"She first went to a cafe and replied to comments, then met friends in the evening in 익선동.","optionsEn":["She met them early in the morning, before going to a cafe","She met them in the evening, after first stopping at a cafe","She met them at lunchtime at the university","She met them late at night, after the cafe had closed"]},"inference":{"q":"Why meet in 익선동 rather than just anywhere?","options":["대학교 캠퍼스가 익선동에 있기 때문이에요","그곳 수제 맥주집에 사과 맥주가 있기 때문이에요","친구들이 모두 그 동네에 살기 때문이에요","제가 좋아하는 동네이기 때문이에요"],"answer":3,"explain":"They met in 익선동, which she calls 제가 좋아하는 동네.","optionsEn":["Because her university campus is in 익선동","Because the craft beer place there has apple beer","Because all her friends live in that neighbourhood","Because it is a neighbourhood she likes"]}},"asg-mina-10":{"detail":{"q":"What kind of drama did she recently start?","options":["평소 서바이벌 쇼와 다른 로맨틱 코미디를 시작했어요","평소 보는 습관과 같은 서바이벌 쇼를 시작했어요","나는 솔로를 대신하는 연애 예능을 시작했어요","주연 배우 때문에 고른 사극을 시작했어요"],"answer":0,"explain":"New drama is a romantic comedy.","optionsEn":["She started a romantic comedy, unlike her usual survival shows","She started a survival show, like her usual viewing habit","She started a dating variety show to replace 나는 솔로","She started a historical drama chosen for its lead actor"]},"inference":{"q":"What can you infer about how she chooses shows?","options":["장르만 정하고 배우는 선택에 영향을 주지 않아요","좋아하는 배우가 다른 장르로 끌어들일 수 있어요","서울 눈이 어떤 드라마를 시작할지 정해요","다른 사람이 이미 보는 프로그램만 봐요"],"answer":1,"explain":"서바이벌 쇼 usually, but 안은진 배우가 나온다고 해서.","optionsEn":["Only genre decides it, and actors do not affect her choice","A favourite actor can draw her into a different genre","Snow in 서울 decides which drama she will start","She only watches programmes other people already watch"]}},"asg-mina-11":{"detail":{"q":"At the beach, what protects people's skin?","options":["양산을 들고 비 우산도 함께 들어요","선캡을 쓰고 짧은 팔과 반바지를 입어요","선캡을 쓰고 긴 팔이나 팔 토시를 입어요","긴 팔을 입고 겨울 모자와 장갑을 껴요"],"answer":2,"explain":"Beach: 선캡 and 긴 팔 or arm sleeves.","optionsEn":["They carry a 양산 and also carry a rain umbrella","They wear a sun cap, short sleeves and shorts","They wear a sun cap and long sleeves or arm sleeves","They wear long sleeves, a winter hat and gloves"]},"inference":{"q":"Why do people avoid the sun, overall?","options":["아름다움 때문이고 건강 이유는 없어요","피부 건강 때문이고 아름다움 이유는 없어요","더운 계절이 한 달만 이어지기 때문이에요","아름다움에 대한 생각과 피부 건강 때문이에요"],"answer":3,"explain":"Beauty idea plus 자외선 ageing and blemishes.","optionsEn":["It is about beauty, and there is no health reason","It is about skin health, and there is no beauty reason","It is because the hot season lasts only one month","It is about ideas of beauty and about skin health"]}},"asg-mina-12":{"detail":{"q":"In the vintage shop, who exactly found liked clothes?","options":["미나가 찾고 바로 옷을 샀어요","아무도 찾지 않았지만 옷을 봤어요","친구가 찾았고 미나는 구경만 했어요","가게 직원이 자기 옷을 찾았어요"],"answer":2,"explain":"저는 구경만 했어요; her friend found clothes she liked.","optionsEn":["Mina found some and bought the clothes straight away","Nobody found any, but they looked at the clothes","Her friend found some, and Mina only looked around","A shop worker found their own clothes there"]},"inference":{"q":"How did a late start still become a good day?","options":["친구들이 떠나서 택시로 바로 집에 갔어요","전부 놓쳤지만 빈티지 옷을 샀어요","비가 와서 택시를 탔지만 케이크가 취소됐어요","친구들이 미리 주문하고 케이크와 카페가 이어졌어요"],"answer":3,"explain":"미리 주문해 줬어요, cake surprise, 말차 cafe, vintage browsing.","optionsEn":["Her friends left, so she took a taxi straight home","She missed everything, but bought vintage clothes","It rained so she took a taxi, but the cake was cancelled","Her friends ordered in advance, then cake and a cafe followed"]}},"asg-mina-13":{"detail":{"q":"What exactly did she dip cheese doughnuts in?","options":["치즈 도넛 옆에 단 커피를 마셨어요.","치즈 도넛을 매운 소스에 찍어서 먹었어요.","치즈 도넛을 연유에 찍어서 먹었어요.","치즈 도넛을 굵은 소금에 찍어서 먹었어요."],"answer":2,"explain":"Cheese doughnuts dipped in condensed milk.","optionsEn":["She drank sweet coffee beside the cheese doughnuts.","She dipped the cheese doughnuts in spicy sauce and ate them.","She dipped the cheese doughnuts in condensed milk and ate them.","She dipped the cheese doughnuts in coarse salt and ate them."]},"inference":{"q":"What was the highlight, inferred from her summary line?","options":["비 없이 깊은 물에서 오래 수영한 것이 좋았어요.","여행 내내 식당을 피한 것이 가장 좋았어요.","기다리지 않고 만두를 산 것이 가장 좋았어요.","비와 줄이 있어도 음식이 가장 좋았어요."],"answer":3,"explain":"여수에서 먹은 모든 음식이 다 맛있었어요.","optionsEn":["Swimming for a long time in deep water without rain was good.","Avoiding restaurants throughout the trip was the best part.","Buying 만두 without waiting was the best part.","Even with rain and queues, the food was the best part."]}},"asg-mina-14":{"detail":{"q":"What was the last thing she did that day?","options":["남은 감자튀김을 포장하는 일이 마지막이었어요","남자 친구와 점심 전 복싱이 마지막이었어요","마음에 드는 머리를 자르는 일이 마지막이었어요","카페에서 올해 일기를 쓰는 일이 마지막이었어요"],"answer":2,"explain":"Boxing, lunch, café diary, then a haircut — 저는 마음에 들어요.","optionsEn":["Packing up the leftover fries was the last thing","Boxing before lunch with her boyfriend was the last thing","Getting a haircut she likes was the last thing","Writing her diary about this year at a cafe was the last thing"]},"inference":{"q":"How does her Christmas Eve seem overall?","options":["수업 사이에 끼운 바쁜 공부 하루예요","친구들 전화를 기다린 외로운 하루예요","크리스마스 아침 전 서두른 쇼핑 하루예요","남자 친구와 보낸 편안하고 생각 많은 하루예요"],"answer":3,"explain":"No classes, time with her boyfriend, diary about 올해, and a haircut she likes.","optionsEn":["A busy study day squeezed in between classes","A lonely day spent waiting for friends to call","A rushed shopping day before Christmas morning","A relaxed, thoughtful day spent with her boyfriend"]}},"asg-review-1":{"detail":{"q":"What does she check in with, before checking her suitcase?","options":["거기서 보여 주는 여권이에요","온라인 주문이 있는 핸드폰이에요","카운터에서 표를 살 돈이에요","공항 카페에서 산 샌드위치예요"],"answer":0,"explain":"이거는 여권, 여권이에요 — this is a passport — then she checks her suitcase.","optionsEn":["It is the passport she shows them there at check-in","It is the phone with her online order on it","It is money to buy a ticket at the counter","It is a sandwich bought at the airport café there"]},"inference":{"q":"Why is the cafe stop before, not after, the long line?","options":["여권을 보여 주기 전에 먹어야 해요","카페는 탑승이 끝난 비행기 안에 있어요","비행기 줄에 서기 전에 시간이 있어요","면세점은 비행 뒤에만 문을 열어요"],"answer":2,"explain":"카페에서 샌드위치를 먹어요 and 커피도 마셔요, then she joins the long line for her plane.","optionsEn":["She has to eat before she shows her passport","The café is inside the plane after boarding ends","She has time before joining the line for her plane","The duty-free shop only opens after her flight leaves"]}},"asg-review-2":{"detail":{"q":"How much water does she add, exactly?","options":["소금처럼 한 숟갈이에요","사골 국물 뒤 한 컵이에요","맛보기 전 한 그릇이에요","불 켜기 전 한 냄비예요"],"answer":1,"explain":"물을 한 컵; one spoon is 소금 한 숟갈.","optionsEn":["One spoonful, like the salt","One cup, after the beef-bone broth","One bowl, before she tastes it","One pot, before turning on the heat"]},"inference":{"q":"Why explain the meaning of eating 떡국 at the end?","options":["음식만이 아니라 한 살 더 먹는 표시예요","김치만두를 넣는 이유를 설명해요","계란을 파 뒤에 넣는 이유를 보여 줘요","내기 전에 국물이 끓어야 한다는 증거예요"],"answer":0,"explain":"한국에서는 떡국을 먹으면 한 살 더 먹어요.","optionsEn":["It's not just food; it marks becoming a year older","It explains why the kimchi dumplings are added","It shows why the egg goes in after green onion","It proves the broth must boil before serving"]}},"asg-review-3":{"detail":{"q":"Exactly what did 10,000 won buy her today in the end?","options":["또 떨어진 뒤에 인형 한 개를 뽑았어요","여섯 게임에서 인형 여섯 개를 뽑았어요","많이 해도 인형을 하나도 못 뽑았어요","삼천 원마다 인형 한 개씩 세 개를 뽑았어요"],"answer":0,"explain":"오늘 만 원 썼어요 and 만 원으로 이 인형 한 개 뽑았어요.","optionsEn":["She won one doll after it kept dropping again","She won six dolls across the six games she played","She won no dolls at all, however much she played","She won three dolls, one for every 3,000 won"]},"inference":{"q":"What does her behaviour at the machine show about her?","options":["그때는 사실 인형이 한 번 떨어지면 바로 포기해요","쫓는 인형을 정말 좋아하지 않아요","정말 갖고 싶어서 계속 한다는 것을 보여 줘요","추가 게임이 공짜라서만 해요"],"answer":2,"explain":"이 인형 귀여워요, 이 인형 뽑고 싶어요 — so she keeps paying after 또 떨어졌어요.","optionsEn":["In fact, she gives up as soon as the doll drops once","She does not really like the doll she is chasing","It shows she keeps going because she really wants it","She only plays because the extra games are free"]}},"asg-review-4":{"detail":{"q":"Exact dad-versus-mum flavour pairing?","options":["아빠는 옥수수를 좋아하고 엄마는 호두를 좋아해요","아빠는 호두를 좋아하고 엄마는 옥수수를 좋아해요","아빠는 바닐라를 좋아하고 엄마는 포도를 좋아해요","아빠는 망고를 좋아하고 엄마는 멜론을 좋아해요"],"answer":0,"explain":"아빠가 좋아해요 corn; 엄마가 좋아해요 walnut.","optionsEn":["Her dad likes corn, and her mum likes walnut","Her dad likes walnut, and her mum likes corn","Her dad likes vanilla, and her mum likes grape","Her dad likes mango, and her mum likes melon"]},"inference":{"q":"Who is she most likely buying for?","options":["모든 맛이 자기 취향이라 자기만을 위해 사요","자기만이 아니라 부모님 맛까지 가족을 위해 사요","자기는 아이스크림을 안 원해서 부모님만을 위해 사요","과자와 음료도 있어서 친구를 위해 사요"],"answer":1,"explain":"지금 아이스크림 먹고 싶어요 plus parents' flavours.","optionsEn":["She buys only for herself, as every flavour suits her taste","She buys for the family, including her parents' flavours, not just herself","She buys only for her parents, as she does not want ice cream herself","She buys for a friend, because there are snacks and drinks too"]}},"asg-review-5":{"detail":{"q":"After the curls, what comes before styling?","options":["머리를 더 짧게 자르고 다시 염색해요","잡지를 읽고 아이스티를 마셔요","머리를 다시 감고 헤어드라이어로 말려요","집에 가서 짧은 머리를 좋아해요"],"answer":2,"explain":"Washed, dried, then 스타일링을 가르쳐줘요.","optionsEn":["She cuts it even shorter and dyes it again","She reads a magazine and drinks iced tea","She washes it again and dries it with a hairdryer","She goes home and likes her short hair there"]},"inference":{"q":"Why magazine, drink and phone together?","options":["선생님을 위한 과자를 고르고 있어요","혼자서 스타일링을 배우고 있어요","머리가 끝나서 곧 떠날 거예요","기다리는 동안 시간을 보내고 있어요"],"answer":3,"explain":"Bored and waiting, passing time.","optionsEn":["She is choosing snacks for the stylist to have","She is learning how to style her hair alone","Her hair is finished, so she will leave soon","She is passing the time while she is waiting"]}},"asg-review-6":{"detail":{"q":"Who exactly retells the family story at the end?","options":["동생이 있는 친구가 다시 이야기해요","시월 아기가 온 뒤 엄마가 이야기해요","외동아들인 남자아이가 다시 이야기해요","동생과 일 년 뒤 소희가 이야기해요"],"answer":2,"explain":"Same story told again by a boy who is an only son — evidence: 외동아들인 남자아이가 다시 이야기해요","optionsEn":["A friend with a younger sibling tells it again","Her mum tells it after the October baby arrives","A boy who is an only son tells it again","소희 tells it with her sibling one year later"]},"inference":{"q":"Why is 소희 so happy that evening, inferring from her wish?","options":["언니가 집에 살러 오기 때문이에요","친구가 집으로 이사 오기 때문이에요","학교에 매일 안 가도 되기 때문이에요","원하던 동생이 태어날 것이기 때문이에요"],"answer":3,"explain":"She wished for 동생; parents say one will be born in October.","optionsEn":["Because an older sister is coming to live at home","Because her friend is moving into her house","Because she does not have to go to school every day","Because the younger sibling she wanted will be born"]}},"asg-review-7":{"detail":{"q":"What exact item is asked for first in the 슈퍼?","options":["아이스크림 열 개를 세면서 받았어요.","귤 열 개를 하나씩 세면서 받았어요.","붕어빵 아이스크림 다섯 개를 세면서 받았어요.","붕어빵 다섯 개를 세면서 받았어요."],"answer":2,"explain":"붕어빵 아이스크림 있어요? 다섯 개 주세요.","optionsEn":["She received ten ice creams, counting them out.","She received ten tangerines, counting them one by one.","She received five 붕어빵 ice creams, counting them out.","She received five 붕어빵, counting them out as she went."]},"inference":{"q":"What inference does 열 개 plus 너무 좋아해요 support?","options":["귤을 싫어해서 다른 사람에게 주려고 샀어요.","아이스크림을 좋아해서 귤보다 더 많이 샀어요.","열까지 세는 것이 다섯까지 세는 것보다 어려워요.","귤을 좋아해서 아이스크림보다 더 많이 샀어요."],"answer":3,"explain":"Ten tangerines and 저는 귤을 너무 좋아해요, versus five ice creams.","optionsEn":["She disliked tangerines, so she bought them to give to someone else.","She liked ice cream, so she bought more of it than tangerines.","Counting to ten is harder than counting up to five.","She liked tangerines, so she bought more of them than ice cream."]}},"asg-review-8":{"detail":{"q":"Which evening order, with times, is exact?","options":["설거지 7시 40분, 저녁 8시 50분, 야식 9시 45분, 샤워 10시 50분이에요","저녁 8시 50분, 설거지 7시 40분, 샤워 10시 50분, 야식 9시 45분이에요","저녁 7시 40분, 설거지 8시 50분, 샤워 9시 45분, 야식 10시 50분이에요","저녁 7시 40분, 샤워 8시 50분, 설거지 9시 45분, 야식 10시 50분이에요"],"answer":2,"explain":"Dinner is at 7:40, dishes at 8:50, a shower at 9:45, and 야식 at 10:50.","optionsEn":["Washing up 7:40, dinner 8:50, 야식 9:45, shower 10:50","Dinner 8:50, washing up 7:40, shower 10:50, 야식 9:45","Dinner 7:40, washing up 8:50, shower 9:45, 야식 10:50","Dinner 7:40, shower 8:50, washing up 9:45, 야식 10:50"]},"inference":{"q":"Why does the 10:50 food stand out?","options":["그날 먹는 음식은 그것뿐이에요","점심과 후식과 저녁 전에 먹어요","그 저녁 샤워와 설거지를 대신해요","그 전에 이미 네 번이나 먹었어요"],"answer":3,"explain":"점심, 후식, 간식 and dinner all precede the late-night 야식.","optionsEn":["It is the only food she eats that day","She eats it before lunch, dessert, and dinner","It replaces the shower and washing up that evening","She has already eaten four times before it"]}},"asg-review-9":{"detail":{"q":"When it is windy and cold, what exactly should you wear?","options":["바람이랑 추위를 위해 코트를 입어요","양말이 젖어서 장화를 신어요","손이 시려서 장갑을 껴요","옷이 젖어서 우산을 써요"],"answer":0,"explain":"Wind and cold call for a coat; gloves are for very cold weather and freezing hands.","optionsEn":["She wears a coat for the wind and cold","She wears rain boots because her socks are wet","She wears gloves because her hands are freezing","She uses an umbrella because her clothes are wet"]},"inference":{"q":"Why does the needed item change as rain gets heavier?","options":["비가 조금 오면 미끄럽고 많이 오면 땀이 나요","비가 많이 오면 더 추워서 손이 얼어요","비가 조금 오면 옷이 젖고 많이 오면 양말까지 젖어요","우산은 바람이 불 때만 쓸 수 있어요"],"answer":2,"explain":"A little rain wets clothes and needs an umbrella, but heavy rain wets 양말, so 장화 are needed.","optionsEn":["Light rain is slippery, and heavy rain makes her sweat","Heavy rain is colder, so her hands freeze in it","Light rain wets clothes, and heavy rain wets socks too","An umbrella can only be used when it is windy"]}},"asg-review-10":{"detail":{"q":"What exact word does the cat use for both foods?","options":["먹기 전 두 음식 모두 없어요라고 말해요","먹은 뒤 두 음식 모두 있어요라고 말해요","두 음식 모두 배고파요라고 말해요","두 음식 모두 맛있어요라고 말해요"],"answer":3,"explain":"맛있어요 about the banana and then about the bread.","optionsEn":["It says 없어요 about both foods before eating","It says 있어요 about both foods after eating","It says 배고파요 about both of the foods","It says 맛있어요 about both of the foods"]},"inference":{"q":"Why does finding bread not solve the story's problem?","options":["처음부터 배가 고프지 않았어요","빵을 먹은 뒤 바나나가 남아 있어요","빵도 바나나처럼 결국 없어져요","빵이 바나나보다 맛이 나빠요"],"answer":2,"explain":"빵 없어요 — no bread left, just like the banana.","optionsEn":["It was not hungry from the very start","A banana remains after it eats the bread","The bread also disappears, just like the banana","The bread tastes worse than the banana does"]}},"asg-breeze-1":{"detail":{"q":"After sitting on the chair, what exact word does he use?","options":["차가워요라고 말해요","딱딱해요라고 말해요","작아요라고 말해요","편해요라고 말해요"],"answer":3,"explain":"의자에 앉아요 and then 편해요 — it is comfortable.","optionsEn":["He says 차가워요","He says 딱딱해요","He says 작아요","He says 편해요"]},"inference":{"q":"Why apologise with 철수야 미안해, of all things?","options":["철수를 딱딱한 바닥에 떨어뜨렸어요","바닥에 누워서 철수를 먹었어요","그날 철수를 집에 두고 왔어요","실수로 철수 위에 앉았어요"],"answer":1,"explain":"제가 철수를 바닥에 누워서 먹었어요 — he ate 철수.","optionsEn":["He dropped 철수 onto the hard floor","He lay on the floor and ate 철수","He left 철수 at home that day","He sat on 철수 by mistake"]}},"asg-breeze-2":{"detail":{"q":"What exactly does he roll in rice paper?","options":["만두와 칼국수를 라이스페이퍼에 함께 말아요","배추만 라이스페이퍼에 말아 육수에 넣어요","채소와 소고기를 라이스페이퍼에 함께 말아요","소고기만 소스에 찍고 채소는 넣지 않아요"],"answer":2,"explain":"Vegetables and beef in rice paper; 만두 and 칼국수 finish.","optionsEn":["Rolls 만두 and 칼국수 together in rice paper","Rolls only cabbage in rice paper into broth","Rolls vegetables and beef together in rice paper","Dips only beef in sauce, with no vegetables"]},"inference":{"q":"Why cut cabbage into pot at all?","options":["소고기를 넣기 전에 육수를 식히려고 해요","채소를 익히지 않고 라이스페이퍼 말기를 만들려고 해요","만두와 칼국수를 먹은 뒤 식사를 마무리하려고 해요","먹기 전에 채소를 육수에 익히려고 해요"],"answer":3,"explain":"냄비에 채소를 넣어요 to cook in broth.","optionsEn":["To cool the broth before putting beef in","To make rice-paper rolls with raw vegetables","To finish the meal after eating 만두 and 칼국수","To cook vegetables in broth before eating them"]}},"asg-breeze-3":{"detail":{"q":"Besides 팥, what filling does one 붕어빵 have?","options":["다른 붕어빵에는 커스터드 크림이 들어 있어요","다른 붕어빵에는 계란과 치즈가 들어 있어요","다른 붕어빵에는 양파 가루가 들어 있어요","다른 붕어빵에도 딸기가 들어 있어요"],"answer":0,"explain":"One 팥, other custard cream.","optionsEn":["The other 붕어빵 has custard cream inside it","The other 붕어빵 has egg and cheese inside","The other 붕어빵 has onion powder inside it","The other 붕어빵 also has strawberry inside"]},"inference":{"q":"How can you tell he enjoyed the tour overall?","options":["모든 음식이 탕후루처럼 6점을 받았어요","대부분 8점 이상이고 탕후루만 8점보다 낮아요","탕후루만 높은 점수를 받고 나머지는 낮아요","어떤 음식에도 점수를 주지 않았어요"],"answer":1,"explain":"탕후루 6, others 8 or higher.","optionsEn":["Every food got 6 points, just like 탕후루","Most got 8 or more; only 탕후루 below 8","Only 탕후루 got a high score, the rest were low","He did not give any food a score at all"]}},"asg-breeze-4":{"detail":{"q":"Which snack exactly is a little thick, unlike 감자깡?","options":["바나나킥이 조금 두껍고 감자깡은 가늘어요","빼빼로가 조금 두껍고 감자깡은 가늘어요","새우깡이 조금 두껍고 감자깡은 가늘어요","뽀또가 조금 두껍고 감자깡은 가늘어요"],"answer":0,"explain":"감자깡 가늘어요; 바나나킥 a little 두꺼워요.","optionsEn":["바나나킥 is a little thick; 감자깡 is thin","빼빼로 is a little thick; 감자깡 is thin","새우깡 is a little thick; 감자깡 is thin","뽀또 is a little thick; 감자깡 is thin"]},"inference":{"q":"Why is 6 fair for 새우깡 in his own terms?","options":["달콤한 바나나 맛이 냄새보다 좋기 때문이에요","냄새보다 맛있고 짠 맛이 더 좋기 때문이에요","치즈 크림이 짠 맛보다 좋기 때문이에요","긴 길이가 초콜릿 아몬드보다 좋기 때문이에요"],"answer":1,"explain":"냄새 not great, but 맛있어요 and salty, so 6.","optionsEn":["Because sweet banana taste beats its smell","Because tasty, salty flavour beats its smell","Because cheese cream beats its salty taste","Because long length beats chocolate almond"]}},"asg-breeze-5":{"detail":{"q":"What is on the outside of the 인절미, exactly?","options":["떡 겉에 콩가루가 묻어 있어요.","떡 겉에 코코아 가루가 묻어 있어요.","떡 겉에 녹은 치즈가 묻어 있어요.","떡 겉에 딸기 잼이 묻어 있어요."],"answer":0,"explain":"떡 겉에 콩가루가 묻어 있어요.","optionsEn":["콩가루 coats the outside of the 떡","Cocoa powder coats the outside of the 떡","Melted cheese coats the outside of the 떡","Strawberry jam coats the outside of the 떡"]},"inference":{"q":"What scoring pattern is true across the snacks?","options":["싫어하는 과자가 늘 가장 낮은 점수를 받아요.","좋아하거나 맛있는 과자가 높은 점수를 받고 귤은 만점이에요.","단 과자가 늘 만점을 받아요.","유행하는 과자가 늘 가장 높은 점수를 받아요."],"answer":1,"explain":"고래밥 8, 찰떡파이 7 though disliked, 두바이 쿠키 6, 곶감 8, 귤 10.","optionsEn":["Snacks he dislikes always get the lowest score","Liked or tasty snacks score high; 귤 is perfect","Sweet snacks always get a perfect score","Trendy snacks always get the highest score"]}},"asg-girl17-1":{"detail":{"q":"Where did 나리 think 유나 had gone to school?","options":["이 학교가 아니라 외국어 몰입 학교예요","같은 교복을 입은 같은 고등학교예요","학교 문 근처의 편의점이에요","미래와 선지의 옛 중학교예요"],"answer":0,"explain":"나리 is surprised because she thought 유나 went to a language immersion school.","optionsEn":["A foreign-language immersion school, not this one","The same high school, wearing the same uniform","A convenience store near the school gate there","미래 and 선지's old middle school building"]},"inference":{"q":"How has 유나 changed toward 나리 here?","options":["놀리는 것을 막는 대신 같이 놀려요","나리를 낮추는 대신 나리를 지켜 줘요","나리를 나쁘게 대하는 대신 무시해요","나리를 지키는 대신 다른 사람에게 사과해요"],"answer":1,"explain":"Instead of putting 나리 down, 유나 tells the girls to apologise to 나리, not to her.","optionsEn":["Joins in teasing instead of stopping it","Protects 나리 instead of putting her down","Ignores 나리 instead of treating her badly","Says sorry to another instead of protecting 나리"]}},"asg-girl17-2":{"detail":{"q":"What exactly does 유나 expose about 수빈 in front of everyone?","options":["학교 합창부에 들어갈 만큼 노래를 잘해요","학기 끝에 가족이랑 학교를 옮겨요","눈 수술을 하고 다 낫기 전에 학교에 왔어요","이번 학기 새 반장이 됐어요"],"answer":2,"explain":"유나 says 수빈 had eye plastic surgery and came to school before fully recovering.","optionsEn":["Sings well enough to join the school choir","Moves school with family at term's end","Had eye surgery, came before fully recovering","Became the new class president this term"]},"inference":{"q":"Why does 나리 try to calm 유나 instead of enjoying the snap?","options":["수빈 자리랑 유나 점심을 둘 다 원해요","둘 다랑 동아리를 곧 골라야 해요","수빈은 반 친구지만 유나는 친한 친구예요","모두 앞에서 두 사람 이름을 잊었어요"],"answer":2,"explain":"나리 tries to calm 유나 for her classmate 수빈, and 유나 asks whose side she is on.","optionsEn":["She wants both 수빈's seat and 유나's lunch","She must soon choose a club with both","수빈 is a classmate, but 유나 is a close friend","She forgot both names in front of everyone"]}},"asg-girl17-3":{"detail":{"q":"Who gives 나리 a ring near the end, exactly?","options":["모욕한 회장 승준이 줘요","고백 같은 질문과 함께 진혁이 줘요","앵커로 뽑힌 뒤 유나가 줘요","비둘기 연기가 통한 뒤 선지가 줘요"],"answer":1,"explain":"진혁 gives the ring; 승준 is the president who insulted her.","optionsEn":["승준, the president who insulted her, gives it to her","진혁 gives it to her with a confession-like question","유나 gives it to her after being picked as anchor","선지 gives it to her after the pigeon acting works"]},"inference":{"q":"Why does 승준's attention hurt more after raising hope?","options":["자기를 좋아하는 줄 알았는데 선지 도움만 원했어요","동아리 자리를 원했는데 선지에게 줬어요","친구들이 위로했는데 반지를 줬어요","부러움을 느꼈는데 번호를 물었어요"],"answer":0,"explain":"After failing auditions she hopes things turn around, but he wants 선지.","optionsEn":["She thought he liked her, but he only wanted 선지's help","She wanted a club spot, but he gave it to 선지 instead","Her friends comforted her, but he gave her a ring","She felt envious of others, but he asked for her number"]}},"asg-girl17-4":{"detail":{"q":"What exactly do the four have at the final celebration?","options":["케이크와 네 사람을 위해 산 같은 교복이 있어요","버블티와 진혁이 준 같은 반지가 있어요","버블티와 할머니의 같은 뜨개 소품이 있어요","예슬 할머니가 만든 같은 목도리가 있어요"],"answer":2,"explain":"They celebrate with bubble tea and matching knitted items from 선지's 할머니.","optionsEn":["There is cake and matching uniforms bought for the four of them","There is bubble tea and matching rings that 진혁 gave them","There is bubble tea and her 할머니's matching knitted items","There are matching scarves made by 예슬's 할머니 for them"]},"inference":{"q":"How does 유나's hallway bluff end the confrontation?","options":["예슬이 민호의 여자 친구였다고 거짓말했다고 인정해요","사실은 선지가 예슬의 남자 친구를 빼앗았다고 사과해요","유나가 나가서 선지 말을 듣지 않으려 해요","복도의 아무도 선지 이야기를 믿지 않아요"],"answer":0,"explain":"After 유나's bluff about calling 민호, 예슬 shouts that she lied.","optionsEn":["예슬 admits she lied about having been 민호's girlfriend","Actually, she apologises that 선지 stole 예슬's boyfriend","유나 walks out and tries not to listen to 선지 at all","Nobody in the hallway believes 선지's story at all"]}},"asg-girl17-5":{"detail":{"q":"Exact subjects in trick session?","options":["천천히 친해지며 영어와 수학을 공부했어요","천천히 친해지며 영어와 한국어를 공부했어요","천천히 친해지며 수학과 과학을 공부했어요","천천히 친해지며 역사와 영어를 공부했어요"],"answer":0,"explain":"English, maths and cake money.","optionsEn":["They slowly grew closer while studying English and maths","They slowly grew closer while studying English and Korean","They slowly grew closer while studying maths and science","They slowly grew closer while studying history and English"]},"inference":{"q":"Why engineer time without 나리 and 미래?","options":["나리가 유일한 친구라는 말로 유나를 벌주려고 했어요","유나와 선지가 함께 시간을 보내며 친해지게 하려고 했어요","미래가 학교 친구 없이 연습생 영상을 찍게 하려고 했어요","주문하기 전에 떠나 케이크 돈을 아끼려고 했어요"],"answer":1,"explain":"Leave 유나 and 선지 together to grow closer.","optionsEn":["They wanted to punish 유나 for saying 나리 was her only friend","They wanted 유나 and 선지 to spend time together and grow closer","They wanted 미래 to film trainee videos without her school friends","They wanted to leave before ordering and save the cake money"]}},"asg-girl17-6":{"detail":{"q":"What exact claim does the post make about 미래?","options":["청소년 조직 일원이고 화장을 따라 했다는 주장이에요","인기 있는 학생이고 세연의 인기를 이용했다는 주장이에요","청소년 조직 일원이고 사람을 때렸다는 주장이에요","평범한 학생이고 진혁에게 특별하다는 주장이에요"],"answer":2,"explain":"Claim, not proved fact.","optionsEn":["It claims she is a teen gang member and copied the makeup","It claims she is a popular student and used 세연's popularity","It claims she is a teen gang member and has hit people","It claims she is an ordinary student and is special to 진혁"]},"inference":{"q":"What does 세연's copying most clearly show?","options":["미래를 변호하고 악성 댓글을 막고 싶어 했어요","평범하고 진혁에게 특별해지고 싶어 했어요","소속사 인터뷰로 진실을 말하고 싶어 했어요","미래처럼 보이고 인기로 이익을 얻고 싶어 했어요"],"answer":3,"explain":"Copied and used popularity.","optionsEn":["She wanted to defend 미래 and block the hateful comments","She wanted to be ordinary and become special to 진혁","She wanted to tell the truth in an agency interview","She wanted to look like 미래 and benefit from her popularity"]}},"asg-girl17-7":{"detail":{"q":"Who is told the secret date, and who must not be?","options":["유나에게는 말하고 선지에게는 말하면 안 돼요","진혁에게는 말하고 선지에게는 말하면 안 돼요","선지에게는 말하고 유나에게는 말하면 안 돼요","아무에게도 비밀 데이트를 말하면 안 돼요"],"answer":2,"explain":"나리 confides in 선지, buys 떡볶이, asks not to tell 유나.","optionsEn":["She may tell 유나 about it, but she must not tell 선지","She may tell 진혁 about it, but she must not tell 선지","She may tell 선지 about it, but she must not tell 유나","She must not tell anyone at all about the secret date"]},"inference":{"q":"What does 유나's permission rule reveal, unsaid directly?","options":["둘이 더 자주 데이트하기를 원해요","이미 데이트를 허락했다고 생각해요","둘이 사귀는 것을 아직 몰라요","나리가 진혁과 둘이 있는 것을 통제하고 싶어 해요"],"answer":3,"explain":"Rule plus tagging along shows control over alone time — evidence: 나리가 진혁과 둘이 있는 것을 통제하고 싶어 해요","optionsEn":["She wants the two of them to go on dates more often","She thinks she has already given them permission to date","She does not yet know that the two of them are dating","She wants to control 나리 being alone together with 진혁"]}},"asg-girl17-8":{"detail":{"q":"What exact lie does 진혁 tell brother and friends?","options":["유나를 전혀 좋아한 적 없다고 거짓말했어요.","인기를 지키려고 나리가 여자 친구라고 거짓말했어요.","인기를 지키려고 유나가 여자 친구라고 거짓말했어요.","집에 형이 없다고 거짓말했어요."],"answer":2,"explain":"Not wanting popularity linked to 유나 to fade, he says she is his girlfriend.","optionsEn":["He lied that he had never liked 유나 at all before.","To keep his popularity, he lied that 나리 was his girlfriend.","To keep his popularity, he lied that 유나 was his girlfriend.","He lied that there was no older brother at his home."]},"inference":{"q":"Why is using 나리 worse than the lie alone?","options":["나리 근처에 있으려고 유나와 데이트하며 이용했어요.","형에 대해서만 나리에게 거짓말했어요.","유나 근처에 있으려고 단체 채팅을 나갔어요.","유나 근처에 있으려고 나리와 데이트하며 이용했어요."],"answer":3,"explain":"He admits he used 나리 to get to 유나 and liked seeing 유나 on dates with 나리.","optionsEn":["To be near 나리, he dated 유나 and used her for that.","He only lied to 나리 about his older brother at home.","To be near 유나, he left the group chat they were in.","To be near 유나, he dated 나리 and used her for that."]}},"asg-girl17-9":{"detail":{"q":"What exact trick does 수빈 play on 나리?","options":["대화방에서 빼고, 공지를 숨기고, 부인해요","비밀을 약속하고, 비밀을 지키고, 나중에 사과해요","영은으로 메시지를 보내고, 이야기를 듣고, 올려요","나리로 메시지를 보내고, 영은의 이야기를 듣고, 올려요"],"answer":2,"explain":"Messages 나리 thinks are from 영은 are from 수빈, who posts 나리's story to the school feed.","optionsEn":["She leaves her out of the chat, hides notices, and denies it","She promises secrecy, keeps the secret, and apologises later on","She messages as 영은, hears her story, and posts it up","She messages as 나리, hears 영은's story, and posts it up"]},"inference":{"q":"Why is 유나's way of apologising not enough?","options":["개인적이 아니라 단체 대화방에서 일어나요","미래와 선지가 나리를 지킨 뒤에 와요","대신 점심에 같이 앉자고 부탁해요","자기 감정을 나리의 아픔보다 앞에 둬요"],"answer":3,"explain":"미래 and 선지 tell 유나 apologising her own way and whining is selfish; she must really apologise to 나리.","optionsEn":["It happens in the group chat rather than privately between them","It comes after 미래 and 선지 have defended 나리 from her","Instead, she asks her to sit together with her at lunch","She puts her own feelings ahead of the pain 나리 feels"]}},"asg-girl17-10":{"detail":{"q":"What does 유나 decide to do after her mother's advice?","options":["나리를 잊고 새 친구를 만들어요","학교를 옮기고 새 곳에서 다시 시작해요","나리가 예전에 바란 일을 해서 다시 친해져요","나리가 먼저 사과할 때까지 기다려요"],"answer":2,"explain":"유나 decides to win 나리 back by doing what 나리 once wished for.","optionsEn":["She forgets 나리 and makes new friends for herself instead","She moves schools and starts again in a new place there","She does what 나리 once wished for and grows close again","She waits until 나리 apologises to her first of all"]},"inference":{"q":"Why does her mother compare school second chances with friends?","options":["학교에서는 성적이 우정보다 중요해요","미정이 새 가장 친한 친구가 돼야 해요","나리가 먼저 사과할 때까지 기다려야 해요","진짜 친구는 드물고 후회가 더 클 거예요"],"answer":3,"explain":"Second chances exist for school, but real friends are rare, and ending it over a misunderstanding brings more regret.","optionsEn":["At school, grades are more important than friendship is","미정 should become her new best friend from now on","She should wait until 나리 apologises to her first","Real friends are rare, and the regret would be greater"]}},"asg-girl17-11":{"detail":{"q":"Why exactly is 미래 jealous of 시나?","options":["시나가 축제 무대에서 나리 노래를 불러요","시나가 이상형에 맞게 단정한 모습을 시도해요","우경이 한 달 뒤 시나에게 다시 친구 부탁해요","우경이 시나와 모든 시간을 보내고 미래 연락이 줄어요"],"answer":3,"explain":"Haunted house together, festival as excuse, fewer messages to 미래.","optionsEn":["시나 sings 나리's song on the festival stage for her","시나 tries a demure look to match his ideal type","우경 asks 시나 to be friends again after a month","우경 spends all his time with 시나 and contacts 미래 less"]},"inference":{"q":"Why is the festival song a stronger apology than words?","options":["미래가 단정한 변화 뒤 마음을 인정했어요","나리가 울어서 아무 노래나 됐을 거예요","한 달 연습, 좋아하는 노래, 부끄러운 의상 무대예요","한 달 떠나 있었고 축제가 다가오고 있었어요"],"answer":2,"explain":"She risks embarrassment for her one and only friend after a month of practice. 근거: 한 달 연습, 좋아하는 노래, 부끄러운 의상 무대예요","optionsEn":["미래 admitted her feelings after her demure change of look","나리 was crying, so any song would have worked for her","A month's practice, her favourite song, an embarrassing costume on stage","She had been away for a month, and the festival was approaching"]}},"asg-girl17-12":{"detail":{"q":"Where do the four share their different next paths?","options":["유나의 집에서 서로 곁에 있겠다고 약속해요","학교에서 학교 폭력 신고 회의 중에 말해요","방학 여행 중 롯데월드에서 말해요","수빈이 나리에게 사과한 뒤 카페에서 말해요"],"answer":0,"explain":"At 유나's house the four share debut, vocational classes, science track — and promise to stay by each other.","optionsEn":["At 유나's house, they promise to stay by each other","At school, during a meeting about reporting school violence","At 롯데월드, during their vacation trip","At a café, after 수빈 apologizes to 나리"]},"inference":{"q":"What does 수빈 finally do that shows change, not just explanation?","options":["학교에서 자기 자신을 신고해요","친구들과의 단체 채팅방을 나가요","전에 괴롭힌 사람에게 사과해요","유나처럼 이과 과정을 골라요"],"answer":2,"explain":"수빈 finally apologises to someone she once bullied, after 나리 answers her honestly.","optionsEn":["She reports herself at school","She leaves the group chat with her friends","She apologizes to someone she once bullied","She chooses the science track, like 유나"]}},"asg-ateen-1":{"detail":{"q":"Exact class named in anonymous post?","options":["하나 두 명이 있는 3학년 2반이에요","하나 한 명만 있는 2학년 5반이에요","하나 두 명이 있는 2학년 3반이에요","하나가 없는 1학년 3반이에요"],"answer":2,"explain":"하나 in Grade 2 Class 3.","optionsEn":["Grade 3, Class 2, where there are two 하나","Grade 2, Class 5, where there is only one 하나","Grade 2, Class 3, where there are two 하나","Grade 1, Class 3, where there is no 하나"]},"inference":{"q":"What is true but unresolved?","options":["어떤 하나인지 모두 알고 말해요","글쓴이가 직접 고백해서 혼란을 풀어요","선생님이 성적이 좋은 하나를 모두에게 알려요","어떤 하나를 말하는지 아무도 말하지 않아요"],"answer":3,"explain":"Nobody will say which 하나.","optionsEn":["Everyone knows which 하나 it is and says so","The writer confesses in person and clears up the confusion","The teacher tells everyone which 하나 has good grades","Nobody says which 하나 the post means"]}},"asg-ateen-2":{"detail":{"q":"Which pair fuels the rumour about 도하나?","options":["김하나와 같은 립 틴트와 같은 지갑이에요","선물로 받은 같은 지갑과 같은 화장품이에요","2016년의 같은 숙제와 짝짝이 양말이에요","친구와 같은 머리 모양과 같은 화장이에요"],"answer":0,"explain":"Same lip tint and wallet as proof.","optionsEn":["The same lip tint and wallet as 김하나","The same wallet and cosmetics received as gifts","The same homework and mismatched socks from 2016","The same hairstyle and makeup as her friend"]},"inference":{"q":"What does 도하나's answer to the boys show?","options":["항상 검은 머리라고 불리고 싶어 해요","김하나와 비교되지 않고 자기 이름으로 불리고 싶어 해요","남자아이들이 두 여자 중 한 명을 고르길 바라요","김하나가 남자아이들에게 대신 대답하길 바라요"],"answer":1,"explain":"Own name, family name, not her style.","optionsEn":["She always wants to be called by her black hair","She wants her own name, without comparison to 김하나","She wants the boys to choose one of the two girls","She wants 김하나 to answer the boys for her"]}},"asg-ateen-3":{"detail":{"q":"What exact claim does 도하나's post make public?","options":["보람과 바람피우고 그녀를 찼다고 올려요","외국으로 이사하고 휴대폰을 잃었다고 올려요","시험을 망치고 여자친구를 찼다고 올려요","편의점에서 사과하고 돌아왔다고 올려요"],"answer":0,"explain":"도하나 calls out graduate who cheated and dumped her.","optionsEn":["She posts that he cheated on 보람 and dumped her","She posts that he moved abroad and lost his phone","She posts that he messed up an exam and dumped his girlfriend","She posts that he apologized at the convenience store and came back"]},"inference":{"q":"What strategy sits behind happy photos, unsaid as revenge?","options":["헤어진 것을 반 친구들에게 숨겨요","보람이 잘 지내는 모습을 보여 후회하게 해요","놀러 간 사진으로 대회에서 이겨요","남자친구가 돌아와 용서를 빌게 해요"],"answer":1,"explain":"Happy photos show her doing well without him; make him regret — evidence: 보람이 잘 지내는 모습을 보여 후회하게 해요","optionsEn":["She hides the breakup from her classmates","She shows 보람 doing well, to make him regret it","She wins a contest with photos from their outing","She makes her boyfriend come back and beg forgiveness"]}},"asg-ateen-4":{"detail":{"q":"Which page and test detail does teacher point out?","options":["136쪽이 시험에 나오고 표시할 것이 있어요.","163쪽이 시험에 나오고 표시할 것이 있어요.","136쪽은 시험에 전혀 나오지 않아요.","136쪽은 시험이 끝난 뒤에만 봐요."],"answer":0,"explain":"He says page 136 will be in the test.","optionsEn":["Page 136 will be on the exam, with things to highlight.","Page 163 will be on the exam, with things to highlight.","Page 136 will not be on the exam at all.","Page 136 is only looked at after the exam ends."]},"inference":{"q":"Why does 비밀 make concentrating harder in exam period?","options":["벽을 보면 모두가 공부를 더 잘해요.","누가 누구를 좋아하는지 알아서 공부에 집중하기 어려워요.","문법 차이 때문에 고백이 불가능해요.","136쪽을 알아서 공부에 집중하기 어려워요."],"answer":1,"explain":"Secret about who likes whom makes concentrating even harder.","optionsEn":["Staring at the wall helps everyone study better.","Knowing who likes whom makes it hard to concentrate on studying.","The grammar difference makes confessing impossible.","Knowing page 136 makes it hard to concentrate on studying."]}},"asg-ateen-5":{"detail":{"q":"What exactly is on 김하나's exam checklist?","options":["아침 아몬드, 묶은 머리, 그리고 공책이에요","아침 화장, 샤워, 그리고 공책이에요","카드 대신 현금, 묶은 머리, 아몬드예요","도서관 자리, 독서실, 그리고 공책이에요"],"answer":0,"explain":"She checks everything so she makes no mistakes, and morning almonds are part of her jinx. Korean evidence: '아침 아몬드, 묶은 머리, 그리고 공책이에요'","optionsEn":["Morning almonds, tied-up hair, and a notebook","Morning makeup, a shower, and a notebook","Cash instead of a card, tied-up hair, and almonds","A library seat, a study room, and a notebook"]},"inference":{"q":"Why is one wrong answer still a disaster for her?","options":["그날 아침 징크스 체크리스트를 완전히 무시했어요","그녀의 기준이 거의 완벽한 결과를 실패로 만들어요","잘못된 페이지 공부는 보통 시험 실패를 뜻해요","실수 하나가 그녀를 1등 자리에서 빼요"],"answer":1,"explain":"She studied page 169 instead of 196, yet missed only one question — and cries over it. Korean evidence: '그녀의 기준이 거의 완벽한 결과를 실패로 만들어요'","optionsEn":["She completely ignored her jinx checklist that morning","Her standards turn a near-perfect result into failure","Studying the wrong page usually means failing the exam","One mistake removes her from the number 1 spot"]}},"asg-ateen-6":{"detail":{"q":"What colour do they insist the team uniform must be?","options":["검은색이고 팀에 노란색은 절대 안 돼요","진한 분홍색이고 팀에 검은색은 안 돼요","노란색이고 팀에 검은색은 안 돼요","흰색이고 팀에 검은색은 절대 안 돼요"],"answer":2,"explain":"One suggests black and the others say it has to be yellow.","optionsEn":["Black, and yellow is absolutely not allowed for the team","Dark pink, and black is not allowed for the team","Yellow, and black is not allowed for the team","White, and black is absolutely not allowed for the team"]},"inference":{"q":"Why can't the teacher simply remove 시우 from the list?","options":["시우가 제일 커서 결승에 필요해요","노란 유니폼을 시우 크기로 주문했어요","명단이 제출돼서 대체 선수가 필요하거나 기권해야 해요","기현이 시우 대신 경기하기를 거부해요"],"answer":2,"explain":"The submitted list cannot be changed, so 시우 needs a replacement or the team forfeits.","optionsEn":["시우 is the tallest player, so he is needed for the final","The yellow team uniform was ordered in 시우's size","The list was submitted, so they need a replacement or must forfeit","기현 refuses to play in the game instead of 시우"]}},"asg-ateen-7":{"detail":{"q":"What practical help is offered for 도하나's lateness?","options":["전화 약속 없이 일찍 도착하기예요","아침 깨우는 전화와 함께 학교 걷기예요","최고 성적 학생들과 공부 모임이에요","학교 농구 동아리 매니저 역할이에요"],"answer":1,"explain":"He has already promised to call 도하나 in the morning.","optionsEn":["Arriving early without a phone-call promise","A morning wake-up call and walking to school together","A study group with the top-grade students","The manager role for the school basketball club"]},"inference":{"q":"What finally pulls 시우 toward the basketball club?","options":["도하나 매니저 곁에 있고 싶기 때문이에요","팀이 제한하고 경쟁하게 하기 때문이에요","최고 성적과 공부 모임이 끌어당기기 때문이에요","깨우는 전화가 아침을 쉽게 하기 때문이에요"],"answer":0,"explain":"시우 asks if 도하나 is joining and wants to be where she is.","optionsEn":["Because he wants to be near manager 도하나","Because the team restricts them and makes them compete","Because top grades and the study group draw him in","Because a wake-up call makes mornings easier"]}},"asg-ateen-8":{"detail":{"q":"What does Do Hana ask Kim Hana about art school first?","options":["학원 학생에게 미술 학교가 공짜인지 물어요","준비하는 것이 어려운지, 해 보고 싶다고 물어요","연필과 스케치북을 빌릴 수 있는지 물어요","미술 선생님이 처음 오는 학생에게 친절한지 물어요"],"answer":1,"explain":"She wants to try it; Kim Hana says she draws well but grades matter too. 홀수 and 짝수 frame the pairing theme.","optionsEn":["She asks whether art school is free for academy students.","She asks whether preparing is hard, saying she wants to try it.","She asks whether she can borrow a pencil and sketchbook.","She asks whether the art teacher is kind to new students."]},"inference":{"q":"Why do pairs forming everywhere sting Kim Hana specifically?","options":["도하나 대신 보람 학원에 가고 싶기 때문이에요","애니메이션과 내일 계획을 싫어하기 때문이에요","먼저 세운 쇼핑 계획을 잃었기 때문이에요","자꾸 홀수처럼 혼자 남기 때문이에요"],"answer":3,"explain":"Pairs form everywhere and Kim Hana keeps finding she is the odd number left over. 홀수 and 짝수 frame the pairing theme.","optionsEn":["Because she wants to go to 보람's academy instead of 도하나.","Because she dislikes animation and tomorrow's plans.","Because she lost the shopping plan she made first.","Because she keeps being left alone like an odd number."]}},"asg-ateen-9":{"detail":{"q":"Which two full names cause confusion?","options":["김하나인지 도하나인지 몰라 하나만 말했어요","김하나인지 보람인지 몰라 하나만 말했어요","도하나인지 하민인지 몰라 하나만 말했어요","김하나인지 언니인지 몰라 하나만 말했어요"],"answer":0,"explain":"김하나 or 도하나.","optionsEn":["Only 하나 was said, without knowing whether it was 김하나 or 도하나.","Only 하나 was said, without knowing whether it was 김하나 or 보람.","Only 하나 was said, without knowing whether it was 도하나 or 하민.","Only 하나 was said, without knowing whether it was 김하나 or 언니."]},"inference":{"q":"What lesson does 보람's silence teach?","options":["조용히 있으면 친구들이 스스로 싸움을 멈춰요","조용히 있으면 싸우는 친구들 사이에 끼게 돼요","솔직히 말하면 집에서 고기와 카페 돈을 받아요","아무 말도 안 하면 사이에 있는 것이 편해요"],"answer":1,"explain":"Staying quiet leaves her stuck in between.","optionsEn":["Staying quiet makes her friends stop fighting on their own.","Staying quiet gets her stuck between her fighting friends.","Speaking honestly gets her meat and cafe money at home.","Saying nothing makes being in the middle comfortable."]}},"asg-ateen-10":{"detail":{"q":"After winning the preliminary, what does he announce?","options":["두 시 결승에 나가겠다고 발표해요","두 시 결승에서 이미 이겼다고 발표해요","두 시 결승에 나가지 않겠다고 발표해요","두 시 전에 예선에서 졌다고 발표해요"],"answer":2,"explain":"Wins preliminary, refuses 결승.","optionsEn":["He announces that he will play in the final at two.","He announces that he already won the final at two.","He announces that he will not play in the final at two.","He announces that he lost the preliminary before two."]},"inference":{"q":"Why does the two-way comparison work?","options":["농구와 게임 두 경기에서 동시에 이겨요","한 가게에 두 형제가 동시에 나타나요","두 결승이 모두 두 시에 열려요","게임에서도 사랑에서도 양쪽에서 압박이 와요"],"answer":3,"explain":"Pressure from two directions.","optionsEn":["He wins basketball and game matches at the same time.","Two brothers appear at one store at the same time.","Both finals are held at two o'clock.","Pressure comes from both sides in the game and in love."]}},"asg-ateen-11":{"detail":{"q":"What exact chicken order is refused?","options":["다 팔린 메뉴라 다른 치킨을 골라야 해요","학교로 배달은 안 되고 여기로만 돼요","반반 메뉴는 안 되고 한 마리만 돼요","상금으로는 치킨값을 낼 수 없어요"],"answer":2,"explain":"Half portions refused; whole chicken only option — evidence: 반반 메뉴는 안 되고 한 마리만 돼요","optionsEn":["That menu is sold out, so they must choose different chicken.","Delivery to school is not possible, only to here.","Half-and-half is not possible; only a whole chicken is.","The prize money cannot pay for the chicken."]},"inference":{"q":"What does 시우's decision imply about defeat for him?","options":["이긴 사람에게 복수하게 만들어요","확실히 이길 때만 농구가 재미있어요","농구에서 게임으로 바꾸게 만들어요","패배가 그만두게 하지 않고 돌아오게 해요"],"answer":3,"explain":"지는 것 can be fun; always winning removes fun, so he reapplies.","optionsEn":["It makes him seek revenge on the winner.","Basketball is fun only when he is sure to win.","It makes him switch from basketball to gaming.","Defeat brings him back instead of making him quit."]}},"asg-ateen-12":{"detail":{"q":"How many steps are counted in phone guidance?","options":["다섯 걸음을 세고 길을 건너라고 했어요.","쉰 걸음을 세고 오른쪽으로 돌라고 했어요.","열다섯 걸음을 세고 오른쪽으로 돌라고 했어요.","열다섯 걸음을 세고 왼쪽으로 돌라고 했어요."],"answer":2,"explain":"Cross road, follow street, fifteen steps, turn right.","optionsEn":["He told her to count five steps and cross the road.","He told her to count fifty steps and turn right.","He told her to count fifteen steps and turn right.","He told her to count fifteen steps and turn left."]},"inference":{"q":"What do drawing, 약속 and path all point to?","options":["그녀가 선물 받을 친구를 좋아한다는 뜻이에요.","형이 그녀를 좋아한다고 반복해서 말한다는 뜻이에요.","친구들이 선물 계획을 비밀로 한다는 뜻이에요.","형이 반복한 말처럼 그가 그녀를 좋아한다는 뜻이에요."],"answer":3,"explain":"Brother repeats he likes her; drawing, promise and path point same way.","optionsEn":["It means she likes the friend receiving the gift.","It means the older brother keeps saying that he likes her.","It means the friends are keeping the gift plan secret.","It means, as the brother kept saying, he likes her."]}},"asg-ateen-13":{"detail":{"q":"What small preference about time does Siwoo mention?","options":["다음 날 밝은 교실 대화보다 밤늦은 전화를 좋아해요","이야기할 시간이 7분 남은 것보다 3분 남은 것을 좋아해요","5분이나 10분이 아니라 3분이나 7분 같은 홀수 길이를 좋아해요","3분이나 7분이 아니라 5분이나 10분 같은 둥근 길이를 좋아해요"],"answer":2,"explain":"The detail makes the call feel personal: even how he talks about minutes is unusual. Korean evidence: '5분이나 10분이 아니라 3분이나 7분 같은 홀수 길이를 좋아해요'","optionsEn":["He likes late-night calls more than bright classroom talk the next day.","He likes having 3 minutes left to talk more than having 7.","He likes odd lengths like 3 or 7 minutes, not 5 or 10.","He likes round lengths like 5 or 10 minutes, not 3 or 7."]},"inference":{"q":"What does ignoring 민's call suggest?","options":["연제형이 나타나서 민은 더 이상 중요하지 않아요","그냥 너무 피곤해서 아무 전화도 받을 수 없어요","시우가 민의 전화를 받지 말라고 말했어요","시우 생각이 민까지 밀어내고 있어요"],"answer":3,"explain":"She will call 민 later and does not answer, showing how Siwoo's confession shifted her attention.","optionsEn":["연제형 appeared, so 민 no longer matters.","She is just too tired to answer any call.","시우 told her not to answer 민's call.","Thoughts of 시우 are pushing even 민 aside."]}},"asg-ateen-14":{"detail":{"q":"Why exactly can they not reserve the B&B?","options":["있는 방이 바다에서 너무 멀어요","직접 예약하기에는 미성년자예요","아직 목적지에 동의하지 않았어요","민박은 선생님이 예약해야 해요"],"answer":1,"explain":"Being underage blocks the reservation, one of several ways the trip plan keeps falling apart.","optionsEn":["The rooms available are too far from the sea.","They are minors, too young to book it themselves.","They have not agreed on a destination yet.","A teacher has to book the guesthouse."]},"inference":{"q":"Why is 민 called away to a family dinner that day?","options":["형이 돌아온 뒤에 농구 경기를 해요","이번 학기 성적 상담이 필요해요","형이랑 시험 공부를 해야 해요","큰형이 외국에서 살다가 돌아왔어요"],"answer":3,"explain":"His brother returned three hours ago after living abroad, so 민 is called to a family dinner at a restaurant.","optionsEn":["He plays a basketball game after his brother returns.","He needs a grade consultation this semester.","He has to study for an exam with his brother.","His older brother returned after living abroad."]}},"asg-ateen-15":{"detail":{"q":"Where exactly did the whiskey at the gathering come from?","options":["동아리 모임 전 과외 선생님이 줬어요","여행비 대신 김하나가 냈어요","연애 소문이 퍼진 뒤 샀어요","아버지 술장에서 훔쳤어요"],"answer":3,"explain":"He assumes dad will never notice — until dad calls, furious. 근거: 아버지 술장에서 훔쳤어요","optionsEn":["His tutor gave it to him before the club gathering.","김하나 paid for it instead of the trip costs.","They bought it after the dating rumor spread.","He stole it from his father's liquor cabinet."]},"inference":{"q":"What is 김하나 really accusing 민 of underneath niceness?","options":["명단이 있는데 고르기를 거절해요","돈 내지 않고 미술 학교 다니는 척해요","모두를 좋아하는 척하면서 과외 선생님을 좋아해요","위스키를 훔쳐 아버지에게 숨겨요"],"answer":2,"explain":"He flirts with her and 도하나 behind his tutor's back.","optionsEn":["He has a list but refuses to choose.","She does not pay and pretends to attend art school.","He pretends to like everyone while liking his tutor.","He steals whiskey and hides it from his father."]}},"asg-ateen-16":{"detail":{"q":"How exactly did Siwoo and Do Hana first speak a year earlier?","options":["반 프로젝트로 둘이 짝이 됐어요","사실은 그가 두고 간 책을 그녀가 돌려줬어요","형이 가게에서 둘을 소개했어요","떨어진 공이 자기 것인지 그녀가 물었어요"],"answer":3,"explain":"She spoke first, about the dropped ball — a tiny moment he has remembered ever since. 좋아하다, 예쁘다 and 익명 are the episode's key words.","optionsEn":["They were paired together for a class project.","She actually returned a book he had left behind.","His brother introduced them at a store.","She asked whether the dropped ball was his."]},"inference":{"q":"Why is borrowing something a big step for Siwoo in particular?","options":["사실은 수업용 자기 책을 정말 잃어버렸기 때문이에요","문장을 끝내지 못하고 말하기 싫어하기 때문이에요","선생님이 그녀에게 물어보라고 했기 때문이에요","공책 문장을 끝내고 싶었기 때문이에요"],"answer":1,"explain":"Inventing a reason to speak to her, despite disliking talking, shows the pull. 좋아하다, 예쁘다 and 익명 are the episode's key words.","optionsEn":["Because he actually really lost his own book for class.","Because he cannot finish sentences and dislikes talking.","Because a teacher told him to ask her.","Because he wanted to finish a sentence in his notebook."]}},"asg-ateen-17":{"detail":{"q":"Exact university wish in confession?","options":["동물을 공부하려고 수의 대학교에 가고 싶어 해요","대학교 계획을 버리고 시우 집으로 도망치고 싶어 해요","선생님을 보려고 그 대학교에 가고 싶어 해요","좋아하지 않고 성적이 오르게 선생님을 바꾸고 싶어 해요"],"answer":2,"explain":"Attend her university to see her.","optionsEn":["He wants to attend a veterinary university to study animals there","He wants to abandon university plans and run away to 시우's house","He wants to attend her university so that he can see his tutor","He wants to change tutors so his grades rise without liking her"]},"inference":{"q":"Why better grades not enough for mother?","options":["이 선생님 수업에서 성적이 전혀 오르지 않았어요","선생님이 누나 같아서 민이 공부에 집중할 수 없어요","수의학 계획 때문에 영어 성적이 엄마에게 중요하지 않아요","성적 향상이 짝사랑과 연결됐고 다른 선생님도 올릴 수 있어요"],"answer":3,"explain":"성적 up but crush; another tutor can improve.","optionsEn":["His grades did not rise at all during this tutor's lessons with him","His tutor is like an older sister, so 민 cannot focus on studying","English grades do not matter to his mother given his veterinary plan","His better grades are tied to a crush, and another tutor could raise them"]}},"asg-ateen-18":{"detail":{"q":"Why the same 지갑 and cosmetics?","options":["도하나가 선물했기 때문이고 따라 한 게 아니에요","도하나가 김하나를 따라 해서 둘 다 샀어요","김하나가 도하나를 따라 해서 둘 다 샀어요","이름 바꾸는 조언 뒤에 둘 다 샀어요"],"answer":0,"explain":"Gifts, not copying.","optionsEn":["Because 도하나 gave them as gifts; she was not copying her","Because 도하나 copied 김하나 and bought both items herself","Because 김하나 copied 도하나 and bought both items herself","Because they both bought them after advice to change her name"]},"inference":{"q":"Why change her 이름 to Hana?","options":["특별 학원 반 친구들에게서 완전히 숨고 싶어요","도하나처럼 사랑받고 부러움을 받는 주인공이 되고 싶어요","매일 숙제 베끼는 것을 멈추고 싶어요","도하나가 그 이름을 쓰라고 부탁했어요"],"answer":1,"explain":"Chooses Hana for imagined life.","optionsEn":["She wants to hide completely from her special academy classmates","She wants to become a loved, envied lead like 도하나 is","She wants to stop copying homework every single day","도하나 asked her to use that name for herself instead"]}},"asg-ateen-19":{"detail":{"q":"What exact counsellor question leaves 김하나 stuck?","options":["공부 잘하는데 왜 미술인지, 그림이 재미있는지예요","미술 학교 시험을 언제 준비할지예요","도하나와 같은 대학에 가고 싶은지예요","공부 잘하는데 왜 성적이 떨어지는지예요"],"answer":0,"explain":"She does not want to draw, unlike 도하나; only 'I don't know'.","optionsEn":["Why art when she studies well, and whether drawing is fun","When she will prepare for the art school exam itself","Whether she wants to attend the same university as 도하나","Why her grades are falling when she studies so well"]},"inference":{"q":"What unsaid identity struggle drives her narration?","options":["도하나 친구는 원하지만 학교생활은 원하지 않아요","도하나처럼 되고, 다르고, 더 잘하고 싶어 해요","성적은 부러워하지만 친절과 그림은 아니에요","그림은 좋아하지만 성격은 싫어해요"],"answer":1,"explain":"Gist: like her, different from her, better than her — all at once — evidence: 도하나처럼 되고, 다르고, 더 잘하고 싶어 해요","optionsEn":["She wants 도하나's friends, but not her school life","She wants to be like 도하나, different, and better than her","She envies her grades, but not her kindness or drawing","She likes her drawing, but dislikes her personality instead"]}},"asg-ateen-20":{"detail":{"q":"What disappears on test day, and why matter?","options":["늘 가져가는 징크스 물건인 정리 노트가 없어졌어요.","여행 사진이 있는 전화기가 없어졌어요.","모의시험 답안지가 없어졌어요.","상담에 필요한 스케치북이 없어졌어요."],"answer":0,"explain":"노트 is part of test ritual.","optionsEn":["Her summary notebook, a jinx item she always takes, disappeared.","Her phone, which had her travel photos on it, disappeared.","Her mock test answer sheet disappeared on test day itself.","Her sketchbook, which she needed for counselling, disappeared."]},"inference":{"q":"What inference does notebook ending support?","options":["주인이 친구를 시험하려고 노트를 숨겼어요.","의심은 틀렸고 같은 이름 때문에 헷갈렸어요.","남자아이가 노트를 훔쳐서 전달하려고 했어요.","의심이 맞았고 그녀가 노트를 숨겼어요."],"answer":1,"explain":"Notebook was with him, picked up to pass on; only shared name on front.","optionsEn":["The owner hid the notebook to test her friend's reaction.","The suspicion was wrong; the same name caused the confusion.","The boy stole the notebook so that he could pass it on.","The suspicion was right, and she hid the notebook herself."]}},"asg-ateen-21":{"detail":{"q":"Which exact list accuses 김하나 of copying 도하나?","options":["화장품, 지갑, 같은 좋아하는 사람, 미술 대학, 성적이에요","화장품, 공책, 같은 좋아하는 사람, 도서관, 성적이에요","지갑, 휴대전화, 미술 대학, 독서실, 아몬드예요","성적, 화장품, 교실 자리, 지갑, 공책이에요"],"answer":0,"explain":"Classmates call the story creepy and ask who 김조연 is.","optionsEn":["Cosmetics, a wallet, the same crush, an art university, and grades","Cosmetics, a notebook, the same crush, a library, and her grades","A wallet, a phone, an art university, a study room, and almonds","Grades, cosmetics, a classroom seat, a wallet, and a notebook"]},"inference":{"q":"What point does 김하나 make about imitation?","options":["먼저 베끼면 다른 사람에게 사과해야 해요","누군가를 베껴도 그 사람이 되지는 않아요","누군가를 베끼면 친구였던 적이 없다는 뜻이에요","성적을 베끼는 것이 물건을 베끼는 것보다 나빠요"],"answer":1,"explain":"Whoever copied whom, they remain different people — the core of her defence. Korean evidence: '누군가를 베껴도 그 사람이 되지는 않아요'","optionsEn":["If you copy first, you should apologise to the other person","Even if you copy someone, you do not become that person","Copying someone means you were never friends with them","Copying grades is worse than copying physical objects"]}},"asg-ateen-22":{"detail":{"q":"What makes the journey to her house memorable?","options":["버스 갈아타고 비탈이랑 계단이 있는 길고 더운 길이에요","길을 잃고 선생님이 전화로 안내해요","도시를 가로지르는 택시 한 번이에요","시골 마을로 가는 기차 여행이에요"],"answer":0,"explain":"They keep saying they are almost there, underlining how far 김하나 travels for school.","optionsEn":["A long, hot way with a bus transfer, a slope, and stairs","They get lost, and the teacher guides them by phone","One taxi ride across the city to her house there","A train journey to a village in the countryside"]},"inference":{"q":"Why does being told to come from tomorrow matter?","options":["동의해서 방문 덕분에 학교로 돌아와요","나아질 때까지 한 달 집에 있어야 해요","도하나를 피하려고 반을 바꿀 거예요","다음 주에 놓친 시험을 다시 봐야 해요"],"answer":0,"explain":"김하나 is told to come to school from tomorrow, and she agrees.","optionsEn":["She agrees, and thanks to the visit she returns to school","She has to stay home for a month until she gets better","She will change classes to avoid 도하나 at school","She has to retake the missed exam next week instead"]}},"asg-ateen-23":{"detail":{"q":"How exactly does 시우 play in the basketball final?","options":["농구 개수를 설명할 때만 잘해요","다른 사람보다 훨씬 잘하고 거의 혼자 팀을 이끌어요","다른 사람과 고르게 일을 나눠 해요","자유투가 구할 때까지 못해요"],"answer":1,"explain":"Friends explain basket count and free throws while 시우 dominates.","optionsEn":["He only plays well when explaining the basket count to them","He is far better than others and leads the team almost alone","He shares the work evenly with the other players there","He plays poorly until his free throws save the whole team"]},"inference":{"q":"What does turning confession into a rebound condition show?","options":["거절하지 않고 예스가 결승 우승에 달려 있어요","그림을 먼저 지우지 않으면 거절해요","크리스마스가 100일이 되길 원해요","좁게 지는 것이 이기는 것이라고 생각해요"],"answer":0,"explain":"시우 asks her to 사귀다; she throws it back — win final, answer yes.","optionsEn":["She does not refuse; her yes depends on winning the final","She refuses unless he erases the drawing first of all","She wants Christmas to become 100 days away instead","She thinks losing narrowly counts as winning the game"]}},"asg-ateen-24":{"detail":{"q":"From where exactly is Do Hana picked to sing?","options":["앞줄에서 앞으로 나와 노래하도록 뽑혀요","보람과 민 옆 뒷줄에서 뽑혀요","사실은 이미 기다리던 무대 뒤에서 뽑혀요","게시판 메시지로 교실에서 뽑혀요"],"answer":0,"explain":"Do Hana is picked from the front row to come forward and sing. 게시판, 노래 and 평범하다 are the key words here.","optionsEn":["She is picked from the front row to come forward and sing","She is picked from the back row beside 보람 and 민","She is picked from backstage, where she was already waiting","She is picked in the classroom through a bulletin-board message"]},"inference":{"q":"Why does 'please call me Hana' matter alongside skipping art academy?","options":["도하나를 따라 같은 이름과 같은 학원을 골라요","그때는 사실 하나라는 이름을 싫어해 모두 그만 부르기를 바라요","이름도 길도 따라 하는 것이 아니라 스스로 생각할 일이에요","학교생활을 못해서 다른 곳에서 새로 시작하려 해요"],"answer":2,"explain":"She does not go to art academy — not what she wants — please call me Hana, and she will think from now on; they say she is doing well at school. 게시판, 노래 and 평범하다 are the key words here.","optionsEn":["She copies 도하나 by choosing the same name and the same academy","She actually hates the name 하나 and wants everyone to stop using it","Her name and path are not copying; she will think for herself","She cannot handle school life, so she will start over elsewhere"]}},"asg-trap-1":{"detail":{"q":"Exact resort details 준수 shows?","options":["앞에 바다가 있고 바비큐와 방 안 자쿠지가 있어요","앞에 산이 있고 수영장과 방 안 사우나가 있어요","뒤에 바다가 있고 카페와 방 안 발코니가 있어요","앞에 강이 있고 바비큐와 방 안 영화관이 있어요"],"answer":0,"explain":"Ocean front, barbecue, jacuzzi."},"inference":{"q":"What does agreement reveal, not desire?","options":["이백 일이 완벽해서 분명히 원해서 동의했어요","헤어질 두려움 때문에 압박 속에서 동의했어요","낭만적인 이야기가 행복하게 끝나 친구가 승인했어요","준수가 여섯 달 기쁘게 기다려 참을성이 있었어요"],"answer":1,"explain":"Okay fearing break-up, too soon."}},"asg-trap-2":{"detail":{"q":"Why does 혜지 go to 준수's room as well?","options":["그곳에서 세연과 클림트를 이야기하고 싶어 해요","그곳에서 조를 위해 방을 예약해야 해요","모임이 그곳에 있고 다른 사람들은 무임승차자예요","그곳에서 입을 커플티를 샀어요"],"answer":2,"explain":"Room hard; only he/세연 work."},"inference":{"q":"What does 혜지's behaviour suggest despite her words?","options":["둘이 있는 것에 완전히 차분해요","과제 성적에만 관심이 있어요","우진도 감정을 숨기길 바라요","준수와 세연이 둘이 있는 것이 불안해요"],"answer":3,"explain":"Convincing herself fine; 우진 reassures."}},"asg-trap-3":{"detail":{"q":"What exact past decision causes present run-ins?","options":["헤어진 뒤 방을 같이 쓴 것이에요","은지가 둘을 같은 식사에 초대한 것이에요","캠퍼스 커플일 때 수업 시간을 맞춘 것이에요","준수가 혜지 카페에서 일한 것이에요"],"answer":2,"explain":"Schedules still match; she wishes re-signup possible — evidence: 캠퍼스 커플일 때 수업 시간을 맞춘 것이에요"},"inference":{"q":"Why shut down 세연 question rather than explain?","options":["묻는 반 친구를 알아보지 못해서예요","수업에 늦어서 설명할 시간이 없어서예요","세연이 대신 대답하기를 원해서예요","이미 소문이 나서 사생활을 묻지 말라는 뜻이에요"],"answer":3,"explain":"Gossip about breakup; tells him mind own business — evidence: 이미 소문이 나서 사생활을 묻지 말라는 뜻이에요"}},"asg-trap-4":{"detail":{"q":"How does 은지 react when classmates gossip about 혜지?","options":["아무 말도 하지 않고 교실을 나갔어요.","혜지에 대한 글을 반 전체에게 다시 말했어요.","혜지에게 이야기를 확인했는지 물었어요.","혜지에게 소문을 만든 것을 사과하라고 했어요."],"answer":2,"explain":"은지 challenges classmates for talking without asking her."},"inference":{"q":"Problem anonymous post creates, inferred from gossip?","options":["친구들이 그녀를 모임과 식사에 부르지 않았어요.","대학교가 이번 학기 시간표를 지웠어요.","경우가 수업에서 그녀와 말하지 않았어요.","확인하지 않은 소문을 사실처럼 여겼어요."],"answer":3,"explain":"Post names 혜지; classmates repeat without confirming."}},"asg-trap-5":{"detail":{"q":"What exact reason does 준수 give for dating again?","options":["밤늦은 문자에 마침내 답장을 받는 방식이에요","우진이 더 이상 그냥 친구가 아니게 되는 방식이에요","다시 사귀면 소문이 멈추는 방식이에요","그녀도 아직 좋아해서 다시 시작하고 싶어 해요"],"answer":2,"explain":"준수 claims the rumours will stop if 혜지 dates him again."},"inference":{"q":"Why show 준수 she is doing well without him?","options":["다시 사귀어서 소문이 멈추도록 해요","우진이 그냥 친구인 것을 이해하도록 해요","경우가 준수가 모든 것을 오해했음을 증명하도록 해요","그녀가 앞으로 나아간 것을 보고 괴롭히기를 멈추도록 해요"],"answer":3,"explain":"경우 says the way to deal with someone like 준수 is to show him she is better off without him."}},"asg-trap-6":{"detail":{"q":"What favour exactly does 우진 ask 혜지 for?","options":["짝사랑 상대에게 줄 선물을 고르는 걸 도와줘요","고전 문학 자료 찾는 걸 도와줘요","도서관에서 공부할 자리를 맡아 줘요","짝사랑 상대에게 줄 향수를 줘요"],"answer":0,"explain":"He says it is the first time he has asked her for relationship advice, but will not say who it is yet."},"inference":{"q":"Why is 혜지's refusal not only about 경우 himself?","options":["경우가 준수를 위해 아직 연기한다고 생각해요","우진이랑 몰래 사귀고 있어요","경우만이 아니라 누구랑도 사귈 준비가 안 됐어요","시험이 끝날 때까지 시간이 없어요"],"answer":2,"explain":"혜지 says she has no intention of dating anyone and does not believe seeing someone new is how she will move on."}},"asg-trap-7":{"detail":{"q":"What exact advice does 우진 give about the crush?","options":["다른 여자가 데려가기 전에 고백해요","기다림이 아무것도 증명하지 않으니 믿어요","경우에게 질투하는지 직접 물어요","한 걸음 물러나 보고 상처 줄지 봐요"],"answer":3,"explain":"Take her time; a man who cannot wait is not qualified. 근거: 한 걸음 물러나 보고 상처 줄지 봐요"},"inference":{"q":"What does 혜지's anger at 경우 with 세연 suggest?","options":["우진이 짝사랑하는 사람이에요","익명 메시지 때문에 우진에게 말했어요","경우에 대한 마음이 인정하는 것보다 강해요","연애할 준비가 됐고 사람을 믿어요"],"answer":2,"explain":"She confides crush and overreacted seeing him with another girl. 근거: 경우에 대한 마음이 인정하는 것보다 강해요"}},"asg-trap-8":{"detail":{"q":"Who liked 준수 first, and how sure was 우진 about it?","options":["혜지가 먼저 좋아했고 우진은 확실히 알았어요","준수가 혜지를 먼저 좋아했고 우진이 소개했어요","세연이 먼저 좋아했고 비밀로 해 달라고 했어요","세연이 먼저 좋아했고 우진은 짐작만 했어요"],"answer":3,"explain":"세연 liked 준수 before 혜지 did, and 우진 had guessed it — not known for sure."},"inference":{"q":"Why does 우진 keeping his plan secret fit the episode's gist?","options":["최근에 만나 대학교에서 거의 모르기 때문이에요","오랫동안 조용히 챙겼고 이제 용기를 내고 있기 때문이에요","은지가 숨기는 것이 있어 우진도 모두에게 숨기기 때문이에요","경우의 콘서트 표 때문에 토요일 전에 정해야 하기 때문이에요"],"answer":1,"explain":"우진 and 혜지 have known each other since high school; he has quietly taken care of her for years and works up courage about the girl he likes."}},"asg-trap-9":{"detail":{"q":"Exact two things 우진 does only with 혜지?","options":["수업을 건너뛰고 출석을 무시해요","낯선 사람과 싸우고 사과를 요구해요","도서관에 가고 못 먹는 음식을 먹어요","영원히 기다리고 그냥 친구로 기쁘게 있어요"],"answer":2,"explain":"Library and food he cannot handle."},"inference":{"q":"Why can 혜지 not answer straight away?","options":["그를 싫어하는 것이 확실해서 기다림을 멈추길 원해요","낯선 사람에게 화가 나서 고백이 중요하지 않아요","출석 때문에 바빠서 생각할 시간이 전혀 없어요","감정이 확실하지 않고 가까운 사람을 잃을까 봐 두려워요"],"answer":3,"explain":"Unsure, worries everyone will leave."}},"asg-trap-10":{"detail":{"q":"Where have 마카롱 appeared, and who is suspected?","options":["냉장고와 사물함에 나타나고 혜지는 우진을 의심해요","놀이터와 정문에 나타나고 혜지는 경우를 의심해요","사물함과 놀이터에 나타나고 은지는 혜지를 의심해요","냉장고와 집에 나타나고 우진은 은지를 의심해요"],"answer":0,"explain":"Locker macarons, 우진 suspected."},"inference":{"q":"Why does 은지 push for a clear answer?","options":["혜지가 우진을 더 오래 기다리게 하려고요","우진이 기다리지 않고 앞으로 나아갈 수 있게 하려고요","냉장고에 마카롱이 나타나지 않게 하려고요","경우가 정문 근처에서 만날 수 있게 하려고요"],"answer":1,"explain":"Not saying no strings him along."}},"asg-trap-11":{"detail":{"q":"Which shiny detail exactly identifies stalker's hat?","options":["모자 앞부분에 반짝이는 것이 있었어요","모자 옆에 혜지 이름이 쓰여 있었어요","준수 재킷과 같은 색깔이었어요","고등학교 모자처럼 보였어요"],"answer":0,"explain":"은지 remembers front part really shiny."},"inference":{"q":"Why does 경우 hide his protection from 혜지?","options":["우진보다 용감하다는 것을 보이고 싶어서예요","혜지가 무서워하지 않기를 바라기 때문이에요","남자가 따라다니는지 확실하지 않아서예요","혜지가 남자를 잘 안다고 생각해서예요"],"answer":1,"explain":"경우 follows stalker, takes care alone so 혜지 not afraid."}},"asg-trap-12":{"detail":{"q":"How does 혜지 try to protect herself from stalker?","options":["녹음했다고 말하고 가까이 오면 음성 파일을 보내겠다고 했어요.","선물을 받겠다고 약속하고 혼자 두면 떠나라고 했어요.","경우가 올 때까지 카페에서 기다리라고 했어요.","그를 진정시키려고 전화기를 줬어요."],"answer":0,"explain":"혜지 names stalking and threatens to send recording."},"inference":{"q":"Stalker claim she liked gifts suggests what about him?","options":["따라온 것을 후회하고 제대로 사과하고 싶어 했어요.","원하지 않는 관심을 반기는 것으로 착각했어요.","은지가 부탁해서 선물을 놓았어요.","그녀가 경우에게 막아 달라고 한 것을 알았어요."],"answer":1,"explain":"He insists she liked gifts, medicine, photos, nightly walks, pretended not to know."}},"asg-like-1":{"detail":{"q":"What exactly does 윤우 offer the club?","options":["그들의 스타일에 맞는 음악으로 저작권 문제를 피하게 해요","동아리 회원들끼리 똑같이 나누는 유명한 노래를 줘요","학교가 모르게 나눠 주는 전단지를 만들어요","응원하는 오디션 메시지와 함께 핸드크림을 보내요"],"answer":0,"explain":"윤우 says copyright makes music difficult to use, and he can create it for them."},"inference":{"q":"What do the two gift clues suggest about the sender?","options":["최근 싸운 뒤 새롬과 헤어졌어요","그녀의 습관을 알고 중요한 날을 챙겨요","학교 규칙을 알고 발견될까 봐 무서워해요","채널 돈을 그녀와 똑같이 나누고 싶어 해요"],"answer":1,"explain":"He knows 소윤 uses hand cream in summer and sent encouragement on audition day."}},"asg-like-2":{"detail":{"q":"Where had 소윤 and 세연 gone to a much smaller school before?","options":["강릉에 있는 훨씬 작은 학교예요","부산에 있는 훨씬 작은 학교예요","인천에 있는 훨씬 작은 학교예요","제주에 있는 훨씬 작은 학교예요"],"answer":0,"explain":"They remember their tiny school in 강릉."},"inference":{"q":"Why does the board-eraser detail matter on the film set?","options":["수건이 매번 칠판을 닦아 줘요","새 칠판을 더 쉽게 쓸 수 있어요","장갑이 촬영장에서 손에 분필이 묻지 않게 해요","휴지를 찾지 않고 칠판을 지울 수 있어요"],"answer":3,"explain":"He shows her a convenient attached way to erase the board without tissues."}},"asg-like-3":{"detail":{"q":"How exactly does 지후 get rooftop permission?","options":["소윤에게 근처 집에 경고하라고 해요","졸업 작품을 위한 것이라고 말해요","파티가 시끄럽지 않겠다고 약속해요","영상이 재미있다는 댓글을 보여 줘요"],"answer":1,"explain":"지후 tells school rooftop needed for graduation project."},"inference":{"q":"Why plan a more exciting second video after comments?","options":["모르는 사람들이 첫 영상을 즐겨 더 크게 계속해요","옥상 허락에 졸업 작품 영상이 필요해요","근처 집이 첫 영상 소음에 항의했어요","편집 효과가 전보다 밝아야 해요"],"answer":0,"explain":"Club excited strangers say first video is fun. 근거: 모르는 사람들이 첫 영상을 즐겨 더 크게 계속해요"}},"asg-like-4":{"detail":{"q":"Exactly how much are the views up, and what do comments say?","options":["처음에는 사실 조회수는 백 배 늘었고 불만 뒤 영상이 내려갔어요","조회수는 두 배지만 영상 아래 댓글이 없어요","조회수는 열 배쯤 늘었고 많은 댓글이 철없는 아이들이라고 해요","조회수는 줄었고 댓글은 친절하고 응원해요"],"answer":2,"explain":"Views up about ten times, comments surprisingly harsh. 영화, 기념일 and 비밀 are the key words here."},"inference":{"q":"What does 소윤 rushing off show, beyond the breakup fact?","options":["세연이 필요할 때 친구를 먼저 생각해요","지후와 영화 이야기하는 것이 지루해요","식당 비밀이 퍼질까 봐 걱정해요","영상에 달린 거친 댓글을 피하고 싶어 해요"],"answer":0,"explain":"세연 calls about breaking up with 민규, and 소윤 rushes to her friend."}},"asg-like-5":{"detail":{"q":"Exact broken-props response?","options":["자기가 했다고 하고 새것을 사 오겠다고 해요","세연이 했다고 하고 새것을 사 오라고 해요","누가 새것을 사기 전에 증거를 요구해요","휴대폰을 확인하고 깨진 소품을 무시해요"],"answer":0,"explain":"Takes blame, replace."},"inference":{"q":"What trait links flashback and set?","options":["답장을 기다리며 불안하게 휴대폰을 확인해요","친구를 위해 나서고 친구를 위해 책임져요","앞머리 때문에 생긴 조명 문제를 고쳐요","덥고 습한 날에 맞는 메이크업을 보여 줘요"],"answer":1,"explain":"Demands proof; takes blame."}},"asg-like-6":{"detail":{"q":"What food does 지후 bring for 세연?","options":["이탈리아 식당에서 먹을 카르보나라를 가져와요","소윤을 위한 쿠키를 가져와서 감사 문자를 받아요","세연을 위해 쿠키를 가져와요","아무것도 가져오지 않고 늦게 문자만 해요"],"answer":2,"explain":"쿠키 for 세연."},"inference":{"q":"Why do his actions create an 오해?","options":["소윤을 분명히 안심시켜 주고 모두를 공개적으로 초대해요","소윤에게 쿠키를 주고 감사 문자에 따뜻하게 답해요","옥상에서 헤어짐이 증명되고 솔직히 설명해요","세연에게 몰래 초대하고 소윤에게는 답하지 않아 숨기는 것처럼 보여요"],"answer":3,"explain":"Secret invite + silence = misunderstanding."}},"asg-like-7":{"detail":{"q":"What exact excuse does 지후 give about 새롬?","options":["새롬이 세연을 몰라서 말할 필요가 없었어요","헤어진 뒤 우연히 새롬을 만났어요","헤어졌지만 극단적으로 행동할까 봐 정리 못 했어요","새롬이 헤어진 것을 동아리에 숨겨 달라고 했어요"],"answer":2,"explain":"Claims 새롬 unsteady, could not finish break-up."},"inference":{"q":"What does dropping 복수 show about 소윤 and 세연?","options":["새롬 설명을 완전히 믿는 쪽을 골라요","제대로 사과하면 친구로 지내는 쪽을 골라요","공개 대결이 나빠질까 봐 피하는 쪽을 골라요","그와 같아지기보다 잊는 쪽을 골라요"],"answer":3,"explain":"Revenge makes them same; cut off and 잊다 instead."}},"asg-like-8":{"detail":{"q":"Why does 세연 not go to 강릉 with 소윤?","options":["부모가 여행을 못 하게 했어요.","익명 채팅 상대와 직접 만나려고 했어요.","주말 연습이 있고 주인공을 하고 싶어 했어요.","윤우의 핸드 크림 선물을 끝내려고 했어요."],"answer":2,"explain":"세연 needs weekend practice for main role."},"inference":{"q":"Contrast trip home reveals, true not said directly?","options":["친구들은 떠나라고 하지만 소윤은 서울에 남겠다고 해요.","세연은 고향 여행을 부러워하고 소윤은 주인공을 부러워해요.","윤우는 마음이 확실하고 세연은 익명 채팅이 확실하지 않아요.","친구들은 학교생활을 부러워하지만 소윤은 맞는지 확신이 없어요."],"answer":3,"explain":"Friends envy school, worry Seoul; 소윤 wonders give up dream after harsh shoot words."}},"asg-like-9":{"detail":{"q":"How exactly does 윤우 end up 소윤's partner?","options":["민규가 도착해서 알리는 구독자 투표예요","손님들을 먼저 짝지어 주는 짝 뽑기예요","진 사람이 승자가 되는 게임에서 윤우가 이겨요","처음 보는 전설을 소윤이 안에서 일으켜요"],"answer":2,"explain":"The twist rule of the pairing game makes 윤우 the winner and 소윤's partner."},"inference":{"q":"Why insist the 여행 include filming?","options":["귀신 전설이 사랑을 약속하려면 촬영이 필요해요","특별 손님들은 촬영되는 것만 보려고 왔어요","카메라가 돌지 않으면 짝을 뽑을 수 없어요","구독자가 너무 적어서 그냥 노는 영상을 안 봐요"],"answer":3,"explain":"Their subscriber count is too small for a plain play video to draw viewers. Korean evidence: '구독자가 너무 적어서 그냥 노는 영상을 안 봐요'"}},"asg-like-10":{"detail":{"q":"What deadline and consequence does 소윤 set exactly?","options":["여름방학까지 오만 명, 아니면 강릉으로 돌아가서 학교를 바꿔요","겨울방학까지 만 명, 아니면 촬영을 그만둬요","생일까지 십만 명, 아니면 채널을 지워요","기한이 없고 동아리가 원하는 만큼 찍어요"],"answer":0,"explain":"If they miss 50,000 by summer break, she will go back to 강릉 and change school."},"inference":{"q":"What does the deadline show about the channel for 소윤?","options":["주로 민규 카드가 틀렸다고 증명하고 싶어 해요","아무것도 안 바뀌게 그만둘 수 있는 취미예요","학교에 남는 것과 연결돼 있고 유명함만이 아니에요","여름방학 뒤에 돌아가기로 이미 정했어요"],"answer":2,"explain":"Missing 50,000 subscribers means leaving for 강릉 and changing school, so success decides where she studies."}},"asg-like-11":{"detail":{"q":"Which three exact keys does the beauty YouTuber give?","options":["약속, 교복, 깎인 점수예요","계수기, 세기, 말 줄이기예요","친척, 모르는 사람, 구독자예요","꾸준함, 창의성, 특별함이에요"],"answer":3,"explain":"Consistent, creative, special; stop copying others. 근거: 꾸준함, 창의성, 특별함이에요"},"inference":{"q":"What does the boys' 약속 say about their priorities?","options":["민규 말 줄이기가 채널 성장보다 중요해요","따라 하기가 50,000명 가장 빠른 길이에요","목표까지 팀과 소윤 집중이 먼저예요","선생님 교복 규칙이 구독자보다 중요해요"],"answer":2,"explain":"Hold back, work as team, 소윤 focus on 50,000."}},"asg-like-12":{"detail":{"q":"Exactly how many 조회수 on the first day, past which line?","options":["만 천사십삼 조회수로 소윤의 칠천 대접 기준을 넘었어요","칠천 조회수로 소윤의 대접 기준과 똑같아요","사실은 사만 구천구백구십구 조회수로 큰 기준에 조금 모자라요","오만 조회수로 생각한 수의 두 배예요"],"answer":0,"explain":"11,043 views, already past 소윤's 7,000-view treat line."},"inference":{"q":"Why only the skirt, not the whole girl's uniform?","options":["윗옷이 선생님 것이라 잡힐까 봐 무서워요","교복 색이 학교와 맞지 않아요","윗옷이 너무 작아 움직일 수 없어요","찍기 전에 옆이 찢어져 있어요"],"answer":2,"explain":"The top is too small, so only the skirt works. 치마, 조회수 and 규칙 are the key words here."}},"asg-like-13":{"detail":{"q":"What has 윤우 done by 7 a.m.?","options":["밤새 인트로만 끝내고 집에 갔어요","아침까지 자고 음악 파일을 끝내지 않았어요","밤새 인트로 말고 한 곡 더 만들었어요","세연 사물함에 음료를 넣어 두었어요"],"answer":2,"explain":"Another song overnight."},"inference":{"q":"What does extra song suggest?","options":["소윤이 자는 동안 일을 전혀 하지 않았어요","동기가 없어서 음악을 포기하려고 했어요","익명 시청자를 위해 음료를 준비했어요","소윤이 요구한 최소보다 더 노력했어요"],"answer":3,"explain":"Only finish demanded; extra song by morning."}},"asg-like-14":{"detail":{"q":"Which food detail rules 민규 out?","options":["채팅 상대는 오이를 못 먹지만 민규는 오이 국수를 다 먹어요","채팅 상대는 오이를 좋아하지만 민규는 오이 국수를 못 먹어요","채팅 상대는 국수를 못 먹지만 민규는 오이를 다 먹어요","채팅 상대와 민규 모두 오이를 전혀 먹지 못해요"],"answer":0,"explain":"Cucumber mismatch."},"inference":{"q":"What does 서준's storyboard show?","options":["동아리가 동의한 뒤에만 소윤의 숙제를 도와줘요","동아리가 토론하는 동안에도 소윤의 실험을 진지하게 계획해요","소윤의 실험이 역겹다고 생각해서 계획을 버려요","익명 채팅 상대가 선빈이라고 확신해서 계획해요"],"answer":1,"explain":"Wrote/drew plan for her experiment."}},"asg-like-15":{"detail":{"q":"After two hours refreshing, what exact change does she notice?","options":["한 명이 채널 구독을 취소했어요","채널 구독자가 오만 명이 됐어요","유명한 유튜버가 채널을 구독했어요","서준이 말없이 영상을 올렸어요"],"answer":0,"explain":"Two hours refreshing; notices single unsubscribe — evidence: 한 명이 채널 구독을 취소했어요"},"inference":{"q":"What realisation underlies 소윤's apology?","options":["소개팅을 받아들인 것이 처음부터 실수였어요","숫자 집착 때문에 재미와 과정을 잊었어요","남자아이들 말대로 남자가 완전히 완벽해요","새로고침하면 구독자가 더 빨리 떠나요"],"answer":1,"explain":"Apologises crazy about subscribers; fun matters — evidence: 숫자 집착 때문에 재미와 과정을 잊었어요"}},"asg-like-16":{"detail":{"q":"How does locker trap end, exactly as shown?","options":["아는 사람이 가져가는 것을 못 봤는데 상대가 맛있다고 했어요.","선빈이 가져가는 것을 세연이 복도에서 봤어요.","민규가 앞에서 마시고 자기 것인 줄 알았다고 했어요.","음료가 다음 날 아침에도 사물함에 그대로 있었어요."],"answer":0,"explain":"Drink vanishes without seeing who; chatter thanks 세연."},"inference":{"q":"Shop scene reveals real problem 소윤 wants film is…","options":["가게 주인이 교복 입은 학생을 늘 거절해요.","사는 것은 합법이고 어른의 이상한 눈빛이 문제예요.","성교육에서 피임은 중요하지 않다고 해요.","사는 것이 불법이고 법 자체만 문제예요."],"answer":1,"explain":"Shopkeeper confirms legal; complaint is adults' attitudes."}},"asg-like-17":{"detail":{"q":"What had 민규 researched and bought 100 days earlier?","options":["스트레스를 위해 생리 패치와 마스크와 차를 준비했어요","하루 100문장을 세기 위한 계수기를 준비했어요","좋아하는 음료와 오이 없는 카페 주문을 준비했어요","구독자 5만 명에 닿기 위한 전단지를 준비했어요"],"answer":0,"explain":"민규 searched it all up 100 days ago because 세연 suffered every month."},"inference":{"q":"Why does the 카페 meeting leave 세연 unsettled?","options":["구독자는 5만 명에 가깝지만 새로 고침이 너무 느려요","선빈은 완벽해 보이지만 마음은 다르고, 채팅 상대도 아니에요","선빈은 멀게 보이지만 음료와 오이를 잘 알아요","민규는 말이 많지만 계수기로 문장을 세요"],"answer":1,"explain":"선빈 looks like Mr Right, yet 세연's heart disagrees, and he knows nothing about the drink or cucumber."}},"asg-like-18":{"detail":{"q":"How many friends arrive wearing the same trendy shirt?","options":["친구 두 명이 똑같은 셔츠로 도착해요","친구 네 명이 똑같은 셔츠로 도착해요","친구 세 명이 똑같은 셔츠로 도착해요","모든 친구가 똑같은 셔츠로 도착해요"],"answer":1,"explain":"Four of them wear the identical special-edition shirt."},"inference":{"q":"Why does a bottle at the party stand out in the gist?","options":["나쁜 기운 때문에 과테말라에서 왔어요","윤우가 매일 쓰라고 고른 선물이에요","대학교에 가서 마실 거라 지금은 안 맞아요","모두가 입은 셔츠랑 잘 어울려요"],"answer":2,"explain":"Someone produces a bottle meant for university at the school friends' birthday party."}},"asg-like-19":{"detail":{"q":"Why exactly is 소윤 treated as best witness?","options":["서준처럼 기억이 없다고 말해요","술을 마시지 않은 유일한 사람이라 밤을 기억해요","용의자 네 명과 같은 F 셔츠를 입었어요","키스를 분명히 보고 진실을 원해요"],"answer":1,"explain":"민규 points out 소윤 stayed sober."},"inference":{"q":"Why does one piece of 증거 fail to identify kisser?","options":["F 로고 셔츠를 네 명이 입어 용의자가 네 명이에요","소윤이 너무 마셔 파티 밤을 기억 못해요","혜린이 키스를 봤지만 F 로고를 잊었어요","서준과 윤우 둘 다 취하지 않았다고 해요"],"answer":0,"explain":"윤우, 서준 and two others wore identical trendy F shirt."}},"asg-like-20":{"detail":{"q":"Which 게임 do they choose for teaching 소윤, and why?","options":["아무도 안 해 본 새 게임이라 모두에게 공평해요","오버워치예요. 시청자가 알고 비판할 수 있고 모두 해 봤어요","그때는 사실 수업 사이에 어디서나 할 수 있는 전화 게임이에요","소윤이 이미 아주 잘하는 자동차 경주 게임이에요"],"answer":1,"explain":"Viewers knowing the game matters more than the game being new. 게임, 연습 and 돈 are the key words here."},"inference":{"q":"Why does 'trainee show' fit the winning series idea?","options":["매회 새 춤을 배우는 프로그램이에요","그때는 사실 라면부터 요리하며 천천히 실력이 늘어요","시청자가 보는 동안 시험공부를 해요","못하다가 실력이 늘고 시청자가 끼어들 수 있어요"],"answer":3,"explain":"Teaching 소윤 games: she starts bad and improves, like a trainee show, F to A class."}},"asg-like-21":{"detail":{"q":"How 소윤 first answers 고백?","options":["지금이 좋고 바꾸고 싶지 않으니 못 들은 척하겠다고 해요","지금이 싫고 모든 것을 바꾸고 싶으니 고백을 받아요","그녀도 계속 좋아했으니 친구 관계를 끝내겠다고 해요","세연에게 먼저 물어보고 답을 정하겠다고 해요"],"answer":0,"explain":"Keep unchanged, pretend not hear."},"inference":{"q":"Why will 서준 not take confession back?","options":["친구를 잃는 것이 두려워 마음을 다시 숨기고 싶어요","마음을 더 숨기고 싶지 않고 그녀에게 항상 확신이 있었어요","소윤이 못 들은 척해서 확신이 사라졌어요","세연이 어느 쪽이든 편이라서 확신이 생겼어요"],"answer":1,"explain":"Cannot hide 마음, always sure."}},"asg-like-22":{"detail":{"q":"Why had the dance 학생 not spoken up?","options":["넓은 무용계와 교수와 꿈으로 미래를 보장받았어요","증거가 많아서 라이브로 맞설 수 있었어요","좁은 무용계와 유명한 교수와 꿈으로 미래를 위협받았어요","선생님이 사과해서 말할 필요가 없었어요"],"answer":2,"explain":"Threatened futures; need 증거."},"inference":{"q":"Why is 소윤's reply effective?","options":["모든 접촉이 코칭의 일부이니 학생이 참아야 한다고 해요","의사와 비교하면 선생님이 항상 옳다고 해요","학생들이 불편한 것은 춤이 어려워서라고 해요","필요한 접촉과 필요 없는 접촉을 학생이 구분할 수 있다고 해요"],"answer":3,"explain":"Discomfort and moving school prove point."}},"asg-like-23":{"detail":{"q":"Why exactly is 소윤 surprised by 윤우's 선물?","options":["지난달 생일에 부탁한 비싼 팔찌예요","이미 온라인에서 읽은 긴 편지예요","다 쓴 줄 알았던 핸드크림이고 알기 전부터예요","채널 영상을 위해 잊은 노래예요"],"answer":2,"explain":"Same hand cream reaching back before they knew each other — evidence: 다 쓴 줄 알았던 핸드크림이고 알기 전부터예요"},"inference":{"q":"Fairest reading of 소윤's answer to 윤우?","options":["생각 없이 웃어넘기는 거절이에요","받아들이지만 관계를 숨기는 대답이에요","마음을 정하려고 일주일을 달라는 대답이에요","생각한 뒤의 거절이고 미안하다고 해요"],"answer":3,"explain":"Thought about 마음 too, answers sorrow not acceptance."}},"asg-like-24":{"detail":{"q":"How does 윤우 describe what 소윤 meant to him?","options":["소윤은 동아리 시간에도 거의 모르는 사람 같았어요.","소윤은 동아리 촬영 때 명령만 하는 상사였어요.","소윤이 많이 소중했고 시간이 재미있었고 응원해 줬어요.","소윤은 동아리에서 경쟁하게 하는 경쟁자였어요."],"answer":2,"explain":"He thanks her warmly; 작별 grateful not resentful."},"inference":{"q":"Idea tying closing narration about everyone is…","options":["모두가 안전한 일을 위해 꿈을 포기해요.","채널이 더 중요해서 모두 남아서 운영해요.","모두 선생님이 되고 옛 꿈을 버려요.","모두가 꿈을 따라 좋아하는 일을 계속해요."],"answer":3,"explain":"Every ending follows a 꿈."}},"asg-manjjit-1":{"detail":{"q":"Why exactly has 선녀 been teased for ten years?","options":["어머니가 일부러 어설프고 약하고 수동적으로 그렸어요","남욱이 고양이라고 불러서 그녀가 싫어해요","허락 없이 쓴 그녀의 이름이 만화 주인공 이름이에요","혼자 보낸 그녀의 생일이 만화 주인공 생일이에요"],"answer":2,"explain":"Her mother used her name without 허락, so the comic 선녀 follows the real one."},"inference":{"q":"What does 남욱 realise from the book?","options":["그녀의 무선 이어폰은 전혀 고장 나지 않았어요","친구들의 이유는 장난이 아니라 진짜였어요","그녀가 묻지 않고 그의 이름을 썼어요","그의 선녀와의 과거가 거기에 쓰여 있었어요"],"answer":3,"explain":"Everything he and his 선녀 went through is written in it; even his 고양이 nickname comes from that world."}},"asg-manjjit-2":{"detail":{"q":"What happens to 선녀 at lunch while 남욱 fetches 불고기?","options":["점심 쟁반을 바닥에 떨어뜨려요","인아가 교복에 음식을 다 쏟아요","점심 식탁에서 깊이 잠들어요","집에 점심값을 다 잊고 와요"],"answer":1,"explain":"While 남욱 goes to fetch her more 불고기, 인아 spills on her, then apologises as if she does not know why she did it."},"inference":{"q":"Why does 민정 promise help within three days, not someday?","options":["선녀에게 남자친구가 생기길 바라고 재미있어 해요","자기 시험이 시작하기 전에 남욱을 보내야 해요","선녀가 키스를 준비해 달라고 부탁했어요","예준이 사흘 안에 끝내라고 내기를 걸었어요"],"answer":0,"explain":"민정 wants 선녀 to have a boyfriend and finds it hilarious, so she will help him get his kiss within three days."}},"asg-manjjit-3":{"detail":{"q":"After kiss fails, what is 남욱's exact new theory?","options":["사랑 없이 다시 키스해요","만화책을 붙이고 바로 키스해요","대사를 연습하고 미용실에서 키스해요","사랑에 먼저 빠지고 키스가 될 수 있어요"],"answer":3,"explain":"Love may have to come before kiss. 근거: 사랑에 먼저 빠지고 키스가 될 수 있어요"},"inference":{"q":"What does 선녀 discover about 흉터 at end?","options":["민정이 낸 이발이 미용실에서 흉터를 낫게 했어요","예준 이어폰이 흉터를 사라지게 했어요","만화를 붙인 뒤 흉터가 나아 책과 몸이 이어져요","책에 물이 떨어진 뒤에만 흉터가 생겼어요"],"answer":2,"explain":"Water on book, healing 흉터 prove connection."}},"asg-manjjit-4":{"detail":{"q":"What exact hurtful line does 선녀 say during the argument?","options":["사실은 로맨스 만화 주인공이 되기에는 너무 못생겼다고 해요","살아 있는 동안 다시는 보고 싶지 않다고 해요","어머니가 그를 싫어해 집에서 나가기를 바란다고 해요","이 세상에서 자기 존재 자체가 그녀에게 부담이라고 해요"],"answer":3,"explain":"Her world is not like his fake one; his sheer existence is a 부담."},"inference":{"q":"Why is model work fitting, yet ironic, for 남욱?","options":["그때는 사실 저녁 내내 자전거로 음식을 배달하기 때문이에요","근육 하나 움직이면 안 되지만 자유가 기쁨이기 때문이에요","학교 뒤 어린 학생들을 가르치기 때문이에요","밤에 편의점에서 일하기 때문이에요"],"answer":1,"explain":"He poses as a model and must not move a muscle; the artist calls him a work of art and offers more work. 부담, 아르바이트 and 사과 are the key words here."}},"asg-manjjit-5":{"detail":{"q":"What price 인아 names for comic?","options":["만화책을 돌려주는 대가로 저녁을 사요","만화책을 버리는 대가로 선녀가 동의해요","만화책을 돌려주는 대가로 남욱과 데이트예요","만화책을 읽는 대가로 당구를 쳐요"],"answer":2,"explain":"Date exchange; 선녀 agrees."},"inference":{"q":"How 남욱 answers 고백 and warning follows?","options":["인아를 좋아한다고 하자 만화 결말이 행복하다고 말해요","이름이 다르다고 하자 기사 내용이 사실이라고 경고해요","저녁을 사겠다고 하자 당구 내기가 끝났다고 말해요","다른 사람을 좋아한다고 하자 만화 결말이 슬프다고 경고해요"],"answer":3,"explain":"Loyal answer; sad-ending warning."}},"asg-manjjit-6":{"detail":{"q":"What do the storyboard notes explain?","options":["날짜와 시간을 골라 장면을 재연하는 세계 이동 방법이에요","반려동물 소리를 모아 말을 해석하는 앱 방법이에요","구급상자로 다친 손을 치료하는 방법이에요","저장실에 사람을 가두고 다음 날 여는 방법이에요"],"answer":0,"explain":"Two steps, 경고 cut off."},"inference":{"q":"Why does 인아 lock 남욱 in?","options":["마음을 얻을 수 있어서 다음 날 선녀 집에 가게 할 수 있어요","마음을 얻을 수는 없어도 그날 선녀 집에 가는 것은 막을 수 있어요","앱 아이디어를 완성해서 조 프로젝트를 살릴 수 있어요","다친 손을 치료해서 드라마 같은 장면을 만들 수 있어요"],"answer":1,"explain":"Jealous control, release tomorrow."}},"asg-manjjit-7":{"detail":{"q":"What exact 경고 do storyboard notes give?","options":["현실 캐릭터는 돌아가지 않으면 말라 죽어요","일주일 안에 선녀까지 전부 잊어요","오래 있으면 자정에 그림이 돼요","사랑하면 만화 밖에 갇혀요"],"answer":0,"explain":"경고 explains acting days numbered."},"inference":{"q":"Why does watch detail matter beyond gift itself?","options":["예준이 줘서 시계를 좋아하게 됐다는 뜻이에요","싫어하는 시계를 차는 것은 남욱이 중요하다는 뜻이에요","민정이 빌려줘서 사진 옷차림이라는 뜻이에요","인아가 억지로 차게 해서 증명이라는 뜻이에요"],"answer":1,"explain":"예준 notices 시계 because wearing one unlike her."}},"asg-manjjit-8":{"detail":{"q":"Why does 선녀 become 대역 on set that day?","options":["마틸다가 한 시간쯤 오지 않아서 대역이 필요했어요.","예준과 함께 드라마에 나오는 대회에서 이겼어요.","예준이 선녀 말고 다른 사람과 연기하기 싫어했어요.","민정이 카메라 앞으로 밀어서 자원하게 했어요."],"answer":0,"explain":"As 대역 she must remove 시계 so not reflect sun."},"inference":{"q":"Why confession scene feels real to watchers?","options":["장면 중에 반지를 주고 학교에서 계속 차라고 했어요.","선녀만 아는 개인적인 이야기를 말했어요.","대본을 완전히 잊고 모두 웃는 농담을 했어요.","대본에 없는 진짜 눈물과 무릎 꿇기를 했어요."],"answer":1,"explain":"Birthday, audition call, dating rumour turn acting into real 고백."}},"asg-manjjit-9":{"detail":{"q":"What exact conditions govern 남욱's return?","options":["7월 2일 밤 9시 정각, 정확한 대사, 실수하면 다시 못 돌아가요","7월 2일 자정 정각, 졸업 사진, 실수하면 다시 해 봐요","그의 생일 밤 9시 정각, 소원 목록 완성, 실수하면 머물러요","선녀의 생일 밤 9시 정각, 같은 시계, 실수하면 돌아가요"],"answer":0,"explain":"민정 drills his four words; precision is everything for this 이별."},"inference":{"q":"What kind of 소원 fill his real list?","options":["민정이 9시를 위해 연습시키는 정확한 대사 소원이에요","큰 소원이 아니라 선녀와 하는 평범한 일이에요","더 잘 알기 전의 큰 소원이에요","선녀가 더하지 말라고 경고하는 비현실적인 소원이에요"],"answer":1,"explain":"The grand 소원 were from ignorance; everyday life with 선녀 is the real list."}},"asg-manjjit-10":{"detail":{"q":"What exact date and time does 민정 find in the comic?","options":["6월 7일 저녁 일곱 시, 두 번째 만화책이에요","7월 7일 아침 일곱 시, 안전하게 남을 치료법이에요","7월 7일 저녁 일곱 시, 돌아갈 다른 장면이에요","7월 17일 저녁 일곱 시, 선녀가 들어갈 방법이에요"],"answer":2,"explain":"민정 shows them the date and time in the book: he gets another try tomorrow, July 7 at 7pm."},"inference":{"q":"Why does 선녀 support a decision that could kill him?","options":["떠나는 걸 남는 것보다 더 후회하길 바라요","커피가 그를 영원히 안전하게 지킬 거라고 믿어요","그의 결정이고 떠나는 걸 더 후회할 거예요","민정이 7월 7일 장면은 실패할 수 없다고 했어요"],"answer":2,"explain":"He would regret leaving more; 선녀 supports whatever 결정, decision, he makes."}},"asg-didi-long-1":{"detail":{"q":"On what exact date were they filming this episode?","options":["8월 20일, 시원한 계곡 그늘 속이에요","8월 20일, 한여름 더위 속이에요","7월 20일, 장마 전이에요","9월 20일, 폭염 뒤예요"],"answer":1,"explain":"정태웅 says today, 20 August, filming, very hot.","chunk":4},"inference":{"q":"Why does 디디 find summer nights so lively?","options":["해가 지고 시원해지면 사람들이 나와요","해가 진 뒤 모기가 매일 물지 않아요","밤에 선크림이 다 씻겨요","계곡이 바다보다 시원해져요"],"answer":0,"explain":"After sunset cooler; walk, run, exercise, outdoor tables. 근거: 해가 지고 시원해지면 사람들이 나와요","chunk":4}},"asg-didi-long-2":{"detail":{"q":"How many people can attend the September meetup, and how chosen?","options":["스물네 명이 추첨으로 뽑혀요","사실은 스무 명이 추첨으로 뽑혀요","서른 명이 추첨으로 뽑혀요","마흔 명이 추첨으로 뽑혀요"],"answer":0,"explain":"Only 24 people can be drawn to attend the free meetup. 호불호, 순살 and 물리다 are the key words here.","chunk":4},"inference":{"q":"Why freeze 엽기떡볶이 instead of just ordering less?","options":["가게가 절반을 내일 찾도록 둬요","사실은 밥과 섞어 차갑게 먹는 것이 더 맛있어요","한 양이 많아 얼린 것을 며칠 뒤 데워 먹어요","소스 없이 주문하면 더 오래 가요"],"answer":2,"explain":"Put some in portion containers in the freezer and microwave it days later. 호불호, 순살 and 물리다 are the key words here.","chunk":4}},"asg-didi-long-3":{"detail":{"q":"What sleep score two nights earlier?","options":["이틀 전 밤 수면 점수가 백 점이었어요","이틀 전 밤 수면 점수가 아흔 점이었어요","촬영 전날 밤 수면 점수가 백 점이었어요","아픈 주 수면 점수가 백 점이었어요"],"answer":0,"explain":"100 two nights before filming.","chunk":4},"inference":{"q":"Why giving screen-time password away works?","options":["비밀번호를 알아서 잠긴 앱을 언제든 열 수 있어요","본인이 모르는 비밀번호라 잠긴 앱을 열 수 없어요","신뢰하는 사람이 휴대폰을 책상에 두어 열 수 없어요","빨간 조명이 화면 시간을 자동으로 줄여 줘요"],"answer":1,"explain":"Trusted person sets unknown password.","chunk":4}},"asg-didi-long-4":{"detail":{"q":"How many times do visitors bow before the portrait?","options":["한 번 절하고 가족에게 다시 인사해요","세 번 절하고 식사를 먹으러 가요","두 번 절하고 가족에게 다시 인사해요","절하지 않고 상주에게만 인사해요"],"answer":2,"explain":"Bow twice, greet 상주 again.","chunk":3},"inference":{"q":"Why does a set funeral procedure help?","options":["슬퍼하는 가족이 결정할 일을 늘려 줘요","조문객이 식사를 결정하게 해 줘요","상주가 화환을 고르게 해 줘요","슬퍼하는 가족이 결정할 일을 줄여 줘요"],"answer":3,"explain":"Steps decided, share grief 3 days.","chunk":3}},"asg-didi-long-5":{"detail":{"q":"About how much per personal-training session, and minimum push?","options":["한 번에 육천 원쯤이고 열 번 등록하라고 해요","한 번에 육십만 원쯤이고 한 번만 하라고 해요","한 번에 육만 원쯤이고 열 번은 육십만 원쯤이에요","한 번에 만 오천 원쯤이고 세 번 하라고 해요"],"answer":2,"explain":"Paid about 60,000/session, at least ten, roughly 600,000 — evidence: 한 번에 육만 원쯤이고 열 번은 육십만 원쯤이에요","chunk":3},"inference":{"q":"Why prefer shortest membership despite cheaper long deals?","options":["긴 회원권은 기구가 더 나쁘기 때문이에요","짧은 회원권은 항상 공짜 운동이 있어요","헬스장이 이제 짧은 회원권만 팔기 때문이에요","환불이 어려워서 안 쓴 달이 기부한 돈이 돼요"],"answer":3,"explain":"Long cheaper/month but hard refund; travelling/quitting wastes — evidence: 환불이 어려워서 안 쓴 달이 기부한 돈이 돼요","chunk":3}},"asg-didi-long-6":{"detail":{"q":"Where are Myanmar restaurants clustered, per guest?","options":["제주 항구 근처에 가게와 과자도 함께 있어요.","서울 홍대 근처에 가게와 과자도 함께 있어요.","인천 부평 근처에 가게와 과자도 함께 있어요.","부산 역 근처에 가게와 과자도 함께 있어요."],"answer":2,"explain":"부평 area in 인천, with Myanmar restaurants, a convenience store and snacks.","chunk":3},"inference":{"q":"Why record herself practising pronunciation alone?","options":["선생님이 연습 뒤에 녹음을 채점할 수 있어요.","채널에 녹음을 올려서 시청자에게 보여 줄 수 있어요.","녹음 없이는 소리 내어 읽을 수 없어요.","말할 때 못 듣는 실수를 다시 들으면 알 수 있어요."],"answer":3,"explain":"Cannot hear own errors speaking; recording makes audible.","chunk":3}},"asg-didi-long-7":{"detail":{"q":"How long is his working holiday in total?","options":["1년인데, 1년 반이 남은 상태예요","2년인데, 그는 한국에 막 도착한 상태예요","2년인데, 그는 5개월 반이 지난 상태예요","5개월 반인데, 2년이 남은 상태예요"],"answer":2,"explain":"His working holiday is two years; about five and a half months in, roughly a year and a half remains. Korean evidence: '2년인데, 그는 5개월 반이 지난 상태예요'","chunk":3},"inference":{"q":"How did he mainly practise speaking before moving?","options":["영어 자막 없이 한국어 자막만 보며 혼자 봤어요","캐나다에서 운전하며 한국어 콘텐츠를 들었어요","워킹 홀리데이로 혼자 살며 매일 한국어를 썼어요","한국 사람들과 언어 앱과 디스코드 서버를 썼어요"],"answer":3,"explain":"A language-exchange app and a Discord server where Koreans and foreigners chatted and watched dramas together. Korean evidence: '한국 사람들과 언어 앱과 디스코드 서버를 썼어요'","chunk":3}},"asg-didi-long-8":{"detail":{"q":"About how many affiliates sit under Samsung Electronics alone?","options":["그 아래에 계열사가 열다섯 개 정도 있어요","그 아래에 계열사가 쉰 개 정도 있어요","그 아래에 계열사가 거의 150개 있어요","그 아래에 계열사가 천 개 넘게 있어요"],"answer":2,"explain":"Samsung Electronics alone has close to 150 affiliates under it, on top of the wider group.","chunk":2},"inference":{"q":"Why were these groups traditionally run by family members?","options":["그때 가족이 월급 없이 일했어요","그때 한국 법이 외부인 고용을 금지했어요","불안한 때 창업자가 가족을 가장 믿었어요","그때 대학교에서 훈련받은 관리자가 없었어요"],"answer":2,"explain":"When the economy and companies were unstable, founders relied on people they could trust, family, and that structure stuck.","chunk":2}},"asg-didi-long-9":{"detail":{"q":"Which two exact years does she name as 병오년?","options":["1966년과 2016년, 50년 차이예요","1956년과 2026년, 70년 차이예요","1966년만, 올해는 아니에요","1966년과 2026년, 60년 차이예요"],"answer":3,"explain":"1966 and 2026 both 병오년.","chunk":3,"at":1757},"inference":{"q":"Why give example of writing letter in blue pen?","options":["파란 편지가 문지방으로 운을 나가게 해요","프랑스 빵 예가 파란 펜 불운을 보여 줘요","미신을 알면 깊이 믿지 않고 다르게 고를 수 있어요","파란 펜이 빨간 펜 미신이 과학적임을 보여 줘요"],"answer":2,"explain":"Pick blue instead of red, without deeply believing. 근거: 미신을 알면 깊이 믿지 않고 다르게 고를 수 있어요","chunk":3,"at":1830}},"asg-didi-long-10":{"detail":{"q":"In which months was her friend told she has a man's energy?","options":["일월과 사월, 팔월, 십이월이에요","삼월과 오월, 구월, 십일월이에요","이월과 오월, 칠월, 시월이에요","이월과 삼월, 유월, 시월이에요"],"answer":3,"explain":"February, March, June and October; go out a lot in those months. 사주, 궁합 and 대운 are the key words here.","chunk":3,"at":1581},"inference":{"q":"Why go despite not really believing in fortune-telling?","options":["얼굴을 보는 관상이 먼저 그녀를 믿게 했어요","두 친구와 고민을 가지고 제대로 처음 보러 가요","2026년 유월 기운 때문에 빨리 예약해야 했어요","해외 시청자가 웹사이트를 시험해 보라고 했어요"],"answer":1,"explain":"She goes with two friends to have her 사주 read properly for the first time, despite not really believing.","chunk":3,"at":1770}},"asg-didi-long-11":{"detail":{"q":"How many subscribers podcast channel on page?","options":["페이지에는 삼만 명쯤이라고 나왔어요","페이지에는 14만 명쯤이라고 나왔어요","페이지에는 13만 2천 명쯤이라고 나왔어요","페이지에는 132만 명쯤이라고 나왔어요"],"answer":2,"explain":"13.2만 명, now 140,000 noted.","chunk":1,"at":652},"inference":{"q":"Why had she not registered own page?","options":["구독자가 삼만 명보다 적어서 등록할 수 없었어요","누구나 편집할 수 없어서 직접 등록할 수 없었어요","한국 구독자가 이미 등록해서 필요가 없었어요","유명해지고 싶어 하는 것 같아 조금 슬펐어요"],"answer":3,"explain":"Felt sad like wanting fame, stayed still.","chunk":1,"at":544}},"asg-didi-long-12":{"detail":{"q":"For how long did she join the 경기도 creator programme?","options":["2년 동안 참여했고 이번 달이 마지막이에요","1년 동안 참여했고 다음 달이 마지막이에요","2년 동안 참여했고 지난달이 마지막이었어요","4년 동안 참여했고 이번 달이 처음이에요"],"answer":0,"explain":"경기도 1인 크리에이터 programme 2 years.","chunk":2,"at":1421},"inference":{"q":"Why does 제주도 feel like real travel even to Koreans?","options":["수도권과 가까워서 공항이 있기 때문이에요","땅과 바다와 음식과 사투리가 모두 다르기 때문이에요","산이 70%이고 바다가 세 쪽이기 때문이에요","음식이 맛있고 날씨가 따뜻하기 때문이에요"],"answer":1,"explain":"Island land, sea colour, food, dialect differ.","chunk":2,"at":1262}},"asg-didi-long-13":{"detail":{"q":"What exactly is added to 고추장 to make 초장?","options":["해산물과 먹는 새콤한 식초예요","고소한 향을 내는 참기름이에요","짠맛을 맞추는 간장이에요","단맛을 맞추는 설탕이에요"],"answer":0,"explain":"초장 is 고추장에 식초를 더한 것, with seafood.","chunk":2,"at":1264},"inference":{"q":"Why can 고추장 be eaten alone unlike 간장/된장?","options":["다른 콩 소스보다 훨씬 묽어요","맵고 달아서 짜기만 한 것이 아니에요","콩이 전혀 들어 있지 않아요","해산물 찍어 먹는 용도로만 만들어요"],"answer":1,"explain":"간장/된장 strongly salty; 고추장 매콤하고 달콤하니까.","chunk":2,"at":1182}},"asg-didi-long-14":{"detail":{"q":"What did Didi order after recording, to eat with beer?","options":["차가운 맥주와 함께 먹을 꼬치구이 같은 것을 주문했어요.","차가운 콜라와 함께 먹을 튀긴 닭을 주문했어요.","차와 함께 먹을 떡을 주문했어요.","김치와 함께 먹을 국수를 주문했어요."],"answer":0,"explain":"Ordered 꼬치구이 같은 거 to eat with cold beer.","chunk":2,"at":1487},"inference":{"q":"Why only 'want alone' can hurt partner hearing it?","options":["앞으로 함께할 취미 시간이 없어져요.","지금 아무도 만나고 싶지 않다는 거절처럼 들릴 수 있어요.","그날 관계가 확실히 끝난다는 뜻이에요.","곧 만나고 싶다는 초대처럼 들릴 수 있어요."],"answer":1,"explain":"Can sound like 'I don't want to be with anyone right now'; phrasing matters.","chunk":2,"at":1206}},"asg-didi-long-15":{"detail":{"q":"Near the end, what does Didi joke she likes best?","options":["고기나 과일 선물 세트보다 돈이에요","한우 세트나 과일보다 스팸이에요","만드는 것보다 먹는 것이 더 재미있는 송편이에요","명절에 기름에 지글지글하는 전이에요"],"answer":0,"explain":"After meat and fruit, she says 저는 돈이 제일 좋아요.","chunk":4,"at":2227},"inference":{"q":"Why is being a conversation partner the best gift?","options":["같이 송편을 만드는 것이 먹는 것보다 재미있어요","지금 함께 보내는 시간이 나중의 후회를 막아요","지금 선물 세트가 설날 모임의 다툼을 막아요","지금 명절 돈이 가족과 먼 부모님을 도와요"],"answer":1,"explain":"Talking and spending time together now means you will not regret it later. Korean evidence: '지금 함께 보내는 시간이 나중의 후회를 막아요'","chunk":4,"at":2026}},"asg-didi-long-16":{"detail":{"q":"In 세종대왕's quoted words, how fast can a clever person learn 한글?","options":["그해가 끝나기 전이에요","열흘 정도 안이에요","한 달 동안 공부한 뒤예요","그날 아침이 끝나기 전이에요"],"answer":3,"explain":"똑똑한 사람이면 아침이 다 가기 전까지 다 배울 수 있고 — a clever person can learn it before the morning ends; slower learners within ten days.","chunk":3,"at":1513},"inference":{"q":"Why did 한글날 finally settle on October 9?","options":["기록에 세종대왕 생일이었어요","첫 사전이 나온 날이었어요","음력 9월 초라는 기록을 양력으로 바꿨어요","첫 가갸날 축하 날짜랑 맞았어요"],"answer":2,"explain":"A record placed the creation in early ninth lunar month; the tenth day of that month converts to October 9.","chunk":3,"at":1411}},"asg-didi-long-17":{"detail":{"q":"How long does she usually spend eating and talking?","options":["약 한 시간, 어디서도 더 길지 않아요","약 한 시간, 좋은 곳에서는 두 시간이에요","약 두 시간, 좋은 곳에서는 세 시간이에요","약 30분, 그 뒤 항상 카페예요"],"answer":1,"explain":"Leaves after hour, talks up to two nice atmosphere; longer cafe. 근거: 약 한 시간, 좋은 곳에서는 두 시간이에요","chunk":4,"at":1830},"inference":{"q":"Why suggest spoon instead of lifting bowl?","options":["한국 그릇은 들기 어렵고 숟가락이 쉽게 닿아요","일본 그릇은 어렵고 한국 그릇은 들기 쉬워요","나눠 먹는 침이 그릇을 들면 국을 상하게 해요","앞접시가 그릇 들기를 항상 필요 없게 해요"],"answer":0,"explain":"Korean bowls awkward unlike Japanese; lean spoon easier. 근거: 한국 그릇은 들기 어렵고 숟가락이 쉽게 닿아요","chunk":4,"at":1943}},"asg-didi-long-18":{"detail":{"q":"What does she want to do for her parents now she drives?","options":["곧 자기 차 같은 새 차를 사 드리고 싶어요","매일 길 안내 앱 사용법을 가르치고 싶어요","필요할 때 부모님을 태워 드리고 싶어요","매주말 여행에 데려가고 싶어요"],"answer":2,"explain":"Her parents drove her around for years; she wants to drive them when they need it. 중고차, 보험 and 무사고 are the key words here.","chunk":3,"at":1900},"inference":{"q":"Why buy through an app instead of negotiating at a dealer?","options":["비대면 쇼핑을 좋아했고 다음 날 집으로 배달됐어요","한국을 떠나는 친구가 앱으로 팔았어요","아버지와 간 경매가 다음 날 끝났어요","사실은 경기도 대리점에 2021년 중고 세단이 없었어요"],"answer":0,"explain":"She filtered cars on an app, preferred 비대면 shopping, car delivered to her home car park the next day.","chunk":3,"at":1830}},"asg-didi-long-19":{"detail":{"q":"What ask someone do after talking ghosts?","options":["귀신이 도망가게 어깨를 털어 달라고 해요","귀신이 오게 어깨를 두드려 달라고 해요","거울을 보며 눈을 마주쳐 달라고 해요","이름을 빨갛게 써 달라고 해요"],"answer":0,"explain":"Brush shoulders make ghost flee.","chunk":2,"at":1245},"inference":{"q":"Why stories worth knowing?","options":["한국 병원에서 방 번호를 고를 때 도움이 돼요","한국 친구와 이야기할 때 공통 지식처럼 도움이 돼요","엘리베이터에서 열세 번째 모습을 찾을 때 도움이 돼요","선풍기를 켜고 문 닫고 잘 때 도움이 돼요"],"answer":1,"explain":"Common knowledge helps talk Korean friends.","chunk":2,"at":1100}},"asg-didi-long-20":{"detail":{"q":"How long can filming one 인간극장 story take?","options":["하루, 길면 이틀이나 사흘까지 촬영해요","일 년, 길면 이 년이나 삼 년까지 촬영해요","한 달, 길면 두 달이나 세 달까지 촬영해요","한 시간, 길면 두 시간이나 세 시간까지 촬영해요"],"answer":2,"explain":"한 달, 두 달, 세 달 close documentary.","chunk":3,"at":1450},"inference":{"q":"Why do these shows help beyond Korean study?","options":["사투리만 연습할 수 있고 다른 곳에서는 쓸모가 없어요","음식 코너만 보여 주고 자막이 전혀 없어요","한 가족만 보여 주고 방송 스타일은 숨겨요","방송 스타일을 보여 주고 유명한 프로그램은 패러디가 많아요"],"answer":3,"explain":"Cute captions 어떡하지, parodies.","chunk":3,"at":1720}},"asg-didi-long-21":{"detail":{"q":"In quiz, which item did neither buy recently?","options":["악력기는 나오지 않았고 화장대와 백팩은 나왔어요","화장대는 나오지 않았고 악력기와 백팩은 나왔어요","백팩은 나오지 않았고 악력기와 화장대는 나왔어요","카메라는 나오지 않았고 악력기와 화장대는 나왔어요"],"answer":2,"explain":"Choices 1번 악력기, 2번 화장대, 3번 백팩; backpack did not.","chunk":4,"at":2240},"inference":{"q":"Why settle winter as next episode topic?","options":["겨울옷 쇼핑을 자세히 묻는 사람이 있어서예요","디디가 다시 이사해서 집들이 생각이 필요해서예요","끝말잇기 뒤 쇼핑 이야기가 떨어져서예요","12월에는 크리스마스와 송년회가 있기 때문이에요"],"answer":3,"explain":"December 크리스마스/송년회; how spend winter, tips.","chunk":4,"at":2550}},"asg-didi-long-22":{"detail":{"q":"Driver announcement crossing 마곡대교 compares passengers to…","options":["어둠 속에서 열차를 안전하게 이끄는 신호예요.","맑은 밤 다리 위에 나타나는 별이에요.","한강 양쪽을 달리는 자동차들의 불빛이에요.","강 건너 높은 건물의 켜진 창문이에요."],"answer":2,"explain":"수많은 자동차들의 불빛 along 한강; passengers always shining like lights.","chunk":3,"at":1820},"inference":{"q":"Why announcement moves people at day's end?","options":["일한 뒤 모두에게 집까지 무료 승차를 약속해요.","승객이 갈아탈 수 있는 모든 역을 말해요.","열차를 늘 깨끗하고 조용하게 해 줘서 감사해요.","자기는 몰라도 다른 사람은 그 빛을 느껴요."],"answer":3,"explain":"멀리서 보는 사람은 우리의 빛을 느껴도 정작 우리는 모르고 있다.","chunk":3,"at":1845}},"asg-kookie-1":{"detail":{"q":"What does she do between the shower and the lotion?","options":["머리를 빗고 얼굴에 로션을 발라요","요거트를 먹고 핸드폰 메시지를 보내요","화장하고 하루 옷을 입어요","세수를 다시 하고 이를 닦아요"],"answer":0,"explain":"샤워를 해요, 머리를 빗어요, 로션을 얼굴에 발라요.","optionsEn":["She combs her hair and puts lotion on her face","She eats yogurt and sends a message on her phone","She puts on makeup and gets dressed for the day","She washes her face again and brushes her teeth"]},"inference":{"q":"Why does she end by asking viewers about their mornings?","options":["모든 단어를 이해했는지 확인하려고 해요","더 좋은 아침 습관을 따라 하고 싶어요","자기 습관이 매일 바뀌기 때문이에요","댓글에 남긴 습관을 비교하려고 해요"],"answer":3,"explain":"여러분은 아침에 뭘 해요? 댓글로 남겨주세요 — she invites their routines in comments.","optionsEn":["She wants to check whether they understood every word","She wants to copy a better morning routine from them","It is because her own routine changes every day","She wants to compare the routines left in the comments"]}},"asg-kookie-2":{"detail":{"q":"Which food does she NOT list as being in the store?","options":["과자와 물이 물건 중에 있어요","라면과 삼각김밥이 선반에 있어요","빵, 햄버거, 샌드위치가 있어요","컵에 든 떡볶이가 있어요"],"answer":3,"explain":"She lists 라면, 삼각김밥, 빵, 햄버거랑 샌드위치, 과자, 물 — no 떡볶이.","optionsEn":["Snacks and water are among the items there","Ramen and 삼각김밥 are on the shelves there","There are bread, hamburgers, and sandwiches there","There is 떡볶이 served in a cup among the items"]},"inference":{"q":"Why does 'close to home' complete her explanation?","options":["집에 밥이 다시 필요 없다는 뜻이기 때문이에요","카페인 두통의 이유를 설명하기 때문이에요","그래서 편해요와 바로 이어지기 때문이에요","음식이 항상 신선하다는 증거이기 때문이에요"],"answer":2,"explain":"집이랑 가까워요. 그래서 편해요.","optionsEn":["Because it means she never needs rice at home again","Because it explains the reason for her caffeine headache","Because it leads straight into 그래서 편해요 right after it","Because it proves the food there is always fresh"]}},"asg-kookie-3":{"detail":{"q":"Which two things does she say there are a lot of, before ice cream?","options":["입구 근처에 빵도 많고 우유도 많아요","아이들을 위한 장난감과 게임이 많아요","계산대 옆에 책과 잡지가 많아요","과자도 많고 음료수도 많아요"],"answer":3,"explain":"과자가 많아요. 음료수도 많아요. 아이스크림이 많아요.","optionsEn":["There is lots of bread and milk near the entrance","There are lots of toys and games for children","There are lots of books and magazines by the checkout","There are lots of snacks and lots of drinks too"]},"inference":{"q":"Why is chocolate saved for last in her basket order?","options":["초코 냉동실이 문에서 제일 멀기 때문이에요","초코 맛을 제일 좋아하는 맛이기 때문이에요","마지막까지 초코를 거의 잊었기 때문이에요","초코는 친구를 위한 것이라 나중에 넣었기 때문이에요"],"answer":1,"explain":"초코 맛을 제일 좋아해요 — the favourite comes last in 고구마 → 녹차 → 귤 → 딸기 → 초코.","optionsEn":["Because the chocolate freezer is farthest from the door","Because chocolate is the flavour she likes the most","Because she almost forgot the chocolate until the end","Because the chocolate was for a friend, added later"]}},"asg-kookie-4":{"detail":{"q":"Exact bathroom-item sequence she shows?","options":["수건과 칫솔과 바디 워시와 샴푸 순서예요","샴푸와 수건과 칫솔과 바디 워시 순서예요","칫솔과 수건과 샴푸와 바디 워시 순서예요","칫솔과 샴푸와 수건과 바디 워시 순서예요"],"answer":2,"explain":"칫솔로 이를 닦아요; 수건으로 닦아요; 샴푸로 머리를 감아요; 바디 워시로 씻어요.","optionsEn":["수건, 칫솔, 바디 워시, 샴푸, in that order","샴푸, 수건, 칫솔, 바디 워시, in that order","칫솔, 수건, 샴푸, 바디 워시, in that order","칫솔, 샴푸, 수건, 바디 워시, in that order"]},"inference":{"q":"Why do eye mask and earplugs belong here?","options":["다른 물건처럼 여행 중 수영을 돕는 물건이에요","샴푸와 수건과 함께 쓰는 욕실 물건이에요","우산과 우비와 함께 쓰는 비 물건이에요","다른 물건처럼 여행 중 잠을 돕는 물건이에요"],"answer":3,"explain":"여행을 가요, 그래서 물건을 사요; 안대 and 귀마개.","optionsEn":["Like the others, they help with swimming while travelling","They are bathroom things used with shampoo and towels","They are rain things used with umbrellas and raincoats","Like the others, they help with sleeping while travelling"]}},"asg-kookie-5":{"detail":{"q":"How many mice are there, exactly?","options":["책상 위에 마우스가 두 개 있어요","책상 위에 마우스가 한 개 있어요","책상 위에 마우스가 세 개 있어요","마우스는 없고 빛나는 키보드만 있어요"],"answer":0,"explain":"마우스가 두 개 있어요.","optionsEn":["There are two mice on the desk in front of her","There is one mouse on the desk in front of her","There are three mice on the desk in front of her","There is no mouse, only a glowing keyboard there"]},"inference":{"q":"Why does a gaming place sell this food?","options":["게임을 떠나서 다른 곳에서 먹어야 해요","자리로 주문해서 게임하면서 먹을 수 있어요","음식은 일하는 직원들만 먹을 수 있어요","게이머들이 경기 사이에 햄버거를 만들어요"],"answer":1,"explain":"음식을 주문해요 at the computer while gaming.","optionsEn":["Players must leave their game and eat somewhere else","Players can order to their seat and eat while gaming","Only the staff working there can eat the food","Gamers make hamburgers themselves between their matches there"]}},"asg-kookie-6":{"detail":{"q":"What exact MBTI and personality word pair does she give?","options":["밝은 성격이고 MBTI는 ENFP예요","조용한 성격이고 MBTI는 INFJ예요","진지한 성격이고 MBTI는 ESTJ예요","차분한 성격이고 MBTI는 ISFP예요"],"answer":0,"explain":"밝은 성격이에요. 제 MBTI는 ENFP예요.","optionsEn":["She has a bright personality, and her MBTI is ENFP","She has a quiet personality, and her MBTI is INFJ","She has a serious personality, and her MBTI is ESTJ","She has a calm personality, and her MBTI is ISFP"]},"inference":{"q":"Why does 저는 글을 잘 써요 follow naturally?","options":["매일 밤 자기 전에 일기를 쓰기 때문이에요","한국어 글쓰기를 전공해서 잘 쓰기 때문이에요","친구들이 편지를 써 달라고 하기 때문이에요","외국 학교에서 영어 글쓰기를 공부했기 때문이에요"],"answer":1,"explain":"한국어로 글을 쓰는 걸 전공했어요. 저는 글을 잘 써요.","optionsEn":["Because she writes a diary every night before bed","Because she majored in Korean writing and writes well","Because her friends ask her to write letters for them","Because she studied English writing at a school abroad"]}},"asg-kookie-7":{"detail":{"q":"What goes into 비빔밥, exactly as listed?","options":["야채, 고기, 쌀, 계란이 모두 들어가요.","국수, 계란, 햄, 치즈가 모두 들어가요.","밥, 김, 참치, 마요네즈가 모두 들어가요.","두부, 버섯, 시금치, 참깨가 모두 들어가요."],"answer":0,"explain":"야채, 고기, 쌀, 계란 다 들어가요.","optionsEn":["야채, meat, rice, and egg all go into it","Noodles, egg, ham, and cheese all go into it","밥, seaweed, tuna, and mayonnaise all go into it","Tofu, mushrooms, spinach, and sesame all go into it"]},"inference":{"q":"Why does 고추장 change 야채 for her?","options":["고추장이 야채를 숨겨서 보이지 않게 만들어요.","고추장 맛 때문에 싫어하던 야채가 맛있게 느껴져요.","고추장이 음식을 차갑고 시원하게 만들어요.","고추장이 야채를 익혀서 아주 부드럽게 만들어요."],"answer":1,"explain":"고추장이 맛있어서, 야채가 맛있게 느껴져요.","optionsEn":["고추장 hides the 야채 so that she cannot see it","The 고추장 flavour makes 야채 she disliked taste good","고추장 makes the food taste cold and refreshing instead","고추장 cooks the 야채 and makes it very soft"]}},"asg-kookie-8":{"detail":{"q":"What was inside 붕어빵 before custard appeared?","options":["원래 속은 팥이 들어 있었어요","원래 속은 슈크림이 들어 있었어요","빵 안에 따뜻한 국물을 부었어요","물고기 빵 안에 설탕과 계피가 있었어요"],"answer":0,"explain":"원래 붕어빵에는 팥이 있어요. 갑자기 슈크림이 나왔어요.","optionsEn":["The original filling inside it was 팥, red bean","The original filling inside it was custard cream","Warm broth was poured inside the fish-shaped bread","Sugar and cinnamon were inside the fish-shaped bread"]},"inference":{"q":"Why stress 미리 얘기한 거 아니에요 after shouting?","options":["그 순간까지 겨울 음식으로 의견이 달랐어요","정말로 미리 정하지 않고 같이 골랐어요","보는 사람을 놀라게 하려고 외치기를 정했어요","한 사람이 다른 사람의 대답을 빨리 따라 했어요"],"answer":1,"explain":"진짜 동시에 말한 거예요. 미리 얘기한 거 아니에요.","optionsEn":["Until that moment, they disagreed about winter food choices","They really chose together without deciding in advance first","They planned the shout to surprise the people watching","One person quickly copied the other person's answer instead"]}},"asg-jaerim-5":{"detail":{"q":"Exactly how much 간장 소스 and 소금 go into the soup?","options":["간장 소스 두 숟갈과 소금을 많이 넣어요","간장 소스 한 숟갈과 소금을 조금 넣어요","간장 소스를 조금과 소금 한 숟갈을 넣어요","간장 소스와 소금을 넣지 않고 끓여요"],"optionsEn":["Two spoonfuls of soy sauce and lots of salt","One spoonful of soy sauce and a little salt","A little soy sauce and one spoonful of salt","No soy sauce or salt goes in before boiling"],"answer":1,"explain":"간장 소스를 한 숟갈 넣고, 소금을 조금 넣어요."},"inference":{"q":"Why does this meal fit her self-care day?","options":["비싸고 유명한 식당 음식을 사 왔기 때문이에요","운동 뒤에 단 음식만 많이 먹기 때문이에요","채소를 찌고 직접 만들어 건강한 한 끼이기 때문이에요","밥을 먹지 않고 국만 마시기 때문이에요"],"optionsEn":["She bought expensive food from a famous restaurant","She eats only lots of sweet food after exercising","She steams vegetables and cooks a healthy meal herself","She skips rice and only drinks the soup instead"],"answer":2,"explain":"간단하지만 맛있고 건강한 한 끼예요, and she makes it herself."}},"asg-jaerim-6":{"detail":{"q":"What exactly is gold on the diary she likes?","options":["다이어리 표지 전체가 금색이에요","다이어리 안의 줄이 금색이에요","다이어리와 같이 쓰는 펜이 금색이에요","다이어리 옆면이 금색이에요"],"optionsEn":["The whole diary cover is gold in colour","The lines inside the diary are gold","The pen used with the diary is gold","The side edges of the diary are gold"],"answer":3,"explain":"옆면은 금색이에요. 디자인이 고급스러워요."},"inference":{"q":"Why is a Monday-to-Sunday layout useful for 2027?","options":["한 주의 계획을 한곳에 적어 볼 수 있기 때문이에요","주말에만 다이어리를 쓸 수 있기 때문이에요","달력을 따로 사지 않아도 되기 때문이에요","연필과 펜을 같이 보관할 수 있기 때문이에요"],"optionsEn":["A whole week's plans can be written in one place","The diary can only be used on the weekend days","There is no need to buy a separate calendar","Pencils and pens can be stored together inside"],"answer":0,"explain":"월요일부터 일요일까지 일주일 계획을 쓸 수 있어요."}},"asg-jaerim-7":{"detail":{"q":"How big does she say the tombs are?","options":["무덤이 정말 작다고 말해요","무덤이 정말 크다고 말해요","무덤이 언덕보다 낮다고 말해요","무덤 크기를 말하지 않아요"],"optionsEn":["She says the tombs are really small","She says the tombs are really big","She says the tombs are lower than hills","She does not mention the tomb size"],"answer":1,"explain":"무덤이 정말 커요."},"inference":{"q":"Why is 대릉원 surprising at first sight?","options":["큰 언덕처럼 보이지만 왕과 왕족의 무덤이기 때문이에요","작은 가게처럼 보이지만 큰 시장이기 때문이에요","공연장처럼 보이지만 식당이기 때문이에요","바다처럼 보이지만 강이기 때문이에요"],"optionsEn":["They look like big hills but are royal tombs","It looks like a small shop but is a big market","It looks like a theatre but is a restaurant","It looks like the sea but is really a river"],"answer":0,"explain":"대릉원에는 커다란 언덕들이 있어요. 그런데 이건 그냥 언덕이 아니에요. 무덤이에요."}},"asg-sol-1":{"detail":{"answer":1,"explain":"제 사무실에는 큰 책상, 스탠딩 책상이랑 그리고 책장, 책장이 있으면 좋겠어요 — 옆에 소파, 미니 소파도 있으면 편안할 것 같아요.","options":["큰 침대랑 옷장이랑 거울이 있어요","큰 책상이랑 책장이랑 소파가 있어요","큰 식탁이랑 의자랑 냉장고가 있어요","큰 욕조랑 세탁기랑 건조기가 있어요"],"optionsEn":["A big bed, a wardrobe and a mirror","A big desk, a bookshelf and a sofa","A big dining table, chairs and a fridge","A big bathtub, a washing machine and a dryer"],"q":"Which set of things does she want in her first-floor office?"},"inference":{"answer":2,"explain":"제가 돈이 많다면, 돈이 많으면 — then wish after wish: 2층 집이나 3층 집이면 좋겠어요, 부엌이 크면 좋겠어요, 큰 창문이 있으면 좋겠어요. It is imagined, not owned.","options":["이미 큰 집을 사서 곧 이사해요","지금 집이 마음에 들어서 안 바꿔요","꿈꾸는 집이지만 돈이 많이 필요해요","친구 집을 소개하면서 설명하고 있어요"],"optionsEn":["She has already bought a big house and will move soon","She likes her current home, so she will not change it","It is a dream home, but it would need a lot of money","She is introducing and explaining a friend's house"],"q":"What can you infer from how often she says 돈이 많다면 and 있으면 좋겠어요?"}},"asg-sol-2":{"detail":{"q":"What water activity does Sol want to try later?","options":["서핑을 처음 배우고 싶어요","스쿠버 다이빙을 하고 싶어요","수영을 그만두고 싶어요","스노클링을 그만두고 싶어요"],"optionsEn":["She wants to learn surfing for the first time.","She wants to do scuba diving.","She wants to stop swimming.","She wants to stop snorkelling."],"answer":1,"explain":"She says \"나중에는 다이빙, 스쿠버 다이빙도 하고 싶어요\". She has already surfed and she loves snorkelling."},"inference":{"q":"What can you infer about Sol and learning new things?","options":["새로운 것을 배우는 걸 아주 싫어해요","운동만 하고 다른 취미는 전혀 안 해요","새로운 것을 배우는 데 관심이 많아요","악기는 다시 배우고 싶지 않다고 해요"],"optionsEn":["She really dislikes learning new things.","She only exercises and has no other hobbies at all.","She is very interested in learning new things.","She says she does not want to learn an instrument again."],"answer":2,"explain":"She says \"테니스 운동 배우고 싶어요\", baking is something she wants to learn too, and \"악기도 배워보고 싶어요\" and \"다시 배워보고 싶어요\" about guitar."}},"asg-sol-3":{"detail":{"q":"Which places does Sol name as all having air conditioning in summer?","options":["학교, 병원, 은행, 공원에 다 있어요","버스, 지하철, 카페, 식당에 다 있어요","호텔, 공항, 시장, 집에 다 있어요","서점, 극장, 박물관, 도서관에 다 있어요"],"optionsEn":["Schools, hospitals, banks and parks all have it","Buses, subways, cafes and restaurants all have it","Hotels, airports, markets and homes all have it","Bookshops, theatres, museums and libraries all have it"],"answer":1,"explain":"She lists 버스에도 있고 지하철에도 있고, 카페, 식당 — 어디에 가도 다 에어컨이 있어서, wherever you go there is air conditioning."},"inference":{"q":"Why does Sol stay at home and feel down when it rains?","options":["비 오는 걸 좋아하고 하늘이 맑으면 우울해져서요","눈 오는 걸 싫어하고 하늘이 맑으면 기분이 좋아서요","비 오는 걸 싫어하고 하늘이 흐리면 우울해져서요","바람 부는 걸 좋아하고 해가 강하면 기분이 좋아서요"],"optionsEn":["Because she likes rain and feels down when the sky is clear","Because she dislikes snow and feels good when the sky is clear","Because she dislikes rain and feels down when the sky is cloudy","Because she likes wind and feels good when the sun is strong"],"answer":2,"explain":"She says 선생님은 비 오는 거 너무 너무 싫어해서 비 오면 항상 집에 있어요, and when the sky is cloudy 조금 우울해지는 것 같아요 — she seems to feel a bit down."}},"asg-sol-4":{"detail":{"q":"What does the 만 in 헬스장에만 열심히 가고 있어요 tell you?","options":["요즘은 헬스장에만 열심히 가고 있어요","요즘은 헬스장에 한 번만 가고 운동을 그만해요","요즘은 헬스장 말고 다른 운동 장소에도 많이 가요","요즘은 헬스장에서 운동하지 않고 일을 해요"],"answer":0,"explain":"저는 요즘 헬스장에만 열심히 가고 있어요 — 만 = only: these days it is just the gym, diligently.","optionsEn":["Lately the gym is the only exercise place she goes to diligently","Lately she goes to the gym only once and then stops exercising","Lately she goes to many sports places as well as the gym","Lately she works at the gym instead of exercising there"]},"inference":{"q":"Why is she happy even though the weekend passes so quickly?","options":["주말을 평화롭고 여유롭게 보내고 있기 때문이에요","사람들을 많이 만나고 아주 바쁘게 보내기 때문이에요","일요일 밤 계획 때문에 월요일이 짧게 느껴지기 때문이에요","주말이 끝날 때까지 일본어를 공부하기 때문이에요"],"answer":0,"explain":"그래도 요즘 평화롭고 여유로운 주말을 보내고 있어서 행복해요 — still, she is happy because her weekends are peaceful and relaxed.","optionsEn":["Because she spends it peacefully and in a relaxed way","Because she meets many people and stays very busy","Because Sunday night planning makes Monday feel short","Because she studies Japanese until the weekend ends"]}},"asg-sol-5":{"detail":{"answer":2,"explain":"웨이트 운동을 일주일에 4번 하고, 유산소 운동은 매일매일 하려고 해요. 러닝머신은 보통 40분, 근력운동은 보통 50분 정도라서 헬스장에서 1시간 반 정도 운동합니다.","options":["근력운동은 매일 하고 유산소도 매일 해요","근력운동은 네 번 하고 유산소도 네 번 해요","근력운동은 네 번 하고 유산소는 매일 해요","근력운동은 매일 하고 유산소는 네 번 해요"],"optionsEn":["She does strength training every day and cardio every day too","She does strength training four times and cardio four times too","She does strength training four times and cardio every day","She does strength training every day and cardio four times"],"q":"How often does she do strength training and cardio each week?"},"inference":{"answer":0,"explain":"아침에 헬스장에 가면 사람이 적어서 혼자 편하게 운동을 합니다. 샤워도 노래를 들으면서 오래 하고, 따뜻한 물 안에 가만히 서 있는 게 좋다고 해요.","options":["사람이 적고 조용한 시간을 편하게 느껴요","사람이 많고 시끄러운 시간을 편하게 느껴요","친구들과 함께 운동하는 시간을 더 좋아해요","아침보다 밤에 혼자 있는 시간을 더 좋아해요"],"optionsEn":["She feels comfortable when it is quiet with few people around","She feels comfortable when it is noisy with many people around","She prefers exercising together with friends","She prefers being alone at night rather than in the morning"],"q":"What can you infer about the kind of time Sol seems to enjoy?"}},"asg-sol-6":{"detail":{"answer":2,"explain":"이렇게 지하철에 서서 가는데 저는 서서 잘 수도 있습니다 — 이거 제 슈퍼 파워예요. 저는 아무 때서나 잘 수 있어서요.","options":["서서 책을 빨리 읽을 수 있어요","서서 노래를 크게 부를 수 있어요","서서 잠을 잘 수 있어요","서서 운동을 오래 할 수 있어요"],"optionsEn":["She can read a book quickly standing up","She can sing loudly standing up","She can sleep standing up","She can exercise for a long time standing up"],"q":"What does Sol call her 'super power' on the subway?"},"inference":{"answer":3,"explain":"걸어서 40분, 여름에는 자전거도 타고 갔어요 — 거리가 너무 멀지 않으면 이렇게 걸어가는 것도 좋은 것 같아요. She felt healthier, unlike the two-hour intern commute.","options":["회사가 커서 아침밥을 공짜로 줬어요","지하철이 빨라서 앉아서 갈 수 있었어요","일이 쉬워서 집에서 일할 수 있었어요","거리가 가까워서 걷거나 자전거를 탈 수 있었어요"],"optionsEn":["The company was big and gave free breakfast","The subway was fast, so she could sit down","The work was easy, so she could work from home","It was close enough to walk or cycle"],"q":"What can you infer about why Sol liked the later job's commute more?"}},"asg-sol-7":{"detail":{"q":"Which exact details make up the chocolate frappuccino order?","options":["초콜릿 칩 더 추가하고 휘핑크림은 빼고 덜 달게 해요","초콜릿 칩 빼고 휘핑크림 더 올리고 더 달게 해요","초콜릿 칩 더 추가하고 휘핑크림도 더 올리고 덜 달게 해요","초콜릿 칩 빼고 휘핑크림도 빼고 시럽 반만 넣어요"],"optionsEn":["Extra chocolate chips, no whipped cream, and less sweet","No chocolate chips, extra whipped cream, and sweeter","Extra chocolate chips, extra whipped cream, and less sweet","No chocolate chips, no whipped cream, and half the syrup"],"answer":0,"explain":"초콜릿 프라푸치노에 초콜릿 칩 더 추가하고 휘핑크림은 빼고 덜 달게 해주세요."},"inference":{"q":"Why does Sol tell you to answer 없습니다 to the membership question?","options":["멤버십이 있으면 할인이 안 되기 때문이에요","여러분은 아마 멤버십이 없을 것 같기 때문이에요","직원들이 멤버십 대답을 듣기 정말 싫어하기 때문이에요","멤버십은 카페에서만 쓸 수 있기 때문이에요"],"optionsEn":["Because having a membership stops you getting a discount","Because you probably do not have a membership","Because staff do not like hearing the membership answer","Because a membership can only be used at a café"],"answer":1,"explain":"She says 아마 여러분은 없을 것 같아서 — you probably do not have one, so 없습니다 is the ready-made answer."},"asg-jaerim-8":{"detail":{"q":"Which exact order-and-bill pairing is correct?","options":["연잎주먹밥과 버섯 주먹밥, 14,000원이에요","연잎주먹밥과 김치 주먹밥, 12,000원이에요","버섯 주먹밥과 참치 주먹밥, 16,000원이에요","김치 주먹밥과 치즈 주먹밥, 18,000원이에요"],"optionsEn":["Lotus-leaf and mushroom rice balls, 14,000 won","Lotus-leaf and kimchi rice balls, 12,000 won","Mushroom and tuna rice balls, 16,000 won","Kimchi and cheese rice balls, 18,000 won"],"answer":0,"explain":"연잎주먹밥이랑 버섯 주먹밥, and the bill is 14,000원."},"inference":{"q":"What does her lunch tell you about this meal?","options":["간단한 간식이라 금방 끝났어요","밥과 반찬, 샐러드까지 제대로 먹었어요","음식이 맛없어서 조금만 먹었어요","혼자라서 아무것도 주문하지 않았어요"],"optionsEn":["It was a simple snack, over very quickly","She ate properly: rice, sides and salad too","The food was bad, so she ate only a little","She was alone, so she ordered nothing at all"],"answer":1,"explain":"밥이랑 반찬을 먹고 샐러드도 먹어요 — a full lunch, not a snack."}},"asg-jaerim-9":{"detail":{"q":"Which exact pairing matches the store stop?","options":["물 사러 들렀고, 물은 원 플러스 원이에요","지도 사러 들렀고, 차는 두 개에 세 개예요","물 사러 들렀고, 차는 원 플러스 원이에요","밥 사러 들렀고, 차는 반값으로 싸졌어요"],"optionsEn":["Stopped for water; the water was buy-one-get-one","Stopped for a map; the tea was two-for-three","Stopped for water; the tea was buy-one-get-one","Stopped for food; the tea was half price then"],"answer":2,"explain":"물을 사러 편의점에 들러요, and the tea is 원 플러스 원."},"inference":{"q":"Why buy water before the climb, not after?","options":["편의점 물이 산보다 훨씬 비싸요","엄마가 물을 마시지 않기 때문이에요","계단을 오르면 물이 필요 없어져요","정상에서는 물을 살 수 없을지도 몰라요"],"optionsEn":["Store water costs much more than on the hill","It is because her mom does not drink water","Climbing stairs makes water unnecessary after","There may be nowhere to buy water at the top"],"answer":3,"explain":"She buys water on the way up and takes a water break during the climb."}},"asg-kookie-9":{"detail":{"q":"Which exact sequence matches the segment?","options":["공항 도착, 여권 보여 주기, 배고픔 순서예요","배고픔, 공항 도착, 여권 보여 주기 순서예요","여권 보여 주기, 배고픔, 공항 도착 순서예요","공항 도착, 배고픔, 여권 보여 주기 순서예요"],"optionsEn":["Arrive at airport, show passport, then hungry","Hungry first, arrive at airport, show passport","Show passport, hungry, then arrive at airport","Arrive at airport, hungry, then show passport"],"answer":0,"explain":"공항에 도착했어요, 여권이에요, then 배고파요 — in that order."},"inference":{"q":"Why does she look for a restaurant inside the airport?","options":["친구가 식당에서 기다리고 있기 때문이에요","비행기를 타기 전에 밥을 먹고 싶어요","식당에서 여권을 다시 받고 싶어요","공항 식당에서 일하고 싶기 때문이에요"],"optionsEn":["It is because a friend is waiting there","She wants to eat before getting on the plane","She wants to get her passport back there","It is because she wants to work there"],"answer":1,"explain":"배고파요, 한국 음식이 먹고 싶어요 — she wants to eat Korean food."}},"asg-kookie-10":{"detail":{"q":"Which exact pairing matches her ramen?","options":["참깨 맛을 골랐고, 소금을 뿌렸어요","치즈 맛을 골랐고, 스프를 뿌렸어요","참깨 맛을 골랐고, 스프를 뿌렸어요","매운맛을 골랐고, 고추를 뿌렸어요"],"optionsEn":["She chose sesame flavour and sprinkled salt","She chose cheese flavour and sprinkled seasoning","She chose sesame flavour and sprinkled seasoning","She chose spicy flavour and sprinkled chilli"],"answer":2,"explain":"참깨 맛 라면을 좋아해요, 스프 뿌려요."},"inference":{"q":"What kind of shop is this, from what she does herself?","options":["라면을 집으로 배달해 주는 가게예요","라면을 만드는 법을 가르치는 학원이에요","직원이 요리해 주는 비싼 식당이에요","직접 고르고 계산하는 셀프 가게예요"],"optionsEn":["A shop that delivers ramen to your home","A school that teaches how to make ramen","An expensive restaurant where staff cook for you","A self-service shop: choose and pay yourself"],"answer":3,"explain":"She chooses from many ramen, 계산해요 herself, and sprinkles the 스프 in."}},"asg-mina-15":{"detail":{"q":"Which exact pairing matches her outing?","options":["햄 스페셜 토스트와 반반 팝콘을 먹었어요","치즈 토스트와 카라멜 팝콘만 먹었어요","햄 스페셜 토스트와 치즈 팝콘만 먹었어요","계란 토스트와 반반 팝콘을 먹었어요"],"optionsEn":["Ham special toast and half-and-half popcorn","Cheese toast and only caramel popcorn there","Ham special toast and only cheese popcorn","Egg toast and half-and-half popcorn there"],"answer":0,"explain":"햄 스페셜 토스트, then 카라멜 맛이랑 치즈 맛이랑 반반 popcorn."},"inference":{"q":"Why could she go straight to paying for the ticket?","options":["표를 현장에서 새로 골랐기 때문이에요","표를 미리 예매해 뒀기 때문이에요","영화관이 비어서 표가 필요 없었어요","친구가 표를 대신 사 줬기 때문이에요"],"optionsEn":["Because she chose a new ticket at the cinema","Because she had booked the ticket in advance","Because the cinema was empty, no ticket needed","Because a friend had bought the ticket for her"],"answer":1,"explain":"저는 미리 예매를 하고 왔어요 — booked in advance, so only payment remained."}},"asg-mina-16":{"detail":{"q":"Which exact ingredient list does she give?","options":["감자, 당근, 양파 같은 재료예요","김치, 고추, 마늘 같은 재료예요","소고기, 새우, 두부 같은 재료예요","돼지고기, 닭고기, 햄 같은 재료예요"],"optionsEn":["Ingredients like potato, carrot and onion","Ingredients like kimchi, chilli and garlic","Ingredients like beef, shrimp and tofu","Ingredients like pork, chicken and ham"],"answer":2,"explain":"소고기나 새우, 두부 같은 재료가 들어가요."},"inference":{"q":"How did the birthday tradition most likely begin?","options":["아기가 좋아해서 생일마다 먹기 시작했어요","케이크가 비싸서 대신 국을 먹기 시작했어요","겨울에 따뜻해서 생일 음식이 됐어요","엄마가 회복하려고 먹던 음식이 생일 음식이 됐어요"],"optionsEn":["Babies liked it, so people ate it on birthdays","Cake was expensive, so soup replaced it then","It was warm in winter, so it became birthday food","Food mothers ate to recover became birthday food"],"answer":3,"explain":"엄마가 아기를 낳고 나서 미역국을 먹었어요; 그래서 생일에는 미역국을 먹는 전통이 생겼어요."}}}};
function genItems(a){
 if(!genCache.has(a.id))genCache.set(a.id,{h:hearItem(a),t:tfItem(a)});
 return genCache.get(a.id);
}

/* ---------- scored items (5 comprehension + 3 vocab + which-heard +
   true/false + 2 build = 12; pass 8/12). New turns sit after vocabCheck,
   before build. Generator fallback: a null gen simply omits that turn
   (total drops, passNeed scales) — never a broken question. ---------- */
function scoredItems(a){
 const out=[];
 (a.questions||[]).forEach((q,i)=>out.push({key:"q"+i,kind:"q",index:i,q}));
 (a.vocabCheck||[]).forEach((q,i)=>out.push({key:"v"+i,kind:"v",index:i,q}));
 const gen=genItems(a);
 if(gen.h)out.push({key:"h0",kind:"h",index:0,gen:gen.h,
  q:{q:"Which line was actually in the segment?",options:[gen.h.correct,gen.h.distractor],answer:0,
     explain:"In the segment: "+gen.h.correct+(gen.h.en?" — "+gen.h.en:"")}});
 if(gen.t)out.push({key:"t0",kind:"t",index:0,gen:gen.t,
  q:{q:gen.t.question,options:gen.t.correctionOptions,optionsEn:gen.t.correctionOptionsEn,answer:0,explain:gen.t.explain}});
 const better=__KSB_BETTER[a.id];
 if(a.section==="long"){
  /* Long-form: no Detail trivia. Two Inference why/how items instead:
     the authored inference, plus an explanation-fit inference built from
     the detail moment (same scene evidence, reasoning not recall).
     Distractors are other explanations from this assignment, chosen for
     closest length so the correct option is not a length cue. */
  if(better&&better.inference)out.push({key:"i0",kind:"i",index:0,q:better.inference});
  if(better&&better.detail&&better.detail.explain){
   const correct=better.detail.explain;
   const peers=(window.__KSB_ASSIGNMENTS||[]).filter(x=>x.section==="long"&&(x.sub===a.sub||x.track===a.track));
   const pool=peers.flatMap(x=>[...(x.questions||[]),...(x.vocabCheck||[])]).map(q=>q.explain).filter(x=>x&&x!==correct);
   pool.sort((x,y)=>Math.abs(x.length-correct.length)-Math.abs(y.length-correct.length));
   let ds=pool.slice(0,3);
   if(ds.length===3&&!ds.some(x=>x.length>=correct.length)){
    const longer=pool.find(x=>x.length>=correct.length&&!ds.includes(x));
    if(longer)ds[2]=longer;
   }
   if(ds.length===3){
    const opts=[correct,...ds];
    const rot=[...a.id].reduce((n,c)=>n+c.charCodeAt(0),0)%4;
    const rotated=opts.slice(rot).concat(opts.slice(0,rot));
    out.push({key:"i1",kind:"i",index:1,q:{q:"Which explanation best fits why / how this moment happened? "+better.detail.q,
     options:rotated,answer:rotated.indexOf(correct),explain:correct}});
   }
  }
 }else{
  if(better&&better.detail)out.push({key:"x0",kind:"x",index:0,q:better.detail});
  if(better&&better.inference)out.push({key:"i0",kind:"i",index:0,q:better.inference});
 }
 (a.dictation||[]).forEach((d,i)=>out.push({key:"b"+i,kind:"b",index:i,q:d})); /* build-the-sentence, source lines formerly dictation */
 if(a.section==="long"&&out.some(x=>x.q&&x.q.chunk!=null)){
  const nc=Math.max(2,Math.min(6,Math.round(Math.max(60,(a.end||0)-(a.start||0))/480)));
  out.forEach((x,xi)=>{if(x.q&&x.q.chunk==null)x.q=Object.assign({},x.q,{chunk:Math.min(nc-1,Math.floor(xi*nc/out.length))})});
  out.sort((x,y)=>(x.q.chunk-y.q.chunk));
 }
 return out;
}

/* ---------- view state ---------- */
let view={name:"home"};           /* home | run | itemReview */
let run=null;                      /* current assignment run */
let player=null,playerTimer=null,apiPromise=null,loopMode="off",loop10Win=null,loopSeekAt=0,rate=1; /* loopMode: off|seg|10s */
let rec={stream:null,mr:null,chunks:[],url:null,timer:null};

function root(){return $id("assignmentsRoot")}
function online(){return navigator.onLine!==false}
window.addEventListener("online",()=>{if(view.name==="home"&&window.__screen==="assignments")render()});
window.addEventListener("offline",()=>{stopPlayer();if(root()&&window.__screen==="assignments")render()});

function creditLine(){
 const chans=[];DATA.forEach(a=>{if(!chans.some(c=>c.handle===a.handle))chans.push(a)});
 return `<p class="asg-credit">Listening assignments built around short segments from `+
  chans.map(a=>`<a href="${E(chanUrl(a))}" target="_blank" rel="noopener">${E(a.channel)}</a>`).join(", ")+
  `. The videos are on YouTube and belong to their creators — go and subscribe. Questions and explanations are written for 오늘의 문장. Opening this section loads video thumbnails from YouTube; the videos themselves load only when you tap.</p>`;
}
function stepsBar(cur,mode){
 const steps=mode==="review"
  ?[["intro","Review"],["quiz","Questions"],["build","Build"],["shadow","Shadow"],["result","Result"]]
  :[["intro","Intro"],["vocab","Words"],["watch1","Watch 1"],["watch2","Watch 2"],["quiz","Questions"],["build","Build"],["shadow","Shadow"],["result","Result"]];
 const ci=steps.findIndex(s=>s[0]===cur);
 return `<div class="asg-steps">${steps.map((s,i)=>
  `<span class="${i===ci?"on":i<ci?"done":""}">${E(s[1])}</span>`).join("")}</div>`;
}

/* ---------- home / ladder ---------- */
function render(){
 const r=root();if(!r)return;
 try{if(window.__ksbB1)window.__ksbB1.check()}catch(e){}
 S(); /* anchor weekly due dates on first open */
 if(view.name==="run"&&run)return renderRun();
 if(view.name==="itemReview")return renderItemReview();
 renderHome();
}
function renderHome(){
 stopPlayer();stopRec();
 const s=S(),done=DATA.filter(a=>passed(a.id)).length;
 const dueItems=s.review.filter(r=>r.due<=Date.now()&&byId(r.assignmentId)&&!b1Locked(byId(r.assignmentId)));
 let h=`<div class="asg-wrap asg-home"><div class="card asg-hero"><span class="eyebrow">Listening 과제</span>
  <h2>Watch a little. Prove you heard it.</h2>
  <p>Short YouTube segments plus Long-form chapters — 14 scored turns each (13 where which-heard is unavailable). Pass 10/14 to unlock the next in its series — each series unlocks separately.</p>
  <div class="asg-meta"><span>${DATA.filter(a=>passed(a.id)&&!b1Locked(a)).length}/${DATA.filter(a=>!b1Locked(a)).length} passed${DATA.some(a=>b1Locked(a))?` · 🔒 ${DATA.filter(a=>b1Locked(a)).length} more at B1`:""}</span></div></div>`;
 if(!online()){
  h+=`<div class="card asg-offline" style="margin-top:18px"><div class="big">📡</div>
   <h2>This section only works online</h2>
   <p>The videos stream from YouTube, so Listening 과제 needs an internet connection. Cached audio and the rest of 오늘의 문장 still work offline; new audio needs a connection. Come back when you're connected — your place is saved.</p></div></div>`;
  root().innerHTML=h;return;
 }
 if(!DATA.length){
  h+=`<div class="card" style="margin-top:18px"><p>No assignments loaded yet.</p></div></div>`;
  root().innerHTML=h;return;
 }
 if(dueItems.length){
  h+=`<div class="card" style="margin-top:18px"><span class="eyebrow">Mistake review</span>
   <h2>${dueItems.length} item${dueItems.length>1?"s":""} to redo</h2>
   <div class="asg-actions"><button class="btn primary" data-asg-itemreview type="button">Review now</button></div></div>`;
 }
 const isLong=a=>a.section==="long";
 const nA2=DATA.filter(a=>!isLong(a)&&(cefrOf(a)==="A2"||cefrOf(a)==="A2+")).length;
 const nA1=DATA.filter(a=>!isLong(a)&&cefrOf(a)==="A1 Review").length;
 const nB1f=DATA.filter(a=>!isLong(a)&&cefrOf(a)==="B1 stretch").length;
 const nLong=DATA.filter(isLong).length;
 h+=`<div class="asg-filters" role="group" aria-label="Filter assignments by level">`+
  [["all","All open "+DATA.filter(a=>!b1Locked(a)).length],["a1","A1 Review "+nA1],["a2","A2 short "+nA2],...((window.__ksbB1&&window.__ksbB1.unlocked())?[["b1","B1 "+nB1f]]:[["b1locked","🔒 B1 "+DATA.filter(a=>b1Locked(a)).length+" ("+DATA.filter(a=>b1Locked(a)&&!isLong(a)).length+" short + "+DATA.filter(a=>b1Locked(a)&&isLong(a)).length+" long)"]]),["long","Long-form open "+DATA.filter(a=>isLong(a)&&!b1Locked(a)).length]]
  .map(f=>`<button class="asg-chip${asgFilter===f[0]?" on":""}" data-asg-filter="${f[0]}" type="button" ${f[0]==="b1locked"?"disabled title=\"Unlocks with the B1 Entry Test\"":""} aria-pressed="${asgFilter===f[0]}">${f[1]}</button>`).join("")+`</div>`;
  const vis=a=>!b1Locked(a)&&(asgFilter==="all"||(asgFilter==="long"?isLong(a):!isLong(a)&&(asgFilter==="a1"?cefrOf(a)==="A1 Review":asgFilter==="a2"?(cefrOf(a)==="A2"||cefrOf(a)==="A2+"):cefrOf(a)==="B1 stretch")));
  const isDone=a=>passed(a.id)&&!item(a.id).draft&&!reviewDue(a.id); /* draft/review stay prominent */
  const cardHTML=(a,i)=>{
   const st=item(a.id),un=unlocked(i),pd=passed(a.id),b1l=b1Locked(a);
   const best=st.best!=null?"best "+st.best+"/"+(st.bestTotal||10):"Passed";
   const nxt=un&&!pd&&!st.draft;
   const status=b1l?`<span class="asg-status is-b1">🔒 B1</span>`
      +(pd?`<span class="asg-status is-pass">· ✓ ${best}</span>`:"")
      +(st.draft?`<span class="asg-status is-prog">· ◐ In progress · saved</span>`:"")
    :st.draft?`<span class="asg-status is-prog">◐ In progress</span>`
      +(pd?`<span class="asg-status is-pass">· ✓ ${best}</span>`:"")
    :pd?`<span class="asg-status is-pass">✓ ${best}</span>`
      +(reviewDue(a.id)?`<span class="asg-status is-review">· ↻ Review</span>`:"")
    :`<span class="asg-status ${nxt?"is-next":"is-lock"}">${nxt?"● Start here":"○ Locked"}</span>`;
   /* due/overdue/review dates intentionally not shown (grid lane) */
   const thumb=/^[A-Za-z0-9_-]{11}$/.test(a.videoId||"")
    ?`<img src="https://i.ytimg.com/vi/${encodeURIComponent(a.videoId)}/mqdefault.jpg" alt="" aria-hidden="true" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false" onerror="if(!this.dataset.r){this.dataset.r=1;this.src=this.src.replace('mqdefault','hqdefault')}else this.remove()">`:"";
   return `<button class="asg-row asg-card${pd?" done":""}${b1l?" b1locked":""}${nxt?" next":""}${st.draft?" inprog":""}" data-asg-open="${E(a.id)}" type="button" ${un?"":"disabled"}${b1l?` aria-label="${E(a.title)} — 🔒 Unlocks at B1: ${E(b1Remaining())}${pd?"; already passed, replay unlocks too":""}"`:""}>
    <span class="asg-thumb" aria-hidden="true">${thumb}<span class="asg-num">${a.track==="a1review"?"R"+(DATA.filter(x=>x.track==="a1review").indexOf(a)+1):a.section==="long"?"L"+(DATA.filter(x=>x.section==="long"&&x.sub===a.sub).indexOf(a)+1):i+1}</span>${b1l?`<span class="asg-thumb-lock">🔒</span>`:""}</span>
    <span class="asg-main"><span class="asg-title"><b>${E(a.title)}</b>${cefrBadge(a)}</span>
    <small class="asg-sub"><span class="asg-chan">${E(a.channel)}</span><span>· ${fmtSeg(a)}</span>${status}</small></span></button>`;
  };
  const secHTML=(key,title,sub,note,groups)=>{
   const all=groups.flatMap(g=>g.items).filter(({a})=>vis(a));
   if(!all.length)return "";
   const done=all.filter(({a})=>isDone(a)),todo=all.length-done.length;
   let s=`<section class="asg-sec" data-asg-sec="${key}" aria-labelledby="asgSec-${key}">
    <div class="asg-sec-head"><h3 id="asgSec-${key}">${title}</h3><p class="asg-sec-sub">${sub}</p>
    <span class="asg-sec-count">${todo?todo+" to do":"✓ all passed"}</span></div>${note}`;
   groups.forEach(g=>{
    const items=g.items.filter(({a})=>vis(a)&&!isDone(a));
    if(!items.length)return;
    if(g.head)s+=`<div class="eyebrow asg-subhead">${g.head}</div>`;
    s+=`<div class="asg-list">${items.map(({a,i})=>cardHTML(a,i)).join("")}</div>`;
   });
   if(done.length){
    const open=!!asgDoneOpen[key];
    s+=`<button class="asg-done-toggle" data-asg-done="${key}" type="button" aria-expanded="${open}" aria-controls="asgDone-${key}">✓ Completed (${done.length})<span class="asg-chev" aria-hidden="true">▸</span></button>
     <div class="asg-list asg-done-list" id="asgDone-${key}"${open?"":" hidden"}>${done.map(({a,i})=>cardHTML(a,i)).join("")}</div>`;
   }
   return s+`</section>`;
  };
  const indexed=DATA.map((a,i)=>({a,i}));
  const nA2p=DATA.filter(a=>cefrOf(a)==="A2+").length;
  const nB1=DATA.filter(a=>a.section!=="long"&&cefrOf(a)==="B1 stretch").length;
  const anyB1Locked=DATA.some(a=>b1Locked(a));
  h+=secHTML("a1","A1 Review",
   `${nA1} assignments · below A2 — review what you learned, aim for a perfect score`,"",
   [{items:indexed.filter(({a})=>!isLong(a)&&cefrOf(a)==="A1 Review")}]);
  h+=secHTML("a2","A2",
   `${DATA.filter(a=>!isLong(a)&&cefrOf(a)==="A2").length} A2 · ${DATA.filter(a=>!isLong(a)&&cefrOf(a)==="A2+").length} A2+ — A2+ is above A2; every card keeps its own badge`,"",
   [{items:indexed.filter(({a})=>!isLong(a)&&(cefrOf(a)==="A2"||cefrOf(a)==="A2+"))}]);
  h+=secHTML("b1","B1 stretch",
   `${nB1} assignments · native speed`,
   "",
   [{items:indexed.filter(({a})=>!isLong(a)&&cefrOf(a)==="B1 stretch"&&!/^asg-(news|drama)-/.test(a.id))},
    {head:"뉴스 과제 · KBS News",items:indexed.filter(({a})=>/^asg-news-/.test(a.id))},
    {head:"드라마 과제 · Taxi Driver S1",items:indexed.filter(({a})=>a.drama)}]);
  if(asgFilter==="all"||asgFilter==="long"){
   h+=`<section class="asg-sec" data-asg-sec="long"><div class="asg-sec-head"><h3>Long-form</h3><p class="asg-sec-sub">~10-minute videos, watch in chapters · Korean subtitles first · no due dates</p><span class="asg-sec-count">${DATA.filter(a=>isLong(a)&&!b1Locked(a)).length} assignments${DATA.some(a=>isLong(a)&&b1Locked(a))?` · 🔒 ${DATA.filter(a=>isLong(a)&&b1Locked(a)).length} B1`:""}</span></div></section>`;
      {const items=indexed.filter(({a})=>isLong(a)&&a.sub==="breeze");if(items.length)h+=secHTML("long-breeze","Breeze Korean · vlogs",items.filter(({a})=>!b1Locked(a)).length+" assignments · long-form vlogs · A2 · manual Korean captions","",[{items}]);}
   {const items=indexed.filter(({a})=>isLong(a)&&a.sub==="girl17-s1");if(items.length)h+=secHTML("long-girl17-s1","소녀의 세계 S1 · web drama",items.filter(({a})=>!b1Locked(a)).length+" assignments · A2+ · full season · burned Korean subtitles + manual English CC (no manual Korean CC)","",[{items}]);}
   {const items=indexed.filter(({a})=>isLong(a)&&a.sub==="ateen-s1");if(items.length)h+=secHTML("long-ateen-s1","에이틴 S1 · web drama",items.filter(({a})=>!b1Locked(a)).length+" assignments · A2+ · full season","",[{items}]);}
   {const items=indexed.filter(({a})=>isLong(a)&&a.sub==="trap-s1");if(items.length)h+=secHTML("long-trap-s1","트랩 S1 · web drama",items.filter(({a})=>!b1Locked(a)).length+" assignments · B1 · full season · burned Korean subtitles + manual English CC","",[{items}]);}
   {const items=indexed.filter(({a})=>isLong(a)&&a.sub==="xx-s1");if(items.length)h+=secHTML("long-xx-s1","엑스엑스 S1 · web drama",items.filter(({a})=>!b1Locked(a)).length+" assignments · B1 · full season","",[{items}]);}
   {const items=indexed.filter(({a})=>isLong(a)&&a.sub==="like-s1");if(items.length)h+=secHTML("long-like-s1","라이크 S1 · web drama",items.filter(({a})=>!b1Locked(a)).length+" assignments · B1 · full season · burned Korean subtitles + manual English CC","",[{items}]);}
   {const items=indexed.filter(({a})=>isLong(a)&&a.sub==="manjjit-s1");if(items.length)h+=secHTML("long-manjjit-s1","만찢남녀 S1 · web drama",items.filter(({a})=>!b1Locked(a)).length+" assignments · B1 · full season · burned Korean subtitles + manual English CC","",[{items}]);}
   {const items=indexed.filter(({a})=>isLong(a)&&a.sub==="didi");if(items.length)h+=secHTML("long-didi","Didi's Korean Culture Podcast",items.filter(({a})=>!b1Locked(a)).length+" assignments · B1 · culture podcast · manual Korean captions · ~8-min chunks","",[{items}]);}
   h+=`<section class="asg-sec" data-asg-sec="long-drama"><div class="asg-sec-head"><h3>Web drama</h3><p class="asg-sec-sub">Each season separate · school-test chunks · Korean subtitles only, English never · score + understood %</p></div><p class="hint asg-locknote">Caption basis you picked: burned Korean subtitles in the picture + manual English CC. There is no manual Korean CC track on these dramas — that is disclosed on every card.</p></section>`;
  }
  h+=`${creditLine()}</div>`;
 root().innerHTML=h;
 root().querySelectorAll("[data-asg-open]").forEach(b=>b.onclick=()=>startRun(b.dataset.asgOpen));
 root().querySelectorAll("[data-asg-filter]").forEach(b=>b.onclick=()=>{asgFilter=b.dataset.asgFilter;renderHome()});
  root().querySelectorAll("[data-asg-done]").forEach(b=>b.onclick=()=>{
   const key=b.dataset.asgDone,list=$id("asgDone-"+key);
   const open=b.getAttribute("aria-expanded")!=="true";
   asgDoneOpen[key]=open;
   b.setAttribute("aria-expanded",String(open));
   if(list)list.hidden=!open;
   if(!open&&list&&list.contains(document.activeElement))b.focus({preventScroll:true});
  });
 const ir=root().querySelector("[data-asg-itemreview]");
 if(ir)ir.onclick=()=>{view={name:"itemReview"};renderItemReview()};
}

/* ---------- run lifecycle ---------- */
function startRun(id){
 const a=byId(id);if(!a||b1Locked(a))return;
 choiceOrders.clear();
 const mode=reviewDue(id)?"review":"normal";
 const draft=(item(id).draft&&item(id).draft.mode===mode)?item(id).draft:null;
 run={id,mode,step:draft?draft.step:(mode==="review"?"intro":"intro"),
      results:draft?draft.results||{}:{},redo:[],redoPos:draft?draft.redoPos||0:0,qi:0,bi:0,chunkIdx:draft?draft.chunkIdx||0:0,chunkPos:draft?draft.chunkPos||0:0,chunkWatched:draft?!!draft.chunkWatched:false,
      tries:draft?draft.tries||{}:{},watchedExternal:draft?!!draft.watchedExternal:false,selfPct:draft&&draft.selfPct!=null?draft.selfPct:null,shadowDone:false,watchedExternal:false,finished:false};
 /* dictation replaced by build: drop old d* results; draft saved on dictation resumes at build */
 Object.keys(run.results).forEach(k=>{if(/^d\d+$/.test(k))delete run.results[k]});
 Object.keys(run.tries).forEach(k=>{if(/^d\d+$/.test(k))delete run.tries[k]});
 const items=scoredItems(a);
 const qv=items.filter(x=>x.kind!=="b"),bv=items.filter(x=>x.kind==="b");
 const fq=qv.findIndex(x=>run.results[x.key]==null),fb=bv.findIndex(x=>run.results[x.key]==null);
 run.qi=fq<0?qv.length:fq;run.bi=fb<0?bv.length:fb;
 if(["quiz","build","redo","shadow"].includes(run.step)&&fq>=0&&run.step!=="quiz")run.step="quiz";
 if(run.step==="dict")run.step=run.bi<bv.length?"build":"redo";
 if(run.step==="quiz"&&run.qi>=qv.length)run.step="build";
 if(run.step==="build"&&run.bi>=bv.length){run.redo=items.filter(x=>run.results[x.key]===0);run.step=run.redo.length?"redo":"shadow"}
 if((run.step==="redo"||run.step==="shadow")&&run.bi<bv.length)run.step="build"; /* legacy draft predates build */
 /* answer-types migration: a draft saved before which-heard/true-false
    existed has no h0/t0 results — route it through the new turns before
    build/redo/shadow/finish, wherever it was saved. Answered turns keep
    their results; qi/bi already point at the first missing turn. */
 const missingQ=qv.some(x=>run.results[x.key]==null),missingB=bv.some(x=>run.results[x.key]==null);
 if(["build","redo","shadow","result"].includes(run.step)&&missingQ)run.step="quiz";
 else if(["redo","shadow","result"].includes(run.step)&&missingB)run.step="build";
 else if(run.step==="result")run.step="shadow";
 if(run.step==="redo"){run.redo=items.filter(x=>run.results[x.key]===0);run.redoPos=Math.min(run.redoPos||0,Math.max(0,run.redo.length-1))}
 view={name:"run"};persistDraft();renderRun();
}
function persistDraft(){
 if(!run||run.finished)return;
 const s=S();s.items[run.id]=Object.assign({},s.items[run.id],
  {draft:{mode:run.mode,step:run.step,results:run.results,redoPos:run.redoPos||0,tries:run.tries||{},chunkIdx:run.chunkIdx||0,chunkPos:run.chunkPos||0,chunkWatched:!!run.chunkWatched,watchedExternal:!!run.watchedExternal,selfPct:run.selfPct==null?null:run.selfPct,updatedAt:Date.now()}});
 save();
}
function clearDraft(id){
 const s=S();if(s.items[id]){delete s.items[id].draft;save()}
}
function goHome(){stopPlayer();stopRec();if(run&&run.chunkUnlockTimer)clearInterval(run.chunkUnlockTimer);run=null;view={name:"home"};renderHome()}
function renderRun(){
 const a=byId(run.id);if(!a||b1Locked(a))return goHome();
 stopPlayer();
 const step=run.step;
 if(step==="intro")return renderIntro(a);
 if(step==="vocab")return renderVocab(a);
 if(step==="chunkWatch")return renderChunkWatch(a);
 if(step==="chunkQuiz")return renderChunkQuiz(a);
 if(step==="watch1")return renderWatch(a,1);
 if(step==="watch2")return renderWatch(a,2);
 if(step==="quiz")return renderQuiz(a);
 if(step==="dict"||step==="build")return renderBuild(a);
 if(step==="redo")return renderRedo(a);
 if(step==="shadow")return renderShadow(a);
 if(step==="calibrate")return renderCalibrate(a);
 if(step==="result")return renderResult(a);
 run.step="intro";renderIntro(a);
}
function shell(a,inner){
 return `<div class="asg-wrap"><div class="card">
  <span class="eyebrow">Assignment ${idxOf(a.id)+1} · ${E(a.channel)}${run.mode==="review"?" · review":""}</span>
  <h2>${E(a.title)}</h2>${stepsBar(run.step==="redo"||run.step==="chunkQuiz"?"quiz":run.step==="chunkWatch"?"watch1":run.step==="calibrate"?"shadow":run.step,run.mode)}${inner}
  <div class="asg-actions"><button class="btn ghost" data-asg-home type="button">← All assignments</button></div>
 </div></div>`;
}
function wireHome(){const b=root().querySelector("[data-asg-home]");if(b)b.onclick=goHome}

function renderIntro(a){
 const i=idxOf(a.id),st=item(a.id);
 root().innerHTML=shell(a,`
  <div class="asg-meta"><span>${E(cefrNote(a))}</span></div>
  <p><a href="${E(chanUrl(a))}" target="_blank" rel="noopener"><b>${E(a.channel)}</b></a> · <a href="${E(watchUrl(a))}" target="_blank" rel="noopener">Open segment on YouTube ↗</a></p>
  ${a.watchTask?`<div class="asg-note"><b>Your mission:</b> ${E(a.watchTask)}</div>`:""}
  ${a.captionNote?`<p><small>${E(a.captionNote)}</small></p>`:""}
  ${run.mode==="review"?`<p>Re-check: questions, which-did-you-hear, true/false, building, shadowing. 10/14 keeps it passed.</p>`
   :a.section==="long"?`<p>School test: no pre-vocab, English subtitles never. Watch a chunk (~8 minutes to a scene end, Korean subtitles only), then answer mixed questions about that chunk. Wrong answers only count in your score — explanations at the end. No pass mark: score + understood %.</p>`
   :`<p>14 scored turns: 5 questions, 3 vocab, which-did-you-hear, true/false with correction, 1 detail check, 1 inference (why/how), 2 build-the-sentence. Pass 10/14 to unlock the next in its series.</p>`}
  ${st.best!=null?`<p class="asg-credit">Best so far: ${st.best}/${st.bestTotal||10}${st.bestTotal?"":" (from an earlier format)"}</p>`:""}
  <div class="asg-actions">
   ${run.mode==="review"?`<button class="btn" data-asg-rewatch type="button">▶ Rewatch segment</button>
   <button class="btn primary" data-asg-next type="button">Start review questions</button>`
   :`<button class="btn primary" data-asg-next type="button">${a.section==="long"?"Start chunk 1":"Start: "+(a.preVocab||[]).length+" words"}</button>`}
  </div>`);
 wireHome();
 root().querySelector("[data-asg-next]").onclick=()=>{
  run.step=run.mode==="review"?"quiz":a.section==="long"?"chunkWatch":"vocab";if(a.section==="long"){run.chunkIdx=0;run.chunkPos=0;run.chunkPhase=1}persistDraft();renderRun()};
 const rw=root().querySelector("[data-asg-rewatch]");
 if(rw)rw.onclick=()=>{run.step="watch2";run.returnTo="quiz";renderRun()};
}
function renderVocab(a){
 root().innerHTML=shell(a,`
  <p>These ${(a.preVocab||[]).length} words are in the segment. Tap a card to reveal the meaning, say each one out loud.</p>
  <div class="asg-vocab">${(a.preVocab||[]).map(v=>
   `<div class="asg-vcard" data-asg-vcard role="button" tabindex="0"><div class="ko" lang="ko">${E(v.ko)}</div>
    <div class="en blur">${E(v.en)}</div>${(window.__KSB_PREVOCAB_AUDIO&&window.__KSB_PREVOCAB_AUDIO[v.ko])||(window.KoreanAudio&&KoreanAudio.has&&KoreanAudio.has(v.ko))?`<button class="btn sm" data-asg-hear="${E(v.ko)}" type="button">▶ Hear</button>`:""}</div>`).join("")}</div>
  <div class="asg-actions"><button class="btn primary" data-asg-next type="button">Continue — watch 1 (gist)</button></div>`);
 wireHome();
 root().querySelectorAll("[data-asg-vcard]").forEach(c=>c.onclick=()=>{
  const en=c.querySelector(".en");if(en)en.classList.toggle("blur")});
 root().querySelectorAll("[data-asg-hear]").forEach(b=>b.onclick=e=>{e.stopPropagation();const ko=b.dataset.asgHear,src=window.__KSB_PREVOCAB_AUDIO&&window.__KSB_PREVOCAB_AUDIO[ko];
  if(src){const au=new Audio(src);if(window.__ksbApplyAudioSpeed)window.__ksbApplyAudioSpeed(au);au.play().catch(()=>{})}else if(window.KoreanAudio)KoreanAudio.playText(ko,.9,{})});
 root().querySelector("[data-asg-next]").onclick=()=>{run.step=a.section==="long"?"chunkWatch":"watch1";if(a.section==="long"){run.chunkIdx=0;run.chunkPos=0}persistDraft();renderRun()};
}

/* ---------- Long-form chunk rhythm: watch chunk (~4-5min) -> 4 questions -> next chunk ---------- */
function longChunks(a){
 const dur=Math.max(60,(a.end||0)-(a.start||0));
 const n=Math.max(2,Math.min(6,Math.round(dur/480))); /* ~8min chunks: 25min=3, 10-14min=2, 43min=5 */
 const chs=Array.isArray(a.chapters)&&a.chapters.length?a.chapters:null;
 const bounds=[a.start||0];
 for(let i=1;i<n;i++){
  let mark=(a.start||0)+dur*i/n;
  if(chs){ /* snap to nearest scene boundary near the ~8min mark */
   const cand=chs.flatMap(c=>[c.start,c.end]).filter(t=>t>(a.start||0)+120&&t<(a.end||0)-120);
   const near=cand.sort((x,y)=>Math.abs(x-mark)-Math.abs(y-mark))[0];
   if(near!=null&&Math.abs(near-mark)<=150)mark=near;
  }
  bounds.push(Math.floor(mark));
 }
 bounds.push(a.end||0);
 const out=[];
 for(let i=0;i<n;i++){
  const st=bounds[i],en=bounds[i+1];
  const titles=chs?chs.filter(c=>c.end>st&&c.start<en).map(c=>c.title):[];
  out.push({start:st,end:en,titles});
 }
 return out;
}
function chunkItems(a,ci){
 const items=scoredItems(a),n=longChunks(a).length;
 const per=Math.ceil(items.length/n);
 return items.slice(ci*per,(ci+1)*per);
}
function chunkScore(a,ci){
 const items=chunkItems(a,ci);
 const answered=items.filter(x=>run.results[x.key]!=null).length;
 const correct=items.filter(x=>run.results[x.key]===1).length;
 return {correct,answered,total:items.length};
}
function totalScore(a){
 const items=scoredItems(a);
 return {correct:items.filter(x=>run.results[x.key]===1).length,total:items.length,need:passNeed(items.length)};
}
function renderChunkWatch(a){
 const chunks=longChunks(a),ci=Math.min(run.chunkIdx||0,chunks.length-1),c=chunks[ci];
 const clone=Object.assign({},a,{start:c.start,end:c.end});
 const phase=1; if(run.chunkPhase===2){run.chunkPhase=1;run.chunkWatched=true;run.chunkPos=0;run.step="chunkQuiz";persistDraft();return renderChunkQuiz(a)}
 const mmss=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
 run.chunkEnd=c.end; /* keep chunkWatched on resume; new-chunk transitions reset it */
 root().innerHTML=shell(a,`
  <div class="asg-note"><b>Chunk ${ci+1}/${chunks.length} — watch (${mmss(c.start)}–${mmss(c.end)}).</b>
   Korean subtitles only — English never. Questions unlock after this watch. Replay is optional. No skipping ahead.
   ${c.titles.length?`<br>Scenes: ${c.titles.map(t=>E(t)).join(" · ")}`:""}
   <br><small>If subtitles aren't Korean, tap the player's CC/settings and pick Korean.</small></div>
  <div id="asgPlayerBox"></div>
  <div class="asg-controls"><span class="lbl">Speed</span>
   ${[0.5,0.75,1,1.25].map(r=>`<button class="asg-chip${rate===r?" on":""}" data-asg-rate="${r}" type="button">${r}×</button>`).join("")}
   <button class="asg-chip${loopMode==="seg"?" on":""}" id="asgLoop" type="button" aria-pressed="${loopMode==="seg"}">Loop chunk</button>
   <button class="asg-chip${loopMode==="10s"?" on":""}" id="asgLoop10" type="button" aria-pressed="${loopMode==="10s"}">Loop 10s</button>
   <button class="asg-chip" id="asgReplay" type="button">↺ Replay chunk</button>
   <span class="lbl" id="asgSegTime"></span></div>
  <div class="asg-actions">
   <a class="btn ghost" href="${E(watchUrl(clone))}" target="_blank" rel="noopener">Open on YouTube ↗</a>
   <button class="btn primary" id="asgWatchNext" type="button" disabled>🔒 Watch the chunk to unlock questions</button>
  </div>`);
 wireHome();mountPlayer(clone,1);
 root().querySelectorAll("[data-asg-rate]").forEach(b=>b.onclick=()=>{
  rate=parseFloat(b.dataset.asgRate);
  root().querySelectorAll("[data-asg-rate]").forEach(x=>x.classList.toggle("on",x===b));
  if(player&&player.setPlaybackRate)try{player.setPlaybackRate(rate)}catch(e){}
 });
 const paintLoop=()=>{const s=$id("asgLoop"),t10=$id("asgLoop10");
  if(s){s.classList.toggle("on",loopMode==="seg");s.setAttribute("aria-pressed",loopMode==="seg")}
  if(t10){t10.classList.toggle("on",loopMode==="10s");t10.setAttribute("aria-pressed",loopMode==="10s")}};
 $id("asgLoop").onclick=()=>{loopMode=loopMode==="seg"?"off":"seg";loop10Win=null;paintLoop()};
 $id("asgLoop10").onclick=()=>{loopMode=loopMode==="10s"?"off":"10s";loop10Win=null;paintLoop()};
 $id("asgReplay").onclick=()=>replaySeg(clone);
 $id("asgWatchNext").onclick=()=>{
  if(!run.chunkWatched&&!run.watchedExternal)return;
  stopPlayer();
  run.chunkIdx=ci;run.chunkPos=0;run.step="chunkQuiz"
  persistDraft();renderRun();
 };
 /* unlock check: player poll sets run.chunkWatched near chunk end; external checkbox also counts */
 if(run.chunkUnlockTimer)clearInterval(run.chunkUnlockTimer);
 run.chunkUnlockTimer=setInterval(()=>{
  if(!run||run.step!=="chunkWatch"){clearInterval(run.chunkUnlockTimer);return}
  if(run.chunkWatched||run.watchedExternal){
   const b=$id("asgWatchNext");
   if(b&&b.disabled){b.disabled=false;b.textContent="Watched — questions"}
   clearInterval(run.chunkUnlockTimer);
  }
 },400);
}
function renderChunkQuiz(a){
 const chunks=longChunks(a),ci=Math.min(run.chunkIdx||0,chunks.length-1);
 if(!run.chunkWatched&&!run.watchedExternal&&(run.chunkPos||0)===0&&chunkScore(a,ci).answered===0){
  run.step="chunkWatch";return renderRun();
 }
 const items=chunkItems(a,ci);
 if((run.chunkPos||0)>=items.length){
  if(ci+1<chunks.length){run.chunkIdx=ci+1;run.chunkPos=0;run.chunkPhase=1;run.chunkWatched=false;run.watchedExternal=false;run.step="chunkWatch"}
  else return afterScored(a);
  persistDraft();return renderRun();
 }
 const it=items[run.chunkPos||0],cs=chunkScore(a,ci),ts=totalScore(a);run.suppressFb=true;
 root().innerHTML=shell(a,`<p class="asg-meta"><span>Chunk ${ci+1}/${chunks.length} · question ${(run.chunkPos||0)+1}/${items.length} about this chunk</span><span>No score or explanations until the end</span></p>`+turnHTML(a,it,false));
 wireHome();
 wireTurn(a,it,()=>{run.chunkPos=(run.chunkPos||0)+1;persistDraft();renderRun()},false);
}

/* ---------- YouTube player (click-to-load; video loads only on tap; list thumbnails load on 과제 open) ---------- */
function loadAPI(){
 if(window.YT&&window.YT.Player)return Promise.resolve(true);
 if(apiPromise)return apiPromise;
 apiPromise=new Promise(res=>{
  const prev=window.onYouTubeIframeAPIReady;
  const to=setTimeout(()=>res(false),8000);
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(to);if(prev)try{prev()}catch(e){}res(true)};
  const sc=document.createElement("script");
  sc.src="https://www.youtube.com/iframe_api";sc.async=true;
  sc.onerror=()=>{clearTimeout(to);res(false)};
  document.head.appendChild(sc);
 });
 return apiPromise;
}
function stopPlayer(){
 if(playerTimer){clearInterval(playerTimer);playerTimer=null}
 if(player){try{player.destroy()}catch(e){}player=null}
 loop10Win=null;loopSeekAt=0; /* keep loopMode+rate: survives watch1->watch2 like loopSeg did */
}
function tryCaptionLang(lang){
 /* Undocumented + unreliable: captions module may not exist or may ignore
    the track. Best-effort only; UI text tells the user how to switch. */
 try{
  if(player&&player.loadModule)player.loadModule("captions");
  if(player&&player.setOption)player.setOption("captions","track",{languageCode:lang});
 }catch(e){}
}
function mountPlayer(a,watchNo){
 const box=$id("asgPlayerBox");if(!box)return;
 loop10Win=null; /* stale anchor from a previous mount/video must not seek */
 ["asgLoop","asgLoop10"].forEach(id=>{const b=$id(id);if(b)b.disabled=false});
 box.innerHTML=`<div class="asg-player"><button class="asg-load" id="asgLoadBtn" type="button">
   <span><span class="big">▶</span><b>Load segment (${fmtSeg(a)})</b>
   <small>Streams from YouTube · ${E(a.channel)} · video loads only when you tap</small></span>
  </button></div><div id="asgPlayerMsg"></div>`;
 $id("asgLoadBtn").onclick=async()=>{
  if(location.protocol==="file:"){playerMsg(a,"YouTube blocks embedded players on local files (error 153) — open the hosted app and the segment plays right here. Or open it on YouTube, watch it there, then tick the box and continue.");return}
  if(!online()){playerMsg(a,"You're offline — this section needs internet. Reconnect and tap again.");return}
  box.querySelector(".asg-player").innerHTML=`<div id="asgYt"></div>`;
  const ok=await loadAPI();
  if(!ok||!(window.YT&&window.YT.Player)){mountPlainEmbed(a);return}
  try{
   player=new window.YT.Player("asgYt",{
    host:"https://www.youtube-nocookie.com",
    videoId:a.videoId,
    playerVars:{start:Math.floor(a.start||0),end:Math.ceil(a.end||0),
      cc_load_policy:1,hl:"ko",rel:0,playsinline:1,autoplay:1},
    events:{
     onReady:e=>{
      const wn=$id("asgWatchNext");if(wn&&run&&(run.step==="watch1"||run.step==="watch2")){wn.disabled=false;wn.removeAttribute("title")}
      try{e.target.setPlaybackRate(rate)}catch(err){}
      tryCaptionLang(watchNo===1?"ko":"en");
      if(loopMode==="10s"&&!loop10Win)loop10Win={s:a.start||0,e:Math.min(a.end||0,(a.start||0)+10)};
      startSegPoll(a);
     },
     onStateChange:e=>{
      if(e.data===window.YT.PlayerState.ENDED){
       /* Player ended = chunk watched, even if the poll never saw the
          last seconds (chunk end can sit past the real video duration,
          e.g. end 15:15 on a 15:14 video — questions never unlocked). */
       if(run&&run.step==='chunkWatch')run.chunkWatched=true;
       const w=loopWindow(a);if(w)seekLoop(w)}
     },
     onError:e=>playerError(a,e&&e.data)
    }});
  }catch(err){mountPlainEmbed(a)}
 };
}
function mountPlainEmbed(a){
 const box=$id("asgPlayerBox");if(!box)return;
 const src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(a.videoId)+
  "?start="+Math.floor(a.start||0)+"&end="+Math.ceil(a.end||0)+
  "&cc_load_policy=1&hl=ko&rel=0&playsinline=1&autoplay=1";
 ["asgLoop","asgLoop10"].forEach(id=>{const b=$id(id);if(b){b.disabled=true;b.title="Loop needs the full YouTube player"}});
 box.querySelector(".asg-player").innerHTML=
  `<iframe src="${E(src)}" title="YouTube segment" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
 const wn2=$id("asgWatchNext");if(wn2&&run&&(run.step==="watch1"||run.step==="watch2")){wn2.disabled=false;wn2.removeAttribute("title")}
 playerMsg(a,"Basic player loaded (YouTube's control script didn't arrive). Loop is unavailable in this basic player. Use the player's own gear for speed/subtitles; “Replay segment” reloads it from the start.");
 const rb=$id("asgReplay");if(rb)rb.onclick=()=>mountPlayer(a,run.step==="watch1"?1:2);
}
function playerMsg(a,msg){
 const m=$id("asgPlayerMsg");if(!m)return;
 m.innerHTML=`<div class="asg-note warn">${E(msg)}
  <div class="asg-actions"><a class="btn" href="${E(watchUrl(a))}" target="_blank" rel="noopener">Open segment on YouTube ↗</a>
  <label style="display:flex;gap:8px;align-items:center;font-weight:650">
   <input type="checkbox" id="asgWatchedExt"> I watched the segment on YouTube</label></div></div>`;
 const cb=$id("asgWatchedExt");
 if(cb)cb.onchange=()=>{run.watchedExternal=cb.checked;const n=$id("asgWatchNext");if(n)n.disabled=!cb.checked&&!player};
}
function playerError(a,code){
 stopPlayer();
 const blocked=(code===101||code===150);
 playerMsg(a,blocked
  ?"This video blocks embedded playback. No problem — open the segment on YouTube, watch it there, then tick the box and continue here."
  :code===153
  ?"YouTube blocked the embedded player (error 153) because it can't identify this page. Open the hosted app and it plays right here — or open the segment on YouTube, watch it there, then tick the box and continue."
  :"The embedded player hit an error"+(code?" (code "+code+")":"")+". Open the segment on YouTube, watch it there, then tick the box and continue here.");
}
function loopWindow(a){
 if(loopMode==="10s"&&loop10Win)return loop10Win;
 if(loopMode==="seg")return{s:a.start||0,e:a.end||0};
 return null;
}
function seekLoop(win){
 if(!player||!player.seekTo)return false;
 loopSeekAt=Date.now();
 try{player.seekTo(win.s,true);player.playVideo();return true}catch(e){return false}
}
function anchorLoop10(a,t){ /* last 10s ending at t, clamped to the segment */
 const segS=a.start||0,segE=Math.max(segS,a.end||0);
 if(t-segS<2)return loop10Win={s:segS,e:Math.min(segE,segS+10)}; /* just started: first 10s */
 const e=Math.max(segS,Math.min(segE,t));
 return loop10Win={s:Math.max(segS,e-10),e};
}
function startSegPoll(a){
 if(playerTimer)clearInterval(playerTimer);
 playerTimer=setInterval(()=>{
  if(!player||!player.getCurrentTime)return;
  let t=0;try{t=player.getCurrentTime()}catch(e){return}
  const lbl=$id("asgSegTime");
  if(lbl)lbl.textContent=Math.max(0,Math.floor(t-(a.start||0)))+"s / "+Math.floor(segLen(a))+"s"
   +(loopMode==="10s"&&loop10Win?" · loop "+Math.floor(loop10Win.s-(a.start||0))+"–"+Math.floor(loop10Win.e-(a.start||0))+"s":"");
  if(run&&run.step==='chunkWatch'){
   /* Unlock near the chunk end with real tolerance: the authored end can
      exceed the actual video duration and the player can end/pause a few
      seconds early, so end-2 was unreachable. Effective end is capped at
      the real duration; unlock at effEnd-5s, 98% of the chunk, or ended. */
   let dur=0;try{dur=player.getDuration?player.getDuration():0}catch(e){}
   const effEnd=dur>0?Math.min(a.end||0,dur):(a.end||0);
   let st0=null;try{st0=player.getPlayerState?player.getPlayerState():null}catch(e){}
   if(st0===0||t>=effEnd-5||(effEnd>(a.start||0)&&t-(a.start||0)>=0.98*(effEnd-(a.start||0))))run.chunkWatched=true;
  }
  const win=loopWindow(a),limit=win?win.e:(a.end||0);
  if(t<limit-0.25)return;
  if(Date.now()-loopSeekAt<900)return; /* seek still landing; don't re-seek */
  let st=null;try{st=player.getPlayerState?player.getPlayerState():null}catch(e){}
  if(win){if(st===1||st===0)seekLoop(win)} /* playing/ended only: never override a pause */
  else if(st===1){try{player.pauseVideo()}catch(e){}}
 },200);
}
function replaySeg(a){
 if(loopMode==="10s")loop10Win={s:a.start||0,e:Math.min(a.end||0,(a.start||0)+10)};
 if(player&&player.seekTo){loopSeekAt=Date.now();try{player.seekTo(a.start||0,true);player.playVideo();return}catch(e){}}
 mountPlayer(a,run.step==="watch1"?1:2);
}
function renderWatch(a,n){
 const first=n===1;
 root().innerHTML=shell(a,`
  ${first?`<div class="asg-note"><b>Watch 1 — gist.</b> Korean subtitles ON, English OFF.
     Don't pause for every word: catch the main idea.${a.watchTask?" Mission: "+E(a.watchTask):""}
     <br><small>If subtitles aren't Korean, tap the player's CC/settings and pick Korean — YouTube doesn't let apps force the caption language.</small></div>`
   :`<div class="asg-note"><b>Watch 2 — detail.</b> Now English subtitles are allowed.
     Use speed + loop below; pause and repeat lines out loud. The questions are only about this segment.
     <br><small>Switch captions in the player's CC/settings if needed.</small></div>`}
  <div id="asgPlayerBox"></div>
  <div class="asg-controls"><span class="lbl">Speed</span>
   ${[0.5,0.75,1,1.25].map(r=>`<button class="asg-chip${rate===r?" on":""}" data-asg-rate="${r}" type="button">${r}×</button>`).join("")}
   <button class="asg-chip${loopMode==="seg"?" on":""}" id="asgLoop" type="button" aria-pressed="${loopMode==="seg"}">Loop segment</button>
   <button class="asg-chip${loopMode==="10s"?" on":""}" id="asgLoop10" type="button" aria-pressed="${loopMode==="10s"}">Loop 10s</button>
   <button class="asg-chip" id="asgReplay" type="button">↺ Replay segment</button>
   <span class="lbl" id="asgSegTime"></span></div>
  ${first&&a.gist?`<p class="asg-credit">After watching, check yourself: could you say the main idea in one sentence?</p>`:""}
  <div class="asg-actions">
   <a class="btn ghost" href="${E(watchUrl(a))}" target="_blank" rel="noopener">Open on YouTube ↗</a>
   <button class="btn primary" id="asgWatchNext" type="button" ${run.returnTo?"":'disabled title="Load the segment first"'}>${first?"Watched — watch 2 (detail)":(run.returnTo?"Back":"Watched — questions")}</button>
  </div>`);
 wireHome();
 mountPlayer(a,n);
 root().querySelectorAll("[data-asg-rate]").forEach(b=>b.onclick=()=>{
  rate=parseFloat(b.dataset.asgRate);
  root().querySelectorAll("[data-asg-rate]").forEach(x=>x.classList.toggle("on",x===b));
  if(player&&player.setPlaybackRate)try{player.setPlaybackRate(rate)}catch(e){}
 });
 const paintLoop=()=>{
  const s=$id("asgLoop"),t10=$id("asgLoop10");
  if(s){s.classList.toggle("on",loopMode==="seg");s.setAttribute("aria-pressed",loopMode==="seg")}
  if(t10){t10.classList.toggle("on",loopMode==="10s");t10.setAttribute("aria-pressed",loopMode==="10s")}
 };
 $id("asgLoop").onclick=()=>{loopMode=loopMode==="seg"?"off":"seg";loop10Win=null;paintLoop()};
 $id("asgLoop10").onclick=()=>{
  if(loopMode==="10s"){loopMode="off";loop10Win=null}
  else{
   loopMode="10s";loop10Win=null;
   if(player&&player.getCurrentTime){
    let t=null;try{t=player.getCurrentTime()}catch(e){}
    if(t!=null)seekLoop(anchorLoop10(a,t)); /* hear the last 10s again, then loop it */
   } /* else: armed; onReady anchors the first 10s */
  }
  paintLoop();
 };
 $id("asgReplay").onclick=()=>replaySeg(a);
 $id("asgWatchNext").onclick=()=>{
  stopPlayer();
  if(first){run.step="watch2"}
  else if(run.returnTo){run.step=run.returnTo;run.returnTo=null}
  else run.step="quiz";
  persistDraft();renderRun();
 };
}

/* ---------- questions / vocab ---------- */
function noteAnswer(){try{window.__ksbApp.noteAnswerDay()}catch(e){}}
function recordFirst(a,it,ok){
 if(run.results[it.key]==null){
  run.results[it.key]=ok?1:0;noteAnswer();
  try{if(window.__ksbAdaptive)window.__ksbAdaptive.record({id:'asg:'+a.id+':'+it.key,tags:['topic:'+String(a.topic||a.channel||'listening').toLowerCase().slice(0,40)],skill:it.kind==='v'?'vocab':it.kind==='b'?'production':'listening',level:cefrOf(a)==="B1 stretch"?"B1":cefrOf(a),difficulty:1.8+(a.level||2)*0.45},ok?(run.tries&&run.tries[it.key+':hint']?'hint':'first'):'wrong')}catch(e){}
  if(!ok)queueReview(a.id,it.kind,it.index);
  persistDraft();
 }
}
const choiceOrders=new Map();
const shuffledIdx=n=>{const a=[...Array(n).keys()];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function orderFor(a,it,redo){
 const key=a.id+":"+it.key+":"+(redo?"redo":"first"),n=(it.q.options||[]).length;
 if(!choiceOrders.has(key)){let ord=shuffledIdx(n);
  if(redo){const first=choiceOrders.get(a.id+":"+it.key+":first");
   for(let t=0;first&&t<8&&ord.join()===first.join();t++)ord=shuffledIdx(n)}
  choiceOrders.set(key,ord)}
 return choiceOrders.get(key);
}
function choiceHTML(a,it,redo){
 const q=it.q;
 return `<p class="asg-credit">${it.kind==="v"?"Vocab check":it.kind==="x"?"Detail check — were you paying attention?":it.kind==="i"?"Inference — why / how":"Comprehension"}${redo?" · redo — get it right to move on":""}</p>
  <p class="asg-q">${E(q.q)}</p>${optLangHTML(a)}
  <div class="asg-opts" role="group" aria-label="Answer choices">${orderFor(a,it,redo).map(oi=>
   `<button class="asg-opt${optLangFor(a)==="ko"?" asg-opt-ko":""}" data-asg-opt="${oi}" type="button" lang="${optLangFor(a)}">${E(optText(a,q,oi))}</button>`).join("")}</div>
  <div id="asgFb"></div>`;
}
function wireChoice(a,it,onDone,redo){
 wireOptLang(a,()=>{if(view.name==="itemReview")renderItemReview();else renderRun()});
 root().querySelectorAll("[data-asg-opt]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.asgOpt,ok=i===it.q.answer;
  root().querySelectorAll("[data-asg-opt]").forEach(x=>{
   const oi=+x.dataset.asgOpt;x.disabled=true;
   if(oi===it.q.answer)x.classList.add("right");
   else if(oi===i)x.classList.add("wrong");
  });
  if(!redo)recordFirst(a,it,ok);
  if(run&&run.suppressFb){root().querySelectorAll("[data-asg-opt]").forEach(x=>x.classList.remove("right","wrong"));
   $id("asgFb").innerHTML=`<div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">Next</button></div>`;
   $id("asgQNext").onclick=()=>onDone(ok);return}
  if(window.__ksbSfx)window.__ksbSfx[ok?"correct":"wrong"]();
  const fb=$id("asgFb");
  fb.innerHTML=`<div class="asg-fb ${ok?"good":"bad"}"><b>${ok?"맞아요 — correct.":"Not quite."}</b>
    ${ok?"":` Correct answer: <span class="ans" lang="${optLangFor(a)}">${E(optText(a,it.q,it.q.answer)||"")}</span>.`}
    <div>${E(it.q.explain||"")}</div></div>
   <div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">${ok?"Next":"Got it — next"}</button></div>`;
  $id("asgQNext").onclick=()=>onDone(ok);
 });
}

/* ---------- which-did-you-hear + true/false (generated turns) ---------- */
function hearClipSrc(ko){
 const src=window.__KSB_PREVOCAB_AUDIO&&window.__KSB_PREVOCAB_AUDIO[ko];
 if(src)return src;
 try{if(window.KoreanAudio&&KoreanAudio.has&&KoreanAudio.has(ko))return "ka"}catch(e){}
 return null;
}
function hearHTML(a,it,redo){
 const g=it.gen,clip=hearClipSrc(g.correct);
 return `<p class="asg-credit">Which did you hear?${redo?" · redo — get it right to move on":""}</p>
  <p class="asg-q">Which line was actually in the segment?</p>
  ${clip?`<div class="asg-actions"><button class="btn" id="asgHearIt" type="button">▶ Hear it</button></div>`
   :`<div class="asg-note">No clip for this line — rewatch the segment, listen for the exact line, then pick.
     <div class="asg-actions"><button class="btn" id="asgHearRewatch" type="button">↺ Rewatch segment</button></div></div>`}
  <div class="asg-opts" role="group" aria-label="Which line did you hear">${orderFor(a,it,redo).map(oi=>
   `<button class="asg-opt asg-opt-ko" data-asg-opt="${oi}" type="button" lang="ko">${E(it.q.options[oi])}</button>`).join("")}</div>
  <div id="asgFb"></div>`;
}
function wireHear(a,it,onDone,redo){
 const g=it.gen;
 const hearBtn=$id("asgHearIt");
 if(hearBtn)hearBtn.onclick=()=>{
  const src=hearClipSrc(g.correct);
  if(src&&src!=="ka"){const au=new Audio(src);if(window.__ksbApplyAudioSpeed)window.__ksbApplyAudioSpeed(au);au.play().catch(()=>{})}
  else if(window.KoreanAudio)KoreanAudio.playText(g.correct,.9,{});
 };
 const rw=$id("asgHearRewatch");
 if(rw)rw.onclick=()=>{
  if(view.name==="itemReview"){window.open(watchUrl(a),"_blank","noopener");return}
  run.returnTo=redo?"redo":"quiz";run.step="watch2";renderRun();
 };
 root().querySelectorAll("[data-asg-opt]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.asgOpt,ok=i===it.q.answer;
  root().querySelectorAll("[data-asg-opt]").forEach(x=>{
   const oi=+x.dataset.asgOpt;x.disabled=true;
   if(oi===it.q.answer)x.classList.add("right");
   else if(oi===i)x.classList.add("wrong");
  });
  if(!redo)recordFirst(a,it,ok);
  if(run&&run.suppressFb){root().querySelectorAll("[data-asg-opt]").forEach(x=>x.classList.remove("right","wrong"));
   $id("asgFb").innerHTML=`<div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">Next</button></div>`;
   $id("asgQNext").onclick=()=>onDone(ok);return}
  if(window.__ksbSfx)window.__ksbSfx[ok?"correct":"wrong"]();
  const kindWord={particle:"the particle",tense:"the tense",negation:"the negation",word:"the word"}[g.kind]||"the difference";
  $id("asgFb").innerHTML=`<div class="asg-fb ${ok?"good":"bad"}"><b>${ok?"맞아요 — correct.":"Not quite."}</b>
    <div class="ans" lang="ko">${E(g.correct)}</div>
    <div>${E(g.en||"")}</div>
    <div>Listen for ${kindWord}: <span lang="ko">${E(g.detail)}</span>.</div></div>
   <div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">${ok?"Next":"Got it — next"}</button></div>`;
  $id("asgQNext").onclick=()=>onDone(ok);
 });
}
function tfHTML(a,it,redo){
 const g=it.gen;
 return `<p class="asg-credit">True or false?${redo?" · redo — get it right to move on":""}</p>
  <p class="asg-q">About the segment — true or false?</p>${optLangHTML(a)}
  <div class="asg-note"><b>${E(g.question)}</b><br>The segment says: <b lang="${optLangFor(a)}">${E(optLangFor(a)==="en"&&g.statementOptionEn?g.statementOptionEn:g.statementOption)}</b></div>
  <div class="asg-opts asg-tf-opts" role="group" aria-label="True or false">
   <button class="asg-opt" data-asg-tf="true" type="button">True</button>
   <button class="asg-opt" data-asg-tf="false" type="button">False</button>
  </div>
  <div id="asgTfCorr"></div>
  <div id="asgFb"></div>`;
}
function wireTF(a,it,onDone,redo){
 wireOptLang(a,()=>{if(view.name==="itemReview")renderItemReview();else renderRun()});
 const g=it.gen;let resolved=false;
 const finish=(ok,note)=>{
  if(resolved)return;resolved=true;
  if(!redo)recordFirst(a,it,ok);
  if(run&&run.suppressFb){root().querySelectorAll("[data-asg-tf],[data-asg-corr]").forEach(x=>x.classList.remove("right","wrong"));
   $id("asgFb").innerHTML=`<div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">Next</button></div>`;
   $id("asgQNext").onclick=()=>onDone(ok);return}
  if(window.__ksbSfx)window.__ksbSfx[ok?"correct":"wrong"]();
  $id("asgFb").innerHTML=`<div class="asg-fb ${ok?"good":"bad"}"><b>${ok?"맞아요 — correct.":"Not quite."}</b>
    ${note?`<div>${E(note)}</div>`:""}
    <div>Correct answer: <span class="ans" lang="${optLangFor(a)}">${E(optLangFor(a)==="en"&&g.correctOptionEn?g.correctOptionEn:g.correctOption)}</span>.</div>
    <div>${E(g.explain||"")}</div></div>
   <div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">${ok?"Next":"Got it — next"}</button></div>`;
  $id("asgQNext").onclick=()=>onDone(ok);
 };
 root().querySelectorAll("[data-asg-tf]").forEach(b=>b.onclick=()=>{
  if(resolved)return;
  const pickTrue=b.dataset.asgTf==="true";
  root().querySelectorAll("[data-asg-tf]").forEach(x=>{
   x.disabled=true;
   const isTrueBtn=x.dataset.asgTf==="true";
   if(isTrueBtn===g.statementTrue)x.classList.add("right");
   else if(x===b)x.classList.add("wrong");
  });
  if(pickTrue&&g.statementTrue)return finish(true,"That statement was true.");
  if(pickTrue&&!g.statementTrue)return finish(false,"That statement was false — the segment says something else.");
  if(!pickTrue&&g.statementTrue)return finish(false,"That statement was actually true.");
  /* false statement, correctly called: now pick the correction (2 options) */
  const corr=$id("asgTfCorr");
  corr.innerHTML=`<p class="asg-q">${run&&run.suppressFb?"Pick the correction:":"Right — it's false. Pick the correction:"}</p>
   <div class="asg-opts" role="group" aria-label="Pick the correction">${orderFor(a,it,redo).map(oi=>
    `<button class="asg-opt${optLangFor(a)==="ko"?" asg-opt-ko":""}" data-asg-corr="${oi}" type="button" lang="${optLangFor(a)}">${E(optText(a,it.q,oi))}</button>`).join("")}</div>`;
  corr.querySelectorAll("[data-asg-corr]").forEach(cb=>cb.onclick=()=>{
   const oi=+cb.dataset.asgCorr,ok=oi===it.q.answer;
   corr.querySelectorAll("[data-asg-corr]").forEach(x=>{
    const xi=+x.dataset.asgCorr;x.disabled=true;
    if(xi===it.q.answer)x.classList.add("right");
    else if(xi===oi)x.classList.add("wrong");
   });
   finish(ok,ok?"False, and that's the correction.":"False — but that's not the correction either.");
  });
 });
}
function turnHTML(a,it,redo){
 return it.kind==="b"?buildHTML(a,it,redo)
  :it.kind==="h"?hearHTML(a,it,redo)
  :it.kind==="t"?tfHTML(a,it,redo)
  :choiceHTML(a,it,redo);
}
function wireTurn(a,it,onDone,redo){
 if(it.kind==="b")wireBuild(a,it,onDone,redo);
 else if(it.kind==="h")wireHear(a,it,onDone,redo);
 else if(it.kind==="t")wireTF(a,it,onDone,redo);
 else wireChoice(a,it,onDone,redo);
}
function renderQuiz(a){
 const items=scoredItems(a).filter(x=>x.kind!=="b");
 if(run.qi>=items.length){run.step="build";persistDraft();return renderRun()}
 const it=items[run.qi];
 root().innerHTML=shell(a,`<p class="asg-meta"><span>Turn ${run.qi+1}/${scoredItems(a).length}</span>
  <span>Pass ${passNeed(scoredItems(a).length)}/${scoredItems(a).length} · 1 try each</span></p>`+turnHTML(a,it,false));
 wireHome();
 wireTurn(a,it,()=>{run.qi++;persistDraft();renderRun()},false);
}
/* ---------- build-the-sentence (replaces dictation; no typing) ---------- */
const buildChunks=d=>{let c=String(d.ko||"").trim().split(/\s+/).filter(Boolean).map(x=>x.replace(/[.,!?…]+$/,""));
 while(c.length>6){let bi=0,bl=1e9;for(let i=0;i<c.length-1;i++){const l=c[i].length+c[i+1].length;if(l<bl){bl=l;bi=i}}
  c.splice(bi,2,c[bi]+" "+c[bi+1])}return c};
function buildHTML(a,it,redo){
 return `<p class="asg-credit">Build the sentence${redo?" · redo":""} — tap the chunks in the order you heard them. Tap a placed chunk to take it back.</p>
  <p class="asg-q">${E(it.q.en||"")}</p>
  <div class="asg-build-out" id="asgBuildOut" lang="ko" aria-label="Your sentence so far" aria-live="polite"></div>
  <div class="asg-chips" id="asgBuildChips" role="group" aria-label="Sentence chunks"></div>
  <div class="asg-actions"><button class="btn primary" id="asgBuildCheck" type="button">Check</button>
  ${run&&run.suppressFb?"":`<button class="btn ghost" id="asgBuildHint" type="button">Hint</button>`}
  <button class="btn ghost" id="asgBuildClear" type="button">Clear</button>
  ${run&&run.suppressFb?"":`<button class="btn ghost" id="asgBuildHear" type="button">↺ Rewatch segment</button>`}</div>
  <div id="asgFb"></div>`;
}
function wireBuild(a,it,onDone,redo){
 const target=buildChunks(it.q);
 run.buildState=run.buildState||{};
 const saved=run.buildState[it.key+(redo?":redo":"")]||{};
 let order=saved.order&&saved.order.length===target.length?saved.order:shuffledIdx(target.length);
 for(let t=0;t<8&&target.length>1&&order.every((v,i)=>v===i);t++)order=shuffledIdx(target.length);
 let placed=Array.isArray(saved.placed)?saved.placed.filter(i=>i>=0&&i<target.length):[];
 let locked=false;
 const saveState=()=>{run.buildState[it.key+(redo?":redo":"")]={placed:[...placed],order:[...order]}};
 const out=$id("asgBuildOut"),chips=$id("asgBuildChips");
 const paint=()=>{
  out.innerHTML=placed.map((ti,pos)=>`<button class="asg-chip placed" data-build-placed="${pos}" type="button" lang="ko" aria-label="Remove ${E(target[ti])}, position ${pos+1}" ${locked?"disabled":""}>${E(target[ti])}</button>`).join("");
  chips.innerHTML=order.map(ti=>`<button class="asg-chip" data-build-chip="${ti}" type="button" lang="ko" ${placed.includes(ti)||locked?"disabled":""}>${E(target[ti])}</button>`).join("");
  out.querySelectorAll("[data-build-placed]").forEach(b=>b.onclick=()=>{if(locked)return;placed.splice(+b.dataset.buildPlaced,1);saveState();const fb=$id("asgFb");if(fb)fb.innerHTML="";paint()});
  chips.querySelectorAll("[data-build-chip]").forEach(b=>b.onclick=()=>{if(locked)return;placed.push(+b.dataset.buildChip);saveState();paint()});
  ["asgBuildCheck","asgBuildHint","asgBuildClear"].forEach(id=>{const b=$id(id);if(b)b.disabled=locked});
 };
 paint();
 $id("asgBuildClear").onclick=()=>{if(locked)return;placed=[];saveState();const fb=$id("asgFb");if(fb)fb.innerHTML="";paint()};
 const hintBtn=$id("asgBuildHint");if(hintBtn)hintBtn.onclick=()=>{
  if(locked)return;
  const fb=$id("asgFb");
  run.tries[it.key+":hint"]=1;persistDraft();
  const bad=placed.findIndex((ti,i)=>target[ti]!==target[i]);
  if(bad>=0){fb.innerHTML=`<div class="asg-fb"><b>Hint:</b> chunk ${bad+1} isn't right yet — take it back and try another.</div>`;return}
  const next=target[placed.length];
  fb.innerHTML=`<div class="asg-fb"><b>Hint:</b> ${placed.length>=target.length?"That's all the chunks — hit Check.":"the next chunk is <span class=\"ans\" lang=\"ko\">"+E(next)+"</span>."}</div>`;
 };
 const hear=$id("asgBuildHear");
 if(hear)hear.onclick=()=>{
  if(view.name==="itemReview"){window.open(watchUrl(a),"_blank","noopener");return}
  run.returnTo=redo?"redo":"build";run.step="watch2";renderRun()};
 $id("asgBuildCheck").onclick=()=>{
  if(locked)return;
  const fb=$id("asgFb");
  if(placed.length<target.length){fb.innerHTML=`<div class="asg-fb bad"><b>Use all the chunks first</b> (${placed.length}/${target.length} placed).</div>`;return}
  /* exact order, duplicate chunks interchangeable; one adjacent swap also counts
     (natural adjunct scrambling) with a note showing the segment order */
  const seq=placed.map(ti=>target[ti]);
  const exact=seq.every((t,i)=>t===target[i]);
  let swap=false;
  if(!exact){const d=seq.map((t,i)=>t===target[i]?-1:i).filter(i=>i>=0);
   swap=d.length===2&&d[1]===d[0]+1&&seq[d[0]]===target[d[1]]&&seq[d[1]]===target[d[0]]}
  const ok=exact||swap;
  if(run&&run.suppressFb){locked=true;paint();run.tries[it.key]=(run.tries[it.key]||0)+1;
   if(!redo)recordFirst(a,it,ok);persistDraft();
   fb.innerHTML=`<div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">Next</button></div>`;
   $id("asgQNext").onclick=()=>onDone(ok);return}
  if(window.__ksbSfx)window.__ksbSfx[ok?"correct":"wrong"]();
  run.tries[it.key]=(run.tries[it.key]||0)+1;
  if(!redo)recordFirst(a,it,ok);
  persistDraft();
  if(ok||run.tries[it.key]>=2||redo){locked=true;paint()}
  if(ok){
   fb.innerHTML=`<div class="asg-fb good"><b>맞아요 — correct.</b>${swap?"<div>That order works too — in the segment it was:</div>":""}
    <div class="ans" lang="ko">${E(it.q.ko)}</div><div>${E(it.q.en||"")}</div></div>
    <div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">Next</button></div>`;
   $id("asgQNext").onclick=()=>onDone(true);$id("asgQNext").focus();
  }else if(run.tries[it.key]>=2||redo){
   fb.innerHTML=`<div class="asg-fb bad"><b>Here's the sentence — read it, say it out loud, then continue.</b>
    <div class="ans" lang="ko">${E(it.q.ko)}</div><div>${E(it.q.en||"")}</div>
    <div>You'll redo this in mistake review tomorrow.</div></div>
    <div class="asg-actions"><button class="btn primary" id="asgQNext" type="button">Got it — next</button></div>`;
   $id("asgQNext").onclick=()=>onDone(false);$id("asgQNext").focus();
  }else{
   const firstWrong=placed.findIndex((ti,i)=>target[ti]!==target[i]);
   fb.innerHTML=`<div class="asg-fb bad"><b>Close — one more try (first attempt counted).</b>
    <div>${firstWrong===0?"The first chunk isn't right.":"It starts well until chunk "+(firstWrong+1)+"."} Rewatch the segment if you need to, then rebuild it.</div></div>`;
  }
 };
}
function renderBuild(a){
 const items=scoredItems(a).filter(x=>x.kind==="b");
 if(run.bi>=items.length)return afterScored(a);
 const it=items[run.bi];
 const totalTurns=scoredItems(a).length;
 root().innerHTML=shell(a,`<p class="asg-meta"><span>Build ${run.bi+1}/${items.length} · Turn ${totalTurns-items.length+run.bi+1}/${totalTurns}</span>
  <span>Pass ${passNeed(totalTurns)}/${totalTurns} · 2 tries, first counts</span></p>`+buildHTML(a,it,false));
 wireHome();
 wireBuild(a,it,()=>{run.bi++;persistDraft();renderRun()},false);
}

function afterScored(a){
 const items=scoredItems(a);
 run.suppressFb=false;
 if(a.section==="long"){run.step="shadow";persistDraft();renderRun();return}
 run.redo=items.filter(x=>run.results[x.key]===0);
 run.redoPos=0;
 if(run.redo.length){run.step="redo";persistDraft();renderRun()}
 else{run.step="shadow";persistDraft();renderRun()}
}
function renderRedo(a){
 if(run.redoPos>=run.redo.length){run.step="shadow";persistDraft();return renderRun()}
 const it=run.redo[run.redoPos];
 root().innerHTML=shell(a,`<div class="asg-note"><b>Redo round.</b> Your score is already counted —
   now fix each miss properly so it sticks. (${run.redoPos+1}/${run.redo.length})</div>`+
   turnHTML(a,it,true));
 wireHome();
 const done=ok=>{
  if(ok)clearReviewKey(a.id+":"+it.kind+it.index);
  run.redoPos++;persistDraft();renderRun();
 };
 wireTurn(a,it,done,true);
}

/* ---------- shadow (record & compare; own mic code, Speak's isn't exported) ---------- */
function stopRec(){
 if(rec.timer)clearTimeout(rec.timer);
 try{rec.stream&&rec.stream.getTracks().forEach(t=>t.stop())}catch(e){}
 rec.stream=null;
 if(rec.mr&&rec.mr.state==="recording")try{rec.mr.stop()}catch(e){}
}
function renderShadow(a){
 const sh=a.shadow||{ko:"",en:""};
 root().innerHTML=shell(a,`
  <p>Shadow one line from the segment: rewatch it, then record yourself saying it the same way and compare by ear. This app can't judge pronunciation — grade honestly.</p>
  <p class="asg-ko" lang="ko">${E(sh.ko)}</p><p class="hint">${E(sh.en||"")}</p>
  <div class="asg-actions">
   <button class="btn" id="asgShWatch" type="button">▶ Hear it in the segment</button><button class="btn" id="asgShSlow" type="button">Slow</button>
   <button class="btn primary" id="asgShRec" type="button">🎤 Record myself</button>
   <button class="btn" id="asgShStop" type="button" hidden>■ Stop (max 15s)</button>
   <button class="btn" id="asgShMine" type="button" hidden>▶ My recording</button>
   <button class="btn" id="asgShSave" type="button">Save phrase</button>
  </div>
   <div class="ksb-speak-row"><input class="ksb-speak-input" id="asgShTyped" lang="ko" placeholder="Type what you said in Hangul" aria-label="Type what you said in Hangul"><button class="btn" id="asgShCheck" type="button">Check instantly</button></div>
   <div id="asgShDiff"></div><div id="asgShMsg"></div>
  <div class="asg-actions">
   <button class="btn" id="asgShMiss" type="button">Not yet — keep practising</button>
   <button class="btn primary" id="asgShGot" type="button">Sounded close — finish</button>
  </div>`);
 wireHome();
 $id("asgShWatch").onclick=()=>{run.returnTo="shadow";run.step="watch2";renderRun()};
 $id("asgShSlow").onclick=()=>{if(window.KoreanAudio)KoreanAudio.playText(sh.ko,.55,{onMissing:()=>msg("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice, or use the segment replay."),onError:()=>msg("Slow audio failed — use the segment replay instead.")});else msg("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice, or use the segment replay.")};
 $id("asgShCheck").onclick=()=>{const v=$id("asgShTyped").value.trim(),H=window.__ksbSpeaking;if(!H)return;const d=H.diff(v,[sh.ko]);$id("asgShDiff").innerHTML=H.diffHTML(d);H.record("assignment:"+a.id+":shadow",{...d,given:v});if(d.verdict!=="correct"&&window.logMiss)logMiss({type:"speak",feat:"skill:speak",ko:sh.ko,en:sh.en||"",wrong:v,note:d.explanation},false)};
 const svb=$id("asgShSave");if(svb)svb.onclick=()=>{if(window.__ksbSavePhrase)window.__ksbSavePhrase(sh.ko,sh.en||"",a.channel+" 과제");svb.textContent="Saved ✓";svb.disabled=true};
 const msg=t=>{const m=$id("asgShMsg");if(m)m.innerHTML=`<div class="asg-note warn">${E(t)}</div>`};
 $id("asgShRec").onclick=async()=>{
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==="undefined"){
   msg("Recording isn't available in this browser or context (microphone needs a secure context — file:// may block it). Say the line out loud and grade yourself below.");return;
  }
  try{
   if(window.__ksbApp)window.__ksbApp.micStopAll();
   rec.stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(window.__ksbSpeaking)window.__ksbSpeaking.claim("assignment:shadow",()=>stopRec());
   rec.chunks=[];rec.mr=new MediaRecorder(rec.stream);
   rec.mr.ondataavailable=e=>{if(e.data.size)rec.chunks.push(e.data)};
   rec.mr.onstop=()=>{
    try{rec.stream&&rec.stream.getTracks().forEach(t=>t.stop())}catch(e){}
    rec.stream=null;clearTimeout(rec.timer);
    if(rec.url)URL.revokeObjectURL(rec.url);
    rec.url=URL.createObjectURL(new Blob(rec.chunks,{type:rec.mr.mimeType||"audio/webm"}));
    const mine=$id("asgShMine"),stop=$id("asgShStop"),rb=$id("asgShRec");
    if(mine)mine.hidden=false;if(stop)stop.hidden=true;if(rb)rb.hidden=false;
   };
   rec.mr.start();
   $id("asgShRec").hidden=true;$id("asgShStop").hidden=false;
   rec.timer=setTimeout(()=>{if(rec.mr&&rec.mr.state==="recording")rec.mr.stop()},15000);
  }catch(e){
   msg("Microphone permission was declined. No problem — say the line out loud and grade yourself below. You can re-enable the mic in browser settings.");
  }
 };
 $id("asgShStop").onclick=()=>{if(rec.mr&&rec.mr.state==="recording")rec.mr.stop()};
 $id("asgShMine").onclick=()=>{if(rec.url)try{new Audio(rec.url).play()}catch(e){}};
 const finish=close=>{
  if(window.__ksbSfx)window.__ksbSfx[close?"correct":"wrong"]();
  run.shadowDone=true;run.shadowClose=close;if(window.__ksbSpeaking)window.__ksbSpeaking.record("assignment:"+a.id+":shadow",{verdict:close?"correct":"wrong",target:sh.ko,tags:close?[]:["different"]});stopRec();
  if(a.section==="long"&&run.selfPct==null){run.step="calibrate";persistDraft();renderRun();return}
  finishRun(a);
 };
 $id("asgShGot").onclick=()=>finish(true);
 $id("asgShMiss").onclick=()=>finish(false);
}

function renderCalibrate(a){
 root().innerHTML=shell(a,`
  <p><b>Before you see the score:</b> how much do you think you understood?</p>
  <p class="asg-credit">Calibration only — no pass mark, nothing changes your score. Guessing honestly makes the understood % trend mean more over time.</p>
  <div class="asg-actions" role="group" aria-label="Self-rated understood percent">
   ${[0,20,40,60,80,100].map(v=>`<button class="btn" data-selfpct="${v}" type="button">${v}%</button>`).join("")}
  </div>
  <label>Or fine-tune: <input id="asgSelfPct" type="range" min="0" max="100" step="5" value="50"> <b id="asgSelfPctVal">pick one</b></label>
  <div class="asg-actions"><button class="btn primary" id="asgCalGo" type="button" disabled>Show my score</button></div>`);
 wireHome();
 const rng=$id("asgSelfPct"),val=$id("asgSelfPctVal");
 rng.oninput=()=>{val.textContent=rng.value+"%";$id("asgCalGo").disabled=false};
 root().querySelectorAll("[data-selfpct]").forEach(b=>b.onclick=()=>{rng.value=b.dataset.selfpct;val.textContent=b.dataset.selfpct+"%";$id("asgCalGo").disabled=false});
 $id("asgCalGo").onclick=()=>{run.selfPct=+rng.value;finishRun(a)};
}

/* ---------- result / pass gate ---------- */
function finishRun(a){if(run&&run.finished)return;
 const items=scoredItems(a);
 /* never finish with unanswered turns: a pre-answer-types draft that
    somehow reaches shadow/result routes back through the missing turns */
 const missing=items.filter(x=>run.results[x.key]==null);
 if(missing.length){
  const qv=items.filter(x=>x.kind!=="b"),bv=items.filter(x=>x.kind==="b");
  const fq=qv.findIndex(x=>run.results[x.key]==null),fb=bv.findIndex(x=>run.results[x.key]==null);
  run.qi=fq<0?qv.length:fq;run.bi=fb<0?bv.length:fb;
  run.step=missing.some(x=>x.kind!=="b")?"quiz":"build";
  persistDraft();renderRun();return;
 }
 if(run)run.finished=true;
 const score=items.filter(x=>run.results[x.key]===1).length;
 const total=items.length||12,ok=a.section==="long"?true:score>=passNeed(total); /* long-form: score only, no pass */
 const s=S(),st=Object.assign({},s.items[a.id]);
 let xp=0;
 st.attempts=(st.attempts||0)+1;
 /* best keeps its denominator: legacy best is /10, new best is /12;
    compare by fraction so an old 7/10 is not silently relabelled 7/12 */
 if(st.best==null||score/total>=(st.best||0)/(st.bestTotal||10)){st.best=score;st.bestTotal=total}
 st.lastScore=score;st.lastTotal=total;st.lastAt=Date.now();if(run.selfPct!=null)st.selfPct=run.selfPct;
 if(ok&&run.mode==="review"){
  st.reviewDueAt=Date.now()+14*DAY;st.lastReviewAt=Date.now();
  xp=XP_REVIEW;
 }else if(ok&&!st.passedAt){
  st.passedAt=Date.now();st.reviewDueAt=Date.now()+14*DAY;
  if(!st.xpAwarded){xp=XP_PASS;st.xpAwarded=true}
 }else if(ok&&!st.reviewDueAt){
  st.reviewDueAt=Date.now()+14*DAY;
 }else if(!ok){xp=5} /* small try XP, misses already queued */
 delete st.draft;
 s.items[a.id]=st;save();
 run.finished=true;run.result={score,total,ok,xp,selfPct:run.selfPct==null?null:run.selfPct};
 try{window.__ksbApp.touchStreak()}catch(e){} /* counts toward streak (21A) */
 if(xp)try{xp=window.__ksbApp.awardXP(xp,null,{mode:"assignments",kind:"completion",weight:0.75,round:true,correct:ok})}catch(e){}
 try{window.__ksbApp.paintStats()}catch(e){}
 if(window.autoSnap)autoSnap((run.mode==="review"?"After 과제 review · ":"After 과제 · ")+a.title+(ok?"":" (not yet)")); run.step="result";renderRun();
}
function renderResult(a){
 const r=run.result||{score:0,total:12,ok:false,xp:0};
 const i=idxOf(a.id),next=(DATA[i+1]&&(!a.track||DATA[i+1].track===a.track)&&DATA[i+1].section===a.section)?DATA[i+1]:null;
 const misses=scoredItems(a).filter(x=>run.results[x.key]===0);
 root().innerHTML=shell(a,`
  <div style="text-align:center">
   <div class="asg-result">${r.ok?"🎉":"💪"}</div>
   <h2>${a.section==="long"?"Understood "+Math.round(r.score/r.total*100)+"%":r.ok?(run.mode==="review"?"Review passed":"Assignment passed"):"Not yet — "+passNeed(r.total)+"/"+r.total+" needed"}</h2>
   <p><b>${r.score}/${r.total}</b> (${Math.round(r.score/r.total*100)}%)${r.xp?" · +"+r.xp+" XP":""}${a.section==="long"?"":" · Pass mark "+passNeed(r.total)+"/"+r.total}</p>
   ${a.section==="long"?`<p class="asg-credit">${longChunks(a).map((c,ci)=>{const cs=chunkScore(a,ci);return "Chunk "+(ci+1)+": "+cs.correct+"/"+cs.total}).join(" · ")} · Score only, no pass mark</p>`:""}
   ${a.section==="long"&&r.selfPct!=null?`<p class="asg-credit">Calibration: you guessed ${r.selfPct}% · actual ${Math.round(r.score/r.total*100)}% · gap ${Math.abs(r.selfPct-Math.round(r.score/r.total*100))} points ${r.selfPct>Math.round(r.score/r.total*100)?"(overestimated)":r.selfPct<Math.round(r.score/r.total*100)?"(underestimated)":"(spot on)"}</p>`:""}
   <p>${r.ok
     ?(next&&b1Locked(next)?"Next up is 🔒 B1 content ("+E(next.title)+") — Unlocks at B1: "+E(b1Remaining())+". This one comes back for review in 2 weeks."
            :next?"Next assignment unlocked: <b>"+E(next.title)+"</b>. This one comes back for review in 2 weeks."
            :"That was the last one. Reviews keep coming back every 2 weeks so it sticks.")
     :"No hearts, no punishment. Your misses are queued for tomorrow's mistake review — redo the assignment when you're ready."+(next&&b1Locked(next)?" Passing unlocks the next A2 assignment; 🔒 B1 content still needs: "+E(b1Remaining())+".":" The next one unlocks at "+passNeed(r.total)+"/"+r.total+".")}</p>
  </div>
  ${a.section==="long"&&misses.length?`<div class="asg-note"><b>Explanations — what you missed:</b>${misses.map(x=>`<p>${E(x.q.q||x.q.en||"")}<br>Correct: <b>${E(x.kind==="b"?(x.q.ko||""):optText(a,x.q,x.q.answer)||"")}</b><br>${E(x.q.explain||x.q.en||"")}</p>`).join("")}</div>`
   :misses.length?`<div class="asg-note"><b>Review tomorrow:</b> ${misses.length} item${misses.length>1?"s":""} you missed. They'll appear under Mistake review here.</div>`:""}
  <div class="asg-actions" style="justify-content:center">
   ${!r.ok?`<button class="btn primary" id="asgRetry" type="button">Redo assignment</button>`:""}
   ${r.ok&&next&&!b1Locked(next)?`<button class="btn primary" id="asgNextAsg" type="button">Next assignment</button>`:""}
   <button class="btn" data-asg-home2 type="button">All assignments</button>
  </div>`);
 wireHome();
 const home2=root().querySelector("[data-asg-home2]");if(home2)home2.onclick=goHome;
 const retry=$id("asgRetry");if(retry)retry.onclick=()=>startRun(a.id);
 const nx=$id("asgNextAsg");if(nx)nx.onclick=()=>startRun(next.id);
}

/* ---------- mistake item review ---------- */
function renderItemReview(){
 stopPlayer();
 const s=S();
 const due=s.review.filter(r=>r.due<=Date.now()&&byId(r.assignmentId)&&!b1Locked(byId(r.assignmentId)));
 if(!due.length){view={name:"home"};return renderHome()}
 const r=due[0],a=byId(r.assignmentId);
 const it=scoredItems(a).find(x=>x.kind===r.kind&&x.index===r.index);
 if(!it){clearReviewKey(r.key);save();return renderItemReview()}
 run=run||{id:a.id,mode:"review",step:"quiz",results:{},tries:{}};
 root().innerHTML=`<div class="asg-wrap"><div class="card">
  <span class="eyebrow">Mistake review · ${E(a.title)}</span>
  <h2>Redo this one</h2><p class="asg-meta"><span>${due.length} due</span></p>`+
  turnHTML(a,it,true)+
  `<div class="asg-actions"><button class="btn ghost" data-asg-home type="button">← All assignments</button></div>
 </div></div>`;
 wireHome();
 const done=ok=>{
  choiceOrders.delete(a.id+":"+it.key+":redo");
  if(ok)clearReviewKey(r.key);
  else{const ex=S().review.find(x=>x.key===r.key);
       if(ex){ex.misses=(ex.misses||1)+1;ex.due=Date.now()+DAY}}
  save();run=null;renderItemReview();
 };
 wireTurn(a,it,done,true);
}

window.__ksbAssignments={
 render,
 debugGen(id){const a=byId(id);return a?genItems(a):null},
 debugChunkWatched(){if(run)run.chunkWatched=true;return run?run.step:null},
 debugRun(){return run?{step:run.step,chunkIdx:run.chunkIdx,chunkPos:run.chunkPos,results:Object.assign({},run.results)}:null},
 debugScored(id){const a=byId(id);return a?scoredItems(a).map(x=>({key:x.key,kind:x.kind,index:x.index})):null},
 passNeed,
 resumeInfo(){let best=null;DATA.forEach((a,i)=>{const d=item(a.id).draft;if(d&&unlocked(i)){const t=d.updatedAt||0;if(!best||t>best.updatedAt)best={id:a.id,title:"과제 · "+a.title,detail:({intro:"Intro",vocab:"Words",watch1:"Watch 1",watch2:"Watch 2",quiz:"Questions",dict:"Build",build:"Build",redo:"Redo",shadow:"Shadow",calibrate:"Calibration",chunkWatch:"Chunk watch",chunkQuiz:"Chunk questions",result:"Result"}[d.step]||d.step)+" · "+Object.keys(d.results||{}).filter(k=>!/^d\d+$/.test(k)).length+"/"+scoredItems(a).length+" answered",updatedAt:t||Date.now()}}});return best},
 resume(){const info=this.resumeInfo();if(info)startRun(info.id);else render()},
 discard(){const info=this.resumeInfo();if(info)clearDraft(info.id);render()},
 open(id){if(byId(id)&&unlocked(idxOf(id)))startRun(id)},
 onLeave(){stopPlayer();stopRec()},
 dashSub(){
  if(!DATA.length)return "Weekly listening homework from real Korean YouTube channels.";
  const visN=DATA.filter(a=>!b1Locked(a)).length;
  const done=DATA.filter(a=>passed(a.id)&&!b1Locked(a)).length;
  const cur=DATA.find((a,i)=>unlocked(i)&&!passed(a.id));
  const b1n=DATA.filter(a=>b1Locked(a)).length;
  if(!cur&&b1n)return done+"/"+visN+" passed. 🔒 "+b1n+" B1 assignments unlock at B1 — "+b1Remaining()+".";
  if(done>=visN)return "All "+visN+" open listening assignments passed — reviews every 2 weeks.";
  return done+"/"+visN+" passed"+(b1n?" · 🔒 "+b1n+" at B1":"")+(cur?". Next: "+cur.title+" ("+cur.channel+")"+".":".");
 }
};
})();



/* CONVERSATION module: hybrid scripted-offline + optional online AI daily conversation */
(function(){
"use strict";
const $id=id=>document.getElementById(id);
const E=s=>esc(String(s==null?"":s));
const DATA=window.__KSB_CONVERSATION||[];
const AUDIO=window.__KSB_CONV_AUDIO||{};
const TRAPS=window.__KSB_CONV_TRAPS||{};
const app=()=>window.__ksbApp;
let view={name:"home"}; // home | chat | summary
let run=null; // {sc,nodeId,msgs:[],mistakes:[],fallbacks:0,turns:0,online:bool,history:[],busy:bool,startedAt}
let composer=null;
let revealed=new Set();
let audioEl=null;
let abortCtl=null;

function state(){
  const m=app().ensureMeta();
  if(!m.conversation||typeof m.conversation!=="object")m.conversation={};
  const c=m.conversation;
  if(!c.scenarios||typeof c.scenarios!=="object")c.scenarios={};
  if(!Array.isArray(c.review))c.review=[];
  return c;
}
function prefs(){
  try{return Object.assign({mode:"auto",provider:"gemini"},JSON.parse(localStorage.getItem("ksb_conv_prefs")||"{}"))}catch(e){return{mode:"auto",provider:"gemini"}}
}
function savePrefs(p){try{localStorage.setItem("ksb_conv_prefs",JSON.stringify(p))}catch(e){}}
function getKey(provider){try{const v=cleanKey(localStorage.getItem("ksb_conv_key_"+provider)||"");return keyLooksValid(v)?v:""}catch(e){return""}}
function setKey(provider,v){try{if(v)localStorage.setItem("ksb_conv_key_"+provider,v);else localStorage.removeItem("ksb_conv_key_"+provider)}catch(e){}}
function cleanKey(v){
  let s=String(v==null?"":v).trim();
  s=s.replace(/^Bearer\s+/i,"").replace(/^["'`]+|["'`]+$/g,"").replace(/\s+/g,"");
  return s;
}
function keyLooksValid(v){return /^[A-Za-z0-9._\-+/=]{10,300}$/.test(v)}
const KEY_MSG="That doesn't look like an API key — paste only the key itself (no extra text), then save again.";
function friendlyAIError(err){
  const m=String(err&&err.message||err||"");
  if(/ByteString|greater than 255|non-ISO-8859|headers/i.test(m))return "the saved API key looks contaminated — remove it in Settings and paste only the key itself";
  if(/HTTP 401|HTTP 403/.test(m))return "the API key was rejected — check it in Settings";
  if(/HTTP 429/.test(m))return "rate limit reached — try again in a bit";
  if(/abort/i.test(m))return "the request timed out";
  return m||"unknown error";
}

function onlineAvailable(){
  const p=prefs();
  if(p.mode==="offline")return{ok:false,why:"offline mode"};
  if(location.protocol==="file:")return{ok:false,why:"online AI needs the hosted app (file:// blocks it)"};
  if(!navigator.onLine)return{ok:false,why:"no internet connection"};
  if(!getKey(p.provider)){let raw="";try{raw=localStorage.getItem("ksb_conv_key_"+p.provider)||""}catch(e){}return{ok:false,why:raw?"saved API key looks invalid — re-paste only the key in Settings":"no API key saved (Settings)"}}
  return{ok:true,why:"online AI ready"};
}
function levelLabel(){
  try{
     if(window.__ksbB1&&window.__ksbB1.unlocked())return"B1 stretch";
  }catch(e){}
  return"A2";
}
function norm(s){return String(s||"").replace(/[\s.,!?~…'"“”‘’()]/g,"")}
function playLine(ko){
  const b64=AUDIO[ko];
  try{
    if(audioEl)audioEl.pause();
    if(b64){audioEl=new Audio(""+b64);if(window.__ksbApplyAudioSpeed)window.__ksbApplyAudioSpeed(audioEl);audioEl.play();return true}
    if(window.KoreanAudio&&window.KoreanAudio.has(ko)){window.KoreanAudio.playText(ko,.9,{});return true}
  }catch(e){}
  return false;
}
function hasAudio(ko){return !!AUDIO[ko]||!!(window.KoreanAudio&&window.KoreanAudio.has(ko))}
function enHTML(en,id){
  const mode=window.__ksbEnglishMode?window.__ksbEnglishMode():"blur";
  if(mode==="hide")return"";
  if(mode==="show"||revealed.has(id))return`<div class="conv-en">${E(en)}</div>`;
  return`<button type="button" class="se reveal-btn conv-reveal" data-conv-reveal="${E(id)}" aria-expanded="false" aria-label="English meaning hidden. Activate to reveal."><span class="blur-en" aria-hidden="true">${E(en)}</span><span class="reveal-cap" aria-hidden="true">tap to reveal</span></button>`;
}
function msgHTML(m,i){
  if(m.who==="note")return`<div class="conv-note" role="note"><b>더 자연스럽게</b> <span lang="ko">${E(m.ko)}</span>${m.en?`<div class="conv-note-en">${E(m.en)}</div>`:""}</div>`;
  if(m.who==="sys")return`<div class="conv-sys">${E(m.en)}</div>`;
  const mine=m.who==="me";
  return`<div class="conv-row ${mine?"me":"partner"}"><div class="conv-bubble">
    ${mine?"":`<div class="conv-who">${E(run.sc.partner.name)} · ${E(run.sc.partner.role)}</div>`}
    <div class="conv-ko" lang="ko">${E(m.ko)}</div>
    ${m.en?enHTML(m.en,"m"+i):""}
    ${!mine&&hasAudio(m.ko)?`<button type="button" class="btn sm ghost conv-listen" data-conv-listen="${i}" aria-label="Listen">▶ Listen</button>`:""}
  </div></div>`;
}
function dashSub(){
  const c=state();const done=DATA.filter(s=>c.scenarios[s.id]&&c.scenarios[s.id].done).length;
  const st=onlineAvailable();
  return `${done}/${DATA.length} scenarios done · talk with a native partner, mic first · ${st.ok?"online AI ready":"offline scripted mode"}`;
}
function render(){
  const root=$id("convRoot");if(!root)return;
  if(view.name==="chat"&&run)return renderChat();
  if(view.name==="summary"&&run)return renderSummary();
  const c=state(),p=prefs(),st=onlineAvailable();
  root.innerHTML=`<div class="conv-wrap">
   <h1 class="scr">대화 연습</h1>
   <p class="sub">Daily conversation, like talking to a native Korean. Speak with the mic, tap a suggested reply, or type. Level: <b>${E(levelLabel())}</b> — it rises as you improve.</p>
   <div class="card conv-mode"><span class="eyebrow">Mode</span>
    <p>${st.ok?"🟢 <b>Online AI partner</b> — free-form conversation ("+E(p.provider)+"). Your replies are sent to the provider.":"🔵 <b>Offline partner</b> — scripted scenarios with Gemini TTS voice, no internet needed."}
    <small class="conv-why">${E(st.why)}${p.mode!=="offline"&&!st.ok?" — scripted mode is used automatically.":""}</small></p>
    <div class="seg" role="group" aria-label="Conversation mode">
     ${[["auto","Auto"],["offline","Offline"],["online","Online AI"]].map(([v,t])=>`<button type="button" data-conv-mode="${v}" aria-pressed="${p.mode===v}">${t}</button>`).join("")}
    </div>
    <p class="hint">Online AI needs your own API key in Settings → Conversation. The key stays on this device and is never included in backups.</p>
   </div>
   <div class="conv-grid">
   ${DATA.map(sc=>{const s=c.scenarios[sc.id]||{};return`<div class="card conv-card">
     <div class="conv-emoji" aria-hidden="true">${E(sc.emoji||"💬")}</div>
     <h2 lang="ko">${E(sc.titleKo)}</h2><p class="sub">${E(sc.titleEn)} · with ${E(sc.partner.name)} (${E(sc.partner.role)})</p>
     <p>${E(sc.introEn)}</p>
     <p class="hint">${s.done?"✅ Done"+(s.attempts>1?" · "+s.attempts+" tries":""):"Not done yet"} · A2 with B1 stretch</p>
     <div class="actions"><button class="btn primary" type="button" data-conv-start="${E(sc.id)}">${(()=>{const d=loadDraft();return d&&d.scId===sc.id?"Continue conversation":s.done?"Talk again":"Start talking"})()}</button></div>
   </div>`}).join("")}
   </div>
   ${c.review.length?`<div class="card"><span class="eyebrow">Review</span><h2>Phrases to revisit (${c.review.length})</h2>
     <ul class="conv-review">${c.review.slice(-8).reverse().map(r=>`<li><span lang="ko">${E(r.ko)}</span> <small>${E(r.en||"")}</small></li>`).join("")}</ul></div>`:""}
  </div>`;
  root.querySelectorAll("[data-conv-mode]").forEach(b=>b.onclick=()=>{const pp=prefs();pp.mode=b.dataset.convMode;savePrefs(pp);render()});
  root.querySelectorAll("[data-conv-start]").forEach(b=>b.onclick=()=>start(b.dataset.convStart));
}
const DRAFT_KEY="ksb_conv_draft";
function saveDraft(){try{if(!run||view.name==="summary")return;
  const core={scId:run.sc.id,nodeId:run.nodeId,msgs:(run.msgs||[]).slice(-80),mistakes:run.mistakes,fallbacks:run.fallbacks,turns:run.turns,online:run.online,history:(run.history||[]).slice(-40),startedAt:run.startedAt,done:!!run.done};
  const sig=JSON.stringify(core);const prev=loadDraft();
  const updatedAt=(prev&&prev._sig===sig&&prev.updatedAt)?prev.updatedAt:Date.now();
  localStorage.setItem(DRAFT_KEY,JSON.stringify({...core,_sig:sig,updatedAt}))}catch(e){}}
function loadDraft(){try{const d=JSON.parse(localStorage.getItem(DRAFT_KEY)||"null");return d&&typeof d==="object"?d:null}catch(e){return null}}
function clearDraft(){try{localStorage.removeItem(DRAFT_KEY)}catch(e){}}
function restoreDraft(d){
  const sc=DATA.find(s=>s.id===d.scId);if(!sc||!Array.isArray(d.msgs))return false;
  const st=onlineAvailable();
  run={sc,nodeId:sc.nodes[d.nodeId]?d.nodeId:sc.startNode,msgs:d.msgs,mistakes:Array.isArray(d.mistakes)?d.mistakes:[],fallbacks:d.fallbacks||0,turns:d.turns||0,online:!!d.online&&st.ok,history:Array.isArray(d.history)?d.history:[],busy:false,startedAt:d.startedAt||Date.now(),done:!!d.done};
  if(d.online&&!st.ok){run.msgs.push({who:"sys",en:"Online partner unavailable now — switched to the offline partner. Your conversation so far is kept."})}
  revealed=new Set();composer=app().makeComposer();view={name:"chat"};
  if(run.done){complete();return true}
  renderChat();return true;
}
function start(id){
  const sc=DATA.find(s=>s.id===id);if(!sc)return;
  const d=loadDraft();
  if(d&&d.scId===id&&restoreDraft(d))return;
  const st=onlineAvailable();
  run={sc,nodeId:sc.startNode,msgs:[],mistakes:[],fallbacks:0,turns:0,online:st.ok,history:[],busy:false,startedAt:Date.now(),done:false};
  revealed=new Set();composer=app().makeComposer();
  view={name:"chat"};
  if(run.online){onlineTurn(null)}else{partnerSay(sc.nodes[sc.startNode]);renderChat()}
}
function partnerSay(node){
  run.msgs.push({who:"partner",ko:node.ko,en:node.en});
  run.turns++;
  setTimeout(()=>playLine(node.ko),60);
  if(isTerminal(node))finishSoon();
}
function isTerminal(node){return node&&(node.terminal||node.type==="ending"||!(node.expects&&node.expects.length))}
function currentNode(){return run.sc.nodes[run.nodeId]}
function mcOptions(){
  if(run.online)return run.onlineOpts||[];
  const node=currentNode();if(!node||isTerminal(node))return[];
  const key=run.sc.id+":"+run.nodeId+":"+run.turns;
  if(run.mc&&run.mc.key===key)return run.mc.opts;
  const opts=node.expects.flatMap(x=>(x.chips||[]).map(ch=>({ko:ch.ko,en:ch.en,correct:true})));
  const trap=(TRAPS[run.sc.id]||{})[run.nodeId];
  if(trap)opts.push({ko:trap.ko,en:trap.en,correct:false,whyEn:trap.whyEn,betterKo:trap.betterKo});
  run.mc={key,opts:shuffle(opts)};
  return run.mc.opts;
}
function pickOption(opt){
  if(!run||run.busy||run.done)return;
  if(opt.correct){if(window.__ksbSfx)window.__ksbSfx.correct();run.onlineOpts=[];run.mc=null;sendReply(opt.ko,true);return}
  if(window.__ksbSfx)window.__ksbSfx.wrong();
  // wrong pick: gentle correction, flow continues on same turn
  run.msgs.push({who:"note",ko:opt.betterKo||"",en:(opt.whyEn||"That reply is not natural here.")+(opt.betterKo?" Try: "+opt.betterKo:"")});
  run.mistakes.push({ko:opt.betterKo||opt.ko,en:opt.whyEn||"",said:opt.ko,at:Date.now()});
  recordAdaptive(run.online?"online":run.nodeId,"wrong");
  if(run.online)run.onlineOpts=(run.onlineOpts||[]).filter(o=>o!==opt);
  else if(run.mc)run.mc.opts=run.mc.opts.filter(o=>o!==opt);
  renderChat();
}
function renderChat(){saveDraft();
  const root=$id("convRoot");if(!root||!run)return;
  const node=currentNode();
  const chips=run.done?[]:mcOptions();
  root.innerHTML=`<div class="conv-wrap">
   <div class="conv-head">
     <button class="btn sm ghost" type="button" id="convBack">← Scenarios</button>
     <div><b lang="ko">${E(run.sc.titleKo)}</b> <small>${E(run.sc.titleEn)} · ${run.online?"online AI":"offline"} · ${E(levelLabel())}</small></div>
   </div>
   <div class="conv-chat" id="convChat" aria-live="polite">${run.msgs.map(msgHTML).join("")}
     ${run.busy?`<div class="conv-row partner"><div class="conv-bubble conv-typing">…</div></div>`:""}
   </div>
   ${run.done?"":`<div class="qcard conv-reply">
     ${chips.length?`<p class="hint">Pick a reply — or ignore these and speak/type your own.</p><div class="conv-chips" aria-label="Reply options">${chips.map((ch,i)=>`<button type="button" class="btn conv-chip${run.fallbacks>=2?" glow":""}" data-conv-chip="${i}"><b lang="ko">${E(ch.ko)}</b><small>${E(ch.en)}</small></button>`).join("")}</div>`:""}
     <div class="typebox"><div class="typeout" id="convTypeOut" lang="ko" tabindex="0" aria-label="Your reply in Korean"></div></div>
     <div class="conv-punct">${[".","?","!","~",","].map(p=>`<button type="button" class="btn sm ghost" data-conv-punct="${p}">${p}</button>`).join("")}
       <button class="btn primary" type="button" id="convSend" ${run.busy?"disabled":""}>Send</button></div>
     ${app().hangulKeyboardHTML("convKb")}
   </div>`}
  </div>`;
  const chat=$id("convChat");if(chat)chat.scrollTop=chat.scrollHeight;
  $id("convBack").onclick=()=>{onLeave();view={name:"home"};render()};
  root.querySelectorAll("[data-conv-reveal]").forEach(b=>b.onclick=()=>{revealed.add(b.dataset.convReveal);renderChat()});
  root.querySelectorAll("[data-conv-listen]").forEach(b=>b.onclick=()=>playLine(run.msgs[+b.dataset.convListen].ko));
  root.querySelectorAll("[data-conv-chip]").forEach(b=>b.onclick=()=>pickOption(chips[+b.dataset.convChip]));
  if(!run.done){
    const paint=()=>{const o=$id("convTypeOut");if(o)o.innerHTML=app().typeOutHTML(composer)};
    paint();
    app().wireKeyboard("convKb",composer,()=>{paint();const o=$id("convTypeOut");if(o)o.focus({preventScroll:true})});
    root.querySelectorAll("[data-conv-punct]").forEach(b=>b.onclick=()=>{composer.input(b.dataset.convPunct);paint()});
    $id("convSend").onclick=()=>sendReply(composer.value.trim(),false);
    const out=$id("convTypeOut");
    out.addEventListener("keydown",e=>{
      if(e.key==="Enter"){e.preventDefault();sendReply(composer.value.trim(),false)}
      else if(e.key==="Backspace"){e.preventDefault();composer.backspace();paint()}
      else if(e.key===" "){e.preventDefault();composer.space();paint()}
      else if(app().QWERTY&&app().QWERTY[e.key]){e.preventDefault();composer.input(app().QWERTY[e.key]);paint()}
    });
  }
}
function recordAdaptive(nodeId,outcome){
  try{
    if(window.__ksbAdaptive)window.__ksbAdaptive.record(
      {id:"conv:"+run.sc.id+":"+nodeId,tags:["topic:"+run.sc.id,"skill:production"],skill:"production",level:"A2",difficulty:3},outcome);
    app().noteAnswerDay();
  }catch(e){}
}
function sendReply(text,viaChip){
  if(!run||run.busy||run.done)return;
  text=String(text||"").trim();if(!text)return;
  run.msgs.push({who:"me",ko:text,en:""});
  if(composer)composer.reset();
  if(run.online){run.onlineOpts=[];renderChat();onlineTurn(text);return}
  const node=currentNode();
  const n=norm(text);
  let hit=null;
  for(const x of node.expects||[]){
    if((x.keywords||[]).some(k=>n.includes(norm(k)))){hit=x;break}
  }
  if(!hit){
    const any=(node.expects||[]).find(x=>x.acceptAny);
    if(any)hit=any;
  }
  if(hit){
    if(!viaChip&&window.__ksbSfx)window.__ksbSfx.correct();
    run.fallbacks=0;
    const corr=hit.correction;
    if(corr&&norm(text)!==norm(corr.moreNatural)){
      run.msgs.push({who:"note",ko:corr.moreNatural,en:corr.explanationEn});
      run.mistakes.push({ko:corr.moreNatural,en:corr.explanationEn,said:text,at:Date.now()});
      recordAdaptive(run.nodeId,"close");
    }else recordAdaptive(run.nodeId,viaChip?"hint":"first");
    run.nodeId=hit.next;
    const next=currentNode();
    if(next)partnerSay(next);
  }else{
    if(window.__ksbSfx)window.__ksbSfx.wrong();
    run.fallbacks++;
    recordAdaptive(run.nodeId,"wrong");
    const fb=node.fallback||{ko:"죄송해요, 다시 말씀해 주세요.",en:"Sorry, please say that again."};
    run.msgs.push({who:"partner",ko:fb.ko,en:fb.en});
    setTimeout(()=>playLine(fb.ko),60);
    if(run.fallbacks>=2)run.msgs.push({who:"sys",en:"Hint: tap one of the suggested replies below, or try shorter Korean."});
  }
  renderChat();
}
function finishSoon(){
  if(run.done)return;run.done=true;saveDraft();
  setTimeout(()=>{if(run&&view.name==="chat")complete()},1400);
}
function complete(){
  if(run._completed){view={name:"summary"};renderSummary();return}
  run._completed=true;clearDraft();
  const c=state();const s=c.scenarios[run.sc.id]||(c.scenarios[run.sc.id]={});
  const first=!s.done;
  s.done=true;s.attempts=(s.attempts||0)+1;s.lastAt=Date.now();
  const xp=first?25:10;
  for(const m of run.mistakes){
    if(!c.review.some(r=>r.ko===m.ko))c.review.push({ko:m.ko,en:m.en,at:m.at});
  }
  c.review=c.review.slice(-60);
  app().saveProg();
  try{app().touchStreak()}catch(e){}
  try{run.xp=app().awardXP(xp,null,{mode:"conversation",kind:"production",round:true,correct:true})}catch(e){run.xp=xp}if(window.autoSnap)autoSnap("After 대화 · "+run.sc.titleKo);view={name:"summary"};renderSummary();
}
function summaryPhrases(){
  if(run.sc.summaryPhrases)return run.sc.summaryPhrases;
  const end=Object.values(run.sc.nodes).find(n=>n.summaryPhrases);
  return end?end.summaryPhrases:[];
}
function renderSummary(){
  const root=$id("convRoot");if(!root||!run)return;
  const phrases=summaryPhrases();
  root.innerHTML=`<div class="conv-wrap"><div class="card">
   <span class="eyebrow">Conversation complete</span>
   <h2 lang="ko">${E(run.sc.titleKo)}</h2>
   <p>Nice talking! +${run.xp||0} XP · ${run.turns} partner turns · ${run.mistakes.length} phrase${run.mistakes.length===1?"":"s"} to revisit.</p>
   ${phrases.length?`<h3>Key phrases</h3><ul class="conv-review">${phrases.map(p=>`<li><span lang="ko">${E(p.ko)}</span> <small>${E(p.en)}</small>
     ${hasAudio(p.ko)?`<button type="button" class="btn sm ghost" data-conv-phrase="${E(p.ko)}">▶</button>`:""}</li>`).join("")}</ul>`:""}
   ${run.mistakes.length?`<h3>More natural ways</h3><ul class="conv-review">${run.mistakes.map(m=>`<li><span lang="ko">${E(m.ko)}</span> <small>${E(m.en||"")}</small></li>`).join("")}</ul>`:""}
   <div class="actions">
     <button class="btn primary" type="button" id="convAgain">Talk again</button>
     <button class="btn ghost" type="button" id="convHome">All scenarios</button>
   </div></div></div>`;
  $id("convAgain").onclick=()=>start(run.sc.id);
  $id("convHome").onclick=()=>{view={name:"home"};run=null;render()};
  root.querySelectorAll("[data-conv-phrase]").forEach(b=>b.onclick=()=>playLine(b.dataset.convPhrase));
}
/* ---------- online AI ---------- */
const PROVIDERS={
  gemini:{label:"Gemini (free tier)",url:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",model:"gemini-3.5-flash-lite",shape:"openai"},
  openai:{label:"OpenAI",url:"https://api.openai.com/v1/chat/completions",model:"gpt-6-luna",shape:"openai"},
  anthropic:{label:"Claude",url:"https://api.anthropic.com/v1/messages",model:"claude-haiku-5-5",shape:"anthropic"}
};
function systemPrompt(){
  return `You are ${run.sc.partner.name}, a friendly native Korean ${run.sc.partner.role}, having a daily conversation with a Korean learner at ${levelLabel()} level. Scenario: ${run.sc.titleEn}. ${run.sc.introEn}
Rules: Speak natural spoken Korean, short turns (1-2 sentences), polite 해요체. Keep vocabulary at the learner's level, stretch slightly. Ask one question per turn to keep the conversation going. After about 10 exchanges, wrap up naturally and set done=true.
Reply ONLY with JSON: {"reply_ko":"your Korean reply","reply_en":"natural English translation","correction_ko":"more natural version of the learner's last message, or empty string if it was already natural","correction_en":"one short English explanation of the correction, or empty","done":false,"options":[{"ko":"a natural reply the learner could say next","en":"its English meaning","correct":true},{"ko":"another natural reply","en":"meaning","correct":true},{"ko":"a third natural reply","en":"meaning","correct":true},{"ko":"a plausible but unnatural/wrong reply an A2 learner might say","en":"its literal meaning","correct":false,"whyEn":"one short sentence why it is wrong","betterKo":"the most natural option above"}]}. Always include exactly 4 options (3 correct, 1 wrong) unless done=true, then options may be empty.`;
}
async function onlineTurn(userText){
  const p=prefs(),prov=PROVIDERS[p.provider]||PROVIDERS.gemini,key=getKey(p.provider);
  if(!keyLooksValid(key)){run.busy=false;run.online=false;run.msgs.push({who:"sys",en:KEY_MSG+" Switched to the offline partner."});run.nodeId=run.sc.startNode;partnerSay(currentNode());renderChat();return}
  run.busy=true;renderChat();
  if(userText)run.history.push({role:"user",content:userText});
  const msgs=run.history.length?run.history:[{role:"user",content:"(Start the conversation with a greeting.)"}];
  abortCtl=("AbortController" in window)?new AbortController():null;
  const timer=abortCtl?setTimeout(()=>abortCtl.abort(),30000):null;
  try{
    let res;
    if(prov.shape==="anthropic"){
      res=await fetch(prov.url,{method:"POST",signal:abortCtl?abortCtl.signal:undefined,
        headers:{"Content-Type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({model:prov.model,max_tokens:600,system:systemPrompt(),messages:msgs})});
    }else{
      res=await fetch(prov.url,{method:"POST",signal:abortCtl?abortCtl.signal:undefined,
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},
        body:JSON.stringify({model:prov.model,messages:[{role:"system",content:systemPrompt()}].concat(msgs),
          response_format:{type:"json_object"}})});
    }
    if(!res.ok)throw new Error("HTTP "+res.status);
    const data=await res.json();
    let text="";
    if(prov.shape==="anthropic")text=(data.content||[]).map(b=>b.text||"").join("");
    else text=data.choices&&data.choices[0]&&data.choices[0].message?data.choices[0].message.content:"";
    const parsed=parseAI(text);
    run.history.push({role:"assistant",content:text});
    if(userText){
      if(parsed.correction_ko&&norm(parsed.correction_ko)!==norm(userText)){
        run.msgs.push({who:"note",ko:parsed.correction_ko,en:parsed.correction_en||""});
        run.mistakes.push({ko:parsed.correction_ko,en:parsed.correction_en||"",said:userText,at:Date.now()});
        recordAdaptive("online","close");if(window.__ksbSfx)window.__ksbSfx.wrong();
      }else{recordAdaptive("online","first");if(window.__ksbSfx)window.__ksbSfx.correct()}
    }
    run.msgs.push({who:"partner",ko:parsed.reply_ko,en:parsed.reply_en||""});
    run.onlineOpts=shuffle(parsed.options||[]);
    run.turns++;
    if(hasAudio(parsed.reply_ko))setTimeout(()=>playLine(parsed.reply_ko),60);
    run.busy=false;
    if(parsed.done||run.turns>=12){run.done=true;renderChat();finishSoon();return}
    renderChat();
  }catch(err){
    run.busy=false;
    run.online=false;
    run.msgs.push({who:"sys",en:"Online AI unavailable ("+friendlyAIError(err)+") — switched to the offline partner for this scenario."});
    run.nodeId=run.sc.startNode;
    partnerSay(currentNode());
    renderChat();
  }finally{if(timer)clearTimeout(timer)}
}
function parseAI(text){
  try{
    const m=String(text).match(/\{[\s\S]*\}/);
    const o=JSON.parse(m?m[0]:text);
    if(o.reply_ko){o.options=Array.isArray(o.options)?o.options.filter(x=>x&&typeof x.ko==="string"&&x.ko.trim()).slice(0,4).map(x=>({ko:String(x.ko).slice(0,120),en:String(x.en||"").slice(0,160),correct:x.correct!==false,whyEn:String(x.whyEn||"").slice(0,200),betterKo:String(x.betterKo||"").slice(0,120)})):[];if(!o.options.some(x=>x.correct))o.options=[];return o}
  }catch(e){}
  return{reply_ko:String(text||"죄송해요, 다시 말씀해 주세요.").slice(0,300),reply_en:"",correction_ko:"",correction_en:"",done:false,options:[]};
}
/* ---------- settings ---------- */
function renderSettings(){
  const box=$id("convSettings");if(!box)return;
  const p=prefs(),prov=PROVIDERS[p.provider]||PROVIDERS.gemini;
  const has=!!getKey(p.provider);
  box.innerHTML=`<div class="card setgroup"><h2>Conversation (대화 연습)</h2>
   <div class="setrow"><div class="sl"><b>Partner mode</b><small>Auto uses online AI when a key is saved and you're online; otherwise the offline scripted partner. Scripted mode always works offline.</small></div>
    <div class="seg" role="group" aria-label="Conversation mode">
     ${[["auto","Auto"],["offline","Offline"],["online","Online AI"]].map(([v,t])=>`<button type="button" data-conv-set-mode="${v}" aria-pressed="${p.mode===v}">${t}</button>`).join("")}
    </div></div>
   <div class="setrow"><div class="sl"><b>AI provider</b><small>Gemini has a free tier. Get a key from Google AI Studio, OpenAI, or Anthropic.</small></div>
    <div class="seg" role="group" aria-label="AI provider">
     ${Object.keys(PROVIDERS).map(k=>`<button type="button" data-conv-provider="${k}" aria-pressed="${p.provider===k}">${E(PROVIDERS[k].label)}</button>`).join("")}
    </div></div>
   <div class="setrow"><div class="sl"><b>${E(prov.label)} API key</b>
     <small>${has?"Saved on this device •••• — enter a new key to replace it.":"No key saved yet."}
     The key is stored only in this browser, never in the app itself, and is <b>never included in backups</b> or snapshots. It survives backup import and progress reset; remove it here any time.</small></div>
    <input type="password" id="convKeyInput" autocomplete="off" placeholder="${has?"•••••••• (saved)":"Paste API key"}" aria-label="${E(prov.label)} API key" style="flex:1;min-width:160px">
    <button class="btn sm primary" type="button" id="convKeySave">Save key</button>
    ${has?`<button class="btn sm ghost danger" type="button" id="convKeyClear">Remove key</button>`:""}
   </div>
   <p class="hint">Privacy: in online mode, your Korean replies and the scenario context are sent to ${E(prov.label)} to generate the partner's reply. Nothing is sent in offline mode. Online replies are text-first; voice plays when the line matches a built-in clip.</p>
  </div>`;
  box.querySelectorAll("[data-conv-set-mode]").forEach(b=>b.onclick=()=>{const pp=prefs();pp.mode=b.dataset.convSetMode;savePrefs(pp);renderSettings()});
  box.querySelectorAll("[data-conv-provider]").forEach(b=>b.onclick=()=>{const pp=prefs();pp.provider=b.dataset.convProvider;savePrefs(pp);renderSettings()});
  $id("convKeySave").onclick=()=>{
    const v=cleanKey($id("convKeyInput").value);if(!v)return;
    if(!keyLooksValid(v)){if(window.toast)window.toast(KEY_MSG);return}
    setKey(prefs().provider,v);$id("convKeyInput").value="";
    if(window.toast)window.toast("API key saved on this device");
    renderSettings();
  };
  const clear=$id("convKeyClear");
  if(clear)clear.onclick=()=>{setKey(prefs().provider,"");if(window.toast)window.toast("API key removed");renderSettings()};
}
function onLeave(){saveDraft();
  try{if(abortCtl)abortCtl.abort()}catch(e){}
  try{if(audioEl)audioEl.pause()}catch(e){}
  try{app().micStopAll()}catch(e){}
  if(run)run.busy=false;
  if(view.name==="summary"){view={name:"home"};run=null}
}
window.__ksbConversation={render,onLeave,dashSub,renderSettings,
 resumeInfo(){const d=loadDraft();if(!d)return null;const sc=DATA.find(s=>s.id===d.scId);if(!sc)return null;
  return{title:"대화 · "+sc.titleEn,detail:(d.turns||0)+" turns in"+(d.online?" · online":" · offline"),updatedAt:d.updatedAt||d.startedAt||Date.now()}},
 resume(){const d=loadDraft();if(d&&restoreDraft(d))return;view={name:"home"};render()},
 discard(){clearDraft();run=null;view={name:"home"};render()},cleanKey,keyLooksValid,friendlyAIError,mcOptions,pickOption,parseAI,open(id){if(id)start(id);else{view={name:"home"};render()}}};
})();



/* READING module: 읽기 graded short stories */
(function(){
"use strict";
const $id=id=>document.getElementById(id);
const E=s=>esc(String(s==null?"":s));
const DATA=window.__KSB_READING||[];
const AUDIO=window.__KSB_READING_AUDIO||{};
const app=()=>window.__ksbApp;
const PASS=0.7;
let view={name:"home"};
let run=null; // {st,phase:'read'|'quiz'|'redo'|'summary',qi,order:[],results:{},redo:[],startedAt,readStart}
let revealed=new Set();
let audioEl=null;
let gloss=null; // {ko,en}
function state(){
  const m=app().ensureMeta();
  if(!m.reading||typeof m.reading!=="object")m.reading={};
  const s=m.reading;
  s.items=s.items&&typeof s.items==="object"?s.items:{};
  s.review=Array.isArray(s.review)?s.review:[];
  if(!s.startedAt)s.startedAt=Date.now();
  if(!s.totalReadMs)s.totalReadMs=0;
  return s;
}
function item(id){const s=state();if(!s.items[id])s.items[id]={};return s.items[id]}
function save(){try{app().saveProg()}catch(e){}}
function b1Story(st){return /B1/.test(st.level||"")}
function unlocked(i){
 if(b1Story(DATA[i])&&!(window.__ksbB1&&window.__ksbB1.unlocked()))return false;
 return i===0||!!item(DATA[i-1].id).passedAt}
function dashSub(){
  const s=state();const vis=DATA.filter(st=>(window.__ksbB1&&window.__ksbB1.unlocked())||!b1Story(st));const done=vis.filter(st=>item(st.id).passedAt).length;
  const mins=Math.round((s.totalReadMs||0)/60000);
  return done+" of "+vis.length+" stories passed"+(mins?" · "+mins+" min read":"")+". Short graded stories, tap a word for its meaning.";
}
function playKey(key){
  const _ko=key.startsWith("story:")?((DATA.find(x=>x.id===key.slice(6))||{}).sentences||[]).map(x=>x.ko).join(" "):key.replace(/^(sent|word):/,"");
  if(window.KoreanAudio&&_ko){KoreanAudio.playText(_ko,.9,{});return true}
  const b64=AUDIO[key];if(!b64)return false;
  try{if(audioEl)audioEl.pause();audioEl=new Audio(""+b64);if(window.__ksbApplyAudioSpeed)window.__ksbApplyAudioSpeed(audioEl);audioEl.play();return true}catch(e){return false}
}
function stopAudio(){try{if(audioEl)audioEl.pause()}catch(e){}}
function enHTML(en,id){
  const mode=window.__ksbEnglishMode?window.__ksbEnglishMode():"blur";
  if(mode==="hide")return"";
  if(mode==="show"||revealed.has(id))return`<div class="rdg-en">${E(en)}</div>`;
  return`<button type="button" class="reveal-btn" data-rdg-reveal="${E(id)}" aria-label="Show English translation"><span class="blur-en" aria-hidden="true">${E(en)}</span></button>`;
}
function flushTimer(){
  if(!run||!run.readStart)return;
  const ms=Date.now()-run.readStart;run.readStart=null;
  if(ms<250)return;
  const it=item(run.st.id);it.readMs=(it.readMs||0)+ms;
  const s=state();s.totalReadMs=(s.totalReadMs||0)+ms;s.updatedAt=Date.now();save();
}
function dictMap(st){
  const m={};
  st.dict.forEach(d=>{(d.forms||[]).concat([d.ko]).forEach(f=>{if(!m[f])m[f]=d})});
  return m;
}
function sentenceHTML(st,sent,idx){
  const dm=dictMap(st);
  const toks=sent.ko.split(/\s+/).map(tok=>{
    const bare=tok.replace(/[.,!?…"“”‘’()]/g,"");
    const d=dm[tok]||dm[bare];
    if(d)return`<button type="button" class="rdg-word" data-rdg-word="${E(d.ko)}" data-rdg-en="${E(d.en)}" lang="ko">${E(tok)}</button>`;
    return`<span lang="ko">${E(tok)}</span>`;
  }).join(" ");
  return`<div class="rdg-sent"><p class="rdg-ko">${toks}
    <button type="button" class="btn sm ghost rdg-play" data-rdg-sent="${idx}" aria-label="Listen to this sentence">▶</button></p>
    ${enHTML(sent.en,run.st.id+":"+idx)}</div>`;
}
function render(){
  const root=$id("readingRoot");if(!root)return;
  if(view.name==="story"&&run)return renderStory();
  if(view.name==="quiz"&&run)return renderQuiz(run.feedback||undefined);
  if(view.name==="summary"&&run)return renderSummary();
  const s=state();
  const due=s.review.filter(r=>r.due<=Date.now()).length;
  root.innerHTML=`<div class="rdg-wrap">
   <div class="rdg-head"><div><span class="eyebrow">읽기 · reading</span><h2>Short stories, your level</h2>
   <small>Tap a highlighted word for its meaning and sound. Pass a story (70%+) to unlock the next.${due?" · "+due+" review item"+(due===1?"":"s")+" due":""}</small></div></div>
   <div class="rdg-grid">${DATA.map((st,i)=>({st,i})).filter(({st})=>(window.__ksbB1&&window.__ksbB1.unlocked())||!b1Story(st)).map(({st,i})=>{
     const it=item(st.id),un=unlocked(i);
     const mins=Math.max(1,Math.round(st.wordCount/90));
     return`<div class="card rdg-card"><span class="eyebrow">${E(st.level)} · ${E(st.topic)} · ~${mins} min</span>
      <h2 lang="ko">${E(st.titleKo)}</h2><p>${E(st.titleEn)} · ${st.wordCount} words${it.passedAt?" · ✓ passed ("+Math.round((it.best||0)*100)+"%)":it.attempts?" · best "+Math.round((it.best||0)*100)+"%":""}</p>
      <div class="actions"><button class="btn ${un?"primary":"ghost"}" type="button" data-rdg-open="${E(st.id)}" ${un?"":"disabled"}>${un?((state().draft&&state().draft.storyId===st.id)?"Continue reading":it.passedAt?"Read again":"Start reading"):"🔒 Pass the story before"}</button></div></div>`;
   }).join("")}</div></div>`;
  root.querySelectorAll("[data-rdg-open]").forEach(b=>b.onclick=()=>open(b.dataset.rdgOpen));
}
function saveDraft(){try{if(!run||run.phase==="summary")return;const s=state();
  const core={storyId:run.st.id,phase:run.phase,qi:run.qi,results:run.results,redo:run.redo,order:run.order,redoOrder:run.redoOrder||null,feedback:run.feedback||null,revealed:[...revealed]};
  const sig=JSON.stringify(core);
  const updatedAt=(s.draft&&s.draft._sig===sig&&s.draft.updatedAt)?s.draft.updatedAt:Date.now();
  s.draft={...core,_sig:sig,updatedAt};save()}catch(e){}}
function clearDraft(){try{const s=state();delete s.draft;save()}catch(e){}}
function restoreDraft(d){
  const st=DATA.find(x=>x.id===d.storyId);if(!st)return false;
  const i=DATA.indexOf(st);if(!unlocked(i))return false;
  run={st,phase:["read","quiz","redo"].includes(d.phase)?d.phase:"read",qi:Math.max(0,d.qi||0),
   results:d.results&&typeof d.results==="object"?d.results:{},redo:Array.isArray(d.redo)?d.redo:[],
   order:Array.isArray(d.order)?d.order:[],redoOrder:d.redoOrder||null,feedback:d.feedback||null,readStart:Date.now(),xp:0};
  revealed=new Set(Array.isArray(d.revealed)?d.revealed:[]);gloss=null;
  view={name:run.phase==="read"?"story":"quiz"};render();return true;
}
function open(id){
  const st=DATA.find(x=>x.id===id);if(!st)return;
  const i=DATA.indexOf(st);if(!unlocked(i)){if(window.toast)toast(b1Story(st)?"Locked until B1 is unlocked":"Locked — pass the story before this one first");return}
  const d=state().draft;
  if(d&&d.storyId===id&&restoreDraft(d))return;
  run={st,phase:"read",qi:0,results:{},redo:[],order:[],readStart:Date.now(),xp:0,feedback:null};
  revealed=new Set();gloss=null;view={name:"story"};saveDraft();render();
}
function renderStory(){
  const root=$id("readingRoot"),st=run.st;
  root.innerHTML=`<div class="rdg-wrap">
   <div class="rdg-head"><button class="btn ghost sm" type="button" id="rdgBack">← Stories</button>
    <div><span class="eyebrow">${E(st.level)} · ${E(st.topic)}</span><h2 lang="ko">${E(st.titleKo)}</h2><small>${E(st.titleEn)}</small></div>
    <button class="btn sm" type="button" id="rdgWhole">▶ Whole story</button>
    <button class="btn sm ghost" type="button" id="rdgStop">■ Stop</button></div>
   <div class="card"><span class="eyebrow">New words first</span>
    <div class="rdg-newwords">${st.newWords.map(w=>`<button type="button" class="rdg-newword" data-rdg-word="${E(w.ko)}" data-rdg-en="${E(w.en)}"><span lang="ko">${E(w.ko)}</span><small>${E(w.en)}</small></button>`).join("")}</div></div>
   <div class="card rdg-story">${st.sentences.map((sent,i)=>sentenceHTML(st,sent,i)).join("")}
    <div id="rdgGloss" aria-live="polite">${gloss?glossHTML():""}</div>
    <div class="actions"><button class="btn primary" type="button" id="rdgQuiz">Answer questions →</button></div>
   </div></div>`;
  $id("rdgBack").onclick=()=>{flushTimer();stopAudio();saveDraft();view={name:"home"};run=null;render()};
  $id("rdgWhole").onclick=()=>playKey("story:"+st.id);
  $id("rdgStop").onclick=stopAudio;
  $id("rdgQuiz").onclick=startQuiz;
  bindWords(root);
  root.querySelectorAll("[data-rdg-sent]").forEach(b=>b.onclick=()=>playKey("sent:"+st.sentences[+b.dataset.rdgSent].ko));
  root.querySelectorAll("[data-rdg-reveal]").forEach(b=>b.onclick=()=>{revealed.add(b.dataset.rdgReveal);renderStory()});
}
function glossHTML(){
  return`<div class="rdg-gloss"><b lang="ko">${E(gloss.ko)}</b> <span>${E(gloss.en)}</span>
   <button type="button" class="btn sm ghost" id="rdgGlossPlay">▶</button></div>`;
}
function bindWords(root){
  root.querySelectorAll("[data-rdg-word]").forEach(b=>b.onclick=()=>{
    gloss={ko:b.dataset.rdgWord,en:b.dataset.rdgEn};
    playKey("word:"+gloss.ko);
    const g=$id("rdgGloss");
    if(g){g.innerHTML=glossHTML();const p=$id("rdgGlossPlay");if(p)p.onclick=()=>playKey("word:"+gloss.ko)}
    else if(window.toast)window.toast(gloss.ko+" — "+gloss.en);
  });
}
function shuffledOptions(q){
  return shuffle(q.options.map((text,i)=>({text,i})));
}
function startQuiz(){run.feedback=null;setTimeout(saveDraft,0);
  flushTimer();stopAudio();
  run.phase="quiz";run.qi=0;run.results={};run.redo=[];
  run.order=run.st.questions.map(q=>shuffledOptions(q));
  view={name:"quiz"};renderQuiz();
}
function currentQ(){
  if(run.phase==="redo")return run.redo[run.qi];
  return run.qi;
}
function renderQuiz(feedback){
  const root=$id("readingRoot"),st=run.st;
  const total=run.phase==="redo"?run.redo.length:st.questions.length;
  const qi=currentQ(),q=st.questions[qi];
  const opts=run.phase==="redo"?run.redoOrder[run.qi]:run.order[qi];
  root.innerHTML=`<div class="rdg-wrap"><div class="card">
   <span class="eyebrow">${run.phase==="redo"?"One more try · ":""}Question ${run.qi+1} of ${total} · ${q.type==="vocab"?"Vocabulary":"Comprehension"}</span>
   <h2 class="rdg-q">${E(q.q)}</h2>
   <div class="rdg-opts">${opts.map(o=>{
     let cls="btn rdg-opt";
     if(feedback){if(o.i===q.answer)cls+=" rdg-right";else if(o.i===feedback.picked)cls+=" rdg-wrong"}
     return`<button type="button" class="${cls}" data-rdg-opt="${o.i}" ${feedback?"disabled":""}>${E(o.text)}</button>`;
   }).join("")}</div>
   ${feedback?`<p class="rdg-explain">${feedback.ok?"✓ ":""}${E(q.explain)}</p>
   <div class="actions"><button class="btn primary" type="button" id="rdgNext">${run.qi+1<total?"Next →":"Finish"}</button></div>`:""}
  </div></div>`;
  if(!feedback)root.querySelectorAll("[data-rdg-opt]").forEach(b=>b.onclick=()=>answer(+b.dataset.rdgOpt));
  else $id("rdgNext").onclick=nextQ;
}
function answer(picked){
  const st=run.st,qi=currentQ(),q=st.questions[qi];
  const ok=picked===q.answer;
  if(run.phase==="quiz"){
    run.results[qi]=ok;
    try{
      if(window.__ksbAdaptive)window.__ksbAdaptive.record(
        {id:"read:"+st.id+":q"+qi,tags:["skill:read","topic:"+st.topic],skill:"reading",
         level:st.level,difficulty:2.2+DATA.indexOf(st)*0.18},ok?"first":"wrong");
      app().noteAnswerDay();
    }catch(e){}
    if(!ok){
      run.redo.push(qi);
      const s=state(),key=st.id+":q"+qi;
      const ex=s.review.find(r=>r.key===key);
      if(ex){ex.misses=(ex.misses||0)+1;ex.due=Date.now()+864e5}
      else s.review.push({key,passageId:st.id,kind:q.type,index:qi,due:Date.now()+864e5,misses:1});
      s.review=s.review.slice(-120);
      if(q.type==="vocab"&&window.logMiss){
        const w=st.newWords.find(w=>q.q.includes(w.ko))||st.dict.find(d=>q.q.includes(d.ko));
        if(w)try{window.logMiss({type:"read",feat:"skill:read",ko:w.ko,en:w.en,ans:w.en,wrong:q.options[picked]},false)}catch(e){}
      }
      save();
    }
  }
  run.feedback={ok,picked};saveDraft();
  if(window.__ksbSfx)window.__ksbSfx[ok?"correct":"wrong"]();
  renderQuiz({ok,picked});
}
function nextQ(){run.feedback=null;setTimeout(saveDraft,0);
  const total=run.phase==="redo"?run.redo.length:run.st.questions.length;
  run.qi++;
  if(run.qi<total)return renderQuiz();
  if(run.phase==="quiz"&&run.redo.length){
    run.phase="redo";run.qi=0;
    run.redoOrder=run.redo.map(qi=>{
      let o=shuffledOptions(run.st.questions[qi]);
      const prev=run.order[qi].map(x=>x.i).join(",");
      let guard=0;
      while(o.map(x=>x.i).join(",")===prev&&guard++<8)o=shuffledOptions(run.st.questions[qi]);
      return o;
    });
    return renderQuiz();
  }
  finish();
}
function finish(){
  if(run._finished)return;run._finished=true;clearDraft();
  const st=run.st,it=item(st.id);
  const correct=Object.values(run.results).filter(Boolean).length;
  const score=correct/st.questions.length;
  const passed=score>=PASS,firstPass=passed&&!it.passedAt;
  it.attempts=(it.attempts||0)+1;it.lastScore=score;it.lastAt=Date.now();
  it.best=Math.max(it.best||0,score);
  if(passed){if(!it.passedAt)it.passedAt=Date.now();it.reviewDueAt=Date.now()+14*864e5}
  run.score=score;run.passed=passed;run.correct=correct;
  try{
    try{app().touchStreak()}catch(e2){}
    if(passed){const firstXp=!it.xpAwarded;it.xpAwarded=true;save();run.xp=app().awardXP(firstXp?25:10,null,{mode:"reading",kind:"recognition",feat:"skill:read",correct:true,round:true})}
    else{run.xp=app().awardXP(5,null,{mode:"reading",kind:"recognition",feat:"skill:read",correct:false,round:true})}
  }catch(e){}
  const s=state();s.updatedAt=Date.now();save();if(window.autoSnap)autoSnap("After 읽기 · "+st.titleKo+(passed?"":" (not yet)"));
  view={name:"summary"};renderSummary();
}
function renderSummary(){
  const root=$id("readingRoot"),st=run.st;
  const i=DATA.indexOf(st),next=DATA[i+1];
  root.innerHTML=`<div class="rdg-wrap"><div class="card">
   <span class="eyebrow">${run.passed?"Story passed ✓":"Keep going"}</span>
   <h2 lang="ko">${E(st.titleKo)}</h2>
   <p>${run.correct} of ${st.questions.length} correct (${Math.round(run.score*100)}%)${run.xp?" · +"+run.xp+" XP":""}${run.passed?"":" · 70% passes — read it once more and retry."}</p>
   <h3>New words from this story</h3>
   <div class="rdg-newwords">${st.newWords.map(w=>`<button type="button" class="rdg-newword" data-rdg-word="${E(w.ko)}" data-rdg-en="${E(w.en)}"><span lang="ko">${E(w.ko)}</span><small>${E(w.en)}</small></button>`).join("")}</div>
   <div id="rdgGloss" aria-live="polite"></div>
   <div class="actions">
    ${next&&run.passed?`<button class="btn primary" type="button" id="rdgNextStory">Next story →</button>`:""}
    <button class="btn ${next&&run.passed?"ghost":"primary"}" type="button" id="rdgAgain">${run.passed?"Read again":"Read again and retry"}</button>
    <button class="btn ghost" type="button" id="rdgHome">All stories</button>
   </div></div></div>`;
  bindWords(root);
  const nx=$id("rdgNextStory");if(nx)nx.onclick=()=>open(next.id);
  $id("rdgAgain").onclick=()=>open(st.id);
  $id("rdgHome").onclick=()=>{view={name:"home"};run=null;render()};
}
function onLeave(){flushTimer();saveDraft();stopAudio()}
window.__ksbReading={render,onLeave,dashSub,
  isUnlocked(id){const st=DATA.find(x=>x.id===id);return !!st&&unlocked(DATA.indexOf(st))},
  open(id){if(id)open(id);else{view={name:"home"};render()}},
 resumeInfo(){const d=state().draft;if(!d)return null;const st=DATA.find(x=>x.id===d.storyId);if(!st)return null;
  return{title:"읽기 · "+st.titleEn,detail:d.phase==="read"?"Reading the story":"Questions · "+Object.keys(d.results||{}).length+" answered",updatedAt:d.updatedAt||Date.now()}},
 resume(){const d=state().draft;if(d&&restoreDraft(d))return;view={name:"home"};render()},
 discard(){clearDraft();run=null;view={name:"home"};render()}};
})();


/* FIX-IT module: report wrong audio/English/Korean/answers. Local log only. */
(function(){
"use strict";
const KEY="ksb_fixit_reports";
const REASONS=[["audio","Audio sounds wrong"],["english","English is broken"],["korean","Korean sounds unnatural"],["answer","Answer marked wrong"],["other","Other"]];
const $id=id=>document.getElementById(id);
const E=s=>esc(String(s==null?"":s));
function redact(t){
 return String(t==null?"":t)
  .replace(/Bearer\s+\S+/gi,"[redacted]")
  .replace(/sk-[A-Za-z0-9_-]{16,}/g,"[redacted]")
  .replace(/AIza[A-Za-z0-9_-]{20,}/g,"[redacted]")
  .replace(/key=[^&\s]+/gi,"key=[redacted]")
  .replace(/[A-Za-z0-9._\-+/=]{40,}/g,"[redacted]");
}
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
function saveAll(a){try{localStorage.setItem(KEY,JSON.stringify(a.slice(-200)))}catch(e){}}
function cleanText(el){
 if(!el)return"";
 const c=el.cloneNode(true);
 c.querySelectorAll(".fixit-btn,.actions,kbd,.sr,.reveal-cap,.hk,.typebox,button.rdg-play,.conv-listen,input,textarea,select,[hidden]").forEach(n=>n.remove());
 return redact((c.innerText||c.textContent||"").replace(/\s+/g," ").trim()).slice(0,2000);
}
function firstText(card,sels){
 for(const sel of sels){const el=card.querySelector(sel);if(el){const t=cleanText(el);if(t)return t}}
 return"";
}
function capture(card,kind){
 const ko=firstText(card,[".conv-ko",".rdg-ko",".q-ko",".qsent",".asg-ko",".example .ko","#sentence",".rvbig[lang=ko]",".conv-note span[lang=ko]"]);
 let en="";
 const tr=$id("translation");
 const _hiddenEn=!!card.querySelector(".blur-en:not(.revealed),.translation.blur-en-wrap:not(.revealed),[data-en-hidden]");
 if(kind==="builder"&&tr&&tr.dataset.en&&!_hiddenEn)en=redact(tr.dataset.en);
 if(!en&&!_hiddenEn)en=firstText(card,[".translation",".conv-en",".rdg-en",".blur-en.revealed",".example .en",".hint",".conv-note-en"]);
 en=en.replace(/^English\s*/,"").replace(/^Meant to say\s*/,"");
 const prompt=firstText(card,[".qprompt",".q-prompt",".asg-q",".rdg-q"]);
 const options=[...card.querySelectorAll(".opt,.q-opt,.asg-opt,.rdg-opt,.conv-chip")].map(b=>({
   text:redact((b.innerText||b.textContent||"").replace(/\s+/g," ").trim()).slice(0,300),
   state:b.classList.contains("right")||b.classList.contains("rdg-right")?"correct":b.classList.contains("wrong")||b.classList.contains("rdg-wrong")?"wrong":""
 })).filter(o=>o.text);
 const feedback=firstText(card,[".fb",".q-fb",".asg-fb",".rdg-explain"]);
 const context=firstText(card,[".rvlab",".course-meta",".asg-meta",".eyebrow",".conv-head","h1.scr","h2"]);
 const ids={};
 ["data-rdg-sent","data-rdg-reveal","data-asg-opt","data-course-hear","data-speak","data-conv-listen"].forEach(a=>{
   const el=card.hasAttribute&&card.hasAttribute(a)?card:card.querySelector("["+a+"]");
   if(el)ids[a]=redact(el.getAttribute(a)).slice(0,200);
 });
 return{screen:window.__screen||null,tab:window.__ksbTabName||null,kind,ko,en,prompt,options,feedback,context,ids,
   answered:!!feedback||options.some(o=>o.state),enHidden:_hiddenEn,text:_hiddenEn?cleanText(card).split(en||"\u0000").join(""):cleanText(card)};
}
const MAP=[
 ["builder","#sentenceBar"],["builder","#challenge"],
 ["practice","#ss .qcard"],["practice","#ss .rvcard"],["practice","#pq .qcard"],["practice","#ls .qcard"],
 ["practice","#rdq .qcard"],["practice","#fxq .qcard"],["practice","#rv .rvcard"],["practice","#ms .mitem"],
 ["practice","#typeBox .qcard"],["practice","#speakBox .qcard"],["practice","#gameBox .qcard"],
 ["course","#courseRoot .example"],
 ["conversation","#convRoot .conv-bubble"],["conversation","#convRoot .conv-note"],["conversation","#convRoot .conv-reply"],
 ["reading","#readingRoot .rdg-sent"],["reading","#readingRoot .card"],
 ["assignments","#assignmentsRoot .card"]
];
let pending=null,reason="other";
function ensureDialog(){
 let d=$id("fixitDialog");
 if(d)return d;
 d=document.createElement("dialog");d.id="fixitDialog";
 d.innerHTML=`<h2>⚑ Report this</h2>
  <p class="hint">Saved only in this browser. Nothing is sent anywhere. Export it from Settings when you want it fixed. The report includes the Korean on screen. Hidden/blurred English is not included.</p>
  <div class="fixit-preview" id="fixitPreview"></div>
  <div class="fixit-reasons" id="fixitReasons">${REASONS.map(([v,t])=>`<button type="button" class="btn ghost" data-fixit-reason="${v}" aria-pressed="${v==="other"}">${t}</button>`).join("")}</div>
  <label>Note (optional)<textarea id="fixitNote" placeholder="What's wrong? (don't paste API keys)"></textarea></label>
  <div class="actions"><button type="button" class="btn primary" id="fixitSave">Save report</button>
  <button type="button" class="btn ghost" id="fixitCancel">Cancel</button></div>`;
 document.body.appendChild(d);
 d.querySelectorAll("[data-fixit-reason]").forEach(b=>b.onclick=()=>{
   reason=b.dataset.fixitReason;
   d.querySelectorAll("[data-fixit-reason]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
 });
 $id("fixitCancel").onclick=()=>d.close();
 $id("fixitSave").onclick=()=>{
   if(!pending)return;
   const note=redact($id("fixitNote").value.trim()).slice(0,1000);
   const reports=load();
   reports.push({id:"fx"+Date.now().toString(36),at:new Date().toISOString(),reason,note,...pending});
   saveAll(reports);pending=null;d.close();
   if(window.toast)window.toast("Report saved — export it from Settings");
 };
 return d;
}
function openReport(card,kind){
 pending=capture(card,kind);reason="other";
 const d=ensureDialog();
 d.querySelectorAll("[data-fixit-reason]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.fixitReason==="other")));
 $id("fixitNote").value="";
 $id("fixitPreview").innerHTML=
   (pending.ko?`<div lang="ko"><b>${E(pending.ko)}</b></div>`:"")+
   (pending.en?`<div>${E(pending.en)}</div>`:"")+
   (!pending.ko&&!pending.en?`<div>${E(pending.prompt||pending.text.slice(0,300))}</div>`:"")+
   `<small>${E(pending.screen||"")} · ${E(kind)}</small>`;
 if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","");
 const _sel=d.querySelector('[data-fixit-reason="other"]')||d.querySelector("h2");if(_sel){if(_sel.tagName==="H2")_sel.tabIndex=-1;_sel.focus()}
}
function inject(){
 MAP.forEach(([kind,sel])=>{
  document.querySelectorAll(sel).forEach(card=>{
   if(card.dataset.fixitDone)return;
   if(card.closest("[hidden]"))return;
   if(kind==="course"&&card.querySelector(".vocab-grid")&&!card.querySelector(".q-prompt"))return;
   card.dataset.fixitDone="1";
   const b=document.createElement("button");
   b.type="button";b.className="btn sm ghost fixit-btn";b.textContent="⚑ Report";
   b.setAttribute("aria-label","Report a problem with this");
   b.onclick=e=>{e.stopPropagation();e.preventDefault();openReport(card,kind)};
   card.appendChild(b);
  });
 });
}
let queued=false;
function queue(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;try{inject()}catch(e){}})}
function download(name,text,type){
 const blob=new Blob([text],{type:type||"application/json"});
 const url=URL.createObjectURL(blob);const a=document.createElement("a");
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportJSON(){
 const reports=load().map(r=>JSON.parse(redact(JSON.stringify(r))));
 download("fixit-reports-"+new Date().toISOString().slice(0,10)+".json",
   JSON.stringify({app:"oneul-munjang-fixit",exportedAt:new Date().toISOString(),reports},null,1));
}
function exportText(){
 const reports=load();
 const txt=reports.map((r,i)=>`#${i+1} [${r.at}] ${r.reason} · ${r.screen||""}/${r.kind||""}\nKO: ${r.ko||""}\nEN: ${r.en||""}\nPrompt: ${r.prompt||""}\nOptions: ${(r.options||[]).map(o=>o.text+(o.state?" ("+o.state+")":"")).join(" | ")}\nFeedback: ${r.feedback||""}\nNote: ${r.note||""}\nText: ${r.text||""}`).join("\n\n");
 return redact(txt);
}
function renderSettings(){
 const box=$id("fixitSettings");if(!box)return;
 const reports=load();
 box.innerHTML=`<div class="card setgroup"><h2>⚑ Fix-it reports</h2>
  <div class="setrow"><div class="sl"><b>${reports.length} report${reports.length===1?"":"s"} saved</b>
  <small>Stored only in this browser, not included in backups, never contains your API key. Download the reports and send them to get them fixed.</small></div>
  <button class="btn sm primary" id="fixitExport" type="button" ${reports.length?"":"disabled"}>Download reports</button>
  <button class="btn sm" id="fixitCopy" type="button" ${reports.length?"":"disabled"}>Copy as text</button>
  <button class="btn sm ghost danger" id="fixitClear" type="button" ${reports.length?"":"disabled"}>Clear all</button></div>
  ${reports.length?`<div class="fixit-list">${reports.slice().reverse().map(r=>`<div class="fixit-item">
    <b>${E((REASONS.find(x=>x[0]===r.reason)||[])[1]||r.reason)}</b> <span lang="ko">${E(r.ko||r.prompt||"")}</span>
    <small>${E(r.en||"")} · ${E(r.screen||"")} · ${E(String(r.at||"").slice(0,10))}${r.note?" · "+E(r.note):""}</small>
    <button class="btn sm ghost" type="button" data-fixit-del="${E(r.id)}">Delete</button></div>`).join("")}</div>`:""}
 </div>`;
 const ex=$id("fixitExport");if(ex)ex.onclick=exportJSON;
 const cp=$id("fixitCopy");if(cp)cp.onclick=async()=>{
   const txt=exportText();
   try{await navigator.clipboard.writeText(txt);if(window.toast)window.toast("Reports copied")}
   catch(e){download("fixit-reports.txt",txt,"text/plain")}
 };
 const cl=$id("fixitClear");if(cl)cl.onclick=()=>{
   if(!confirm("Delete all "+reports.length+" fix-it reports? Export first if you still need them."))return;
   saveAll([]);renderSettings();if(window.toast)window.toast("Reports cleared");
 };
 box.querySelectorAll("[data-fixit-del]").forEach(b=>b.onclick=()=>{
   saveAll(load().filter(r=>r.id!==b.dataset.fixitDel));renderSettings();
 });
}
const screens=$id("screens");
if(screens&&window.MutationObserver){
 new MutationObserver(muts=>{
  for(const m of muts){for(const n of m.addedNodes){
   if(n.nodeType===1&&!(n.classList&&n.classList.contains("fixit-btn"))){queue();return}
  }}
 }).observe(screens,{childList:true,subtree:true});
}
queue();
window.__ksbFixit={renderSettings,count:()=>load().length,exportText,_load:load};
})();
