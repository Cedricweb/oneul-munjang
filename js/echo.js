/* ===== Echo: audio-only shadowing (2026-12-31) =====
   Technique (Sami, "How I Self Studied Korean", shadowing chapter):
   listen to a line, repeat it exactly — same tone, same pronunciation —
   and keep repeating the same line until it flows out of your mouth.
   Short daily sessions; vocab and grammar ride along. No scoring:
   optional recording lets you hear yourself back; nothing grades you. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const app=()=>window.__ksbApp||{};

/* A2 lines: natural spoken Korean, one breath each. */
const LINES=[
 {id:"e01",level:"A2",ko:"오늘 날씨가 정말 좋네요.",en:"The weather is really nice today.",tag:"날씨"},
 {id:"e02",level:"A2",ko:"저는 아침마다 커피를 마셔요.",en:"I drink coffee every morning.",tag:"일상"},
 {id:"e03",level:"A2",ko:"어제 친구를 만나서 밥을 먹었어요.",en:"Yesterday I met a friend and we ate together.",tag:"일상"},
 {id:"e04",level:"A2",ko:"내일 비가 올 것 같아요.",en:"It looks like it will rain tomorrow.",tag:"날씨"},
 {id:"e05",level:"A2",ko:"이거 얼마예요? 조금 비싸네요.",en:"How much is this? It's a bit expensive.",tag:"쇼핑"},
 {id:"e06",level:"A2",ko:"저는 한국어를 공부하고 있어요.",en:"I'm studying Korean.",tag:"공부"},
 {id:"e07",level:"A2",ko:"배가 고파서 뭐 좀 먹고 싶어요.",en:"I'm hungry, so I want to eat something.",tag:"음식"},
 {id:"e08",level:"A2",ko:"주말에 집에서 영화 볼 거예요.",en:"This weekend I'll watch a film at home.",tag:"계획"},
 {id:"e09",level:"A2",ko:"그 식당은 맛있는데 사람이 많아요.",en:"That restaurant is good, but it's crowded.",tag:"음식"},
 {id:"e10",level:"A2",ko:"지금 몇 시예요? 벌써 여덟 시예요.",en:"What time is it now? It's already eight.",tag:"일상"},
 {id:"e11",level:"A2",ko:"저는 버스를 타고 회사에 가요.",en:"I take the bus to work.",tag:"이동"},
 {id:"e12",level:"A2",ko:"오늘은 좀 피곤해서 일찍 잘 거예요.",en:"I'm a bit tired today, so I'll sleep early.",tag:"기분"},
 {id:"e13",level:"A2",ko:"한국 음식 중에 김치찌개를 제일 좋아해요.",en:"Of Korean food, I like kimchi stew the most.",tag:"음식"},
 {id:"e14",level:"A2",ko:"비가 와서 우산을 가져왔어요.",en:"It was raining, so I brought an umbrella.",tag:"날씨"},
 {id:"e15",level:"A2",ko:"친구가 다음 주에 한국에 가요.",en:"My friend is going to Korea next week.",tag:"계획"},
 {id:"e16",level:"A2",ko:"저는 운동을 좋아하는데 시간이 없어요.",en:"I like exercising, but I have no time.",tag:"일상"},
 {id:"e17",level:"A2",ko:"이 옷은 예쁘지만 저한테는 조금 커요.",en:"These clothes are pretty, but a bit big on me.",tag:"쇼핑"},
 {id:"e18",level:"A2",ko:"어제 늦게 자서 오늘 아침에 힘들었어요.",en:"I slept late yesterday, so this morning was rough.",tag:"일상"},
 {id:"e19",level:"A2",ko:"내일 시간이 있으면 같이 밥 먹어요.",en:"If you have time tomorrow, let's eat together.",tag:"계획"},
 {id:"e20",level:"A2",ko:"저는 음악을 들으면서 공부해요.",en:"I study while listening to music.",tag:"공부"},
 {id:"e21",level:"A2",ko:"시장에서 사과랑 빵을 샀어요.",en:"I bought apples and bread at the market.",tag:"쇼핑"},
 {id:"e22",level:"A2",ko:"오늘 기분이 좋아서 노래를 불렀어요.",en:"I felt good today, so I sang a song.",tag:"기분"},
 {id:"e23",level:"A2",ko:"역에서 집까지 걸어서 십 분 걸려요.",en:"From the station to my house it's a ten-minute walk.",tag:"이동"},
 {id:"e24",level:"A2",ko:"저는 매운 음식을 잘 못 먹어요.",en:"I can't really eat spicy food.",tag:"음식"},
 {id:"e25",level:"A2",ko:"주말에 뭐 했어요? 집에서 쉬었어요.",en:"What did you do on the weekend? I rested at home.",tag:"일상"},
 {id:"e26",level:"A2",ko:"한국어는 어렵지만 재미있어요.",en:"Korean is hard, but it's fun.",tag:"공부"},
 {id:"e27",level:"A2",ko:"지금 출발하면 늦을 것 같아요.",en:"If we leave now, I think we'll be late.",tag:"이동"},
 {id:"e28",level:"A2",ko:"저는 아침에 일찍 일어나는 게 힘들어요.",en:"Getting up early in the morning is hard for me.",tag:"일상"},
 {id:"e29",level:"A2",ko:"이 영화는 재미있었는데 조금 길었어요.",en:"This film was fun, but a bit long.",tag:"기분"},
 {id:"e30",level:"A2",ko:"내일은 쉬는 날이라서 늦게까지 잘 거예요.",en:"Tomorrow is a day off, so I'll sleep in late.",tag:"계획"},
 {id:"e31",level:"A2",ko:"저는 커피보다 차를 더 좋아해요.",en:"I like tea more than coffee.",tag:"음식"},
 {id:"e32",level:"A2",ko:"길이 막혀서 회의에 늦었어요.",en:"Traffic was bad, so I was late for the meeting.",tag:"이동"},
 {id:"e33",level:"A2",ko:"오늘은 집에서 한국 드라마를 봤어요.",en:"Today I watched a Korean drama at home.",tag:"일상"},
 {id:"e34",level:"A2",ko:"시험이 어려워서 점수가 낮았어요.",en:"The exam was hard, so my score was low.",tag:"공부"},
 {id:"e35",level:"A2",ko:"저는 주말마다 산책을 해요.",en:"I go for a walk every weekend.",tag:"일상"},
 {id:"e36",level:"A2",ko:"감기에 걸려서 오늘은 집에서 쉬어요.",en:"I caught a cold, so I'm resting at home today.",tag:"기분"}
];
const B1_LINES=[
 {id:"b01",level:"B1",ko:"요즘은 바빠서 친구들을 자주 못 만나요.",en:"These days I'm busy, so I can't meet friends often.",tag:"일상"},
 {id:"b02",level:"B1",ko:"생각보다 어려워서 시간이 좀 더 필요해요.",en:"It's harder than I thought, so I need a bit more time.",tag:"공부"},
 {id:"b03",level:"B1",ko:"비가 올 것 같아서 우산을 챙겼어요.",en:"It looked like rain, so I packed an umbrella.",tag:"날씨"},
 {id:"b04",level:"B1",ko:"한국 드라마를 보면서 표현을 많이 배웠어요.",en:"I learned a lot of expressions while watching K-dramas.",tag:"공부"},
 {id:"b05",level:"B1",ko:"주말에는 집에서 쉬는 게 제일 좋아요.",en:"On weekends, resting at home is the best.",tag:"일상"},
 {id:"b06",level:"B1",ko:"그 카페는 조용해서 공부하기에 좋아요.",en:"That cafe is quiet, so it's good for studying.",tag:"장소"},
 {id:"b07",level:"B1",ko:"내일 일찍 일어나야 해서 오늘은 일찍 잘게요.",en:"I have to get up early tomorrow, so I'll sleep early tonight.",tag:"계획"},
 {id:"b08",level:"B1",ko:"처음에는 어려웠는데 지금은 익숙해졌어요.",en:"At first it was hard, but now I've gotten used to it.",tag:"공부"},
 {id:"b09",level:"B1",ko:"돈을 모아서 내년에 한국에 가고 싶어요.",en:"I want to save money and go to Korea next year.",tag:"계획"},
 {id:"b10",level:"B1",ko:"음식이 매워서 물을 많이 마셨어요.",en:"The food was spicy, so I drank a lot of water.",tag:"음식"},
 {id:"b11",level:"B1",ko:"친구가 추천해 줘서 이 영화를 봤어요.",en:"A friend recommended it, so I watched this film.",tag:"기분"},
 {id:"b12",level:"B1",ko:"날씨가 추워지면 감기에 걸리기 쉬워요.",en:"When it gets cold, it's easy to catch a cold.",tag:"날씨"},
 {id:"b13",level:"B1",ko:"운동을 시작한 뒤로 몸이 가벼워졌어요.",en:"Since I started exercising, my body feels lighter.",tag:"건강"},
 {id:"b14",level:"B1",ko:"기다리는 동안 책을 읽으면서 시간을 보냈어요.",en:"While waiting, I spent the time reading a book.",tag:"일상"},
 {id:"b15",level:"B1",ko:"그 이야기는 재미있었지만 결말이 아쉬웠어요.",en:"That story was fun, but the ending was disappointing.",tag:"기분"},
 {id:"b16",level:"B1",ko:"한국어로 말할 때는 천천히 말하는 게 좋아요.",en:"When speaking Korean, it's good to speak slowly.",tag:"공부"},
 {id:"b17",level:"B1",ko:"새로 산 옷이 마음에 들어서 자주 입어요.",en:"I like the clothes I just bought, so I wear them often.",tag:"쇼핑"},
 {id:"b18",level:"B1",ko:"회의가 길어져서 점심을 늦게 먹었어요.",en:"The meeting ran long, so I ate lunch late.",tag:"일상"}
];
const LINES_ALL=LINES.concat(B1_LINES);
const SPEEDS=[0.75,0.9,1,1.2];
const PER_SESSION=5;
const REPEAT_TARGET=2;

function meta(){
 const a=app();const p=a.prog||{};p.meta=p.meta||{};
 const m=p.meta.echo&&typeof p.meta.echo==="object"&&!Array.isArray(p.meta.echo)?p.meta.echo:(p.meta.echo={});
 ["sessions","lines","repeats","flows"].forEach(k=>{m[k]=Math.max(0,Math.min(1e6,Math.floor(+m[k])||0))});
 m.lastAt=Math.max(0,Math.floor(+m.lastAt)||0);
 if(!m.seen||typeof m.seen!=="object"||Array.isArray(m.seen))m.seen={};
 const ids=new Set(LINES_ALL.map(l=>l.id));
 Object.keys(m.seen).forEach(k=>{if(!ids.has(k))delete m.seen[k];
  else m.seen[k]=Math.max(0,Math.min(1e4,Math.floor(+m.seen[k])||0))});
 if(SPEEDS.indexOf(m.speed)<0)m.speed=0.9;
 return m;
}
function save(){try{app().saveProg&&app().saveProg()}catch(e){}}

let root=null,state=null,rec=null;
function stopMic(){if(rec){try{rec.onstop=null;rec.stop()}catch(e){}rec=null}}

function home(){
 stopMic();state=null;
 const m=meta();
 const heard=Object.keys(m.seen).length;
 root.innerHTML=
  '<p class="echo-ko">듣고, 그대로 따라 말해요.</p>'
  +'<p class="hint">Audio-only shadowing: listen to a line, repeat it out loud in the same tone, and keep repeating the same line until it flows. '
  +'The text stays hidden until you reveal it. Recording yourself is optional, just to hear yourself back — nothing scores you. '
  +'Five lines a session, A2 and B1 mixed, each repeated twice; short and daily beats long and rare.</p>'
  +'<div class="echo-speed" role="group" aria-label="Voice speed"><span>Speed</span>'
  +SPEEDS.map(s=>'<button type="button" class="btn sm'+(s===m.speed?" primary":"")+'" data-echo-speed="'+s+'" aria-pressed="'+(s===m.speed)+'">'+s+'×</button>').join("")
  +'</div>'
  +'<div class="a2b1-actions"><button type="button" class="btn primary" data-echo-start>Start echoing</button>'
  +'<span class="hint">'+(m.sessions?("Sessions "+m.sessions+" · lines "+m.lines+" · repeats "+m.repeats+" · heard "+heard+" / "+LINES_ALL.length+" lines"):"Not tried yet")+'</span></div>';
 root.querySelectorAll("[data-echo-speed]").forEach(b=>b.addEventListener("click",()=>{
  meta().speed=parseFloat(b.dataset.echoSpeed);save();home();}));
 root.querySelector("[data-echo-start]").addEventListener("click",start);
}

function start(){
 const m=meta();
 const pick=(pool,n)=>{
  const tiers={};
  shuffle(pool).forEach(l=>{const c=m.seen[l.id]||0;(tiers[c]=tiers[c]||[]).push(l)});
  return Object.keys(tiers).sort((a,b)=>a-b).flatMap(k=>tiers[k]).slice(0,n);
 };
 const queue=shuffle(pick(LINES,3).concat(pick(B1_LINES,2)));
 state={queue:queue,i:0,repeats:0,flows:0,heard:false,revealed:false,playing:false,returned:new Set(),done:0,recUrl:null};
 render();
 prepareNext();
}
function cur(){return state.queue[state.i]}
function prepareNext(){
 try{
  const ka=window.KoreanAudio;
  if(ka&&ka.prepare)ka.prepare(state.queue.slice(state.i,state.i+3).map(l=>l.ko));
 }catch(e){}
}

function render(note){
 stopMic();
 const s=state,l=cur();
 if(!l)return done();
 s.heard=s.heard||false;
 root.innerHTML=
  '<div class="a2b1-head"><button type="button" class="btn sm ghost" data-echo-home>← Echo</button>'
  +'<span>Line '+(s.i+1)+' / '+s.queue.length+' · '+E(l.level)+' · '+E(l.tag)+'</span></div>'
  +'<div class="a2b1-bar"><i style="width:'+Math.round(s.i/s.queue.length*100)+'%"></i></div>'
  +'<div class="echo-stage">'
  +(s.revealed
    ?'<p class="echo-line" lang="ko">'+E(l.ko)+'</p><p class="hint">'+E(l.en)+'</p>'
    :'<p class="echo-hidden" aria-hidden="true">· · ·</p><p class="hint">Listen, then say it back in the same tone. Repeat until it flows.</p>')
  +'</div>'
  +'<div class="a2b1-actions">'
  +'<button type="button" class="btn primary" data-echo-play>'+(s.heard?"↻ Listen again":"▶ Listen")+'</button>'
  +'<span class="hint" data-echo-repeats>Repeat '+Math.min(s.repeats,REPEAT_TARGET)+' / '+REPEAT_TARGET+'</span>'
  +'</div>'
  +'<div class="a2b1-actions">'
  +'<button type="button" class="btn" data-echo-record>● Record yourself (optional)</button>'
  +(s.recUrl?'<audio controls src="'+s.recUrl+'" aria-label="Your recording"></audio>':"")
  +(s.revealed?"":'<button type="button" class="btn" data-echo-reveal>Reveal text</button>')
  +'</div>'
  +'<div data-echo-note aria-live="polite">'+(note?'<p class="hint">'+E(note)+'</p>':"")+'</div>'
  +(s.heard||s.revealed
    ?'<div class="echo-rate"><span>How did it feel?</span>'
     +'<button type="button" class="btn" data-echo-tricky>Still tricky — again later</button>'
     +'<button type="button" class="btn primary" data-echo-flows>It flows → next</button></div>'
    :"");
 root.querySelector("[data-echo-home]").addEventListener("click",home);
 root.querySelector("[data-echo-play]").addEventListener("click",play);
 const rb=root.querySelector("[data-echo-record]");rb.addEventListener("click",()=>recordSay(rb));
 const rv=root.querySelector("[data-echo-reveal]");
 if(rv)rv.addEventListener("click",()=>{s.revealed=true;render()});
 const fl=root.querySelector("[data-echo-flows]");
 if(fl)fl.addEventListener("click",()=>advance(true));
 const tr=root.querySelector("[data-echo-tricky]");
 if(tr)tr.addEventListener("click",()=>advance(false));
}

function note(text){
 const n=root.querySelector("[data-echo-note]");
 if(n)n.innerHTML='<p class="hint">'+E(text)+'</p>';
}

function play(){
 const s=state,l=cur();if(!s||!l||s.playing)return;
 const ka=window.KoreanAudio;
 if(!ka||!ka.playText){
  s.heard=true;render("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice. Reveal the text and read it aloud meanwhile; nothing counts against you.");
  return;
 }
 s.playing=true;
 const btn=root.querySelector("[data-echo-play]");
 if(btn){btn.disabled=true;btn.textContent="… listening";}
 /* exact chosen speed regardless of the global speed setting:
    playBytes does rate*globalSpeed, rawRate skips the /0.9 normaliser */
 const globalSpeed=window.__ksbAudioSpeed?window.__ksbAudioSpeed():1;
 const rate=meta().speed/Math.max(0.1,globalSpeed);
 let settled=false;
 const fail=()=>{
  if(settled)return;settled=true;s.playing=false;s.heard=true;
  render("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice. Reveal the text and read it aloud meanwhile; nothing counts against you.");
 };
 try{
  const pr=ka.playText(l.ko.replace(/[.!?]+$/,""),rate,{rawRate:true,onMissing:fail,onError:fail});
  if(pr&&pr.then)pr.then(res=>{
   if(settled)return;
   if(res&&res.ok){
    settled=true;s.playing=false;s.heard=true;s.repeats++;
    const m=meta();m.repeats++;save();
    render();
   }else if(res&&res.stopped){settled=true;s.playing=false;render()}
   else fail();
  },fail);
  else fail();
 }catch(e){fail()}
}

function recordSay(btn){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){
  note("Recording is not available in this browser. Just say it aloud — that is the practice.");return}
 if(rec){try{rec.stop()}catch(e){}return}
 navigator.mediaDevices.getUserMedia({audio:true}).then(stream=>{
  const chunks=[];const mr=new MediaRecorder(stream);rec=mr;
  btn.textContent="■ Stop recording";
  mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  mr.onstop=()=>{
   rec=null;stream.getTracks().forEach(tr=>tr.stop());
   if(state&&chunks.length){
    if(state.recUrl)URL.revokeObjectURL(state.recUrl);
    state.recUrl=URL.createObjectURL(new Blob(chunks,{type:mr.mimeType||"audio/webm"}));
   }
   render("Now play yourself back and compare with the line. No score, just your ear.");
  };
  mr.start();
  note("Recording… say the line, then tap stop.");
 }).catch(()=>note("Microphone permission was not given — no problem. Saying it aloud is what counts."));
}

function advance(flows){
 const s=state,l=cur();if(!l)return;
 stopMic();
 const m=meta();m.seen[l.id]=(m.seen[l.id]||0)+1;m.lines++;save();
 s.done++;
 if(flows)s.flows++;
 else if(!s.returned.has(l.id)){
  /* tricky lines come back once at the end of the session */
  s.returned.add(l.id);s.queue.push(l);
 }
 if(s.recUrl){URL.revokeObjectURL(s.recUrl);s.recUrl=null} s.i++;s.heard=false;s.revealed=false;s.repeats=0;s.playing=false;
 if(s.i<s.queue.length){render();prepareNext()}
 else done();
}

function done(){
 stopMic();
 const s=state,m=meta();
 m.sessions++;m.flows+=s.flows;m.lastAt=Date.now();save();
 try{app().awardXP&&app().awardXP(10,root,{mode:"echo",kind:"completion",round:true,correct:s.flows===s.done})}catch(e){}
 try{app().touchStreak&&app().touchStreak()}catch(e){}
 try{window.__ksbSnapWhen&&window.__ksbSnapWhen()}catch(e){}
 root.innerHTML='<div class="a2b1-done"><p class="a2b1-ko-big">잘했어요!</p>'
  +'<p>'+s.done+' lines echoed · '+s.flows+' flowing'+(s.done>s.flows?(" · "+(s.done-s.flows)+" to revisit next time"):"")+'</p>'
  +'<p class="hint">Same lines tomorrow will feel easier — that is the technique working.</p>'
  +'<div class="a2b1-actions"><button type="button" class="btn primary" data-echo-again>Echo again</button>'
  +'<button type="button" class="btn" data-echo-home>Done</button></div></div>';
 state=null;
 root.querySelector("[data-echo-again]").addEventListener("click",start);
 root.querySelector("[data-echo-home]").addEventListener("click",home);
}

function init(){
 root=$("echoBox");if(!root||root.dataset.started)return;root.dataset.started=1;meta();home();
}
window.__ksbEcho=init;
document.addEventListener("click",e=>{
 const t=e.target.closest&&e.target.closest('[data-tab="echo"]');
 if(t)setTimeout(init,30);
});
if(document.readyState!=="loading")setTimeout(()=>{const p=$("pane-echo");if(p&&!p.hidden)init()},60);
})();
