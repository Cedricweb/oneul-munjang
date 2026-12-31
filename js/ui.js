
(function(){
"use strict";
function init(){
 var card=document.getElementById("practiceCard");if(!card)return;
 var tabsBox=card.querySelector(".tabs");if(!tabsBox)return;
 if(document.getElementById("mpChipBar"))return;
 var bar=document.createElement("div");bar.id="mpChipBar";
 bar.innerHTML='<div id="mpChips" role="tablist" aria-label="Practice modes"></div>'+
  '<button type="button" id="mpMoreBtn" aria-haspopup="dialog" aria-expanded="false">More</button>';
 tabsBox.parentNode.insertBefore(bar,tabsBox.nextSibling);
 var sheet=document.createElement("div");sheet.id="mpMoreSheet";sheet.hidden=true;
 sheet.innerHTML='<div class="mp-backdrop"></div><div class="mp-card" role="dialog" aria-modal="true" aria-label="All practice modes">'+
  '<div class="mp-head"><b>Practice modes</b><button type="button" class="mp-close" aria-label="Close">×</button></div>'+
  '<div class="mp-body"></div></div>';
 document.body.appendChild(sheet);
 var chips=bar.querySelector("#mpChips"),moreBtn=bar.querySelector("#mpMoreBtn");
 function chipHTML(tab){
  var clone=tab.cloneNode(true);
  clone.querySelectorAll(".badge,.sched-lock,svg").forEach(function(n){n.remove();});
  var label=clone.textContent.replace(/\s+/g," ").trim();
  var badge=tab.querySelector(".badge"),lock=tab.querySelector(".sched-lock");
  var h=label.replace(/&/g,"&amp;").replace(/</g,"&lt;");
  if(badge&&!badge.hidden&&badge.textContent)
   h+='<span class="badge">'+badge.textContent.replace(/</g,"&lt;")+"</span>";
  if(lock)h+='<span class="sched-lock" aria-hidden="true">'+lock.innerHTML+"</span>";
  return h;
 }
 function makeChip(tab){
  var b=document.createElement("button");b.type="button";b.className="mp-chip";
  b.setAttribute("role","tab");
  b.setAttribute("aria-controls","pane-"+tab.dataset.tab);
  b.tabIndex=tab.getAttribute("aria-selected")==="true"?0:-1;
  b.setAttribute("aria-selected",tab.getAttribute("aria-selected")==="true"?"true":"false");
  if(tab.classList.contains("sched-locked"))b.classList.add("sched-locked");
  b.innerHTML=chipHTML(tab);
  b.addEventListener("click",function(){tab.click();});
  return b;
 }
 function visibleTabs(){
  return Array.prototype.filter.call(
   tabsBox.querySelectorAll(".tab"),function(t){return !t.hidden&&t.style.display!=="none";});
 }
 var lastSig=null;
 function render(){
  var sig=visibleTabs().map(function(t){var b=t.querySelector(".badge");
   return [t.dataset.tab,t.getAttribute("aria-selected"),
    t.classList.contains("sched-locked")?1:0,b&&!b.hidden?b.textContent:""].join(":")}).join("|");
  if(sig===lastSig&&chips.children.length)return;
  lastSig=sig;
  var ae=document.activeElement,focusLabel=ae&&chips.contains(ae)?ae.textContent.replace(/\s+/g," ").trim():null;
  var sl=chips.scrollLeft;chips.innerHTML="";
  /* 단어 second so it is on-screen at phone width, not buried in scroll */
  var ordered=visibleTabs().map(function(t,i){return{t:t,i:i}})
   .sort(function(a,b){
    var _canon=["session","translate","listen","dictation","vocab","read","type","speak","echo","predict","mistakes","diary","review","clause","modifier","story","a2b1","fix","game","strengths","progress","backup"];var pa=a.t.dataset.tab==="session"?0:a.t.dataset.tab==="vocab"?1:_canon.indexOf(a.t.dataset.tab)+2;
    var pb=b.t.dataset.tab==="session"?0:b.t.dataset.tab==="vocab"?1:_canon.indexOf(b.t.dataset.tab)+2;
    return pa-pb});
  ordered.forEach(function(o){chips.appendChild(makeChip(o.t));});
  chips.scrollLeft=sl;
  var sel=chips.querySelector('[aria-selected="true"]');
  if(sel)sel.scrollIntoView({block:"nearest",inline:"nearest"});
  if(focusLabel&&document.activeElement===document.body){
   var m=[].find.call(chips.querySelectorAll(".mp-chip"),function(c){
    return c.textContent.replace(/\s+/g," ").trim()===focusLabel;});
   if(m)m.focus({preventScroll:true});
  }
 }
 function renderSheet(){
  var body=sheet.querySelector(".mp-body");body.innerHTML="";
  var grid=document.createElement("div");grid.className="mp-grid";
  body.appendChild(grid);
  var _seenG=[];
   visibleTabs().forEach(function(t){
    var g=t.dataset.group||"Core Practice";
    if(_seenG.indexOf(g)<0)_seenG.push(g);});
   _seenG.forEach(function(gname){
    var items=visibleTabs().filter(function(t){
     return (t.dataset.group||"Core Practice")===gname;});
   var _canon=["session","translate","listen","dictation","vocab","read","type","speak","echo","predict","mistakes","diary","review","clause","modifier","story","a2b1","fix","game","strengths","progress","backup"];
   items.sort(function(a,b){
    return _canon.indexOf(a.dataset.tab)-_canon.indexOf(b.dataset.tab)});
   items.forEach(function(t){
    var c=makeChip(t);
    c.addEventListener("click",function(){pickClose();});
    grid.appendChild(c);});});
 }
 function openSheet(){renderSheet();sheet.hidden=false;
  moreBtn.setAttribute("aria-expanded","true");}
 function closeSheet(){sheet.hidden=true;
  sheet.querySelector(".mp-card").style.visibility="";
  moreBtn.setAttribute("aria-expanded","false");}
 /* picking a mode: hide the card but keep the backdrop intercepting
    taps for 300ms, so a fast double-tap cannot fall through onto
    controls in the newly shown pane (e.g. Mistakes "Clear all") */
 function pickClose(){
  sheet.querySelector(".mp-card").style.visibility="hidden";
  moreBtn.setAttribute("aria-expanded","false");
  setTimeout(function(){if(sheet.querySelector(".mp-card").style.visibility==="hidden")closeSheet();},300);}
 moreBtn.addEventListener("click",openSheet);
 sheet.querySelector(".mp-backdrop").addEventListener("click",closeSheet);
 sheet.querySelector(".mp-close").addEventListener("click",closeSheet);
 document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&!sheet.hidden)closeSheet();});
 card.classList.add("mp-chips-on");
 render();
 /* bottom-nav/sidebar mistake badges only repaint via paintStats, which
    runs before logMiss in several modes -> badge lagged one behind.
    Mirror the tab badge (paintMiss) into both nav badges. */
 var missBadge=document.getElementById("missBadge");
 function syncNavBadges(){
  if(!missBadge)return;
  ["bnMissBadge","navMissBadge"].forEach(function(id){
   var b=document.getElementById(id);if(!b)return;
   b.hidden=missBadge.hidden;b.textContent=missBadge.textContent;});}
 if(missBadge)new MutationObserver(syncNavBadges).observe(missBadge,
  {childList:true,attributes:true,attributeFilter:["hidden"]});
 syncNavBadges();
 /* short search label on phones so it is not truncated mid-word */
 var spTxt=document.querySelector(".searchpill .sp-txt");
 if(spTxt){var full=spTxt.textContent;
  var fitSearch=function(){
   spTxt.textContent=window.matchMedia(
    "(max-width:767px), (max-height:500px) and (max-width:1023px)").matches
    ?"Search…":full;};
  fitSearch();window.addEventListener("resize",fitSearch);}
 new MutationObserver(function(){
  render();if(!sheet.hidden)renderSheet();
 }).observe(tabsBox,{subtree:true,childList:true,attributes:true,
  attributeFilter:["aria-selected","class","hidden","style"]});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Progress charts (desktop): last-14-days study minutes + answers,
   existing prog data only. Injects #uiCharts into #pg after Activity;
   re-renders only when the data signature changes. No storage writes. */
function keyOf(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function series(){
 var prog=(window.__ksbApp&&window.__ksbApp.prog)||{};
 var study=((prog.meta||{}).b1plus||{}).study||{};
 var days=study.days||{},target=[20,60,120].indexOf(study.target)>=0?study.target:60;
 var hist=Array.isArray(prog.hist)?prog.hist:[];
 var out=[];
 var keys14=window.__ksbDayKeys?window.__ksbDayKeys(14):[];
 for(var i=0;i<keys14.length;i++){
  var k=keys14[i];
  var mins=window.__ksbDayMinutes?window.__ksbDayMinutes(k):0;
  var ans=0,ok=0;
  for(var j=0;j<hist.length;j++){var h=hist[j];
   if(h&&(window.__ksbAmsKey?window.__ksbAmsKey(h[0]):keyOf(new Date(h[0])))===k){ans++;if(h[2])ok++;}}
  out.push({k:k,label:"SMTWTFS"[new Date(k+"T12:00:00Z").getUTCDay()],mins:mins,ans:ans,ok:ok,today:i===keys14.length-1});
 }
 return {rows:out,target:target};
}
function bars(rows,field,unit,name){
 var max=0;rows.forEach(function(r){if(r[field]>max)max=r[field];});
 if(!max)return '<p class="ui-empty">No data yet — this fills in as you study.</p>';
 var tot=0;rows.forEach(function(r){tot+=r[field];});
 var today=rows[rows.length-1][field];
 var u=function(n){return n===1?unit.replace(/s$/,""):unit};
 var h='<div class="ui-bars" role="img" aria-label="'+name+', last 14 days: total '+
  tot+' '+u(tot)+', highest day '+max+' '+u(max)+', today '+today+' '+u(today)+'">';
 rows.forEach(function(r){
  var pct=Math.max(2,Math.round(r[field]/max*100));
  h+='<div class="ui-bar'+(r.today?" today":"")+'" style="height:'+pct+'%" title="'+
   r.k+(r.today?" (today)":"")+": "+r[field]+" "+u(r[field])+'">'+(r[field]?'<span>'+r[field]+"</span>":"")+"</div>";
 });
 h+='</div><div class="ui-xlabels" aria-hidden="true">';
 rows.forEach(function(r){h+="<i>"+r.label+"</i>";});
 return h+"</div>";
}
function render(){
 var pg=document.getElementById("pg");if(!pg)return;
 var s=series(),rows=s.rows;
 var totMin=0,totAns=0,totOk=0;
 rows.forEach(function(r){totMin+=r.mins;totAns+=r.ans;totOk+=r.ok;});
 var sig=rows.map(function(r){return r.mins+"/"+r.ans+"/"+r.ok;}).join(",")+"|"+s.target;
 var el=document.getElementById("uiCharts");
 if(el&&el.dataset.sig===sig)return;
 var acc=totAns?Math.round(totOk/totAns*100)+"% correct":"no answers yet";
 var html='<h3 style="margin-top:0">Last 14 days</h3><div class="ui-chart-row">'+
  '<div><h4>Study minutes</h4><p class="ui-chart-sub">'+totMin+
  " min total · target "+s.target+" min/day</p>"+bars(rows,"mins","minutes","Study minutes")+"</div>"+
  '<div><h4>Answers</h4><p class="ui-chart-sub">'+totAns+" answer"+(totAns===1?"":"s")+" · "+acc+"</p>"+
  bars(rows,"ans","answers","Answers")+"</div></div>";
 if(!el){
  el=document.createElement("div");
  el.id="uiCharts";el.className="pg-ring-card";el.style.display="block";
  var cards=pg.querySelectorAll(".pg-ring-card");
  var anchor=cards.length>1?cards[1]:cards[0];
  if(anchor&&anchor.nextSibling)pg.insertBefore(el,anchor.nextSibling);
  else pg.appendChild(el);
 }
 el.dataset.sig=sig;el.innerHTML=html;
}
/* B1-B2 sidebar row: give it the same icon slot as other side-links */
function alignB1Nav(){
 var b=document.getElementById("b1pNav");
 if(b&&!b.querySelector(".side-ic")){
  var ic=document.createElement("span");ic.className="side-ic";ic.setAttribute("aria-hidden","true");
  ic.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';
  b.insertBefore(ic,b.firstChild);
 }
}

/* ---- Jan 11 anniversary badge + celadon theme (started 11 Jan 2025).
   Celadon applies ONLY on 11 Jan each year (device local date); the
   original theme returns the next day. ?celadon previews it any time.
   Before the first anniversary the badge stays hidden until 10 days
   or fewer remain; after that it is permanent. In each later 10-day
   window it previews the coming year count, then flips on 11 Jan.
   Cranes match the earned year count. ---- */
var ANNIV="2027-01-11";
function annivToday(){
 var m=/[?&]anniv=([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(location.search||"");
 if(m){var d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
  if(d.getUTCFullYear()===+m[1]&&d.getUTCMonth()===+m[2]-1&&
   d.getUTCDate()===+m[3])return m[1]+"-"+m[2]+"-"+m[3];}
 return keyOf(new Date());
}
function annivEarned(){return annivToday()>=ANNIV;}
function annivDay(){return annivEarned()&&annivToday().slice(5)==="01-11";}
function annivYears(){var t=annivToday(),y=+t.slice(0,4),yrs=y-2025;
 if(t<y+"-01-11")yrs--;return Math.max(2,yrs);}
/* Whole days until the next 11 Jan (0 on the day itself). UTC date
   maths, so DST and leap years cannot shift the boundary. */
function annivNext(){
 var t=annivToday(),y=+t.slice(0,4);
 if(t>y+"-01-11")y++;
 if(y<2027)y=2027;
 return y;
}
function annivDaysUntil(){
 var t=annivToday(),y=annivNext();
 var a=Date.UTC(+t.slice(0,4),+t.slice(5,7)-1,+t.slice(8,10));
 return Math.round((Date.UTC(y,0,11)-a)/86400000);
}
function annivBadgeVisible(){
 return annivEarned()||annivDaysUntil()<=10;
}
/* In the 10 days before an anniversary (not on the day) the badge
   previews the coming count; otherwise it shows the earned count. */
function annivBadgeState(){
 var days=annivDaysUntil(),upcoming=days>0&&days<=10;
 var yrs=upcoming?Math.max(2,annivNext()-2025):annivYears();
 return {visible:annivBadgeVisible(),upcoming:upcoming,years:yrs,
  nextYear:annivNext(),days:days,
  sig:(upcoming?"up":"earned")+"/"+yrs+"/"+annivNext()+"/"+days};
}
function celadonPreview(){return /[?&]celadon(?=&|#|$|=)/.test(location.search||"");}
function celadonActive(){return celadonPreview()||annivDay();}
var CRANE='<svg viewBox="0 0 64 40" aria-hidden="true" focusable="false">'+
 '<path fill="currentColor" d="M3 25 L19 20 Q13 7 4 3 Q17 5 26 15 Q33 6 45 4 '+
 'Q38 12 40 17 L51 12 L61 14 L52 18 Q55 23 48 26 Q36 31 24 28 L9 35 L16 27 '+
 'Q7 28 3 25 Z"/></svg>';
function celadonApply(){
 var on=celadonActive();
 document.body.classList.toggle("celadon",on);
 var cranes=document.getElementById("celadonCranes");
 if(on&&cranes&&+cranes.dataset.count!==annivYears()){cranes.remove();cranes=null;}
 if(on&&!cranes){
  var bar=document.getElementById("topbar");
  if(bar){cranes=document.createElement("span");
   cranes.id="celadonCranes";cranes.className="celadon-cranes";
   cranes.setAttribute("aria-hidden","true");
   cranes.dataset.count=annivYears();
   cranes.innerHTML=CRANE.repeat(annivYears());
   var anchor=document.getElementById("settingsBtn");
   if(anchor&&anchor.parentNode===bar)bar.insertBefore(cranes,anchor);
   else bar.appendChild(cranes);}
 }else if(!on&&cranes){cranes.remove();}
 /* badge appears 10 days before the first anniversary, is permanent
    after it, and previews the next count in each later 10-day window;
    keep it fresh across midnight / returning to the app */
 var bst=annivBadgeState();
 ["annivBadgeHome","annivBadgeProgress"].forEach(function(id){
  var el=document.getElementById(id);
  if(!el)return;
  if(!bst.visible){el.remove();return;}
  if(el.dataset.sig!==bst.sig){el.dataset.sig=bst.sig;
   el.innerHTML=annivBadgeHTML();}});
 /* popup belongs to 11 Jan only */
 if(!annivDay()){
  var ov=document.getElementById("annivOverlay");if(ov)ov.remove();}
 return on;
}
function annivBadgeHTML(){
 var st=annivBadgeState(),yrs=st.years;
 var detail=st.upcoming?
  st.days+(st.days===1?" day":" days")+" left · next milestone "+
   yrs+"년 on 11 Jan "+st.nextYear+"<br>한국어 공부 · since 11 Jan 2025":
  "한국어 공부 "+yrs+"년 · since 11 Jan 2025";
 return '<span class="anniv-medal" aria-hidden="true">'+yrs+'년</span><span><b>'+
  yrs+" years of Korean"+(st.upcoming?" — 11 Jan "+st.nextYear:"")+"</b><br><small>"+
  detail+'</small></span>';
}
function annivStatsHTML(yrs){
 if(yrs<3)return ""; /* stats from the 3rd year onward only */
 try{
  var prog=(window.__ksbApp&&window.__ksbApp.prog)||{},meta=prog.meta||{};
  var quiz=prog.quiz||{},ans=0,ok=0;
  Object.keys(quiz).forEach(function(k){var q=quiz[k];
   if(Array.isArray(q)){ok+=+q[0]||0;ans+=+q[1]||0;}});
  var acc=ans?Math.round(ok/ans*100)+"%":"—";
  var mins=window.__ksbStudyMins?window.__ksbStudyMins():0;
  var study=mins>=60?Math.floor(mins/60)+"h "+(mins%60)+"m":mins+"m";
  var streak=meta.streak||{};
  var items=((meta.assignments||{}).items)||{};
  var asg=Object.keys(items).filter(function(k){
   return items[k]&&items[k].passedAt;}).length;
  var cleared=Math.max(0,Math.floor(+meta.mistakesCleared)||0);
  var rows=[["Study time",study],["Answers",ans.toLocaleString()],
   ["Accuracy",acc],
   ["Daily streak",(window.__ksbStreakDisplay&&meta.streak?window.__ksbStreakDisplay(meta):0)+" days · best "+(streak.longest||0)],
   ["과제 done",asg],["Mistakes cleared",cleared]];
  return '<dl class="anniv-stats">'+rows.map(function(r){
   return "<div><dt>"+r[0]+"</dt><dd>"+r[1]+"</dd></div>";}).join("")+"</dl>";
 }catch(e){return "";}
}
function annivInjectBadges(){
 var st=annivBadgeState();
 if(!st.visible){
  ["annivBadgeHome","annivBadgeProgress"].forEach(function(id){
   var el=document.getElementById(id);if(el)el.remove();});
  celadonApply();return;
 }
 var home=document.getElementById("annivBadgeHome");
 if(!home){
  var sub=document.getElementById("greetingSub");
  if(sub){home=document.createElement("div");home.id="annivBadgeHome";
   home.className="anniv-badge";home.innerHTML=annivBadgeHTML();
   home.dataset.sig=st.sig;
   sub.parentNode.insertBefore(home,sub.nextSibling);}
 }
 var pg=document.getElementById("pg");
 if(pg&&pg.children.length&&!document.getElementById("annivBadgeProgress")){
  var p=document.createElement("div");p.id="annivBadgeProgress";
  p.className="anniv-badge";p.innerHTML=annivBadgeHTML();
  p.dataset.sig=st.sig;
  pg.insertBefore(p,pg.firstChild);
 }
 celadonApply();
}
function annivConfetti(){
 if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 var wrap=document.createElement("div");wrap.className="anniv-confetti";
 wrap.setAttribute("aria-hidden","true");
 var colors=["#9cc5b0","#ffffff","#2f6b58","#cddcd2","#5e8f78"];
 for(var i=0;i<90;i++){var p=document.createElement("i");
  p.style.left=(Math.random()*100)+"%";
  p.style.background=colors[i%colors.length];
  p.style.animationDuration=(2.2+Math.random()*1.8)+"s";
  p.style.animationDelay=(Math.random()*0.7)+"s";
  p.style.transform="rotate("+(Math.random()*360)+"deg)";
  wrap.appendChild(p);}
 document.body.appendChild(wrap);
 setTimeout(function(){wrap.remove();},5200);
}
var annivRetries=0;
function annivMaybePopup(){
 if(!annivDay())return false; /* 11 Jan only, every year */
 var seen=false;
 try{var sv=localStorage.getItem("ksb_anniv2_seen");
  /* dismiss hides until next 11 Jan; legacy "1" meant the 2027 popup */
  seen=sv===annivToday()||(sv==="1"&&annivToday()===ANNIV);}catch(e){}
 if(seen||document.getElementById("annivOverlay"))return false;
 var busy=document.querySelector("#schedConfirmModal:not([hidden]),#schedSkipModal:not([hidden]),dialog[open]");
 if(busy){annivRetries=(annivRetries||0)+1;
  if(annivRetries<60)setTimeout(annivMaybePopup,1000);
  return false;}
 var ov=document.createElement("div");ov.id="annivOverlay";
 var yrs=annivYears();
 ov.innerHTML='<div class="anniv-card" role="dialog" aria-modal="true" aria-labelledby="annivTitle">'+
  '<div class="anniv-medal" aria-hidden="true">'+yrs+'년</div>'+
  '<h2 id="annivTitle">'+yrs+' years of Korean</h2>'+
  '<p>한국어 공부 '+yrs+'년 — you started on 11 Jan 2025. '+
  yrs+' years of sentences, 과제 and streaks. 잘했어요!</p>'+
  annivStatsHTML(yrs)+
  '<div class="anniv-actions"><button type="button" class="primary" id="annivClose">Keep going</button>'+
  '</div></div>';
 document.body.appendChild(ov);
 annivConfetti();
 var close=function(){
  try{localStorage.setItem("ksb_anniv2_seen",annivToday());}catch(e){}
  ov.remove();};
 ov.querySelector("#annivClose").onclick=close;
 ov.addEventListener("keydown",function(e){if(e.key==="Escape")close();});
 var btn=ov.querySelector("#annivClose");if(btn)btn.focus();
 return true;
}
window.__ksbAnniv={date:ANNIV,today:annivToday,earned:annivEarned,years:annivYears,
 daysUntil:annivDaysUntil,badgeVisible:annivBadgeVisible,badgeState:annivBadgeState,
 celadonActive:celadonActive,celadonPreview:celadonPreview,
 applyTheme:celadonApply,maybePopup:annivMaybePopup,
 injectBadges:annivInjectBadges};


/* ---- sticky proxy bar + chip/sheet focus (stress-lane fixes) ---- */
function uiStickyInit(){
 var card=document.getElementById("practiceCard");if(!card)return;
 if(document.getElementById("uiStickyBar"))return;
 var bar=document.createElement("div");bar.id="uiStickyBar";
 bar.setAttribute("aria-label","Exercise actions");
 card.appendChild(bar);
 var current=[];
 function collect(){
  var pane=card.querySelector('[role="tabpanel"]:not([hidden])');
  if(!pane)return[];
  var out=[],seen={};
  pane.querySelectorAll(".qcard>.actions button,.rvcard>.actions button,.qcard .fb .actions button")
   .forEach(function(b){
    if(b.hidden||b.disabled)return;
    var t=b.textContent.replace(/\s+/g," ").trim();
    if(!t||seen[t])return;seen[t]=1;out.push(b);});
  return out.slice(0,4);
 }
 function refresh(){
  var mobile=window.matchMedia("(max-width:767px), (max-height:500px) and (max-width:1023px)").matches;
  current=mobile?collect():[];
  var sig=current.map(function(b){return b.textContent.trim();}).join("|");
  if(bar.dataset.sig!==sig){
   bar.dataset.sig=sig;bar.innerHTML="";
   current.forEach(function(orig){
    var b=document.createElement("button");b.type="button";
    b.textContent=orig.textContent.replace(/\s+/g," ").trim();
    if(orig.classList.contains("primary")||orig.classList.contains("speak"))b.className="primary";
    b.onclick=function(){orig.click();setTimeout(refresh,350);};
    bar.appendChild(b);});
  }
  /* show only when original actions are off-screen */
  var show=false;
  if(current.length){
   var pane=card.querySelector('[role="tabpanel"]:not([hidden])');
   var pr=pane?pane.getBoundingClientRect():null;
   show=current.every(function(b){var r=b.getBoundingClientRect();
    return !pr||r.bottom<pr.top+4||r.top>pr.bottom-4;});
  }
  bar.classList.toggle("on",show);
 }
 var tick=null;
 function queue(){clearTimeout(tick);tick=setTimeout(refresh,80);}
 new MutationObserver(queue).observe(card,{subtree:true,childList:true,attributes:true,
  attributeFilter:["hidden","class","disabled"]});
 card.addEventListener("scroll",queue,true);
 window.addEventListener("resize",queue);
 setInterval(refresh,1200);
 refresh();
}
function uiChipA11y(){
 var chips=document.getElementById("mpChips");
 var sheet=document.getElementById("mpMoreSheet");
 var lastChipLabel=null,lastFocus=null;
 document.addEventListener("focusin",function(e){
  if(e.target.classList&&e.target.classList.contains("mp-chip"))
   lastChipLabel=e.target.textContent.replace(/\s+/g," ").trim();
 });
 function fixChips(){
  if(!chips)return;
  chips.querySelectorAll(".mp-chip").forEach(function(c){
   if(c.classList.contains("sched-locked")){
    c.setAttribute("aria-disabled","true");
    if(!/locked$/.test(c.getAttribute("aria-label")||""))
     c.setAttribute("aria-label",c.textContent.replace(/\s+/g," ").trim()+" locked");
   }});
  if(lastChipLabel&&document.activeElement===document.body){
   var match=[].find.call(chips.querySelectorAll(".mp-chip"),function(c){
    return c.textContent.replace(/\s+/g," ").trim()===lastChipLabel;});
   if(match)match.focus({preventScroll:true});
  }
 }
 if(chips)new MutationObserver(function(){setTimeout(fixChips,30);})
  .observe(chips,{childList:true,subtree:true});
 if(sheet){
  new MutationObserver(function(){
   if(!sheet.hidden){lastFocus=document.activeElement;
    var close=sheet.querySelector(".mp-close");if(close)close.focus();}
   else if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});
  }).observe(sheet,{attributes:true,attributeFilter:["hidden"]});
  sheet.addEventListener("keydown",function(e){
   if(e.key!=="Tab"||sheet.hidden)return;
   var f=[].filter.call(sheet.querySelectorAll("button"),function(b){
    return b.offsetParent!==null;});
   if(!f.length)return;
   var first=f[0],last=f[f.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
 }
}
function init(){
 uiStickyInit();uiChipA11y();
 alignB1Nav();render();annivInjectBadges();celadonApply();
 setTimeout(annivMaybePopup,600);
 /* re-check the date when the app comes back into view (midnight rollover) */
 window.addEventListener("storage",function(e){
  if(e.key!=="ksb_progress")return;
  try{mergeStoredVocab()}catch(err){}
  render();paintProgressStats();
 });
 document.addEventListener("visibilitychange",function(){
  if(!document.hidden){annivInjectBadges();annivMaybePopup();}});
 window.addEventListener("pageshow",function(){
  annivInjectBadges();annivMaybePopup();});
 var pg=document.getElementById("pg");
 if(pg)new MutationObserver(function(){render();annivInjectBadges();}).observe(pg,{childList:true});
 setInterval(function(){if(document.visibilityState==="visible")render()},15000);
 var side=document.getElementById("side");
 if(side)new MutationObserver(function(){alignB1Nav();}).observe(side,{childList:true,subtree:true});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Home declutter: append-only rearrangement of existing Home cards.
   No data/storage/feature changes; every card stays reachable.
   - Continue first, one primary action (resume rows demoted to ghost)
   - Schedule shows current day only; week + notes behind "Show week"
     (debt, required modes, skip stay visible)
   - Study time summary stays; target/outside controls behind "Adjust"
   - Streak & XP and Monthly benchmark stay on Home
   - Game removed from Home; accessible in Practice tab
   - A2 -> B1 progress card stays on Home */
var weekOpen=false,studyOpen=false,applying=false;
function $(id){return document.getElementById(id);}
function setHidden(el,hide){
 if(!el)return;
 var has=el.classList.contains("hd-hidden");
 if(hide&&!has)el.classList.add("hd-hidden");
 if(!hide&&has)el.classList.remove("hd-hidden");
 if(hide&&!el.hidden)el.hidden=true;
 if(!hide&&el.hidden)el.hidden=false;
}
function toggleBtn(id,label,open,onClick){
 var b=$(id);
 if(!b){
  b=document.createElement("button");
  b.type="button";b.id=id;b.className="hd-toggle";
  b.addEventListener("click",onClick);
 }
 var sig=label+"|"+(open?"1":"0");
 if(b.dataset.hdSig!==sig){
  b.dataset.hdSig=sig;
  b.innerHTML='<span class="hd-lbl"></span><span class="hd-chev" aria-hidden="true"></span>';
  b.querySelector(".hd-lbl").textContent=label;
 }
 var exp=open?"true":"false";
 if(b.getAttribute("aria-expanded")!==exp)b.setAttribute("aria-expanded",exp);
 return b;
}
function applySchedule(card){
 if(!card)return;
 var week=card.querySelector(".sched-week");
 if(week){
  week.classList.toggle("hd-collapsed",!weekOpen);
  var btn=toggleBtn("hdWeekBtn",weekOpen?"Hide week":"Show week",weekOpen,
   function(){weekOpen=!weekOpen;apply();
    requestAnimationFrame(function(){
     var b=$("hdWeekBtn");if(b)b.scrollIntoView({block:"nearest"});});});
  if(btn.parentNode!==card||btn.nextSibling!==week)
   card.insertBefore(btn,week);
 }
 /* benchmark pointer + date-source notes: only with the week expanded */
 card.querySelectorAll(":scope > p.abg-note").forEach(function(p){
  /* Guarded: redundant classList.add/remove still queues a mutation
     record in Chrome, which would re-trigger the Home owner forever. */
  if(!p.classList.contains("hd-sched-note"))p.classList.add("hd-sched-note");
  p.classList.toggle("hd-collapsed",!weekOpen);
 });
}
function applyStudy(card){
 if(!card)return;
 card.querySelectorAll(".b1p-study-row").forEach(function(r){
  r.classList.toggle("hd-collapsed",!studyOpen);
 });
 var btn=toggleBtn("hdStudyBtn",studyOpen?"Hide controls":"Adjust",studyOpen,
   function(){studyOpen=!studyOpen;apply();
    requestAnimationFrame(function(){
     var b=$("hdStudyBtn");if(b)b.scrollIntoView({block:"nearest"});});});
 if(btn.parentNode!==card)card.appendChild(btn);
}
function applyContinue(card){
 var grid=$("dashGrid");if(!grid)return;
 /* One green primary on Home: Continue. Everything else demotes. */
 var keep=card?card.querySelector(".actions .btn.speak,.actions .btn.primary"):null;
 grid.querySelectorAll(".btn.primary,.btn.speak").forEach(function(b){
  if(b===keep)return;
  if(b.classList.contains("primary"))b.classList.remove("primary");
  if(b.classList.contains("speak"))b.classList.remove("speak");
 });
 if(card)card.querySelectorAll(".resume-btns .btn").forEach(function(b){
  if(!b.classList.contains("ghost"))b.classList.add("ghost")});
}
function apply(){
 if(applying)return;
 var grid=$("dashGrid");if(!grid)return;
 applying=true;
 try{
  var cont=grid.querySelector(".continue-card");
  var sched=$("schedToday"),study=$("b1pHomeStudy"),
      game=$("homeGameCard"),bench=$("abgBenchHome"),
      stats=$("homeProgress"),dict=$("dictHomeCard"),op=$("opHomeCard");
  var streak=null;
  grid.querySelectorAll(":scope > .card").forEach(function(c){
   if(!streak&&/Streak & XP/.test(c.textContent||""))streak=c;
  });
  applyContinue(cont);
  applySchedule(sched);
  applyStudy(study);
  /* Game lives in Practice, not on Home */
  if(game)game.remove();
  var strayMore=$("hdMoreBtn");if(strayMore)strayMore.remove();
  /* Card order has exactly one owner: the integrator-3 assemble.
     Declutter only owns toggles + the one-primary rule. */
 }catch(e){}
 applying=false;
}
function init(){apply();}
window.__ksbHomeDeclutter={apply:apply,
 get state(){return{weekOpen:weekOpen,studyOpen:studyOpen};}};
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Desktop Practice declutter. Append-only; proxies clicks to the real
   tabs so schedule locks, B1 gating, badges and panes are untouched.
   Mobile chip bar reads the same tabs and is unaffected (More UI is
   display:none below desktop widths). */
var PRIMARY=["session","translate","listen","read","speak","echo","predict",
             "mistakes"];
/* deduped: single desktop entry elsewhere (Saved / Translate pane) */
var ELSEWHERE=["review","type"];
function init(){
 var card=document.getElementById("practiceCard");if(!card)return;
 var tabsBox=card.querySelector(".tabs");if(!tabsBox)return;
 if(document.getElementById("dpMoreWrap"))return;
 var wrap=document.createElement("span");wrap.id="dpMoreWrap";
 wrap.innerHTML='<button type="button" id="dpMoreBtn" aria-haspopup="true" '+
  'aria-expanded="false">More <span aria-hidden="true">▾</span></button>'+
  '<div id="dpMoreMenu" role="group" aria-label="More practice modes" hidden></div>';
 tabsBox.appendChild(wrap);
 var btn=wrap.querySelector("#dpMoreBtn"),menu=wrap.querySelector("#dpMoreMenu");
 var open=false,arrowNav=false,renders=0,lastSig=null;
 function allTabs(){
  return Array.prototype.slice.call(tabsBox.querySelectorAll(".tab"));
 }
 function isGated(t){return t.hidden||t.style.display==="none";}
 function labelOf(tab){
  var clone=tab.cloneNode(true);
  clone.querySelectorAll(".badge,.sched-lock,svg").forEach(function(n){n.remove();});
  return clone.textContent.replace(/\s+/g," ").trim();
 }
 function itemHTML(tab){
  var badge=tab.querySelector(".badge"),lock=tab.querySelector(".sched-lock");
  var h=labelOf(tab).replace(/&/g,"&amp;").replace(/</g,"&lt;");
  if(badge&&!badge.hidden&&badge.textContent)
   h+='<span class="badge">'+badge.textContent.replace(/</g,"&lt;")+"</span>";
  if(lock)h+='<span class="sched-lock" aria-hidden="true">'+lock.innerHTML+"</span>";
  return h;
 }
 function render(){renders++;
  /* signature guard: other modules react to our menu rebuild, which
     would otherwise retrigger render in a loop */
  var sig=allTabs().map(function(t){
   var b=t.querySelector(".badge");
   return [t.dataset.tab,t.getAttribute("aria-selected"),
    t.classList.contains("sched-locked")?1:0,isGated(t)?1:0,
    b&&!b.hidden?b.textContent:""].join(":");
  }).join("|");
  if(sig===lastSig){
   if(arrowNav){arrowNav=false;
    var sel0=tabsBox.querySelector('.tab[aria-selected="true"]');
    if(sel0&&document.activeElement!==sel0&&
       getComputedStyle(sel0).display!=="none")
     sel0.focus({preventScroll:true});}
   return;
  }
  lastSig=sig;
  var tabs=allTabs().filter(function(t){return !isGated(t);});
  /* strict weekday only: B1-locked tabs alone must not promote all */
  var anyLocked=tabs.some(function(t){
   return t.classList.contains("sched-locked")&&
    ["translate","listen","read","speak","echo","predict"].indexOf(t.dataset.tab)>=0;});
  var shown={},hiddenCount=0,aggBadge=0;
  tabs.forEach(function(t){
   var name=t.dataset.tab;
   var show=PRIMARY.indexOf(name)>=0||
    t.getAttribute("aria-selected")==="true"||
    (anyLocked&&!t.classList.contains("sched-locked")&&
     ELSEWHERE.indexOf(name)<0&&
     ["strengths","progress","backup","vocab"].indexOf(name)<0);
   shown[name]=show;
   t.classList.toggle("dp-show",show);
   var ord=PRIMARY.indexOf(name)>=0?PRIMARY.indexOf(name)
    :(name==="backup"||name==="progress")?7:50;
   t.dataset.dpOrd=ord;
   if(t.style.order)t.style.order="";
   if(!show&&ELSEWHERE.indexOf(name)<0){
    hiddenCount++;
    var b=t.querySelector(".badge");
    if(b&&!b.hidden){var n=parseInt(b.textContent,10);
     if(isFinite(n))aggBadge+=n;}
   }
  });
  /* gated (B1/backup) tabs never show in the bar */
  allTabs().forEach(function(t){
   if(isGated(t))t.classList.remove("dp-show");});
  wrap.style.display=hiddenCount?"":"none";
  var btnHTML='More <span aria-hidden="true">▾</span>'+
   (aggBadge?'<span class="badge">'+aggBadge+"</span>":"");
  if(btn.innerHTML!==btnHTML)btn.innerHTML=btnHTML;
  /* Physically reorder shown tabs before More so visual, DOM, tab
     and arrow-key order all agree (no CSS order). Focus survives. */
  var _focusTab=tabsBox.contains(document.activeElement)&&
   document.activeElement.classList.contains("tab")?
   document.activeElement.dataset.tab:null;
  tabs.filter(function(t){return shown[t.dataset.tab]})
   .sort(function(a,b){return (+a.dataset.dpOrd||0)-(+b.dataset.dpOrd||0)})
   .forEach(function(t){tabsBox.insertBefore(t,wrap)});
  if(wrap.style.order)wrap.style.order="";
  if(_focusTab&&document.activeElement===document.body){
   var _ft=tabsBox.querySelector('.tab[data-tab="'+_focusTab+'"]');
   if(_ft)_ft.focus({preventScroll:true});}
  /* grouped menu: only modes not already in the bar, by data-group
     (shown tabs now live outside their original .tab-group) */
  menu.innerHTML="";
  var _groups=[];
  tabs.forEach(function(t){
   var g=t.dataset.group||"Core Practice";
   if(_groups.indexOf(g)<0)_groups.push(g);});
  _groups.forEach(function(gname){
   var items=tabs.filter(function(t){
    return (t.dataset.group||"Core Practice")===gname&&
     !shown[t.dataset.tab]&&ELSEWHERE.indexOf(t.dataset.tab)<0});
   if(!items.length)return;
   var lab=document.createElement("div");lab.className="dp-group-label";
   lab.textContent=gname;
   menu.appendChild(lab);
   var grid=document.createElement("div");grid.className="dp-grid";
   var _canon=["session","translate","listen","dictation","vocab","read","type","speak","echo","predict","mistakes","diary","review","clause","modifier","story","a2b1","fix","game","strengths","progress","backup"];
   items.sort(function(a,b){return _canon.indexOf(a.dataset.tab)-_canon.indexOf(b.dataset.tab)});
   items.forEach(function(t){
    var b=document.createElement("button");b.type="button";
    b.className="dp-item"+(t.classList.contains("sched-locked")?" sched-locked":"");b.dataset.tab=t.dataset.tab;
    if(t.classList.contains("sched-locked")){b.setAttribute("aria-disabled","true");if(t.title)b.title=t.title}
    if(t.getAttribute("aria-selected")==="true")b.setAttribute("aria-current","true");
    if(t.classList.contains("sched-locked"))
     b.setAttribute("aria-label",labelOf(t)+" (locked today)");
    b.innerHTML=itemHTML(t);
    b.addEventListener("click",function(){closeMenu();t.click();var sel=tabsBox.querySelector('.tab[aria-selected="true"]');if(sel&&getComputedStyle(sel).display!=="none")sel.focus({preventScroll:true});else btn.focus({preventScroll:true});});
    grid.appendChild(b);
   });
   menu.appendChild(grid);
  });
  if(arrowNav){
   arrowNav=false;
   var sel=tabsBox.querySelector('.tab[aria-selected="true"]');
   if(sel&&document.activeElement!==sel&&
      getComputedStyle(sel).display!=="none")
    sel.focus({preventScroll:true});
  }
 }
 function openMenu(){
  render();open=true;menu.hidden=false;
  btn.setAttribute("aria-expanded","true");
 }
 function closeMenu(){
  open=false;menu.hidden=true;
  btn.setAttribute("aria-expanded","false");
 }
 btn.addEventListener("click",function(){
  if(open)closeMenu();else openMenu();});
 document.addEventListener("click",function(e){
  if(open&&!wrap.contains(e.target))closeMenu();});
 document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&open){closeMenu();btn.focus();}
  if((e.key==="ArrowRight"||e.key==="ArrowLeft"||
      e.key==="Home"||e.key==="End")&&
     tabsBox.contains(document.activeElement)&&
     document.activeElement.classList.contains("tab"))
   arrowNav=true;
 });
 window.addEventListener("resize",function(){if(open)closeMenu();});
 /* single desktop entries for deduped modes */
 function entryBtn(id,label,tabName,beforeShow){
  var b=document.createElement("button");b.type="button";b.id=id;
  b.className="btn";b.innerHTML=label;
  b.addEventListener("click",function(){
   var t=tabsBox.querySelector('.tab[data-tab="'+tabName+'"]');
   if(!t)return;
   if(t.classList.contains("sched-locked")){t.click();return;}
   if(beforeShow)beforeShow();
   t.click();
  });
  return b;
 }
 var savedBar=document.querySelector("#savedCard .pbar");
 if(savedBar&&!document.getElementById("dpReviewBtn")){
  var rb=entryBtn("dpReviewBtn","Review flashcards","review",function(){
   if(window.__ksbApp&&window.__ksbApp.showScreen)
    window.__ksbApp.showScreen("practice");});
  savedBar.insertBefore(rb,savedBar.firstChild);
 }
 var trBar=document.querySelector("#pane-translate .pbar");
 if(trBar&&!document.getElementById("dpTypeBtn")){
  trBar.appendChild(entryBtn("dpTypeBtn","Type instead","type",null));
 }
 function syncDue(){
  var rb=document.getElementById("dpReviewBtn");
  var due=document.getElementById("dueBadge");
  if(!rb)return;
  var h="Review flashcards"+
   (due&&!due.hidden&&due.textContent?
    '<span class="badge">'+due.textContent.replace(/</g,"&lt;")+"</span>":"");
  if(rb.innerHTML!==h)rb.innerHTML=h;
 }
 syncDue();
 var dueBadge=document.getElementById("dueBadge");
 if(dueBadge)new MutationObserver(syncDue).observe(dueBadge,
  {childList:true,attributes:true,attributeFilter:["hidden"]});
 render();
 new MutationObserver(function(records){
  var relevant=records.some(function(r){return !wrap.contains(r.target);});
  if(relevant)render();
 }).observe(tabsBox,{subtree:true,childList:true,attributes:true,
  attributeFilter:["aria-selected","class","hidden","style"]});
 window.__ksbDesktopPractice={render:render,
  get state(){return{open:open,renders:renders,primary:PRIMARY.slice()};}};
}
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Cloud sync via Supabase RPCs (personal use).
   - Long random sync code generated in-app; only its SHA-256 hash is
     stored server-side. Anyone with the code can read/overwrite that
     progress, so it is a password.
   - Payload is the existing collect() backup (stripSecrets already
     applied; API keys and the sync code itself never sync).
   - Manual backup export/import stays exactly as it was.
   - Publishable key below is public by design; the table is locked
     down server-side (RLS, no policies, RPC-only). */
var SB_URL="https://dzgrxqtmoouuztmqjztu.supabase.co";
var SB_KEY="sb_publishable_-6kSTo0BO5M5rH6UO_G_xw_JYjyfUZO";
var CODE_KEY="ksb_sync_code",META_KEY="ksb_sync_meta";
var busy=false,queued=false,timer=null,lastHash=null,showCode=false,gen=0;
var status={kind:"",text:"",detail:""};var lastError=null;
function $(id){return document.getElementById(id);}
function bridge(){return window.__ksbSyncBridge||null;}
function getCode(){try{return localStorage.getItem(CODE_KEY)||"";}catch(e){return "";}}
function setCode(c){try{if(c)localStorage.setItem(CODE_KEY,c);else localStorage.removeItem(CODE_KEY);}catch(e){}}
function getMeta(){try{return JSON.parse(localStorage.getItem(META_KEY)||"{}")||{};}catch(e){return {};}}
function setMeta(m){try{localStorage.setItem(META_KEY,JSON.stringify(m));}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
 return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function stable(x){
 if(x===null||typeof x!=="object")return JSON.stringify(x);
 if(Array.isArray(x))return "["+x.map(stable).join(",")+"]";
 return "{"+Object.keys(x).sort().map(function(k){
  return JSON.stringify(k)+":"+stable(x[k]);}).join(",")+"}";
}
/* Deployed RPC whitelist: only these top-level keys may be stored.
   collect() also emits prefsAt (and merge() can retain unknown keys from
   an imported backup), which the server rejects as 'invalid payload
   keys'. Wire form strips to the whitelist and embeds prefsAt inside
   ui.__prefsAt; unpack restores it, so prefs newest-wins still works
   and no SQL rerun is needed. Nested fields (prog.time.sessionsLegacy
   etc.) are untouched. */
var SYNC_KEYS=["app","v","date","prog","saved","theme","fs","autop",
 "nudgeOff","ui","settings","reduction"];
function wirePayload(d){
 var c=JSON.parse(JSON.stringify(d||{})),out={};
 SYNC_KEYS.forEach(function(k){if(k in c)out[k]=c[k];});
 var prefsAt=+c.prefsAt||0;
 if(prefsAt){
  if(!out.ui||typeof out.ui!=="object"||Array.isArray(out.ui))out.ui={};
  out.ui.__prefsAt=Math.max(+out.ui.__prefsAt||0,prefsAt);
 }
 return out;
}
function unpackPayload(d){
 if(!d||typeof d!=="object")return d;
 var c=JSON.parse(JSON.stringify(d));
 if(c.ui&&typeof c.ui==="object"&&!Array.isArray(c.ui)&&c.ui.__prefsAt){
  c.prefsAt=Math.max(+c.prefsAt||0,+c.ui.__prefsAt||0);
  delete c.ui.__prefsAt;
 }
 return c;
}
window.__ksbCloudSyncTest={wirePayload:wirePayload,
 unpackPayload:unpackPayload,syncKeys:SYNC_KEYS.slice()};
function payloadKey(d){var c=JSON.parse(JSON.stringify(unpackPayload(d)));delete c.date;
 if(c.prog){
  /* Study/time at minute granularity: a study-time-only remote change
     is visible and applies, without syncing on every 15s tick. */
  if(c.prog.time&&c.prog.time.days){var td={};
   Object.keys(c.prog.time.days).forEach(function(k){
    td[k]=Math.floor((+c.prog.time.days[k]||0)/60000)});
   c.prog.time={days:td,sessions:c.prog.time.sessions||0}}
  if(c.prog.meta){delete c.prog.meta.xpLast;
   if(c.prog.meta.b1plus&&c.prog.meta.b1plus.study){
    var sd={},src=c.prog.meta.b1plus.study.days||{};
    Object.keys(src).forEach(function(k){var v=src[k]||{};
     sd[k]={auto:Math.floor((+v.auto||0)/60),manual:+v.manual||0}});
    c.prog.meta.b1plus.study={target:c.prog.meta.b1plus.study.target,days:sd}}
   if(c.prog.meta.plus)delete c.prog.meta.plus.lastAt;
   if(c.prog.meta.dictation)delete c.prog.meta.dictation.lastAt;if(c.prog.meta.vocabDrill)delete c.prog.meta.vocabDrill.updatedAt;}}
 return stable(c);}
function hashOf(s){var h1=0xdeadbeef,h2=0x41c6ce57;
 for(var i=0;i<s.length;i++){var ch=s.charCodeAt(i);
  h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677);}
 h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
 h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
 return (h2>>>0).toString(16)+(h1>>>0).toString(16)+":"+s.length;}
function genCode(){
 var alpha="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; /* 31 unambiguous chars */
 var out=[],buf=new Uint8Array(64),i=64;
 while(out.length<32){
  if(i>=buf.length){crypto.getRandomValues(buf);i=0;}
  var b=buf[i++];
  if(b<248)out.push(alpha[b%31]); /* rejection sampling, no modulo bias */
 }
 var groups=[];
 for(var g=0;g<8;g++)groups.push(out.slice(g*4,g*4+4).join(""));
 return groups.join("-");
}
function normalizeCode(raw){
 var c=String(raw||"").trim().toUpperCase().replace(/\s+/g,"");
 if(/^[A-Z0-9]{32}$/.test(c)){
  var groups=[];for(var g=0;g<8;g++)groups.push(c.slice(g*4,g*4+4));
  c=groups.join("-");
 }
 return c;
}
function validCode(c){return /^[A-Za-z0-9-]{32,128}$/.test(c||"");}
function setStatus(kind,text,detail){
 status={kind:kind,text:text,detail:detail||""};paint();}
/* Safe, exact error detail for the status line: stage, error name and
   message, HTTP status/code, payload size. The sync code, publishable
   key and any long token-like string are scrubbed out first. */
function safeDetail(e){
 var msg=String((e&&e.message)||e||"unknown error");
 var code=getCode();
 if(code)msg=msg.split(code).join("[code]");
 msg=msg.split(SB_KEY).join("[key]");
 msg=msg.replace(/[A-Za-z0-9_-]{32,}/g,"[redacted]");
 if(msg.length>180)msg=msg.slice(0,180)+"…";
 var parts=[];
 parts.push((e&&e.stage)||"sync");
 parts.push(((e&&e.name)||"Error")+": "+msg);
 if(e&&e.http)parts.push("HTTP "+e.http);
 if(e&&e.code)parts.push("code "+e.code);
 if(e&&e.bytes)parts.push(Math.round(e.bytes/102.4)/10+" KB sent");
 parts.push(navigator.onLine?"online":"offline");
 return parts.join(" · ");
}
function timeStr(ts){try{return new Date(ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});}
 catch(e){return "";}}
function rpc(name,body){
 var text=JSON.stringify(body);
 var bytes=0;
 try{bytes=new TextEncoder().encode(text).length;}
 catch(e){bytes=text.length;}
 /* keepalive is capped at 64 KiB total by spec; Firefox rejects larger
    keepalive bodies outright (real progress is ~140 KB). Only use it
    for small bodies while hidden, so pagehide syncs can finish. */
 var useKeepalive=!!document.hidden&&bytes<60000;
 function attempt(keepalive){
  var ctl=("AbortController" in window)?new AbortController():null;
  var to=ctl?setTimeout(function(){ctl.abort();},20000):null;
  return fetch(SB_URL+"/rest/v1/rpc/"+name,{
   method:"POST",keepalive:keepalive,
   headers:{"apikey":SB_KEY,"Authorization":"Bearer "+SB_KEY,
    "Content-Type":"application/json"},
   body:text,
   signal:ctl?ctl.signal:undefined
  }).then(function(r){
   if(to)clearTimeout(to);
   return r.text().then(function(t){
    var data=null;try{data=t?JSON.parse(t):null;}catch(e){}
    if(!r.ok){
     var err=new Error((data&&data.message)||("HTTP "+r.status));
     err.code=data&&data.code;err.http=r.status;
     err.stage=name;err.bytes=bytes;throw err;
    }
    return data;
   });
  },function(e){
   if(to)clearTimeout(to);
   if(e&&typeof e==="object"){e.stage=name;e.bytes=bytes;}
   throw e;
  });
 }
 return attempt(useKeepalive).catch(function(e){
  /* Belt and braces: if a keepalive request rejects (size/quota),
     retry once as a normal request. A put that secretly landed just
     conflicts (40001) and the merge-retry above handles it. */
  if(useKeepalive&&!(e&&e.name==="AbortError"))return attempt(false);
  throw e;
 });
}
function friendlyError(e){
 if(e&&e.code==="22023"&&/payload/i.test(e.message||""))
  return "Cloud sync rejected this progress format. Progress is safe locally; manual backup still works.";
 if(e&&e.code==="22023")return "That sync code was refused. Check it and try again.";
 if(e&&e.code==="53400")return "Sync limit reached for now. Progress is safe locally; try again later.";
 if(!navigator.onLine)return "Offline. Progress is safe locally and will sync when you are back online.";
 return "Sync unavailable right now. Progress is safe locally; it will retry automatically.";
}
/* One full sync: pull, merge, push. Conflict -> re-pull/merge/retry.
   Reloads once if the merge changed local data (same as backup import). */
function syncNow(reason){
 var code=getCode(),b=bridge(),myGen=gen;
 if(!code||!b)return Promise.resolve(false);
 if(busy){queued=true;return Promise.resolve(false);}
 busy=true;
 if(reason!=="auto")setStatus("","Syncing…");
 var attempt=0;
 function stale(){return myGen!==gen||getCode()!==code}
 /* Re-collect and re-merge right before applying, so work done while
    the sync was in flight is never overwritten by the hot-apply. */
 function applyMerged(merged,expectedLocalKey){
  var fresh=b.collect();
  /* Local-key guard: if local changed since the merge was computed,
     re-merge against the fresh copy instead of overwriting it. */
  var final=expectedLocalKey&&payloadKey(fresh)===expectedLocalKey
   ?merged:b.merge(fresh,merged);
  try{if(window.snap)window.snap("Before cloud sync");}catch(e){}
  if(b.applyInPlace)b.applyInPlace(final);else b.writeAll(final);
  return final;
 }
 function run(){
  attempt++;
  return rpc("oneul_sync_get",{p_code:code}).then(function(rows){
   if(stale())return false;
   var local=b.collect();
   if(!rows||!rows.length){
    var norm=b.merge(local,local);return push(norm,0,norm);
   }
   var row=rows[0],remote=unpackPayload(row.payload);
   if(!remote||!b.valid(remote))throw new Error("remote-invalid");
   var merged=b.merge(local,remote);
   var localKey=payloadKey(local),mergedKey=payloadKey(merged),
       remoteKey=payloadKey(remote);
   var changedLocal=mergedKey!==localKey;
   if(mergedKey===remoteKey){
    /* Apply whenever merged differs from local — no version/hash gate
       that could leave this device stale and polling forever. */
    if(changedLocal){
     var final=applyMerged(merged,localKey);
     finish(row.version,payloadKey(b.collect()),true);
     if(payloadKey(final)!==remoteKey)queued=true;
    }else finish(row.version,mergedKey,false);
    return true;
   }
   return push(merged,row.version,merged);
  }).catch(function(e){
   if(stale())return false;
   if(e&&e.code==="40001"&&attempt<3)return run();
   if(e&&e.message==="remote-invalid"){
    setStatus("bad","Cloud copy could not be read. Nothing was overwritten; local progress is safe.");
   }else{
    lastError=safeDetail(e);
    setStatus("bad",friendlyError(e),lastError);
   }
   return false;
  });
 }
 function push(payload,expected,merged){
  if(stale())return Promise.resolve(false);
  var wire=wirePayload(payload);
  var text=JSON.stringify(wire);
  if(text.indexOf(code)!==-1){
   setStatus("bad","Sync stopped: code found in payload. Nothing was sent.");
   return Promise.resolve(false);
  }
  if(text.length>1000000){
   setStatus("bad","Progress is too large to sync. Use manual backup export instead.");
   return Promise.resolve(false);
  }
  return rpc("oneul_sync_put",{p_code:code,p_payload:wire,
   p_expected_version:expected}).then(function(version){
    if(stale())return false;
    var localNow=b.collect();
    if(payloadKey(merged)!==payloadKey(localNow)){
     var final=applyMerged(merged,null);
     finish(version,payloadKey(b.collect()),true);
     if(payloadKey(final)!==payloadKey(payload))queued=true;
    }else finish(version,payloadKey(payload),false);
    return true;
   });
 }
 function finish(version,key,willReload){
  var meta=getMeta();
  meta.version=version;meta.lastSyncAt=Date.now();meta.hash=hashOf(key);
  setMeta(meta);lastHash=meta.hash;
  setStatus("ok","Synced "+timeStr(meta.lastSyncAt)+
   (willReload?" — merged cloud progress":""));
 }
 return run().then(function(ok){
  busy=false;
  if(queued){queued=false;schedule(1500);}
  return ok;
 },function(){busy=false;return false;});
}
function schedule(ms){
 if(!getCode())return;
 if(timer)clearTimeout(timer);
 timer=setTimeout(function(){timer=null;syncNow("auto");},ms==null?10000:ms);
}
function connect(code,isNew){
 code=normalizeCode(code);
 if(!validCode(code)){
  setStatus("bad","That code is too short or has invalid characters. Paste the full code.");
  return;
 }
 gen++;setCode(code);showCode=!!isNew;lastHash=null;
 setStatus("","Connecting…");
 paint();
 syncNow("connect").then(function(ok){
  if(!ok&&isNew){/* keep code so retry works; status already explains */}
  paint();
 });
}
function disconnect(){
 gen++;queued=false;if(timer){clearTimeout(timer);timer=null}
 setCode("");try{localStorage.removeItem(META_KEY);}catch(e){}
 lastHash=null;showCode=false;
 setStatus("","Disconnected. Progress stays on this device; manual backup still works.");
 paint();
}
function cardHTML(){
 var code=getCode(),meta=getMeta();
 var head='<h2>Cloud sync</h2>';
 if(!code){
  return head+
  '<p class="hint">Sync progress between your devices with a secret code — '+
  'no account, no manual saving. Anyone with the code can read and '+
  'overwrite that progress, so keep it private like a password. '+
  'Manual backup export stays available either way.</p>'+
  '<div class="cs-row"><button class="btn primary" type="button" id="csGen">'+
  'Generate code &amp; connect</button></div>'+
  '<div class="cs-row"><input class="cs-input" id="csPaste" type="text" '+
  'placeholder="Paste existing sync code" autocomplete="off" '+
  'autocapitalize="characters" spellcheck="false" aria-label="Existing sync code">'+
  '<button class="btn" type="button" id="csConnect">Connect</button></div>'+
  statusHTML();
 }
 var shown=showCode?esc(code):"••••-••••-••••-••••-••••-••••-••••-••••";
 return head+
 '<p class="hint">Connected. Progress syncs automatically after you study. '+
 'Enter this code on your other device to sync there too. '+
 'Anyone with the code can read and overwrite that progress.</p>'+
 '<div class="cs-code" id="csCode">'+shown+'</div>'+
 '<div class="cs-row">'+
 '<button class="btn" type="button" id="csToggle">'+(showCode?"Hide code":"Show code")+'</button>'+
 '<button class="btn" type="button" id="csCopy">Copy code</button>'+
 '<button class="btn primary" type="button" id="csSync">Sync now</button>'+
 '<button class="btn" type="button" id="csOff">Disconnect</button></div>'+
 statusHTML()+
 (meta.lastSyncAt&&!status.text?
  '<p class="cs-status ok">Synced '+esc(timeStr(meta.lastSyncAt))+'</p>':"");
}
function statusHTML(){
 if(!status.text)return "";
 return '<p class="cs-status '+esc(status.kind)+'" role="status" aria-live="polite">'+
  esc(status.text)+'</p>'+
  (status.detail?'<p class="cs-detail">Detail: '+esc(status.detail)+'</p>':"");
}
function paint(){
 var box=$("settingsBox");if(!box)return;
 var card=$("cloudSyncCard");
 if(!card){
  card=document.createElement("div");
  card.className="card setgroup";card.id="cloudSyncCard";
  box.appendChild(card);
 }
 var paste=$("csPaste");
 var pasteVal=paste?paste.value:"";
 var focused=paste&&document.activeElement===paste;
 var html=cardHTML();
 if(card.innerHTML!==html)card.innerHTML=html;
 if(pasteVal){var p2=$("csPaste");if(p2){p2.value=pasteVal;
  if(focused)p2.focus({preventScroll:true});}}
 wire(card);
}
function wire(card){
 function on(id,fn){var el=$(id);if(el&&!el.__csWired){el.__csWired=true;
  el.addEventListener("click",fn);}}
 on("csGen",function(){connect(genCode(),true);});
 on("csConnect",function(){var p=$("csPaste");connect(p?p.value:"",false);});
 on("csToggle",function(){showCode=!showCode;paint();});
 on("csSync",function(){syncNow("manual");});
 on("csOff",function(){
  if(confirm("Disconnect cloud sync on this device? Progress stays here; "+
   "the cloud copy stays until you reconnect with the code."))disconnect();
 });
 on("csCopy",function(){
  var code=getCode();
  function done(){setStatus("ok","Code copied. Save it like a password.");}
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(code).then(done,function(){fallback();});
  }else fallback();
  function fallback(){
   showCode=true;paint();
   var el=$("csCode");
   if(el&&window.getSelection){
    var r=document.createRange();r.selectNodeContents(el);
    var sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);
   }
   setStatus("","Code shown and selected — copy it now.");
  }
 });
 var paste=$("csPaste");
 if(paste&&!paste.__csWired){paste.__csWired=true;
  paste.addEventListener("keydown",function(e){
   if(e.key==="Enter"){e.preventDefault();connect(paste.value,false);}
  });}
}
/* Keep the card present across Settings re-renders. */
function observe(){
 var box=$("settingsBox");
 if(!box){setTimeout(observe,500);return;}
 paint();
 new MutationObserver(function(){
  if(!$("cloudSyncCard"))paint();
 }).observe(box,{childList:true});
}
/* Auto-sync hooks: after finished tasks (autoSnap), when leaving the
   page, when back online, and a slow change-check poll. */
function hooks(){
 if(window.autoSnap&&!window.autoSnap.__csWrapped){
  var orig=window.autoSnap;
  var wrapped=function(label){var r=orig(label);schedule(10000);return r;};
  wrapped.__csWrapped=true;window.autoSnap=wrapped;
 }
 document.addEventListener("visibilitychange",function(){
  if(document.hidden&&getCode())syncNow("auto");
 });
 window.addEventListener("pagehide",function(){if(getCode())syncNow("auto");});
 window.addEventListener("online",function(){schedule(1000);});
 setInterval(function(){
  var b=bridge();if(!getCode()||!b||busy)return;
  try{
   var h=hashOf(payloadKey(b.collect()));
   if(lastHash===null)lastHash=(getMeta().hash||h);
   else if(h!==lastHash)schedule(10000);
  }catch(e){}
 },30000);
}
function init(){
 observe();hooks();
 if(getCode())setTimeout(function(){syncNow("open");},1500);
}
window.__ksbCloudSync={syncNow:syncNow,genCode:genCode,
 normalizeCode:normalizeCode,disconnect:disconnect,
 get state(){return{connected:!!getCode(),busy:busy,status:status,
  meta:getMeta(),lastError:lastError};}};
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Daily Dictation (2026-12-27): type what you hear.
   - 5 short sentences a day, same set all day on every device
     (date-seeded), ~3 minutes. Missed days simply pass: no debt,
     no guilt, not part of the strict weekday schedule locks.
   - Supertonic voice (KoreanAudio), slow replay, gentle
     staged hints, explanation after each answer, mistakes saved
     via logMiss, XP + snapshot on finish (so cloud sync picks it up).
   - State: prog.meta.dictation {v,days,total,lastAt} — inside
     backups/snapshots/sync payload; merge/sanitize in backup code.
   - B1 sentences stay hidden until B1 is unlocked. */
var BANK=[
 /* A2 */
 ["a01","저는 아침에 커피를 마셔요.","I drink coffee in the morning.","아침에 = in the morning. -에 marks the time here."],
 ["a02","오늘 날씨가 정말 좋아요.","The weather is really nice today.","날씨가 좋아요 = the weather is good. 정말 = really."],
 ["a03","친구랑 영화를 봤어요.","I watched a movie with a friend.","-랑 = with (casual). 봤어요 is the past of 보다."],
 ["a04","버스가 조금 늦어요.","The bus is a little late.","조금 = a little. 늦어요 = is late."],
 ["a05","저는 한국어를 공부해요.","I study Korean.","한국어를: -를 marks the object you study."],
 ["a06","내일 비가 올 거예요.","It will rain tomorrow.","-(으)ㄹ 거예요 = will / probably. 비가 오다 = rain falls."],
 ["a07","이 책은 재미있어요.","This book is interesting.","이 책은: -은 sets the topic, this book."],
 ["a08","집에 일찍 가고 싶어요.","I want to go home early.","-고 싶어요 = want to. 일찍 = early."],
 ["a09","점심에 김밥을 먹었어요.","I ate kimbap for lunch.","먹었어요 is the past of 먹다. 점심에 = at lunch."],
 ["a10","역이 가까워요.","The station is close.","가까워요 = is close/near, from 가깝다."],
 ["a11","저는 물을 마시고 싶어요.","I want to drink water.","물을 마시다 = drink water. -고 싶어요 = want to."],
 ["a12","동생이 학교에 가요.","My younger sibling goes to school.","학교에 가요: -에 marks where you go to."],
 ["a13","오늘은 바빠요.","I am busy today.","오늘은: -은 adds a slight contrast, today at least."],
 ["a14","사진을 찍어도 돼요?","May I take a photo?","-아/어도 돼요? = may I…? 찍다 = take (a photo)."],
 ["a15","저는 자전거를 타요.","I ride a bicycle.","자전거를 타다 = ride a bicycle."],
 ["a16","어제 친구를 만났어요.","I met a friend yesterday.","만났어요 is the past of 만나다."],
 ["a17","이 음식은 매워요.","This food is spicy.","매워요 = is spicy, from 맵다."],
 ["a18","저는 매일 운동해요.","I exercise every day.","매일 = every day. 운동하다 = exercise."],
 ["a19","문이 열려 있어요.","The door is open.","-어/아 있어요 = a state that continues: open."],
 ["a20","저는 노래를 듣고 있어요.","I am listening to a song.","-고 있어요 = am doing now. 듣다 = listen."],
 ["a21","주말에 뭐 해요?","What do you do on the weekend?","주말에 = on the weekend. 뭐 = what."],
 ["a22","저는 서울에 살아요.","I live in Seoul.","살아요 = live. -에 marks where you live."],
 ["a23","커피 한 잔 주세요.","One cup of coffee, please.","한 잔 = one cup. 주세요 = please give me."],
 ["a24","저는 피곤해요.","I am tired.","피곤해요 = am tired. No object needed."],
 ["a25","내일 일찍 일어나요.","I get up early tomorrow.","일어나요 = get up. 일찍 = early."],
 ["a26","이 가방은 비싸요.","This bag is expensive.","비싸요 = is expensive."],
 ["a27","저는 한국 음식을 좋아해요.","I like Korean food.","좋아해요 takes an object: 음식을 좋아해요."],
 ["a28","지금 몇 시예요?","What time is it now?","몇 시예요? = what time is it?"],
 ["a29","저는 버스를 타고 가요.","I go by bus.","버스를 타고 가요 = go riding the bus, by bus."],
 ["a30","어제 비가 많이 왔어요.","It rained a lot yesterday.","많이 = a lot. 왔어요 is the past of 오다."],
 ["a31","저는 영화를 자주 봐요.","I often watch movies.","자주 = often. It sits before the verb."],
 ["a32","동생은 키가 커요.","My younger sibling is tall.","키가 크다 = be tall, literally height is big."],
 ["a33","저는 집에서 쉬어요.","I rest at home.","집에서: -에서 marks where the action happens."],
 ["a34","오늘 숙제가 많아요.","There is a lot of homework today.","많아요 = there is a lot. 숙제 = homework."],
 ["a35","저는 사과를 샀어요.","I bought apples.","샀어요 is the past of 사다, to buy."],
 ["a36","친구가 저한테 전화했어요.","A friend called me.","저한테 = to me. -한테 marks the person receiving."],
 ["a37","저는 천천히 말해요.","I speak slowly.","천천히 = slowly, an adverb before the verb."],
 ["a38","이 길은 조용해요.","This street is quiet.","조용해요 = is quiet."],
 ["a39","저는 내일 병원에 가요.","I go to the hospital tomorrow.","병원에 가요: -에 for the place you go to."],
 ["a40","밥을 다 먹었어요.","I ate all the rice.","다 = all/completely. 먹었어요 = ate."],
 ["a41","저는 음악을 들어요.","I listen to music.","들어요 is the present of 듣다; ㄷ changes to ㄹ."],
 ["a42","오늘 기분이 좋아요.","I feel good today.","기분이 좋아요 = feel good, mood is good."],
 ["a43","저는 우산을 가져왔어요.","I brought an umbrella.","가져왔어요 = brought, from 가져오다."],
 ["a44","시장에서 과일을 사요.","I buy fruit at the market.","시장에서: -에서 for where buying happens."],
 ["a45","저는 조금 졸려요.","I am a little sleepy.","졸려요 = am sleepy. 조금 softens it."],
 ["a46","내일은 쉬는 날이에요.","Tomorrow is a day off.","쉬는 날 = a resting day, a day off."],
 ["a47","저는 한국 드라마를 봐요.","I watch Korean dramas.","드라마를 봐요: -를 marks what you watch."],
 ["a48","길이 조금 막혀요.","The road is a bit congested.","막혀요 = is blocked/congested, traffic."],
 /* B1 — hidden until B1 unlock */
 ["b01","비가 와서 집에 있었어요.","Because it rained, I stayed home.","-아/어서 gives the reason: because it rained.","B1"],
 ["b02","시간이 있으면 같이 가요.","If you have time, let us go together.","-(으)면 = if. 같이 = together.","B1"],
 ["b03","열심히 공부했는데 어려웠어요.","I studied hard, but it was difficult.","-는데 sets background, then a contrast follows.","B1"],
 ["b04","친구를 만나려고 카페에 갔어요.","I went to a cafe to meet a friend.","-(으)려고 = in order to.","B1"],
 ["b05","밥을 먹으면서 얘기했어요.","We talked while eating.","-(으)면서 = while doing.","B1"],
 ["b06","한국에 가 본 적이 있어요.","I have been to Korea before.","-(으)ㄴ 적이 있어요 = have done before.","B1"],
 ["b07","늦을 것 같아서 택시를 탔어요.","I thought I would be late, so I took a taxi.","-(으)ㄹ 것 같아서 = thought it would…, so…","B1"],
 ["b08","그 영화는 생각보다 재미있었어요.","That movie was more fun than I thought.","생각보다 = than I thought.","B1"],
 ["b09","약속을 잊어버렸어요.","I completely forgot the appointment.","-아/어버렸어요 = ended up doing, often with regret.","B1"],
 ["b10","날씨가 추워졌어요.","The weather has become cold.","-아/어졌어요 = has become.","B1"],
 ["b11","혼자 가기 무서워요.","I am scared to go alone.","-기 무서워요 = scary to do.","B1"],
 ["b12","내일 시험이라서 긴장돼요.","I am nervous because there is a test tomorrow.","-(이)라서 = because it is…","B1"]
].map(function(r){return{id:r[0],ko:r[1],en:r[2],why:r[3],level:r[4]||"A2"}});
var DAILY_N=5;
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){
 return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function app(){return window.__ksbApp||{}}
function prog(){return app().prog||null}
function meta(){var a=app();return a.ensureMeta?a.ensureMeta():((prog()||{}).meta||{})}
function state(){
 var m=meta();
 if(!m.dictation||typeof m.dictation!=="object"||Array.isArray(m.dictation))
  m.dictation={v:1,days:{},total:{done:0,correct:0,attempts:0},lastAt:0};
 var d=m.dictation;
 if(!d.days||typeof d.days!=="object"||Array.isArray(d.days))d.days={};
 if(!d.total||typeof d.total!=="object"||Array.isArray(d.total))d.total={done:0,correct:0,attempts:0};
 var n=function(x){x=Math.floor(+x);return isFinite(x)&&x>0?Math.min(x,1000000):0};
 d.total={done:n(d.total.done),correct:n(d.total.correct),attempts:n(d.total.attempts)};
 d.lastAt=Math.max(0,Math.floor(+d.lastAt)||0);
 Object.keys(d.days).forEach(function(k){var v=d.days[k];
  if(!v||typeof v!=="object")delete d.days[k];
  else d.days[k]={correct:Math.min(n(v.total),n(v.correct)),total:n(v.total),
   at:Math.max(0,Math.floor(+v.at)||0)}});
 return d;
}
function save(){try{if(app().saveProg)app().saveProg()}catch(e){}}
function todayKey(){
 var d=window.__ksbNow?window.__ksbNow():new Date();
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+
  String(d.getDate()).padStart(2,"0");
}
function b1Open(){try{return !!(window.__ksbB1&&window.__ksbB1.unlocked())}catch(e){return false}}
function pool(){return BANK.filter(function(x){return x.level!=="B1"||b1Open()})}
function hashSeed(str){var h=2166136261;
 for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}
 return h>>>0}
function seededPick(dateKey){
 /* Decision: after B1 unlock the daily set is 4 A2 + 1 B1, seeded the
    same way on every unlocked device. A still-locked device gets the
    all-A2 set that day; once unlock syncs, sets match again. */
 var shuffle=function(list,seedText){var seed=hashSeed(seedText);
  var rnd=function(){seed=(seed+0x6D2B79F5)>>>0;var t=seed;
   t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);
   return((t^(t>>>14))>>>0)/4294967296};
  for(var i=list.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1));
   var tmp=list[i];list[i]=list[j];list[j]=tmp}
  return list};
 var a2=shuffle(BANK.filter(function(x){return x.level!=="B1"}),
  "dictation|"+dateKey);
 if(!b1Open())return a2.slice(0,DAILY_N);
 var b1=shuffle(BANK.filter(function(x){return x.level==="B1"}),
  "dictation-b1|"+dateKey);
 return a2.slice(0,DAILY_N-1).concat(b1.slice(0,1));
}
function norm(s){return String(s||"").replace(/[\s.,?!…~]/g,"")}
function audioHas(ko){
 try{return !!(window.KoreanAudio&&window.KoreanAudio.has&&
  window.KoreanAudio.has(ko.replace(/[.?]$/,"")))}catch(e){return false}
}
function play(ko,rate){
 var myRun=run,item=run&&run.items[run.i];if(item){item.audioError=null;item.retryMsg=null}
 var live=function(){return run===myRun&&item&&run.items[run.i]===item&&!item.done};
 try{
  if(!window.KoreanAudio)throw new Error("no audio");
  window.KoreanAudio.playText(ko.replace(/[.?]$/,""),rate,{
   onEnd:function(){if(run===myRun&&item&&run.items[run.i]===item){
     item.plays++;item.audioUnavailable=false;item.audioError=null;item.retryMsg=null;render()}},
   onMissing:function(){if(run===myRun&&item&&run.items[run.i]===item){
     item.audioUnavailable=true;item.audioError=null;render()}},
   onError:function(e){if(run===myRun&&item&&run.items[run.i]===item){item.audioError=
    "Audio failed to play ("+String((e&&e.message)||e||"error")+
    "). This one will not count — tap Play to retry.";render()}}});
 }catch(e){if(live()){item.audioUnavailable=true;render()}}
}
function autoplay(item){
 /* never burn Gemini quota automatically in Supertonic mode */
 try{
  var ka=window.KoreanAudio;if(!ka||!item||item.audioUnavailable)return;
  var cached=ka.isCached&&ka.isCached(item.bank.ko.replace(/[.?]$/,""));
  var engine=ka.getEngine?ka.getEngine():"supertonic";
  if(!cached&&!(ka.supertonicReady&&ka.supertonicReady())){
   item.retryMsg=ka.has&&ka.has(item.bank.ko.replace(/[.?]$/,""))
    ?"Tap Play to hear it."
    :"No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice. This one will not count.";
   if(!ka.has||!ka.has(item.bank.ko.replace(/[.?]$/,"")))item.audioUnavailable=true;
   render();return}
 }catch(e){return}
 play(item.bank.ko,0.9);
}
function recheckAudio(){
 if(!run||run.finished)return;
 var changed=false;
 run.items.forEach(function(it){
  if(!it.done&&it.audioUnavailable&&audioHas(it.bank.ko)){
   it.audioUnavailable=false;it.audioError=null;changed=true}});
 if(changed)render();
}
var run=null,composer=null;
function start(kind){
 try{if(window.KoreanAudio)window.KoreanAudio.stop()}catch(e){}
 var items;
 if(kind==="daily")items=seededPick(todayKey());
 else{
  var list=pool().slice();
  for(var i=list.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));
   var t=list[i];list[i]=list[j];list[j]=t}
  items=list.slice(0,DAILY_N);
 }
 run={kind:kind,date:todayKey(),i:0,correct:0,xp:0,finished:false,
  items:items.map(function(x){return{bank:x,attempts:0,hint:0,done:false,
   ok:null,typed:"",audioUnavailable:!audioHas(x.ko),plays:0}})};
 if(app().makeComposer){composer=app().makeComposer()}
 render();
 var first=run.items[0];
 autoplay(first);
}
function recordAnswer(ok){
 var p=prog();if(!p)return;
 if(!Array.isArray(p.hist))p.hist=[];
 p.hist.push([Date.now(),"skill:dictation",ok?1:0]);
 if(p.hist.length>1500)p.hist.splice(0,p.hist.length-1500);
 if(!p.quiz||typeof p.quiz!=="object")p.quiz={};
 var q=p.quiz["skill:dictation"]||(p.quiz["skill:dictation"]=[0,0]);
 q[1]++;if(ok)q[0]++;
 try{if(app().noteAnswerDay)app().noteAnswerDay()}catch(e){}
}
function finishItem(ok,typed){
 var item=run.items[run.i],x=item.bank;
 if(!item||item.done)return;
 item.done=true;item.ok=ok;item.typed=typed;
 if(item.audioUnavailable||item.audioError){render();return} /* never counts wrong */
 if(ok)run.correct++;
 recordAnswer(ok);
 try{if(window.logMiss)window.logMiss({type:"dictation",feat:"skill:dictation",
  ko:x.ko,en:x.en,wrong:ok?"":typed,note:x.why},ok)}catch(e){}
 var base=ok?(item.attempts<=1&&item.hint===0?8:5):2;
 var got=0;
 try{got=app().awardXP?app().awardXP(base,null,{mode:"dictation",
  kind:"production",feat:"skill:dictation",correct:ok}):0}catch(e){}
 run.xp+=got||0;
 var d=state();d.total.attempts++;if(ok)d.total.correct++;d.lastAt=Date.now();
 save();render();
}
function finishRun(){
 if(!run||run.finished)return;
 run.finished=true;
 run.counted=run.items.filter(function(i){return !i.audioUnavailable&&!i.audioError}).length;
 var d=state(),firstToday=false;
 if(run.kind==="daily"&&run.counted>0){
  var prev=d.days[run.date];
  firstToday=!prev;
  d.days[run.date]={correct:Math.max(prev?prev.correct||0:0,run.correct),
   total:run.counted,at:Date.now()};
  var keys=Object.keys(d.days).sort();
  while(keys.length>400){delete d.days[keys.shift()]}
 }
 if(run.counted>0){d.total.done++;try{if(app().touchStreak)app().touchStreak()}catch(e){}}
 d.lastAt=Date.now();save();
 if(firstToday){
  try{run.xp+=app().awardXP?app().awardXP(10,null,{mode:"dictation",
   kind:"completion",round:true,correct:run.correct===run.items.length}):0}catch(e){}
 }
 save();
 if(window.autoSnap)try{window.autoSnap("After Dictation · "+run.date)}catch(e){}
 render();paintHome();
}
function check(){
 var item=run.items[run.i];if(!item||item.done)return;
 var typed=composer?composer.value.trim():"";
 if(!typed){item.retryMsg="Type what you heard first.";render();var o=$("dictOut");if(o)o.focus({preventScroll:true});return}
 var gv=null;
 try{gv=app().micGrade?app().micGrade(composer,typed,[item.bank.ko]):null}catch(e){}
 if(gv&&gv.verdict==="close"&&app().micCloseProtect&&app().micCloseProtect(composer)){
  item.retryMsg="Close — the mic may have misheard. Edit it or say it again; that try did not count.";
  render();return;
 }
 item.attempts++;item.retryMsg=null;
 var diff=null;
 try{diff=app().speakingDiff?app().speakingDiff(typed,[item.bank.ko]):null}catch(e){}
 /* typed dictation: exact spelling (spacing/punctuation aside);
    mic answers may use natural spoken variants */
 var ok=gv?gv.verdict==="correct":norm(typed)===norm(item.bank.ko);
 if(ok||item.attempts>=2){finishItem(ok,typed);return}
 /* gentle: one more try with a hint, nothing saved yet */
 item.hint=Math.max(item.hint,1);
 item.retryMsg=(diff&&diff.verdict==="close")
  ?"Close — check the spelling or ending. One more try."
  :"Not quite — listen again, one more try.";
 render();
}
function showAnswer(){
 var item=run.items[run.i];if(!item||item.done)return;
 item.attempts=Math.max(item.attempts,1);
 finishItem(false,composer?composer.value.trim():"");
}
var lastAdvance=0;
function next(){
 try{if(window.KoreanAudio)window.KoreanAudio.stop()}catch(e){}
 var now=Date.now();if(now-lastAdvance<400)return;lastAdvance=now;
 if(!run||run.finished)return;
 if(run.i>=run.items.length-1){finishRun();return}
 run.i++;
 if(composer)composer.reset();
 render();
 var item=run.items[run.i];
 autoplay(item);
}
function hintHTML(item){
 if(item.hint>=2)return '<p class="hint">Hint: '+esc(item.bank.en)+
  ' · starts with <span lang="ko">'+esc(item.bank.ko.split(" ")[0])+"</span></p>";
 if(item.hint===1)return '<p class="hint">Hint: '+esc(item.bank.en)+"</p>";
 return "";
}
function render(){
 var box=$("dictBox");if(!box)return;
 if(!run){
  var d=state(),today=d.days[todayKey()];
  box.innerHTML='<div class="qcard"><p class="qprompt">Listen and type what you hear. '+
   DAILY_N+' short sentences, about 3 minutes. Missed days just pass — no debt.</p>'+
   (today?'<p class="hint">Done today: '+today.correct+"/"+today.total+
    ". You can run it again or practice more.</p>":"")+
   '<div class="actions"><button class="btn primary" id="dictStart" type="button">'+
   (today?"Run today's again":"Start today's dictation")+'</button>'+
   '<button class="btn" id="dictMore" type="button">Practice more</button></div></div>';
  $("dictStart").onclick=function(){start("daily")};
  $("dictMore").onclick=function(){start("extra")};
  return;
 }
 if(run.finished){
  box.innerHTML='<div class="qcard"><p class="rvlab">'+
   (run.kind==="daily"?"Today's dictation done":"Dictation done")+'</p>'+
   (run.counted===0
    ?'<p class="rvbig">Not counted</p><p class="hint">No Korean voice was available, so today is not marked done. Download the Supertonic voice in Settings → Sound & motion → Download voice, then run it again.</p>'
    :'<p class="rvbig">'+run.correct+" / "+run.counted+" correct</p>"+
     '<p class="hint">'+(run.xp?"+"+run.xp+" XP · ":"")+
     "Anything you missed is in Mistakes and will come back.</p>")+
   '<div class="actions">'+(run.kind==="daily"
    ?'<button class="btn primary" id="dictAgainToday" type="button">Run today\'s again</button>':"")+
   '<button class="btn'+(run.kind==="daily"?"":" primary")+'" id="dictMore2" type="button">Practice more</button>'+
   '<button class="btn" id="dictHome" type="button">Back to Home</button></div></div>';
  var againToday=$("dictAgainToday");
  if(againToday){againToday.onclick=function(){start("daily")};
   if(run.counted===0)againToday.focus({preventScroll:true})}
  $("dictMore2").onclick=function(){start("extra")};
  $("dictHome").onclick=function(){run=null;render();
   try{if(app().showScreen)app().showScreen("home")}catch(e){}};
  return;
 }
 var item=run.items[run.i],x=item.bank;
 var words=x.ko.replace(/[.?]$/,"").split(/\s+/).length;
 var h='<div class="qcard"><div class="dict-meta">'+
  '<span class="rvlab">Dictation '+(run.i+1)+" of "+run.items.length+"</span>"+
  '<span class="meter dict-progress" aria-hidden="true"><i style="width:'+
  Math.round((run.i+(item.done?1:0))/run.items.length*100)+'%"></i></span>'+
  '<span class="dict-words">'+words+" words</span></div>"+
  '<p class="qprompt">Listen, then type what you heard.</p>'+
  '<div class="actions"><button class="btn speak" id="dictPlay" type="button">▶ Play</button>'+
  '<button class="btn" id="dictSlow" type="button">Slow replay</button>'+
  (item.done?"":'<button class="btn ghost" id="dictHint" type="button">Hint</button>')+
  "</div>";
 if(item.audioUnavailable&&!item.done)
  h+='<div class="fb bad dict-fb"><p>No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice, '+
   "so this one will not count. Or add a Gemini key in Settings, "+
   "or use the hint and type from the English.</p></div>";
 if(item.audioError&&!item.done)
  h+='<div class="fb bad dict-fb" data-dict-feedback="1"><p>'+esc(item.audioError)+"</p></div>";
 if(item.retryMsg&&!item.done)
  h+='<div class="fb bad dict-fb" data-dict-feedback="1"><p>'+esc(item.retryMsg)+"</p></div>";
 if(!item.done)h+=hintHTML(item);
 if(item.done){
  h+='<div class="fb'+(item.ok?"":" bad")+' dict-fb" data-dict-feedback="1">'+
   '<p class="fbh">'+(item.ok?"✓ 맞아요! That's it.":"✗ Not quite.")+"</p>"+
   (item.typed&&!item.ok?'<p class="hint">You typed: <span lang="ko">'+
    esc(item.typed)+"</span></p>":"")+
   '<p class="rvbig" lang="ko">'+esc(x.ko)+"</p>"+
   "<p>"+esc(x.en)+'</p><p class="dict-why">'+esc(x.why)+"</p>"+
   '<div class="actions"><button class="btn sm" id="dictAgain" type="button">Hear it again</button>'+
   '<button class="btn primary" id="dictNext" type="button">'+
   (run.i>=run.items.length-1?"Finish":"Next")+"</button></div></div>";
 }else{
  h+='<div class="typebox"><div class="typeout" id="dictOut" lang="ko" tabindex="0" '+
   'aria-label="Your Korean typing. Use the keyboard below or your physical keyboard.">'+
   (composer&&app().typeOutHTML?app().typeOutHTML(composer):"")+"</div></div>"+
   '<p class="hint">No Korean keyboard needed — tap the keys, or type on your '+
   "English keyboard like a Korean 2-set keyboard.</p>"+
   '<div class="actions" style="justify-content:center">'+
   '<button class="btn primary" id="dictCheck" type="button">Check</button>'+
   '<button class="btn ghost" id="dictShow" type="button">Show answer</button></div>'+
   (app().hangulKeyboardHTML?app().hangulKeyboardHTML("dictKb"):"");
 }
 box.innerHTML=h+"</div>";
 $("dictPlay").onclick=function(){play(x.ko,0.9)};
 $("dictSlow").onclick=function(){play(x.ko,0.55)};
 var hint=$("dictHint");
 if(hint)hint.onclick=function(){item.hint=Math.min(2,item.hint+1);render()};
 var again=$("dictAgain");
 if(again)again.onclick=function(){play(x.ko,0.9)};
 var nx=$("dictNext");
 if(nx){nx.onclick=next;nx.focus({preventScroll:true})}
 var chk=$("dictCheck");if(chk)chk.onclick=check;
 if(!item.done){var _o=$("dictOut");if(_o)_o.focus({preventScroll:true})}
 var show=$("dictShow");if(show)show.onclick=showAnswer;
 if(!item.done&&composer&&app().wireKeyboard){
  app().wireKeyboard("dictKb",composer,function(){
   var o=$("dictOut");if(o)o.innerHTML=app().typeOutHTML(composer)});
  var out=$("dictOut");
  if(out)out.addEventListener("keydown",function(e){
   if(e.key==="Backspace"){e.preventDefault();composer.backspace()}
   else if(e.key===" "){e.preventDefault();composer.space()}
   else if(e.key==="Enter"){e.preventDefault();check();return}
   else if(app().QWERTY&&app().QWERTY[e.key]){
    e.preventDefault();composer.input(app().QWERTY[e.key])}
   else return;
   out.innerHTML=app().typeOutHTML(composer);
  });
 }
}
function paintHome(){
 var grid=$("dashGrid");if(!grid)return;
 var card=$("dictHomeCard");
 if(!card){
  card=document.createElement("div");
  card.className="card";card.id="dictHomeCard";
  grid.appendChild(card);
 }
 var today=state().days[todayKey()];
 var html='<span class="eyebrow">Dictation · ~3 min</span><h2>Daily dictation</h2>'+
  '<div class="dict-home-row"><p>'+(today
   ?"Done today: "+today.correct+"/"+today.total+" correct. Nice and short."
   :DAILY_N+" short sentences. Listen, type what you hear. No debt if you skip a day.")+
  '</p><button class="btn" id="dictHomeBtn" type="button">'+
  (today?"Practice more":"Start")+"</button></div>";
 var sig=today?("done:"+today.correct+"/"+today.total):"todo";
 if(card.dataset.dictSig!==sig){card.dataset.dictSig=sig;card.innerHTML=html;}
 var btn=$("dictHomeBtn");
 if(btn&&!btn.__dictWired){btn.__dictWired=true;
  btn.onclick=function(){
   try{if(app().showScreen)app().showScreen("practice")}catch(e){}
   var tab=document.querySelector('[data-tab="dictation"]');
   if(tab)tab.click();
   if(run&&!run.finished)render();
   else start(state().days[todayKey()]?"extra":"daily");
  };}
 /* order owner seats it after the schedule card */
}
function init(){
 render();paintHome();
 var pane=$("pane-dictation");
 if(pane&&window.MutationObserver)
  new MutationObserver(function(){if(!pane.hidden)render()})
   .observe(pane,{attributes:true,attributeFilter:["hidden"]});
 window.addEventListener("ksb-voices-changed",recheckAudio);
 /* switchTab/showScreen stop audio on leave; stopping here would kill
    the next tab autoplay (this handler runs after the tab handler). */
 document.addEventListener("visibilitychange",function(){
  if(document.hidden){try{if(window.KoreanAudio)window.KoreanAudio.stop()}catch(e){}}
  if(!document.hidden){paintHome();if(run&&run.date!==todayKey()&&!run.finished){
   /* new day while open: keep the run, daily set refreshes next start */}}});
}
window.__ksbDictation={start:start,render:render,paintHome:paintHome,
 daily:function(){return seededPick(todayKey())},pool:pool,state:state,
 bank:BANK,get run(){return run}};
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Plus studio (2026-12-27): mobile one-tap today queue, speak/type
   before reveal, 60s shadowing, weekday streak, capture inbox;
   desktop drama line saver, writing correction diff, grammar
   workspace, reading coverage, weekly review.
   State: prog.meta.plus (backup/snapshot/cloud-sync carry it).
   B1 content hidden until unlock; schedule launches go through
   real controls so strict weekday gating is inherited. */
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
 return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function app(){return window.__ksbApp||{}}
function prog(){return app().prog||{meta:{},hist:[],miss:[],time:{days:{}}}}
function meta(){var a=app();if(a.ensureMeta)try{a.ensureMeta()}catch(e){}
 var p=prog();if(!p.meta)p.meta={};return p.meta}
function save(){try{if(app().saveProg)app().saveProg()}catch(e){}}
function snap(label){try{if(window.autoSnap)window.autoSnap(label)}catch(e){}}
function toast(m){try{if(window.toast)window.toast(m)}catch(e){}}
function b1(){try{return !!(window.__ksbB1&&window.__ksbB1.unlocked())}catch(e){return false}}
function todayKey(d){d=d||(window.__ksbNow?window.__ksbNow():new Date());
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+
 String(d.getDate()).padStart(2,"0")}
function addDays(key,n){var d=new Date(key+"T12:00:00");d.setDate(d.getDate()+n);return todayKey(d)}
function uid(){return "op-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8)}
function normKo(s){return String(s||"").replace(/[\s.!?。…]+/g,"")}
function speak(ko,rate,opts){try{if(window.KoreanAudio)
 return window.KoreanAudio.playText(String(ko||"").replace(/[.!?]+$/,""),rate==null?0.9:rate,opts||{})}catch(e){}
 return Promise.resolve({ok:false})}
function stopAudio(){try{if(window.KoreanAudio)window.KoreanAudio.stop()}catch(e){}
 try{if(app().micStopAll)app().micStopAll()}catch(e){}}

var CAPS={attempts:500,captures:200,writing:100,shadow:365,grammar:100,reading:100};
function cleanStr(s,n){return String(s==null?"":s).slice(0,n||300)}
function sanitize(m){
 if(!m||typeof m!=="object")return;
 var p=m.plus;
 if(!p||typeof p!=="object"||Array.isArray(p)){if(p)delete m.plus;return}
 var out={v:1,attempts:[],shadow:[],captures:[],writing:[],grammar:[],reading:[],
  reviews:{},queue:null,weekdayBest:0,lastAt:0};
 function arr(k,fn){var a=Array.isArray(p[k])?p[k]:[];
  out[k]=a.filter(function(x){return x&&typeof x==="object"}).slice(-CAPS[k]).map(fn)
   .filter(Boolean)}
 arr("attempts",function(x){return{itemId:cleanStr(x.itemId,160),ts:+x.ts||0,
  input:["speak","type","gaveup"].indexOf(x.input)>=0?x.input:"type",
  rating:["got","close","missed"].indexOf(x.rating)>=0?x.rating:"missed"}});
 arr("shadow",function(x){return{date:/^\d{4}-\d{2}-\d{2}$/.test(x.date)?x.date:todayKey(),
  ko:cleanStr(x.ko,200),reps:Math.max(0,Math.min(999,Math.floor(+x.reps)||0)),
  seconds:Math.max(0,Math.min(3600,Math.floor(+x.seconds)||0)),ts:+x.ts||0}});
 arr("captures",function(x){if(!cleanStr(x.ko,300).trim())return null;
  return{id:/^[A-Za-z0-9_-]{1,60}$/.test(cleanStr(x.id,60))?cleanStr(x.id,60):uid(),
   ko:cleanStr(x.ko,300),en:cleanStr(x.en,300),
   note:cleanStr(x.note,200),title:cleanStr(x.title,120),ep:cleanStr(x.ep,60),
   at:cleanStr(x.at,30),source:x.source==="drama"?"drama":(x.source==="reading"?"reading":"heard"),
   status:["inbox","learning","saved"].indexOf(x.status)>=0?x.status:"inbox",
   ts:+x.ts||0}});
 arr("writing",function(x){return{ts:+x.ts||0,original:cleanStr(x.original,1200),
  final:cleanStr(x.final,1200),notes:(Array.isArray(x.notes)?x.notes:[]).slice(0,12)
   .map(function(n){return cleanStr(n,300)})}});
 arr("grammar",function(x){return{patternId:cleanStr(x.patternId,60),ts:+x.ts||0,
  sentences:(Array.isArray(x.sentences)?x.sentences:[]).slice(0,6)
   .map(function(s){return cleanStr(s,200)}),done:!!x.done}});
 arr("reading",function(x){return{storyId:cleanStr(x.storyId,80),ts:+x.ts||0,
  coverage:Math.max(0,Math.min(100,Math.round(+x.coverage)||0)),
  unknown:(Array.isArray(x.unknown)?x.unknown:[]).slice(0,60)
   .map(function(s){return cleanStr(s,60)})}});
 if(p.reviews&&typeof p.reviews==="object"&&!Array.isArray(p.reviews))
  Object.keys(p.reviews).slice(-60).forEach(function(k){
   if(/^\d{4}-W\d{2}$/.test(k)&&p.reviews[k]&&typeof p.reviews[k]==="object")
    out.reviews[k]={focus:cleanStr(p.reviews[k].focus,30),ts:+p.reviews[k].ts||0}});
 if(p.queue&&typeof p.queue==="object"&&/^\d{4}-\d{2}-\d{2}$/.test(p.queue.date||"")){
  var steps={};var src=p.queue.steps&&typeof p.queue.steps==="object"?p.queue.steps:{};
  Object.keys(src).slice(0,20).forEach(function(k){
   if(["done","skipped","todo"].indexOf(src[k])>=0)steps[cleanStr(k,60)]=src[k]});
  out.queue={date:p.queue.date,steps:steps,finishedAt:+p.queue.finishedAt||0}}
 out.weekdayBest=Math.max(0,Math.min(10000,Math.floor(+p.weekdayBest)||0));
 out.lastAt=Math.max(0,Math.floor(+p.lastAt)||0);
 m.plus=out;
}
function mergePlus(ma,mb){
 var a=ma&&ma.plus,b=mb&&mb.plus;
 if(!a&&!b)return undefined;
 var wrap={plus:JSON.parse(JSON.stringify(a||{}))};sanitize(wrap);a=wrap.plus;
 wrap={plus:JSON.parse(JSON.stringify(b||{}))};sanitize(wrap);b=wrap.plus;
 function union(k,keyFn){var seen={},out=[];
  (b[k]||[]).concat(a[k]||[]).forEach(function(x){var key=keyFn(x);
   if(!seen[key]){seen[key]=1;out.push(x)}});
  return out.sort(function(x,y){return(x.ts||0)-(y.ts||0)}).slice(-CAPS[k])}
 var capById=new Map();
 (b.captures||[]).concat(a.captures||[]).forEach(function(c){
  var key=normKo(c.ko)||c.id,cur=capById.get(key),rank={inbox:0,learning:1,saved:2};
  if(!cur){capById.set(key,Object.assign({},c));return}
  if(c.id<cur.id)cur.id=c.id; /* deterministic, commutative */
  if(rank[c.status]>rank[cur.status])cur.status=c.status;
  ["en","note","title","ep","at"].forEach(function(f){
   if(!cur[f]&&c[f])cur[f]=c[f]});
  cur.ts=Math.max(cur.ts||0,c.ts||0)});
 var out={v:1,
  attempts:union("attempts",function(x){return x.ts+"|"+x.itemId+"|"+x.rating}),
  shadow:union("shadow",function(x){return x.ts+"|"+x.ko}),
  captures:Array.from(capById.values())
   .sort(function(x,y){return(x.ts||0)-(y.ts||0)}).slice(-CAPS.captures),
  writing:union("writing",function(x){return x.ts+"|"+x.original}),
  grammar:union("grammar",function(x){return x.ts+"|"+x.patternId}),
  reading:union("reading",function(x){return x.ts+"|"+x.storyId}),
  reviews:Object.assign({},b.reviews,a.reviews),
  queue:(function(){if(!a.queue)return b.queue;if(!b.queue)return a.queue;
   if(a.queue.date!==b.queue.date)return a.queue.date>b.queue.date?a.queue:b.queue;
   var rank={todo:0,skipped:1,done:2},steps={};
   [b.queue.steps||{},a.queue.steps||{}].forEach(function(src){
    Object.keys(src).forEach(function(k){
     if(!steps[k]||rank[src[k]]>rank[steps[k]])steps[k]=src[k]});});
   return{date:a.queue.date,steps:steps,
    finishedAt:Math.max(a.queue.finishedAt||0,b.queue.finishedAt||0)}})(),
  weekdayBest:Math.max(a.weekdayBest||0,b.weekdayBest||0),
  lastAt:Math.max(a.lastAt||0,b.lastAt||0)};
 return out;
}
window.__ksbPlusSanitize=sanitize;
window.__ksbPlusMerge=mergePlus;
function state(){var m=meta();
 if(!m.plus||typeof m.plus!=="object"||!Array.isArray(m.plus.captures)
  ||!Array.isArray(m.plus.writing)||!Array.isArray(m.plus.attempts)){
  if(!m.plus||typeof m.plus!=="object")m.plus={v:1};sanitize(m)}
 return m.plus}
function touch(){state().lastAt=Date.now()}

/* ---------- pools ---------- */
function pool(){
 var seen={},out=[];
 function add(ko,en,src){ko=String(ko||"").trim();
  en=String(en||"").trim()||"Say it in Korean";
  if(!ko)return;var k=normKo(ko);if(seen[k])return;seen[k]=1;
  out.push({id:src+":"+k,ko:ko,en:en,src:src})}
 state().captures.forEach(function(c){if(c.status==="learning")add(c.ko,c.en,"capture")});
 (app().saved||[]).forEach(function(s){add(s.ko,s.en,"saved")});
 try{var abg=meta().abg;((abg&&abg.diary)||[]).slice(-10).forEach(function(d){
  (d.items||[]).forEach(function(it){add(it.ko,it.en,"diary")})})}catch(e){}
 try{if(window.__ksbDictation)window.__ksbDictation.pool()
  .forEach(function(x){add(x.ko,x.en,"dictation")})}catch(e){}
 return out;
}
function pick(n,seedText){
 var p=pool().slice();if(!p.length)return[];
 var seed=0,s=String(seedText||todayKey());
 for(var i=0;i<s.length;i++)seed=(seed*31+s.charCodeAt(i))>>>0;
 function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 for(var j=p.length-1;j>0;j--){var k=Math.floor(rnd()*(j+1));
  var t=p[j];p[j]=p[k];p[k]=t}
 return p.slice(0,Math.min(n,p.length));
}

/* ---------- weekday streak ---------- */
function activeDays(){
 var days={},p=prog();
 Object.keys((p.time&&p.time.days)||{}).forEach(function(k){
  if(p.time.days[k]>=60000)days[k]=1}); /* >=1 active minute, not app-open */
 (p.hist||[]).forEach(function(h){if(h&&h[0])days[todayKey(new Date(h[0]))]=1});
 var dc=meta().dictation;Object.keys((dc&&dc.days)||{}).forEach(function(k){
  if(dc.days[k]&&dc.days[k].total>0)days[k]=1});
 state().shadow.forEach(function(x){if(x.reps>0)days[x.date]=1});
 var q=state().queue;
 if(q&&q.finishedAt)days[q.date]=1;
 /* today counts only when done, not on app-open/partial work */
 var tk=todayKey(),sch=window.__ksbSchedule,todayDone=false;
 try{
  if(sch&&!sch.free()){var req=sch.requiredToday();
   todayDone=req.length>0&&req.every(function(m){return sch.doneToday(m)})}
  else todayDone=!!(q&&q.finishedAt&&q.date===tk)||!!(dc&&dc.days&&dc.days[tk]&&dc.days[tk].done);
 }catch(e){}
 if(!todayDone)delete days[tk];
 return days;
}
function weekdayStreak(){
 var days=activeDays(),today=todayKey();
 function isWeekday(k){var d=new Date(k+"T12:00:00").getDay();return d>=1&&d<=5}
 var cur=0,k=today;
 if(isWeekday(k)&&!days[k])k=addDays(k,-1); /* today not done yet: not broken */
 var guard=0;
 while(guard++<800){if(isWeekday(k)){if(days[k])cur++;else break}k=addDays(k,-1)}
 var best=cur,run=0,keys=Object.keys(days).sort();
 if(keys.length){var start=keys[0],end=today,kk=start;guard=0;
  while(kk<=end&&guard++<3000){if(isWeekday(kk)){
    if(days[kk]){run++;if(run>best)best=run}else run=0}kk=addDays(kk,1)}}
 var st=state();if(best>st.weekdayBest){st.weekdayBest=best}
 /* Mon-Fri pills for this week */
 var dow=new Date(today+"T12:00:00").getDay();
 var monday=addDays(today,-((dow+6)%7)),pills=[];
 ["Mon","Tue","Wed","Thu","Fri"].forEach(function(label,i){
  var dk=addDays(monday,i);pills.push({label:label,date:dk,on:!!days[dk],
   future:dk>today,pending:dk===today&&!days[dk]})});
 var weekendBonus=!!(days[addDays(monday,5)]||days[addDays(monday,6)]);
 return{cur:cur,best:Math.max(best,st.weekdayBest||0),pills:pills,
  weekendBonus:weekendBonus};
}

/* ---------- overlay shell ---------- */
var TABS=[["today","Today queue"],["produce","Produce"],["shadow","Shadow 60s"],
 ["capture","Capture"],["drama","Drama lines"],["write","Writing diff"],
 ["grammar","Grammar"],["reading","Reading"],["week","Weekly review"]];
var curTab="today",overlay=null,opener=null,drafts={};
function ensureOverlay(){
 if(overlay&&document.body.contains(overlay))return overlay;
 overlay=document.createElement("div");overlay.id="opOverlay";overlay.hidden=true;
 overlay.innerHTML='<div class="op-sheet" role="dialog" aria-modal="true" aria-label="Studio">'
  +'<div class="op-head"><h2>Studio</h2>'
  +'<span class="op-muted">queue · produce · shadow · capture · drama · writing</span>'
  +'<button class="btn" id="opClose" aria-label="Close studio">Close</button></div>'
  +'<div class="op-tabs" role="tablist">'+TABS.map(function(t){
    return '<button class="op-tab" role="tab" data-op-tab="'+t[0]+'">'+t[1]+"</button>"
   }).join("")+'</div><div class="op-body" id="opBody"></div></div>';
 document.body.appendChild(overlay);
 overlay.addEventListener("click",function(e){
  if(e.target===overlay)close();
  var t=e.target.closest?e.target.closest("[data-op-tab]"):null;
  if(t)open(t.dataset.opTab);
 });
 $("opClose").onclick=close;
 document.addEventListener("keydown",function(e){
  if(!overlay||overlay.hidden)return;
  if(e.key==="Escape"){close();return}
  if(e.key==="Tab"){
   var f=Array.prototype.filter.call(
    overlay.querySelectorAll("button,input,textarea,[tabindex]"),
    function(el){return !el.disabled&&el.offsetParent!==null});
   if(!f.length)return;
   var first=f[0],last=f[f.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
  var tab=e.target.closest?e.target.closest("[data-op-tab]"):null;
  if(tab&&["ArrowRight","ArrowLeft","Home","End"].indexOf(e.key)>=0){
   e.preventDefault();
   var tabs=Array.prototype.slice.call(overlay.querySelectorAll("[data-op-tab]"));
   var i=tabs.indexOf(tab),j=e.key==="Home"?0:e.key==="End"?tabs.length-1:
    (i+(e.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
   open(tabs[j].dataset.opTab);
   var nt=overlay.querySelector('[data-op-tab="'+tabs[j].dataset.opTab+'"]');
   if(nt)nt.focus({preventScroll:true});
  }});
 return overlay;
}
function open(tab){
 ensureOverlay();
 if(overlay.hidden){opener=document.activeElement;
  document.body.classList.add("op-open")}
 overlay.hidden=false;curTab=tab||curTab;
 Array.prototype.forEach.call(overlay.querySelectorAll("[data-op-tab]"),function(b){
  var on=b.dataset.opTab===curTab;
  b.setAttribute("aria-selected",on?"true":"false");
  b.tabIndex=on?0:-1});
 stopAudio();stopShadowTimer();
 ({today:renderToday,produce:renderProduce,shadow:renderShadow,
   capture:renderCapture,drama:renderDrama,write:renderWrite,
   grammar:renderGrammar,reading:renderReading,week:renderWeek}[curTab]||renderToday)();
 var body=$("opBody");if(body)body.scrollTop=0;
}
function close(){stopAudio();stopShadowTimer();
 if(overlay)overlay.hidden=true;
 document.body.classList.remove("op-open");
 if(opener&&opener.isConnected)opener.focus({preventScroll:true});
 opener=null;paintHome()}
function body(html){var b=$("opBody");if(!b)return b;
 /* Preserve form drafts + focus across rerenders. */
 Array.prototype.forEach.call(b.querySelectorAll("input,textarea"),function(el){
  if(el.id)drafts[el.id]=el.value});
 var ae=document.activeElement,focusId=ae&&b.contains(ae)?ae.id:null;
 b.innerHTML=html;
 Array.prototype.forEach.call(b.querySelectorAll("input,textarea"),function(el){
  if(el.id&&drafts[el.id]!=null&&el.value!==drafts[el.id])el.value=drafts[el.id];
  el.addEventListener("input",function(){if(el.id)drafts[el.id]=el.value})});
 if(focusId){var nf=$(focusId);
  if(nf&&document.activeElement!==nf)nf.focus({preventScroll:true})}
 return b}
function btn(id,label,cls){return '<button class="btn '+(cls||"")+'" id="'+id+'">'+label+"</button>"}

/* ---------- 1. today queue ---------- */
var MODE_LABEL={course:"Course lesson",clause:"Clause Combiner",longform:"Long-form 과제",
 diary:"일기 Diary",story:"Story Chain",speak:"Speak / shadow",assignments:"과제",
 modifier:"Noun-Modifier",predict:"Predict particles",game:"Game",mistakes:"Mistakes"};
function queueSteps(){
 var steps=[],sched=window.__ksbSchedule;
 var required=[];try{required=sched?sched.requiredToday():[]}catch(e){}
 required.forEach(function(mode){
  var done=false;try{done=sched.doneToday(mode)}catch(e){}
  var _cnt=0,_need=0;try{var _d=sched.state().days[todayKey()]||{};
    _cnt=Math.max((_d.counts&&_d.counts[mode])||0,
      !(_d.credited&&_d.credited[mode])?((_d.partialBase&&_d.partialBase[mode])||0):0);
    _need=(sched.MODES&&sched.MODES[mode]&&sched.MODES[mode].count)||0}catch(e){}
  steps.push({id:"mode:"+mode,kind:"mode",mode:mode,partial:_need?{count:Math.min(_cnt,_need),need:_need}:null,
    label:MODE_LABEL[mode]||mode,detail:_need&&_cnt>0&&!done?(_cnt+"/"+_need+" done, "+Math.max(0,_need-_cnt)+" left"):"Today's scheduled work",done:done})});
 var prodN=Math.min(5,pool().length);
 steps.push({id:"produce",kind:"tab",tab:"produce",
  label:"Produce "+Math.max(1,prodN)+" sentence"+(prodN===1?"":"s"),
  detail:prodN?"Speak or type before you reveal":"Save or capture a phrase first"});
 steps.push({id:"shadow",kind:"tab",tab:"shadow",label:"Shadow 60 seconds",
  detail:"One line, out loud, on loop",
   done:state().shadow.some(function(x){return x.date===todayKey()&&x.reps>0})});
 var dc=meta().dictation,doneDict=!!(dc&&dc.days&&dc.days[todayKey()]);
 steps.push({id:"dictation",kind:"mode",mode:"dictation",label:"Daily dictation",
  detail:"5 short sentences",done:doneDict});
 var inbox=state().captures.filter(function(c){
  return c.status==="inbox"&&c.source!=="drama"}).length;
 var dramaInbox=state().captures.filter(function(c){
  return c.status==="inbox"&&c.source==="drama"}).length;
 if(inbox)steps.push({id:"capture",kind:"tab",tab:"capture",
  label:"Triage 1 capture",detail:inbox+" waiting in your inbox"});
 else if(dramaInbox)steps.push({id:"capture",kind:"tab",tab:"drama",
  label:"Triage 1 drama line",detail:dramaInbox+" waiting in Drama lines"});
 else steps.push({id:"review",kind:"mode",mode:"review",label:"Review saved phrases",
  detail:"Due cards first"});
 return steps;
}
function activitiesDoneToday(){
 var tk=todayKey(),m=meta(),out=[];
 function todayTs(ts){return ts&&todayKey(new Date(ts))===tk}
 try{var conv=m.conversation&&m.conversation.scenarios||{};
  if(Object.values(conv).some(function(x){return x&&todayTs(x.lastAt)}))out.push("대화")}catch(e){}
 try{var rd=m.reading&&m.reading.items||{};
  if(Object.values(rd).some(function(x){return x&&todayTs(x.lastAt)}))out.push("읽기")}catch(e){}
 try{var asg=m.assignments&&m.assignments.items||{};
  if(Object.values(asg).some(function(x){return x&&todayTs(x.lastAt)}))out.push("과제")}catch(e){}
 try{var vd=m.vocabDrill,day=vd&&vd.days&&vd.days[tk];
  if(day&&(day.done||day.pres>0)&&!vd.session)out.push("단어")}catch(e){}
 return out;
}
function dailyStreakToday(){
 try{var st=meta().streak;return st&&st.last===todayKey()?(st.cur||0):0}catch(e){return 0}
}
function queueState(){
 var st=state(),tk=todayKey();
 if(!st.queue||st.queue.date!==tk)st.queue={date:tk,steps:{},finishedAt:0};
 return st.queue;
}
function launchMode(mode){
 close();
 if(mode==="dictation"){
  app().showScreen&&app().showScreen("practice");
  setTimeout(function(){
   var tab=document.querySelector('[data-tab="dictation"]');if(tab)tab.click();
   var d=window.__ksbDictation;
   if(d&&!(d.run&&!d.run.finished))
    d.start(meta().dictation&&meta().dictation.days&&
     meta().dictation.days[todayKey()]?"extra":"daily");
  },80);
  return}
 if(mode==="review"){
  app().showScreen&&app().showScreen("practice");
  setTimeout(function(){
   var tab=document.querySelector('[data-tab="review"]');if(tab)tab.click()},80);
  return}
 if(mode==="course"){app().showScreen&&app().showScreen("course");return}
 if(mode==="assignments"||mode==="longform"){
  app().showScreen&&app().showScreen("assignments");
  if(mode==="longform")setTimeout(function(){
   var f=document.querySelector('[data-asg-filter="long"]');if(f)f.click()},350);
  return}
 app().showScreen&&app().showScreen("practice");
 setTimeout(function(){
  var schedBtn=document.querySelector('[data-sched-go="'+mode+'"]');
  if(schedBtn){schedBtn.click();return}
  var tab=document.querySelector('[data-tab="'+mode+'"]');if(tab)tab.click()},80);
}
function renderToday(){
 var q=queueState(),steps=queueSteps(),ws=weekdayStreak();
 var doneCount=steps.filter(function(s){
  return s.done||q.steps[s.id]==="done"||q.steps[s.id]==="skipped"}).length;
 var _partialSum=steps.reduce(function(a,s){return a+(
   s.partial&&!s.done&&q.steps[s.id]!=="done"&&q.steps[s.id]!=="skipped"
   ?Math.min(1,s.partial.count/Math.max(1,s.partial.need)):0)},0);
 var _eff=doneCount+_partialSum;
 var _pct=Math.min(100,Math.round(100*_eff/Math.max(1,steps.length)));
 var _effTxt=doneCount;
 var html='<div class="op-card"><h3>Today queue</h3>'
  +'<p class="op-muted">One tap, small steps. Skip is always free — '
  +'unfinished queue steps never become debt. Scheduled work still '
  +'follows the strict weekday plan.</p>'
  +'<div class="op-pills">'+ws.pills.map(function(p){
    return '<span class="op-pill'+(p.on?" on":"")+(p.date===todayKey()?" today":"")+'"'+(p.date===todayKey()?' aria-current="date" title="Today"':"")+'>'+p.label+"</span>"}).join("")
  +(ws.weekendBonus?'<span class="op-pill bonus">Weekend bonus</span>':"")
   +'</div><p>Weekday streak: <b>'+ws.cur+"</b>"+(ws.pills.some(function(x){return x.pending})?" · today pending — required work not done yet":"")+" · best "+ws.best
  +' <span class="op-muted">(Mon–Fri required work done; weekends never break it'
   +(dailyStreakToday()?" · daily streak "+dailyStreakToday()+" is separate: one finished activity":"")+')</span></p>'
   +(activitiesDoneToday().length?'<p class="op-muted">Also done today: '+activitiesDoneToday().join(" · ")+' ✓ — counted in daily streak, not queue steps.</p>':"")
  +'<div class="op-bar" role="progressbar" aria-label="Queue progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+_pct+'"><div class="op-fill" style="width:'
  +_pct+'%"></div></div>'
  +'<p class="op-muted">'+_effTxt+" of "+steps.length+" steps"
   +(steps.some(function(s){return s.partial&&s.partial.count>0&&!s.done})?" · "+steps.filter(function(s){return s.partial&&s.partial.count>0&&!s.done}).map(function(s){return s.label+" "+s.partial.count+"/"+s.partial.need+" in progress"}).join(", "):"")
   +"</p></div>";
 var _schQ=window.__ksbSchedule,_freeQ=!_schQ||_schQ.free();
 var _LOCKEDQ={produce:1,shadow:1,capture:1,review:1};
 steps.forEach(function(s,i){
  var st=s.done?"done":(q.steps[s.id]||"todo");
  var _lockedQ=!_freeQ&&!!_LOCKEDQ[s.id]&&st==="todo";
  html+='<div class="op-step '+st+'"><div class="op-grow"><b>'+(i+1)+". "
   +esc(s.label)+'</b><br><span class="op-muted">'+esc(s.detail)
   +(st==="done"?" · done":st==="skipped"?" · skipped":"")
   +(_lockedQ?" · locked weekdays — Skip only clears it from today's queue (no debt); it unlocks on the weekend / a free day":"")+"</span></div>"
   +(st==="todo"
     ?'<button class="btn" data-op-go="'+esc(s.id)+'">Start</button>'
      +'<button class="btn" data-op-skip="'+esc(s.id)+'"'+(_lockedQ?' title="Skip (locked today — clears from queue, no debt)" aria-label="Skip (locked today — clears from queue, no debt)"':"")+'>Skip</button>'
     :(s.done&&q.steps[s.id]!=="done"&&q.steps[s.id]!=="skipped"
       ?'<span class="op-muted">Done</span>'
       :'<button class="btn" data-op-undo="'+esc(s.id)+'">Undo</button>'))
   +"</div>"});
 body(html);
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-go]"),function(b){
  b.onclick=function(){var s=steps.filter(function(x){return x.id===b.dataset.opGo})[0];
   if(!s)return;if(s.kind==="tab")open(s.tab);else launchMode(s.mode)}});
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-skip]"),function(b){
  b.onclick=function(){q.steps[b.dataset.opSkip]="skipped";touch();save();renderToday();
   var nb=document.querySelector("[data-op-go],[data-op-undo]");
   if(nb)nb.focus({preventScroll:true})}});
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-undo]"),function(b){
  b.onclick=function(){delete q.steps[b.dataset.opUndo];touch();save();renderToday();
   var nb=document.querySelector('[data-op-go="'+b.dataset.opUndo+'"]')||
    document.querySelector("[data-op-go]");
   if(nb)nb.focus({preventScroll:true})}});
 if(doneCount===steps.length&&!q.finishedAt){
  q.finishedAt=Date.now();touch();save();snap("After today queue · "+todayKey())}
}

/* ---------- 2. speak/type before reveal ---------- */
var prod=null;
function renderProduce(){
 if(!prod||prod.finished){
  prod={items:pick(5,"produce-"+todayKey()+"-"+Date.now()),i:0,revealed:false,
   composer:null,finished:false,results:[]};
 }
 if(!prod.items.length){body('<div class="op-card"><h3>Produce</h3>'
  +'<p>Save a phrase or capture a line first, then produce it from memory.</p></div>');return}
 if(prod.i>=prod.items.length){
  var got=prod.results.filter(function(r){return r==="got"}).length;
  body('<div class="op-card"><h3>Produce done</h3><p>'+got+" of "
   +prod.items.length+' from memory.</p><div class="op-row">'
   +btn("opProdAgain","5 more","primary")+btn("opProdQueue","Back to queue")
   +"</div></div>");
  prod.finished=true;
  $("opProdAgain").onclick=function(){prod=null;renderProduce()};
  $("opProdQueue").onclick=function(){open("today")};
  return;
 }
 var it=prod.items[prod.i];
 var html='<div class="op-card"><p class="op-muted">Produce '+(prod.i+1)+" of "
  +prod.items.length+" · say or type it in Korean — no audio, no Korean shown yet</p>"
  +'<p class="op-ko" lang="en">'+esc(it.en)+"</p>";
 if(!prod.revealed){
  html+='<div class="typeout" id="opProdOut" tabindex="0" aria-label="Your Korean answer"></div>'
   +'<div id="opProdKbWrap"></div>'
   +'<div class="op-row">'+btn("opProdReveal","Reveal","primary")
   +btn("opProdGive","Give up")+"</div>"
   +'<p class="op-muted" id="opProdMsg">Type with the keyboard, your English keys, or the mic. Reveal unlocks after an attempt.</p>';
 }else{
  html+='<p class="op-ko" data-no-reduce>'+esc(it.ko)+"</p>"
   +'<p class="op-muted">Your attempt: <span data-no-reduce>'
   +esc(prod.attempt||"(gave up)")+"</span></p>"
   +(prod.diffHtml||"")
   +'<div class="op-row">'+btn("opProdHear","Hear it")
   +btn("opProdGot","Got it","primary")+btn("opProdClose","Close")
   +btn("opProdMissed","Missed")+"</div>";
 }
 html+="</div>";
 body(html);
 if(!prod.revealed){
  var a=app();prod.composer=a.makeComposer?a.makeComposer():null;
  var out=$("opProdOut");
  function paintOut(){if(out&&prod.composer&&a.typeOutHTML)
   out.innerHTML=a.typeOutHTML(prod.composer)}
  if(a.hangulKeyboardHTML&&a.wireKeyboard){
   $("opProdKbWrap").innerHTML=a.hangulKeyboardHTML("opProdKb");
   a.wireKeyboard("opProdKb",prod.composer,paintOut);
  }
  paintOut();
  if(out){out.focus();
   out.onkeydown=function(e){
    if(e.key==="Backspace"){e.preventDefault();prod.composer.backspace()}
    else if(e.key===" "){e.preventDefault();prod.composer.space()}
    else if(e.key==="Enter"){e.preventDefault();reveal(false);return}
    else if(a.QWERTY&&a.QWERTY[e.key]){e.preventDefault();
     prod.composer.input(a.QWERTY[e.key])}
    else return;paintOut()}}
  function reveal(gaveUp){
   var attempt=prod.composer?prod.composer.value.trim():"";
   if(!gaveUp&&!attempt){$("opProdMsg").textContent=
    "Try first — type or say something, then reveal.";return}
   prod.attempt=attempt;prod.gaveUp=gaveUp;prod.revealed=true;
   try{var d=a.speakingDiff?a.speakingDiff(attempt,[it.ko]):null;
    prod.diffHtml=d&&a.speakingDiffHTML?a.speakingDiffHTML(d):""}catch(e){prod.diffHtml=""}
   renderProduce();
  }
  $("opProdReveal").onclick=function(){reveal(false)};
  $("opProdGive").onclick=function(){reveal(true)};
 }else{
  $("opProdHear").onclick=function(){speak(it.ko,0.9)};
  function rate(r){
   if(prod.gaveUp)r="missed"; /* gave up + Got it is not a got */
   var st=state();
   st.attempts.push({itemId:it.id,ts:Date.now(),
    input:prod.gaveUp?"gaveup":"type",rating:r});
   if(st.attempts.length>CAPS.attempts)st.attempts=st.attempts.slice(-CAPS.attempts);
   if(r!=="got"){
    var today=todayKey(),already=st.attempts.some(function(x){
     return x.itemId===it.id&&x.rating!=="got"&&
      todayKey(new Date(x.ts))===today&&x!==st.attempts[st.attempts.length-1]});
    if(!already&&window.logMiss)try{window.logMiss({type:"produce",
     feat:"skill:produce",ko:it.ko,en:it.en,wrong:prod.attempt||"",
     note:"Produce before reveal"},false)}catch(e){}
   }
   try{app().awardXP&&app().awardXP(prod.gaveUp?1:r==="got"?6:r==="close"?3:1,null,
    {mode:"produce",kind:"production",correct:r==="got"})}catch(e){}
   prod.results.push(r);prod.i++;prod.revealed=false;prod.attempt="";
   prod.diffHtml="";touch();save();
   if(prod.i>=prod.items.length&&prod.items.length>=5){
    var q=queueState();q.steps.produce="done";save();
    snap("After produce · "+todayKey())}
   renderProduce();
  }
  $("opProdGot").onclick=function(){rate("got")};
  $("opProdClose").onclick=function(){rate("close")};
  $("opProdMissed").onclick=function(){rate("missed")};
 }
}

/* ---------- 3. 60s shadowing ---------- */
var shadow=null,shadowTimer=null;
function stopShadowTimer(){if(shadowTimer){clearInterval(shadowTimer);shadowTimer=null}}
function renderShadow(preset){
 if(preset)shadow={item:preset,reps:0,left:60,running:false,started:false};
 if(!shadow||shadow.done){
  var items=pick(1,"shadow-"+Date.now());
  shadow={item:items[0]||{ko:"오늘도 천천히 말해요.",en:"I speak slowly today too."},
   reps:0,left:60,running:false,started:false,done:false};
 }
 var it=shadow.item;
 var shown=shadow.reps>=3?it.ko.split(" ").slice(0,2).join(" ")+" …":it.ko;
 body('<div class="op-card"><p class="op-muted">Shadow 60 seconds · listen, '
  +'speak along out loud, repeat. Text fades after 3 reps.</p>'
  +'<p class="op-ko" data-no-reduce>'+esc(shown)+"</p>"
  +'<p class="op-muted">'+esc(it.en)+"</p>"
  +'<div class="op-bar"><div class="op-fill" id="opShadowFill" style="width:'
  +Math.round(100*(60-shadow.left)/60)+'%"></div></div>'
  +'<p><b id="opShadowLeft">'+shadow.left+"s</b> · reps <b id=\"opShadowReps\">"
  +shadow.reps+"</b></p>"
  +'<div class="op-row">'+btn("opShadowPlay","Play + start","primary")
  +btn("opShadowSlow","Slow")+btn("opShadowAgain","Again")
  +btn("opShadowNew","New line")+btn("opShadowEnd","End — done")+"</div>"
  +'<p class="op-muted">Unscored practice. Play at least 3 reps; ending early after that still counts.</p></div>');
 function tick(){
  shadow.left=Math.max(0,shadow.left-1);
  var l=$("opShadowLeft"),f=$("opShadowFill");
  if(l)l.textContent=shadow.left+"s";
  if(f)f.style.width=Math.round(100*(60-shadow.left)/60)+"%";
  if(shadow.left<=0)finishShadow();
 }
 function startTimer(){if(shadowTimer)return;shadow.started=true;
  shadowTimer=setInterval(tick,1000)}
 function play(rate){var now=Date.now();
  if(shadow.lastPlayAt&&now-shadow.lastPlayAt<1200)return;
  shadow.lastPlayAt=now;
  var mine=shadow;
  speak(it.ko,rate,{
   onMissing:function(){toast("No Korean voice yet — shadowing reps only count when audio plays. Download the Supertonic voice in Settings → Sound & motion → Download voice.")},
   onError:function(e){toast("Audio failed to play"+(e&&e.message?": "+e.message:"")+" — rep not counted.")}
  }).then(function(res){
   if(!res||!res.ok||shadow!==mine)return;
   shadow.reps++;
   var r=$("opShadowReps");if(r)r.textContent=shadow.reps;
   if(shadow.reps===3)renderShadowKeep();
   startTimer()})}
 function renderShadowKeep(){var keep=shadow;renderShadow();
  shadow=keep;var l=$("opShadowLeft");if(l)l.textContent=shadow.left+"s"}
 $("opShadowPlay").onclick=function(){play(0.9)};
 $("opShadowSlow").onclick=function(){play(0.55)};
 $("opShadowAgain").onclick=function(){play(0.9)};
 $("opShadowNew").onclick=function(){stopShadowTimer();stopAudio();
  shadow=null;renderShadow()};
 $("opShadowEnd").onclick=finishShadow;
 function finishShadow(){
  stopShadowTimer();stopAudio();
  if(shadow.done)return;
  if(shadow.reps<3){toast("Play at least 3 reps first — fewer does not count");return}
  shadow.done=true;
  var st=state();
  var firstToday=!st.shadow.some(function(x){return x.date===todayKey()&&x.reps>0});
  st.shadow.push({date:todayKey(),ko:it.ko,reps:shadow.reps,
   seconds:60-shadow.left,ts:Date.now()});
  if(st.shadow.length>CAPS.shadow)st.shadow=st.shadow.slice(-CAPS.shadow);
  var q=queueState();q.steps.shadow="done";touch();save();
  if(firstToday)try{app().awardXP&&app().awardXP(5,null,{mode:"speak",
   kind:"production",correct:true})}catch(e){}
  snap("After shadowing · "+todayKey());
  body('<div class="op-card"><h3>Shadowing done</h3><p>'+shadow.reps
   +" reps · "+(60-shadow.left)+' seconds.</p><div class="op-row">'
   +btn("opShadowMore","Another line","primary")
   +btn("opShadowQueue","Back to queue")+"</div></div>");
  $("opShadowMore").onclick=function(){shadow=null;renderShadow()};
  $("opShadowQueue").onclick=function(){open("today")};
 }
}

/* ---------- 5. capture inbox + 6. drama lines ---------- */
function addCapture(c){
 var st=state(),k=normKo(c.ko);
 var dup=st.captures.some(function(x){return normKo(x.ko)===k});
 if(dup){toast("Already captured");return false}
 st.captures.push({id:uid(),ko:cleanStr(c.ko,300).trim(),
  en:cleanStr(c.en,300).trim(),note:cleanStr(c.note,200).trim(),
  title:cleanStr(c.title,120).trim(),ep:cleanStr(c.ep,60).trim(),
  at:cleanStr(c.at,30).trim(),source:c.source||"heard",status:"inbox",ts:Date.now()});
 if(st.captures.length>CAPS.captures)st.captures=st.captures.slice(-CAPS.captures);
 touch();save();toast("Captured");return true;
}
function captureCard(c,drama){
 return '<div class="op-card"><p class="op-ko" data-no-reduce>'+esc(c.ko)+"</p>"
  +(c.en?'<p class="op-muted">'+esc(c.en)+"</p>":"")
  +'<p class="op-muted">'+esc([c.title,c.ep,c.at,c.note].filter(Boolean).join(" · ")
   ||c.source)+" · "+esc(c.status)+"</p>"
  +'<div class="op-row">'
  +'<button class="btn" data-op-hear="'+esc(c.id)+'">Hear it</button>'
  +'<button class="btn" data-op-shadowcap="'+esc(c.id)+'">Shadow 60s</button>'
  +'<button class="btn" data-op-testcap="'+esc(c.id)+'">Test me</button>'
  +(c.status==="inbox"
    ?'<button class="btn" data-op-learn="'+esc(c.id)+'">Learn it</button>'
     +'<button class="btn" data-op-savecap="'+esc(c.id)+'">Save phrase</button>'
    :"")
  +'<button class="btn" data-op-delcap="'+esc(c.id)+'">Delete</button>'
  +"</div></div>";
}
function wireCaptures(rerender){
 function find(id){return state().captures.filter(function(c){return c.id===id})[0]}
 function each(attr,fn){Array.prototype.forEach.call(
  document.querySelectorAll("["+attr+"]"),function(b){
   b.onclick=function(){fn(find(b.getAttribute(attr)),b)}})}
 each("data-op-hear",function(c){if(c)speak(c.ko,0.9)});
 each("data-op-shadowcap",function(c){if(c){open("shadow");
  renderShadow({ko:c.ko,en:c.en||""})}});
 each("data-op-testcap",function(c){if(c){prod={items:[{id:"capture:"+normKo(c.ko),
  ko:c.ko,en:c.en||"Say it in Korean"}],i:0,revealed:false,finished:false,
  results:[]};open("produce")}});
 each("data-op-learn",function(c){if(c){c.status="learning";touch();save();
  var q=queueState();q.steps.capture="done";save();setTimeout(rerender,60)}});
 each("data-op-savecap",function(c){if(c){c.status="saved";touch();
  var q=queueState();q.steps.capture="done";save();
  if(window.__ksbSavePhrase)window.__ksbSavePhrase(c.ko,
   c.en||c.note||c.title||"Say it in Korean",
   c.source==="drama"?"드라마"+(c.title?" · "+c.title:""):"Capture");
  setTimeout(rerender,60)}});
 each("data-op-delcap",function(c){if(c){var st=state();
  st.captures=st.captures.filter(function(x){return x.id!==c.id});
  var q=queueState();q.steps.capture="done";
  touch();save();setTimeout(rerender,60)}});
}
function renderCapture(){
 var caps=state().captures.filter(function(c){return c.source!=="drama"})
  .slice().reverse();
 body('<div class="op-card"><h3>Capture inbox</h3>'
  +'<p class="op-muted">Heard a line? Drop it here in seconds, triage later. '
  +'No auto-translation — meaning is yours to add.</p>'
  +'<label>Korean line<input class="op-input" id="opCapKo" maxlength="300" data-no-reduce '
  +'placeholder="Paste or type the line"></label>'
  +'<label>Meaning (optional)<input class="op-input" id="opCapEn" maxlength="300" '
  +'placeholder="What it means"></label>'
  +'<label>Note (optional)<input class="op-input" id="opCapNote" maxlength="200" '
  +'placeholder="Where you heard it"></label>'
  +'<div class="op-row">'+btn("opCapAdd","Capture","primary")+"</div></div>"
  +(caps.length?caps.map(function(c){return captureCard(c)}).join("")
   :'<div class="op-card"><p class="op-muted">Inbox empty.</p></div>'));
 $("opCapAdd").onclick=function(){
  var ko=$("opCapKo").value.trim();if(!ko){toast("Add the Korean line first");return}
  if(addCapture({ko:ko,en:$("opCapEn").value,note:$("opCapNote").value,
   source:"heard"})){delete drafts.opCapKo;delete drafts.opCapEn;
    delete drafts.opCapNote;renderCapture();
    var f=$("opCapKo");if(f)f.focus({preventScroll:true})}};
 ["opCapKo","opCapEn","opCapNote"].forEach(function(id){
  var el=$(id);if(el)el.addEventListener("keydown",function(e){
   if(e.key==="Enter"){e.preventDefault();$("opCapAdd").click()}})});
 wireCaptures(renderCapture);
}
function renderDrama(){
 var caps=state().captures.filter(function(c){return c.source==="drama"})
  .slice().reverse();
 var suggestions=[];
 try{
  var all=window.__KSB_ASSIGNMENTS||[];
  all.filter(function(a){return a.drama&&a.shadow&&
   !(window.__ksbB1&&window.__ksbB1.lockedAssignment(a))})
   .slice(0,6).forEach(function(a){
    suggestions.push({ko:a.shadow.ko,en:a.shadow.en||"",title:a.title||""})});
 }catch(e){}
 body('<div class="op-card"><h3>Drama line saver</h3>'
  +'<p class="op-muted">Watching with Korean subtitles? Save the line here, '
  +'then shadow it or test yourself. Unscored — it never passes 과제 for you.</p>'
  +'<label>Korean line<input class="op-input" id="opDrKo" maxlength="300" data-no-reduce '
  +'placeholder="Paste the subtitle line"></label>'
  +'<label>Meaning (optional)<input class="op-input" id="opDrEn" maxlength="300"></label>'
  +'<label>Title<input class="op-input" id="opDrTitle" maxlength="120" placeholder="Drama title"></label>'
  +'<label>Episode / time<input class="op-input" id="opDrEp" maxlength="60" '
  +'placeholder="e.g. ep 3 · 12:40"></label>'
  +'<div class="op-row">'+btn("opDrAdd","Save line","primary")+"</div></div>"
  +(suggestions.length?'<div class="op-card"><h3>Lines from your 과제</h3>'
    +suggestions.map(function(s,i){
      return '<div class="op-step"><div class="op-grow"><span data-no-reduce>'
       +esc(s.ko)+'</span><br><span class="op-muted">'+esc(s.en)
       +(s.title?" · "+esc(s.title):"")+'</span></div>'
       +'<button class="btn" data-op-suggest="'+i+'">Save</button></div>'}).join("")
    +"</div>":"")
  +(caps.length?caps.map(function(c){return captureCard(c,true)}).join("")
   :'<div class="op-card"><p class="op-muted">No drama lines yet.</p></div>'));
 $("opDrAdd").onclick=function(){
  var ko=$("opDrKo").value.trim();if(!ko){toast("Add the Korean line first");return}
  var ep=$("opDrEp").value;
  if(addCapture({ko:ko,en:$("opDrEn").value,title:$("opDrTitle").value,
   ep:ep,source:"drama"})){["opDrKo","opDrEn","opDrTitle","opDrEp"]
    .forEach(function(id){delete drafts[id]});renderDrama();
    var f=$("opDrKo");if(f)f.focus({preventScroll:true})}};
 ["opDrKo","opDrEn","opDrTitle","opDrEp"].forEach(function(id){
  var el=$(id);if(el)el.addEventListener("keydown",function(e){
   if(e.key==="Enter"){e.preventDefault();$("opDrAdd").click()}})});
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-suggest]"),function(b){
  b.onclick=function(){var s=suggestions[+b.dataset.opSuggest];
   if(s&&addCapture({ko:s.ko,en:s.en,title:s.title,source:"drama"}))renderDrama()}});
 wireCaptures(renderDrama);
}

/* ---------- 7. writing correction diff ---------- */
function wordDiff(a,b){
 var A=String(a).slice(0,1200).split(/\s+/).filter(Boolean).slice(0,200),
     B=String(b).slice(0,1200).split(/\s+/).filter(Boolean).slice(0,200);
 var dp=[];for(var i=0;i<=A.length;i++){dp.push([]);dp[i][0]=0}
 for(var j=0;j<=B.length;j++)dp[0][j]=0;
 for(i=1;i<=A.length;i++)for(j=1;j<=B.length;j++)
  dp[i][j]=A[i-1]===B[j-1]?dp[i-1][j-1]+1:Math.max(dp[i-1][j],dp[i][j-1]);
 var out=[];i=A.length;j=B.length;
 while(i>0||j>0){
  if(i>0&&j>0&&A[i-1]===B[j-1]){out.unshift(esc(A[i-1]));i--;j--}
  else if(j>0&&(i===0||dp[i][j-1]>=dp[i-1][j])){
   out.unshift('<span class="op-ins">'+esc(B[j-1])+"</span>");j--}
  else{out.unshift('<span class="op-del">'+esc(A[i-1])+"</span>");i--}
 }
 return out.join(" ");
}
var writeResult=null;
function renderWrite(){
 var html='<div class="op-card"><h3>Writing correction diff</h3>'
  +'<p class="op-muted">Write 1–3 sentences. Offline pattern correction only — '
  +'not a full grammar checker. Or paste your own corrected version below '
  +'to see the diff.</p>'
  +'<label>Your Korean<textarea class="op-area" id="opWrIn" maxlength="1200" data-no-reduce '
  +'placeholder="오늘 저는 학교에 갔어요."></textarea></label>'
  +'<label>Your corrected version (optional)<textarea class="op-area" maxlength="1200" '
  +'id="opWrMine" data-no-reduce></textarea></label>'
  +'<div class="op-row">'+btn("opWrCheck","Check","primary")+"</div></div>";
 if(writeResult){
  html+='<div class="op-card"><h3>Diff</h3><p class="op-ko" data-no-reduce>'
   +writeResult.diff+'</p><p data-no-reduce>'+esc(writeResult.final)+"</p>"
   +(writeResult.notes.length?'<ul>'+writeResult.notes.map(function(n){
      return "<li>"+esc(n)+"</li>"}).join("")+"</ul>"
     :'<p class="op-muted">No known pattern found — that does not prove '
      +'it is correct.</p>')
   +'<div class="op-row">'+btn("opWrAccept","Accept + save chunk","primary")
   +btn("opWrHear","Hear corrected")+"</div></div>";
 }
 var past=state().writing.slice(-3).reverse();
 if(past.length)html+='<div class="op-card"><h3>Recent</h3>'+past.map(function(w){
  return '<p data-no-reduce>'+esc(w.final)+"</p>"}).join("")+"</div>";
 body(html);
 $("opWrCheck").onclick=function(){
  var raw=$("opWrIn").value.trim();if(!raw){toast("Write something first");return}
  var mine=$("opWrMine").value.trim(),final,notes=[];
  if(mine){final=mine}
  else if(window.__ksbABG&&window.__ksbABG.correctSentence){
   var parts=window.__ksbABG.splitSentences(raw);
   final=parts.map(function(s){var r=window.__ksbABG.correctSentence(s);
    (r.notes||[]).forEach(function(n){if(notes.indexOf(n)<0)notes.push(n)});
    return r.ko}).join(" ");
  }else final=raw;
  writeResult={original:raw,final:final,notes:notes,
   userCorrected:!!mine,diff:wordDiff(raw,final)};
  renderWrite();
 };
 if(writeResult){
  $("opWrHear").onclick=function(){speak(writeResult.final,0.9)};
  $("opWrAccept").onclick=function(){
   var st=state();
   st.writing.push({ts:Date.now(),original:writeResult.original,
    final:writeResult.final,notes:writeResult.notes});
   if(st.writing.length>CAPS.writing)st.writing=st.writing.slice(-CAPS.writing);
   if(!writeResult.userCorrected&&writeResult.notes.length&&
    normKo(writeResult.original)!==normKo(writeResult.final)&&window.logMiss)
    try{window.logMiss({type:"writing",feat:"skill:type",ko:writeResult.final,
     en:"",wrong:writeResult.original,note:writeResult.notes.join(" ")},false)}catch(e){}
   if(window.__ksbSavePhrase)window.__ksbSavePhrase(writeResult.final,
    "Say it in Korean · Writing","Writing");
   touch();save();snap("After writing diff · "+todayKey());
   toast("Saved");writeResult=null;renderWrite();
  };
 }
}

/* ---------- 8. grammar workspace ---------- */
var PATTERNS=[
 {id:"want",label:"-고 싶어요",hint:"want to…",ex:"집에 가고 싶어요.",
  contrast:{q:"I want to eat.",opts:["밥을 먹고 싶어요.","밥을 먹어서 싶어요."],a:0}},
 {id:"past",label:"-았/었어요",hint:"past tense",ex:"어제 친구를 만났어요.",
  contrast:{q:"I watched a movie yesterday.",opts:["어제 영화를 봐요.","어제 영화를 봤어요."],a:1}},
 {id:"will",label:"-(으)ㄹ 거예요",hint:"will / probably",ex:"내일 비가 올 거예요.",
  contrast:{q:"Tomorrow I will rest.",opts:["내일 쉴 거예요.","내일 쉬었 거예요."],a:0}},
 {id:"may",label:"-아/어도 돼요?",hint:"may I…?",ex:"사진을 찍어도 돼요?",
  contrast:{q:"May I sit here?",opts:["여기 앉아도 돼요?","여기 앉으면 돼요?"],a:0}},
 {id:"ing",label:"-고 있어요",hint:"am doing now",ex:"저는 노래를 듣고 있어요.",
  contrast:{q:"I am studying now.",opts:["지금 공부해 있어요.","지금 공부하고 있어요."],a:1}},
 {id:"place",label:"-에 / -에서",hint:"go to / do at",ex:"학교에 가요. 집에서 쉬어요.",
  contrast:{q:"I eat at home.",opts:["집에 먹어요.","집에서 먹어요."],a:1}},
 {id:"with",label:"-랑 / -하고",hint:"with (person)",ex:"친구랑 영화를 봤어요.",
  contrast:{q:"I go with my friend.",opts:["친구랑 가요.","친구를 가요."],a:0}},
 {id:"because-a2",label:"-아/어서",hint:"because / so",ex:"피곤해서 일찍 잤어요.",
  contrast:{q:"Because it rained, I stayed home.",opts:["비가 와서 집에 있었어요.","비가 오면 집에 있었어요."],a:0}}
];
var gram={pattern:PATTERNS[0],sentences:[],composer:null,contrastDone:false};
function renderGrammar(){
 var weak=[];
 try{weak=(app().weakFeats?app().weakFeats(3):[]).map(function(w){
  return w.f?w.f.label:w.label}).filter(Boolean)}catch(e){}
 var html='<div class="op-card"><h3>Grammar workspace</h3>'
  +'<p class="op-muted">Pick a pattern, build 3 of your own sentences, '
  +'hear each, save the best. Free production, not recognition.</p>'
  +(weak.length?'<p>Weak spots right now: '+weak.map(function(w){
     return '<span class="op-chip">'+esc(w)+"</span>"}).join("")+"</p>":"")
  +'<div class="op-row">'+PATTERNS.map(function(p){
     return '<button class="btn'+(gram.pattern.id===p.id?" primary":"")
      +'" data-op-pattern="'+p.id+'">'+esc(p.label)+"</button>"}).join("")+"</div>"
  +'<p><b>'+esc(gram.pattern.label)+'</b> <span class="op-muted">'
  +esc(gram.pattern.hint)+'</span></p><p class="op-ko" data-no-reduce>'
  +esc(gram.pattern.ex)+'</p><div class="op-row">'+btn("opGramHearEx","Hear example")
  +"</div>"
  +'<div class="typeout" id="opGramOut" tabindex="0" aria-label="Your sentence"></div>'
  +'<div id="opGramKbWrap"></div>'
  +'<div class="op-row">'+btn("opGramAdd","Add sentence","primary")
  +'<span class="op-muted">'+gram.sentences.length+" of 3</span></div>"
  +gram.sentences.map(function(s,i){
    return '<div class="op-step"><div class="op-grow" data-no-reduce>'+esc(s)
     +'</div><button class="btn" data-op-gramhear="'+i+'">Hear</button>'
     +'<button class="btn" data-op-gramsave="'+i+'">Save best</button></div>'}).join("")
  +"</div>";
 if(gram.sentences.length>=3&&!gram.contrastDone){
  var c=gram.pattern.contrast;
  html+='<div class="op-card"><h3>Contrast check</h3><p>'+esc(c.q)+'</p>'
   +'<div class="op-row">'+c.opts.map(function(o,i){
     return '<button class="btn" data-op-contrast="'+i+'" data-no-reduce>'
      +esc(o)+"</button>"}).join("")+'</div><p class="op-muted" id="opGramMsg"></p></div>';
 }
 if(b1())html+='<div class="op-card"><h3>More grammar</h3><div class="op-row">'
  +btn("opGramClause","Clause Combiner")+btn("opGramModifier","Noun-Modifier")
  +"</div></div>";
 body(html);
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-pattern]"),function(b){
  b.onclick=function(){gram.pattern=PATTERNS.filter(function(p){
   return p.id===b.dataset.opPattern})[0];gram.sentences=[];
   gram.contrastDone=false;renderGrammar()}});
 $("opGramHearEx").onclick=function(){speak(gram.pattern.ex,0.9)};
 var a=app();gram.composer=a.makeComposer?a.makeComposer():null;
 var out=$("opGramOut");
 function paintOut(){if(out&&gram.composer&&a.typeOutHTML)
  out.innerHTML=a.typeOutHTML(gram.composer)}
 if(a.hangulKeyboardHTML&&a.wireKeyboard){
  $("opGramKbWrap").innerHTML=a.hangulKeyboardHTML("opGramKb");
  a.wireKeyboard("opGramKb",gram.composer,paintOut);
 }
 paintOut();
 if(out)out.onkeydown=function(e){
  if(e.key==="Backspace"){e.preventDefault();gram.composer.backspace()}
  else if(e.key===" "){e.preventDefault();gram.composer.space()}
  else if(a.QWERTY&&a.QWERTY[e.key]){e.preventDefault();
   gram.composer.input(a.QWERTY[e.key])}
  else return;paintOut()};
 $("opGramAdd").onclick=function(){
  var v=gram.composer?gram.composer.value.trim():"";
  if(!v){toast("Build a sentence first");return}
  gram.sentences.push(v);renderGrammar()};
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-gramhear]"),function(b){
  b.onclick=function(){speak(gram.sentences[+b.dataset.opGramhear],0.9)}});
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-gramsave]"),function(b){
  b.onclick=function(){
   var s=gram.sentences[+b.dataset.opGramsave];
   if(window.__ksbSavePhrase)window.__ksbSavePhrase(s,
    gram.pattern.label+" · "+gram.pattern.hint,"Grammar");
   var st=state();st.grammar.push({patternId:gram.pattern.id,ts:Date.now(),
    sentences:gram.sentences.slice(),done:gram.sentences.length>=3});
   if(st.grammar.length>CAPS.grammar)st.grammar=st.grammar.slice(-CAPS.grammar);
   touch();save();toast("Saved")};});
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-contrast]"),function(b){
  b.onclick=function(){
   var ok=+b.dataset.opContrast===gram.pattern.contrast.a;
   $("opGramMsg").textContent=ok?"Correct.":"Not quite — hear the example again.";
   if(ok){gram.contrastDone=true;
    try{app().awardXP&&app().awardXP(5,null,{mode:"grammar",kind:"production",
     correct:true})}catch(e){}
    snap("After grammar workspace · "+todayKey());
    setTimeout(renderGrammar,700)}}});
 if(b1()){
  $("opGramClause").onclick=function(){launchMode("clause")};
  $("opGramModifier").onclick=function(){launchMode("modifier")};
 }
}

/* ---------- 9. reading coverage ---------- */
var COMMON="저는 제가 오늘 내일 어제 지금 여기 거기 어디 뭐 누구 왜 어떻게 언제 그리고 하지만 그래서 그런데 정말 조금 많이 자주 매일 아침 저녁 밤 집 학교 회사 친구 사람 시간 날 날씨 음식 물 커피 밥 책 영화 음악 한국어 공부 일 돈 가게 시장 역 버스 지하철 택시 길 방 문 창문 사진 전화 컴퓨터 가방 옷 신발 눈 비 바람 구름 바다 산 강 나무 꽃 개 고양이 아이 엄마 아빠 동생 형 누나 오빠 언니 선생님 학생 의사 약 병원 식당 카페 편의점 공원 도서관 호텔 공항 나라 도시 마을 가다 오다 먹다 마시다 보다 듣다 말하다 공부하다 일하다 쉬다 자다 일어나다 사다 팔다 만나다 전화하다 좋아하다 싫어하다 알다 모르다 있다 없다 하다 되다 주다 받다 찾다 기다리다 시작하다 끝나다 열다 닫다 앉다 서다 걷다 뛰다 타다 내리다 들어가다 나오다 올라가다 내려가다 만들다 쓰다 읽다 배우다 가르치다 생각하다 기억하다 잊다 웃다 울다 아프다 피곤하다 바쁘다 조용하다 시끄럽다 빠르다 느리다 크다 작다 많다 적다 새롭다 오래되다 쉽다 어렵다 재미있다 맛있다 맵다 달다 차갑다 따뜻하다 덥다 춥다 좋다 나쁘다 예쁘다 깨끗하다 더럽다 가깝다 멀다 높다 낮다 길다 짧다 무겁다 가볍다 비싸다 싸다 처음 다음 마지막 전에 후에 같이 혼자 모두 여기 저기 거기 위 아래 앞 뒤 옆 안 밖 왼쪽 오른쪽".split(" ");
function knownWords(){
 var known={};COMMON.forEach(function(w){known[w]=1});
 (app().saved||[]).forEach(function(s){
  String(s.ko).split(/\s+/).forEach(function(w){known[w.replace(/[.!?,]/g,"")]=1})});
 state().captures.forEach(function(c){
  String(c.ko).split(/\s+/).forEach(function(w){known[w.replace(/[.!?,]/g,"")]=1})});
 /* exposed A2 vocab counts as roughly known: dictation bank + 과제 pre-vocab */
 try{if(window.__ksbDictation)window.__ksbDictation.pool().forEach(function(x){
  String(x.ko).split(/\s+/).forEach(function(w){
   known[w.replace(/[.!?,]/g,"")]=1})})}catch(e){}
 try{(window.__KSB_ASSIGNMENTS||[]).forEach(function(a){
  if(window.__ksbB1&&window.__ksbB1.lockedAssignment(a))return;
  (a.preVocab||[]).forEach(function(v){if(v&&v.ko)known[v.ko]=1})})}catch(e){}
 try{var items=(meta().reading&&meta().reading.items)||{};
  (window.__KSB_READING||[]).forEach(function(story){
   if(items[story.id]&&items[story.id].passedAt)
    (story.dict||[]).concat(story.newWords||[]).forEach(function(w){
     known[w.ko]=1;(w.forms||[]).forEach(function(f){known[f]=1})})})}catch(e){}
 return known;
}
function coverage(text){
 var known=knownWords();
 var byFirst={};
 Object.keys(known).forEach(function(k){
  var f=k.charAt(0);(byFirst[f]=byFirst[f]||[]).push(k)});
 var toks=String(text||"").slice(0,5000).split(/\s+/).slice(0,1000)
  .map(function(w){return w.replace(/[.!?,…"“”'‘’()]/g,"")})
  .filter(function(w){return /[가-힣]/.test(w)});
 if(!toks.length)return{pct:0,total:0,unknown:[]};
 var hit=0,unknown={};
 toks.forEach(function(w){
  var stem=w
   .replace(/(에서는|에서|에게서|한테서|으로|에게|한테|부터|까지|이랑|랑|하고|이나|나|은|는|이|가|을|를|에|로|와|과|도|만|의)$/,"")
   .replace(/(했어요|해요|했|어요|아요|예요|이에요|입니다|고|서|면|니까|지만|려고|면서|세요|주세요|싶어요|있어요|없어요|돼요|되요|요|다)$/,"");
  if(!stem)stem=w;
  var stemHit=!!(known[w]||known[stem]||known[stem+"다"]||known[stem+"하다"]||
   (byFirst[stem.charAt(0)]||[]).some(function(k){
    return k.length<=stem.length+2&&
     (stem.indexOf(k)===0||k.indexOf(stem)===0)}));
  if(stemHit)hit++;
  else unknown[w]=1; /* surface form, never a stem fragment */
 });
 return{pct:Math.round(100*hit/toks.length),total:toks.length,
  unknown:Object.keys(unknown).slice(0,40)};
}
function band(pct){return pct>=95?"comfortable":pct>=90?"stretch":"hard"}
var readResult=null;
function renderReading(){
 var stories=(window.__KSB_READING||[]).filter(function(s){
  return b1()||!/B1/.test(s.level||"")});
 var html='<div class="op-card"><h3>Reading coverage</h3>'
  +'<p class="op-muted">Approx. known words before you read '
  +'(surface matching, not true lemmas). 95%+ comfortable, 90–95% stretch.</p>'
  +stories.map(function(s,idx){
    var text=(s.sentences||[]).map(function(x){return x.ko}).join(" ");
    var cov=coverage(text);
    var items=(meta().reading&&meta().reading.items)||{};
    var all=window.__KSB_READING||[],pos=all.indexOf(s);
    var locked=pos>0&&!(items[all[pos-1].id]&&items[all[pos-1].id].passedAt);
    var schedLocked=false,schedTitle="";
    try{var sch=window.__ksbSchedule;
     if(sch&&!sch.allowed("reading")){schedLocked=true;
      schedTitle="🔒 Unlocks "+sch.unlockText("reading")}}catch(e){}
    return '<div class="op-step"><div class="op-grow"><b data-no-reduce>'
     +esc(s.titleKo)+'</b> <span class="op-muted">'+esc(s.level)+" · ~"
     +cov.pct+"% known · "+band(cov.pct)
     +(locked?" · locked — pass the story before first":"")+'</span></div>'
     +'<button class="btn" data-op-readopen="'+esc(s.id)+'"'
     +((locked||schedLocked)?' disabled aria-disabled="true" title="'+esc(schedLocked?schedTitle:"Pass the story before this one first")+'"':"")
     +">"+(locked||schedLocked?"🔒 Locked":"Read")+"</button></div>"
   }).join("")+"</div>"
  +'<div class="op-card"><h3>Check your own text</h3>'
  +'<textarea class="op-area" id="opReadIn" maxlength="5000" data-no-reduce '
  +'placeholder="Paste Korean text"></textarea>'
  +'<div class="op-row">'+btn("opReadCheck","Check coverage","primary")+"</div>";
 if(readResult){
  html+='<p><b>~'+readResult.pct+"% known</b> · "+band(readResult.pct)
   +" · "+readResult.total+" words</p>"
   +(readResult.unknown.length?'<p>Unknown: '+readResult.unknown.map(function(w){
      return '<button class="btn" data-op-readadd="'+esc(w)+'" data-no-reduce>'
       +esc(w)+" +</button>"}).join(" ")+"</p>"
     :'<p class="op-muted">No unknown words found.</p>');
 }
 html+="</div>";
 body(html);
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-readopen]"),function(b){
  b.onclick=function(){if(b.disabled){toast("Locked — pass the story before this one first");return}
   close();
   if(app().showScreen)app().showScreen("reading");
   if(window.__ksbReading&&window.__ksbReading.open)
    window.__ksbReading.open(b.dataset.opReadopen)}});
 $("opReadCheck").onclick=function(){
  readResult=coverage($("opReadIn").value);
  var st=state();st.reading.push({storyId:"paste",ts:Date.now(),
   coverage:readResult.pct,unknown:readResult.unknown});
  if(st.reading.length>CAPS.reading)st.reading=st.reading.slice(-CAPS.reading);
  touch();save();renderReading()};
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-readadd]"),function(b){
  b.onclick=function(){if(addCapture({ko:b.dataset.opReadadd,en:"",
   source:"reading"}))renderReading()}});
}

/* ---------- 10. weekly review ---------- */
function weekId(d){d=d||(window.__ksbNow?window.__ksbNow():new Date());var t=new Date(Date.UTC(d.getFullYear(),
 d.getMonth(),d.getDate()));var day=(t.getUTCDay()+6)%7;
 t.setUTCDate(t.getUTCDate()-day+3);
 var first=new Date(Date.UTC(t.getUTCFullYear(),0,4));
 var week=1+Math.round(((t-first)/864e5-3+((first.getUTCDay()+6)%7))/7);
 return t.getUTCFullYear()+"-W"+String(week).padStart(2,"0")}
function renderWeek(){
 var p=prog(),now=Date.now();
 var startKey=addDays(todayKey(),-6); /* last 7 calendar days incl today */
 var weekAgo=new Date(startKey+"T00:00:00").getTime();
 var hist=(p.hist||[]).filter(function(h){return h&&h[0]>=weekAgo});
 var correct=hist.filter(function(h){return h[2]}).length;
 var study=window.__ksbStudyMins?window.__ksbStudyMins(window.__ksbDayKeys(7)):0;
 var st=state();
 var shadowWeek=st.shadow.filter(function(x){return x.ts>=weekAgo});
 var reps=shadowWeek.reduce(function(n,x){return n+x.reps},0);
 var capsWeek=st.captures.filter(function(c){return c.ts>=weekAgo}).length;
 var dc=meta().dictation,dictDays=0;
 Object.keys((dc&&dc.days)||{}).forEach(function(k){
  if(k>=startKey)dictDays++});
 var ws=weekdayStreak();
 var feats={};(p.miss||[]).forEach(function(m){
  if(m.feat)feats[m.feat]=(feats[m.feat]||0)+(m.n||1)});
 var top=Object.keys(feats).sort(function(a,b){return feats[b]-feats[a]}).slice(0,3);
 var wid=weekId(),review=st.reviews[wid]||{};
 body('<div class="op-card"><h3>Weekly review · '+wid+'</h3>'
  +'<p class="op-muted">Last 7 days including today. Ten minutes, once a week. Weekends never nag.</p>'
  +'<span class="op-stat"><b>'+Math.round(study)+'</b>study min</span>'
  +'<span class="op-stat"><b>'+hist.length+'</b>answers</span>'
  +'<span class="op-stat"><b>'+(hist.length?Math.round(100*correct/hist.length):0)
  +'%</b>accuracy</span>'
  +'<span class="op-stat"><b>'+ws.cur+'</b>weekday streak</span>'
  +'<span class="op-stat"><b>'+reps+'</b>shadow reps</span>'
  +'<span class="op-stat"><b>'+dictDays+'</b>dictation days</span>'
  +'<span class="op-stat"><b>'+capsWeek+'</b>captures</span>'
  +(top.length?'<p>Top mistake patterns: '+top.map(function(f){
     return '<span class="op-chip">'+esc(f)+" ×"+feats[f]+"</span>"}).join("")+"</p>":"")
  +'<div class="op-row">'+btn("opWeekDrill","Targeted drills")
  +btn("opWeekProduce","Retest produce")+btn("opWeekShadow","Shadow a line")
  +btn("opWeekWrite","Write 2 sentences")+"</div>"
  +'<p>Next week focus:</p><div class="op-row">'
  +["Listening","Speaking","Reading","Writing"].map(function(f){
    return '<button class="btn'+(review.focus===f?" primary":"")
     +'" data-op-focus="'+f+'">'+f+"</button>"}).join("")+"</div>"
  +(review.focus?'<p class="op-muted">Focus saved: '+esc(review.focus)
    +' — it only suggests, your schedule stays strict.</p>':"")
  +"</div>");
 $("opWeekDrill").onclick=function(){launchMode("mistakes")};
 $("opWeekProduce").onclick=function(){prod=null;open("produce")};
 $("opWeekShadow").onclick=function(){shadow=null;open("shadow")};
 $("opWeekWrite").onclick=function(){open("write")};
 Array.prototype.forEach.call(document.querySelectorAll("[data-op-focus]"),function(b){
  b.onclick=function(){st.reviews[wid]={focus:b.dataset.opFocus,ts:Date.now()};
   touch();save();snap("After weekly review · "+wid);renderWeek()}});
}

/* ---------- Home card + Practice entry ---------- */
var homeSig="";
function paintHome(){
 var grid=$("dashGrid");if(!grid)return;
 var steps=queueSteps(),q=queueState(),ws=weekdayStreak();
 var doneCount=steps.filter(function(s){
  return s.done||q.steps[s.id]==="done"||q.steps[s.id]==="skipped"}).length;
 var inbox=state().captures.filter(function(c){return c.status==="inbox"}).length;
 var sig=[todayKey(),doneCount,steps.length,ws.cur,ws.best,inbox,
   activitiesDoneToday().join(","),dailyStreakToday(),
  ws.pills.map(function(p){return (p.on?"1":"0")+(p.pending?"p":"")}).join(""),
  ws.weekendBonus?1:0,steps.map(function(s){return s.partial?s.partial.count+"/"+s.partial.need:""}).join(",")].join("|");
 var card=$("opHomeCard");
 if(card&&sig===homeSig&&grid.contains(card))return;
 homeSig=sig;
 if(!card){card=document.createElement("section");card.id="opHomeCard";
  card.className="card wide"}
 var weekend=[0,6].indexOf((window.__ksbNow?window.__ksbNow():new Date()).getDay())>=0;
 card.innerHTML='<h3>Today queue</h3><div class="op-home-row"><p>'
  +(weekend?"Free day · optional ":"Today · small steps · ")
   +steps.length+" steps · "+doneCount+" done"
   +(steps.some(function(s){return s.partial&&s.partial.count>0&&!s.done})?" · "+steps.filter(function(s){return s.partial&&s.partial.count>0&&!s.done}).map(function(s){return s.label+" "+s.partial.count+"/"+s.partial.need}).join(", "):"")
  +(inbox?" · "+inbox+" capture"+(inbox>1?"s":"")+" waiting":"")
   +(activitiesDoneToday().length?'<br><span class="op-muted">Also done today: '+activitiesDoneToday().join(" · ")+' ✓</span>':"")
   +'<br><span class="op-muted">Weekday streak '+ws.cur+" · best "+ws.best
   +(ws.pills.some(function(x){return x.pending})?" · today pending (required work)":"")
   +" (Mon–Fri required done"
   +(dailyStreakToday()?" · daily streak "+dailyStreakToday()+" separate":"")+")</span></p>"
  +'<button class="btn" id="opHomeStart">Start queue</button>'
  +'<button class="btn" id="opHomeCapture">+ Capture</button></div>'
  +'<div class="op-pills">'+ws.pills.map(function(p){
    return '<span class="op-pill'+(p.on?" on":"")+(p.date===todayKey()?" today":"")+'"'+(p.date===todayKey()?' aria-current="date" title="Today"':"")+'>'+p.label+"</span>"}).join("")
  +(ws.weekendBonus?'<span class="op-pill bonus">Weekend bonus</span>':"")+"</div>";
 if(!grid.contains(card))grid.appendChild(card); /* order owner seats it */
 var start=$("opHomeStart"),cap=$("opHomeCapture");
 if(start)start.onclick=function(){open("today")};
 if(cap)cap.onclick=function(){open("capture")};
}
function paintPractice(){
 var hub=$("practiceHub");if(!hub||$("opPracticeBtn"))return;
 var wrap=document.createElement("div");wrap.className="op-row";
 wrap.innerHTML='<button class="btn" id="opPracticeBtn">Studio · queue, '
  +'produce, shadow, capture, drama, writing, grammar, reading, weekly</button>';
 hub.appendChild(wrap);
 $("opPracticeBtn").onclick=function(){open("today")};
}
function init(){
 paintHome();paintPractice();
 var hub=$("practiceHub");
 if(hub&&window.MutationObserver)
  new MutationObserver(function(){paintPractice()})
   .observe(hub,{childList:true});
 document.addEventListener("visibilitychange",function(){
  if(!document.hidden)paintHome();else{stopShadowTimer();stopAudio()}});
}
window.__ksbPlus={open:open,close:close,state:state,pool:pool,
 queueSteps:queueSteps,weekdayStreak:weekdayStreak,coverage:coverage,
 wordDiff:wordDiff,addCapture:addCapture,patterns:PATTERNS,
 sanitize:sanitize,merge:mergePlus,paintHome:paintHome,
 get tab(){return curTab}};
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
var ICONS={
 play:'<path d="M7 4.5v15l13-7.5z"/>',
 calendar:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
 headphones:'<path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/>',
 check:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
 target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
 flame:'<path d="M12 3c1 3-2 4.5-2 7a2.5 2.5 0 0 0 5 0c0-1-.5-2-1-3 2.5 1.5 4 4 4 6.5A6 6 0 0 1 6 13.5C6 8.5 11 6.5 12 3z"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
 award:'<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-2 7 5.5-3 5.5 3-2-7"/>'
};
function txt(el){return (el&&el.textContent||"").replace(/\s+/g," ").trim()}
function txtBody(card){
 /* Card text without the hc-head: the status pill must never feed
    its own previous value back into the status regexes. */
 var out="";
 Array.prototype.forEach.call(card.childNodes,function(n){
  if(n.nodeType===1&&n.classList.contains("hc-head"))return;
  out+=" "+(n.textContent||"");
 });
 return out.replace(/\s+/g," ").trim();
}
function kind(card){
 if(card.classList.contains("continue-card"))return["play","Continue"];
 if(card.id==="schedToday")return["calendar",null];
 if(card.id==="dictHomeCard")return["headphones",null];
 if(card.id==="opHomeCard")return["check","Today"];
 if(card.id==="b1pHomeStudy")return["clock",null];
 if(card.id==="homeProgress")return["target",null];
 if(card.id==="abgBenchHome")return["chart",null];
 var t=txt(card);
 if(/Streak & XP/.test(t))return["flame",null];
 if(/년|anniversary/i.test(t))return["award","Anniversary"];
 return["check",null];
}
function status(card){
 var t=txtBody(card),m;
 if(card.classList.contains("continue-card")){
  if(/Today first:/.test(t))return["Ready",""];
   m=t.match(/(\d+) of (\d+) done/);if(m)return[m[1]+" / "+m[2],""];
  var g=document.getElementById("greetingSub");
  if(g&&/today's Korean is done/.test(g.textContent))return["✓ Done","done"];
  return["Ready",""];
 }
 if(card.id==="schedToday"){
  if(/Weekend/.test(t))return["Free day",""];
  if(/Nothing left today|all done/.test(t))return["✓ Done","done"];
  m=t.match(/(\d+) items?\(s\) left/)||t.match(/(\d+) left in total/)||
    t.match(/(\d+) items? left/)||t.match(/(\d+) sessions? left/);
  if(m)return[m[1]+" left","warn"];
  return["Today",""];
 }
 if(card.id==="dictHomeCard"){
  m=t.match(/Done today: (\d+)\/(\d+)/);
  return m?[m[1]+" / "+m[2]+" ✓","done"]:["Not done","warn"];
 }
 if(card.id==="opHomeCard"){
  m=t.match(/(\d+) steps · (\d+) done/);
  if(m)return[m[2]+" / "+m[1],(+m[2]>=+m[1]&&+m[1]>0)?"done":""];
  return["Today",""];
 }
 if(card.id==="b1pHomeStudy"){
  var meter=card.querySelector('[role="progressbar"]');
  if(meter){var now=+meter.getAttribute("aria-valuenow"),max=+meter.getAttribute("aria-valuemax");
   if(max>0)return[Math.round(now/max*100)+"%",now>=max?"done":""];}
  return["Today",""];
 }
 if(card.id==="homeProgress"){
  if(/B1 content unlocked|B1 unlocked/i.test(t))return["Unlocked","done"];
  /* Read the meter, not the first % in the card (hc-head pill and
     hint text both carry percentages that are not this value). */
  var meter=card.querySelector('[role="progressbar"]');
  if(meter){
   var now=+meter.getAttribute("aria-valuenow"),
       max=+meter.getAttribute("aria-valuemax");
   if(max>0&&isFinite(now))return[Math.round(now/max*100)+"%",""];
  }
  m=t.match(/(\d+)%/);return m?[m[1]+"%",""]:["Locked",""];
 }
 if(card.id==="abgBenchHome"){
  if(/today is the 1st/i.test(txt(card)))return["Today","warn"];
  return["Monthly",""];
 }
 if(/Streak & XP/.test(t)){
  m=t.match(/Daily streak (\d+) days?/);
  var g2=document.getElementById("greetingSub");
  if(g2&&/today's Korean is done/.test(g2.textContent))return["✓ Done","done"];
  return m&&+m[1]>0?["Active","done"]:["Start",""];
 }
 return["",""];
}
function decorate(){
 var grid=document.getElementById("dashGrid");if(!grid)return;
 Array.prototype.forEach.call(grid.children,function(card){
  if(!card.classList||!card.classList.contains("card"))return;
  var k=kind(card),st=status(card);
  var head=card.querySelector(":scope > .hc-head");
  if(!head){
   head=document.createElement("div");head.className="hc-head";
   var icon=document.createElement("span");icon.className="hc-icon";
   icon.setAttribute("aria-hidden","true");
   icon.innerHTML='<svg viewBox="0 0 24 24" focusable="false">'+ICONS[k[0]]+"</svg>";
   var label=document.createElement("span");label.className="hc-label";
   var eye=card.querySelector(":scope > .eyebrow");
   if(eye){eye.querySelectorAll("svg").forEach(function(s){s.remove()});label.appendChild(eye)}
   else{var e=document.createElement("span");e.className="eyebrow";
    e.textContent=k[1]||"Home";label.appendChild(e)}
   var pill=document.createElement("span");pill.className="hc-status";
   head.appendChild(icon);head.appendChild(label);head.appendChild(pill);
   card.insertBefore(head,card.firstChild);
  }
  var pillEl=head.querySelector(".hc-status");
  var sig=st[0]+"|"+st[1];
  if(head.dataset.hcSig!==sig){
   head.dataset.hcSig=sig;
   pillEl.textContent=st[0];
   pillEl.className="hc-status"+(st[1]?" "+st[1]:"");
   pillEl.style.display=st[0]?"":"none";
  }
 });
}
function init(){decorate();}
window.__ksbHomeC={decorate:decorate};
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
var dock=null;
function ensure(){
 if(dock&&document.body.contains(dock))return dock;
 dock=document.createElement("div");dock.id="hcDock";
 dock.innerHTML='<button type="button" class="btn primary" id="hcDockBtn"></button>'+
  '<div class="hc-dock-sub" id="hcDockSub"></div>';
 document.body.appendChild(dock);
 dock.querySelector("#hcDockBtn").addEventListener("click",function(){
  var primary=document.querySelector(
   "#dashGrid .continue-card .actions .btn:not(.ghost)");
  if(primary)primary.click();
 });
 return dock;
}
var MQ=window.matchMedia?window.matchMedia("(max-width:767px) and (orientation:portrait)"):null;
function paint(){
 /* Dock exists only on portrait phones. Gating here (not just CSS)
    keeps .on off desktop/landscape, where body:has(#hcDock.on)
    would otherwise offset toasts and the hub sheet. */
 if(MQ&&!MQ.matches){
  if(dock&&dock.classList.contains("on"))dock.classList.remove("on");
  return;
 }
 var d=ensure(),home=document.getElementById("screen-home");
 var card=document.querySelector("#dashGrid .continue-card");
 var primary=card&&card.querySelector(".actions .btn:not(.ghost)");
 var title=card&&card.querySelector("h2");
 var on=!!(home&&home.classList.contains("on")&&primary);
 if(d.classList.contains("on")!==on)d.classList.toggle("on",on);
 if(!on)return;
 var btn=d.querySelector("#hcDockBtn"),sub=d.querySelector("#hcDockSub");
 var label=title?title.textContent.trim():primary.textContent.trim();
 if(btn.textContent!==label)btn.textContent=label;
 var body=card.querySelector("p,.cont-ko");
 var subTxt=body?body.textContent.replace(/\s+/g," ").trim():"";
 if(sub.textContent!==subTxt)sub.textContent=subTxt;
}
function init(){
 paint();
 if(MQ){
  if(MQ.addEventListener)MQ.addEventListener("change",paint);
  else if(MQ.addListener)MQ.addListener(paint);
 }
}
window.__ksbHomeD={paint:paint};
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Tablet rail titles + hub sheet focus safety. */
function titles(){
 document.querySelectorAll("#sidenav .navitem,#side .side-link").forEach(function(b){
  if(!b.title){
   var label=b.getAttribute("aria-label")||
    (b.querySelector(".lbl")||{}).textContent||"";
   label=String(label).replace(/\s+/g," ").trim();
   if(label)b.title=label;
  }
 });
 var b1=document.getElementById("b1pNav");
 if(b1&&!b1.title)b1.title="B1–B2 study";
}
function measureNav(){
 var nav=document.getElementById("bottomnav");
 var h=nav&&getComputedStyle(nav).display!=="none"
  ?Math.round(nav.getBoundingClientRect().height):0;
 var _v=(h||66)+"px";
 if(document.documentElement.style.getPropertyValue("--bn-h")!==_v)
  document.documentElement.style.setProperty("--bn-h",_v);
 document.querySelectorAll(".contrib").forEach(function(c){
  if(!c.dataset.pinned&&c.scrollWidth>0){c.dataset.pinned="1";c.scrollLeft=c.scrollWidth}});
}
function init(){
 titles();measureNav();
 window.addEventListener("resize",measureNav);
 window.addEventListener("orientationchange",function(){
  setTimeout(measureNav,120)});
 if(window.visualViewport)visualViewport.addEventListener("resize",measureNav);
 var side=document.getElementById("side");
 if(side&&window.MutationObserver)
  new MutationObserver(function(){titles()}).observe(side,{childList:true,subtree:true});
}
window.__ksbAmsKey=function(t){try{var parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(t));var o={};parts.forEach(function(x){o[x.type]=x.value});return o.year+"-"+o.month+"-"+o.day}catch(e){var d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}};
window.__ksbIntegrator={titles:titles,measureNav:measureNav};
/* No integrator re-render: the single Home owner renders once,
   synchronously, after every module has loaded. */
function pinContrib(){document.querySelectorAll(".contrib").forEach(function(c){if(!c.dataset.pinned&&c.scrollWidth>0){c.dataset.pinned="1";c.scrollLeft=c.scrollWidth}})}
pinContrib();
try{var repaint=function(){if(window.__ksbSchedule&&window.__ksbSchedule.paintLocks)window.__ksbSchedule.paintLocks()};
 repaint();
 var side=document.getElementById("side");
 if(side&&window.MutationObserver){var raf=false;
  new MutationObserver(function(){if(raf)return;raf=true;
   requestAnimationFrame(function(){raf=false;repaint()})}).observe(side,{childList:true,subtree:true})}
}catch(e){}
document.querySelectorAll("dialog").forEach(function(d){
 if(d.querySelector(".dlg-x"))return;
 var b=document.createElement("button");b.type="button";b.className="dlg-x";b.textContent="×";
 b.setAttribute("aria-label","Close");b.title="Close";
 b.onclick=function(){try{d.close()}catch(e){d.removeAttribute("open")}};
 d.appendChild(b)});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Integrator 2 (2026-12-28): B1-B2 overlay + Studio strict gate,
   lock paint, single Home order owner, idle-stability.
   Product rule: B1 Entry Test + study time always open; other
   B1/Studio exercises weekday-locked. Studio queue required +
   dictation steps open weekdays; produce/shadow/capture/review
   extra steps locked weekdays (free weekends / skip day). */
function $(id){return document.getElementById(id)}
function sch(){return window.__ksbSchedule||null}
function free(){var s=sch();return !s||s.free()}
function lockToast(label){
 if(window.toast)toast("🔒 "+label+" is locked on weekdays — strict schedule. B1 Entry Test, study time, today's required work, dictation and 과제 stay open.");
}
var LOCK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function setLock(el,locked,label){
 if(!el)return;
 var has=el.querySelector(":scope > .lock-ic");
 if(locked&&!has){
  var sp=document.createElement("span");sp.className="lock-ic sched-lock";
  sp.setAttribute("aria-hidden","true");sp.innerHTML=LOCK_SVG;el.appendChild(sp);
 }
 if(!locked&&has)has.remove();
 if(locked){
  if(el.getAttribute("aria-disabled")!=="true")el.setAttribute("aria-disabled","true");
  if(label&&el.title!==label)el.title=label;
  if(!el.classList.contains("sched-locked"))el.classList.add("sched-locked");
 }else{
  if(el.hasAttribute("aria-disabled"))el.removeAttribute("aria-disabled");
  if(el.title&&/locked on weekdays|Unlocks/.test(el.title))el.removeAttribute("title");
  if(el.classList.contains("sched-locked")&&!el.classList.contains("tab"))
   el.classList.remove("sched-locked");
 }
}
/* ---------- capture gate: B1 overlay + Studio + extras ---------- */
var B1_OPEN={home:1,entry:1};
var OP_OPEN={today:1};
var OP_STEP_LOCKED={produce:1,shadow:1,capture:1,review:1};
document.addEventListener("click",function(e){
 if(free())return;
 var t=e.target.closest?e.target:null;if(!t)return;
 var b1=t.closest("[data-b1p-tab]");
 if(b1&&!B1_OPEN[b1.dataset.b1pTab]){
  e.preventDefault();e.stopPropagation();lockToast(b1.textContent.trim()||"B1–B2 study");paint();return}
 var op=t.closest("[data-op-tab]");
 if(op&&!OP_OPEN[op.dataset.opTab]){
  e.preventDefault();e.stopPropagation();lockToast(op.textContent.trim()||"Studio");paint();return}
 var go=t.closest("[data-op-go]");
 if(go&&OP_STEP_LOCKED[go.dataset.opGo]){
  e.preventDefault();e.stopPropagation();lockToast("Extra Studio steps");paint();return}
 if(t.closest("#opHomeCapture")){
  e.preventDefault();e.stopPropagation();lockToast("Capture");return}
 var adp=t.closest("[data-adp]");
 if(adp){e.preventDefault();e.stopPropagation();lockToast("Next up");return}
},true);
document.addEventListener("keydown",function(e){
 if(free())return;
 if(!["ArrowRight","ArrowLeft","Home","End","Enter"," "].includes(e.key))return;
 var t=e.target.closest?e.target:null;if(!t)return;
 var b1=t.closest("[data-b1p-tab]"),op=t.closest("[data-op-tab]");
 if(b1&&!B1_OPEN[b1.dataset.b1pTab]&&(e.key==="Enter"||e.key===" ")){
  e.preventDefault();e.stopPropagation();lockToast("B1–B2 study")}
 if(op&&!OP_OPEN[op.dataset.opTab]&&(e.key==="Enter"||e.key===" ")){
  e.preventDefault();e.stopPropagation();lockToast("Studio")}
},true);
/* If overlay opens on a locked tab (restored state), bounce to open tab */
function bounceOverlays(){
 if(free())return;
 var b1ov=$("b1pOverlay");
 if(b1ov&&!b1ov.hidden){
  var cur=b1ov.querySelector('[data-b1p-tab][aria-selected="true"]')||b1ov.querySelector("[data-b1p-tab].primary");
  if(cur&&!B1_OPEN[cur.dataset.b1pTab]){
   var home=b1ov.querySelector('[data-b1p-tab="home"]');if(home)home.click();
  }
 }
 var opov=$("opOverlay");
 if(opov&&!opov.hidden){
  var cur2=opov.querySelector('[data-op-tab][aria-selected="true"]');
  if(cur2&&!OP_OPEN[cur2.dataset.opTab]){
   var today=opov.querySelector('[data-op-tab="today"]');if(today)today.click();
  }
 }
}
/* ---------- paint (idempotent) ---------- */
function paint(){
 var isFree=free();
 document.querySelectorAll("[data-b1p-tab]").forEach(function(b){
  setLock(b,!isFree&&!B1_OPEN[b.dataset.b1pTab],"Locked on weekdays — strict schedule");
 });
 document.querySelectorAll("[data-op-tab]").forEach(function(b){
  setLock(b,!isFree&&!OP_OPEN[b.dataset.opTab],"Locked on weekdays — strict schedule");
 });
 document.querySelectorAll("[data-op-go]").forEach(function(b){
  setLock(b,!isFree&&!!OP_STEP_LOCKED[b.dataset.opGo],"Extra step — weekend / free day");
 });
 setLock($("opHomeCapture"),!isFree,"Locked on weekdays — strict schedule");
 /* headings */
 [["b1pOverlay",".b1p-head b"],["opOverlay",".op-head h2"]].forEach(function(pair){
  var ov=$(pair[0]);if(!ov)return;
  var h=ov.querySelector(pair[1]);if(h)setLock(h,!isFree,"Weekday: Entry/study or queue/dictation only");
 });
 /* Review/Type proxies mirror real tab locks */
 [["dpReviewBtn","review"],["dpTypeBtn","type"]].forEach(function(pair){
  var btn=$(pair[0]),tab=document.querySelector('.tab[data-tab="'+pair[1]+'"]');
  if(btn&&tab)setLock(btn,tab.classList.contains("sched-locked"),
   tab.title||"Locked today");
 });
 /* More selected state */
 var selTab=document.querySelector('.tab[aria-selected="true"]');
 var dpBtn=$("dpMoreBtn");
 if(dpBtn&&selTab){
  var inBar=selTab.classList.contains("dp-show")||["backup","progress"].includes(selTab.dataset.tab);
  dpBtn.classList.toggle("sel",!inBar);
  if(!inBar){if(dpBtn.getAttribute("aria-current")!=="true")dpBtn.setAttribute("aria-current","true")}
  else if(dpBtn.hasAttribute("aria-current"))dpBtn.removeAttribute("aria-current");
 }
 var mpBtn=$("mpMoreBtn");
 if(mpBtn&&selTab){
  var chips=[].slice.call(document.querySelectorAll("#mpChips .mp-chip"));
  var selChip=document.querySelector('#mpChips .mp-chip[aria-selected="true"]');
  var idx=selChip?chips.indexOf(selChip):-1;
  mpBtn.classList.toggle("sel",false);
  if(false){}
  else if(mpBtn.hasAttribute("aria-current"))mpBtn.removeAttribute("aria-current");
 }
 /* bottom-nav hub lock state: Learn locked when course+build locked */
 var s=sch();
 document.querySelectorAll("#bottomnav [data-hub]").forEach(function(b){
  var locked=false;
  if(s&&!isFree&&b.dataset.hub==="learn")
   locked=!s.allowed("course")&&!s.allowed("build");
  var badge=b.querySelector(".bn-lock");
  if(locked&&!badge){
   badge=document.createElement("span");badge.className="bn-lock";
   badge.setAttribute("aria-hidden","true");badge.textContent="🔒";b.appendChild(badge);
  }
  if(!locked&&badge)badge.remove();
  var label=b.getAttribute("aria-label")||"";
  var want=locked?label.replace(/ \(locked today\)$/,"")+" (locked today)"
                  :label.replace(/ \(locked today\)$/,"");
  if(label!==want)b.setAttribute("aria-label",want);
 });
 /* hub sheet items */
 document.querySelectorAll("#hubSheet [data-sub]").forEach(function(b){
  if(!s)return;
  var mode={course:"course",build:"build",conversation:"conversation",
   reading:"reading",assignments:"assignments"}[b.dataset.sub];
  var locked=!!(mode&&!isFree&&!s.allowed(mode)&&
   !(b.dataset.sub==="assignments"&&s.requiredToday().includes("longform")));
  setLock(b,locked,"Locked today");
 });
 /* 과제 channel titles + section lock */
 document.querySelectorAll("[data-asg-open]").forEach(function(b){
  var chan=b.querySelector(".asg-chan");
  if(chan&&chan.textContent.trim()&&!b.title)
   b.title=chan.textContent.trim();
  if(chan&&!chan.title)chan.title=chan.textContent.trim();
 });
 if(s&&!isFree){
  var asgLocked=!s.allowed("assignments")&&!s.requiredToday().includes("longform");
  document.querySelectorAll(".asg-sec-head h3").forEach(function(h){
   setLock(h,asgLocked,"과제 locked today");
  });
 }
 /* chips: drop LOCKED text nodes (icon + aria-label carry it) */
 document.querySelectorAll(".mp-chip,.dp-item").forEach(function(c){
  [].slice.call(c.childNodes).forEach(function(n){
   if(n.nodeType===3&&/^\s*locked\s*$/i.test(n.textContent))n.remove();
  });
 });
 if(window.__ksbPaintNav)window.__ksbPaintNav();
 bounceOverlays();
}
/* ---------- Home order: exactly one owner (integrator-3 assemble).
   This delegate exists only for older callers. ---------- */
function orderHome(){
 if(window.__ksbHomeAssemble)window.__ksbHomeAssemble();
}
/* ---------- contrib month labels, pin once, cell role ---------- */
function paintContrib(){
 document.querySelectorAll(".contrib").forEach(function(c){
  var cells=[].slice.call(c.querySelectorAll(".cg[data-tip]"));
  cells.forEach(function(cell){
   if(cell.getAttribute("role")!=="img")cell.setAttribute("role","img");
  });
  if(!c.dataset.pinned&&c.scrollWidth>0){c.dataset.pinned="1";c.scrollLeft=c.scrollWidth}
  if(c.dataset.monthsDone||cells.length<14)return;
  c.dataset.monthsDone="1";
  var cols=Math.ceil(c.children.length/7);
  var months=document.createElement("div");months.className="contrib-months";
  months.setAttribute("aria-hidden","true");
  var lastMonth="";
  for(var col=0;col<cols;col++){
   var cell=c.children[col*7];
   var tip=cell&&cell.dataset?cell.dataset.tip:"";
   if(!tip)continue;
   var d=new Date(tip.slice(0,10)+"T12:00:00");
   var name=d.toLocaleDateString("en-GB",{month:"short"});
   if(name!==lastMonth){
    lastMonth=name;
    var sp=document.createElement("span");sp.textContent=name;
    var _pitch=(c.children[0]?c.children[0].offsetWidth:11)+3;sp.style.left=(col*_pitch-c.scrollLeft)+"px";sp.dataset.col=col;sp.dataset.pitch=_pitch;
    months.appendChild(sp);
   }
  }
  c.parentNode.insertBefore(months,c);
  var sync=function(){
   months.querySelectorAll("span").forEach(function(sp){
    sp.style.left=((+sp.dataset.col)*(+sp.dataset.pitch||14)-c.scrollLeft)+"px";
   });
  };
  c.addEventListener("scroll",sync,{passive:true});sync();
  if(!cells.length){
   var hint=document.createElement("p");hint.className="hint";
   hint.textContent="No recorded activity yet — a short session today starts the grid.";
   c.parentNode.insertBefore(hint,c.nextSibling);
  }
 });
}
/* ---------- dialogs X (all except schedule confirm) ---------- */
function paintDialogs(){
 document.querySelectorAll("dialog").forEach(function(d){
  if(d.querySelector(".dlg-x,.dlg-x2"))return;
  var b=document.createElement("button");b.type="button";b.className="dlg-x2";
  b.textContent="×";b.setAttribute("aria-label","Close");b.title="Close";
  b.style.cssText="position:absolute;top:8px;right:8px;z-index:5";
  b.onclick=function(){try{d.close()}catch(e){d.removeAttribute("open")}};
  d.appendChild(b);
 });
 var tour=$("tour");
 if(tour&&!tour.querySelector(".tour-x")){
  var x=document.createElement("button");x.type="button";
  x.className="dlg-x2 tour-x";x.textContent="×";
  x.setAttribute("aria-label","Close tour");x.title="Close tour";
  x.onclick=function(){var sk=$("tourSkip");if(sk)sk.click()};
  tour.appendChild(x);
 }
 [["b1pClose","Close B1–B2 study"],["opClose","Close Studio"]].forEach(function(pair){
  var b=$(pair[0]);
  if(b&&b.textContent.trim()!=="×"){
   b.textContent="×";b.classList.add("dlg-x2");
   b.setAttribute("aria-label",pair[1]);b.title=pair[1];
  }
 });
 var skip=$("schedSkipModal");
 if(skip&&!skip.querySelector(".dlg-x2")){
  var dlg=skip.querySelector(".sched-dialog");
  if(dlg){
   var xb=document.createElement("button");xb.type="button";xb.className="dlg-x2";
   xb.textContent="×";xb.setAttribute("aria-label","Close");xb.title="Close";
   xb.style.cssText="position:absolute;top:8px;right:8px";
   xb.onclick=function(){var c=skip.querySelector("[data-sched-cancel]");if(c)c.click()};
   dlg.appendChild(xb);
  }
 }
}
/* ---------- Entry Test always reachable (mobile too) ---------- */
function paintEntry(){
 var card=$("homeProgress"),old=$("entryHomeBtn");
 if(old&&card&&!card.contains(old))old.closest(".actions")?.remove();
 if(card&&!$("entryHomeBtn")){
  var row=document.createElement("div");row.className="actions";
  row.innerHTML='<button class="btn sm" id="entryHomeBtn" type="button">B1 Entry Test</button>'+
   '<span class="hint">Open every day — the only way to unlock B1.</span>';
  card.appendChild(row);
  row.querySelector("#entryHomeBtn").onclick=function(e){
   e.stopPropagation();
   if(window.__ksbB1Plus&&window.__ksbB1Plus.open)window.__ksbB1Plus.open("entry");
  };
 }
}
/* ---------- init: re-render Home after schedule loads, restore tab ---------- */
var paintQueued=false;
function queuePaint(){
 if(paintQueued)return;paintQueued=true;
 requestAnimationFrame(function(){paintQueued=false;
  try{paint();paintDialogs();paintContrib()}catch(e){}
 });
}
function init(){
 try{
  var hash=(location.hash||"").replace("#","").toLowerCase();
  var _alias2={stats:"practice/progress",progress:"practice/progress",backup:"practice/backup",mistakes:"practice/mistakes",dictation:"practice/dictation",game:"practice/game"};
  var _route2=_alias2[hash]||hash;
  var _savedTab=window.__ksbTab,_s0=sch();
  /* URL hash wins over last-tab restore (deep link must land where it says) */
  if(!_route2&&window.restoreTab&&(!_s0||_s0.free()||["strengths","progress","dictation","vocab"].includes(_savedTab)||_s0.allowed(_savedTab)))
   window.restoreTab();
  if(_route2&&_route2!=="home"&&window.__ksbApp)window.__ksbApp.showScreen(_route2,false);
  /* Home itself is rendered once by the integrator-3 owner. */
 }catch(e){}
 paint();paintDialogs();
 var bodyObs=new MutationObserver(function(records){
  var relevant=records.some(function(r){
   if(r.type==="attributes"&&r.oldValue===(r.target.getAttribute&&r.target.getAttribute(r.attributeName)))return false;
   var t=r.target.nodeType===1?r.target:r.target.parentElement;
   return t&&t.closest&&t.closest("#b1pOverlay,#opOverlay,#hubSheet,#screen-assignments,#practiceCard,dialog,#tour,#schedSkipModal,#bottomnav");
  });
  if(relevant)queuePaint();
 });
 bodyObs.observe(document.body,{childList:true,subtree:true,
  attributes:true,attributeOldValue:true,
  attributeFilter:["hidden","class","aria-selected"]});
 document.addEventListener("click",function(){queuePaint()},true);
 window.addEventListener("hashchange",function(){queuePaint()});
}
window.__ksbIntegrator2={paint:paint,orderHome:orderHome,
 paintContrib:paintContrib,paintEntry:paintEntry,free:free};
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",init);
else init();
})();


(function(){
"use strict";
/* Integrator 3 (2026-12-28): single Home render owner.
   Final Home = 8 cards, always in this order:
   Continue, schedule, dictation, Today queue, Study time,
   A2->B1 progress, Streak & XP, monthly benchmark.
   renderDashboard (base+wrapper) calls assemble() synchronously in
   the same task, so inject + order + declutter + decorate + dock all
   land before the next paint — no load/return cascade, no timed
   repaints. One MutationObserver (microtask, pre-paint) catches
   injector-internal card replaces (markDone, bench save, dictation
   finish, study numbers) and re-assembles idempotently; when Home is
   already final, assemble writes nothing. */
function $(id){return document.getElementById(id)}
var assembling=false;
function assemble(){
 if(assembling)return;
 var grid=$("dashGrid");if(!grid)return;
 assembling=true;
 try{
  /* Injectors are sig-guarded: current cards are left untouched. */
  try{if(window.__ksbSchedule)window.__ksbSchedule.injectToday(false)}catch(e){}
  try{if(window.__ksbDictation)window.__ksbDictation.paintHome()}catch(e){}
  try{if(window.__ksbPlus)window.__ksbPlus.paintHome()}catch(e){}
  try{if(window.__ksbB1Plus)window.__ksbB1Plus.injectHomeStudy(false)}catch(e){}
  try{if(window.__ksbABG)window.__ksbABG.injectHomeBenchmark(false)}catch(e){}
  try{if(window.__ksbIntegrator2&&window.__ksbIntegrator2.paintEntry)
   window.__ksbIntegrator2.paintEntry()}catch(e){}
  try{if(window.__ksbHomeDeclutter)window.__ksbHomeDeclutter.apply()}catch(e){}
  /* One order owner. Fragment swap only when membership/order
     actually differs, so idle and return-to-Home keep node identity,
     focus and scroll. */
  var cont=grid.querySelector(".continue-card"),streak=null;
  Array.prototype.forEach.call(grid.children,function(c){
   if(!streak&&/Streak & XP/.test(c.textContent||"")&&
      !c.classList.contains("continue-card"))streak=c;
  });
  var want=[cont,$("schedToday"),$("dictHomeCard"),$("opHomeCard"),
   $("b1pHomeStudy"),$("homeProgress"),streak,$("abgBenchHome")]
   .filter(function(c){return c&&c.parentNode===grid});
  var extras=Array.prototype.filter.call(grid.children,function(c){
   return want.indexOf(c)<0&&c.id!=="homeGameCard"});
  var final=want.concat(extras);
  var cur=Array.prototype.slice.call(grid.children);
  var same=cur.length===final.length&&
   cur.every(function(c,i){return c===final[i]});
  if(!same){
   var frag=document.createDocumentFragment();
   final.forEach(function(c){frag.appendChild(c)});
   grid.replaceChildren(frag);
  }
  /* Decorate + dock in the same frame as the order swap. */
  try{if(window.__ksbHomeC)window.__ksbHomeC.decorate()}catch(e){}
  try{if(window.__ksbHomeD)window.__ksbHomeD.paint()}catch(e){}
  try{if(window.__ksbIntegrator2&&window.__ksbIntegrator2.paintContrib)
   window.__ksbIntegrator2.paintContrib()}catch(e){}
 }finally{assembling=false}
}
window.__ksbHomeAssemble=assemble;
window.__ksbHomeOwner={assemble:assemble};
window.__ksbHomeOwnerReady=true;
document.documentElement.classList.add("ksb-home-ready");
var grid=$("dashGrid");
if(grid&&window.MutationObserver){
 new MutationObserver(function(records){
  if(assembling)return;
  var relevant=records.some(function(r){
   var t=r.target.nodeType===1?r.target:r.target.parentElement;
   if(!t)return true;
   if(t===grid)return true;
   return !(t.closest&&t.closest(".hc-head,.sched-lock,.lock-ic,.contrib,.contrib-months"));
  });
  if(relevant)assemble();
 }).observe(grid,{childList:true,subtree:true,characterData:true,
  attributes:true,
  attributeFilter:["class","hidden","aria-expanded","aria-valuenow","aria-valuemax"]});
}
document.addEventListener("visibilitychange",function(){
 if(!document.hidden)assemble();
});
window.addEventListener("pageshow",assemble);
/* First render: exactly one, now that schedule/injectors exist.
   The base init deferred it while the document was loading, so the
   first paint is already the final 8 cards. */
var home=$("screen-home");
if(home&&home.classList.contains("on")&&window.__ksbApp&&
   window.__ksbApp.renderDashboard){
 window.__ksbApp.renderDashboard();
}else{
 assemble();
}
})();


/* Sidebar polish: regroup B1-B2 under Progress, distinct icon, readable locks
   with unlock-day pill, rail tooltips restored. No gating changes. */
(function(){
"use strict";
var side=document.getElementById("side");if(!side)return;
var LOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
var LAYERS='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>';
var DAYS={Monday:"Mon",Tuesday:"Tue",Wednesday:"Wed",Thursday:"Thu",Friday:"Fri",Saturday:"Sat",Sunday:"Sun"};
var busy=false;
function polish(){
 if(busy)return;busy=true;
 try{
  var logo=side.querySelector(".logo");
  if(logo){
   if(!logo.title)logo.title="오늘의 문장";
   var small=logo.querySelector("small");
   if(small&&small.textContent!=="Today's sentence")small.textContent="Today's sentence";
  }
  var heads=side.querySelectorAll(".side-h"),dataH=null;
  heads.forEach(function(h){if(h.textContent.trim()==="Your data")dataH=h});
  if(dataH&&dataH.textContent!=="More")dataH.textContent="More";
  var b=document.getElementById("b1pNav");
  if(b){
   var ic=b.querySelector(".side-ic");
   if(ic&&ic.dataset.layers!=="1"){ic.innerHTML=LAYERS;ic.dataset.layers="1"}
   if(!b.classList.contains("sched-locked")&&b.title!=="B1–B2 study")b.title="B1–B2 study";
   if(dataH&&b.parentNode===side&&b.nextElementSibling!==dataH)side.insertBefore(b,dataH);
  }
  side.querySelectorAll(".navitem,.side-link").forEach(function(el){
   var locked=el.classList.contains("sched-locked");
   if(locked){
    var lock=el.querySelector(".sched-lock");
    if(lock&&lock.dataset.svg!=="1"){lock.innerHTML=LOCK;lock.dataset.svg="1";lock.setAttribute("aria-hidden","true")}
    var m=/Unlocks (\w+)/.exec(el.title||"");
    var day=m?DAYS[m[1]]:null;
    var pill=el.querySelector(".lock-day");
    if(day&&!pill){pill=document.createElement("span");pill.className="lock-day";pill.textContent=day;el.appendChild(pill)}
    else if(day&&pill&&pill.textContent!==day)pill.textContent=day;
    else if(!day&&pill)pill.remove();
   }else{
    var stale=el.querySelector(".lock-day");if(stale)stale.remove();
    if(!el.title){
     var lbl=el.querySelector(".lbl");
     el.title=el.getAttribute("aria-label")||(lbl?lbl.textContent.trim():"");
    }
   }
  });
 }catch(e){}
 busy=false;
}
polish();
try{
 var raf=false;
 new MutationObserver(function(){
  if(raf)return;raf=true;
  requestAnimationFrame(function(){raf=false;polish()});
 }).observe(side,{childList:true,subtree:true,attributes:true,attributeFilter:["class","title"]});
}catch(e){}
/* Keep heatmap tooltips + Stats day list on canonical minutes after
   manual adjustments, without re-rendering Home cards. */
var lastStudySig="";
function refreshStudySurfaces(){
 try{
  if(!window.__ksbDayMinutes)return;
  var sig=window.__ksbAmsToday()+":"+window.__ksbDayMinutes(window.__ksbAmsToday())+":"+document.querySelectorAll(".contrib .cg[data-tip]").length;
  if(sig===lastStudySig)return;lastStudySig=sig;
   try{if(window.__ksbB1Plus&&window.__ksbB1Plus.refreshStudyUI)
    window.__ksbB1Plus.refreshStudyUI()}catch(e){}
  document.querySelectorAll(".contrib-cap").forEach(function(cap){
   var mins=window.__ksbDayMinutes(window.__ksbAmsToday());
   var txt=cap.textContent.replace(/today \d+ min/,"today "+mins+" min");
   if(cap.textContent!==txt)cap.textContent=txt;});
  document.querySelectorAll(".contrib .cg[data-tip]").forEach(function(c){
   var k=(c.dataset.tip||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(k))return;
   var mins=window.__ksbDayMinutes(k),tip=k+" \u00b7 "+mins+" min";
   if(c.dataset.tip!==tip){c.dataset.tip=tip;c.setAttribute("aria-label",tip)}
   var lv=mins>=20?4:mins>=10?3:mins>=3?2:mins>0?1:0;
   var cur=Number((/\bl(\d)\b/.exec(c.className)||[])[1]||0);
   if(lv!==cur)c.className=c.className.replace(/\bl\d\b/,"l"+lv);
  });
  document.querySelectorAll(".timebox .sitem").forEach(function(li){
   var k=(li.querySelector("span")||{}).textContent,b=li.querySelector("b");
   if(b&&/^\d{4}-\d{2}-\d{2}$/.test(k||"")){
    var mins=window.__ksbDayMinutes(k);
    var txt=mins>=1440?Math.floor(mins/1440)+" day "+Math.floor(mins%1440/60)+" hrs "+(mins%60)+" min":
      mins>=60?Math.floor(mins/60)+(Math.floor(mins/60)===1?" hr ":" hrs ")+(mins%60)+" min":mins+" min";
    if(b.textContent!==txt)b.textContent=txt;
   }
  });
 }catch(e){}
}
refreshStudySurfaces();
setInterval(()=>{if(document.visibilityState==="visible")refreshStudySurfaces()},15000);
try{var grid=document.getElementById("dashGrid");
 if(grid)new MutationObserver(function(){refreshStudySurfaces()})
  .observe(grid,{childList:true,subtree:true,characterData:true});}catch(e){}
window.__ksbSidebarPolish=polish;
})();

(function(){"use strict";
function paint(){
 /* More locks: aria + unlock pill */
 document.querySelectorAll("#dpMoreMenu .dp-item").forEach(function(it){
  var tab=document.querySelector('.tab[data-tab="'+(it.dataset.tab||it.dataset.mode||"")+'"]');
  var locked=it.classList.contains("sched-locked")||(tab&&tab.classList.contains("sched-locked"));
  if(locked){if(it.getAttribute("aria-disabled")!=="true")it.setAttribute("aria-disabled","true");if(tab&&tab.title&&it.title!==tab.title)it.title=tab.title;
   if(!it.querySelector(".unlock-pill")&&tab&&tab.title){var m=/Saturday|Sunday|Monday|Tuesday|Wednesday|Thursday|Friday/.exec(tab.title);
    if(m){var sp=document.createElement("span");sp.className="unlock-pill";sp.textContent=m[0].slice(0,3);it.appendChild(sp)}}}
 });
 document.querySelectorAll("#mpMoreSheet .mp-chip,#mpChips .mp-chip").forEach(function(c){
  if(c.classList.contains("sched-locked")){if(c.getAttribute("aria-disabled")!=="true")c.setAttribute("aria-disabled","true");
   if(!c.getAttribute("aria-label"))c.setAttribute("aria-label",c.textContent.replace(/\s+/g," ").trim()+" locked")}
 });
 /* voice rows dim inactive engine + test disabled when no builtin */
 var eng=window.KoreanAudio&&KoreanAudio.getEngine?KoreanAudio.getEngine():"supertonic";
 document.querySelectorAll("#settingsBox .setrow").forEach(function(r){
  var t=r.textContent||"";
  if(/Gemini TTS voice|Gemini API key/.test(t))r.classList.toggle("engine-off",eng!=="gemini");
  if(/Supertonic voice/.test(t))r.classList.toggle("engine-off",eng!=="supertonic");
 });
 var tt=document.getElementById("ttsTest");
 if(tt&&window.KoreanAudio){
  var canTest=KoreanAudio.has&&KoreanAudio.has("안녕하세요");
  if(tt.disabled===!!canTest)tt.disabled=!canTest;
  var title=canTest?"":"Test disabled — tap Download voice above, or add a Gemini key first";
  if(tt.title!==title)tt.title=title;
  var out=document.getElementById("ttsTestOut");
  if(out&&!canTest&&!/^Test disabled/.test(out.textContent||"")&&!/^Testing/.test(out.textContent||""))
   out.textContent=title;
  if(out&&canTest&&/^Test disabled/.test(out.textContent||""))out.textContent=""}
 document.querySelectorAll("#courseRoot .fixit-btn").forEach(function(b){if(!b.closest(".example"))b.remove()});
 /* duplicate Build ghost when Continue is Build */
 var cont=document.querySelector(".continue-card");
 if(cont){var primary=cont.querySelector(".btn.primary");
  cont.querySelectorAll("button").forEach(function(b){
   if(b!==primary&&primary&&b.textContent.trim()===primary.textContent.trim()&&b.style.display!=="none")b.style.display="none"})}
}
var t=null;function queue(){clearTimeout(t);t=setTimeout(paint,80)}
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
document.addEventListener("click",function(e){
 queue();
},true);
document.querySelectorAll("#courseRoot .fixit-btn").forEach(function(b){if(!b.closest(".example"))b.remove()});
paint();
})();

(function(){"use strict";
function paintNav(){
 try{
  var cur=window.__screen||"home";
  document.querySelectorAll("#side [data-screen]").forEach(function(b){
   var on=b.dataset.screen===cur;
   if(cur==="practice"&&(window.__ksbTabName==="progress"||window.__ksbTabName==="backup"||window.__ksbTabName==="vocab"))on=false;
   if(b.classList.contains("on")!==on)b.classList.toggle("on",on);
   if(on){if(b.getAttribute("aria-current")!=="page")b.setAttribute("aria-current","page")}
   else if(b.hasAttribute("aria-current"))b.removeAttribute("aria-current");
  });
  var g=document.getElementById("settingsBtn");
  if(g){var gon=cur==="settings";if(g.classList.contains("on")!==gon)g.classList.toggle("on",gon)}
 }catch(e){}
}
function heatmap(){
 try{
  document.querySelectorAll(".contrib").forEach(function(g){
   var cols=g.querySelectorAll(".cg").length;if(!cols)return;
   var weeks=Math.max(1,Math.round(cols/7));
   var w=g.parentElement?g.parentElement.clientWidth:0;
   if(w>200&&weeks<14){
    var cell=Math.max(11,Math.min(26,Math.floor((w-40)/weeks)-3));
    var v=cell+"px";
    if(g.style.getPropertyValue("--cg")!==v)g.style.setProperty("--cg",v);
   }
  });
 }catch(e){}
}
function dedupeCourse(){
 try{
  var cont=document.querySelector(".continue-card .btn.primary,.continue-card .btn.speak");
  var sched=document.getElementById("schedToday");
  if(!cont||!sched)return;
  if(!/course/i.test(cont.textContent))return;
  sched.querySelectorAll("button").forEach(function(b){
   if(/^✓?\s*Course$/.test(b.textContent.trim())&&b.style.display!=="none")b.style.display="none";
  });
 }catch(e){}
}
function paint(){if(window.__ksbPaintNav)window.__ksbPaintNav();dedupeCourse()}
var t=null;function queue(){clearTimeout(t);t=setTimeout(paint,90)}
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
document.addEventListener("click",function(e){
 queue();setTimeout(paint,350);
 var q=e.target.closest&&e.target.closest("#qNext");
 if(q)setTimeout(function(){
  var first=document.querySelector("#pq .opt:not(:disabled)");
  if(first&&document.activeElement===document.body)first.focus({preventScroll:true});
 },120);
},true);
window.addEventListener("hashchange",queue);

paint();
})();

(function(){"use strict";
/* Predict reveal (persistent on pq via re-render class removal + flag in DOM dataset) */
document.addEventListener("click",function(e){
 var tr=e.target.closest&&e.target.closest("#pane-predict .translation.blur-en-wrap,#ss .translation.blur-en-wrap");
 if(tr){tr.classList.remove("blur-en-wrap");tr.removeAttribute("role");tr.removeAttribute("tabindex");tr.removeAttribute("aria-label");tr.removeAttribute("title");var h=tr.querySelector(".blur-hint");if(h)h.remove();
  try{if(window.__ksbPredictQ)window.__ksbPredictQ.enRevealed=true}catch(_){}}
},true);
document.addEventListener("keydown",function(e){
 var tr=e.target&&e.target.closest&&e.target.closest(".translation.blur-en-wrap");
 if(tr&&(e.key==="Enter"||e.key===" ")){e.preventDefault();tr.click()}

});
/* Course resume clamp: if Homework step visible but checks not done, click Checks/Vocab tab */
function clampCourse(){if(window.__screen!=="course")return;
 var hw=document.querySelector('[data-course-step="homework"].on');
 if(hw&&hw.disabled){var t=document.querySelector('[data-course-step="checks"]:not(:disabled)')||document.querySelector('[data-course-step="vocab"]');if(t)t.click()}
}
var t=null;function queue(){clearTimeout(t);t=setTimeout(function(){clampCourse()},90)}
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
/* cross-tab theme */
window.addEventListener("storage",function(e){
 if(e.key==="ksb_theme"&&e.newValue&&window.__ksbSetThemeMode)window.__ksbSetThemeMode(e.newValue);
});
clampCourse();
})();

(function(){"use strict";
var GROUP={diary:"Writing",fix:"Grammar & Story",game:"Extras",strengths:"Extras",progress:"Extras",backup:"Extras",predict:"Grammar & Story",clause:"Grammar & Story",modifier:"Grammar & Story",story:"Grammar & Story",a2b1:"Grammar & Story"};
function regroup(menu,labelSel,itemSel){
 if(!menu)return;var items=[].slice.call(menu.querySelectorAll(itemSel));if(!items.length)return;
 var sig=items.map(function(b){return b.dataset.tab}).join(",");
 if(menu.dataset.regroupSig===sig&&menu.querySelector(labelSel))return;menu.dataset.regroupSig=sig;
 menu.querySelectorAll(".dp-grid,.mp-grid").forEach(function(x){if(!x.children.length)x.remove()});
 var groups={},order=[];
 items.forEach(function(b){var g=GROUP[b.dataset.tab]||"Core Practice";if(!groups[g]){groups[g]=[];order.push(g)}groups[g].push(b)});
 menu.querySelectorAll(labelSel).forEach(function(x){x.remove()});
 order.sort(function(a,b){return ["Core Practice","Writing","Grammar & Story","Extras"].indexOf(a)-["Core Practice","Writing","Grammar & Story","Extras"].indexOf(b)});
 order.forEach(function(g){var lab=document.createElement("div");lab.className=labelSel.slice(1);lab.textContent=g;menu.appendChild(lab);
  var grid=document.createElement("div");grid.className=menu.id==="dpMoreMenu"?"dp-grid":"mp-grid";menu.appendChild(grid);
  groups[g].forEach(function(b){grid.appendChild(b)})});
}
function fixMore(){regroup(document.getElementById("dpMoreMenu"),".dp-group-label",".dp-item");
 var sheet=document.querySelector(".mp-body");if(sheet)regroup(sheet,".mp-group-label",".mp-chip,button[data-tab]");}
function navClean(){
 var cur=window.__screen||"home",tab=window.__ksbTabName;
 document.querySelectorAll("#side [data-screen]").forEach(function(b){
  var on=b.dataset.screen===cur;if(cur==="practice"&&(tab==="progress"||tab==="backup"))on=false;
  if(b.classList.contains("on")!==on)b.classList.toggle("on",on)});
 var bk=document.getElementById("backupBtn");if(bk)bk.classList.toggle("on",cur==="practice"&&tab==="backup");
 var st=document.querySelector("#side [data-stats]");if(st)st.classList.toggle("on",cur==="practice"&&tab==="progress");
}
function recovery(){
 try{var saved=JSON.parse(localStorage.getItem("ksb_saved")||"[]");if(saved.length)return;
  var snaps=JSON.parse(localStorage.getItem("ksb_snaps")||"[]");
  var hit=(snaps||[]).find(function(x){return x&&x.d&&Array.isArray(x.d.saved)&&x.d.saved.length});
  var host=document.getElementById("slist");if(!host||document.getElementById("savedRecovery"))return;
  var li=document.createElement("li");li.id="savedRecovery";li.className="empty-saved";
  li.innerHTML=hit?("Found "+hit.d.saved.length+" saved sentence(s) in a snapshot. "):"No saved sentences found in snapshots. ";
  if(hit){var b=document.createElement("button");b.className="btn sm primary";b.type="button";b.textContent="Restore saved sentences";
   b.onclick=function(){var cur=[];try{cur=JSON.parse(localStorage.getItem("ksb_saved")||"[]")}catch(e){}
    var ids=new Set(cur.map(function(x){return x.id||x.ko+"|"+x.en}));
    hit.d.saved.forEach(function(x){if(x&&x.ko&&!ids.has(x.id||x.ko+"|"+x.en))cur.push(x)});
    localStorage.setItem("ksb_saved",JSON.stringify(cur));location.reload()};
   li.appendChild(b)}
  host.appendChild(li)}catch(e){}
}
var t=null;function queue(){clearTimeout(t);t=setTimeout(function(){fixMore();if(window.__ksbPaintNav)window.__ksbPaintNav();recovery()},80)}
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
document.addEventListener("click",queue,true);window.addEventListener("hashchange",queue);
window.addEventListener("pageshow",function(e){if(e.persisted){try{var b=window.__ksbSyncBridge;if(b&&b.collect&&b.merge&&b.applyInPlace){var local=b.collect();b.applyInPlace(b.merge(local,local))}}catch(_){}queue()}});
queue();
})();


(function(){
 // paintNavActive is sole nav owner (sidebar+bottom hub both .on by design); no stripper.
 // Banner: don't pin over scrolled content — cap + dismiss already; move toast above dock measured
 function dockH(){var d=document.getElementById("hcDock");if(d&&d.classList.contains("on"))document.documentElement.style.setProperty("--hc-dock-h",d.offsetHeight+"px")}
 setInterval(dockH,1000);
 var st=document.createElement("style");st.textContent="";
 document.head.appendChild(st);
})();

(function(){"use strict";
var t=null;
function 과제Search(){
 var filters=document.querySelector(".asg-filters");if(!filters||document.getElementById("asgSearch"))return;
 var row=document.createElement("div");row.className="asg-searchrow";
 row.innerHTML='<input id="asgSearch" type="search" placeholder="Search 과제 — title, channel, topic…" aria-label="Search assignments"><button class="btn sm ghost" id="asgSearchClear" type="button" hidden>Clear</button><span class="hint" id="asgSearchCount" role="status"></span>';
 filters.parentNode.insertBefore(row,filters);
 var inp=row.querySelector("#asgSearch"),clear=row.querySelector("#asgSearchClear"),count=row.querySelector("#asgSearchCount");
 function apply(){
  var q=inp.value.trim().toLowerCase();clear.hidden=!q;var shown=0;
  document.querySelectorAll(".asg-card,.asg-item,[data-asg-open],[data-asg-id]").forEach(function(c){
   var hit=!q||c.textContent.toLowerCase().includes(q);
   if(c.classList.contains("asg-card")||c.closest(".asg-grid")){c.style.display=hit?"":"none";if(hit)shown++}
  });
  // hide empty section headings/grids
  document.querySelectorAll(".asg-sec,.asg-section").forEach(function(sec){
   var any=[].some.call(sec.querySelectorAll(".asg-card"),function(c){return c.style.display!=="none"});
   sec.style.display=any?"":"none"});
  count.textContent=q?(shown+" matching assignment"+(shown===1?"":"s")):"";
  var empty=document.getElementById("asgSearchEmpty");
  if(q&&!shown&&!empty){empty=document.createElement("p");empty.id="asgSearchEmpty";empty.className="hint";empty.textContent="No assignments match that search.";row.after(empty)}
  if(empty&&(!q||shown))empty.remove();
 }
 inp.addEventListener("input",function(){clearTimeout(inp._d);inp._d=setTimeout(apply,120)});
 inp.addEventListener("keydown",function(e){if(e.key==="Escape"){inp.value="";apply()}});
 clear.onclick=function(){inp.value="";apply();inp.focus()};
}
function b1Demote(){
 var btn=document.getElementById("entryHomeBtn");if(!btn)return;
 var card=document.getElementById("homeProgress");var txt=card?card.textContent:"";
 var m=txt.match(/(\d+)%/);var pct=m?+m[1]:0;
 var low=pct<50;btn.classList.toggle("ghost",low);btn.classList.toggle("sm",true);
 var hint=btn.parentNode&&btn.parentNode.querySelector(".hint");
 if(hint)hint.textContent=low?"Later — solid A2 first. Open every day if you want to try.":"Open every day — the only way to unlock B1.";
}
function micBadges(){
 document.querySelectorAll(".mic-badge,.ksb-mic-badge,[class*=mic-badge]").forEach(function(b){
  var s=(b.textContent||"").trim().toLowerCase();b.setAttribute("aria-hidden","true");b.dataset.state=s;
  var map={idle:"",listening:"Listening…",interim:"Listening…",finalizing:"Check what you heard",fallback:"",unsupported:"Type instead","requesting-mic":"Asking for mic…"};
  if(map[s]!=null&&b.textContent!==map[s])b.textContent=map[s];
 });
}
function dictationQoL(){
 var pane=document.getElementById("pane-dictation");
 // clear stale sr announcement when leaving dictation
 if(pane&&pane.hidden){var sr=document.getElementById("sr");if(sr&&/answer is|Not quite/i.test(sr.textContent))sr.textContent=""}
 var play=document.getElementById("dictPlay");
 if(play&&pane&&!pane.hidden&&!play.dataset.qolAuto){
  // if item rendered but no plays yet and Play not primary, emphasise
  play.classList.add("primary");
 }
 var check=document.getElementById("dictCheck"),out=document.getElementById("dictOut");
 if(check&&out){var empty=!out.textContent.trim();check.disabled=false;check.title=empty?"Type what you heard first":"Check your answer"}
}
function geminiKeyNote(){
 var conv=document.getElementById("convKeyInput");
 if(conv&&!document.getElementById("convKeyNote")){
  var note=document.createElement("p");note.id="convKeyNote";note.className="hint";
  note.textContent="Gemini uses the same key as Sound & motion above — save it once there.";
  conv.parentNode&&conv.parentNode.appendChild(note);
 }
}
function ariaDedupe(){
 // bottom hub is section, not page: demote duplicate aria-current=page
 document.querySelectorAll("#bottomnav [aria-current='page']").forEach(function(b){b.setAttribute("aria-current","true")});
}
function run(){try{과제Search()}catch(e){}try{b1Demote()}catch(e){}try{micBadges()}catch(e){}try{dictationQoL()}catch(e){}try{geminiKeyNote()}catch(e){}try{ariaDedupe()}catch(e){}}
function queue(){clearTimeout(t);t=setTimeout(run,90)}
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
document.addEventListener("click",queue,true);window.addEventListener("hashchange",queue);run();
})();
