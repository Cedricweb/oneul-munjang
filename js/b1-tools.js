
/* No emoji in the interface (2026-12-26): meaningful emoji/symbols -> inline SVG
   line icons, decorative emoji -> deleted, any other emoji -> deleted.
   Runs over all visible text (buttons, headings, messages, badges, game,
   exercises) plus title/aria-label/placeholder/alt attributes, and re-runs
   incrementally on DOM changes so toasts and dynamic screens are covered.
   Data, wording, saved format and answer checking are untouched: only the
   rendered text nodes are swapped, after the app has rendered them.
   Text the user is typing (input/textarea values) is never touched. */
(function(){
 var P={
 dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/>',
 store:'<path d="M4 7l1.5-3h13L20 7M4 7v13h16V7M4 7h16M9 20v-6h6v6"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 head:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="1"/><rect x="17" y="14" width="4" height="7" rx="1"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 unlock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
 check:'<path d="M4 12.5l5 5L20 6.5"/>',
 checkcircle:'<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5.5"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 star:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.8 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z"/>',
 diamond:'<path d="M12 3l7 9-7 9-7-9z"/>',
 flag:'<path d="M5 21V4m0 1h12l-3 4 3 4H5"/>',
 play:'<path d="M7 4l13 8-13 8z"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 stop:'<rect x="6" y="6" width="12" height="12" rx="1"/>',
 cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
 chat:'<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/>',
 book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 cards:'<rect x="4" y="6" width="13" height="15" rx="2"/><path d="M8 6V4h12v13h-2"/>',
 hospital:'<rect x="5" y="4" width="14" height="17"/><path d="M12 8v8M8 12h8M9 21v-4h6v4"/>',
 train:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/><circle cx="9" cy="14" r=".8" fill="currentColor"/><circle cx="15" cy="14" r=".8" fill="currentColor"/>',
 car:'<path d="M4 16l2-7h12l2 7M4 16h16v4h-2v-2H6v2H4z"/><circle cx="8" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>',
 puzzle:'<path d="M9 4h6v4a2 2 0 1 0 4 0h1v6h-4a2 2 0 1 0 0 4h4v2H9v-4a2 2 0 1 0-4 0H4V8h5z"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
 sprout:'<path d="M12 21v-8M12 13c0-4 3-7 8-7 0 5-3 8-8 7zM12 11C12 7 9 4 4 4c0 5 3 8 8 7z"/>',
 flame:'<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.5 8 13 5 12 3z"/>',
 crown:'<path d="M4 18h16M4 18l-1-9 6 4 3-7 3 7 6-4-1 9z"/>',
 home:'<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
 gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
 refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/>',
 skull:'<path d="M12 3a8 8 0 0 1 8 8c0 3-2 5-4 6v3H8v-3C6 16 4 14 4 11a8 8 0 0 1 8-8z"/><circle cx="9" cy="11" r="1" fill="currentColor"/><circle cx="15" cy="11" r="1" fill="currentColor"/>',
 walk:'<circle cx="13" cy="4" r="1.6"/><path d="M13 7l-2 5 3 3v6M11 12l-3 2M14 15l-4 2-1 4"/>',
 party:'<path d="M5 21L9 9l6 6zM9 9c-2-3 1-6 4-5M15 15c3 2 6-1 5-4"/>',
 game:'<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4"/><circle cx="16" cy="11.5" r=".8" fill="currentColor"/><circle cx="18.5" cy="14" r=".8" fill="currentColor"/>',
 bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10c-.7.6-1 1.2-1 2H9c0-.8-.3-1.4-1-2a6 6 0 0 1 4-10z"/>',
 half:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 1 0-18z" fill="currentColor" stroke="none"/>',
 circle:'<circle cx="12" cy="12" r="8"/>',
 back:'<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
 heart:'<path d="M12 20.5S3.5 15.5 3.5 9.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.9c0 5.9-8.5 10.9-8.5 10.9z"/>',
 heartbreak:'<path d="M12 20.5S3.5 15.5 3.5 9.6A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.9c0 5.9-8.5 10.9-8.5 10.9z"/><path d="M12 7l-1.5 3 2.5 2-2 3"/>',
 warn:'<path d="M12 4L2.5 20h19z"/><path d="M12 10v4.5M12 17.2h.01"/>',
 keyboard:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 11h.01M11 11h.01M15 11h.01M7 14.5h10"/>',
 backspace:'<path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',
 coffee:'<path d="M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a3 3 0 0 1 0 6h-2M8 3v2M12 3v2"/>',
 food:'<path d="M4 12h16a8 8 0 0 1-16 0zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4M5 21h14"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
 shirt:'<path d="M8 4L3 8l3 3v9h12v-9l3-3-5-4a4 4 0 0 1-8 0z"/>',
 film:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M7 5v14M17 5v14M3 15h4M17 15h4"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
 offline:'<path d="M5 10a10 10 0 0 1 14 0M8.5 13.5a5.5 5.5 0 0 1 7 0M12 17h.01M4 4l16 16"/>',
 radio:'<circle cx="12" cy="12" r="2"/><path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M6 18a9 9 0 0 1 0-12M18 6a9 9 0 0 1 0 12"/>',
 recycle:'<path d="M7 19a4 4 0 0 1-3.5-6L7 7M7 7H4M7 7l2-3M17 5a4 4 0 0 1 3.5 6L17 17M17 17h3M17 17l-2 3M9 21h6"/>'
 };
 /* emoji/symbol -> [icon, filled, colour class, label when it stands alone] */
 var MAP={
 '🎲':['dice',0,'','Random'],'🏪':['store',0,'','Store'],'🎤':['mic',0,'','Microphone'],
 '🎙':['mic',0,'','Microphone'],'🎧':['head',0,'','Listening'],'🔒':['lock',0,'','Locked'],
 '🔓':['unlock',0,'','Unlocked'],'✓':['check',0,'ok','Correct'],'✔':['check',0,'ok','Correct'],
 '✅':['checkcircle',0,'ok','Done'],'✗':['x',0,'bad','Wrong'],'✕':['x',0,'','Closed'],
 '✖':['x',0,'bad','Wrong'],'★':['star',1,'','Star'],'☆':['star',0,'','Empty star'],
 '⭐':['star',1,'','Star'],'◆':['diamond',0,'','Points'],'⚑':['flag',0,'','Report'],
 '▶':['play',0,'','Play'],'⏸':['pause',0,'','Pause'],'■':['stop',1,'','Stop'],
 '📅':['cal',0,'','Calendar'],'🗓':['cal',0,'','Calendar'],'💬':['chat',0,'','Conversation'],
 '📖':['book',0,'','Reading'],'🎯':['target',0,'','Target'],'🃏':['cards',0,'','Flashcards'],
 '🏥':['hospital',0,'','Hospital'],'🚇':['train',0,'','Subway'],'🚕':['car',0,'','Taxi'],
 '🧩':['puzzle',0,'','Build'],'📊':['chart',0,'','Stats'],'📈':['chart',0,'','Progress'],
 '🌱':['sprout',0,'','Progress'],'🌳':['sprout',0,'','Skill tree'],'🔥':['flame',0,'','Combo'],
 '👑':['crown',0,'','Keystone'],'⌂':['home',0,'','Home'],'🔍':['search',0,'','Search'],
 '⚙':['gear',0,'','Settings'],'🔧':['gear',0,'','Fix it'],'↻':['refresh',0,'','Refresh'],
 '☠':['skull',0,'','Corrupted'],'🚶':['walk',0,'','Walking'],'🎉':['party',0,'','Well done'],
 '🎮':['game',0,'','Game'],'💡':['bulb',0,'','Hint'],'◐':['half',0,'','Half'],
 '●':['circle',1,'','Done'],'○':['circle',0,'','Not done'],'↩':['back',0,'','Review'],
 '♥':['heart',1,'bad','Heart'],'💔':['heartbreak',0,'bad','Out of hearts'],
 '⚠':['warn',0,'warn','Warning'],'⌨':['keyboard',0,'','Keyboard'],
 '⌫':['backspace',0,'','Backspace'],'☕':['coffee',0,'','Café'],'🍚':['food',0,'','Restaurant'],
 '🧭':['compass',0,'','Directions'],'👕':['shirt',0,'','Clothes'],'🎬':['film',0,'','K-drama'],
 '🌐':['globe',0,'','Online'],'📴':['offline',0,'','Offline'],'📡':['radio',0,'','Online only'],
 '♻':['recycle',0,'','Reuse check'],'🟢':['circle',1,'ok','Online'],
 '🔵':['circle',1,'blue','Offline'],'✨':['star',0,'','New'],'💪':['flame',0,'','Keep going']
 };
 /* decorative in titles/messages: deleted, wording around them carries the meaning */
 var RE=/(\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\u2300-\u23FF\u25A0-\u25FF\u203C\u2049\u3030\u303D\u3297\u3299\u21A9\u21BB](?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?(?:\u200D[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2640\u2642](?:\uFE0F)?)*|\uFE0F|\u200D)/gu;
 var ATTRS=['title','aria-label','placeholder','alt'];
 var busy=false,queue=[],scheduled=false;
 function iconEl(spec,alone){
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('class','gh-ic'+(spec[1]?' fill':'')+(spec[2]?' '+spec[2]:''));
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('focusable','false');
  if(alone&&spec[3]){s.setAttribute('role','img');s.setAttribute('aria-label',spec[3]);}
  else s.setAttribute('aria-hidden','true');
  s.innerHTML=P[spec[0]]||P.circle;return s;
 }
 function specFor(seq){
  if(MAP[seq])return MAP[seq];
  var first=String.fromCodePoint(seq.codePointAt(0));
  if(MAP[first])return MAP[first];
  return null;
 }
 function cleanText(t){
  return t.replace(RE,function(seq){
   if(seq==='♯')return '#';
   return '';
  }).replace(/[ \t]{2,}/g,' ').replace(/ ([,.;:!?%)\]])/g,'$1').replace(/([([]) /g,'$1').trim();
 }
 function processTextNode(n){
  var t=n.nodeValue;if(!t)return;
  RE.lastIndex=0;if(!RE.test(t))return;
  var parent=n.parentNode;if(!parent)return;
  if(parent.closest&&parent.closest('script,style,textarea,input,.gh-ic'))return;
  if(parent.closest&&parent.closest('option')){n.nodeValue=cleanText(t);return;}
  var inSvg=parent.closest&&parent.closest('svg');
  if(inSvg){
   /* Skill-tree <text>: icon-only labels become nested SVG siblings;
      emoji next to words is deleted, the words carry the meaning. */
   var txt=parent.closest('text');
   var rest=t.replace(RE,'').trim();
   if(txt&&rest===''){
    var specs=(t.match(RE)||[]).map(specFor).filter(Boolean);
    var fs=parseFloat(txt.getAttribute('font-size'))||40;
    var x=parseFloat(txt.getAttribute('x'))||0;
    var y=parseFloat(txt.getAttribute('y'))||0;
    var size=Math.min(fs,52);
    specs.forEach(function(spec,idx){
     var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     svg.setAttribute('class','gh-ic-tree'+(spec[1]?' fill':'')+(spec[2]?' '+spec[2]:''));
     svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
     svg.setAttribute('width',size);svg.setAttribute('height',size);
     svg.setAttribute('x',x-size/2+(idx-(specs.length-1)/2)*(size+4));
     svg.setAttribute('y',y-size*0.82);
     svg.innerHTML=P[spec[0]]||P.circle;
     txt.parentNode.insertBefore(svg,txt);
    });
   }
   n.nodeValue=t.replace(RE,function(seq){return seq==='♯'?'#':'';});
   return;
  }
  var container=(parent.closest&&parent.closest('button,a,[role="button"]'))||parent;
  var alone=container.textContent.replace(RE,'').trim()==='';
  var frag=document.createDocumentFragment(),last=0,m;
  RE.lastIndex=0;
  while((m=RE.exec(t))){
   var seq=m[0];
   if(m.index>last)frag.appendChild(document.createTextNode(t.slice(last,m.index)));
   if(seq==='♯'){frag.appendChild(document.createTextNode('#'));}
   else{
    var spec=specFor(seq);
    if(spec)frag.appendChild(iconEl(spec,alone));
    /* no spec: decorative or unknown emoji -> deleted */
   }
   last=m.index+seq.length;
  }
  if(last<t.length)frag.appendChild(document.createTextNode(t.slice(last)));
  parent.replaceChild(frag,n);
 }
 function processAttrs(el){
  if(!el.getAttribute)return;
  ATTRS.forEach(function(a){
   var v=el.getAttribute(a);if(!v)return;
   RE.lastIndex=0;if(!RE.test(v))return;
   var nv=cleanText(v);
   if(nv!==v)el.setAttribute(a,nv);
  });
 }
 function scan(root){
  if(!root)return;
  if(root.nodeType===3){processTextNode(root);return;}
  if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
  if(root.nodeType===1)processAttrs(root);
  var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(processTextNode);
  if(root.querySelectorAll)root.querySelectorAll('[title],[aria-label],[placeholder],[alt]').forEach(processAttrs);
 }
 function flush(){
  scheduled=false;if(busy)return;busy=true;
  try{var items=queue;queue=[];items.forEach(scan);}
  finally{busy=false;}
  if(queue.length)schedule();
 }
 function schedule(){
  if(scheduled)return;scheduled=true;
  if(window.queueMicrotask)queueMicrotask(flush);else setTimeout(flush,0);
 }
 function run(){queue.push(document.body||document.documentElement);flush();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
 var mo=new MutationObserver(function(records){
  if(busy)return;
  records.forEach(function(r){
   if(r.type==='characterData')queue.push(r.target);
   else if(r.type==='attributes')queue.push(r.target);
   else r.addedNodes.forEach(function(n){queue.push(n);});
  });
  if(queue.length)schedule();
 });
 mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,
  attributes:true,attributeFilter:ATTRS});
 window.ghIcon=function(name,filled,label){
  var spec=[name,filled?1:0,'',label||''];
  var s=iconEl(spec,!!label);return s.outerHTML;
 };
})();


/* Visual only: mirror existing sidebar XP bar width into top level pill. */
(function(){
 function sync(){
  var i=document.querySelector('.side-xp .meter>i'),pill=document.getElementById('xpPill');
  if(i&&pill)pill.style.setProperty('--xp-pct',i.style.width||'0%');
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync);else sync();
 new MutationObserver(function(){requestAnimationFrame(sync);}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['style']});
})();


/* Visual only: color existing strength bars by their existing width. */
(function(){
 function paint(){
  document.querySelectorAll('.meter.sgmeter>i').forEach(function(i){
   var w=parseFloat(i.style.width)||0;
   i.style.background=w>=80?'var(--ok)':w>=50?'var(--warn)':'var(--bad)';
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paint);else paint();
 new MutationObserver(function(){requestAnimationFrame(paint);}).observe(document.documentElement,{childList:true,subtree:true});
})();


/* B1-B2 features + B1 Entry Test (2026-12-27) */
(function(){
"use strict";
const DATA={"library":[{"answer":0,"id":"lib_a2p_01","level":"A2+","options":["An extra apple","A bag of onions","A warm bowl of soup","A small umbrella"],"question":"What did the shop owner give Minji for free?","text":"토요일 아침에 민지는 집 근처 시장에 갔어요. 채소 가게에서 당근과 양파를 샀는데, 주인아저씨가 사과를 하나 더 주셨어요. 집에 돌아오는 길에 비가 오기 시작해서 편의점에서 우산을 샀어요. 저녁에는 산 채소로 따뜻한 수프를 만들어 가족과 함께 먹었어요.","title":"토요일 시장"},{"answer":1,"id":"lib_a2p_02","level":"A2+","options":["He had lost his bus card at home","The bus arrived later than usual","His class started earlier than usual","The driver took a much longer road"],"question":"Why was Jihoon worried this morning?","text":"지훈이는 매일 버스를 타고 학교에 가요. 오늘은 버스가 늦게 와서 수업에 조금 늦을 것 같았어요. 다행히 기사님이 지름길로 가 주셔서 제시간에 도착했어요. 지훈이는 내일부터는 조금 더 일찍 집을 나서기로 했어요.","title":"늦은 버스"},{"answer":2,"id":"lib_a2p_03","level":"A2+","options":["She now works only on weekdays","She stopped drinking coffee completely","She learned to enjoy talking with people","She moved to a cafe in another town"],"question":"What changed for Sua through this job?","text":"수아는 주말마다 작은 카페에서 일해요. 처음에는 커피를 만드는 것이 어려웠지만 이제는 익숙해졌어요. 단골손님들은 수아의 이름을 기억하고 반갑게 인사해요. 수아는 이 일을 하면서 사람들과 이야기하는 것을 더 좋아하게 됐어요.","title":"카페에서 일하기"},{"answer":3,"id":"lib_a2p_04","level":"A2+","options":["They cooked lunch by the river","They went home because of the rain","They met again the following month","They rented bicycles and rode by the river"],"question":"What did they do after lunch?","text":"지난 일요일에 친구들과 한강 공원에서 소풍을 했어요. 아침에는 하늘이 맑아서 기분이 아주 좋았어요. 점심을 먹은 뒤에는 자전거를 빌려 강 옆을 달렸어요. 집에 갈 때는 모두 피곤했지만 다음 달에 또 만나기로 했어요.","title":"한강 소풍"},{"answer":0,"id":"lib_a2p_05","level":"A2+","options":["Another student told him a seat would open","He arrived before the library opened","He studied standing by the window","A librarian found him an empty room"],"question":"How did Taemin get a seat?","text":"태민이는 시험공부를 하려고 도서관에 갔어요. 조용한 자리를 찾았지만 사람이 많아서 자리가 거의 없었어요. 창가 자리에 앉은 학생이 곧 떠난다고 알려 줘서 잠깐 기다렸어요. 덕분에 태민이는 저녁까지 집중해서 공부할 수 있었어요.","title":"도서관 자리"},{"answer":1,"id":"lib_a2p_06","level":"A2+","options":["Her friend asked for a drink","The sauce was too spicy at first","She wanted to make the dish sweeter","There was not enough water left"],"question":"Why did Haeun add milk to the dish?","text":"하은이는 친구의 생일을 위해 집에서 떡볶이를 만들었어요. 처음에는 양념이 너무 매워서 우유를 조금 넣었어요. 친구는 맛이 딱 좋다면서 두 그릇이나 먹었어요. 하은이는 다음에는 김밥도 만들어 보겠다고 약속했어요.","title":"친구를 위한 요리"},{"answer":2,"id":"lib_b1_01","level":"B1","options":["Being very close to the subway station","Having many large shops nearby","Exercising in the park each morning","Living in a much bigger house"],"question":"What does the writer like most about the new neighbourhood?","text":"지난달에 우리 가족은 더 조용한 동네로 이사했어요. 새 집은 지하철역에서 조금 멀지만 공원이 가까워서 산책하기 좋아요. 처음 며칠은 물건을 어디에 뒀는지 몰라서 불편했어요. 이제는 동네 가게들도 익숙해져서 생활이 훨씬 편해졌어요. 특히 아침마다 공원에서 운동하는 시간이 가장 마음에 들어요.","title":"새 동네로 이사"},{"answer":3,"id":"lib_b1_02","level":"B1","options":["Buy many books for himself","Take a trip with his friends","Save all of it for university","Buy a small gift for his parents"],"question":"What does Hyunwoo plan to do with his first pay?","text":"현우는 서점에서 아르바이트를 하기 위해 면접을 봤어요. 사장님은 책을 좋아하는지, 주말에도 일할 수 있는지 물어보셨어요. 현우는 긴장했지만 솔직하게 대답하려고 노력했어요. 며칠 뒤에 합격했다는 연락을 받고 너무 기뻤어요. 그는 첫 월급으로 부모님께 작은 선물을 사 드릴 계획이에요.","title":"서점 면접"},{"answer":0,"id":"lib_b1_03","level":"B1","options":["Sleep enough and exercise regularly","Stop eating dinner every evening","Stay in hospital for several days","Take strong medicine every morning"],"question":"What did the doctor advise?","text":"어머니는 요즘 자주 피곤하다고 하셔서 병원에 가셨어요. 의사는 잠을 충분히 자고 운동을 꾸준히 하라고 조언했어요. 다행히 검사 결과에는 큰 문제가 없었어요. 그날부터 어머니는 저녁 식사 후에 삼십 분씩 걷기 시작하셨어요. 가족들도 함께 걸으면서 이야기를 나누는 시간이 늘었어요.","title":"어머니의 검사"},{"answer":1,"id":"lib_b1_04","level":"B1","options":["They swam in the sea every day","A changed plan led to new experiences","The hotel gave them a free room","They met famous people on the island"],"question":"Why did the trip become special?","text":"여름휴가 때 친구와 제주도에 다녀왔어요. 첫날에는 비가 와서 계획했던 바다 수영을 하지 못했어요. 대신 작은 박물관에 가서 섬의 역사에 대해 배웠어요. 다음 날 날씨가 맑아져서 오름에 올라 바다를 한눈에 볼 수 있었어요. 일정이 바뀌었지만 오히려 더 특별한 여행이 됐어요.","title":"제주도 여행"},{"answer":2,"id":"lib_b1_05","level":"B1","options":["It takes too much of her weekend","She wants to stop singing with them","She learns a lot from the experience","It is still very awkward every week"],"question":"How does Minseo feel about volunteering?","text":"민서는 매주 토요일에 노인 복지관에서 봉사 활동을 해요. 처음에는 무슨 말을 해야 할지 몰라서 어색했어요. 하지만 할머니들과 함께 노래를 부르면서 조금씩 친해졌어요. 이제는 그분들이 민서가 오기를 기다리신다고 해요. 민서는 봉사하면서 오히려 자신이 더 많이 배운다고 느껴요.","title":"토요일 봉사"},{"answer":3,"id":"lib_b1_06","level":"B1","options":["Bought a new phone right away","Stayed at home and slept all day","Borrowed a phone from a friend","Read books and went for walks"],"question":"What did the writer do while the phone was being repaired?","text":"어제 휴대폰 화면이 깨져서 수리점에 맡겼어요. 직원은 고치는 데 이틀 정도 걸린다고 했어요. 휴대폰이 없으니 친구들과 연락하기가 불편했어요. 대신 책을 읽고 산책을 하면서 시간을 보냈어요. 휴대폰을 다시 받았을 때는 화면이 새것처럼 깨끗했어요.","title":"깨진 휴대폰"},{"answer":0,"id":"lib_b2_01","level":"B2","options":["To balance flexibility and communication","To make employees work longer hours","To close their offices completely soon","To stop employees working from home"],"question":"According to the text, why do some companies choose two office days a week?","text":"최근 많은 회사가 재택근무를 허용하면서 일하는 방식이 달라지고 있다. 집에서 일하면 출퇴근 시간을 아낄 수 있어 생활에 여유가 생긴다. 반면에 동료들과 직접 만나지 못해 의사소통이 어려워질 때도 있다. 그래서 일부 회사는 일주일에 이틀만 출근하는 방식을 선택하고 있다. 중요한 것은 각자의 상황에 맞는 균형을 찾는 일이다.","title":"재택근무와 균형"},{"answer":1,"id":"lib_b2_02","level":"B2","options":["The owner moved to another city","Customers decreased after a large mart opened","The building became too old to use safely","The bakery stopped selling bread to locals"],"question":"Why did the bakery close?","text":"우리 동네에서 이십 년 동안 문을 열었던 빵집이 지난달에 문을 닫았다. 대형 마트가 생긴 뒤로 손님이 조금씩 줄어들었기 때문이다. 주인 할머니는 마지막 날에 단골손님들에게 작은 빵을 나눠 주셨다. 동네 사람들은 아쉬워하면서도 그동안 고마웠다는 인사를 전했다. 그 자리에 새 카페가 들어선다고 하지만 옛 빵집의 맛은 쉽게 잊히지 않을 것이다.","title":"닫힌 동네 빵집"}],"reading":[{"passage":"도서관 이용 시간이 다음 달부터 바뀝니다. 평일에는 아침 아홉 시부터 밤 열 시까지 문을 엽니다. 주말에는 오후 여섯 시에 문을 닫으니 시간을 미리 확인해 주세요. 책을 빌릴 때는 학생증이나 신분증을 꼭 가져와야 합니다.","questions":[{"answer":0,"options":["At six in the evening","At ten in the evening","At nine in the morning","At twelve at noon"],"q":"When does the library close on weekends?"},{"answer":1,"options":["A notebook and a pen","A student card or ID","Money for a deposit","A library membership form"],"q":"What must visitors bring to borrow a book?"}],"type":"notice"},{"passage":"이번 주 토요일에 아파트 엘리베이터를 점검합니다. 오전 열 시부터 오후 두 시까지 엘리베이터를 사용할 수 없습니다. 무거운 짐이 있으면 그 전에 옮기는 것이 좋습니다. 불편을 드려서 죄송하지만 안전을 위해 협조해 주세요.","questions":[{"answer":2,"options":["Because the building is closed","Because it is too crowded","Because it is being inspected","Because the power is off all day"],"q":"Why can residents not use the elevator on Saturday morning?"}],"type":"notice"},{"passage":"안녕하세요, 김 선생님. 다음 주 회의 시간을 바꾸고 싶어서 메일을 보냅니다. 화요일 오후에는 다른 일정이 있어서 참석하기 어려울 것 같습니다. 수요일 오전이나 목요일 오후는 어떠신가요? 편한 시간을 알려 주시면 감사하겠습니다.","questions":[{"answer":3,"options":["The meeting room is unavailable","The writer is going on a trip","The teacher asked to move it","The writer has another schedule"],"q":"Why does the writer want to change the meeting time?"},{"answer":0,"options":["Wednesday morning or Thursday afternoon","Tuesday morning or Friday afternoon","Monday afternoon or Wednesday evening","Thursday morning or Friday morning"],"q":"Which times does the writer suggest instead?"}],"type":"email"},{"passage":"주문하신 책이 오늘 출발했습니다. 배송은 보통 이틀이나 사흘 정도 걸립니다. 주소가 잘못되었으면 오늘 안에 알려 주세요. 책을 받은 뒤에 문제가 있으면 교환해 드리겠습니다.","questions":[{"answer":1,"options":["Wait until the book arrives","Contact the shop today","Return the book by post","Order the book again"],"q":"What should the customer do if the address is wrong?"}],"type":"email"},{"passage":"오늘은 오랜만에 친구를 만나서 한강 근처를 걸었다. 날씨가 따뜻해서 사람들이 자전거를 타거나 돗자리를 펴고 쉬고 있었다. 우리는 카페에서 커피를 마시면서 그동안 못 한 이야기를 나눴다. 집에 돌아오는 길에 마음이 한결 가벼워진 것 같았다.","questions":[{"answer":2,"options":["They rode bicycles together","They had a picnic by the river","They walked and talked over coffee","They watched a film together"],"q":"What did the writer do with the friend?"},{"answer":3,"options":["Tired and hungry","Worried about work","Disappointed with the day","Lighter in mood"],"q":"How did the writer feel on the way home?"}],"type":"diary"},{"passage":"요즘 아침에 일찍 일어나려고 노력하고 있다. 처음에는 힘들었지만 일주일쯤 지나니 몸이 조금 익숙해졌다. 아침에 책을 읽거나 가볍게 운동을 하면 하루가 더 길게 느껴진다. 내일은 일어나자마자 휴대폰을 보지 않으려고 한다.","questions":[{"answer":0,"options":["Getting up early feels a bit easier","Reading in the morning feels harder","The day feels much shorter now","Exercise has become unnecessary"],"q":"What change has the writer noticed after a week?"}],"type":"diary"},{"passage":"서울시는 다음 달부터 버스 요금을 조금 올리기로 했습니다. 교통카드로 타면 지금보다 백 원 더 비싸집니다. 시는 버스 기사들의 월급과 연료비가 올랐기 때문이라고 설명했습니다. 시민들은 부담이 커진다며 아쉬워하고 있습니다.","questions":[{"answer":1,"options":["More people are riding buses","Wages and fuel costs have risen","New buses were bought recently","The subway fare also went up"],"q":"Why is the bus fare going up, according to the city?"},{"answer":2,"options":["They mostly welcome it","They have not heard about it","They feel the burden is growing","They asked for the increase"],"q":"How do citizens feel about the increase?"}],"type":"news_brief"},{"passage":"어제 밤 부산에서 강한 비가 내려 일부 도로가 물에 잠겼습니다. 다행히 다친 사람은 없었지만 출근길 교통이 많이 느려졌습니다. 기상청은 오늘 오후까지 비가 계속될 것이라고 말했습니다. 운전하는 사람들은 속도를 줄이고 조심해야 합니다.","questions":[{"answer":3,"options":["Snow made driving dangerous","A fire closed several roads","Strong wind broke many signs","Heavy rain flooded some roads"],"q":"What happened in Busan last night?"}],"type":"news_brief"},{"passage":"새로 문을 연 빵집에서 이번 주말에 할인 행사를 합니다. 모든 빵을 이십 퍼센트 싸게 살 수 있습니다. 아침 일곱 시 전에 오면 따뜻한 커피를 무료로 드립니다. 재료가 떨어지면 행사가 일찍 끝날 수 있으니 서둘러 오세요.","questions":[{"answer":0,"options":["A free warm coffee","A free loaf of bread","A discount coupon","A free cake slice"],"q":"What do customers get if they come before seven in the morning?"},{"answer":1,"options":["The shop may close for repairs","The ingredients may run out","Too few customers may come","The weather may turn bad"],"q":"Why might the event end early?"}],"type":"advertisement"},{"passage":"한국어를 혼자 공부하기 어렵다면 저희 학원에 오세요. 초보자를 위한 수업은 매주 월요일과 수요일 저녁에 있습니다. 선생님이 발음과 문법을 쉽게 설명해 주고 숙제도 꼼꼼히 봐 줍니다. 첫 수업은 무료이니 부담 없이 신청해 보세요.","questions":[{"answer":2,"options":["Every weekday afternoon","On Tuesday and Thursday mornings","On Monday and Wednesday evenings","Only on weekend mornings"],"q":"When are the beginner classes held?"}],"type":"advertisement"},{"passage":"먼저 냄비에 물을 넣고 끓이세요. 물이 끓으면 면과 스프를 함께 넣으세요. 삼 분쯤 더 끓인 뒤에 계란을 넣으면 더 맛있습니다. 너무 오래 끓이면 면이 부드러워지니 시간을 잘 지키세요.","questions":[{"answer":3,"options":["Before the water boils","Together with the soup powder","After turning off the heat","After boiling for about three minutes"],"q":"When should the egg be added?"},{"answer":0,"options":["The noodles become too soft","The soup becomes too salty","The egg does not cook well","The water disappears quickly"],"q":"What happens if it boils for too long?"}],"type":"instructions"},{"passage":"새 휴대폰을 처음 켜면 언어를 선택하는 화면이 나옵니다. 언어를 고른 뒤에는 와이파이에 연결하세요. 그다음에 계정에 로그인하면 사진과 연락처를 옮길 수 있습니다. 설정이 끝나면 비밀번호를 만들어서 휴대폰을 안전하게 지키세요.","questions":[{"answer":1,"options":["Apps and games only","Photos and contacts","Messages and emails only","Music and videos only"],"q":"What can users move after logging in to their account?"}],"type":"instructions"},{"passage":"어제 본 영화는 생각보다 훨씬 재미있었다. 배우들의 연기가 자연스러웠고 이야기도 지루하지 않았다. 다만 중간 부분이 조금 길어서 졸릴 뻔했다. 그래도 마지막 장면이 인상적이라서 친구에게 추천하고 싶다.","questions":[{"answer":2,"options":["The famous director","The short running time","The natural acting and story","The beautiful music"],"q":"What did the writer like about the film?"},{"answer":3,"options":["The ending was confusing","The story was too simple","The actors spoke too quietly","The middle part felt a bit long"],"q":"What was the writer's complaint?"}],"type":"review"},{"passage":"이 식당은 가격이 비싸지 않은데 양이 많아서 자주 온다. 특히 김치찌개는 맵지 않고 깊은 맛이 난다. 점심시간에는 사람이 많아서 기다려야 할 때가 있다. 그래도 직원들이 친절해서 기다리는 시간이 아깝지 않다.","questions":[{"answer":0,"options":["It has large portions at fair prices","It is near the writer's office","It is never crowded at lunch","It serves many foreign dishes"],"q":"Why does the writer often come to this restaurant?"}],"type":"review"},{"passage":"내일은 전국이 대체로 맑겠지만 아침에는 안개가 끼겠습니다. 낮 기온은 오늘보다 조금 올라서 따뜻하겠습니다. 다만 바람이 강하게 불어서 체감 온도는 낮을 수 있습니다. 모레부터는 구름이 많아지고 비가 올 가능성이 있습니다.","questions":[{"answer":1,"options":["Rainy across the country","Foggy in the morning","Snowy and very cold","Clear with no wind"],"q":"What will the weather be like tomorrow morning?"},{"answer":2,"options":["Because of morning fog","Because of thick clouds","Because of strong wind","Because of sudden rain"],"q":"Why might it feel colder than the actual temperature?"}],"type":"weather_forecast"},{"passage":"이번 토요일 일정은 다음과 같습니다. 오전 아홉 시에 학교 앞에서 모여서 버스를 탑니다. 박물관에 도착한 뒤에는 두 시간 동안 전시를 봅니다. 점심을 먹고 오후 세 시쯤 학교로 돌아올 예정입니다.","questions":[{"answer":3,"options":["At the museum entrance","In the school cafeteria","At the bus station","In front of the school"],"q":"Where do people meet on Saturday?"}],"type":"schedule"},{"passage":"지민아, 나 지금 지하철을 놓쳐서 조금 늦을 것 같아. 다음 열차가 십 분 뒤에 오니까 먼저 카페에 들어가 있어. 도착하면 바로 전화할게. 미안해, 커피는 내가 살게.","questions":[{"answer":0,"options":["The sender missed the subway","The sender lost the way","The sender is stuck in traffic","The sender forgot the meeting"],"q":"Why will the sender be late?"},{"answer":1,"options":["Wait at the station","Go into the cafe first","Buy coffee for both of them","Call when she arrives"],"q":"What does the sender ask Jimin to do?"}],"type":"message"},{"passage":"엄마, 오늘 회사 일이 늦게 끝나서 저녁을 밖에서 먹고 갈게요. 걱정하지 마시고 먼저 식사하세요. 집에 가는 길에 우유랑 과일을 사 갈게요. 열 시쯤 도착할 것 같아요.","questions":[{"answer":2,"options":["Bread and cheese","Rice and vegetables","Milk and fruit","Coffee and cake"],"q":"What will the sender buy on the way home?"}],"type":"message"},{"passage":"제주도에 다녀온 지 벌써 한 달이 지났다. 여행 중에 가장 좋았던 곳은 바다가 보이는 작은 카페였다. 창가에 앉아서 커피를 마시며 파도 소리를 듣는 시간이 참 평화로웠다. 다음에 또 가면 그 카페에서 하루 종일 책을 읽고 싶다.","questions":[{"answer":3,"options":["A famous beach","A mountain trail","A traditional market","A small cafe by the sea"],"q":"What place did the writer like most on the trip?"},{"answer":0,"options":["Read a book at that cafe all day","Swim in the sea all day","Visit a different island","Take photos of the waves"],"q":"What does the writer want to do next time?"}],"type":"blog_post"},{"passage":"집에서 빵을 만들기 시작한 지 석 달이 되었다. 처음에는 반죽이 너무 질어서 실패한 적이 많았다. 지금은 레시피를 보지 않아도 기본 빵은 만들 수 있다. 주말마다 가족들이 맛있게 먹어 주니 계속 만들고 싶어진다.","questions":[{"answer":1,"options":["The oven was too small","The dough was too wet","The bread burned easily","The ingredients were expensive"],"q":"What problem did the writer have at first?"}],"type":"blog_post"},{"passage":"저는 어릴 때부터 그림 그리는 것을 좋아했습니다. 대학에서는 디자인을 공부했지만 졸업 후에는 작은 출판사에서 일했습니다. 그 경험 덕분에 책 표지를 디자인하는 일을 시작하게 되었습니다. 지금은 프리랜서로 일하면서 제 그림책도 준비하고 있습니다.","questions":[{"answer":2,"options":["Through a friend's introduction","Through a design contest","Through work at a small publisher","Through an online course"],"q":"How did the interviewee start designing book covers?"},{"answer":3,"options":["A design exhibition","A university lecture","A new publishing company","A picture book of their own"],"q":"What is the interviewee preparing now?"}],"type":"interview"},{"passage":"민수는 비 오는 날 우산 없이 집을 나섰다. 버스 정류장까지 뛰었지만 옷이 다 젖어 버렸다. 그때 옆에 있던 할머니가 우산을 같이 쓰자고 했다. 민수는 감사하다고 말하며 할머니의 가방을 들어 드렸다.","questions":[{"answer":0,"options":["To share her umbrella","To lend him a coat","To call a taxi for him","To give him a towel"],"q":"What did the grandmother offer Minsu?"}],"type":"narrative"},{"passage":"수아는 시험 전날 밤늦게까지 공부했다. 너무 피곤해서 아침에 늦게 일어날 뻔했다. 다행히 친구가 전화로 깨워 줘서 제시간에 학교에 도착했다. 시험을 마친 뒤 수아는 친구에게 점심을 사 주었다.","questions":[{"answer":1,"options":["She took a taxi to school","Her friend woke her by phone","Her alarm rang twice","She ran all the way there"],"q":"How did Sua manage to arrive at school on time?"},{"answer":2,"options":["She went home to sleep","She studied with her friend","She bought her friend lunch","She called her parents"],"q":"What did Sua do after the exam?"}],"type":"narrative"},{"passage":"저는 재택근무가 더 많아져야 한다고 생각합니다. 출퇴근 시간이 줄면 가족과 보내는 시간이 늘어납니다. 물론 동료들과 직접 만나서 이야기하는 것도 중요합니다. 그래서 일주일에 이삼 일은 집에서 일하는 방식이 가장 좋다고 봅니다.","questions":[{"answer":3,"options":["Working from home every day","Working only on weekends","Working at the office every day","Working from home two or three days a week"],"q":"What working style does the writer think is best?"}],"type":"opinion"},{"passage":"요즘 아이들은 휴대폰을 너무 오래 보는 것 같다. 재미있는 영상이 많으니 이해는 하지만 눈 건강이 걱정된다. 부모가 시간을 정해 주고 함께 책을 읽는 습관을 만들면 좋겠다. 무조건 못 보게 하는 것보다 규칙을 같이 정하는 편이 낫다.","questions":[{"answer":0,"options":["Children's eye health","Children's school grades","The price of phones","The quality of videos"],"q":"What does the writer worry about?"},{"answer":1,"options":["Banning phones completely","Making rules together with children","Buying cheaper phones","Watching videos with children"],"q":"What solution does the writer prefer?"}],"type":"opinion"},{"passage":"기차와 버스는 각각 장단점이 있습니다. 기차는 빠르고 편하지만 표값이 비싼 편입니다. 버스는 가격이 싸고 가는 곳이 많지만 길이 막히면 늦어질 수 있습니다. 시간이 급하면 기차를, 돈을 아끼고 싶으면 버스를 타는 것이 좋습니다.","questions":[{"answer":2,"options":["When you are in a hurry","When the road is crowded","When you want to save money","When you want more comfort"],"q":"According to the passage, when is the bus a good choice?"}],"type":"comparison"},{"passage":"한국어 단어를 외울 때는 예문과 함께 공부하는 것이 좋습니다. 단어만 외우면 금방 잊어버리기 쉽습니다. 하루에 열 개씩 꾸준히 복습하면 한 달에 삼백 개를 외울 수 있습니다. 틀린 단어는 따로 적어 두고 주말에 다시 보세요.","questions":[{"answer":3,"options":["Tests only ask about sentences","Example sentences are shorter","Grammar becomes unnecessary","Words alone are easily forgotten"],"q":"Why does the writer recommend studying with example sentences?"},{"answer":0,"options":["Write them down and review them on the weekend","Skip them and move on","Memorize them ten times at once","Ask a teacher about each one"],"q":"What should learners do with words they got wrong?"}],"type":"how_to"},{"passage":"다음 달부터 우리 동네에 새 도서관이 문을 엽니다. 어린이를 위한 공간과 공부방이 따로 마련되어 있습니다. 개관 첫 주에는 작가와의 만남 행사가 열립니다. 자세한 일정은 동네 게시판에서 확인할 수 있습니다.","questions":[{"answer":1,"options":["A reading contest","A meeting with an author","A children's drawing class","A book sale"],"q":"What event will be held in the first week?"}],"type":"announcement"},{"passage":"학교 축제가 다음 주 금요일에 열립니다. 학생들은 반마다 음식 부스나 공연을 준비하고 있습니다. 비가 오면 행사는 체육관으로 옮겨서 진행합니다. 학부모님들도 오실 수 있으니 많은 참여 부탁드립니다.","questions":[{"answer":2,"options":["The festival is cancelled","It is postponed a week","It moves to the gym","Only performances continue"],"q":"What happens if it rains on the festival day?"},{"answer":3,"options":["Teachers from other schools","Former students only","Local shop owners","Parents"],"q":"Who is invited to the festival besides students?"}],"type":"announcement"},{"passage":"사랑하는 할머니께. 요즘 날씨가 추운데 건강은 어떠세요? 저는 새 직장에 잘 적응하고 있어서 걱정하지 않으셔도 돼요. 다음 달 휴가에 고향에 내려가서 맛있는 것도 사 드릴게요. 그때까지 따뜻하게 입고 다니세요.","questions":[{"answer":0,"options":["Visit their hometown on holiday","Start a new job","Move to a new house","Take grandmother on a trip"],"q":"What does the writer plan to do next month?"}],"type":"letter"},{"passage":"오늘 드디어 마라톤을 완주했다. 작년에는 십 킬로미터도 힘들었는데 꾸준히 연습하니 가능해졌다. 응원해 준 친구들 덕분에 마지막까지 포기하지 않았다. 내년에는 기록을 조금 더 줄이는 것이 목표다.","questions":[{"answer":1,"options":["New running shoes","Friends who cheered them on","Good weather that day","A professional coach"],"q":"What helped the writer finish the marathon?"},{"answer":2,"options":["To run a longer race","To run with friends","To improve their record a little","To train every single day"],"q":"What is the writer's goal for next year?"}],"type":"social_media_post"},{"passage":"최근 조사에 따르면 대학생 열 명 중 일곱 명이 아르바이트를 하고 있습니다. 가장 큰 이유는 생활비를 벌기 위해서였습니다. 아르바이트를 하는 학생들은 공부에 쓸 시간이 부족하다고 답했습니다. 그래도 사회 경험을 쌓을 수 있어서 만족한다는 의견도 많았습니다.","questions":[{"answer":3,"options":["To gain social experience","To pay for travel","To meet new people","To earn living expenses"],"q":"What is the main reason students work part-time?"}],"type":"survey_report"}],"grammar":[{"examples":[{"en":"He said he is not coming to work tomorrow.","ko":"그는 내일 회사에 안 온다고 했어요."},{"en":"The teacher asked whether we had done the homework.","ko":"선생님이 숙제를 했냐고 물어보셨어요."},{"en":"Mom told me to go to bed early.","ko":"엄마가 일찍 자라고 하셨어요."}],"exercises":[{"accept":["그녀가 오늘 바쁘다고 했어요.","그녀는 오늘 바쁘다고 했어요.","그녀가 오늘 바쁘다고 말했어요."],"answer":"그녀가 오늘 바쁘다고 했어요.","prompt":"Translate: She said she is busy today."},{"accept":["친구가 점심을 먹었냐고 물어봤어요.","친구가 점심 먹었냐고 물어봤어요.","친구가 점심을 먹었냐고 물었어요."],"answer":"친구가 점심을 먹었냐고 물어봤어요.","prompt":"Translate: My friend asked if I had eaten lunch."},{"accept":["선생님이 조용히 하라고 하셨어요.","선생님이 조용히 하라고 했어요.","선생님께서 조용히 하라고 하셨어요."],"answer":"선생님이 조용히 하라고 하셨어요.","prompt":"Translate: The teacher told us to be quiet."}],"explain":"Report what someone said instead of quoting them directly. Statements use -다고 하다 (adjectives too, nouns use -(이)라고 하다), questions use -냐고 묻다, commands use -(으)라고 하다, and suggestions use -자고 하다. Past statements keep the past inside: -았다고/었다고 하다.","id":"indirect-speech","title":"간접 화법"},{"examples":[{"en":"The door was opened by the wind.","ko":"문이 바람에 열렸어요."},{"en":"This book is read by many people.","ko":"이 책은 많은 사람들에게 읽혀요."},{"en":"The thief was caught by the police.","ko":"도둑이 경찰에게 잡혔어요."}],"exercises":[{"accept":["창문이 닫혔어요.","창문이 닫혀 있어요."],"answer":"창문이 닫혔어요.","prompt":"Translate: The window was closed."},{"accept":["이 노래는 많은 사람들에게 사랑받아요.","이 노래는 많은 사람들에게 사랑을 받아요."],"answer":"이 노래는 많은 사람들에게 사랑받아요.","prompt":"Translate: This song is loved by many people."},{"accept":["역에서 지갑을 도둑맞았어요.","지갑을 역에서 도둑맞았어요."],"answer":"역에서 지갑을 도둑맞았어요.","prompt":"Translate: I had my wallet stolen at the station."}],"explain":"The subject receives the action instead of doing it. Some verbs add -이/히/리/기 (열다 becomes 열리다, 잡다 becomes 잡히다), others use -어지다 or 되다. The person or thing doing the action is marked with 에게 or 에 의해.","id":"passive","title":"피동 표현"},{"examples":[{"en":"Mom fed the child some milk.","ko":"엄마가 아이에게 우유를 먹였어요."},{"en":"The teacher seated the students.","ko":"선생님이 학생들을 앉혔어요."},{"en":"I made my younger sibling clean the room.","ko":"저는 동생에게 방을 청소하게 했어요."}],"exercises":[{"accept":["저는 동생에게 설거지를 하게 했어요.","동생에게 설거지를 하게 했어요.","저는 동생에게 설거지하게 했어요."],"answer":"저는 동생에게 설거지를 하게 했어요.","prompt":"Translate: I made my younger brother wash the dishes."},{"accept":["그녀는 아기를 일찍 재웠어요.","아기를 일찍 재웠어요."],"answer":"그녀는 아기를 일찍 재웠어요.","prompt":"Translate: She put the baby to sleep early."},{"accept":["그 사진을 보여 주세요.","그 사진 보여 주세요.","그 사진을 보여주세요."],"answer":"그 사진을 보여 주세요.","prompt":"Translate: Please show me that photo."}],"explain":"Make or let someone do something. Some verbs add -이/히/리/기/우/구/추 (먹다 becomes 먹이다, 자다 becomes 재우다), and any verb can use -게 하다. The person made to act is usually marked with 에게 or 을/를.","id":"causative","title":"사동 표현"},{"examples":[{"en":"I have been to Korea before.","ko":"한국에 가 본 적이 있어요."},{"en":"I have never tried spicy food.","ko":"매운 음식을 먹어 본 적이 없어요."},{"en":"Have you ever seen that movie?","ko":"그 영화를 본 적이 있어요?"}],"exercises":[{"accept":["거기에 한 번 가 본 적이 있어요.","거기 한 번 가 본 적이 있어요.","거기에 한 번 가본 적이 있어요."],"answer":"거기에 한 번 가 본 적이 있어요.","prompt":"Translate: I have been there once before."},{"accept":["말을 타 본 적이 없어요.","말을 타본 적이 없어요."],"answer":"말을 타 본 적이 없어요.","prompt":"Translate: I have never ridden a horse."},{"accept":["유명한 사람을 만나 본 적이 있어요?","유명한 사람을 만나본 적이 있어요?","유명한 사람을 만난 적이 있어요?"],"answer":"유명한 사람을 만나 본 적이 있어요?","prompt":"Translate: Have you ever met a famous person?"}],"explain":"Say whether you have ever had an experience. Attach -(으)ㄴ 적이 있다 (have done it before) or -(으)ㄴ 적이 없다 (have never done it) to a verb stem. It often pairs with -어 보다 for trying something.","id":"experience","title":"-(으)ㄴ 적이 있다/없다"},{"examples":[{"en":"I should have brought an umbrella.","ko":"우산을 가져올걸 그랬다."},{"en":"I should have gone to bed early yesterday.","ko":"어제 일찍 잘걸 그랬다."},{"en":"I should have bought those clothes. I regret it.","ko":"그 옷을 살걸 그랬다. 후회돼."}],"exercises":[{"accept":["더 공부할걸 그랬다.","공부를 더 할걸 그랬다."],"answer":"더 공부할걸 그랬다.","prompt":"Translate: I should have studied more."},{"accept":["그렇게 많이 먹지 말걸 그랬다.","많이 먹지 말걸 그랬다."],"answer":"그렇게 많이 먹지 말걸 그랬다.","prompt":"Translate: I should not have eaten so much."},{"accept":["택시를 탈걸 그랬다.","택시 탈걸 그랬다."],"answer":"택시를 탈걸 그랬다.","prompt":"Translate: I should have taken a taxi."}],"explain":"Express regret about the past: I should have done that. It is casual spoken Korean, often said to yourself. For the opposite regret, I should not have done that, use -지 말걸 그랬다.","id":"regret","title":"-(으)ㄹ걸 그랬다"},{"examples":[{"en":"This restaurant is tasty, but a bit expensive.","ko":"이 식당은 맛있는데 좀 비싸요."},{"en":"It was clear in the morning, but then it rained in the afternoon.","ko":"아침에는 맑더니 오후에 비가 왔어요."},{"en":"Because I lost my phone, I could not get in touch.","ko":"휴대폰을 잃어버리는 바람에 연락을 못 했어요."}],"exercises":[{"accept":["가고 싶은데 시간이 없어요.","가고 싶은데 시간 없어요."],"answer":"가고 싶은데 시간이 없어요.","prompt":"Translate: I want to go, but I have no time."},{"accept":["그는 열심히 공부하더니 시험에 합격했어요.","열심히 공부하더니 시험에 합격했어요."],"answer":"그는 열심히 공부하더니 시험에 합격했어요.","prompt":"Translate: He studied hard, and then he passed the exam."},{"accept":["버스를 놓치는 바람에 늦었어요.","버스 놓치는 바람에 늦었어요."],"answer":"버스를 놓치는 바람에 늦었어요.","prompt":"Translate: Because I missed the bus, I was late."}],"explain":"Three connectors that look alike but differ. -는데 gives background or a soft contrast (but, and yet). -더니 reports a change or result you observed, usually about someone else or the weather. -는 바람에 gives an unexpected cause, usually with a bad result, like because of that, unfortunately.","id":"background-observation-cause","title":"-는데 / -더니 / -는 바람에"},{"examples":[{"en":"I study while listening to music.","ko":"음악을 들으면서 공부해요."},{"en":"We talked while drinking coffee.","ko":"커피를 마시면서 이야기했어요."},{"en":"She greeted us while smiling.","ko":"웃으면서 인사했어요."}],"exercises":[{"accept":["운동하면서 음악을 들어요.","저는 운동하면서 음악을 들어요."],"answer":"운동하면서 음악을 들어요.","prompt":"Translate: I listen to music while I exercise."},{"accept":["그녀는 웃으면서 이야기했어요.","웃으면서 이야기했어요.","그녀는 웃으면서 말했어요."],"answer":"그녀는 웃으면서 이야기했어요.","prompt":"Translate: She talked while smiling."},{"accept":["먹으면서 휴대폰을 보지 마세요.","밥을 먹으면서 휴대폰을 보지 마세요.","먹으면서 휴대폰 보지 마세요."],"answer":"먹으면서 휴대폰을 보지 마세요.","prompt":"Translate: Do not look at your phone while eating."}],"explain":"Do two things at the same time, with the same subject in both parts. Attach -(으)면서 to a verb stem: the first action happens while the second one does.","id":"while-doing","title":"-(으)면서"},{"examples":[{"en":"Because it is raining, I am staying home.","ko":"비가 오기 때문에 집에 있어요."},{"en":"Because there is an exam, I have to study.","ko":"시험이 있기 때문에 공부해야 해요."},{"en":"Because that person is kind, they are popular.","ko":"그 사람은 친절하기 때문에 인기가 많아요."}],"exercises":[{"accept":["피곤하기 때문에 쉬고 싶어요.","피곤하기 때문에 쉬고 싶습니다."],"answer":"피곤하기 때문에 쉬고 싶어요.","prompt":"Translate: Because I am tired, I want to rest."},{"accept":["시간이 없기 때문에 서둘러야 해요.","시간이 없기 때문에 서둘러야 돼요."],"answer":"시간이 없기 때문에 서둘러야 해요.","prompt":"Translate: Because there is no time, we have to hurry."},{"accept":["가격이 비싸기 때문에 사지 않았어요.","가격이 비싸기 때문에 안 샀어요.","비싸기 때문에 사지 않았어요."],"answer":"가격이 비싸기 때문에 사지 않았어요.","prompt":"Translate: Because the price was expensive, I did not buy it."}],"explain":"Give a reason, more formal and written than -아/어서. Attach -기 때문에 to a verb or adjective stem, and use noun + 때문에 after nouns. Unlike -아/어서, the main clause can be a command or suggestion.","id":"because-formal","title":"-기 때문에"},{"examples":[{"en":"I ended up living in Korea.","ko":"한국에서 살게 됐어요."},{"en":"Hearing that news made me cry.","ko":"그 소식을 듣고 울게 됐어요."},{"en":"I will be starting work at a new company next month.","ko":"다음 달부터 새 회사에서 일하게 됐어요."}],"exercises":[{"accept":["한국 음식을 좋아하게 됐어요.","한국 음식을 좋아하게 되었어요."],"answer":"한국 음식을 좋아하게 됐어요.","prompt":"Translate: I came to like Korean food."},{"accept":["주말에도 일하게 됐어요.","주말에도 일하게 되었어요."],"answer":"주말에도 일하게 됐어요.","prompt":"Translate: I ended up working on weekends too."},{"accept":["거기에서 다시 만나게 됐어요.","거기서 다시 만나게 됐어요.","거기에서 다시 만나게 되었어요."],"answer":"거기에서 다시 만나게 됐어요.","prompt":"Translate: We came to meet again there."}],"explain":"Come to be in a situation, or end up doing something, often through circumstances rather than your own plan. It also softens news about a change, like starting a new job or moving.","id":"come-to-be","title":"-게 되다"},{"examples":[{"en":"It will probably rain tomorrow, so take an umbrella.","ko":"내일 비가 올 텐데 우산을 가져가세요."},{"en":"That person is probably busy, so is it okay to call?","ko":"그 사람은 바쁠 텐데 전화해도 돼요?"},{"en":"The roads will probably be congested, so leave early.","ko":"길이 막힐 텐데 일찍 출발하세요."}],"exercises":[{"accept":["내일 추울 텐데 따뜻하게 입으세요.","내일은 추울 텐데 따뜻하게 입으세요."],"answer":"내일 추울 텐데 따뜻하게 입으세요.","prompt":"Translate: It will probably be cold tomorrow, so dress warmly."},{"accept":["바쁠 텐데 나중에 전화합시다.","그녀는 바쁠 텐데 나중에 전화합시다.","바쁠 텐데 나중에 전화해요."],"answer":"바쁠 텐데 나중에 전화합시다.","prompt":"Translate: She will probably be busy, so let us call later."},{"accept":["영화가 재미있을 텐데 같이 볼까요?","영화 재미있을 텐데 같이 볼까요?"],"answer":"영화가 재미있을 텐데 같이 볼까요?","prompt":"Translate: The movie will probably be fun, so shall we watch it together?"}],"explain":"State a supposition with concern or contrast attached: it will probably be the case, so or but. Attach -(으)ㄹ 텐데 to a verb or adjective stem, then follow with advice, a worry, or a contrasting thought.","id":"supposition-concern","title":"-(으)ㄹ 텐데"}],"register":[{"accept":["저 지금 집에 가요.","저는 지금 집에 가요.","나 지금 집에 가요."],"answer":"저 지금 집에 가요.","from":"반말","sentence":"나 지금 집에 가.","to":"해요체"},{"accept":["밥 먹었어요?","너 밥 먹었어요?"],"answer":"밥 먹었어요?","from":"반말","sentence":"너 밥 먹었어?","to":"해요체"},{"accept":["이거 얼마예요?"],"answer":"이거 얼마예요?","from":"반말","sentence":"이거 얼마야?","to":"해요체"},{"accept":["내일 비가 와요.","내일 비 와요."],"answer":"내일 비가 와요.","from":"반말","sentence":"내일 비 와.","to":"해요체"},{"accept":["문 좀 닫아 주세요.","문을 좀 닫아 주세요."],"answer":"문 좀 닫아 주세요.","from":"반말","sentence":"문 좀 닫아 줘.","to":"해요체"},{"accept":["저는 학생입니다.","저 학생입니다."],"answer":"저는 학생입니다.","from":"반말","sentence":"나 학생이야.","to":"합니다체"},{"accept":["오늘 날씨가 좋습니다.","오늘 날씨 좋습니다."],"answer":"오늘 날씨가 좋습니다.","from":"반말","sentence":"오늘 날씨 좋아.","to":"합니다체"},{"accept":["한국말을 할 수 있습니까?","한국말 할 수 있습니까?"],"answer":"한국말을 할 수 있습니까?","from":"반말","sentence":"너 한국말 할 수 있어?","to":"합니다체"},{"accept":["이 책을 읽었습니다.","이 책 읽었습니다."],"answer":"이 책을 읽었습니다.","from":"반말","sentence":"이 책 읽었어.","to":"합니다체"},{"accept":["내일 일찍 일어나야 합니다.","저는 내일 일찍 일어나야 합니다."],"answer":"내일 일찍 일어나야 합니다.","from":"반말","sentence":"내일 일찍 일어나야 해.","to":"합니다체"},{"accept":["나 커피 마셔.","나는 커피를 마셔.","나 커피를 마셔."],"answer":"나 커피 마셔.","from":"해요체","sentence":"저는 커피를 마셔요.","to":"반말"},{"accept":["지금 몇 시야?"],"answer":"지금 몇 시야?","from":"해요체","sentence":"지금 몇 시예요?","to":"반말"},{"accept":["어제 친구 만났어.","어제 친구를 만났어."],"answer":"어제 친구 만났어.","from":"해요체","sentence":"어제 친구를 만났어요.","to":"반말"},{"accept":["여기 앉아도 돼?"],"answer":"여기 앉아도 돼?","from":"해요체","sentence":"여기 앉아도 돼요?","to":"반말"},{"accept":["나 한국어 공부해.","나는 한국어를 공부해.","나 한국어를 공부해."],"answer":"나 한국어 공부해.","from":"해요체","sentence":"저는 한국어를 공부해요.","to":"반말"},{"accept":["오늘은 시간이 없습니다."],"answer":"오늘은 시간이 없습니다.","from":"해요체","sentence":"오늘은 시간이 없어요.","to":"합니다체"},{"accept":["버스가 곧 옵니다."],"answer":"버스가 곧 옵니다.","from":"해요체","sentence":"버스가 곧 와요.","to":"합니다체"},{"accept":["저는 내일 학교에 갑니다."],"answer":"저는 내일 학교에 갑니다.","from":"해요체","sentence":"저는 내일 학교에 가요.","to":"합니다체"},{"accept":["이 음식은 맛있습니다."],"answer":"이 음식은 맛있습니다.","from":"해요체","sentence":"이 음식은 맛있어요.","to":"합니다체"},{"accept":["몇 시에 시작합니까?"],"answer":"몇 시에 시작합니까?","from":"해요체","sentence":"몇 시에 시작해요?","to":"합니다체"},{"accept":["나 회사원이야.","나는 회사원이야."],"answer":"나 회사원이야.","from":"합니다체","sentence":"저는 회사원입니다.","to":"반말"},{"accept":["지금 회의 중이야."],"answer":"지금 회의 중이야.","from":"합니다체","sentence":"지금 회의 중입니다.","to":"반말"},{"accept":["내일 비 오겠어.","내일 비가 오겠어."],"answer":"내일 비 오겠어.","from":"합니다체","sentence":"내일 비가 오겠습니다.","to":"반말"},{"accept":["나 운동 좋아해.","나는 운동을 좋아해.","나 운동을 좋아해."],"answer":"나 운동 좋아해.","from":"합니다체","sentence":"저는 운동을 좋아합니다.","to":"반말"},{"accept":["문 닫아 줘.","문을 닫아 줘."],"answer":"문 닫아 줘.","from":"합니다체","sentence":"문을 닫아 주십시오.","to":"반말"},{"accept":["감사해요.","고마워요."],"answer":"감사해요.","from":"합니다체","sentence":"감사합니다.","to":"해요체"},{"accept":["지금 출발해요."],"answer":"지금 출발해요.","from":"합니다체","sentence":"지금 출발합니다.","to":"해요체"},{"accept":["날씨가 추워요."],"answer":"날씨가 추워요.","from":"합니다체","sentence":"날씨가 춥습니다.","to":"해요체"},{"accept":["어디로 가세요?","어디로 가요?"],"answer":"어디로 가세요?","from":"합니다체","sentence":"어디로 가십니까?","to":"해요체"},{"accept":["저는 학생이 아니에요."],"answer":"저는 학생이 아니에요.","from":"합니다체","sentence":"저는 학생이 아닙니다.","to":"해요체"}],"particles":[{"sentence":"저___ 학생이에요.","options":["은","는","을","에"],"answer":1},{"sentence":"이 책___ 재미있어요.","options":["는","을","은","에서"],"answer":2},{"sentence":"동생은 축구를 좋아해요. 저___ 야구를 좋아해요.","options":["는","은","을","에서"],"answer":0},{"sentence":"한국 음식___ 맛있어요.","options":["는","을","에게","은"],"answer":3},{"sentence":"학교___ 집에서 가까워요.","options":["은","을","는","로"],"answer":2},{"sentence":"내일___ 비가 올 거예요.","options":["은","는","을","한테"],"answer":0},{"sentence":"누가 왔어요? 민수___ 왔어요.","options":["이","을","에","가"],"answer":3},{"sentence":"비___ 와요.","options":["이","가","을","에서"],"answer":1},{"sentence":"책상 위에 책___ 있어요.","options":["이","가","을","로"],"answer":0},{"sentence":"고양이___ 우유를 마셔요.","options":["이","을","에게","가"],"answer":3},{"sentence":"문___ 열려 있어요.","options":["가","이","를","에서"],"answer":1},{"sentence":"오늘은 날씨___ 추워요.","options":["이","를","가","와"],"answer":2},{"sentence":"사과___ 먹어요.","options":["을","이","에","를"],"answer":3},{"sentence":"책___ 읽어요.","options":["를","을","가","에서"],"answer":1},{"sentence":"영화___ 봐요.","options":["을","이","를","로"],"answer":2},{"sentence":"음악___ 들어요.","options":["을","를","가","에게"],"answer":0},{"sentence":"물___ 마셔요.","options":["를","을","이","와"],"answer":1},{"sentence":"숙제___ 해요.","options":["을","가","를","에서"],"answer":2},{"sentence":"학교___ 가요.","options":["에","에서","을","와"],"answer":0},{"sentence":"집___ 있어요.","options":["에서","을","한테","에"],"answer":3},{"sentence":"아침 일곱 시___ 일어나요.","options":["에서","을","에","보다"],"answer":2},{"sentence":"의자___ 앉아요.","options":["에","에서","를","와"],"answer":0},{"sentence":"벽___ 그림이 걸려 있어요.","options":["에서","을","에게","에"],"answer":3},{"sentence":"금요일___ 시험이 있어요.","options":["에서","에","를","로"],"answer":1},{"sentence":"도서관___ 공부해요.","options":["에서","에","을","에게"],"answer":0},{"sentence":"식당___ 밥을 먹어요.","options":["에","를","와","에서"],"answer":3},{"sentence":"공원___ 운동해요.","options":["에","에서","을","로"],"answer":1},{"sentence":"부산___ 서울까지 기차로 가요.","options":["에","을","에서","보다"],"answer":2},{"sentence":"집___ 학교까지 걸어가요.","options":["에","를","와","에서"],"answer":3},{"sentence":"친구___ 선물을 줬어요.","options":["에","에게","에서","을"],"answer":1},{"sentence":"선생님___ 질문했어요.","options":["에서","을","한테","로"],"answer":2},{"sentence":"동생___ 전화했어요.","options":["에게","에","에서","를"],"answer":0},{"sentence":"고양이___ 밥을 줬어요.","options":["에서","한테","을","와"],"answer":1},{"sentence":"어머니___ 편지를 썼어요.","options":["에","에서","에게","보다"],"answer":2},{"sentence":"버스___ 학교에 가요.","options":["로","으로","에","에서"],"answer":0},{"sentence":"연필___ 써요.","options":["으로","을","에게","로"],"answer":3},{"sentence":"왼쪽___ 가세요.","options":["로","을","으로","와"],"answer":2},{"sentence":"칼___ 사과를 잘라요.","options":["로","으로","를","한테"],"answer":0},{"sentence":"집___ 돌아가요.","options":["로","을","와","으로"],"answer":3},{"sentence":"친구___ 영화를 봐요.","options":["과","와","을","에"],"answer":1},{"sentence":"빵___ 우유를 사요.","options":["과","와","을","에서"],"answer":0},{"sentence":"언니___ 쇼핑해요.","options":["과","를","에게","와"],"answer":3},{"sentence":"책___ 노트를 가방에 넣어요.","options":["와","과","을","로"],"answer":1},{"sentence":"저___ 한국어를 공부해요.","options":["을","에","도","에서"],"answer":2},{"sentence":"형이 왔어요. 동생___ 왔어요.","options":["을","에","로","도"],"answer":3},{"sentence":"사과___ 좋아하고 배도 좋아해요.","options":["에","도","에서","와"],"answer":1},{"sentence":"어제도 비가 왔어요. 오늘___ 비가 와요.","options":["을","한테","도","보다"],"answer":2},{"sentence":"물___ 마셔요. 다른 음료는 안 마셔요.","options":["만","에","에서","에게"],"answer":0},{"sentence":"한 명___ 왔어요.","options":["에","만","에서","와"],"answer":1},{"sentence":"주말___ 쉬어요. 평일에는 일해요.","options":["에서","을","만","한테"],"answer":2},{"sentence":"이거___ 주세요.","options":["만","에","에서","에게"],"answer":0},{"sentence":"아홉 시___ 수업이 시작해요.","options":["까지","을","와","부터"],"answer":3},{"sentence":"아침부터 저녁 다섯 시___ 일해요.","options":["부터","을","까지","와"],"answer":2},{"sentence":"월요일___ 금요일까지 일해요.","options":["부터","까지","을","에서"],"answer":0},{"sentence":"서울에서 부산___ 기차로 가요.","options":["부터","을","와","까지"],"answer":3},{"sentence":"내일___ 새 학기가 시작해요.","options":["까지","부터","을","와"],"answer":1},{"sentence":"동생은 저___ 키가 커요.","options":["보다","에","에서","을"],"answer":0},{"sentence":"버스___ 지하철이 빨라요.","options":["에","을","와","보다"],"answer":3},{"sentence":"커피___ 차를 더 좋아해요.","options":["에","보다","에서","한테"],"answer":1},{"sentence":"오늘은 어제___ 추워요.","options":["을","에","보다","로"],"answer":2}],"joining":[{"prompt":"Join the two sentences with -고 to say that you eat breakfast and then go to school.","parts":["아침을 먹어요.","학교에 가요."],"answer":"아침을 먹고 학교에 가요.","accept":["아침을 먹고 학교에 가요"]},{"prompt":"Join the two sentences with -지만 to say that the weather is cold, but you want to take a walk.","parts":["날씨가 추워요.","산책하고 싶어요."],"answer":"날씨가 춥지만 산책하고 싶어요.","accept":["날씨가 춥지만 산책하고 싶어요"]},{"prompt":"Join the two sentences with -아/어서 to say that you are staying at home because it is raining.","parts":["비가 와요.","집에 있어요."],"answer":"비가 와서 집에 있어요.","accept":["비가 와서 집에 있어요"]},{"prompt":"Join the two sentences with -(으)니까 to say that you are taking a taxi because you have no time.","parts":["시간이 없어요.","택시를 타요."],"answer":"시간이 없으니까 택시를 타요.","accept":["시간이 없으니까 택시를 타요"]},{"prompt":"Join the two sentences with -(으)면 to say that if you have time, you will watch a movie.","parts":["시간이 있어요.","영화를 봐요."],"answer":"시간이 있으면 영화를 봐요.","accept":["시간이 있으면 영화를 봐요","시간이 있으면 영화를 볼 거예요."]},{"prompt":"Join the two sentences with -(으)려고 to say that you are studying Korean in order to go to Korea.","parts":["한국에 가요.","한국어를 공부해요."],"answer":"한국에 가려고 한국어를 공부해요.","accept":["한국에 가려고 한국어를 공부해요"]},{"prompt":"Join the two sentences with -기 전에 to say that you wash your hands before eating.","parts":["밥을 먹어요.","손을 씻어요."],"answer":"밥을 먹기 전에 손을 씻어요.","accept":["밥을 먹기 전에 손을 씻어요"]},{"prompt":"Join the two sentences with -(으)ㄴ 후에 to say that after class ends, you go home.","parts":["수업이 끝나요.","집에 가요."],"answer":"수업이 끝난 후에 집에 가요.","accept":["수업이 끝난 후에 집에 가요","수업이 끝난 뒤에 집에 가요.","수업이 끝난 후 집에 가요."]},{"prompt":"Join the two sentences with -아/어도 to say that even though you are busy, you exercise.","parts":["바빠요.","운동해요."],"answer":"바빠도 운동해요.","accept":["바빠도 운동해요"]},{"prompt":"Join the two sentences with -(으)면서 to say that you do your homework while listening to music.","parts":["음악을 들어요.","숙제를 해요."],"answer":"음악을 들으면서 숙제를 해요.","accept":["음악을 들으면서 숙제를 해요"]},{"prompt":"Join the two sentences with -거나 to say that you drink coffee or tea.","parts":["커피를 마셔요.","차를 마셔요."],"answer":"커피를 마시거나 차를 마셔요.","accept":["커피를 마시거나 차를 마셔요"]},{"prompt":"Join the two sentences with -는데 to say that you are hungry and ask what you should eat.","parts":["배가 고파요.","뭐 먹을까요?"],"answer":"배가 고픈데 뭐 먹을까요?","accept":["배가 고픈데 뭐 먹을까요","배가 고픈데 뭐를 먹을까요?"]},{"prompt":"Join the two sentences with -기 때문에 to say that you were late because the traffic was jammed.","parts":["길이 막혀요.","늦었어요."],"answer":"길이 막히기 때문에 늦었어요.","accept":["길이 막히기 때문에 늦었어요"]},{"prompt":"Join the two sentences with -(으)ㄹ 때 to say that when you go to Korea, you will meet a friend.","parts":["한국에 가요.","친구를 만나요."],"answer":"한국에 갈 때 친구를 만나요.","accept":["한국에 갈 때 친구를 만나요","한국에 갈 때 친구를 만날 거예요."]},{"prompt":"Join the two sentences with -(으)ㄹ까 봐 to say that you leave early for fear of being late.","parts":["늦어요.","일찍 출발해요."],"answer":"늦을까 봐 일찍 출발해요.","accept":["늦을까 봐 일찍 출발해요"]},{"prompt":"Join the two sentences with -자마자 to say that as soon as you arrive home, you wash up.","parts":["집에 도착해요.","씻어요."],"answer":"집에 도착하자마자 씻어요.","accept":["집에 도착하자마자 씻어요"]}],"speaking":[{"day":"월요일","en":"Say: On Monday, I study Korean at the library.","ko":"월요일에 도서관에서 한국어를 공부해요.","place":"도서관"},{"day":"화요일","en":"Say: On Tuesday, I meet a friend at a cafe.","ko":"화요일에 카페에서 친구를 만나요.","place":"카페"},{"day":"수요일","en":"Say: On Wednesday, I go to school early.","ko":"수요일에 학교에 일찍 가요.","place":"학교"},{"day":"목요일","en":"Say: On Thursday, I buy vegetables at the market.","ko":"목요일에 시장에서 채소를 사요.","place":"시장"},{"day":"금요일","en":"Say: On Friday, I eat dinner at a restaurant with my family.","ko":"금요일에 식당에서 가족과 저녁을 먹어요.","place":"식당"},{"day":"토요일","en":"Say: On Saturday, I take a walk in the park.","ko":"토요일에 공원에서 산책해요.","place":"공원"},{"day":"일요일","en":"Say: On Sunday, I rest at home all day.","ko":"일요일에 집에서 하루 종일 쉬어요.","place":"집"},{"day":"오늘","en":"Say: Today, I have to go to the hospital.","ko":"오늘 병원에 가야 해요.","place":"병원"},{"day":"내일","en":"Say: Tomorrow, I will watch a movie at the cinema.","ko":"내일 영화관에서 영화를 볼 거예요.","place":"영화관"},{"day":"어제","en":"Say: Yesterday, I bought medicine at the pharmacy.","ko":"어제 약국에서 약을 샀어요.","place":"약국"},{"day":"모레","en":"Say: The day after tomorrow, I will go to the bank in the morning.","ko":"모레 아침에 은행에 갈 거예요.","place":"은행"},{"day":"주말","en":"Say: On the weekend, I exercise at the gym.","ko":"주말에 헬스장에서 운동해요.","place":"헬스장"},{"day":"평일","en":"Say: On a weekday, I work at the office until six.","ko":"평일에 회사에서 여섯 시까지 일해요.","place":"회사"},{"day":"오늘","en":"Say: Today, I buy coffee at the convenience store.","ko":"오늘 편의점에서 커피를 사요.","place":"편의점"},{"day":"내일","en":"Say: Tomorrow, I will wait for my friend at the station.","ko":"내일 역에서 친구를 기다릴 거예요.","place":"역"},{"day":"월요일","en":"Say: On Monday, I send a package at the post office.","ko":"월요일에 우체국에서 소포를 보내요.","place":"우체국"},{"day":"토요일","en":"Say: On Saturday, I buy a book at the bookstore.","ko":"토요일에 서점에서 책을 사요.","place":"서점"},{"day":"일요일","en":"Say: On Sunday, I go to the sea with my friend.","ko":"일요일에 친구와 바다에 가요.","place":"바다"},{"day":"어제","en":"Say: Yesterday, I bought shoes at the department store.","ko":"어제 백화점에서 신발을 샀어요.","place":"백화점"},{"day":"금요일","en":"Say: On Friday, I climb a mountain with my family.","ko":"금요일에 가족과 산에 올라가요.","place":"산"}],"weak":{"ending_auxiliary":{"fromTags":["tense:wantPres","tense:canPres","tense:shouldPres","tense:tryPres","tense:presProg"],"label":"Auxiliary endings (want / can / must)","templates":[{"accept":["커피를 마시고 싶어요.","커피를 마시고 싶어요","저는 커피를 마시고 싶어요.","저는 커피를 마시고 싶어요","커피 마시고 싶어요.","커피 마시고 싶어요"],"answer":"커피를 마시고 싶어요.","prompt":"Say: 'I want to drink coffee.' Use the 'want to' ending."},{"accept":["한국어를 조금 할 수 있어요.","한국어를 조금 할 수 있어요","저는 한국어를 조금 할 수 있어요.","저는 한국어를 조금 할 수 있어요"],"answer":"한국어를 조금 할 수 있어요.","prompt":"Say: 'I can speak Korean a little.' Use the 'can' ending."},{"accept":["지금 집에 가야 해요.","지금 집에 가야 해요","저는 지금 집에 가야 해요.","저는 지금 집에 가야 해요"],"answer":"지금 집에 가야 해요.","prompt":"Say: 'I have to go home now.' Use the 'must / have to' ending."}]},"ending_question_suggestion":{"fromTags":["mood:yn","mood:wh","mood:shall","mood:suggest"],"label":"Question and suggestion endings (-아요? / -(으)ㄹ까요? / -자)","templates":[{"accept":["어디에 가요?","어디에 가요","어디 가요?","어디 가요"],"answer":"어디에 가요?","prompt":"Ask politely: 'Where are you going?' Use a question word and a polite question ending."},{"accept":["같이 먹을까요?","같이 먹을까요","우리 같이 먹을까요?","우리 같이 먹을까요"],"answer":"같이 먹을까요?","prompt":"Suggest politely: 'Shall we eat together?' Use the 'shall we' ending."},{"accept":["어제 뭐 했어요?","어제 뭐 했어요","어제 무엇을 했어요?","어제 무엇을 했어요"],"answer":"어제 뭐 했어요?","prompt":"Ask politely: 'What did you do yesterday?' Use a question word and the past tense."}]},"negation":{"fromTags":["neg:an-short","neg:an-long","neg:mot-short","neg:mot-long"],"label":"Negation (안 vs 못, short vs long form)","templates":[{"accept":["저는 고기를 안 먹어요.","저는 고기를 안 먹어요","고기를 안 먹어요.","고기를 안 먹어요"],"answer":"저는 고기를 안 먹어요.","prompt":"Say: 'I don't eat meat.' Use the short 'not' form before the verb."},{"accept":["오늘은 못 가요.","오늘은 못 가요","저는 오늘 못 가요.","저는 오늘 못 가요"],"answer":"오늘은 못 가요.","prompt":"Say: 'I can't go today.' Use the short 'cannot' form, not the plain 'not' form."},{"accept":["일요일에는 공부하지 않아요.","일요일에는 공부하지 않아요","저는 일요일에 공부하지 않아요.","저는 일요일에 공부하지 않아요"],"answer":"일요일에는 공부하지 않아요.","prompt":"Say: 'I don't study on Sundays.' Use the long 'not' ending."}]},"particle_object":{"fromTags":["obj:obj","obj:topic","obj:omit","particle"],"label":"Object particle and contrast (을/를 vs 은/는 on the object)","templates":[{"accept":["저는 밥을 먹어요.","저는 밥을 먹어요","밥을 먹어요.","밥을 먹어요"],"answer":"저는 밥을 먹어요.","prompt":"Say: 'I eat rice.' Mark 'rice' with the object particle."},{"accept":["커피는 마시지만 차는 안 마셔요.","커피는 마시지만 차는 안 마셔요","커피는 마셔요. 차는 안 마셔요.","커피는 마셔요. 차는 안 마셔요"],"answer":"커피는 마시지만 차는 안 마셔요.","prompt":"Say it with a contrast: 'Coffee, I drink — but tea, I don't drink.' Put the topic particle on both drinks."},{"accept":["집에서 책을 읽어요.","집에서 책을 읽어요","저는 집에서 책을 읽어요.","저는 집에서 책을 읽어요"],"answer":"집에서 책을 읽어요.","prompt":"Say: 'I read a book at home.' Mark 'book' with the object particle."}]},"particle_place_time_direction":{"fromTags":["particle","struct:details","struct:full"],"label":"Place, time and direction particles (에 vs 에서 vs (으)로)","templates":[{"accept":["학교에 가요.","학교에 가요","저는 학교에 가요.","저는 학교에 가요"],"answer":"학교에 가요.","prompt":"Say: 'I go to school.' Use the destination particle, not the object particle."},{"accept":["도서관에서 공부해요.","도서관에서 공부해요","저는 도서관에서 공부해요.","저는 도서관에서 공부해요"],"answer":"도서관에서 공부해요.","prompt":"Say: 'I study at the library.' Use the particle for where an action happens."},{"accept":["일곱 시에 버스로 집에 가요.","일곱 시에 버스로 집에 가요","저는 일곱 시에 버스로 집에 가요.","저는 일곱 시에 버스로 집에 가요"],"answer":"일곱 시에 버스로 집에 가요.","prompt":"Say: 'I go home by bus at seven.' Use the time particle and the means particle."}]},"particle_topic_subject":{"fromTags":["subj:topic","subj:subject","particle"],"label":"Topic vs subject particle (은/는 vs 이/가)","templates":[{"accept":["저는 커피를 마셔요.","저는 커피를 마셔요","저는 커피 마셔요.","저는 커피 마셔요"],"answer":"저는 커피를 마셔요.","prompt":"Say it with a contrast: 'As for me, I drink coffee. (My friend drinks tea.)' Use the topic particle on 'I'."},{"accept":["민준이가 왔어요.","민준이가 왔어요"],"answer":"민준이가 왔어요.","prompt":"Answer 'Who came?' with new information: 'Minjun came.' Use the subject particle on the name."},{"accept":["오늘 날씨가 좋아요.","오늘 날씨가 좋아요","날씨가 오늘 좋아요.","날씨가 오늘 좋아요"],"answer":"오늘 날씨가 좋아요.","prompt":"Say: 'The weather is good today.' Mark 'weather' as the subject of the adjective."}]},"particle_with":{"fromTags":["whom:hago","whom:rang","whom:wa","particle"],"label":"With particle (하고 vs (이)랑 vs 와/과)","templates":[{"accept":["친구하고 밥을 먹어요.","친구하고 밥을 먹어요","저는 친구하고 밥을 먹어요.","저는 친구하고 밥을 먹어요"],"answer":"친구하고 밥을 먹어요.","prompt":"Say in everyday polite speech: 'I eat with a friend.' Use the everyday 'with' particle."},{"accept":["언니랑 같이 가자.","언니랑 같이 가자","언니랑 가자.","언니랑 가자"],"answer":"언니랑 같이 가자.","prompt":"Say casually to a close friend: 'Let's go with my older sister.' Use the casual 'with' particle and a casual suggestion ending."},{"accept":["가족과 함께 일합니다.","가족과 함께 일합니다","저는 가족과 함께 일합니다.","저는 가족과 함께 일합니다"],"answer":"가족과 함께 일합니다.","prompt":"Say in formal written style: 'I work with my family.' Use the formal 'with' particle and a formal ending."}]},"register_formal_honorific":{"fromTags":["level:formal","hon:verb","hon:kkeseo","register"],"label":"Register: formal and honorific (합니다체, honorific verbs, 께서)","templates":[{"accept":["저는 학생입니다.","저는 학생입니다"],"answer":"저는 학생입니다.","prompt":"Say in formal style, as in a presentation: 'I am a student.' Use the formal ending."},{"accept":["할머니께서 주무세요.","할머니께서 주무세요","할머니는 주무세요.","할머니는 주무세요"],"answer":"할머니께서 주무세요.","prompt":"Say politely about your grandmother: 'Grandmother is sleeping.' Use the honorific verb for sleeping."},{"accept":["선생님, 어디에 가세요?","선생님, 어디에 가세요","선생님 어디에 가세요?","선생님 어디에 가세요"],"answer":"선생님, 어디에 가세요?","prompt":"Ask a teacher politely: 'Teacher, where are you going?' Use the honorific verb for going."}]},"register_polite_casual":{"fromTags":["level:polite","level:casual","register"],"label":"Register: polite vs casual (해요체 vs 반말)","templates":[{"accept":["저는 학생이에요.","저는 학생이에요"],"answer":"저는 학생이에요.","prompt":"Say politely to a stranger: 'I am a student.' Use the polite ending."},{"accept":["뭐 먹어?","뭐 먹어","너 뭐 먹어?","너 뭐 먹어"],"answer":"뭐 먹어?","prompt":"Say casually to a close friend: 'What are you eating?' Use casual speech, no polite ending."},{"accept":["나는 벌써 먹었어.","나는 벌써 먹었어","벌써 먹었어.","벌써 먹었어"],"answer":"나는 벌써 먹었어.","prompt":"Say casually to a close friend: 'I ate already.' Use casual past tense, no polite ending."}]},"tense_future_plan":{"fromTags":["tense:fut","tense:futProg","tense"],"label":"Future and plans (-(으)ㄹ 거예요)","templates":[{"accept":["내일 부산에 갈 거예요.","내일 부산에 갈 거예요","저는 내일 부산에 갈 거예요.","저는 내일 부산에 갈 거예요"],"answer":"내일 부산에 갈 거예요.","prompt":"Say: 'Tomorrow I will go to Busan.' Use the future form."},{"accept":["이번 주말에 집에서 쉴 거예요.","이번 주말에 집에서 쉴 거예요","저는 이번 주말에 집에서 쉴 거예요.","저는 이번 주말에 집에서 쉴 거예요"],"answer":"이번 주말에 집에서 쉴 거예요.","prompt":"Say: 'This weekend I will rest at home.' Use the future form."},{"accept":["오늘 밤에 한국어를 공부할 거예요.","오늘 밤에 한국어를 공부할 거예요","저는 오늘 밤에 한국어를 공부할 거예요.","저는 오늘 밤에 한국어를 공부할 거예요"],"answer":"오늘 밤에 한국어를 공부할 거예요.","prompt":"Say: 'I will study Korean tonight.' Use the future form."}]},"tense_past":{"fromTags":["tense:past","tense:pastProg","tense"],"label":"Past tense (-았/었-)","templates":[{"accept":["어제 학교에 갔어요.","어제 학교에 갔어요","저는 어제 학교에 갔어요.","저는 어제 학교에 갔어요"],"answer":"어제 학교에 갔어요.","prompt":"Say: 'Yesterday I went to school.' Put the verb in the past tense."},{"accept":["어제 친구하고 점심을 먹었어요.","어제 친구하고 점심을 먹었어요","저는 어제 친구하고 점심을 먹었어요.","저는 어제 친구하고 점심을 먹었어요"],"answer":"어제 친구하고 점심을 먹었어요.","prompt":"Say: 'I ate lunch with a friend yesterday.' Put 'eat' in the past tense."},{"accept":["영화가 재미있었어요.","영화가 재미있었어요"],"answer":"영화가 재미있었어요.","prompt":"Say: 'The movie was fun.' Put the adjective in the past tense."}]},"verb_irregular_conjugation":{"fromTags":["verb:b","verb:d","verb:eu","verb:l","verb:ha","contraction","batchim"],"label":"Irregular verb conjugation (ㅂ / ㄷ / ㅡ stems)","templates":[{"accept":["오늘은 추워요.","오늘은 추워요","오늘 추워요.","오늘 추워요"],"answer":"오늘은 추워요.","prompt":"Say: 'Today is cold.' Conjugate the ㅂ-irregular adjective correctly."},{"accept":["음악을 들어요.","음악을 들어요","저는 음악을 들어요.","저는 음악을 들어요"],"answer":"음악을 들어요.","prompt":"Say: 'I listen to music.' Conjugate the ㄷ-irregular verb correctly."},{"accept":["오늘은 바빠요.","오늘은 바빠요","오늘 바빠요.","오늘 바빠요","저는 오늘 바빠요.","저는 오늘 바빠요"],"answer":"오늘은 바빠요.","prompt":"Say: 'I am busy today.' Conjugate the ㅡ-stem adjective correctly."}]}}};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s||"").replace(/[\s.,!?~…·'"“”‘’()\[\]{}:;]/g,"");
const randInt=n=>{try{const x=new Uint32Array(1);crypto.getRandomValues(x);return x[0]%n}catch(e){return Math.floor(Math.random()*n)}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=randInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n);
/* Entry-test anti-repeat: fresh items first; recent items only fill if pool is too small. */
const pickAvoid=(a,n,recent,key)=>{const seen=new Set(recent||[]),k=key||(x=>x);
 return shuffle(a.filter(x=>!seen.has(k(x)))).concat(shuffle(a.filter(x=>seen.has(k(x))))).slice(0,n)};
const shuffleOptions=a=>{if(a.length<2)return a.slice();let out=shuffle(a),tries=0;
 while(out.every((x,i)=>x===a[i])&&tries++<8)out=shuffle(a);
 if(out.every((x,i)=>x===a[i]))out.push(out.shift());return out};
const DAY=864e5, INTERVALS=[1,3,7,16,35,90,180];
function app(){return window.__ksbApp||{}}
function prog(){const p=app().prog;if(p)return p;try{return JSON.parse(localStorage.getItem("ksb_progress")||"{}")}catch(e){return{}}}
function meta(){const p=prog();if(!p.meta||typeof p.meta!=="object")p.meta={};return p.meta}
function S(){const m=meta();if(!m.b1plus||typeof m.b1plus!=="object")m.b1plus={};
 const s=m.b1plus;
 const obj=v=>(v&&typeof v==="object"&&!Array.isArray(v))?v:{};
 s.srs=obj(s.srs);s.study=obj(s.study);if(!s.study.target)s.study.target=60;s.study.days=obj(s.study.days);
 if(![20,60,120].includes(s.study.target))s.study.target=60;
 s.checklist=obj(s.checklist);s.grammar=obj(s.grammar);s.library=obj(s.library);s.retell=obj(s.retell);
 s.entry=obj(s.entry);s.entry.attempts=Array.isArray(s.entry.attempts)?s.entry.attempts:[];
 s.weak=obj(s.weak);return s}
function save(){try{if(app().saveProg)app().saveProg();else localStorage.setItem("ksb_progress",JSON.stringify(prog()))}catch(e){}}
function unlocked(){try{return !!(window.__ksbB1&&window.__ksbB1.unlocked())}catch(e){return false}}
function todayKey(t){const d=t?new Date(t):(window.__ksbNow?window.__ksbNow():new Date());return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function studyDay(k){const s=S();k=k||todayKey();if(!s.study.days[k])s.study.days[k]={auto:0,manual:0};return s.study.days[k]}
function studyMinutes(k){k=k||todayKey();return window.__ksbDayMinutes?window.__ksbDayMinutes(k):0}
function studyTotalSince(ts){return (window.__ksbStudyKeys?window.__ksbStudyKeys():[]).filter(k=>new Date(k+"T23:59:59").getTime()>=ts).reduce((t,k)=>t+studyMinutes(k),0)}
function studyTotalAll(){return window.__ksbStudyMins?window.__ksbStudyMins():0}
/* study tracking */
let lastActive=Date.now();
["pointerdown","keydown","touchstart"].forEach(ev=>addEventListener(ev,()=>lastActive=Date.now(),{passive:true}));
setInterval(()=>{if(document.visibilityState==="visible")refreshStudyUI()},15000); /* auto time is written once, by the elapsed tick */
/* merge/sanitize hooks called from patched merge()/sanitizeProg() */
window.__ksbB1PlusMerge=function(ma,mb,out){
 const a=(ma&&ma.b1plus)||{},b=(mb&&mb.b1plus)||{},r={};
 const union=(x,y,fn)=>{const o={};for(const k of new Set([...Object.keys(x||{}),...Object.keys(y||{})]))o[k]=fn((x||{})[k],(y||{})[k]);return o};
 r.srs=union(a.srs,b.srs,(x,y)=>!x?y:!y?x:((x.due||0)>=(y.due||0)?x:y));
 r.checklist=union(a.checklist,b.checklist,(x,y)=>!!(x||y));
 r.grammar=union(a.grammar,b.grammar,(x,y)=>Math.max(x||0,y||0));
 r.library=union(a.library,b.library,(x,y)=>!!(x||y));
 r.retell=union(a.retell,b.retell,(x,y)=>!!(x||y));
 r.weak=union(a.weak,b.weak,(x,y)=>Math.max(x||0,y||0));
 const sa=a.study||{},sb=b.study||{};
 r.study={target:sa.target||sb.target||60,days:union(sa.days,sb.days,(x,y)=>{const tot=v=>Math.min(1440,Math.max(0,Math.min(86400,+(v||{}).auto||0)/60+Math.max(-1440,Math.min(1440,+(v||{}).manual||0))));const w=tot(x)>=tot(y)?(x||{}):(y||{});return{auto:Math.max(0,Math.min(86400,+w.auto||0)),manual:Math.max(-1440,Math.min(1440,+w.manual||0))}})};
 const ea=a.entry||{},eb=b.entry||{},seen=new Map();
 [...(eb.attempts||[]),...(ea.attempts||[])].forEach(t=>{if(t&&t.startedAt)seen.set(t.startedAt,t)});
 r.entry={passed:!!(ea.passed||eb.passed),passedAt:Math.min(ea.passedAt||Infinity,eb.passedAt||Infinity)===Infinity?undefined:Math.min(ea.passedAt||Infinity,eb.passedAt||Infinity),
  attempts:[...seen.values()].sort((x,y)=>x.startedAt-y.startedAt).slice(-50)};
 if(window.__ksbMasteryMerge)r.mastery=window.__ksbMasteryMerge(a,b);
 out.b1plus=r;
 if(ea.passed||eb.passed)out.b1UnlockedAt=out.b1UnlockedAt||r.entry.passedAt||Date.now();
};
window.__ksbB1PlusSanitize=function(m){
 if(!m||!m.b1plus||typeof m.b1plus!=="object")return;
 const s=m.b1plus;
 if(s.study&&![20,60,120].includes(s.study.target))s.study.target=60;
 if(s.entry&&Array.isArray(s.entry.attempts))s.entry.attempts=s.entry.attempts.slice(-50);
 if(s.mastery&&window.__ksbMasterySanitize)window.__ksbMasterySanitize(s.mastery);
};
/* audio: browser voice slightly slowed (library spec) */
function speakBrowser(text,rate){if(window.KoreanAudio)window.KoreanAudio.playText(text,rate||0.85,{})}
function speakAny(text){if(window.KoreanAudio)window.KoreanAudio.playText(text,0.9,{})}
/* overlay UI */
let tab="home",state={};
function ensureUI(){
 if($("b1pOverlay"))return;
 const d=document.createElement("div");d.id="b1pOverlay";d.hidden=true;
  d.innerHTML=`<div class="b1p-box" role="dialog" aria-modal="true" aria-label="B1 B2 study">
  <div class="b1p-head"><b>B1–B2 study</b><span id="b1pStudyToday"></span><button class="btn sm ghost" id="b1pClose" type="button" aria-label="Close B1–B2 study">×</button></div>
  <nav class="b1p-tabs" id="b1pTabs" role="tablist" aria-label="B1–B2 study sections"></nav><div id="b1pBody" role="tabpanel"></div></div>`;
 document.body.appendChild(d);
 const closeB1=()=>{d.hidden=true;try{if(window.KoreanAudio)KoreanAudio.stop()}catch(e){}if(window.__ksbPaintNav)window.__ksbPaintNav();const _n=document.getElementById("b1pNav");if(_n)_n.focus({preventScroll:true})};
 $("b1pClose").onclick=closeB1;
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!d.hidden){e.preventDefault();e.stopPropagation();closeB1()}},true);
 const aside=document.querySelector("aside");
 if(aside){const b=document.createElement("button");b.className="side-link";b.type="button";b.id="b1pNav";
  b.innerHTML=`<span class="lbl">B1–B2 study</span>`;b.onclick=()=>open();b.title="Spaced review, study time, B1 entry test and more";
  b.setAttribute("aria-label","B1–B2 study");b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-expanded","false");b.setAttribute("aria-controls","b1pOverlay");
  aside.insertBefore(b,aside.querySelector(".spacer")||null)}
 /* placement/lock-in replaced by entry test */
 document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest('[data-course-act="entry"],[data-course-act="placement"],[data-course-act="lockin"]');
  if(t){e.preventDefault();e.stopPropagation();open("entry")}
 },true);
 const relabel=()=>document.querySelectorAll('[data-course-act="placement"],[data-course-act="lockin"]').forEach(b=>{
  if(b.dataset.b1p)return;b.dataset.b1p="1";b.textContent="B1 Entry Test"});
 new MutationObserver(relabel).observe(document.body,{childList:true,subtree:true});relabel();
}
function open(t){ensureUI();if(t&&TABS.some(x=>x[0]===t))tab=t;$("b1pOverlay").hidden=false;render();if(window.__ksbPaintNav)window.__ksbPaintNav();const _sel=document.querySelector("[data-b1p-tab][aria-selected=\"true\"]");if(_sel)_sel.focus({preventScroll:true})}
const TABS=[["home","Home"],["srs","Spaced review"],["weak","Weak points"],["register","Register"],["retell","Retelling"],["checklist","Real life"],["grammar","Grammar B1–B2"],["library","Library"],["entry","B1 Entry Test"]];
function render(){
 ensureUI();const s=S();
 $("b1pStudyToday").textContent=studyMinutes()+" / "+s.study.target+" min today";
 const _hadFocus=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.b1pTab:null;
 $("b1pTabs").innerHTML=TABS.map(([k,l])=>`<button type="button" role="tab" id="b1p-tab-${k}" aria-controls="b1pBody" aria-selected="${tab===k}" tabindex="${tab===k?0:-1}" class="btn sm b1p-tab ${tab===k?"primary":"ghost"}" data-b1p-tab="${k}">${l}</button>`).join("");
 document.querySelectorAll("[data-b1p-tab]").forEach(b=>b.onclick=()=>{const keep=state.test;tab=b.dataset.b1pTab;state=keep?{test:keep}:{};render();const _n=document.querySelector('[data-b1p-tab="'+tab+'"]');if(_n)_n.focus({preventScroll:true})});
 if(_hadFocus&&document.activeElement===document.body){const _r=document.querySelector('[data-b1p-tab="'+_hadFocus+'"]');if(_r)_r.focus({preventScroll:true})}
 try{if(window.__ksbIntegrator2&&window.__ksbIntegrator2.paint)window.__ksbIntegrator2.paint()}catch(e){}
 ({home:rHome,srs:rSRS,weak:rWeak,register:rRegister,retell:rRetell,checklist:rChecklist,grammar:rGrammar,library:rLibrary,entry:rEntry}[tab]||rHome)();
}
function body(html){$("b1pBody").innerHTML=html}
function typedCheck(input,answer,accept){const v=norm(input);return [answer,...(accept||[])].some(a=>norm(a)===v)}
/* HOME / study time */
function rHome(){
 const s=S();const week=studyWeek();
 const due=dueItems().length;
 body(`<h2>Study time</h2>
 <p>Today: <b>${studyMinutes()} / ${s.study.target} min</b> · Last 7 days: <b>${week} min</b></p>
 <p>Daily target: <span role="group" aria-label="Daily target">${[20,60,120].map(n=>`<button class="btn sm" data-target="${n}" type="button" aria-pressed="${s.study.target===n}">${n} min</button>`).join(" ")}</span></p>
 <p>Outside study: <button class="btn sm" data-manual="15" type="button">+15</button>
 <button class="btn sm" data-manual="30" type="button">+30</button>
 <button class="btn sm" data-manual="-15" type="button">−15</button></p>
 <p class="hint">Time counts automatically only while this page is visible and you have tapped or typed in the last minute.</p>
 <h2>Goal</h2><p>A2 now, B1–B2 by 31 December 2027. ${unlocked()?"B1 content is unlocked.":"B1 is locked until you pass the B1 Entry Test."}</p>
 <p>Spaced review due now: <b>${due}</b></p>`);
 document.querySelectorAll("#b1pBody [data-target]").forEach(b=>b.onclick=()=>{setStudyTarget(+b.dataset.target);render()});
 document.querySelectorAll("#b1pBody [data-manual]").forEach(b=>b.onclick=()=>{adjustStudyManual(+b.dataset.manual);render()});
}
/* STUDY TIME ON HOME (modal tab above keeps working; both share prog.meta.b1plus.study) */
function studyWeek(){return window.__ksbStudyMins?window.__ksbStudyMins(window.__ksbDayKeys(7)):0}
function studySig(){return [todayKey(),studyMinutes(),S().study.target,studyWeek()].join("|")}
function setStudyTarget(n){if(![20,60,120].includes(n))return;S().study.target=n;save();refreshStudyUI()}
function adjustStudyManual(n){const d=studyDay();const autoM=window.__ksbAutoMinutes?Math.floor(window.__ksbAutoMinutes(todayKey())):Math.floor((d.auto||0)/60);d.manual=Math.max(-autoM,(d.manual||0)+n);save();refreshStudyUI()}
function studyCardHTML(){
 const s=S(),today=studyMinutes(),target=s.study.target,week=studyWeek();
 const pct=target?Math.min(100,Math.round(today/target*100)):0;
 return `<div class="card b1p-study-card" id="b1pHomeStudy" data-study-sig="${studySig()}">
  <span class="eyebrow">Study time</span>
  <div class="b1p-study-top"><h2>Today</h2>
   <span class="b1p-study-num"><span id="b1pHomeToday">${today}</span><small> / <span id="b1pHomeTarget">${target}</span> min</small></span></div>
  <div class="b1p-study-meter" id="b1pHomeMeter" role="progressbar" aria-label="Study time today" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${Math.min(today,target)}"><i id="b1pHomeFill" style="width:${pct}%"></i></div>
  <p class="b1p-study-meta">Last 7 days: <b id="b1pHomeWeek">${week} min</b> · counts automatically while this page is visible and you are active.</p>
  <div class="b1p-study-row"><span class="b1p-study-lbl">Daily target</span>${[20,60,120].map(n=>`<button class="btn sm" data-home-target="${n}" type="button" aria-pressed="${target===n}">${n} min</button>`).join("")}</div>
  <div class="b1p-study-row"><span class="b1p-study-lbl">Outside study</span><button class="btn sm" data-home-manual="15" type="button">+15</button><button class="btn sm" data-home-manual="30" type="button">+30</button><button class="btn sm" data-home-manual="-15" type="button">\u221215</button></div>
 </div>`;
}
function wireHomeStudy(card){
 card.querySelectorAll("[data-home-target]").forEach(b=>b.onclick=()=>setStudyTarget(+b.dataset.homeTarget));
 card.querySelectorAll("[data-home-manual]").forEach(b=>b.onclick=()=>adjustStudyManual(+b.dataset.homeManual));
}
function injectHomeStudy(force){
 const grid=document.getElementById("dashGrid");if(!grid)return;
 const old=document.getElementById("b1pHomeStudy"),sig=studySig();
 if(old&&old.dataset.studySig===sig)return;
 if(old&&(old.dataset.studySig||"").split("|")[0]===todayKey()){
  refreshStudyUI();return;
 }
 const wrap=document.createElement("div");wrap.innerHTML=studyCardHTML();
 const card=wrap.firstChild;
 if(old)old.replaceWith(card);
 else grid.appendChild(card); /* order owner seats it */
 wireHomeStudy(card);
}
function refreshStudyUI(){
 const s=S(),today=studyMinutes(),target=s.study.target,week=studyWeek();
 const setText=(el,v)=>{if(el&&el.textContent!==String(v))el.textContent=v};
 const setAttr=(el,k,v)=>{if(el&&el.getAttribute(k)!==String(v))el.setAttribute(k,v)};
 setText($("b1pStudyToday"),today+" / "+target+" min today");
 const card=document.getElementById("b1pHomeStudy");
 if(!card){injectHomeStudy(false);return}
 if((card.dataset.studySig||"").split("|")[0]!==todayKey()){injectHomeStudy(true);return}
 const sig=studySig();
 if(card.dataset.studySig!==sig)card.dataset.studySig=sig;
 setText($("b1pHomeToday"),today);
 setText($("b1pHomeTarget"),target);
 setText($("b1pHomeWeek"),week+" min");
 const meter=$("b1pHomeMeter"),fill=$("b1pHomeFill");
 setAttr(meter,"aria-valuemax",target);
 setAttr(meter,"aria-valuenow",Math.min(today,target));
 const wdt=(target?Math.min(100,Math.round(today/target*100)):0)+"%";
 if(fill&&fill.style.width!==wdt)fill.style.width=wdt;
 /* Selected target is aria-pressed only — never .primary, so the
    declutter one-primary rule cannot flip-flop on every refresh. */
 card.querySelectorAll("[data-home-target]").forEach(b=>{
  setAttr(b,"aria-pressed",String(+b.dataset.homeTarget===target));
  if(b.classList.contains("primary"))b.classList.remove("primary")});
}
let homeStudyInit=false;
function initHomeStudy(){
 if(homeStudyInit)return;homeStudyInit=true;
 injectHomeStudy(false);
 setInterval(()=>{try{refreshStudyUI()}catch(e){}},60000);
}
/* SRS */
function srsPool(){
 const p=prog(),items=new Map();
 (app().saved||[]).forEach(x=>{if(x&&x.ko)items.set("saved:"+x.ko,{id:"saved:"+x.ko,ko:x.ko,en:x.en||""})});
 (p.miss||[]).forEach(x=>{if(x&&x.ko)items.set("miss:"+x.ko,{id:"miss:"+x.ko,ko:x.ko,en:x.en||x.ans||""})});
 return[...items.values()];
}
function dueItems(){const s=S(),now=Date.now();
 return srsPool().filter(it=>{const r=s.srs[it.id];return !r||(r.due||0)<=now})}
function gradeSRS(id,ok){const s=S(),r=s.srs[id]||{step:0};
 if(ok){r.step=Math.min(INTERVALS.length,(r.step||0)+1);r.due=Date.now()+INTERVALS[r.step-1]*DAY}
 else{r.step=0;r.due=Date.now()+10*60000}
 r.last=Date.now();s.srs[id]=r;save();return r}
function rSRS(){
 if(!state.queue)state.queue=dueItems();
 const it=state.queue[0];
 if(!it){body(`<h2>Spaced review</h2><p>Nothing due now. Correct answers return after 1, 3, 7, 16, 35, 90, then 180 days. A wrong answer returns in 10 minutes.</p>`);return}
 body(`<h2>Spaced review (${state.queue.length} due)</h2>
 <p>${esc(it.en||"Type this sentence in Korean.")}</p>
 <input id="b1pAns" lang="ko" autocomplete="off" style="width:100%" placeholder="한국어로 쓰세요">
 <p><button class="btn primary" id="b1pCheck" type="button">Check</button></p><div id="b1pFb"></div>`);
 $("b1pCheck").onclick=()=>{
  if(state.checked)return;state.checked=true;$("b1pCheck").disabled=true;
  const ok=typedCheck($("b1pAns").value,it.ko);const r=gradeSRS(it.id,ok);
  $("b1pFb").innerHTML=`<p>${ok?"✓ Correct — next in "+INTERVALS[r.step-1]+" day(s).":"✗ Model answer: <b lang='ko'>"+esc(it.ko)+"</b> — due again in 10 minutes."}</p>
  <button class="btn primary" id="b1pNext" type="button">Next</button>`;
  $("b1pNext").onclick=()=>{state.queue.shift();state.checked=false;render()}};
}
/* WEAK POINTS */
function weakFeatures(){
 const p=prog(),cut=Date.now()-7*DAY,counts={},misses={};
 (p.miss||[]).filter(m=>(m.t||0)>=cut).forEach(m=>{
  const f=featureOf(m);counts[f]=(counts[f]||0)*(1)+ (m.n||1);(misses[f]=misses[f]||[]).push(m)});
 return Object.keys(counts).sort((a,b)=>counts[b]-counts[a]).slice(0,3).map(f=>({f,n:counts[f],misses:misses[f]}));
}
function featureOf(m){
 for(const k in DATA.weak){if((DATA.weak[k].fromTags||[]).includes(m.feat))return k}
 const t=((m.feat||"")+" "+(m.type||"")).toLowerCase();
 if(/subj|obj|particle|whom/.test(t))return"particle_topic_subject";
 if(/tense|past|future/.test(t))return"tense_past";
 if(/level|register|honor|casual|polite/.test(t))return"register_polite_casual";
 if(/ending|mood|question/.test(t))return"ending_auxiliary";
 if(/neg/.test(t))return"negation";
 if(/order|arrange/.test(t))return"word-order";
 if(/listen/.test(t))return"listening";
 if(/speak/.test(t))return"speaking";
 if(/clause|connector|story/.test(t))return"ending_auxiliary";
 if(/modifier/.test(t))return"ending_auxiliary";
 return"verb_irregular_conjugation";
}
function rWeak(){
 const top=weakFeatures();
 if(!top.length){body(`<h2>Weekly weak points</h2><p>No mistakes in the last 7 days yet.</p>`);return}
 if(!state.items){state.items=[];
  top.forEach(({f,misses})=>{
   const bank=(DATA.weak[f]&&DATA.weak[f].templates)||[];
   const gen=pick(bank,Math.min(3,bank.length)).map(x=>({feature:f,prompt:x.prompt,answer:x.answer,accept:x.accept}));
   while(gen.length<3&&misses.length){const m=misses[gen.length%misses.length];
    gen.push({feature:f,prompt:"Type in Korean: "+(m.en||m.ko),answer:m.ko,accept:[]})}
   state.items.push(...gen.slice(0,3))});
  state.i=0}
 const it=state.items[state.i];
 if(!it){body(`<h2>Weekly weak points</h2><p>Done. Top features: ${top.map(x=>esc(x.f)+" ("+x.n+")").join(", ")}.</p>`);return}
 body(`<h2>Weekly weak points</h2><p>${top.map(x=>esc(x.f)+": "+x.n+" misses").join(" · ")}</p>
 <p><b>${esc(it.feature)}</b> — ${esc(it.prompt)}</p>
 <input id="b1pAns" lang="ko" style="width:100%" autocomplete="off">
 <p><button class="btn primary" id="b1pCheck" type="button">Check</button></p><div id="b1pFb"></div>`);
 $("b1pCheck").onclick=()=>{if(state.checked)return;state.checked=true;$("b1pCheck").disabled=true;const ok=typedCheck($("b1pAns").value,it.answer,it.accept);
  S().weak[it.feature]=(S().weak[it.feature]||0)+(ok?1:0);save();
  $("b1pFb").innerHTML=`<p>${ok?"✓ Correct.":"✗ Model answer: <b lang='ko'>"+esc(it.answer)+"</b>"}</p><button class="btn primary" id="b1pNext" type="button">Next</button>`;
  $("b1pNext").onclick=()=>{state.i++;state.checked=false;render()}};
}
/* REGISTER */
function rRegister(){
 if(!state.items){state.items=pick(DATA.register,5);state.i=0}
 const it=state.items[state.i];
 if(!it){body(`<h2>Register drill</h2><p>Done — 5 items.</p><button class="btn" id="b1pAgain" type="button">Again</button>`);
  $("b1pAgain").onclick=()=>{state={};render()};return}
 body(`<h2>Register drill ${state.i+1}/5</h2>
 <p>Convert from <b lang="ko">${esc(it.from)}</b> to <b lang="ko">${esc(it.to)}</b>:</p>
 <p lang="ko" style="font-size:1.2rem">${esc(it.sentence)}</p>
 <input id="b1pAns" lang="ko" style="width:100%" autocomplete="off">
 <p><button class="btn primary" id="b1pCheck" type="button">Check</button></p><div id="b1pFb"></div>`);
 $("b1pCheck").onclick=()=>{const ok=typedCheck($("b1pAns").value,it.answer,it.accept);
  $("b1pFb").innerHTML=`<p>${ok?"✓ Correct.":"✗ Model answer: <b lang='ko'>"+esc(it.answer)+"</b>"}</p><button class="btn primary" id="b1pNext" type="button">Next</button>`;
  $("b1pNext").onclick=()=>{state.i++;render()}};
}
/* LIBRARY + RETELLING */
function visibleLibrary(){return DATA.library.filter(t=>unlocked()||/^A2/.test(t.level))}
function rLibrary(){
 const list=visibleLibrary();
 if(state.open){const t=list.find(x=>x.id===state.open)||DATA.library.find(x=>x.id===state.open);
  if(!t||(!unlocked()&&!/^A2/.test(t.level))){state.open=null;return rLibrary()}
  body(`<button class="btn sm ghost" id="b1pBack" type="button">← Library</button>
  <h2 lang="ko">${esc(t.title)}</h2><p>${esc(t.level)}</p>
  <p lang="ko" style="font-size:1.15rem;line-height:1.9">${esc(t.text)}</p>
  <p><button class="btn" id="b1pListen" type="button">Listen (browser voice, slowed)</button></p>
  <p><b>${esc(t.question)}</b></p>
  ${t.options.map((o,i)=>`<p><button class="btn" data-opt="${i}" type="button">${esc(o)}</button></p>`).join("")}
  <div id="b1pFb"></div>`);
  $("b1pBack").onclick=()=>{state.open=null;render()};
  $("b1pListen").onclick=()=>speakBrowser(t.text,0.85);
  document.querySelectorAll("[data-opt]").forEach(b=>b.onclick=()=>{
   const ok=+b.dataset.opt===t.answer;if(ok){S().library[t.id]=true;save()}
   $("b1pFb").innerHTML=`<p>${ok?"✓ Correct.":"✗ Not quite — try again."}</p>`});
  return}
 body(`<h2>Library</h2>${unlocked()?"":"<p class='hint'>Only A2+ texts are shown until B1 is unlocked.</p>"}
 ${list.map(t=>`<p><button class="btn" data-lib="${esc(t.id)}" type="button"><span lang="ko">${esc(t.title)}</span> · ${esc(t.level)}${S().library[t.id]?" ✓":""}</button></p>`).join("")}`);
 document.querySelectorAll("[data-lib]").forEach(b=>b.onclick=()=>{state.open=b.dataset.lib;render()});
}
function rRetell(){
 const list=visibleLibrary();
 if(!state.id){
  body(`<h2>Retelling</h2>${unlocked()?"":"<p class='hint'>Only A2+ texts until B1 is unlocked.</p>"}
  ${list.map(t=>`<p><button class="btn" data-ret="${esc(t.id)}" type="button"><span lang="ko">${esc(t.title)}</span> · ${esc(t.level)}${S().retell[t.id]?" ✓":""}</button></p>`).join("")}`);
  document.querySelectorAll("[data-ret]").forEach(b=>b.onclick=()=>{state={id:b.dataset.ret,phase:"read"};render()});return}
 const t=DATA.library.find(x=>x.id===state.id);
 if(state.phase==="read"){
  body(`<h2 lang="ko">${esc(t.title)}</h2><p lang="ko" style="font-size:1.15rem;line-height:1.9">${esc(t.text)}</p>
  <p><button class="btn" id="b1pListen" type="button">Listen</button>
  <button class="btn primary" id="b1pHide" type="button">Hide text and retell</button></p>`);
  $("b1pListen").onclick=()=>speakBrowser(t.text,0.85);
  $("b1pHide").onclick=()=>{state.phase="retell";render()};return}
 if(state.phase==="retell"){
  body(`<h2>Retell in your own words</h2>
  <textarea id="b1pRetell" lang="ko" rows="6" style="width:100%" placeholder="한국어로 다시 말해 보세요"></textarea>
  <p><button class="btn primary" id="b1pCompare" type="button">Compare</button></p>`);
  $("b1pCompare").onclick=()=>{state.mine=$("b1pRetell").value;state.phase="compare";render()};return}
 body(`<h2>Compare</h2><p><b>Yours:</b></p><p lang="ko">${esc(state.mine||"")}</p>
 <p><b>Original:</b></p><p lang="ko">${esc(t.text)}</p>
 ${["Who / what","Events","Reason","Result"].map((l,i)=>`<p><label><input type="checkbox" data-cmp="${i}"> I included: ${l}</label></p>`).join("")}
 <p><button class="btn primary" id="b1pDone" type="button">Done</button></p>`);
 $("b1pDone").onclick=()=>{S().retell[t.id]=true;save();state={};render()};
}
/* CHECKLIST */
const CHECKS=["Ordering food","Phone bookings","Refunds","Directions","Pharmacy","Telling a story","Giving opinions","Declining politely","Future plans","Announcements","Messaging a colleague","A 10-minute conversation"];
function rChecklist(){
 body(`<h2>Real-life checklist</h2>`+CHECKS.map((c,i)=>
 `<p><label><input type="checkbox" data-check="${i}" ${S().checklist[i]?"checked":""}> ${esc(c)}</label></p>`).join(""));
 document.querySelectorAll("[data-check]").forEach(x=>x.onchange=()=>{S().checklist[x.dataset.check]=x.checked;save()});
}
/* GRAMMAR */
function rGrammar(){
 if(!unlocked()){body(`<h2>Grammar B1–B2</h2><p>Locked until B1 is unlocked by the B1 Entry Test.</p>`);return}
 if(state.open){const g=DATA.grammar.find(x=>x.id===state.open);
  if(!state.ex){state.ex=0}
  const ex=g.exercises[state.ex];
  body(`<button class="btn sm ghost" id="b1pBack" type="button">← Grammar</button>
  <h2 lang="ko">${esc(g.title)}</h2><p>${esc(g.explain)}</p>
  ${g.examples.map(e=>`<p lang="ko">${esc(e.ko)}</p><p class="hint">${esc(e.en)}</p>`).join("")}
  ${ex?`<h3>Exercise ${state.ex+1}/${g.exercises.length}</h3><p>${esc(ex.prompt)}</p>
  <input id="b1pAns" lang="ko" style="width:100%" autocomplete="off">
  <p><button class="btn primary" id="b1pCheck" type="button">Check</button></p><div id="b1pFb"></div>`
  :`<p>All exercises done.</p>`}`);
  $("b1pBack").onclick=()=>{state={};render()};
  if(ex)$("b1pCheck").onclick=()=>{const ok=typedCheck($("b1pAns").value,ex.answer,ex.accept);
   if(ok){S().grammar[g.id]=Math.max(S().grammar[g.id]||0,state.ex+1);save()}
   $("b1pFb").innerHTML=`<p>${ok?"✓ Correct.":"✗ Model answer: <b lang='ko'>"+esc(ex.answer)+"</b>"}</p><button class="btn primary" id="b1pNext" type="button">Next</button>`;
   $("b1pNext").onclick=()=>{state.ex++;render()}};
  return}
 body(`<h2>Grammar B1–B2</h2>`+DATA.grammar.map(g=>
 `<p><button class="btn" data-gram="${esc(g.id)}" type="button"><span lang="ko">${esc(g.title)}</span> · ${S().grammar[g.id]||0}/${g.exercises.length}</button></p>`).join(""));
 document.querySelectorAll("[data-gram]").forEach(b=>b.onclick=()=>{state={open:b.dataset.gram,ex:0};render()});
}
/* ENTRY TEST */
function similarity(a,b){a=norm(a);b=norm(b);if(!a||!b)return 0;
 const dp=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);
 for(let j=0;j<=b.length;j++)dp[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
  dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
 return 1-dp[a.length][b.length]/Math.max(a.length,b.length)}
function makeListening(recentSig,recentOrders){
 const times=["오전 아홉 시","오전 아홉 시 반","오전 열 시","오전 열한 시","오후 한 시","오후 두 시","오후 세 시 반","오후 네 시","오후 다섯 시","오후 여섯 시","오후 일곱 시"];
 const places=["도서관","카페","공원","학교 앞","역 앞","시장 입구","체육관","서점","박물관 앞","강변"];
 const acts=[["한국어 공부","한국어를 공부해요"],["영화 보기","영화를 봐요"],["산책","산책해요"],["숙제","숙제를 해요"],["운동","운동해요"],["책 읽기","책을 읽어요"],["사진 찍기","사진을 찍어요"],["장보기","장을 봐요"]];
 const who=["민수","지연","현우","서연","지훈","하은","태민","수아","민지","준호"];
 let ot,nt,op,np,oa,na,w,sig,tries=0;
 do{[ot,nt]=pick(times,2);[op,np]=pick(places,2);[oa,na]=pick(acts,2);w=pick(who,1)[0];
  sig=[ot,nt,op,np,oa[0],na[0],w].join("|")}while(sig===recentSig&&tries++<40);
 const intended={"한국어 공부":"한국어 공부를","영화 보기":"영화 보기를","산책":"산책을","숙제":"숙제를","운동":"운동을","책 읽기":"책 읽기를","사진 찍기":"사진 찍기를","장보기":"장보기를"};
 const templates=[
  `원래 ${ot}에 ${op}에서 ${intended[oa[0]]} 하려고 했어요. 그런데 계획이 바뀌었어요. ${nt}에 ${np}에서 ${na[1]}. ${w}도 같이 와요.`,
  `계획이 바뀌었어요. ${ot}에 ${op}에서 ${intended[oa[0]]} 하려고 했지만, 이제 ${nt}에 ${np}에서 ${na[1]}. ${w}도 같이 와요.`];
 const text=templates[randInt(templates.length)];
 const mk=(id,q,answer,pool)=>{let options=shuffleOptions([answer,...pick(pool.filter(x=>x!==answer),3)]);
  if(recentOrders&&recentOrders[id]===options.join("|"))options=options.slice(1).concat(options[0]);
  return{id,q,options,answer}};
 const qs=shuffle([
  mk("newTime","What is the new time?",nt,times),
  mk("newPlace","Where will they meet now?",np,places),
  mk("newActivity","What will they do now?",na[0],acts.map(x=>x[0])),
  mk("oldPlace","What was the original plan's place?",op,places),
  mk("who","Who is also coming?",w,who)]);
 return{text,qs,sig,orders:Object.fromEntries(qs.map(q=>[q.id,q.options.join("|")]))};
}
function makeSpeaking(recentSigs){
 const days=[["월요일","Monday"],["화요일","Tuesday"],["수요일","Wednesday"],["목요일","Thursday"],["금요일","Friday"],["토요일","Saturday"],["일요일","Sunday"]];
 const scenes=[
  ["도서관","the library","한국어를 공부해요","study Korean"],["도서관","the library","책을 읽어요","read a book"],
  ["카페","a cafe","친구를 만나요","meet a friend"],["카페","a cafe","커피를 마셔요","drink coffee"],
  ["공원","the park","산책해요","take a walk"],["공원","the park","운동해요","exercise"],
  ["시장","the market","장을 봐요","buy groceries"],["서점","a bookstore","책을 사요","buy a book"],
  ["학교","school","한국어 수업을 들어요","take a Korean class"],["집","home","영화를 봐요","watch a movie"],
  ["식당","a restaurant","점심을 먹어요","eat lunch"],["체육관","the gym","수영해요","swim"]];
 const combos=[];days.forEach(d=>scenes.forEach(sc=>combos.push({day:d[0],place:sc[0],
  en:`Say: On ${d[1]}, I ${sc[3]} at ${sc[1]}.`,ko:`${d[0]}에 ${sc[0]}에서 ${sc[2]}.`,
  sig:`${d[0]}|${sc[0]}|${sc[2]}`})));
 /* Five distinct scenes/days where possible, none repeated from last attempt. */
 const chosen=[],usedDay=new Set(),usedScene=new Set();
 for(const c of pickAvoid(combos,combos.length,recentSigs,x=>x.sig)){
  if(chosen.length>=5)break;
  if(usedDay.has(c.day)||usedScene.has(c.place+"|"+c.ko))continue;
  chosen.push(c);usedDay.add(c.day);usedScene.add(c.place+"|"+c.ko)}
 return shuffle(chosen);
}
function retakeInfo(){
 const at=S().entry.attempts;if(!at.length||unlocked())return{ok:true};
 const last=at[at.length-1],waitUntil=last.startedAt+3*DAY;
 const mins=Number.isFinite(+last.studyAtStart)?Math.max(0,studyTotalAll()-(+last.studyAtStart)):studyTotalSince(last.startedAt);
 return{ok:Date.now()>=waitUntil&&mins>=30,waitUntil,mins};
}
function startEntry(){
 const s=S(),now=Date.now(),last=s.entry.attempts[s.entry.attempts.length-1]||{};
 const recentTypes=new Set(s.entry.attempts.slice(-2).flatMap(a=>a.readingTypes||[]));
 /* Reading: distinct types, skip types from last two attempts; exact passage/question also avoided. */
 let byType={};DATA.reading.forEach((p,i)=>{(byType[p.type]=byType[p.type]||[]).push({...p,_i:i})});
 let types=shuffle(Object.keys(byType).filter(t=>!recentTypes.has(t)));
 if(types.length<6)types=types.concat(shuffle(Object.keys(byType).filter(t=>recentTypes.has(t))));
 const reading=types.slice(0,6).map(t=>{
  const p=pickAvoid(byType[t],1,last.readingIds||[],x=>x._i)[0];
  const qi=pickAvoid(p.questions.map((q,i)=>i),1,(last.readingQuestionIds||[]).filter(x=>String(x).startsWith(p._i+":")).map(x=>+String(x).split(":")[1]))[0];
  const q=p.questions[qi];
  return{id:p._i,questionId:p._i+":"+qi,type:p.type,passage:p.passage,q:q.q,
   options:shuffleOptions(q.options),answer:q.options[q.answer]}});
 const listening=makeListening(last.listeningSig,last.listeningOrders);
 const particleItems=pickAvoid(DATA.particles.map((q,i)=>({...q,_i:i})),10,last.particleIds||[],q=>q._i);
 const joiningItems=pickAvoid(DATA.joining.map((q,i)=>({...q,_i:i})),4,last.joiningIds||[],q=>q._i);
 const speaking=makeSpeaking(last.speakingSigs||[]);
 const focuses=["Include who you were with.","Include where you went.","Include what the weather was like.","Include one thing that surprised you.","Include how you felt at the end."];
 const paragraphFocus=pickAvoid(focuses,1,last.paragraphFocus?[last.paragraphFocus]:[])[0];
 /* Store only item IDs/signatures (never answers) so the next attempt can avoid exact repeats. */
 const attempt={startedAt:now,readingTypes:reading.map(r=>r.type),readingIds:reading.map(r=>r.id),
  readingQuestionIds:reading.map(r=>r.questionId),listeningSig:listening.sig,listeningOrders:listening.orders,
  particleIds:particleItems.map(q=>q._i),joiningIds:joiningItems.map(q=>q._i),
  speakingSigs:speaking.map(x=>x.sig),paragraphFocus,studyAtStart:studyTotalAll()};
 s.entry.attempts.push(attempt);save(); /* starting counts as an attempt */
 state={test:{listening,reading,paragraphFocus,
  particles:particleItems.map(q=>({...q,options:shuffleOptions(q.options),answer:q.options[q.answer]})),
  joining:joiningItems,speaking,
  answers:{},particleAnswers:{},joinAnswers:{},paragraph:"",spoken:{},attempt}};
 render();
}
function choiceHTML(name,qs,answers){
 return qs.map((q,i)=>`<fieldset><legend>${i+1}. ${esc(q.q||q.sentence||"")}</legend>
 ${q.passage?`<p lang="ko">${esc(q.passage)}</p>`:""}
 ${q.options.map(o=>`<label style="display:block"><input type="radio" name="${name}${i}" value="${esc(o)}" ${answers[i]===o?"checked":""}> <span lang="ko">${esc(o)}</span></label>`).join("")}
 </fieldset>`).join("");
}
function collectChoices(name,n,out){for(let i=0;i<n;i++){const el=document.querySelector(`input[name="${name}${i}"]:checked`);if(el)out[i]=el.value}}
function rEntry(){
 const s=S();
 if(unlocked()){body(`<h2>B1 Entry Test</h2><p>B1 content is unlocked. ${s.entry.passed?"You passed the entry test.":"Your earlier unlock still counts."}</p>`);return}
 if(!state.test){
  const r=retakeInfo(),last=s.entry.attempts[s.entry.attempts.length-1];
  body(`<h2>B1 Entry Test</h2>
  <p>The only way to unlock B1. Listening 15% · Reading 30% · Writing 30% · Speaking 25%.</p>
  <p>Pass: 80% overall, 70% in every section, and 9/10 particles. Starting counts as an attempt. A retake needs 3 days and 30 more study minutes.</p>
  ${last&&last.scores?`<p>Last attempt: overall ${last.scores.overall}% · Listening ${last.scores.listening}% · Reading ${last.scores.reading}% · Writing ${last.scores.writing}% · Speaking ${last.scores.speaking}%</p>`:""}
  ${r.ok?`<button class="btn primary" id="b1pStart" type="button">Start test</button>`
   :`<p>Retake available after ${new Date(r.waitUntil).toLocaleDateString()} and 30 study minutes since the last attempt (so far ${r.mins}).</p>`}`);
  if(r.ok)$("b1pStart").onclick=startEntry;return}
 const t=state.test;
 body(`<h2>B1 Entry Test</h2>
 <h3>Listening (15%)</h3><p><button class="btn" id="b1pPlayListen" type="button">Play listening</button></p>
 ${choiceHTML("lis",t.listening.qs,t.answers)}
 <h3>Reading (30%)</h3>${choiceHTML("read",t.reading,t.readAnswers||(t.readAnswers={}))}
 <h3>Writing (30%)</h3><h4>Particles</h4>${choiceHTML("part",t.particles.map(q=>({q:q.sentence,options:q.options})),t.particleAnswers)}
 <h4>Sentence joining</h4>
 ${t.joining.map((j,i)=>`<p>${esc(j.prompt)}<br><span lang="ko">${esc(j.parts)}</span><br>
 <input data-join="${i}" lang="ko" style="width:100%" value="${esc(t.joinAnswers[i]||"")}"></p>`).join("")}
 <h4>Paragraph: last weekend</h4><p>${esc(t.paragraphFocus||"")}</p>
 <textarea id="b1pPara" lang="ko" rows="6" style="width:100%">${esc(t.paragraph)}</textarea>
 <h3>Speaking (25%)</h3>
 ${t.speaking.map((sp,i)=>`<p>${i+1}. ${esc(sp.en)}<br>
 <button class="btn sm" data-speak="${i}" type="button">Record</button>
 <span data-spoken="${i}" lang="ko">${esc(t.spoken[i]||"")}</span></p>`).join("")}
 <p class="hint">You can re-record. Speech recognition needs microphone permission.</p>
 <div id="b1pWarn"></div>
 <p><button class="btn primary" id="b1pSubmit" type="button">Submit test</button></p>`);
 $("b1pPlayListen").onclick=()=>speakAny(t.listening.text);
 document.querySelectorAll("[data-speak]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.speak,SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){$("b1pWarn").innerHTML="<p>Speech recognition is not supported in this browser.</p>";return}
  const rec=new SR();rec.lang="ko-KR";rec.interimResults=false;
  b.textContent="Listening…";
  rec.onresult=e=>{t.spoken[i]=e.results[0][0].transcript;
   document.querySelector(`[data-spoken="${i}"]`).textContent=t.spoken[i];b.textContent="Re-record"};
  rec.onerror=e=>{b.textContent="Record";const kind=e&&e.error;
   $("b1pWarn").innerHTML="<p>"+(kind==="not-allowed"||kind==="service-not-allowed"
    ?"Microphone permission was denied. Allow the microphone, then record again — your attempt is not submitted yet."
    :kind==="network"?"Speech recognition needs a connection in this browser. Reconnect and record again."
    :"Recording failed ("+esc(kind||"unknown")+") — try again.")+"</p>"};
  rec.onend=()=>{if(b.textContent==="Listening…")b.textContent="Record"};
  try{rec.start()}catch(e){b.textContent="Record";
   $("b1pWarn").innerHTML="<p>Recording could not start — try again.</p>"}});
 $("b1pSubmit").onclick=()=>{
  collectChoices("lis",5,t.answers);collectChoices("read",6,t.readAnswers);collectChoices("part",10,t.particleAnswers);
  document.querySelectorAll("[data-join]").forEach(x=>t.joinAnswers[x.dataset.join]=x.value);
  t.paragraph=$("b1pPara").value;
  const unanswered=(5-Object.keys(t.answers).length)+(6-Object.keys(t.readAnswers).length)+(10-Object.keys(t.particleAnswers).length);
  if(unanswered&&!state.warned){state.warned=true;
   $("b1pWarn").innerHTML=`<p><b>${unanswered} choice question(s) unanswered.</b> Press Submit again to submit anyway.</p>`;return}
  submitEntry()};
}
function scoreEntry(t){
 const lis=t.listening.qs.filter((q,i)=>t.answers[i]===q.answer).length/5*100;
 const read=t.reading.filter((q,i)=>t.readAnswers[i]===q.answer).length/6*100;
 const partN=t.particles.filter((q,i)=>t.particleAnswers[i]===q.answer).length;
 const joinN=t.joining.filter((j,i)=>typedCheck(t.joinAnswers[i]||"",j.answer,j.accept)).length;
 const para=t.paragraph||"",sentences=para.split(/[.!?。]/).filter(x=>x.trim().length>2).length;
 const chars=(para.match(/[가-힣]/g)||[]).length;
 const past=/(았|었|했|갔|왔|봤|먹었|만났)/.test(para);
 const connectors=["그리고","하지만","그래서","그런데","왜냐하면","먼저","그다음에","마지막으로"].filter(c=>para.includes(c)).length;
 const paraScore=((sentences>=4)+(chars>=60)+past+(connectors>=2))/4*100;
 const writing=partN/10*40+joinN/4*35+paraScore*0.25;
 const speakN=t.speaking.filter((sp,i)=>{const v=t.spoken[i]||"";
  return v.includes(sp.day)&&v.includes(sp.place)&&similarity(v,sp.ko)>=0.85}).length;
 const speaking=speakN/5*100;
 const overall=lis*0.15+read*0.30+writing*0.30+speaking*0.25;
 const scores={listening:Math.round(lis),reading:Math.round(read),writing:Math.round(writing),
  speaking:Math.round(speaking),overall:Math.round(overall),particles:partN};
 const passed=overall>=80&&lis>=70&&read>=70&&writing>=70&&speaking>=70&&partN>=9;
 return{scores,passed};
}
function submitEntry(){
 const t=state.test,{scores,passed}=scoreEntry(t),s=S();
 t.attempt.scores=scores;t.attempt.passed=passed;t.attempt.finishedAt=Date.now();
 if(passed){s.entry.passed=true;s.entry.passedAt=Date.now();meta().b1UnlockedAt=meta().b1UnlockedAt||Date.now()}
 save();state={};
 body(`<h2>B1 Entry Test result</h2>
 <p>${passed?"<b>Passed — B1 content unlocked.</b>":"Not passed yet. A retake needs 3 days and 30 more study minutes."}</p>
 <ul><li>Overall: ${scores.overall}%</li><li>Listening: ${scores.listening}%</li>
 <li>Reading: ${scores.reading}%</li><li>Writing: ${scores.writing}%</li><li>Speaking: ${scores.speaking}%</li></ul>
 <p class="hint">Section scores only — no answer key.</p>`);
 if(passed&&window.__ksbB1&&window.__ksbB1.check)window.__ksbB1.check();
}
/* test hooks */
window.__ksbB1Plus={open,render,scoreEntry,gradeSRS,dueItems,weakFeatures,studyMinutes,studyWeek,injectHomeStudy,refreshStudyUI,similarity,makeListening,makeSpeaking,pickAvoid,shuffleOptions,
 _setTab:t=>{tab=t},_state:()=>state,_startEntry:startEntry,_submit:submitEntry,DATA};
ensureUI();initHomeStudy();
})();



/* Per-skill mastery model (existing data only, no placement test) (2026-12-27)
   Honest estimate only: not a CEFR certificate. A2-only evidence has a
   difficulty ceiling, so it can never by itself claim B2. */
(function(){
"use strict";
const $id=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const DAY=864e5, DEADLINE=new Date(2027,11,31,23,59,59).getTime();
const SKILLS=[
 ["listening","Listening"],["reading","Reading"],["grammar","Grammar"],
 ["vocab","Vocabulary (Anki/saved)"],["writing","Writing"],["speaking","Speaking"]];
const app=()=>window.__ksbApp||{};
function meta(){const a=app();return a.ensureMeta?a.ensureMeta():((a.prog&&a.prog.meta)||{})}
function prog(){return app().prog||{quiz:{},hist:[],miss:[]}}
function save(){try{app().saveProg&&app().saveProg()}catch(e){}}
function state(){
 const m=meta();if(!m.b1plus||typeof m.b1plus!=="object")m.b1plus={};
 if(!m.b1plus.mastery||typeof m.b1plus.mastery!=="object")
  m.b1plus.mastery={v:1,snapshots:[]};
 const s=m.b1plus.mastery;
 if(!Array.isArray(s.snapshots))s.snapshots=[];
 return s;
}
const labelOf=x=>{
 if(x==null||!isFinite(x))return"not enough evidence";
 if(x<1.75)return"A1+";if(x<2.25)return"A2";if(x<2.75)return"A2+";
 if(x<3.25)return"B1";if(x<3.75)return"B1+";if(x<4.25)return"B2";return"B2+";
};
const bandLabel=(lo,hi)=>labelOf(lo)===labelOf(hi)?labelOf(lo):labelOf(lo)+"–"+labelOf(hi);
/* score 0..1 on material of a given difficulty -> implied level.
   floor/ceil keep easy material from proving a high level. */
function implied(score,floor,ceil){return floor+clamp(score,0,1)*(ceil-floor)}
function recency(at,halfDays,now){
 if(!at)return .55;
 const age=Math.max(0,(now-at)/DAY);
 return Math.pow(.5,age/(halfDays||120));
}
function add(ev,skill,level,weight,n,at,label,now,half){
 if(level==null||!isFinite(level)||!(weight>0))return;
 ev[skill].push({level:clamp(level,1.2,4.8),weight:weight*recency(at,half,now),
  n:Math.max(0,n||0),at:at||null,label});
}
function quizEv(ev,skill,key,floor,ceil,weight,label,now){
 const q=(prog().quiz||{})[key];if(!q||!q[1])return;
 const hist=(prog().hist||[]).filter(h=>h&&h[1]===key);
 const at=hist.length?hist[hist.length-1][0]:null;
 /* shrink small samples toward 55% so 2/2 is not mastery */
 const score=(q[0]+2.2)/(q[1]+4);
 add(ev,skill,implied(score,floor,ceil),weight*Math.min(1,q[1]/25),q[1],at,label,now,150);
}
function collectEvidence(now){
 now=now||Date.now();
 const ev={};SKILLS.forEach(([k])=>ev[k]=[]);
 const m=meta(),p=prog(),b1=m.b1plus||{};
 /* adaptive grammar tags (existing model) */
 try{
  const A=window.__ksbAdaptive;
  if(A&&A.state&&A.eff&&A.progression){
   const st=A.state(),pr=A.progression();
   const cov=pr.coverage||0;
   add(ev,"grammar",implied(pr.a2Mastery,1.7,2.95),1.6*Math.min(1,cov*1.4),
    Math.round(cov*54),null,"A2 grammar topics",now,180);
   const tag=(name,skill,floor,ceil,w,label)=>{
    const e=A.eff(st.tags[name],now);
    if(e&&e.evidence>=1)add(ev,skill,implied(e.adj,floor,ceil),
     w*Math.min(1,e.evidence/12),Math.round(e.evidence),
     st.tags[name]&&st.tags[name].lastAt,label,now,150);
   };
   tag("skill:listen","listening",1.7,2.9,1,"Listening practice");
   tag("skill:read","reading",1.7,2.9,1,"Reading practice");
   tag("skill:type","writing",1.7,2.9,1,"Typed production");
   tag("skill:production","writing",1.7,3,0.8,"Sentence production");
   tag("skill:speak","speaking",1.7,2.9,1,"Speaking practice");
   tag("vocab:anki","vocab",1.8,3.1,0.9,"Anki words");
  }
 }catch(e){}
 quizEv(ev,"listening","skill:listen",1.7,2.9,.8,"Listening questions",now);
 quizEv(ev,"reading","skill:read",1.7,2.9,.8,"Reading questions",now);
 quizEv(ev,"writing","skill:type",1.7,2.9,.8,"Typed answers",now);
 quizEv(ev,"speaking","skill:speak",1.7,2.9,.8,"Spoken answers",now);
 /* course lessons 26-33 = A2, 34-49 = B1 */
 try{
  const ls=(m.course||{}).lessons||{};let a2=0,b1n=0,last=0;
  Object.entries(ls).forEach(([n,l])=>{if(l&&l.completedAt){last=Math.max(last,l.completedAt);
   if(+n<=33)a2++;else b1n++}});
  if(a2)add(ev,"grammar",implied(a2/8,1.9,2.8),.7,a2,last,"A2 course lessons",now,240);
  if(b1n)add(ev,"grammar",implied(b1n/16,2.7,3.8),1,b1n,last,"B1 course lessons",now,240);
 }catch(e){}
 /* B1-B2 grammar topics completed (3 exercises each) */
 try{
  const g=b1.grammar||{},done=Object.values(g).reduce((s,x)=>s+Math.min(3,+x||0),0);
  if(done)add(ev,"grammar",implied(done/30,2.8,4.2),1.1,done,null,"B1–B2 grammar topics",now,180);
 }catch(e){}
 /* assignments: listening by CEFR tag */
 try{
  const items=((m.assignments||{}).items)||{},data=window.__KSB_ASSIGNMENTS||[];
  const byId={};data.forEach(a=>byId[a.id]=a);
  const buckets={};
  Object.entries(items).forEach(([id,it])=>{
   if(!it||!it.lastTotal)return;
   const cefr=(byId[id]&&byId[id].cefr)||"A2+";
   const b=buckets[cefr]||(buckets[cefr]={ok:0,tot:0,n:0,at:0});
   b.ok+=it.lastScore||0;b.tot+=it.lastTotal;b.n++;b.at=Math.max(b.at,it.lastAt||0);
  });
  const ranges={"A1 Review":[1.3,2.2],"A2":[1.8,2.8],"A2+":[2.1,3.1],"B1 stretch":[2.5,3.7],"B1":[2.6,3.8]};
  Object.entries(buckets).forEach(([cefr,b])=>{
   const r=ranges[cefr]||ranges["A2+"];
   add(ev,"listening",implied(b.tot?b.ok/b.tot:0,r[0],r[1]),
    1.5*Math.min(1,b.n/12),b.n,b.at||null,"과제 listening ("+cefr+")",now,150);
  });
 }catch(e){}
 /* long-form understood % */
 try{
  const u=((m.abg||{}).understood)||[];
  if(u.length){const last=u.slice(-6),avg=last.reduce((s,x)=>s+(x.pct||0),0)/last.length/100;
   add(ev,"listening",implied(avg,2.2,3.9),1.3*Math.min(1,u.length/6),u.length,
    last[last.length-1].at,"K-drama understood %",now,120);}
 }catch(e){}
 /* reading stories + library */
 try{
  const items=((m.reading||{}).items)||{},vals=Object.values(items).filter(x=>x&&(x.best!=null||x.lastScore!=null));
  if(vals.length){const avg=vals.reduce((s,x)=>s+clamp(x.best!=null?x.best:x.lastScore,0,1),0)/vals.length;
   add(ev,"reading",implied(avg,1.9,3.1),1.2*Math.min(1,vals.length/8),vals.length,
    Math.max(...vals.map(x=>x.lastAt||0))||null,"Graded stories",now,150);}
  const lib=b1.library||{},done=Object.values(lib).filter(Boolean).length;
  if(done)add(ev,"reading",implied(Math.min(1,done/14),2.3,4),.8,done,null,"Library texts",now,180);
 }catch(e){}
 /* diary writing: count + correction rate */
 try{
  const d=((m.abg||{}).diary)||[];
  if(d.length){
   let tot=0,changed=0;
   d.slice(-20).forEach(e=>(e.items||[]).forEach(it=>{tot++;if(it.ko!==it.orig)changed++}));
   const clean=tot?1-changed/tot:.6;
   add(ev,"writing",implied(.35+.65*clean,2,3.6),1.1*Math.min(1,d.length/10),d.length,
    d[d.length-1].at,"일기 diary",now,120);
  }
 }catch(e){}
 /* speaking metrics + conversation + benchmark ease */
 try{
  const byId=((m.speaking||{}).byId)||{};let att=0,good=0,last=0;
  Object.values(byId).forEach(v=>{att+=v.attempts||0;good+=(v.correct||0)+.6*(v.close||0);
   last=Math.max(last,v.lastAt||0)});
  if(att>=3)add(ev,"speaking",implied((good+2)/(att+4),1.8,3.2),
   1.3*Math.min(1,att/30),att,last||null,"Mic checks",now,120);
  const conv=((m.conversation||{}).scenarios)||{};
  const done=Object.values(conv).filter(x=>x&&x.done).length;
  if(done)add(ev,"speaking",implied(done/6,2,3.2),.7,done,null,"대화 scenarios",now,180);
  const bench=((m.abg||{}).benchmarks)||[];
  if(bench.length){const lastB=bench[bench.length-1];
   if(lastB.ease)add(ev,"speaking",implied((lastB.ease-1)/4,2,3.8),.8,bench.length,lastB.at,"Monthly retell ease",now,90);
   if(lastB.listenPct!=null)add(ev,"listening",implied(lastB.listenPct/100,2.2,3.8),.8,bench.length,lastB.at,"Monthly benchmark clip",now,90);}
 }catch(e){}
 /* vocab: SRS retention + saved */
 try{
  const srs=b1.srs||{},vals=Object.values(srs);
  if(vals.length>=5){
   const mature=vals.filter(x=>(x.step||x.interval||0)>=3).length;
   add(ev,"vocab",implied(.4+.6*(mature/vals.length),2,3.6),
    Math.min(1,vals.length/60),vals.length,null,"Spaced review retention",now,120);
  }
 }catch(e){}
 /* B1 Entry Test attempts: strongest calibrated signal */
 try{
  const attempts=((b1.entry||{}).attempts)||[];
  attempts.filter(t=>t&&t.scores).slice(-2).forEach(t=>{
   const at=t.finishedAt||t.startedAt,w=2.2;
   const put=(skill,pct)=>{if(pct!=null)add(ev,skill,implied(pct/100,2.2,3.9),w,1,at,"B1 Entry Test",now,180)};
   put("listening",t.scores.listening);put("reading",t.scores.reading);
   put("writing",t.scores.writing);put("speaking",t.scores.speaking);
   if(t.scores.particles!=null)add(ev,"grammar",implied(t.scores.particles/10,2.2,3.7),1.6,10,at,"Entry particles",now,180);
  });
 }catch(e){}
 return ev;
}
function estimateSkill(list){
 if(!list||!list.length)return{level:null,lo:null,hi:null,confidence:0,n:0,sources:0,label:"not enough evidence"};
 const W=list.reduce((s,x)=>s+x.weight,0);
 if(W<=0)return{level:null,lo:null,hi:null,confidence:0,n:0,sources:0,label:"not enough evidence"};
 const rawMean=list.reduce((s,x)=>s+x.weight*x.level,0)/W;
 const priorW=.35,mean=(rawMean*W+2.1*priorW)/(W+priorW);
 const variance=list.reduce((s,x)=>s+x.weight*Math.pow(x.level-rawMean,2),0)/W;
 const n=list.reduce((s,x)=>s+x.n,0);
 /* uncertainty: less weight, fewer sources, disagreement -> wider band */
 let half=.12+.42/Math.sqrt(1+W*2.2)+Math.min(.22,Math.sqrt(variance)*.35);
 if(list.length<2)half+=.12;
 half=clamp(half,.18,.85);
 const confidence=clamp(W/(W+1.6)*(1-Math.min(.4,Math.sqrt(variance)*.3)),0,1);
 return{level:mean,lo:clamp(mean-half,1.2,4.8),hi:clamp(mean+half,1.2,4.8),
  half,confidence,n,sources:list.length,
  top:list.slice().sort((a,b)=>b.weight-a.weight).slice(0,3).map(x=>x.label)};
}
function pace(overall,now){
 now=now||Date.now();
 const daysLeft=Math.max(0,Math.ceil((DEADLINE-now)/DAY));
 const b1=b1plusStudy(now);
 if(overall==null)return{daysLeft,currentAvg:b1.avg7,target:b1.target};
 const gapB2=Math.max(0,4-overall),gapB1=Math.max(0,3-overall);
 /* guided-hours rule of thumb, shown as a range on purpose:
    roughly 190-300 focused hours per full CEFR level at this stage */
 const hoursLo=gapB2*190,hoursHi=gapB2*300;
 const needLo=daysLeft?hoursLo*60/daysLeft:0,needHi=daysLeft?hoursHi*60/daysLeft:0;
 const atTarget=b1.target,atCurrent=b1.avg7;
 const eta=(mins,hours)=>mins>0?now+(hours*60/mins)*DAY:null;
 return{daysLeft,gapB1,gapB2,hoursLo,hoursHi,needLo,needHi,
  currentAvg:atCurrent,target:atTarget,
  etaTargetLo:eta(atTarget,hoursLo),etaTargetHi:eta(atTarget,hoursHi),
  etaCurrentLo:eta(atCurrent,hoursLo),etaCurrentHi:eta(atCurrent,hoursHi),
  onTrack:atTarget>=needLo,comfortable:atTarget>=needHi};
}
function b1plusStudy(now){
 const s=(meta().b1plus||{}).study||{};
 const total=window.__ksbStudyMins?window.__ksbStudyMins(window.__ksbDayKeys(7)):0;
 return{target:[20,60,120].includes(s.target)?s.target:60,avg7:Math.round(total/7),week:total};
}
function compute(now){
 now=now||Date.now();
 const ev=collectEvidence(now),skills={};
 SKILLS.forEach(([k])=>skills[k]=estimateSkill(ev[k]));
 const known=SKILLS.map(([k])=>skills[k]).filter(s=>s.level!=null);
 let overall=null,lo=null,hi=null,confidence=0;
 if(known.length>=3){
  const W=known.reduce((s,x)=>s+.4+x.confidence,0);
  overall=known.reduce((s,x)=>s+(.4+x.confidence)*x.level,0)/W;
  const spread=Math.sqrt(known.reduce((s,x)=>s+Math.pow(x.level-overall,2),0)/known.length);
  const half=clamp(.12+known.reduce((s,x)=>s+x.half,0)/known.length*.55+spread*.2,.18,.65);
  lo=clamp(overall-half,1.2,4.8);hi=clamp(overall+half,1.2,4.8);
  confidence=known.reduce((s,x)=>s+x.confidence,0)/known.length;
 }
 const weakest=SKILLS.map(([k,name])=>({k,name,...skills[k]}))
  .filter(s=>s.level!=null).sort((a,b)=>a.level-b.level)[0]||null;
 return{at:now,skills,overall,lo,hi,confidence,weakest,pace:pace(overall,now),
  evidence:ev};
}
function snapshot(model){
 try{
  const s=state(),last=s.snapshots[s.snapshots.length-1];
  if(model.overall==null)return;
  if(last&&new Date(last.at).toDateString()===new Date(model.at).toDateString())return;
  const skills={};SKILLS.forEach(([k])=>{if(model.skills[k].level!=null)skills[k]=+model.skills[k].level.toFixed(2)});
  s.snapshots.push({at:model.at,overall:+model.overall.toFixed(2),skills});
  if(s.snapshots.length>400)s.snapshots=s.snapshots.slice(-400);
  save();
 }catch(e){}
}
const fmtDate=t=>t?new Date(t).toLocaleDateString("en-GB",{month:"short",year:"numeric"}):"—";
function paceText(p){
 if(!p||p.gapB2==null)return"After a few sessions the pace forecast appears here.";
 if(p.gapB2<=0)return"Estimate is already at B2 — keep it there with regular use before 31 Dec 2027.";
 return`B2 by 31 Dec 2027 (${p.daysLeft} days): roughly <b>${Math.round(p.needLo)}–${Math.round(p.needHi)} min/day</b> of focused study. `+
  `Your target is ${p.target} min/day; last 7 days averaged ${p.currentAvg} min/day. `+
  `At target pace the estimate lands ${fmtDate(p.etaTargetLo)}–${fmtDate(p.etaTargetHi)} — a range, not a promise.`;
}

/* ---- advanced layer: posterior shrinkage, trend, Monte Carlo forecast ---- */
function seededRand(seed){let x=seed>>>0||1;return()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function normalRand(rnd){let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();
 return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function advanced(model){
 const now=model.at,snaps=state().snapshots||[];
 /* trend slope per 30 days from daily snapshots (least squares) */
 let slope30=null;
 if(snaps.length>=3){
  const pts=snaps.slice(-60),t0=pts[0].at;
  const xs=pts.map(p=>(p.at-t0)/DAY),ys=pts.map(p=>p.overall);
  const mx=xs.reduce((a,b)=>a+b,0)/xs.length,my=ys.reduce((a,b)=>a+b,0)/ys.length;
  const den=xs.reduce((a,x)=>a+(x-mx)*(x-mx),0);
  if(den>0)slope30=xs.reduce((a,x,i)=>a+(x-mx)*(ys[i]-my),0)/den*30;
 }
 /* recent accuracy momentum from answer history */
 let momentum=null;
 try{
  const hist=(prog().hist||[]).filter(h=>h&&h[0]);
  const last=hist.filter(h=>now-h[0]<30*DAY),prev=hist.filter(h=>now-h[0]>=30*DAY&&now-h[0]<60*DAY);
  if(last.length>=20&&prev.length>=20){
   const acc=a=>a.reduce((s,h)=>s+(h[2]?1:0),0)/a.length;
   momentum=Math.round((acc(last)-acc(prev))*100);
  }
 }catch(e){}
 /* freshness: newest evidence age per skill */
 const freshness={};
 SKILLS.forEach(([k])=>{
  const ats=(model.evidence[k]||[]).map(x=>x.at).filter(Boolean);
  freshness[k]=ats.length?Math.round((now-Math.max(...ats))/DAY):null;
 });
 const stale=SKILLS.filter(([k])=>freshness[k]!=null&&freshness[k]>=14).map(([,n])=>n);
 /* study-time split recommendation by gap to B2, boosted when confidence low */
 const gaps=SKILLS.map(([k,name])=>{const sk=model.skills[k];
  return{k,name,gap:sk.level==null?.9:Math.max(.08,4-sk.level),
   boost:1+(1-(sk.confidence||0))*.5}});
 const gTot=gaps.reduce((a,g)=>a+g.gap*g.boost,0);
 const split=gaps.map(g=>({...g,pct:Math.round(g.gap*g.boost/gTot*100)}))
  .sort((a,b)=>b.pct-a.pct);
 /* Monte Carlo: sample current level, hours-per-level, adherence */
 let mc=null;
 if(model.overall!=null&&model.pace.daysLeft>0){
  const rnd=seededRand(20271231),N=900;let hitB2=0,hitB1=0;const finals=[];
  const sd=Math.max(.12,(model.hi-model.lo)/3.2);
  const adherence=clamp(model.pace.target?model.pace.currentAvg/model.pace.target:.7,.35,1.1);
  for(let i=0;i<N;i++){
   const start=clamp(model.overall+normalRand(rnd)*sd,1.4,4.7);
   const hoursPerLevel=190+rnd()*110;
   const mins=model.pace.target*clamp(adherence+normalRand(rnd)*.18,.25,1.25);
   const gain=(mins*model.pace.daysLeft/60)/hoursPerLevel;
   /* diminishing returns as level rises */
   const effGain=gain*(start>=3.5?.82:start>=3?.92:1);
   const fin=start+effGain;finals.push(fin);
   if(fin>=4)hitB2++;if(fin>=3)hitB1++;
  }
  finals.sort((a,b)=>a-b);
  mc={pB2:Math.round(hitB2/N*100),pB1:Math.round(hitB1/N*100),
   median:finals[Math.floor(N/2)],p10:finals[Math.floor(N*.1)],p90:finals[Math.floor(N*.9)],
   adherence:Math.round(adherence*100)};
 }
 /* milestone ETAs at required-hours midpoint */
 const etaFor=target=>{
  if(model.overall==null||model.overall>=target)return null;
  const hours=(target-model.overall)*245;
  return model.pace.target>0?now+hours*60/model.pace.target*DAY:null;
 };
 return{slope30,momentum,freshness,stale,split,mc,
  etaB1:etaFor(3),etaB1p:etaFor(3.5),etaB2:etaFor(4)};
}
function advancedHTML(model){
 const a=advanced(model);
 if(model.overall==null)return"";
 const bits=[];
 if(a.mc)bits.push(`<b>Forecast simulation:</b> at your ${model.pace.target} min/day target (recent adherence ${a.mc.adherence}%), about <b>${a.mc.pB2}%</b> of simulated paths reach B2 by 31 Dec 2027, ${a.mc.pB1}% reach B1. Median landing level ${labelOf(a.mc.median)} (10–90% range ${labelOf(a.mc.p10)}–${labelOf(a.mc.p90)}). Simulation, not a guarantee.`);
 if(a.slope30!=null)bits.push(`<b>Trend:</b> ${a.slope30>=0?"+":""}${a.slope30.toFixed(2)} level per 30 days from daily snapshots.`);
 if(a.momentum!=null)bits.push(`<b>Momentum:</b> accuracy last 30 days is ${a.momentum>=0?"+":""}${a.momentum} points vs the 30 days before.`);
 const etas=[["B1",a.etaB1],["B1+",a.etaB1p],["B2",a.etaB2]].filter(x=>x[1]);
 if(etas.length)bits.push(`<b>Milestones at target pace:</b> ${etas.map(x=>x[0]+" around "+fmtDate(x[1])).join(" · ")}.`);
 if(a.stale.length)bits.push(`<b>Going stale:</b> no fresh evidence for ${a.stale.join(", ")} in 14+ days — the band widens until you use ${a.stale.length===1?"it":"them"} again.`);
 bits.push(`<b>Suggested study split:</b> ${a.split.map(x=>x.name+" "+x.pct+"%").join(" · ")} (by gap to B2 and how thin the evidence is).`);
 return bits.map(b=>`<p class="hint">${b}</p>`).join("");
}

function skillRows(model){
 return SKILLS.map(([k,name])=>{
  const s=model.skills[k];
  if(s.level==null)return`<div class="mm-row"><span class="mm-name">${name}</span>
   <span class="mm-bar"><i style="width:0%"></i></span>
   <span class="mm-lvl">not enough evidence yet</span></div>`;
  const pct=clamp((s.level-1.5)/3.3*100,2,100);
  const loPct=clamp((s.lo-1.5)/3.3*100,0,100),hiPct=clamp((s.hi-1.5)/3.3*100,0,100);
  return`<div class="mm-row"><span class="mm-name">${name}</span>
   <span class="mm-bar" role="img" aria-label="${name} estimate ${bandLabel(s.lo,s.hi)}">
    <em style="left:${loPct}%;width:${Math.max(2,hiPct-loPct)}%"></em><i style="width:${pct}%"></i></span>
   <span class="mm-lvl">${bandLabel(s.lo,s.hi)} · ${Math.round(clamp((s.level-2)/2,0,1)*100)}% to B2 · ${s.n} answer${s.n===1?"":"s"} · ${s.sources} source${s.sources===1?"":"s"}${s.top&&s.top.length?" · "+esc(s.top.join(", ")):""}</span></div>`;
 }).join("");
}
function cardHTML(model,compact){
 const pctB2=model.overall==null?null:Math.round(clamp((model.overall-2)/2,0,1)*100);
 const pctLo=model.lo==null?null:Math.round(clamp((model.lo-2)/2,0,1)*100);
 const pctHi=model.hi==null?null:Math.round(clamp((model.hi-2)/2,0,1)*100);
 const head=model.overall==null
  ?`<h2>Level estimate</h2><p>Not enough evidence yet. Keep studying — this fills in from your existing answers, no extra test.</p>`
  :`<h2>${bandLabel(model.lo,model.hi)} — estimated overall · ${pctB2}% of the way from A2 to B2 (${pctLo}–${pctHi}%) · goal B2 by 31 Dec 2027</h2>
    <p class="hint">${model.weakest?`Weakest right now: ${model.weakest.name} (${bandLabel(model.weakest.lo,model.weakest.hi)}). `:""}Estimate from your answers in this app — honest range, not a certificate. A2-only practice cannot prove B2, so the band stays wide until harder evidence exists.</p>`;
 return`<span class="eyebrow">Adaptive mastery model</span>${head}
  ${compact?"":`<div class="mm-rows">${skillRows(model)}</div>`}
  <p class="hint">${paceText(model.pace)}</p>${compact?"":advancedHTML(model)}
`;
}
function wireCard(el){}
let lastSig="";
function injectProgress(){
 const pg=$id("pg");if(!pg||!pg.children.length)return;
 const model=compute();snapshot(model);
 const sig=[model.overall&&model.overall.toFixed(2),
  SKILLS.map(([k])=>model.skills[k].level&&model.skills[k].level.toFixed(2)).join(","),
  model.pace.currentAvg].join("|");
 const old=$id("mmProgress");
 if(old&&old.dataset.sig===sig)return;
 const card=document.createElement("div");
 card.className="pg-ring-card mm-card";card.id="mmProgress";card.dataset.sig=sig;
 card.style.display="block";
 const snaps=state().snapshots;
 const trend=snaps.length>=2
  ?`<p class="hint">Trend: ${snaps.slice(-6).map(s=>labelOf(s.overall)+" ("+new Date(s.at).toLocaleDateString("en-GB",{day:"numeric",month:"short"})+")").join(" → ")}</p>`:"";
 card.innerHTML=cardHTML(model,false)+trend+
  `<p class="hint">How it works: each skill blends your recent answers, weighted by difficulty and recency. Easy material has a ceiling, small samples shrink toward the middle, and disagreement between sources widens the band. The B1 Entry Test counts most because its difficulty is known.</p>`;
 wireCard(card);
 if(old)old.replaceWith(card);
 else{
  const gate=$id("pgGate");
  if(gate)gate.after(card);
  else{const det=$id("pgDetails");if(det)det.before(card);else pg.appendChild(card)}
 }
}
/* merge/sanitize for b1plus.mastery (called via patched hooks) */
window.__ksbMasteryMerge=function(a,b){
 const ma=(a&&a.mastery)||{},mb=(b&&b.mastery)||{};
 const byAt=(x,y)=>{const seen=new Map();
  [...(y||[]),...(x||[])].forEach(t=>{if(t&&t.at)seen.set(t.at,t)});
  return[...seen.values()].sort((p,q)=>p.at-q.at)};
 return{v:1,snapshots:byAt(ma.snapshots,mb.snapshots).slice(-400)};
};
window.__ksbMasterySanitize=function(s){
 if(!s||typeof s!=="object")return;
 const cleanArr=(arr,max,fn)=>Array.isArray(arr)?arr.filter(x=>x&&typeof x==="object"&&+x.at>0).slice(-max).map(fn):[];
 s.snapshots=cleanArr(s.snapshots,400,t=>({at:+t.at,
  overall:clamp(+t.overall||2,1.2,4.8),
  skills:Object.fromEntries(Object.entries(t.skills||{})
   .filter(([k,v])=>SKILLS.some(([x])=>x===k)&&isFinite(+v))
   .map(([k,v])=>[k,clamp(+v,1.2,4.8)]))}));
 s.v=1;
};
window.__ksbMastery={compute,collectEvidence,estimateSkill,pace,
 injectProgress,labelOf,bandLabel,state,advanced};
function init(){
 injectProgress();
 const pg=$id("pg");
 if(pg)new MutationObserver(()=>setTimeout(injectProgress,60)).observe(pg,{childList:true});
 /* recompute at most daily in the background so a new day updates the estimate */
 setInterval(()=>{injectProgress()},3600000);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();



/* Mistakes -> targeted drills (2026-12-27). Debt view lives in schedule module. */
(function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s||"").normalize("NFC").replace(/[\s.,!?;:'"“”‘’()\[\]{}~…·\-]/g,"");
function prog(){try{return window.__ksbApp.prog}catch(e){try{return JSON.parse(localStorage.getItem("ksb_progress")||"{}")}catch(e2){return{}}}}
function save(){try{window.__ksbApp.saveProg()}catch(e){}}
function miss(){const p=prog();return Array.isArray(p.miss)?p.miss.filter(m=>m&&m.ko):[]}
const CATS=[
 ["particle",/particle|subj|obj|topic|whom|은|는|이\/가|을\/를/i,"Particles"],
 ["tense",/tense|past|future/i,"Tense"],
 ["register",/register|level|honor|casual|polite|반말|해요|합니다/i,"Register"],
 ["negation",/neg/i,"Negation"],
 ["order",/order|arrange/i,"Word order"],
 ["ending",/ending|mood|question|clause|connector|modifier|story/i,"Endings & connectors"],
 ["listening",/listen/i,"Listening"],
 ["speaking",/speak|shadow/i,"Speaking"]];
function catOf(m){const t=(m.feat||"")+" "+(m.type||"");for(const c of CATS)if(c[1].test(t))return c[0];
 if(/verb|conj|batchim|irregular/i.test(t))return"verb";return"verb"}
const CATLABEL={particle:"Particles",tense:"Tense",register:"Register",negation:"Negation",order:"Word order",
 ending:"Endings & connectors",listening:"Listening",speaking:"Speaking",verb:"Verb forms"};
/* Fresh generated items per category (original, A2, typed). accept = variants. */
const BANK={
particle:[
 {prompt:"Say: The student reads a book. (topic + object particles)",answer:"학생은 책을 읽어요.",accept:["학생은 책을 읽어요"]},
 {prompt:"Say: I go to school. (direction particle)",answer:"저는 학교에 가요.",accept:["학교에 가요.","저는 학교에 가요"]},
 {prompt:"Say: My friend is at home. (location particle)",answer:"친구는 집에 있어요.",accept:["친구는 집에 있어요"]},
 {prompt:"Say: The weather is good today. (subject particle)",answer:"오늘은 날씨가 좋아요.",accept:["오늘 날씨가 좋아요.","오늘은 날씨가 좋아요"]}],
tense:[
 {prompt:"Say in the past: I ate lunch yesterday.",answer:"어제 점심을 먹었어요.",accept:["저는 어제 점심을 먹었어요.","어제 점심을 먹었어요"]},
 {prompt:"Say in the past: The movie was fun.",answer:"영화가 재미있었어요.",accept:["영화가 재미있었어요"]},
 {prompt:"Say: Tomorrow I will study Korean.",answer:"내일 한국어를 공부할 거예요.",accept:["내일 한국어를 공부할 거예요","저는 내일 한국어를 공부할 거예요."]},
 {prompt:"Say in the past: I went to the market.",answer:"시장에 갔어요.",accept:["저는 시장에 갔어요.","시장에 갔어요"]}],
register:[
 {prompt:"Make it polite (해요체): 밥 먹어.",answer:"밥 먹어요.",accept:["밥을 먹어요.","밥 먹어요"]},
 {prompt:"Make it formal (합니다체): 학교에 가요.",answer:"학교에 갑니다.",accept:["학교에 갑니다"]},
 {prompt:"Make it polite (해요체): 지금 뭐 해?",answer:"지금 뭐 해요?",accept:["지금 뭐 해요"]},
 {prompt:"Make it formal (합니다체): 감사해요.",answer:"감사합니다.",accept:["감사합니다"]}],
negation:[
 {prompt:"Say: I do not drink coffee.",answer:"커피를 안 마셔요.",accept:["저는 커피를 안 마셔요.","커피를 마시지 않아요."]},
 {prompt:"Say: I cannot go today.",answer:"오늘 못 가요.",accept:["오늘은 못 가요.","오늘 갈 수 없어요."]},
 {prompt:"Say: There is no time.",answer:"시간이 없어요.",accept:["시간이 없어요"]},
 {prompt:"Say in the past: I did not sleep well.",answer:"잘 못 잤어요.",accept:["잠을 잘 못 잤어요.","잘 못 잤어요"]}],
order:[
 {prompt:"Put in Korean order: I / yesterday / at the library / studied.",answer:"저는 어제 도서관에서 공부했어요.",accept:["어제 도서관에서 공부했어요.","저는 어제 도서관에서 공부했어요"]},
 {prompt:"Put in Korean order: My friend / tomorrow / to my house / will come.",answer:"친구가 내일 우리 집에 올 거예요.",accept:["내일 친구가 우리 집에 올 거예요.","친구가 내일 우리 집에 올 거예요"]},
 {prompt:"Put in Korean order: I / every morning / coffee / drink.",answer:"저는 매일 아침 커피를 마셔요.",accept:["매일 아침 커피를 마셔요.","저는 매일 아침 커피를 마셔요"]}],
ending:[
 {prompt:"Join with -고: 밥을 먹어요. 학교에 가요.",answer:"밥을 먹고 학교에 가요.",accept:["밥을 먹고 학교에 가요"]},
 {prompt:"Join with -아서/어서: 비가 와요. 집에 있어요.",answer:"비가 와서 집에 있어요.",accept:["비가 와서 집에 있어요"]},
 {prompt:"Say: I want to eat pizza. (-고 싶어요)",answer:"피자를 먹고 싶어요.",accept:["저는 피자를 먹고 싶어요.","피자를 먹고 싶어요"]},
 {prompt:"Say: Can you speak Korean? (-(으)ㄹ 수 있어요)",answer:"한국어를 할 수 있어요?",accept:["한국어를 할 수 있어요"]}],
listening:[
 {prompt:"Type what this means in Korean: Thank you very much.",answer:"정말 감사합니다.",accept:["감사합니다.","정말 감사합니다"]},
 {prompt:"Type in Korean: Please say it again slowly.",answer:"천천히 다시 말해 주세요.",accept:["천천히 다시 말해 주세요"]},
 {prompt:"Type in Korean: I do not understand.",answer:"이해하지 못해요.",accept:["이해 못 해요.","이해하지 못해요"]}],
speaking:[
 {prompt:"Say in Korean: Nice to meet you.",answer:"만나서 반가워요.",accept:["만나서 반갑습니다.","만나서 반가워요"]},
 {prompt:"Say in Korean: I am learning Korean.",answer:"한국어를 배우고 있어요.",accept:["저는 한국어를 배우고 있어요.","한국어를 배우고 있어요"]},
 {prompt:"Say in Korean: See you tomorrow.",answer:"내일 봐요.",accept:["내일 만나요.","내일 봐요"]}],
verb:[
 {prompt:"Say: Today is cold. (ㅂ-irregular)",answer:"오늘은 추워요.",accept:["오늘 추워요.","오늘은 추워요"]},
 {prompt:"Say: I listen to music. (ㄷ-irregular)",answer:"음악을 들어요.",accept:["저는 음악을 들어요.","음악을 들어요"]},
 {prompt:"Say: I am busy today. (ㅡ-stem)",answer:"오늘은 바빠요.",accept:["오늘 바빠요.","저는 오늘 바빠요."]},
 {prompt:"Say: I walk to school. (ㄷ-irregular, past)",answer:"학교까지 걸었어요.",accept:["학교까지 걸었어요"]}]};
function score(m){const ageD=Math.max(0,(Date.now()-(m.t||0))/864e5);
 return (m.n||1)*2+Math.max(0,7-ageD)/7*3+(m.streak?0:1)}
function groups(){const g={};miss().forEach(m=>{const c=catOf(m);
 (g[c]=g[c]||{cat:c,items:[],score:0,n:0});g[c].items.push(m);g[c].score+=score(m);g[c].n+=(m.n||1)});
 return Object.values(g).sort((a,b)=>b.score-a.score)}
function buildQueue(){
 const top=groups().slice(0,3),q=[];
 top.forEach(g=>{
  const orig=g.items.slice().sort((a,b)=>score(b)-score(a)).slice(0,2);
  orig.forEach(m=>{const ans=String(m.ko).replace(/___+/g,m.ans||"").trim();
   q.push({kind:"mistake",cat:g.cat,feat:m.feat||m.type||g.cat,key:m.k,
    prompt:m.en?("Type in Korean: "+m.en):"Type this sentence in Korean.",
    hint:m.wrong?("Last time you answered: "+m.wrong):"",
    answer:ans,accept:[m.ko,ans],miss:m})});
  const bank=(BANK[g.cat]||BANK.verb).slice();
  for(let i=bank.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bank[i],bank[j]]=[bank[j],bank[i]]}
  bank.slice(0,2).forEach(x=>q.push({kind:"generated",cat:g.cat,feat:g.cat,
   prompt:x.prompt,hint:"",answer:x.answer,accept:x.accept||[]}));
 });
 return{top,q:q.slice(0,12)};
}
function stats(){const p=prog();if(!p.meta||typeof p.meta!=="object")p.meta={};
 if(!p.meta.mistakeDrills||typeof p.meta.mistakeDrills!=="object")p.meta.mistakeDrills={sessions:0,byCat:{}};
 return p.meta.mistakeDrills}
let session=null;
function ensureOverlay(){let o=document.getElementById("mdOverlay");if(o)return o;
 o=document.createElement("div");o.id="mdOverlay";o.hidden=true;
 o.innerHTML='<div class="md-box" role="dialog" aria-modal="true" aria-label="Targeted mistake drill"><div id="mdBody"></div></div>';
 document.body.appendChild(o);
 o.addEventListener("click",e=>{if(e.target===o)close()});
 o.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
 return o}
function close(){const o=document.getElementById("mdOverlay");if(o)o.hidden=true;session=null;
 try{if(window.renderMistakes)window.renderMistakes()}catch(e){}}
function open(){const{top,q}=buildQueue();if(!q.length)return;
 session={top,q,i:0,got:0,missed:0,checked:false};
 ensureOverlay().hidden=false;renderItem()}
function renderItem(){const b=document.getElementById("mdBody");if(!b||!session)return;
 const it=session.q[session.i];
 if(!it){const s=stats();s.sessions=(s.sessions||0)+1;s.lastAt=Date.now();save();
  b.innerHTML='<h2>Targeted drill done</h2><p>'+session.got+" correct, "+session.missed+" missed, of "+session.q.length+".</p>"+
   '<p class="hint">Mistakes you got right move toward clearing (3 in a row). Generated items do not add new mistakes.</p>'+
   '<div class="actions"><button class="btn primary" id="mdClose" type="button">Back to mistakes</button></div>';
  document.getElementById("mdClose").onclick=close;return}
 b.innerHTML='<p class="rvlab">Targeted drill '+(session.i+1)+" / "+session.q.length+" · "+esc(CATLABEL[it.cat]||it.cat)+
  (it.kind==="mistake"?" · from your mistakes":" · fresh practice")+"</p>"+
  '<div class="md-meter" aria-hidden="true"><i style="width:'+Math.round(session.i/session.q.length*100)+'%"></i></div>'+
  "<p>"+esc(it.prompt)+"</p>"+
  (it.hint?'<p class="hint" lang="ko">'+esc(it.hint)+"</p>":"")+
  '<input id="mdAns" lang="ko" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="한국어로 쓰세요" aria-label="Your answer in Korean">'+
  '<div id="mdFb"></div><div class="actions"><button class="btn primary" id="mdCheck" type="button">Check</button>'+
  '<button class="btn ghost" id="mdStop" type="button">Stop</button></div>';
 const input=document.getElementById("mdAns");input.focus();
 const check=()=>{if(session.checked)return;session.checked=true;
  const v=norm(input.value),ok=v&&[it.answer,...(it.accept||[])].some(a=>norm(a)===v);
  if(ok)session.got++;else session.missed++;
  const s=stats(),c=s.byCat[it.cat]=s.byCat[it.cat]||{attempts:0,correct:0};
  c.attempts++;if(ok)c.correct++;save();
  if(it.kind==="mistake"&&it.miss){
   try{const L=prog().miss||[],e=L.find(x=>x.k===it.key)||L.find(x=>x.ko===it.miss.ko&&x.type===it.miss.type);
    if(e){if(ok){e.streak=(e.streak||0)+1;if(e.streak>=3){L.splice(L.indexOf(e),1);
     var P=prog();P.meta=P.meta||{};P.meta.mistakesCleared=(+P.meta.mistakesCleared||0)+1}}
     else{e.streak=0;e.n=(e.n||1)+1;e.t=Date.now();e.wrong=input.value}save();
     try{if(window.renderMistakes)window.renderMistakes()}catch(e2){}}
    else if(window.logMiss)window.logMiss({type:it.miss.type,feat:it.miss.feat,ko:it.miss.ko,en:it.miss.en,ans:it.miss.ans,wrong:input.value},!!ok);
   }catch(e){}}
  document.getElementById("mdFb").innerHTML='<div class="md-fb '+(ok?"ok":"bad")+'"><p>'+
   (ok?"✓ Correct.":"✗ Model answer:")+'</p><p class="md-ko" lang="ko">'+esc(it.answer)+"</p></div>"+
   '<button class="btn primary" id="mdNext" type="button">Next</button>';
  document.getElementById("mdCheck").disabled=true;
  const nx=document.getElementById("mdNext");nx.focus();
  nx.onclick=()=>{session.i++;session.checked=false;renderItem()}};
 document.getElementById("mdCheck").onclick=check;
 document.getElementById("mdStop").onclick=close;
 input.addEventListener("keydown",e=>{if(e.key==="Enter")check()});
}
function panelHTML(){const top=groups().slice(0,3);if(!top.length)return"";
 const s=stats();
 return '<div class="md-panel" id="mdPanel"><h3>Targeted practice from your mistakes</h3>'+
  '<p class="hint">Built automatically from what you miss most, weighted by misses and recency. '+
  "Each set mixes your own missed sentences with fresh generated ones. Typed answers ignore spaces and punctuation."+
  (s.sessions?" Sessions done: "+s.sessions+".":"")+"</p>"+
  '<div class="md-feats">'+top.map(g=>'<span class="md-feat">'+esc(CATLABEL[g.cat]||g.cat)+" · "+g.n+" misses</span>").join("")+"</div>"+
  '<button class="btn primary" id="mdStart" type="button">Start targeted drill</button></div>'}
function inject(){const ms=document.getElementById("ms");if(!ms)return;
 if(!ms.querySelector(".ms-issues"))return;
 const old=document.getElementById("mdPanel"),html=panelHTML();
 if(!html){if(old)old.remove();return}
 const sig=html.length+":"+miss().length;
 if(old&&old.dataset.sig===sig)return;
 const wrap=document.createElement("div");wrap.innerHTML=html;const panel=wrap.firstChild;
 panel.dataset.sig=sig;
 if(old)old.replaceWith(panel);else ms.prepend(panel);
 const btn=document.getElementById("mdStart");if(btn)btn.onclick=open;
}
function init(){inject();
 const ms=document.getElementById("ms");
 if(ms&&window.MutationObserver)new MutationObserver(()=>{try{inject()}catch(e){}}).observe(ms,{childList:true});
 setInterval(()=>{if(document.visibilityState==="visible")try{inject()}catch(e){}},4000)}
window.__ksbMistakeDrills={groups,buildQueue,catOf,open,inject,BANK};

/* Cross-tab guard: another tab saving progress reloads this tab instead of
   this tab later overwriting newer work with its stale in-memory copy. */
window.addEventListener("storage",function(e){
 if(e.key!=="ksb_progress"||!e.newValue||e.newValue===e.oldValue||window.__reloading)return;
 /* Volatile-only writes (study-time tick, xpLast, lastAt stamps) must
    never reload/hot-apply: every open tab ticks and saves, so reacting
    to those ping-ponged reloads between tabs, worst at day rollover
    (Monday schedule/dictation/queue state created in each tab). */
  function stripVolatile(p){try{var c=JSON.parse(JSON.stringify(p));
    if(c.time&&c.time.days){var td={};Object.keys(c.time.days).forEach(function(k){
     td[k]=Math.floor((+c.time.days[k]||0)/60000)});c.time={days:td}}
    if(c.meta){delete c.meta.xpLast;
     if(c.meta.b1plus&&c.meta.b1plus.study){var sd={},src=c.meta.b1plus.study.days||{};
      Object.keys(src).forEach(function(k){var v=src[k]||{};
       sd[k]={auto:Math.floor((+v.auto||0)/60),manual:+v.manual||0}});
      c.meta.b1plus.study={target:c.meta.b1plus.study.target,days:sd}}
     if(c.meta.plus)delete c.meta.plus.lastAt;
     if(c.meta.dictation)delete c.meta.dictation.lastAt;}
    return JSON.stringify(c)}catch(err){return ""}}
 var incoming;try{incoming=JSON.parse(e.newValue)}catch(err){return}
 var before;try{before=e.oldValue?JSON.parse(e.oldValue):null}catch(err){before=null}
 if(before&&stripVolatile(before)===stripVolatile(incoming))return;
 var bridge=window.__ksbSyncBridge;
 if(bridge&&bridge.applyInPlace&&bridge.merge&&bridge.collect){
  try{
   try{window.__ksbCancelProgSave&&window.__ksbCancelProgSave()}catch(e){}
   var local=bridge.collect();
   var merged=bridge.merge(local,Object.assign({},local,{prog:incoming}));
   bridge.applyInPlace(merged);
   try{if(window.toast)toast("Progress updated from another tab")}catch(err){}
   return;
  }catch(err){}
 }
 /* Fallback only if hot-apply is unavailable. */
 try{if(window.toast)toast("Progress changed in another tab — reloading")}catch(err){}
 window.__reloading=true;setTimeout(function(){location.reload()},350);
});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();

/* Keyboard-aware: hide bottom nav while on-screen keyboard is open (S24),
   keep focused input visible. visualViewport works Chrome/Samsung Internet. */
(function(){var base=window.innerHeight;
 function focusedInput(){var a=document.activeElement;
  return a&&(/INPUT|TEXTAREA/.test(a.tagName)||a.isContentEditable)}
 function check(){var h=window.visualViewport?window.visualViewport.height:window.innerHeight;
  if(!focusedInput()){base=Math.max(base,h);
   if(Math.abs(window.innerHeight-h)<2)base=window.innerHeight;
   document.body.classList.remove("kb-open");return}
  document.body.classList.toggle("kb-open",base-h>150)}
 if(window.visualViewport)visualViewport.addEventListener("resize",check);
 window.addEventListener("resize",check);
 window.addEventListener("orientationchange",function(){setTimeout(function(){
  base=window.innerHeight;check()},300)});
 document.addEventListener("focusin",function(e){
  if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName)){
   if(!document.body.classList.contains("kb-open"))
    base=Math.max(window.innerHeight,
     window.visualViewport?window.visualViewport.height:window.innerHeight);
   setTimeout(function(){check();
    try{e.target.scrollIntoView({block:"center",behavior:"smooth"})}catch(err){}},350)}});
 document.addEventListener("focusout",function(){setTimeout(check,80)});
})();


/* Audio cache manager (2026-12-27): Settings panel for cached Gemini TTS
   clips — list/play/delete/clear, export/import (no API key ever), and
   pre-download of today's schedule lines, throttled to the existing 21s
   spacing, pausing on quota/overload/offline instead of burning quota. */
(function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const KA=()=>window.KoreanAudio;
const fmtBytes=n=>{n=+n||0;if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";return (n/1048576).toFixed(2)+" MB"};
let clips=[],loaded=false,loading=false,search="",showN=50,playingKey=null,msg="";
/* pre-download state survives Settings re-renders */
const pre={state:"idle",queue:[],total:0,done:0,cached:0,failed:0,modes:[],label:"",error:"",stopMode:null,abort:null,lines:[]};

function prog(){try{return window.__ksbApp.prog||{}}catch(e){return{}}}
function savedLines(){try{const s=JSON.parse(localStorage.getItem("ksb_saved")||"[]");return Array.isArray(s)?s.filter(x=>x&&x.ko).map(x=>x.ko):[]}catch(e){return[]}}
function missLines(){const m=prog().miss;return Array.isArray(m)?m.filter(x=>x&&x.ko).map(x=>x.ko):[]}
function b1Open(){try{return !!(window.__ksbB1&&window.__ksbB1.unlocked())}catch(e){return false}}
const cleanLine=t=>String(t||"").replace(/\s+/g," ").trim();
const okLine=t=>{t=cleanLine(t);return t.length>=1&&t.length<=160&&/[가-힣]/.test(t)&&!/https?:|___/.test(t)};
const hearText=t=>cleanLine(t).replace(/[.?!]+$/,"");
function missHearLines(){const m=prog().miss;if(!Array.isArray(m))return[];
 return m.filter(x=>x&&x.ko).slice().sort((a,b)=>((b.n||0)-(a.n||0))||((b.t||0)-(a.t||0)))
  .map(x=>hearText(String(x.ko).replace(/___/g,x.ans||""))).filter(okLine)}

function courseLines(){
 const out=[];try{
  const info=window.__ksbCourse&&window.__ksbCourse.nextInfo();
  const lessons=(window.__COURSE_DATA__&&window.__COURSE_DATA__.lessons)||[];
  if(info&&info.kind==="entry")return out;
  const l=lessons.find(x=>info&&x.n===info.n)||lessons.find(x=>x.n<34||b1Open());
  if(l){(l.coreVocab||[]).forEach(e=>out.push(e&&e.ko));(l.examples||[]).forEach(e=>out.push(e&&e.ko))}
 }catch(e){}
 return out.slice(0,16);
}
function assignmentLines(longOnly){
 const out=[];try{
  const data=Array.isArray(window.__KSB_ASSIGNMENTS)?window.__KSB_ASSIGNMENTS:[];
  const items=((prog().meta||{}).assignments||{}).items||{};
  const locked=a=>{try{return !!(window.__ksbB1&&window.__ksbB1.lockedAssignment(a))}catch(e){return !b1Open()}};
  const cand=data.filter(a=>a&&!!(a.section==="long")===!!longOnly&&!locked(a)&&!(items[a.id]&&items[a.id].passedAt));
  const a=cand[0]||data.find(x=>x&&!!(x.section==="long")===!!longOnly&&!locked(x));
  if(a){if(!longOnly)(a.preVocab||[]).forEach(v=>out.push(v&&v.ko));
   if(a.shadow&&a.shadow.ko)out.push(a.shadow.ko);
   (a.dictation||[]).forEach(d=>out.push(d&&d.ko));}
 }catch(e){}
 return out.slice(0,14);
}
function storyLines(){
 const out=[];try{
  if(!b1Open())return out; /* story mode is B1-gated; read substitutes */
  const stories=(window.__ksbStory&&window.__ksbStory.stories)||[];
  const s=stories.find(x=>x&&(!x.level||b1Open()));
  if(s)out.push((s.sentences||[]).map(x=>x&&x.ko).filter(Boolean).join(" "));
 }catch(e){}
 return out.slice(0,1);
}
function readingLines(){
 const out=[];try{
  const data=Array.isArray(window.__KSB_READING)?window.__KSB_READING:[];
  const st=data.find(s=>s&&(!/B1|B2/.test(String(s.level||""))||b1Open()))||data[0];
  if(st){(st.sentences||[]).slice(0,6).forEach(x=>out.push(x&&x.ko));
   (st.newWords||[]).slice(0,4).forEach(x=>out.push(x&&x.ko));}
 }catch(e){}
 return out.slice(0,10);
}
function gameLines(){
 const out=[];try{
  const data=Array.isArray(window.__KSB_CONVERSATION)?window.__KSB_CONVERSATION:[];
  data.slice(0,2).forEach(sc=>{(sc.summaryPhrases||[]).forEach(p=>out.push(p&&p.ko))});
 }catch(e){}
 return out.slice(0,10);
}
const MODE_LINES={
 course:courseLines,clause:()=>[],modifier:()=>[],
 predict:()=>missHearLines().slice(0,8),
 read:()=>missHearLines().slice(0,8),speak:()=>missHearLines().slice(0,8),
 story:storyLines,assignments:()=>assignmentLines(false),longform:()=>assignmentLines(true),
 diary:()=>savedLines().map(hearText).slice(0,6),
 game:()=>gameLines().map(hearText),mistakes:()=>missHearLines().slice(0,8),
 conversation:gameLines,reading:readingLines
};
function todayPlan(){
 let modes=[],label="";
 try{
  const sch=window.__ksbSchedule;
  if(sch)modes=sch.requiredToday().filter(m=>!sch.doneToday(m));
 }catch(e){}
 if(!modes.length){modes=["mistakes","course"];label="Free day — review lines (mistakes + next lesson)";}
 else{
  const names=modes.map(m=>{try{return window.__ksbSchedule.MODES[m].label}catch(e){return m}});
  label="Today: "+names.join(" + ");
 }
 const seen=new Set(),lines=[];
 modes.forEach(m=>{const fn=MODE_LINES[m];if(!fn)return;
  let got=[];try{got=fn()||[]}catch(e){}
  got.forEach(t=>{t=cleanLine(t);if(okLine(t)&&!seen.has(t)){seen.add(t);lines.push(t)}});});
 return{modes,label,lines:lines.slice(0,24)};
}

/* ---------- export / import (never includes any API key) ---------- */
function bytesToB64(bytes){
 let bin="";const CH=32768;
 for(let i=0;i<bytes.length;i+=CH)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
 return btoa(bin);
}
function b64ToBytes(b64){
 if(typeof b64!=="string"||b64.length>12000000||!/^[A-Za-z0-9+/=\s]+$/.test(b64))return null;
 try{const bin=atob(b64.replace(/\s/g,""));const out=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
  return out.length&&out.length<=8388608?out:null}catch(e){return null}
}
async function exportCache(){
 const ka=KA();if(!ka)return;
 msg="Preparing export…";paint();
 try{
  const list=(await ka.cacheList()).filter(c=>c.valid);
  const out=[];
  for(const c of list){
   const clip=await ka.cacheGet(c.key);if(!clip)continue;
   out.push({key:c.key,model:c.model,voice:c.voice,text:c.text,mime:clip.mime||"audio/wav",at:c.at||0,data:bytesToB64(clip.bytes)});
  }
  const payload={app:"oneul-munjang-audio-cache",v:1,exportedAt:new Date().toISOString(),clips:out};
  const blob=new Blob([JSON.stringify(payload)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download="oneul-audio-cache-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  msg="Exported "+out.length+" clip"+(out.length===1?"":"s")+" ("+fmtBytes(blob.size)+"). No API key included.";
 }catch(e){msg="Export failed: "+String(e&&e.message||e)}
 paint();
}
const MIME_OK=/^audio\/(wav|x-wav|mpeg|ogg|opus|mp4)$/;
function validateImportEntry(e){
 if(!e||typeof e!=="object"||Array.isArray(e))return null;
 const ka=KA();const pk=ka.parseCacheKey(e.key);
 if(!pk||!pk.model||!pk.voice||!okLine(pk.text))return null;
 if(pk.model.length>60||pk.voice.length>40||/[|]/.test(pk.model+pk.voice))return null;
 /* text field, if present, must match the key — no smuggled mismatches */
 if(e.text!=null&&cleanLine(e.text)!==cleanLine(pk.text))return null;
 const mime=typeof e.mime==="string"&&MIME_OK.test(e.mime)?e.mime:"audio/wav";
 const bytes=b64ToBytes(e.data);if(!bytes)return null;
 return{key:String(e.key),bytes,mime,at:isFinite(+e.at)?Math.min(+e.at,Date.now()):Date.now()};
}
async function importCache(file){
 const ka=KA();if(!ka||!file)return;
 if(file.size>200*1048576){msg="Import file too large (over 200 MB).";paint();return}
 msg="Reading import…";paint();
 let data;
 try{data=JSON.parse(await file.text())}
 catch(e){msg="Import failed: not a valid JSON file.";paint();return}
 if(!data||typeof data!=="object"||Array.isArray(data)||data.app!=="oneul-munjang-audio-cache"||!Array.isArray(data.clips)){
  msg="Import failed: not an 오늘의 문장 audio-cache export.";paint();return}
 if(data.clips.length>5000){msg="Import failed: over 5,000 clips in one file.";paint();return}
 const existing=new Set((await ka.cacheList().catch(()=>[])).map(c=>c.key));
 const seen=new Set();let added=0,skipped=0,corrupt=0,dupes=0;
 const batch=[];
 const flush=async()=>{
  if(!batch.length)return true;
  const items=batch.splice(0,batch.length);
  try{await ka.cachePutMany(items);added+=items.length;return true}
  catch(e){msg="Import stopped after "+added+" clips: "+String(e&&e.message||e)+
    (/quota/i.test(String(e&&e.name||e&&e.message||""))?" (browser storage quota)":"");return false}
 };
 for(const raw of data.clips){
  const e=validateImportEntry(raw);
  if(!e){corrupt++;continue}
  if(seen.has(e.key)){dupes++;continue}
  seen.add(e.key);
  if(existing.has(e.key)){skipped++;continue}
  batch.push(e);
  if(batch.length>=50){if(!await flush()){await refresh();return}
   msg="Importing… "+added+" added";paint()}
 }
 if(!await flush()){await refresh();return}
 msg="Import done: "+added+" added, "+skipped+" already cached, "+dupes+" duplicates, "+corrupt+" corrupt/skipped. No API key was read or stored.";
 await refresh();
}

/* ---------- pre-download queue ---------- */
function preStatusText(){
 const remain=pre.queue.length;
 if(pre.state==="running")return "Downloading "+(pre.done+1)+" of "+pre.total+"… (21s between lines, quota-safe)";
 if(pre.state==="paused")return "Paused — "+remain+" line"+(remain===1?"":"s")+" left. "+pre.error;
 if(pre.state==="done")return "Done: "+pre.done+" downloaded, "+pre.cached+" already cached"+(pre.failed?", "+pre.failed+" failed":"")+".";
 if(pre.state==="cancelled")return "Cancelled. "+pre.done+" downloaded before stopping; cached clips stay.";
 return "";
}
async function runPre(){
 const ka=KA();if(!ka)return;
 pre.state="running";pre.stopMode=null;paint();
 while(pre.queue.length){
  if(pre.stopMode==="pause"){pre.state="paused";pre.error=pre.error||"Resume any time.";paint();return}
  if(pre.stopMode==="cancel"){pre.state="cancelled";pre.queue=[];paint();return}
  if(navigator.onLine===false){
   pre.state="paused";pre.error="Offline — resume when back online.";paint();return}
  if(!ka.getKey()){
   pre.state="paused";pre.error="No Gemini API key saved in Settings above.";paint();return}
  const text=pre.queue[0];
  if(ka.isCached(text)){pre.queue.shift();pre.cached++;paint();continue}
  pre.abort=("AbortController" in window)?new AbortController():null;
  try{
   await ka.enqueue(text,false,{noFallback:true,spacingMs:ka.spacingMs||21000,
    signal:pre.abort?pre.abort.signal:undefined,
    cancelled:()=>pre.stopMode!==null});
   pre.queue.shift();pre.done++;pre.error="";
  }catch(err){
   const st=err&&err.httpStatus;
   if(err&&err.cancelled){
    if(pre.stopMode==="cancel"){pre.state="cancelled";pre.queue=[]}
    else{pre.state="paused";pre.error="Resume any time."}
    paint();return;
   }
   if(st===429||st===500||st===503){
    pre.state="paused";
    pre.error="Gemini quota/overload (HTTP "+st+") — paused so no more quota is spent. Resume later; "+pre.queue.length+" lines kept.";
    paint();return;
   }
   if(err&&err.network){
    pre.state="paused";pre.error="Network error — paused. Resume when the connection is back.";paint();return;
   }
   if(err&&err.fatal){
    pre.state="paused";pre.error=String(err.message||err)+" — fix the key/model, then resume.";paint();return;
   }
   /* one bad line should not block the rest */
   pre.queue.shift();pre.failed++;pre.error=String(err&&err.message||err);
  }
  paint();
 }
 pre.state="done";paint();refresh();
}
function startPre(resume){
 const ka=KA();if(!ka)return;msg="";
 if(pre.state==="running")return;
 if(!resume||!pre.queue.length){
  const plan=todayPlan();
  pre.modes=plan.modes;pre.label=plan.label;pre.lines=plan.lines;
  pre.queue=plan.lines.slice();pre.total=plan.lines.length;
  pre.done=0;pre.cached=0;pre.failed=0;pre.error="";
  if(!pre.queue.length){pre.state="done";paint();return}
 }
 runPre();
}
window.addEventListener("online",()=>{
 if(pre.state==="paused"&&/Offline|Network/.test(pre.error))startPre(true);
});

/* ---------- panel ---------- */
let refreshPromise=null;
function refresh(){
 const ka=KA();if(!ka)return Promise.resolve();
 if(loading)return refreshPromise;
 loading=true;
 refreshPromise=(async()=>{
  try{await ka.refreshCached();clips=await ka.cacheList();loaded=true}
  catch(e){clips=[];loaded=true;msg="Could not read the audio cache: "+String(e&&e.message||e)}
  loading=false;paint();
 })();
 return refreshPromise;
}
function filtered(){
 const q=search.trim().toLowerCase();
 const list=clips.slice().sort((a,b)=>(b.at||0)-(a.at||0));
 return q?list.filter(c=>c.text.toLowerCase().includes(q)||c.voice.toLowerCase().includes(q)):list;
}
function panelHTML(){
 const total=clips.reduce((s,c)=>s+(c.size||0),0);
 const bad=clips.filter(c=>!c.valid).length;
 const list=filtered(),shown=list.slice(0,showN);
 const plan=pre.state==="idle"||pre.state==="done"||pre.state==="cancelled"?todayPlan():null;
 const uncached=plan?plan.lines.filter(t=>!(KA()&&KA().isCached(t))).length:0;
 const estMin=uncached?Math.max(1,Math.round(uncached*21/60)):0;
 const pct=pre.total?Math.round((pre.done+pre.cached+pre.failed)/pre.total*100):0;
 const _ka=KA(),_hasKey=!!(_ka&&_ka.getKey&&_ka.getKey()),_eng=_ka&&_ka.getEngine?_ka.getEngine():"builtin",_preBlocked=!_hasKey||_eng!=="gemini",_preReason=!_hasKey?"Add a Gemini API key above to pre-download.":"Built-in voice is selected and needs no cache — switch to Gemini above to pre-download fallback clips.";
 return `<div class="card setgroup" id="acmPanel"><h2>Audio cache</h2>
  <div class="setrow"><div class="sl"><b>Cached Gemini clips</b>
   <small>Gemini fallback clips, stored in this browser only. The built-in voice needs no cache. Export moves clips to another device/origin (for example localhost to GitHub Pages). The API key is never exported.</small></div>
   <span class="acm-sum" id="acmSum">${loaded?clips.length+" clips · "+fmtBytes(total)+(bad?" · "+bad+" corrupt":""):"Loading…"}</span></div>
  <div class="acm-row">
   <input class="acm-search" id="acmSearch" type="search" placeholder="Search cached lines" aria-label="Search cached lines" value="${esc(search)}">
   <button class="btn sm" id="acmRefresh" type="button">Refresh</button>
   <button class="btn sm" id="acmExport" type="button" ${clips.length?"":"disabled"}>Export cache</button>
   <button class="btn sm" id="acmImportBtn" type="button">Import cache</button>
   <input id="acmImport" type="file" accept="application/json,.json" hidden aria-label="Import audio cache file">
   <button class="btn sm ghost danger" id="acmClear" type="button" ${clips.length?"":"disabled"}>Clear all</button>
  </div>
  ${msg?`<p class="hint acm-status" role="status">${esc(msg)}</p>`:""}
  ${list.length?`<ul class="acm-list">${shown.map(c=>`<li>
    <span class="acm-ko" lang="ko">${esc(c.text)}</span>
    <span class="acm-meta">${c.valid?esc(c.voice)+" · "+fmtBytes(c.size)+(c.at?" · "+new Date(c.at).toLocaleDateString():""):'<span class="acm-bad">corrupt entry</span>'}</span>
    ${c.valid?`<button class="btn sm" type="button" data-acm-play="${esc(c.key)}">${playingKey===c.key?"Stop":"Play"}</button>`:""}
    <button class="btn sm ghost" type="button" data-acm-del="${esc(c.key)}">Delete</button>
   </li>`).join("")}</ul>
   ${list.length>shown.length?`<div class="acm-row"><span class="acm-meta">Showing ${shown.length} of ${list.length}</span>
    <button class="btn sm" id="acmMore" type="button">Show more</button></div>`:""}`
  :`<p class="hint">${loaded?(search?"No cached lines match that search.":"No cached clips yet. Lines cache automatically when audio is generated."):""}</p>`}
  <div class="setrow"><div class="sl"><b>Pre-download today's lines (Gemini fallback cache)</b>
   <small>${plan?esc(plan.label)+". "+plan.lines.length+" lines, "+uncached+" not cached yet"+(uncached?" — about "+estMin+" min at 21s per line. Pauses itself on quota (429) or overload (503); resume any time.":" — everything is already cached."):""} ${_preBlocked?esc(_preReason):""}</small></div></div>
  ${pre.state!=="idle"?`<div class="acm-meter" aria-hidden="true"><i style="width:${pct}%"></i></div>
   <p class="hint acm-status" role="status" aria-live="polite">${esc(preStatusText())}</p>`:""}
  <div class="acm-row">
   ${pre.state==="running"
     ?`<button class="btn sm" id="acmPause" type="button">Pause</button>
       <button class="btn sm ghost" id="acmCancel" type="button">Cancel</button>`
     :pre.state==="paused"
     ?`<button class="btn sm primary" id="acmResume" type="button">Resume (${pre.queue.length} left)</button>
       <button class="btn sm ghost" id="acmCancel" type="button">Cancel</button>`
     :`<button class="btn sm primary" id="acmPre" type="button" ${plan&&uncached&&!_preBlocked?"":"disabled"}>Pre-download${uncached?" ("+uncached+")":""}</button>`}
  </div>
 </div>`;
}
function wire(panel){
 const q=id=>panel.querySelector("#"+id);
 const s=q("acmSearch");
 if(s)s.oninput=()=>{search=s.value;showN=50;paint(true)};
 const r=q("acmRefresh");if(r)r.onclick=()=>{msg="";refresh()};
 const ex=q("acmExport");if(ex)ex.onclick=exportCache;
 const ib=q("acmImportBtn"),fi=q("acmImport");
 if(ib&&fi)ib.onclick=()=>fi.click();
 if(fi)fi.onchange=()=>{if(fi.files&&fi.files[0])importCache(fi.files[0]);fi.value=""};
 const cl=q("acmClear");
 if(cl)cl.onclick=async()=>{
  if(!confirm("Delete all "+clips.length+" cached audio clips? Progress is not affected. Lines will need the Gemini key to regenerate."))return;
  try{await KA().cacheClear();msg="Audio cache cleared."}catch(e){msg="Clear failed: "+String(e&&e.message||e)}
  await refresh();
 };
 const more=q("acmMore");if(more)more.onclick=()=>{showN+=50;paint()};
 panel.querySelectorAll("[data-acm-del]").forEach(b=>b.onclick=async()=>{
  try{await KA().cacheDelete(b.dataset.acmDel);msg="Clip deleted."}
  catch(e){msg="Delete failed: "+String(e&&e.message||e)}
  await refresh();
 });
 panel.querySelectorAll("[data-acm-play]").forEach(b=>b.onclick=async()=>{
  const key=b.dataset.acmPlay;
  if(playingKey===key){KA().stop();playingKey=null;paint();return}
  playingKey=key;paint();
  const res=await KA().playClip(key,0.9,{});
  if(playingKey===key)playingKey=null;
  if(res&&!res.ok&&!res.stopped)msg="Could not play that clip: "+(res.error||"playback error");
  paint();
 });
 const preBtn=q("acmPre");if(preBtn)preBtn.onclick=()=>startPre(false);
 const res=q("acmResume");if(res)res.onclick=()=>startPre(true);
 const pau=q("acmPause");if(pau)pau.onclick=()=>{pre.stopMode="pause";msg="";paint()};
 const can=q("acmCancel");if(can)can.onclick=()=>{
  pre.stopMode="cancel";
  if(pre.abort)try{pre.abort.abort()}catch(e){}
  if(pre.state==="paused"){pre.state="cancelled";pre.queue=[]}
  paint();
 };
}
function paint(keepFocus){
 const panel=document.getElementById("acmPanel");if(!panel)return;
 const active=document.activeElement;
 const focusSearch=keepFocus&&active&&active.id==="acmSearch";
 const sel=focusSearch?[active.selectionStart,active.selectionEnd]:null;
 const wrap=document.createElement("div");wrap.innerHTML=panelHTML();
 const fresh=wrap.firstChild;
 panel.replaceWith(fresh);wire(fresh);
 if(focusSearch){const s=fresh.querySelector("#acmSearch");
  if(s){s.focus({preventScroll:true});try{s.setSelectionRange(sel[0],sel[1])}catch(e){}}}
}
function inject(){
 const box=document.getElementById("settingsBox");if(!box)return;
 if(document.getElementById("acmPanel"))return;
 const wrap=document.createElement("div");wrap.innerHTML=panelHTML();
 const panel=wrap.firstChild;
 /* after the Sound & motion card, else at the end */
 let anchor=null;
 box.querySelectorAll(".card.setgroup").forEach(c=>{
  const h=c.querySelector("h2");if(h&&/Sound/.test(h.textContent))anchor=c});
 if(anchor&&anchor.nextSibling)box.insertBefore(panel,anchor.nextSibling);
 else box.appendChild(panel);
 wire(panel);
 if(!loaded&&!loading)refresh();
}
function init(){
 inject();
 let voiceTimer=null;
 window.addEventListener("ksb-voices-changed",()=>{
  clearTimeout(voiceTimer);
  voiceTimer=setTimeout(()=>{
   const sel=document.getElementById("builtinVoice");
   const screen=document.getElementById("screen-settings");
   if(sel&&screen&&!screen.hidden&&window.__ksbRenderSettings&&
      document.activeElement!==sel)window.__ksbRenderSettings();
  },300);
 });
 const box=document.getElementById("settingsBox");
 if(box&&window.MutationObserver)new MutationObserver(()=>{try{inject()}catch(e){}}).observe(box,{childList:true});
 setInterval(()=>{try{inject()}catch(e){}},3000);
}
window.__ksbAudioCache={todayPlan,refresh,startPre,importCache,exportCache,
 get state(){return{clips:clips.length,pre:{state:pre.state,queue:pre.queue.length,total:pre.total,done:pre.done,cached:pre.cached,failed:pre.failed,error:pre.error}}},
 _pre:pre};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
