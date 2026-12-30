
/* 오늘의 문장 — Gemini TTS (gemini-3.8-flash-tts), browser-direct, no server.
   Audio is generated only when needed and cached in IndexedDB by model+voice+text.
   The API key lives only in this browser's localStorage (Settings), never in
   the app itself, backups, snapshots or logs. No embedded speech clips remain. */
(function(global){
 "use strict";
 var MODEL="gemini-3.8-flash-tts", FALLBACK_MODEL="gemini-3.8-flash-lite-tts";
 var KEY_LS="ksb_gemini_tts_key", VOICE_LS="ksb_gemini_tts_voice";
 var ENGINE_LS="ksb_audio_engine", BVOICE_LS="ksb_builtin_voice";
 var VOICES=["Kore","Puck","Aoede","Charon","Fenrir","Leda","Orus","Zephyr","Achernar","Achird","Algenib","Algieba","Alnilam","Autonoe","Callirrhoe","Despina","Enceladus","Erinome","Gacrux","Iapetus","Laomedeia","Pulcherrima","Rasalgethi","Sadachbia","Sadaltager","Schedar","Sulafat","Umbriel","Vindemiatrix","Zubenelgenubi"];
 var audio=null, token=0, settle=null, builtinSettle=null, activeClip=null, queue=[], busy=false, lastReq=0;
 var cachedKeys=new Set(), failed=new Map(), inFlight=new Map(), status={state:"idle",done:0,total:0,failed:0,lastError:""};
 function lsGet(k){try{return localStorage.getItem(k)||""}catch(e){return ""}}
 function lsSet(k,v){try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}
 function getKey(){return lsGet(KEY_LS).trim()}
 function getVoice(){var v=lsGet(VOICE_LS);return VOICES.indexOf(v)>=0?v:"Kore"}
 function clean(t){return String(t||"").replace(/\s+/g," ").trim()}
 function cacheKey(text,voice){return MODEL+"|"+(voice||getVoice())+"|"+clean(text).replace(/[.!?]+$/,"")}
 /* Supertonic is the primary engine (downloadable, offline). Gemini
    + cache stay as optional fallback. No device voice is used. */
 function getEngine(){return lsGet(ENGINE_LS)==="gemini"?"gemini":"supertonic"}
 function setEngine(v){stop();lsSet(ENGINE_LS,v==="gemini"?"gemini":"supertonic");failed.clear();lastPrepSig="";setStatus("idle")}
 function has(text){return !!clean(text)&&(stReady()||cachedKeys.has(cacheKey(text))||cachedKeys.has(stCacheKey(text))||(!!getKey()&&navigator.onLine!==false))}
 function ensureAudio(){if(!audio){audio=new Audio();audio.preload="auto"}return audio}
 function setStatus(state){status.state=state;try{global.dispatchEvent(new CustomEvent("ksb-tts-status",{detail:Object.assign({},status)}))}catch(e){} paintStatus()}
 function paintStatus(){
  if(!global.document||!document.body)return;
  var el=document.getElementById("ttsStatus");
  if(status.state==="idle"||(status.state==="ready"&&!status.failed)){if(el)el.remove();return}
  if(!el){el=document.createElement("div");el.id="ttsStatus";el.setAttribute("role","status");
   el.style.cssText="position:fixed;right:12px;bottom:76px;z-index:9999;max-width:min(440px,calc(100vw - 24px));background:var(--surface,#151b23);color:var(--text,#f0f6fc);border:1px solid var(--border,#3d444d);border-radius:6px;padding:8px 10px;font-size:13px;display:flex;gap:8px;align-items:center;overflow-wrap:anywhere";
   document.body.appendChild(el)}
  var label=status.state==="preparing"?("Preparing audio "+status.done+"/"+status.total+"…")
   :status.state==="failed"?("Audio failed for "+status.failed+" line"+(status.failed===1?"":"s")+(status.lastError?(" — "+status.lastError):"")+". Listening answers will not count as wrong.")
   :"Audio ready";
  el.innerHTML="<span></span>"+(status.state==="failed"?(failed.size?'<button type="button" class="btn sm" id="ttsRetry">Retry</button>':'<button type="button" class="btn sm" id="ttsRetry">Dismiss</button>'):"");
  el.firstChild.textContent=label;
  var r=document.getElementById("ttsRetry");if(r)r.onclick=function(){
   if(failed.size)retryFailed();else{status.lastError="";setStatus("idle")}};
 }
 /* IndexedDB cache */
 var dbp=null;
 function db(){if(dbp)return dbp;dbp=new Promise(function(res,rej){
  if(!global.indexedDB){rej(new Error("no-idb"));return}
  var rq=indexedDB.open("ksb-tts-cache",1),done=false;
  var timer=setTimeout(function(){if(!done){done=true;rej(new Error("audio cache timed out"))}},5000);
  rq.onupgradeneeded=function(){rq.result.createObjectStore("clips")};
  rq.onsuccess=function(){if(!done){done=true;clearTimeout(timer);res(rq.result)}};
  rq.onerror=function(){if(!done){done=true;clearTimeout(timer);rej(rq.error)}};
  rq.onblocked=function(){if(!done){done=true;clearTimeout(timer);rej(new Error("audio cache blocked"))}};
 });dbp.catch(function(){dbp=null});return dbp}
 function idbGet(k){return db().then(function(d){return new Promise(function(res,rej){
  var rq=d.transaction("clips","readonly").objectStore("clips").get(k);
  rq.onsuccess=function(){res(rq.result||null)};rq.onerror=function(){rej(rq.error)}})})}
 function idbPut(k,v){return db().then(function(d){return new Promise(function(res,rej){
  var rq=d.transaction("clips","readwrite").objectStore("clips").put(v,k);
  rq.onsuccess=function(){res()};rq.onerror=function(){rej(rq.error)}})})}
 function idbDelete(k){return db().then(function(d){return new Promise(function(res,rej){
  var rq=d.transaction("clips","readwrite").objectStore("clips").delete(k);
  rq.onsuccess=function(){cachedKeys.delete(k);res()};rq.onerror=function(){rej(rq.error)}})})}
 function idbClear(){return db().then(function(d){return new Promise(function(res,rej){
  var rq=d.transaction("clips","readwrite").objectStore("clips").clear();
  rq.onsuccess=function(){cachedKeys=new Set();res()};rq.onerror=function(){rej(rq.error)}})})}
 function parseCacheKey(k){var a=String(k||"").split("|");if(a.length<3)return null;
  return{model:a[0],voice:a[1],text:a.slice(2).join("|")}}
 function clipBytes(v){if(!v||typeof v!=="object")return null;var b=v.bytes;
  if(b instanceof Uint8Array)return b;
  if(b&&typeof ArrayBuffer!=="undefined"&&b instanceof ArrayBuffer)return new Uint8Array(b);
  if(Array.isArray(b)&&b.length&&b.every(function(x){return Number.isInteger(x)&&x>=0&&x<=255}))return new Uint8Array(b);
  return null}
 function validClip(v){var b=clipBytes(v);return !!(b&&b.length>0&&b.length<=8388608)}
 function idbList(){return db().then(function(d){return new Promise(function(res,rej){
  var out=[],rq=d.transaction("clips","readonly").objectStore("clips").openCursor();
  rq.onsuccess=function(){var c=rq.result;if(!c){res(out);return}
   var v=c.value,b=clipBytes(v),pk=parseCacheKey(c.key);
   out.push({key:String(c.key),model:pk?pk.model:"",voice:pk?pk.voice:"",
    text:pk?pk.text:String(c.key),mime:(v&&typeof v.mime==="string")?v.mime:"",
    size:b?b.length:0,at:(v&&isFinite(+v.at))?+v.at:0,valid:validClip(v)&&!!pk});
   c.continue()};
  rq.onerror=function(){rej(rq.error)}})})}
 function idbPutMany(entries){return db().then(function(d){return new Promise(function(res,rej){
  var tx=d.transaction("clips","readwrite"),store=tx.objectStore("clips");
  entries.forEach(function(e){store.put({bytes:e.bytes,mime:e.mime,at:e.at||Date.now()},e.key)});
  tx.oncomplete=function(){entries.forEach(function(e){cachedKeys.add(e.key)});res(entries.length)};
  tx.onerror=function(){rej(tx.error)};tx.onabort=function(){rej(tx.error||new Error("import aborted"))}})})}
 function refreshCached(){return db().then(function(d){return new Promise(function(res){
  var rq=d.transaction("clips","readonly").objectStore("clips").getAllKeys();
  rq.onsuccess=function(){cachedKeys=new Set(rq.result||[]);res()};rq.onerror=function(){res()}})}).catch(function(){})}
 refreshCached();
 function b64bytes(b64){var bin=atob(b64),out=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
 function playable(bytes,mime){
  /* Gemini 3.8 unary returns WAV; wrap headerless PCM (24kHz 16-bit mono) if needed. */
  if(bytes.length>12&&bytes[0]===0x52&&bytes[1]===0x49&&bytes[2]===0x46&&bytes[3]===0x46)
   return{bytes:bytes,mime:"audio/wav"};
  if(mime&&/mpeg|mp3|ogg|opus/.test(mime))return{bytes:bytes,mime:mime};
  var rate=24000,n=bytes.length,wav=new Uint8Array(44+n),dv=new DataView(wav.buffer);
  function wstr(o,t){for(var i=0;i<t.length;i++)wav[o+i]=t.charCodeAt(i)}
  wstr(0,"RIFF");dv.setUint32(4,36+n,true);wstr(8,"WAVEfmt ");dv.setUint32(16,16,true);
  dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,rate,true);
  dv.setUint32(28,rate*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);
  wstr(36,"data");dv.setUint32(40,n,true);wav.set(bytes,44);
  return{bytes:wav,mime:"audio/wav"};
 }
 function extractAudio(json){
  var found=null;
  (function walk(x){if(found||!x||typeof x!=="object")return;
   if(x.type==="audio"&&typeof x.data==="string"&&x.data.length>100){found=x;return}
   if(x.inlineData&&typeof x.inlineData.data==="string"&&x.inlineData.data.length>100){found={data:x.inlineData.data,mime_type:x.inlineData.mimeType};return}
   if(x.inline_data&&typeof x.inline_data.data==="string"&&x.inline_data.data.length>100){found={data:x.inline_data.data,mime_type:x.inline_data.mime_type};return}
   Object.keys(x).forEach(function(k){walk(x[k])})})(json);
  return found;
 }
 function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
 function apiError(statusCode,bodyText){
  var msg="",code="";
  try{var j=JSON.parse(bodyText||"{}");var e=j.error||j;
   msg=e.message||"";code=[e.code,e.status].filter(function(x,i,arr){return x&&arr.indexOf(x)===i}).join(" ");
   var det=(e.details||[]).map(function(d){return d.retryDelay||""}).filter(Boolean)[0];
   if(det)msg+=" (retry in "+det+")";
  }catch(x){msg=String(bodyText||"").slice(0,240)}
  var err=new Error("Gemini TTS HTTP "+statusCode+(code&&String(code)!==String(statusCode)?" "+code:"")+(msg?": "+msg:""));
  err.httpStatus=statusCode;err.fatal=[400,401,403,404].indexOf(statusCode)>=0;err.message=err.message.replace(/AIza[0-9A-Za-z_-]+/g,"[key]").replace(/AQ\.[0-9A-Za-z_-]+/g,"[key]");return err;
 }
 function requestOnce(text,model,spacingMs,opts){
  opts=opts||{};
  if(!getKey()){var e=new Error("no-key");e.friendly="No Gemini API key saved in Settings";return Promise.reject(e)}
  /* Free-tier TTS is only a few requests/minute: space calls ~21s apart
     instead of the old 3.2s, which burned the quota and failed every line.
     The wait is cancellable (pause/cancel pre-download) before any quota
     is spent; an abort signal can also stop an in-flight fetch. */
  var wait=Math.max(0,(spacingMs||0)-(Date.now()-lastReq));
  function waitStep(left){
   if(opts.cancelled&&opts.cancelled()){var ce=new Error("cancelled");ce.cancelled=true;return Promise.reject(ce)}
   if(left<=0)return Promise.resolve();
   var step=Math.min(left,200),t0=Date.now();
   return sleep(step).then(function(){return waitStep(left-(Date.now()-t0))});
  }
  return waitStep(wait).then(function(){
   if(opts.cancelled&&opts.cancelled()){var ce=new Error("cancelled");ce.cancelled=true;throw ce}
   var key=getKey();
   if(!key){var ke=new Error("no-key");ke.friendly="No Gemini API key saved in Settings";throw ke}
   lastReq=Date.now();
   var ctl=(!opts.signal&&typeof AbortController!=="undefined")?new AbortController():null;
   var timer=ctl?setTimeout(function(){ctl.abort()},30000):null;
   var clearTimer=function(){if(timer)clearTimeout(timer)};
   return fetch("https://generativelanguage.googleapis.com/v1beta/interactions",{
    method:"POST",signal:opts.signal||(ctl?ctl.signal:undefined),
    headers:{"Content-Type":"application/json","x-goog-api-key":key},
    body:JSON.stringify({model:model,
     input:[{type:"user_input",content:[{type:"text",text:clean(text),
       annotations:[{type:"speech_metadata",style:"natural, clear Korean pronunciation at a steady learning pace"}]}]}],
     response_format:{type:"audio"},
     generation_config:{speech_config:[{voice:opts.voice||getVoice()}]}})
   }).then(function(res){clearTimer();return res},function(e){
     clearTimer();
     if(e&&e.name==="AbortError"&&ctl){throw new Error("Gemini TTS timed out after 30 seconds")}
     if(e&&(e.name==="AbortError"||e.cancelled)){var ce=new Error("cancelled");ce.cancelled=true;throw ce}
     var err=new Error("Gemini TTS network/CORS error: "+(e&&e.message||e));err.network=true;throw err;
   });
  }).then(function(res){
   return res.text().then(function(body){
    if(!res.ok)throw apiError(res.status,body);
    var json;try{json=JSON.parse(body)}catch(x){throw new Error("Gemini TTS returned non-JSON response")}
    var a=extractAudio(json);
    if(!a)throw new Error("Gemini TTS HTTP 200 but no audio in response (steps[].content[] audio missing)");
    return playable(b64bytes(a.data),a.mime_type||a.mimeType||"");
   });
  });
 }
 function generate(text,priority,opts){
  opts=Object.assign({},opts||{},{voice:(opts&&opts.voice)||getVoice()});
  var actualModel=MODEL;
  return requestOnce(text,MODEL,opts.spacingMs!=null?opts.spacingMs:(priority?0:21000),opts).catch(function(err){
   var st=err&&err.httpStatus;
   /* Quota/overload on Flash: one try on Flash-Lite TTS (same schema,
      separate model quota) instead of hammering Flash with retries.
      Pre-download passes noFallback so 429/503 pauses the queue instead
      of spending more quota. */
   if(!opts.noFallback&&(st===429||st===500||st===503)){
    status.lastError=String(err.message||err)+" — trying "+FALLBACK_MODEL;
    actualModel=FALLBACK_MODEL;
    return requestOnce(text,FALLBACK_MODEL,0,opts);
   }
   throw err;
  }).then(function(p){
   var k=cacheKey(text,opts.voice);
   return idbPut(k,{bytes:p.bytes,mime:p.mime,at:Date.now(),model:actualModel,voice:opts.voice})
    .then(function(){cachedKeys.add(k)},function(){cachedKeys.delete(k)})
    .then(function(){failed.delete(clean(text));status.lastError="";return p});
  });
 }
 function getClip(text,priority,opts){
  opts=opts||{};
  var t=clean(text),k=cacheKey(t,opts.voice);
  return idbGet(k).then(function(hit){
   if(validClip(hit)){cachedKeys.add(k);return{bytes:clipBytes(hit),mime:hit.mime||"audio/wav",at:hit.at}}
   if(hit)idbDelete(k).catch(function(){});
   if(opts.noGenerate)throw new Error("cached clip unavailable");
   return generate(t,priority,opts);
  },function(err){
   if(opts.noGenerate)throw err;
   return generate(t,priority,opts)});
 }
 function enqueue(text,priority,opts){
  var t=clean(text);if(!t)return Promise.reject(new Error("empty"));
  if(inFlight.has(t))return inFlight.get(t);
  for(var i=0;i<queue.length;i++)if(queue[i].text===t){
   if(priority&&!queue[i].priority){
    queue[i].priority=true;queue[i].opts=Object.assign({},opts||{});
    queue.unshift(queue.splice(i,1)[0]);pump()}
   return queue[i].promise}
  var job={text:t,priority:!!priority,opts:opts||{}};job.promise=new Promise(function(res,rej){job.res=res;job.rej=rej});
  if(priority)queue.unshift(job);else queue.push(job);
  pump();return job.promise;
 }
 function pump(){
  if(busy||!queue.length)return;busy=true;
  var job=queue.shift();
  inFlight.set(job.text,job.promise);
  getClip(job.text,job.priority,job.opts).then(function(clip){job.res(clip)},
   function(err){if(!(err&&err.cancelled)){failed.set(job.text,true);status.lastError=String(err&&err.message||err||"")}job.rej(err)})
  .then(function(){inFlight.delete(job.text);busy=false;pump()});
 }
 function prepare(texts){
  var uniq=[],seen={};
  (texts||[]).forEach(function(t){t=clean(t);if(t&&/[가-힣]/.test(t)&&!seen[t]){seen[t]=1;uniq.push(t)}});
  if(getEngine()==="supertonic"){
   if(!stReady())return Promise.resolve({ready:0,failed:0});
   uniq=uniq.slice(0,3);status={state:"preparing",done:0,total:uniq.length,failed:0,lastError:""};setStatus("preparing");
   var chain2=Promise.resolve();
   uniq.forEach(function(t){chain2=chain2.then(function(){
    return stGetClip(t).then(function(){status.done++},
     function(err){status.done++;status.failed++;status.lastError=String(err&&err.message||err||"")})
     .then(function(){setStatus("preparing")})})});
   return chain2.then(function(){
    setStatus(status.failed?"failed":"ready");
    if(!status.failed)setTimeout(function(){if(status.state==="ready")setStatus("idle")},2500);
    return{ready:status.total-status.failed,failed:status.failed}});
  }
  if(!uniq.length||!getKey())return Promise.resolve({ready:0,failed:0});
  uniq=uniq.slice(0,3);status={state:"preparing",done:0,total:uniq.length,failed:0,lastError:""};setStatus("preparing");
  var chain=Promise.resolve();
  var fatal=false;
 uniq.forEach(function(t){chain=chain.then(function(){
   if(fatal){status.done++;status.failed++;setStatus("preparing");return}
   return enqueue(t,false).then(function(){status.done++},
    function(err){status.done++;status.failed++;status.lastError=String(err&&err.message||err||"");if(err&&err.fatal)fatal=true}).then(function(){setStatus("preparing")});
  })});
  return chain.then(function(){
   setStatus(status.failed?"failed":"ready");
   if(!status.failed)setTimeout(function(){if(status.state==="ready")setStatus("idle")},2500);
   return{ready:status.total-status.failed,failed:status.failed};
  });
 }
 function retryFailed(){
  var texts=Array.from(failed.keys()).slice(0,3);
  texts.forEach(function(t){failed.delete(t)});
  if(texts.length)prepare(texts);
 }
 function stop(){
  token++;
  if(audio){try{audio.pause();audio.removeAttribute("src");audio.load()}catch(e){}}
  if(activeClip){try{URL.revokeObjectURL(activeClip.url)}catch(e){}activeClip=null}
  if(settle){var s=settle;settle=null;s({ok:false,stopped:true})}
 }
 function playBytes(clip,t,rate,opts,my){
   if(my!==token)return Promise.resolve({ok:false,stopped:true});
   var el=ensureAudio();
   var url=URL.createObjectURL(new Blob([clip.bytes],{type:clip.mime||"audio/wav"}));
   el.src=url;el.dataset.clipId=t;activeClip={url:url,token:my};
   var r=(rate==null?0.9:rate)*(global.__ksbAudioSpeed?global.__ksbAudioSpeed():1);
   el.playbackRate=Math.min(1.5,Math.max(0.35,opts.rawRate?r:r/0.9));
   el.preservesPitch=true;if("mozPreservesPitch" in el)el.mozPreservesPitch=true;
   return new Promise(function(resolve){
    settle=resolve;
    function finish(res){
     if(activeClip&&activeClip.url===url)activeClip=null;
     try{URL.revokeObjectURL(url)}catch(e){}
     if(settle===resolve)settle=null;
     if(res.ok&&opts.onEnd)opts.onEnd();
     if(!res.ok&&!res.stopped&&opts.onError)opts.onError(new Error(res.error||"playback"));
     resolve(res)}
    el.onended=function(){finish({ok:true,engine:opts.engine||"gemini"})};
    el.onerror=function(){if(my!==token)return;finish({ok:false,error:"playback"})};
    var pr=el.play();if(pr&&pr.catch)pr.catch(function(){
     if(my!==token)return;finish({ok:false,error:"playback"})});
   });
 }
 /* ===== Supertonic 3 (optional downloadable voice, F1/F5) =====
    int8 ONNX graphs fetched on explicit tap from a pinned Hugging Face
    revision, SHA-256 verified, kept in CacheStorage for offline use.
    Weights: Supertone Inc., BigScience OpenRAIL-M (use restrictions in
    Attachment A apply); int8 quantization by safwan-o. Runtime:
    onnxruntime-web 1.22.0 WASM from jsDelivr, also cached. No weights
    are committed to the app repo. Generated clips reuse the IndexedDB
    clip cache (model "supertonic-3-int8"). Gemini is the only
    fallback; without the model, audio prompts to download it. */
 var ST_REV="43b1caf218bced93b22f8e4dae830ae7553be8bb";
 var ST_BASE="https://huggingface.co/safwan-o/supertonic-3-int8/resolve/"+ST_REV+"/";
 var ST_ORT="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
 var ST_FILES=[
  {path:"onnx/duration_predictor.onnx",bytes:3700147,sha:"c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db"},
  {path:"onnx/text_encoder.onnx",bytes:16257433,sha:"988d718862b322adb2d419dc69184ca092772a70cac583f018af6f46d388139e"},
  {path:"onnx/vector_estimator.onnx",bytes:65623858,sha:"bd1856f03cebb9ef78b89e6f38daeb7fd0b4c2c4ee241aae2d5bab0424568c2a"},
  {path:"onnx/vocoder.onnx",bytes:25743535,sha:"a43bad3d6538009c1e64f7e019b922084b59025b96163d949e46d6e34ecffbd5"},
  {path:"onnx/tts.json",bytes:8253,sha:"42078d3aef1cd43ab43021f3c54f47d2d75ceb4e75f627f118890128b06a0d09"},
  {path:"onnx/unicode_indexer.json",bytes:277676,sha:"9bf7346e43883a81f8645c81224f786d43c5b57f3641f6e7671a7d6c493cb24f"},
  {path:"voice_styles/F1.json",bytes:292046,sha:"bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2"},
  {path:"voice_styles/F5.json",bytes:291479,sha:"45966e73316415626cf41a7d1c6f3b4c70dbc1ba2bee5c1978ef0ce33244fc8d"}];
 var ST_RUNTIME=["ort.min.js","ort-wasm-simd-threaded.mjs","ort-wasm-simd-threaded.wasm"];
 var ST_TOTAL=ST_FILES.reduce(function(a,f){return a+f.bytes},0);
 var ST_CACHE="ksb-supertonic-v1", ST_VOICE_LS="ksb_supertonic_voice", ST_READY_LS="ksb_supertonic_ready";
 var stState={state:lsGet(ST_READY_LS)==="1"?"ready":"absent",done:0,total:ST_TOTAL,error:"",voice:stVoice()};
 var stDl=null, stSessions=null, stIndexer=null, stStyles={}, stGenChain=Promise.resolve();
 function stVoice(){var v=lsGet(ST_VOICE_LS);return v==="F5"?"F5":"F1"}
 function stSetVoice(v){if(v==="F1"||v==="F5"){stop();lsSet(ST_VOICE_LS,v);stState.voice=v;stEmit()}}
 function stEmit(){try{global.dispatchEvent(new CustomEvent("ksb-supertonic-status",{detail:Object.assign({},stState)}))}catch(e){}}
 function stSet(state,error){stState.state=state;stState.error=error||"";stEmit()}
 function stCacheKey(text,voice){return "supertonic-3-int8|"+(voice||stVoice())+"|"+clean(text).replace(/[.!?]+$/,"")}
 function stReady(){return stState.state==="ready"}
 function stSupported(){return !!(global.caches&&global.crypto&&crypto.subtle&&global.WebAssembly&&global.fetch)}
 function stCheck(){ /* reconcile ready flag with actual cache contents */
  if(!global.caches)return Promise.resolve(false);
  return caches.open(ST_CACHE).then(function(c){
   return Promise.all(ST_FILES.map(function(f){return c.match(f.path)}));
  }).then(function(hits){
   var ok=hits.every(Boolean);
   lsSet(ST_READY_LS,ok?"1":"");
   if(stState.state!=="downloading")stSet(ok?"ready":"absent");
   return ok;
  }).catch(function(){return false});
 }
 stCheck();
 function sha256Hex(buf){return crypto.subtle.digest("SHA-256",buf).then(function(h){
  return Array.from(new Uint8Array(h)).map(function(b){return b.toString(16).padStart(2,"0")}).join("")})}
 function stFetch(url,signal,onChunk){
  return fetch(url,{signal:signal}).then(function(res){
   if(!res.ok)throw new Error("Download failed (HTTP "+res.status+") for "+url.split("/").pop());
   if(!res.body||!res.body.getReader)return res.arrayBuffer();
   var reader=res.body.getReader(),chunks=[],got=0;
   function step(){return reader.read().then(function(r){
    if(r.done){var out=new Uint8Array(got),o=0;
     chunks.forEach(function(c){out.set(c,o);o+=c.length});return out.buffer}
    chunks.push(r.value);got+=r.value.length;if(onChunk)onChunk(r.value.length);return step()})}
   return step();
  });
 }
 function stDownload(){
  if(stDl)return stDl.promise;
  if(!stSupported())return Promise.reject(new Error("This browser cannot store the voice model (needs CacheStorage + WebAssembly over https)."));
  var ctl=typeof AbortController!=="undefined"?new AbortController():null;
  stState.done=0;stSet("downloading");
  var job={ctl:ctl};
  job.promise=caches.open(ST_CACHE).then(function(cache){
   var chain=Promise.resolve();
   ST_FILES.forEach(function(f){
    chain=chain.then(function(){
     return cache.match(f.path).then(function(hit){
      if(hit)return hit.arrayBuffer().then(function(buf){
       return sha256Hex(buf).then(function(h){
        if(h===f.sha){stState.done+=f.bytes;stEmit();return}
        return cache.delete(f.path).then(function(){return fetchOne()})})});
      return fetchOne();
      function fetchOne(){
       var before=stState.done;
       return stFetch(ST_BASE+f.path,ctl?ctl.signal:undefined,function(n){
        stState.done=before+n;stEmit()}).then(function(buf){
        if(buf.byteLength!==f.bytes)throw new Error(f.path+" size mismatch — download discarded");
        return sha256Hex(buf).then(function(h){
         if(h!==f.sha)throw new Error(f.path+" checksum mismatch — download discarded");
         stState.done=before+f.bytes;stEmit();
         return cache.put(f.path,new Response(buf,{headers:{"Content-Type":"application/octet-stream"}}));
        });
       });
      }
     });
    });
   });
   ST_RUNTIME.forEach(function(name){
    chain=chain.then(function(){
     return cache.match("runtime/"+name).then(function(hit){
      if(hit)return;
      return stFetch(ST_ORT+name,ctl?ctl.signal:undefined).then(function(buf){
       return cache.put("runtime/"+name,new Response(buf))});
     });
    });
   });
   return chain;
  }).then(function(){
   lsSet(ST_READY_LS,"1");stState.done=ST_TOTAL;stSet("ready");stDl=null;return true;
  }).catch(function(err){
   stDl=null;
   var cancelled=err&&(err.name==="AbortError"||err.cancelled);
   stSet(cancelled?"absent":"error",cancelled?"Download cancelled. Partial files are kept and resumed next time.":
    String(err&&err.message||err));
   if(cancelled){var e=new Error("cancelled");e.cancelled=true;throw e}
   throw err;
  });
  stDl=job;return job.promise;
 }
 function stCancelDownload(){if(stDl&&stDl.ctl)stDl.ctl.abort()}
 function stDelete(){
  stop();stSessions=null;stIndexer=null;stStyles={};
  lsSet(ST_READY_LS,"");stState.done=0;stSet("absent");
  if(global.caches)return caches.delete(ST_CACHE);
  return Promise.resolve(false);
 }
 function stLoadRuntime(){
  if(global.ort)return Promise.resolve(global.ort);
  return caches.open(ST_CACHE).then(function(cache){
   return Promise.all(ST_RUNTIME.map(function(n){return cache.match("runtime/"+n)}));
  }).then(function(hits){
   if(hits.some(function(h){return !h}))throw new Error("Supertonic runtime not downloaded yet");
   return Promise.all(hits.map(function(h){return h.blob()}));
  }).then(function(blobs){
   var urls=blobs.map(function(b){return URL.createObjectURL(b)});
   return new Promise(function(res,rej){
    var s=document.createElement("script");s.src=urls[0];
    s.onload=function(){
     try{
      global.ort.env.wasm.wasmPaths={mjs:urls[1],wasm:urls[2]};
      global.ort.env.wasm.numThreads=1; /* Pages has no COOP/COEP for threads */
      global.ort.env.wasm.simd=true;
     }catch(e){}
     res(global.ort)};
    s.onerror=function(){rej(new Error("Could not load the Supertonic runtime"))};
    document.head.appendChild(s);
   });
  });
 }
 function stLoad(){
  if(stSessions)return Promise.resolve(stSessions);
  if(!stReady())return Promise.reject(new Error("Supertonic voice not downloaded yet"));
  return stLoadRuntime().then(function(ort){
   return caches.open(ST_CACHE).then(function(cache){
    return Promise.all(ST_FILES.map(function(f){
     return cache.match(f.path).then(function(r){
      if(!r)throw new Error("Supertonic file missing: "+f.path);
      return r.arrayBuffer()});
    }));
   }).then(function(bufs){
    var byPath={};ST_FILES.forEach(function(f,i){byPath[f.path]=bufs[i]});
    stIndexer=JSON.parse(new TextDecoder().decode(byPath["onnx/unicode_indexer.json"]));
    ["F1","F5"].forEach(function(v){
     var j=JSON.parse(new TextDecoder().decode(byPath["voice_styles/"+v+".json"]));
     stStyles[v]={ttl:Float32Array.from(j.style_ttl.data.flat(2)),dp:Float32Array.from(j.style_dp.data.flat(2))};
    });
    var opts={executionProviders:["wasm"],graphOptimizationLevel:"all"};
    return Promise.all([
     ort.InferenceSession.create(byPath["onnx/duration_predictor.onnx"],opts),
     ort.InferenceSession.create(byPath["onnx/text_encoder.onnx"],opts),
     ort.InferenceSession.create(byPath["onnx/vector_estimator.onnx"],opts),
     ort.InferenceSession.create(byPath["onnx/vocoder.onnx"],opts)
    ]).then(function(s){
     stSessions={ort:ort,dp:s[0],enc:s[1],vec:s[2],voc:s[3]};
     return stSessions;
    });
   });
  }).catch(function(err){stSessions=null;throw err});
 }
 function stGauss(){var u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();
  return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
 function stWav(samples,rate){
  var n=samples.length,wav=new Uint8Array(44+n*2),dv=new DataView(wav.buffer);
  function wstr(o,t){for(var i=0;i<t.length;i++)wav[o+i]=t.charCodeAt(i)}
  wstr(0,"RIFF");dv.setUint32(4,36+n*2,true);wstr(8,"WAVEfmt ");dv.setUint32(16,16,true);
  dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,rate,true);
  dv.setUint32(28,rate*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);
  wstr(36,"data");dv.setUint32(40,n*2,true);
  for(var i=0;i<n;i++){var s=Math.max(-1,Math.min(1,samples[i]));
   dv.setInt16(44+i*2,Math.round(s*32767),true)}
  return wav;
 }
 function stSynthesize(text,voice){
  /* Serialised: one utterance at a time (WASM single thread). */
  var run=function(){return stLoad().then(function(S){
   var ort=S.ort,style=stStyles[voice||stVoice()];
   var t="<ko>"+clean(text).normalize("NFKD")+"</ko>";
   if(!/[.!?…]$/.test(clean(text)))t="<ko>"+clean(text).normalize("NFKD")+".</ko>";
   var ids=[];
   for(var ch of t){var cp=ch.codePointAt(0);
    var id=cp<65536?stIndexer[cp]:-1;ids.push(id>=0?id:stIndexer[32])}
   var textIds=new ort.Tensor("int64",BigInt64Array.from(ids.map(BigInt)),[1,ids.length]);
   var textMask=new ort.Tensor("float32",new Float32Array(ids.length).fill(1),[1,1,ids.length]);
   var styleDp=new ort.Tensor("float32",style.dp,[1,8,16]);
   var styleTtl=new ort.Tensor("float32",style.ttl,[1,50,256]);
   return S.dp.run({text_ids:textIds,style_dp:styleDp,text_mask:textMask}).then(function(dpOut){
    var dur=dpOut[Object.keys(dpOut)[0]].data[0]/1.05;
    return S.enc.run({text_ids:textIds,style_ttl:styleTtl,text_mask:textMask}).then(function(encOut){
     var textEmb=encOut[Object.keys(encOut)[0]];
     var rate=44100,chunk=512*6,latentLen=Math.max(1,Math.ceil(dur*rate/chunk));
     var latent=new Float32Array(144*latentLen);
     for(var i=0;i<latent.length;i++)latent[i]=stGauss();
     var latentMask=new ort.Tensor("float32",new Float32Array(latentLen).fill(1),[1,1,latentLen]);
     var steps=8,chain=Promise.resolve(),xt=latent;
     var stepFn=function(step){return function(){
      return S.vec.run({
       noisy_latent:new ort.Tensor("float32",xt,[1,144,latentLen]),
       text_emb:textEmb,style_ttl:styleTtl,text_mask:textMask,latent_mask:latentMask,
       current_step:new ort.Tensor("float32",Float32Array.of(step),[1]),
       total_step:new ort.Tensor("float32",Float32Array.of(steps),[1])
      }).then(function(out){xt=out[Object.keys(out)[0]].data})}};
     for(var s2=0;s2<steps;s2++)chain=chain.then(stepFn(s2));
     return chain.then(function(){
      return S.voc.run({latent:new ort.Tensor("float32",xt,[1,144,latentLen])});
     }).then(function(vocOut){
      var wav=vocOut[Object.keys(vocOut)[0]].data;
      var keep=Math.min(wav.length,Math.floor(dur*rate));
      return{bytes:stWav(wav.subarray(0,keep),rate),mime:"audio/wav",duration:dur};
     });
    });
   });
  })};
  var p=stGenChain.then(run,run);
  stGenChain=p.catch(function(){});
  return p;
 }
 function stGetClip(text){
  var t=clean(text),k=stCacheKey(t);
  return idbGet(k).then(function(hit){
   if(validClip(hit)){cachedKeys.add(k);
    return{bytes:clipBytes(hit),mime:hit.mime||"audio/wav",at:hit.at}}
   return stSynthesize(t).then(function(p){
    return idbPut(k,{bytes:p.bytes,mime:p.mime,at:Date.now(),model:"supertonic-3-int8",voice:stVoice()})
     .then(function(){cachedKeys.add(k)},function(){})
     .then(function(){return p});
   });
  });
 }
 function playText(text,rate,opts){
  opts=opts||{};stop();var my=++token,t=clean(text);
  if(!t){if(opts.onMissing)opts.onMissing([],text);return Promise.resolve({ok:false,missing:[]})}
  var attemptOpts={rawRate:opts.rawRate};
  var viaSupertonic=function(){
    return stGetClip(t).then(function(clip){
     return playBytes(clip,t,rate,Object.assign({},attemptOpts,{engine:"supertonic"}),my)})};
  var viaGemini=function(genOpts){
    return enqueue(t,true,genOpts).then(function(clip){
     return playBytes(clip,t,rate,attemptOpts,my).then(function(res){
      if(!res.ok&&!res.stopped)idbDelete(cacheKey(t)).catch(function(){});
      return res})})};
   var first=getEngine()==="gemini"?function(){return viaGemini()}:viaSupertonic;
   /* Supertonic is primary; Gemini (cached or key) is the only fallback,
      and vice versa in Gemini mode. No device voice is ever used. */
  var second=getEngine()==="gemini"?viaSupertonic:function(){
    return refreshCached().then(function(){
     if(cachedKeys.has(cacheKey(t)))return viaGemini({noGenerate:true});
     if(getKey()&&navigator.onLine!==false)return viaGemini();
     throw new Error("Supertonic voice not downloaded yet — download it in Settings → Sound & motion → Download voice")})};
  function succeed(res){
   if(res&&res.ok){if(opts.onEnd)opts.onEnd();return res}
   if(res&&res.stopped)return res;
   throw new Error((res&&res.error)||"playback");
  }
  return first().then(succeed).catch(function(err){
   if(my!==token||(err&&err.cancelled))return{ok:false,stopped:true};
   return second().then(function(res){
     var out=succeed(res);failed.delete(t);return out;
    }).catch(function(err2){
     if(err&&err.message&&/not downloaded/.test(err2&&err2.message||""))err2=err;
    if(my!==token||(err2&&err2.cancelled))return{ok:false,stopped:true};
    /* Audio truly unavailable: onMissing so listening never counts wrong. */
     var missing=!stReady()&&!cachedKeys.has(cacheKey(t))&&!cachedKeys.has(stCacheKey(t))&&!getKey();
     if(missing&&opts.onMissing)opts.onMissing([t],text);
     else if(opts.onError)opts.onError(err2);
     else if(opts.onMissing)opts.onMissing([t],text);
     else if(missing&&!opts.silent&&global.toast&&Date.now()-(global.__ksbStPromptAt||0)>8000){
      global.__ksbStPromptAt=Date.now();
      global.toast("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice.")}
    if(!missing){status.lastError=String(err2&&err2.message||err2||"");setStatus("failed");
     status.failed=Math.max(1,failed.size);paintStatus()}
    return{ok:false,missing:[t],error:String(err2&&err2.message||err2)};
    });
  });
 }
 function playClip(key,rate,opts){
  opts=opts||{};stop();var my=++token;
  return idbGet(key).then(function(hit){
   if(!validClip(hit)){var e=new Error("clip missing or corrupt");if(opts.onError)opts.onError(e);return{ok:false,error:e.message}}
   var pk=parseCacheKey(key);
   return playBytes({bytes:clipBytes(hit),mime:hit.mime||"audio/wav"},pk?pk.text:key,rate,opts,my);
  },function(err){if(opts.onError)opts.onError(err);return{ok:false,error:String(err&&err.message||err)}});
 }
 /* Prepare visible Korean when a lesson/assignment screen opens. */
 var prepTimer=null,lastPrepSig="";
 function collectVisible(){
  if(getEngine()==="supertonic"&&!stReady())return;
  if(getEngine()==="gemini"&&!getKey())return;
  if(!global.document)return;
  if(!document.querySelector(".course-wrap,.asg-wrap"))return; /* lesson/assignment open only */
  var texts=[];
  document.querySelectorAll('[lang="ko"],[data-speak],[data-asg-hear],[data-course-hear]').forEach(function(el){
   var v=el.getAttribute("data-speak")||el.getAttribute("data-asg-hear")||el.getAttribute("data-course-hear")||el.textContent;
   v=clean(v);if(v&&v.length<=180&&/[가-힣]/.test(v))texts.push(v);
  });
  texts=texts.slice(0,3); /* quota-safe auto-prepare */
  var sig=texts.join("|");if(!texts.length||sig===lastPrepSig)return;lastPrepSig=sig;
  prepare(texts);
 }
 if(global.document){
  var mo=new MutationObserver(function(){clearTimeout(prepTimer);prepTimer=setTimeout(collectVisible,900)});
  if(document.body)mo.observe(document.body,{childList:true,subtree:true});
  else document.addEventListener("DOMContentLoaded",function(){mo.observe(document.body,{childList:true,subtree:true})});
 }
 global.KoreanAudio={playText:playText,playClip:playClip,stop:stop,has:has,prepare:prepare,retryFailed:retryFailed,
  enqueue:enqueue,cacheKeyFor:function(t){return cacheKey(t)},
  isCached:function(t){return cachedKeys.has(cacheKey(t))||cachedKeys.has(stCacheKey(t))},
  cacheList:idbList,cacheDelete:idbDelete,cacheClear:idbClear,cachePutMany:idbPutMany,
  cacheGet:function(k){return idbGet(k).then(function(v){return validClip(v)?{bytes:clipBytes(v),mime:v.mime||"audio/wav",at:v.at}:null})},
  refreshCached:refreshCached,parseCacheKey:parseCacheKey,validClip:validClip,
  lastRequestAt:function(){return lastReq},spacingMs:21000,
  plan:function(text){return{clips:has(text)?[clean(text)]:[],missing:has(text)?[]:[clean(text)]}},
  manifest:{},clipCount:0,medialCount:0,medial:{},model:MODEL,voices:VOICES.slice(),
  getKey:getKey,setKey:function(k){stop();lsSet(KEY_LS,String(k||"").trim());failed.clear();lastPrepSig="";status.lastError="";setStatus("idle");refreshCached()},
  getVoice:getVoice,setVoice:function(v){if(VOICES.indexOf(v)>=0){stop();lsSet(VOICE_LS,v);failed.clear();lastPrepSig="";refreshCached()}},
  status:function(){return Object.assign({},status)},
  test:function(){return playText("안녕하세요",0.9,{silent:true})},
  testSupertonic:function(){stop();var my=++token;
   return stGetClip("안녕하세요").then(function(clip){
    return playBytes(clip,"안녕하세요",0.9,{engine:"supertonic"},my)})},
  testGemini:function(){stop();var my=++token;
   return enqueue("안녕하세요",true).then(function(clip){
    return playBytes(clip,"안녕하세요",0.9,{},my)})},
  getEngine:getEngine,setEngine:setEngine,
  supertonicReady:stReady,supertonicStatus:function(){return Object.assign({},stState)},
  supertonicVoice:stVoice,setSupertonicVoice:stSetVoice,
  supertonicDownload:stDownload,supertonicCancel:stCancelDownload,
  supertonicDelete:stDelete,supertonicCheck:stCheck,
  supertonicSupported:stSupported,supertonicTotal:ST_TOTAL,
  get element(){return ensureAudio()}};
})(typeof window!=="undefined"?window:globalThis);


/* ===== Rebuilt app layer: dashboard, navigation, builder steps,
   recommended session, typing, speaking, game, search, settings.
   Engine/vocab/practice generators above are preserved from the base. ===== */
(function(){
"use strict";
const $id=id=>document.getElementById(id);
const DAYMS=864e5;
const todayKey=(t)=>{const d=t?new Date(t):(window.__ksbNow?window.__ksbNow():new Date());return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

/* ---------- settings (ksb_settings, included in backups) ---------- */
const DEF_SET={english:"blur",chipEn:true,roles:true,sound:true,sfxVolume:0.5,motion:"auto",builder:"steps",sessionLen:12,audioSpeed:1,rail:false,backupSnooze:0,speakDenied:false};
let SET={...DEF_SET};
try{const s=JSON.parse(store.get("ksb_settings")||"null");if(s&&typeof s==="object")SET={...DEF_SET,...s}}catch(e){}
function saveSet(){if(window.__reloading)return;SET.updatedAt=Date.now();store.set("ksb_settings",JSON.stringify(SET));store.set("ksb_prefs_at",String(SET.updatedAt))}
window.__ksbRefreshPrefs=function(){try{const st=JSON.parse(store.get("ksb_settings")||"null");
 if(st&&typeof st==="object")SET={...DEF_SET,...st};applySet();paintSpeedBtn();
 if(window.__ksbSetThemeMode)window.__ksbSetThemeMode(store.get("ksb_theme")||"dark");else if(typeof applyTheme==="function")applyTheme();
 if(typeof setFs==="function")setFs(parseFloat(store.get("ksb_fs"))||1);
 if(window.restoreUI)restoreUI()}catch(e){}};
function applySet(){
 document.body.classList.toggle("noroles",!SET.roles);
 document.body.classList.toggle("nochipen",!SET.chipEn);
 document.body.classList.toggle("reducemotion",SET.motion==="on"||(SET.motion==="auto"&&reduceMotion));
 $id("app").classList.toggle("rail",!!SET.rail);
 const rb=$id("railBtn");
 if(rb){rb.setAttribute("aria-expanded",String(!SET.rail));
  rb.setAttribute("aria-label",SET.rail?"Expand sidebar":"Collapse sidebar");
  rb.title=SET.rail?"Expand sidebar":"Collapse sidebar";} const _sw=document.querySelector('[data-setbool="rail"]');if(_sw)_sw.setAttribute("aria-checked",String(!!SET.rail));
}
window.__ksbEnglishMode=()=>SET.english;
window.__ksbAudioSpeed=()=>{const v=parseFloat(SET.audioSpeed);
 return [0.75,0.9,1,1.2].reduce((b,o)=>Math.abs(o-v)<Math.abs(b-v)?o:b,1)};
window.__ksbApplyAudioSpeed=el=>{try{const g=window.__ksbAudioSpeed();el.defaultPlaybackRate=g;el.playbackRate=g;el.preservesPitch=true;if("mozPreservesPitch" in el)el.mozPreservesPitch=true;if("webkitPreservesPitch" in el)el.webkitPreservesPitch=true}catch(e){}};
function paintSpeedBtn(){const g=window.__ksbAudioSpeed();const b=$id("speedBtn");
 if(b){b.textContent=g+"×";b.setAttribute("aria-label","Korean voice speed "+g+"×. Tap to change.");b.title="Korean voice speed "+g+"× — tap to change"}
 document.querySelectorAll('[data-set="audioSpeed"]').forEach(x=>
  x.setAttribute("aria-pressed",String(parseFloat(x.dataset.val)===g)));}
const motionOK=()=>!(SET.motion==="on"||(SET.motion==="auto"&&reduceMotion));

/* ---------- satisfying SFX (real Freesound clips, embedded offline) ----------
   User picks 2026-12-20: correct=score tick (packsmithy, CC BY 4.0),
   wrong=UI mistake (StavSounds, CC0), xp=bubble pop (Qvantor, CC0),
   unlock=level-up arpeggio (mokasza, CC BY 4.0), combo=points tick
   (BaggoNotes, CC0), tap=keyboard click (Qvantor, CC0). Exact trimmed
   clips from sfx-audition-satisfying.html. Sequencing: answer feedback
   wins; XP bubble is suppressed if feedback just played (no double-blast);
   unlock/level-up overrides and delays slightly. Per-clip + global throttles. */
const SFX_CLIPS={}; /* embedded clips removed; feedback is visual */
const SFX_VOL={correct:.55,wrong:.5,xp:.38,unlock:.65,combo:.45,tap:.24};
const SFX_GAP={correct:180,wrong:180,xp:350,unlock:1000,combo:90,tap:80};
const _sfxLast={},_sfxLog=[];let _sfxFeedbackAt=0,_sfxUnlockAt=0;
function sfxVolume(){const v=parseFloat(SET.sfxVolume);if(!Number.isFinite(v))return 0.5;return [0.25,0.5,0.75,1].reduce((b,o)=>Math.abs(o-v)<Math.abs(b-v)?o:b,0.5)}
function playSfx(name,opts){
 opts=opts||{};if(!SET.sound||!SFX_CLIPS[name])return false;
 const now=Date.now();
 if(!opts.force&&now-(_sfxLast[name]||0)<(SFX_GAP[name]||150))return false;
 if(name!=="unlock"&&now-_sfxUnlockAt<450)return false;
 if(name==="xp"&&!opts.force&&now-_sfxFeedbackAt<550)return false;
 if(name==="tap"&&now-_sfxFeedbackAt<250)return false;
 _sfxLast[name]=now;
 if(name==="correct"||name==="wrong")_sfxFeedbackAt=now;
 if(name==="unlock")_sfxUnlockAt=now;
 const vol=Math.max(0,Math.min(1,(SFX_VOL[name]||.5)*sfxVolume()*(opts.volume==null?1:opts.volume)));
 _sfxLog.push({name,at:now,volume:vol});if(_sfxLog.length>80)_sfxLog.shift();
 try{const a=new Audio(SFX_CLIPS[name]);a.volume=vol;a.preload="auto";
  const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{});}catch(e){}
 return true;
}
function playSfxDelayed(name,delay,opts){setTimeout(()=>playSfx(name,opts),delay||0)}
const sfx={
 click:()=>playSfx("tap"),tap:()=>playSfx("tap"),
 good:()=>playSfx("correct"),correct:()=>playSfx("correct"),
 bad:()=>playSfx("wrong"),wrong:()=>playSfx("wrong"),
 done:()=>playSfx("xp"),pop:()=>playSfx("xp"),xp:()=>playSfx("xp"),
 combo:()=>playSfx("combo"),unlock:()=>playSfx("unlock")
};
window.__ksbSfx={play:playSfx,delayed:playSfxDelayed,correct:sfx.correct,wrong:sfx.wrong,
 xp:sfx.xp,unlock:sfx.unlock,combo:sfx.combo,tap:sfx.tap,
 clips:Object.keys(SFX_CLIPS),log:_sfxLog,volume:sfxVolume};
/* Tap/chip select: primary interactive taps only (chips, nav, primary CTAs,
   segmented/switch controls). Answer options excluded — they get feedback
   sounds instead. Keyboard keys already call sfx.click() explicitly. */
document.addEventListener("click",ev=>{
 const t=ev.target&&ev.target.closest?ev.target.closest(
  ".chip,[data-slot],[data-schip],[data-course-chunk],[data-nav],[data-screen],[data-hub],[data-dash],.btn.primary,.seg button,.switch"):null;
 if(!t||t.disabled||t.dataset.set==="sfxVolume")return;
 if(t.closest(".opts,.asg-opts,.rdg-opts,[data-ltg]"))return;
 playSfx("tap");
},true);

/* ---------- XP / level / streak (prog.meta, additive) ---------- */
function ensureMeta(){
 if(!prog.meta||typeof prog.meta!=="object"){
  const correct=Object.values(prog.quiz||{}).reduce((s,q)=>s+(q?q[0]:0),0);
  const days=[...new Set((prog.hist||[]).map(h=>todayKey(h[0])))].sort();
  let cur=0;const tk=todayKey(),yk=todayKey(Date.now()-DAYMS);
  if(days.includes(tk)||days.includes(yk)){cur=1;let d=new Date(days.includes(tk)?Date.now():Date.now()-DAYMS);
   for(let i=1;i<365;i++){d=new Date(d.getTime()-DAYMS);if(days.includes(todayKey(d.getTime())))cur++;else break}}
  prog.meta={xp:Math.min(500,correct*2),streak:{cur,longest:cur,last:days.length?days[days.length-1]:""},
   sessionCount:0,gameBest:0,answersDay:{date:tk,n:0},xpDay:{date:tk,xp:0},seeded:true};
  saveProg();
 }
 prog.meta.xp=Math.max(0,Math.min(1000000,Math.floor(+prog.meta.xp)||0));
 if(!prog.meta.answersDay||typeof prog.meta.answersDay!=="object")prog.meta.answersDay={date:todayKey(),n:0};
 if(!prog.meta.streak||typeof prog.meta.streak!=="object")prog.meta.streak={cur:0,longest:0,last:""};
 if(!prog.meta.streak)prog.meta.streak={cur:0,longest:0,last:""};
 const _gb=Math.floor(+prog.meta.gameBest);
 const _clamped=Number.isFinite(_gb)?Math.max(0,Math.min(6,_gb)):0;
 if(prog.meta.gameBest!==_clamped){prog.meta.gameBest=_clamped;try{saveProg()}catch(e){}}
 return prog.meta;
}
const levelOf=xp=>{let L=1,need=80,acc=0;while(xp>=acc+need){acc+=need;L++;need=80+40*(L-1)}return{level:L,into:xp-acc,need}};
/* XP rates (2026-12-20): production x1, recognition/MC x0.5, builder chips
   x0.25, completion/mixed as passed. Weak-spot correct x2 while smoothed (90% prior) last-20
   prior accuracy <90% (min 10). Per-mode daily diminishing: first 10 awards 100%, next
   10 70%, next 10 50%, then 30% floor (a round/completion counts as 10).
   Wrong answers still pay small XP; XP never goes down. */
function xpWeakInfo(feat){
 if(!feat)return null;
 const now=Date.now();
 let hist=(prog.hist||[]).filter(h=>h&&h[1]===feat);
 /* prior answers only: drop the just-recorded current answer */
 if(hist.length&&now-(+hist[hist.length-1][0]||0)<10000)hist=hist.slice(0,-1);
 let pool=hist.slice(-20);
 if(pool.length<10&&/^(subj:|obj:|whom:)/.test(feat)){
  const parts=(prog.hist||[]).filter(h=>h&&/^(subj:|obj:|whom:)/.test(h[1]));
  pool=parts.slice(-20);
 }
 const n=pool.length,ok=pool.reduce((s,h)=>s+(h[2]?1:0),0);
 if(n<10)return null;
 const acc=(ok+4.5)/(n+5); /* 90% prior: perfect record is never "weak" */
 return{feat,n,ok,acc,weak:acc<0.9,label:(typeof FEAT!=="undefined"&&FEAT[feat]?FEAT[feat].label:feat)};
}
function xpModeRate(m,mode){
 const tk=todayKey();
 if(!m.xpModes||typeof m.xpModes!=="object"||m.xpModes.date!==tk||!m.xpModes.counts||typeof m.xpModes.counts!=="object")m.xpModes={date:tk,counts:{}};
 const c=Math.max(0,+m.xpModes.counts[mode]||0);
 return c<10?1:c<20?0.7:c<30?0.5:0.3;
}
function awardXP(n,anchor,opts){
 opts=opts||{};
 const m=ensureMeta(),tk=todayKey();
 if(!m.xpDay||m.xpDay.date!==tk)m.xpDay={date:tk,xp:0};
 const base=Math.max(0,+n||0);
 if(!base){saveProg();paintStats();return 0}
 const _lvBefore=levelOf(m.xp).level;
 const kind=opts.kind||"recognition";
 const weight=opts.weight!=null?opts.weight:(kind==="production"||kind==="completion"?1:kind==="builder"?0.25:0.5);
 const mode=opts.mode||"general";
 const dim=xpModeRate(m,mode);
 const weakInfo=opts.correct===true?xpWeakInfo(opts.feat):null;
 const weak=!!(weakInfo&&weakInfo.weak);
 let give=Math.max(1,Math.round(base*weight*(weak?2:1)*dim));
 let capped=false;
 if(m.xpDay.xp>=300&&give>1){give=1;capped=true}
 m.xp+=give;m.xpDay.xp+=give;
 m.xpModes.counts[mode]=(m.xpModes.counts[mode]||0)+(opts.round?10:1);
 const parts=[];
 if(weak)parts.push("weak spot ×2");
 if(dim<1)parts.push(Math.round(dim*100)+"% today");
 if(opts.correct===false)parts.push("in Review");
 if(capped)parts.push("daily cap");
 const label="+"+give+" XP"+(parts.length?" · "+parts.join(" · "):"");
 const breakdown=label+(weakInfo&&weak?" ("+weakInfo.label+" "+Math.round(weakInfo.acc*100)+"%)":"")+" · "+kind+" ×"+weight;
 m.xpLast={give,base,kind,mode,weight,weak,dim,capped,label,breakdown,feat:opts.feat||null,weakPct:weakInfo?Math.round(weakInfo.acc*100):null,at:Date.now()};
 window.__ksbXpLast=m.xpLast;
 saveProg();paintStats();
 /* SFX sequencing: per-question feedback tick/mistake wins; XP bubble only
    for standalone/completion awards (suppressed after feedback); level-up
    arpeggio overrides both. */
 const _lvAfter=levelOf(m.xp).level;
 if(_lvAfter>_lvBefore){playSfxDelayed("unlock",220,{force:true});
  try{toast("🎉 Level "+_lvAfter+"!")}catch(e){}}
 else if(typeof opts.correct==="boolean"&&kind!=="completion"&&!opts.round){
  playSfx(opts.correct?"correct":"wrong");}
 else playSfxDelayed("xp",180);
 if(anchor&&motionOK()){
  const r=anchor.getBoundingClientRect(),el=document.createElement("div");
  el.className="xpfloat";el.textContent=label;
  el.style.left=Math.max(8,r.left+r.width/2-24)+"px";el.style.top=(r.top-8)+"px";
  document.body.appendChild(el);setTimeout(()=>el.remove(),1600);
 }
 return give;
}
function touchStreak(){
 const m=ensureMeta(),tk=todayKey(),yd=new Date();yd.setDate(yd.getDate()-1);const yk=todayKey(yd.getTime()),s=m.streak;
 if(s.last===tk)return;
 s.cur=s.last===yk?s.cur+1:1;s.longest=Math.max(s.longest||0,s.cur);s.last=tk;saveProg();paintStats();
}
/* Retroactive streak repair (2026-12-28): a finished activity today
   counts even if it finished before the streak hook existed (단어
   pre-fix) or arrived by sync merge. Evidence only, never invented:
   schedule done checkmarks, 단어 finished today (presentations logged,
   no session in progress), 대화/읽기/과제 finished today (lastAt),
   dictation finished today, diary entry today, 10 answers today.
   Idempotent; header/Home/Progress all read the same streak after. */
function finishedActivityToday(m,tk){
 try{
  if(m.answersDay&&m.answersDay.date===tk&&(m.answersDay.n||0)>=10)return true;
  const sch=m.schedule&&m.schedule.days&&m.schedule.days[tk];
  if(sch&&sch.done&&Object.values(sch.done).some(v=>(+v||0)>0))return true;
  const vd=m.vocabDrill;
  if(vd&&vd.days&&vd.days[tk]&&vd.days[tk].done)return true;
  if(vd&&!vd.session&&vd.lastDay===tk&&vd.days&&vd.days[tk]&&(vd.days[tk].pres||0)>0)return true;
  const lastToday=o=>o&&Object.values(o).some(x=>x&&x.lastAt&&todayKey(x.lastAt)===tk);
  if(lastToday(m.conversation&&m.conversation.scenarios))return true;
  if(lastToday(m.reading&&m.reading.items))return true;
  if(lastToday(m.assignments&&m.assignments.items))return true;
  const dic=m.dictation&&m.dictation.days&&m.dictation.days[tk];
  if(dic&&((dic.total||0)>0||dic.done||dic.finishedAt))return true;
  const diary=(m.abg&&m.abg.diary)||[];
  if(diary.some(e=>e&&e.at&&todayKey(e.at)===tk))return true;
 }catch(e){}
 return false;
}
function reconcileStreak(){
 const m=ensureMeta(),tk=todayKey(),s=m.streak;
 if(s.last===tk)return false;
 if(!finishedActivityToday(m,tk))return false;
 const yd=new Date();yd.setDate(yd.getDate()-1);const yk=todayKey(yd.getTime());
 s.cur=s.last===yk?(s.cur||0)+1:1;
 s.longest=Math.max(s.longest||0,s.cur);s.last=tk;saveProg();
 return true;
}
function noteAnswerDay(){
 const m=ensureMeta(),tk=todayKey();
 if(m.answersDay.date!==tk)m.answersDay={date:tk,n:0};
 m.answersDay.n++;if(m.answersDay.n>=10)touchStreak();saveProg();
}

/* ---------- weakest-area detection ---------- */
function featScore(k){
 const q=prog.quiz[k]||[0,0];let rc=0,rn=0;const cut=Date.now()-30*DAYMS;
 (prog.hist||[]).forEach(h=>{if(h[1]===k&&h[0]>=cut){rn++;rc+=h[2]}});
 return (q[0]+rc+2)/(q[1]+rn+4);
}
function weakFeats(n){
 const missBy={};(prog.miss||[]).forEach(m=>{if(m.feat)missBy[m.feat]=(missBy[m.feat]||0)+1});
 const mix=new Set(topMixups().map(m=>m.feat));
 const cand=FEATS.filter(f=>!f.key.startsWith("skill:")).map(f=>{
  const q=prog.quiz[f.key]||[0,0],score=featScore(f.key);
  const weakness=(1-score)+Math.min(.15,.05*(missBy[f.key]||0))+(mix.has(f.key)?.1:0);
  const tier=q[1]>=3&&score<.7?0:q[1]>=1&&score<.85?1:(!touched(f.key)?2:3);
  return{f,q,score,weakness,tier,ord:ORDERED.findIndex(o=>o.key===f.key)};
 }).sort((a,b)=>a.tier-b.tier||b.weakness-a.weakness||b.q[1]-a.q[1]||a.ord-b.ord);
 const out=[],used=new Set();
 for(const c of cand){if(out.length>=n)break;if(used.has(c.f.key))continue;used.add(c.f.key);out.push(c)}
 return out;
}
const a2Mastery=()=>{
 const fs=FEATS.filter(f=>!f.key.startsWith("skill:"));
 const done=fs.filter(f=>mastered(f.key)).length;
 return{pct:Math.round(done/fs.length*100),done,total:fs.length};
};
const skillScore=k=>featScore("skill:"+k);

/* ---------- navigation / screens ---------- */
const ICONS={
 home:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 11 8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>',
 build:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="8" height="7" rx="2"/><rect x="13" y="4" width="8" height="7" rx="2"/><rect x="8" y="13" width="8" height="7" rx="2"/></svg>',
 practice:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
 saved:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>',
 settings:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg>',
 flame:'<svg class="flame" width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5-.3 1.2-1 2-2 2.5C13.5 7 13 4 12 2zM12 22a7 7 0 0 1-7-7c0-5 5-7 6-12 3 2 8 6 8 12a7 7 0 0 1-7 7z" opacity=".95"/></svg>',
 course:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
 reading:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6c-1.5-1.6-4-2.5-8-2.5v15c4 0 6.5.9 8 2.5 1.5-1.6 4-2.5 8-2.5v-15c-4 0-6.5.9-8 2.5z"/><path d="M12 6v15"/></svg>',
 conversation:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5z"/></svg>',
 assignments:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="m9.5 14 2 2 3.5-4"/></svg>',
 learn:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 9v5"/></svg>',
 progress:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
 vocab:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="13" height="15" rx="2"/><path d="M8 5V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-3"/></svg>',
 bolt:'<svg class="bolt" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>'
};
const NAV=[["home","Home"],["course","Course"],["assignments","과제"],["conversation","대화"],["reading","읽기"],["build","Build"],["practice","Practice"],["saved","Saved"],["settings","Settings"]];
/* Declutter 2026-12-19: 4 hubs, nothing removed. Stats = practice screen, progress tab. */
const HUBS=[
 ["home","Home",[["home","Home"]]],
 ["learn","Learn",[["course","Course"],["build","Build"]]],
 ["practice","Practice",[["practice","Practice"],["conversation","대화"],["reading","읽기"],["assignments","과제"],["vocab","단어"]]],
 ["progress","Progress",[["saved","Saved"],["stats","Stats"]]]
];
let curScreen="home";
function hubOf(screen){
 if(screen==="home")return "home";
 if(screen==="course"||screen==="build")return "learn";
 if(screen==="saved")return "progress";
 if(screen==="practice")return window.__ksbTabName==="progress"?"progress":"practice";
 if(screen==="conversation"||screen==="reading"||screen==="assignments")return "practice";
 return null;
}
function goSub(k){
 closeHubSheet();
 if(k==="stats"||k==="vocab"){
  showScreen("practice/"+(k==="stats"?"progress":"vocab"));
  /* route focus lands on the selected tab, not the sidebar row:
     one highlight (Stats/단어) + one focus ring, in the same place */
  requestAnimationFrame(()=>{const t=document.getElementById(
   k==="stats"?"tab-progress":"tab-vocab");
   if(t&&t.getAttribute("aria-selected")==="true"&&
      getComputedStyle(t).display!=="none")t.focus({preventScroll:true})});
  return}
 showScreen(k);
}
function paintNavActive(){window.__ksbPaintNav=paintNavActive;
 const hub=hubOf(curScreen),statsOn=curScreen==="practice"&&window.__ksbTabName==="progress",backupOn=curScreen==="practice"&&window.__ksbTabName==="backup";
 document.querySelectorAll("[data-screen]").forEach(b=>{
  let on=b.dataset.screen===curScreen;
  if((statsOn||backupOn)&&b.dataset.screen==="practice")on=false;
  if(b.classList.contains("on")!==on)b.classList.toggle("on",on);
  if(on){if(b.getAttribute("aria-current")!=="page")b.setAttribute("aria-current","page")}
  else if(b.hasAttribute("aria-current"))b.removeAttribute("aria-current");
 });
 document.querySelectorAll("[data-stats]").forEach(b=>{
  if(b.classList.contains("on")!==statsOn)b.classList.toggle("on",statsOn);
  if(statsOn){if(b.getAttribute("aria-current")!=="page")b.setAttribute("aria-current","page")}
  else if(b.hasAttribute("aria-current"))b.removeAttribute("aria-current");
 });
 const vocabOn=curScreen==="practice"&&window.__ksbTabName==="vocab";
 document.querySelectorAll("[data-vocab-nav]").forEach(b=>{
  if(b.classList.contains("on")!==vocabOn)b.classList.toggle("on",vocabOn);
  if(vocabOn){if(b.getAttribute("aria-current")!=="page")b.setAttribute("aria-current","page")}
  else if(b.hasAttribute("aria-current"))b.removeAttribute("aria-current");
 });
 document.querySelectorAll('[data-screen="practice"]').forEach(b=>{
  if(vocabOn){b.classList.remove("on");b.removeAttribute("aria-current")}
 });
 document.querySelectorAll("[data-hub]").forEach(b=>{
  const on=b.dataset.hub===hub;
  if(b.classList.contains("on")!==on)b.classList.toggle("on",on);
  if(on){if(b.getAttribute("aria-current")!=="page")b.setAttribute("aria-current","page")}
  else if(b.hasAttribute("aria-current"))b.removeAttribute("aria-current");
 });
 const _setCur=(el,on)=>{if(!el)return;if(el.classList.contains("on")!==on)el.classList.toggle("on",on);
  if(on){if(el.getAttribute("aria-current")!=="page")el.setAttribute("aria-current","page")}
  else if(el.hasAttribute("aria-current"))el.removeAttribute("aria-current")};
 _setCur($id("settingsBtn"),curScreen==="settings");
 _setCur($id("backupBtn"),curScreen==="practice"&&window.__ksbTabName==="backup");
 const _ov=$id("b1pOverlay"),_b1=$id("b1pNav"),_b1on=!!(_ov&&!_ov.hidden);
 if(_b1){if(_b1.classList.contains("on")!==_b1on)_b1.classList.toggle("on",_b1on);
  _b1.removeAttribute("aria-current");
  if(_b1.getAttribute("aria-expanded")!==String(_b1on))_b1.setAttribute("aria-expanded",String(_b1on))}
}
let hubSheetEl=null,hubSheetReturn=null;
function closeHubSheet(){
 if(hubSheetEl){hubSheetEl.hidden=true}
 document.querySelectorAll("[data-hub]").forEach(b=>b.setAttribute("aria-expanded","false"));
}
function openHubSheet(hubKey,btn){
 const hub=HUBS.find(h=>h[0]===hubKey);if(!hub)return;
 if(!hubSheetEl){
  hubSheetEl=document.createElement("div");hubSheetEl.id="hubSheet";hubSheetEl.hidden=true;
  hubSheetEl.innerHTML='<div class="hubsheet-backdrop" data-hub-close></div><div class="hubsheet-card" role="dialog" aria-modal="true" aria-labelledby="hubSheetTitle"><div class="hubsheet-head"><h2 id="hubSheetTitle"></h2><button type="button" class="iconbtn" data-hub-close aria-label="Close">\u00d7</button></div><div class="hubsheet-items"></div></div>';
  document.body.appendChild(hubSheetEl);
  hubSheetEl.addEventListener("click",e=>{if(e.target.closest("[data-hub-close]")){closeHubSheet();if(hubSheetReturn)hubSheetReturn.focus({preventScroll:true})}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&hubSheetEl&&!hubSheetEl.hidden){closeHubSheet();if(hubSheetReturn)hubSheetReturn.focus({preventScroll:true})}});
 }
 hubSheetReturn=btn||null;
 $id("hubSheetTitle").textContent=hub[1];
 const box=hubSheetEl.querySelector(".hubsheet-items");
 box.innerHTML=hub[2].map(([k,label])=>{
  const icon=k==="stats"?ICONS.progress:(ICONS[k]||"");
  const on=k==="stats"?(curScreen==="practice"&&window.__ksbTabName==="progress")
   :k==="vocab"?(curScreen==="practice"&&window.__ksbTabName==="vocab")
   :curScreen===k&&!(k==="practice"&&["progress","backup","vocab"].includes(window.__ksbTabName));
  return `<button type="button" class="hubsheet-item${on?" on":""}" data-sub="${k}" ${on?'aria-current="page"':""}>${icon}<span>${label}</span>${on?'<span class="hubsheet-check" aria-hidden="true">\u2713</span>':""}</button>`;
 }).join("");
 box.querySelectorAll("[data-sub]").forEach(b=>b.addEventListener("click",()=>goSub(b.dataset.sub)));
 hubSheetEl.hidden=false;
 document.querySelectorAll("[data-hub]").forEach(b=>b.setAttribute("aria-expanded",b.dataset.hub===hubKey?"true":"false"));
 const first=box.querySelector(".hubsheet-item.on")||box.querySelector(".hubsheet-item");
 if(first)first.focus({preventScroll:true});
}
function buildNav(){
 const item=([k,label])=>{
  if(k==="stats")return `<button type="button" class="navitem" data-stats="1" aria-label="Stats" title="Stats">${ICONS.progress}<span class="lbl">Stats</span></button>`;
  if(k==="vocab")return `<button type="button" class="navitem" data-vocab-nav="1" aria-label="단어" title="단어">${ICONS.vocab}<span class="lbl">단어</span></button>`;
  return `<button type="button" class="navitem" data-screen="${k}" aria-label="${label}" title="${label}">${ICONS[k]}<span class="lbl">${label}</span>${k==="practice"?'<span class="navbadge" id="navMissBadge" hidden></span>':""}${k==="saved"?'<span class="navcount" id="navSavedCount"></span>':""}</button>`;
 };
 let html=item(["home","Home"]);
 for(const [hubKey,hubLabel,subs] of HUBS.slice(1)){
  html+=`<div class="side-h hub-h" aria-hidden="true">${hubLabel}</div>`+subs.map(item).join("");
 }
 $id("sidenav").innerHTML=html;
 $id("bottomnav").innerHTML=HUBS.map(([hubKey,hubLabel])=>`<button type="button" data-hub="${hubKey}" aria-label="${hubLabel}" aria-haspopup="${hubKey==="home"?"false":"dialog"}" aria-expanded="false">${ICONS[hubKey]}<span>${hubLabel}</span>${hubKey==="practice"?'<span class="navbadge" id="bnMissBadge" hidden></span>':""}</button>`).join("");
 document.querySelectorAll("[data-screen]").forEach(b=>b.addEventListener("click",()=>{closeHubSheet();showScreen(b.dataset.screen)}));
 document.querySelectorAll("[data-stats]").forEach(b=>b.addEventListener("click",()=>goSub("stats")));
 document.querySelectorAll("[data-vocab-nav]").forEach(b=>b.addEventListener("click",()=>goSub("vocab")));
 document.querySelectorAll("[data-hub]").forEach(b=>b.addEventListener("click",()=>{
  if(b.dataset.hub==="home"){closeHubSheet();showScreen("home")}
  else if(hubSheetEl&&!hubSheetEl.hidden&&b.getAttribute("aria-expanded")==="true")closeHubSheet();
  else openHubSheet(b.dataset.hub,b);
 }));
 paintNavActive();
}
function streakDisplay(m){
 const tk=todayKey(),yd=new Date();yd.setDate(yd.getDate()-1);const yk=todayKey(yd.getTime());
 return (m.streak.last===tk||m.streak.last===yk)?(m.streak.cur||0):0;
}
window.__ksbStreakDisplay=streakDisplay;
/* Streak/XP count-up: animates only when the value changes
   (first paint counts from 0). Reduced motion = instant. */
const _countLast={};
function countNum(key,val){
 const from=_countLast[key];_countLast[key]=val;
 return `<span class="count-num" data-count-key="${key}" data-count-from="${from==null?0:from}" data-count-to="${val}">${val}</span>`;
}
function runCountUps(root){
 const reduce=document.body.classList.contains("reducemotion")||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
 (root||document).querySelectorAll(".count-num[data-count-to]").forEach(el=>{
  const to=+el.dataset.countTo,from=+el.dataset.countFrom;
  delete el.dataset.countTo;
  if(reduce||from===to||!isFinite(to)){el.textContent=to;return}
  const t0=performance.now(),dur=650;
  const tick=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);
   el.textContent=Math.round(from+(to-from)*e);
   if(k<1&&el.isConnected)requestAnimationFrame(tick);else el.textContent=to};
  requestAnimationFrame(tick);
 });
}
window.__ksbRunCountUps=runCountUps;
function paintStats(){
 try{reconcileStreak()}catch(e){}
 const m=ensureMeta(),lv=levelOf(m.xp),doneToday=m.streak.last===todayKey();
 $id("streakPill").innerHTML=`<span class="flame${doneToday?"":" off"}">${ICONS.flame}</span>${countNum("streakPill",streakDisplay(m))}`;
 $id("streakPill").title=doneToday?"Daily streak — done today":"Daily streak — 10 answers or one finished activity today; weekends count";$id("streakPill").setAttribute("aria-label",$id("streakPill").title);
 $id("xpPill").innerHTML=`${ICONS.bolt}Lv ${countNum("xpLevel",lv.level)}`;
 $id("xpPill").title=`Level ${lv.level} · ${lv.into}/${lv.need} XP in this level · ${lv.need-lv.into} XP to Level ${lv.level+1}`;
 $id("xpPill").setAttribute("aria-label",$id("xpPill").title);
 const miss=(prog.miss||[]).length;
 ["navMissBadge","bnMissBadge"].forEach(id=>{const b=$id(id);if(b){const _l=window.__ksbSchedule&&!window.__ksbSchedule.allowed("mistakes");b.hidden=!miss||_l;b.textContent=miss}});
 const sc=$id("navSavedCount");if(sc)sc.textContent=saved.length||"";
 $id("sideXp").innerHTML=`<div class="lv">Level ${countNum("sideLevel",lv.level)}</div>
  <div class="meter xp" role="progressbar" aria-label="XP progress" aria-valuemin="0" aria-valuemax="${lv.need}" aria-valuenow="${lv.into}"><i style="width:${Math.round(lv.into/lv.need*100)}%"></i></div>
  <div class="cap">${countNum("sideXp",lv.into)}/${lv.need} XP in Level ${lv.level} · ${lv.need-lv.into} XP to Level ${lv.level+1} · daily streak ${countNum("sideStreak",streakDisplay(m))}</div>`;
 const lb=+store.get("ksb_lastbackup")||0;
 $id("backupWhen").textContent=lb?(window.__ksbAmsKey?window.__ksbAmsKey(lb):new Date(lb).toISOString().slice(0,10)).slice(5):"never";
 const _bb=$id("backupBtn");
 if(_bb){const _lbl=lb?"Backup — last backup "+(window.__ksbAmsKey?window.__ksbAmsKey(lb):new Date(lb).toISOString().slice(0,10)):"Backup — never backed up";
  _bb.setAttribute("aria-label",_lbl);_bb.title=_lbl;}
}
function showScreen(name,push){ window.__ksbNavGen=(window.__ksbNavGen||0)+1; stopSpeak(); micStopAll(); const _prevScreen=curScreen;
 let _wantTab=null;
 if(typeof name==="string"&&name.includes("/")){const _p=name.split("/");name=_p[0];_wantTab=_p[1]||null}
 if(!NAV.some(n=>n[0]===name)){name="home";_wantTab=null;
  try{history.replaceState(null,"","#home")}catch(e){}}
 const _sch=window.__ksbSchedule;
 if(_sch&&!_sch.free()){
  const _mode={course:"course",build:"build",conversation:"conversation",reading:"reading"}[name]
   ||(name==="assignments"?(_sch.requiredToday().includes("assignments")?"assignments":_sch.requiredToday().includes("longform")?"longform":"assignments"):null);
  if(_mode&&!_sch.allowed(_mode)){
   if(window.toast)toast("🔒 "+((_sch.MODES[_mode]&&_sch.MODES[_mode].label)||_mode)+" unlocks "+_sch.unlockText(_mode)+" — strict schedule");
   try{history.replaceState(null,"","#home")}catch(e){}
   if(curScreen==="home"||name==="home")return false;
   name="home";_wantTab=null;
  }
 }
 if(_prevScreen!==name){if(typeof clearToast==="function")clearToast();if(window.__ksbClearAnnounce)window.__ksbClearAnnounce()}
 curScreen=name;window.__screen=name;
 document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("on",s.id==="screen-"+name));
 paintNavActive();
 const skip=$id("skipLink");
 if(skip){
  if(name==="build"){skip.textContent="Skip to your sentence";skip.setAttribute("href","#sentenceBar")}
  else{skip.textContent="Skip to main content";skip.setAttribute("href","#screen-"+name)}
 }
 if(push!==false){const _h="#"+name+(_wantTab?"/"+_wantTab:"");if(location.hash!==_h){try{history.pushState(null,"",_h)}catch(e){}}}
 if(name==="home"&&!(document.readyState==="loading"&&!window.__ksbHomeOwnerReady))renderDashboard();
 if(name==="build"){chipOrderKey=null;applySteps()}
 if(name==="course"&&window.__ksbCourse)window.__ksbCourse.render();
 if(name==="assignments"&&window.__ksbAssignments)window.__ksbAssignments.render();
 if(name!=="assignments"&&window.__ksbAssignments)window.__ksbAssignments.onLeave();
 if(name==="conversation"&&window.__ksbConversation)window.__ksbConversation.render();
 if(name!=="conversation"&&window.__ksbConversation)window.__ksbConversation.onLeave();
 if(name==="reading"&&window.__ksbReading)window.__ksbReading.render();
 if(name!=="reading"&&window.__ksbReading)window.__ksbReading.onLeave();
 if(name==="settings")renderSettings();
 if(name==="practice"){renderHub();
  if(_wantTab){if(!switchTab(_wantTab,false)){try{history.replaceState(null,"","#practice/"+(window.__ksbTabName||"session"))}catch(e){}}}
  else if(["backup","progress"].includes(window.__ksbTabName||"")){
   const _first=_sch&&!_sch.free()?_sch.requiredToday().find(m=>_sch.allowed(m)&&document.querySelector('.tab[data-tab="'+m+'"]')):null;
   if(!switchTab(_first||(_sch&&!_sch.free()?"dictation":"session"),false))switchTab("dictation",false);
  }
  else if(_sch&&!_sch.free()&&!["strengths","dictation","vocab"].includes(window.__ksbTabName||"session")&&!_sch.allowed(window.__ksbTabName||"session")){
   const _first=_sch.requiredToday().find(m=>_sch.allowed(m)&&document.querySelector('.tab[data-tab="'+m+'"]'));
   switchTab(_first||"dictation",false);
  }
  const selTab=document.querySelector('.tab[aria-selected="true"]:not([hidden])');
  if(selTab)selTab.scrollIntoView({inline:"center",block:"nearest",behavior:"auto"});}
 paintStats();checkBackupBanner();paintNavActive();
 if(window.__ksbIntegrator2&&window.__ksbIntegrator2.paint)window.__ksbIntegrator2.paint();
 if(window.__ksbHomeAssemble)window.__ksbHomeAssemble();
 if(name==="home"&&_prevScreen!=="home"){const _hs=document.querySelector("#screen-home > .scroll");if(_hs)_hs.scrollTop=0}
 return true;
}
window.addEventListener("hashchange",()=>{
 const raw=location.hash.replace("#","");const h=raw.toLowerCase();
 if(!h){if(curScreen!=="home")showScreen("home",false);return}
 const _alias={stats:"practice/progress",progress:"practice/progress",backup:"practice/backup",mistakes:"practice/mistakes",dictation:"practice/dictation",game:"practice/game"};
 const route=_alias[h]||h,_base=route.split("/")[0];
 if(!NAV.some(n=>n[0]===_base)){try{history.replaceState(null,"","#home")}catch(e){}if(curScreen!=="home")showScreen("home",false);try{toast("That link isn't a page here — showing Home")}catch(e){}return}
 if(route!==raw){try{history.replaceState(null,"","#"+route)}catch(e){}}
 if(_base==="practice"&&!route.includes("/")){showScreen("practice",false);return}
 if(route!==curScreen)showScreen(route,false);
 else if(_base==="practice"&&route.includes("/"))switchTab(route.split("/")[1],false);
});
/* ---------- toast ---------- */
let toastEl=null,toastTimer=null;
function clearToast(){clearTimeout(toastTimer);document.querySelectorAll(".toast").forEach(t=>t.remove());toastEl=null}window.__ksbClearToast=clearToast;
function toast(msg,actionLabel,fn){
 clearToast();
 toastEl=document.createElement("div");toastEl.className="toast";toastEl.setAttribute("role","status");
 toastEl.innerHTML=`<span>${esc(msg)}</span>${actionLabel?`<button type="button">${esc(actionLabel)}</button>`:""}`;
 if(actionLabel)toastEl.querySelector("button").onclick=()=>{fn&&fn();clearToast()};
 document.body.appendChild(toastEl);
 clearTimeout(toastTimer);toastTimer=setTimeout(clearToast,4200);
}

/* ---------- B1 content lock ----------
   B1 unlocks only by passing the B1 Entry Test (prog.meta.b1plus.entry.passed),
   or if the old rule was already met (legacy cleared flag + particles >= 90%),
   or b1UnlockedAt is set. Latched once earned. No override anywhere. */
const B1_PARTICLE_KEYS=FEATS.filter(f=>f.g==="Particles"&&f.key!=="obj:omit").map(f=>f.key); /* obj:omit never increments */
const B1_CORE_KEYS=["subj:topic","subj:subject","obj:obj"];
const B1_PARTICLE_MIN=30,B1_CORE_MIN=5,B1_PARTICLE_PCT=90,B1_WINDOW=40;
function b1ParticleStats(){
 /* Recent window first: accuracy over the most recent 40 particle answers
    in prog.hist (so a 71% lifetime can actually recover). Until 30 recent
    particle answers exist, fall back to lifetime prog.quiz aggregate.
    Either way: >=30 attempts AND each core particle (은/는 subject,
    이/가 subject, 을/를 object) >=5 attempts — can't farm 하고 alone. */
 const hist=(Array.isArray(prog.hist)?prog.hist:[])
  .filter(h=>Array.isArray(h)&&B1_PARTICLE_KEYS.includes(h[1])).slice(-B1_WINDOW);
 let correct=0,attempts=0;const perKey={};
 /* core coverage always from lifetime counts (window is only for %) */
 for(const k of B1_PARTICLE_KEYS){const q=(prog.quiz||{})[k];
  perKey[k]=Array.isArray(q)?Math.max(0,Math.floor(+q[1])||0):0}
 if(hist.length>=B1_PARTICLE_MIN){
  attempts=hist.length;
  for(const h of hist)if(h[2])correct++;
  return{correct,attempts,perKey,window:true};
 }
 for(const k of B1_PARTICLE_KEYS){const q=(prog.quiz||{})[k];
  if(Array.isArray(q)){const n=Math.max(0,Math.floor(+q[1])||0);
   attempts+=n;correct+=Math.min(n,Math.max(0,Math.floor(+q[0])||0))}}
 return{correct,attempts,perKey,window:false};
}
function b1Status(){
 const m=ensureMeta();
 const lockin=!!(m.course&&m.course.lockin&&m.course.lockin.cleared);
 const ps=b1ParticleStats();
 const pct=ps.attempts?Math.floor(ps.correct/ps.attempts*100):0; /* floor: never shows 90 while locked */
 const coreOk=B1_CORE_KEYS.every(k=>(ps.perKey[k]||0)>=B1_CORE_MIN);
 const particles=ps.attempts>=B1_PARTICLE_MIN&&coreOk&&ps.correct/ps.attempts*100>=B1_PARTICLE_PCT;
 const earned=lockin&&particles;
 const entryPassed=!!(m.b1plus&&m.b1plus.entry&&m.b1plus.entry.passed);
 const unlocked=!!m.b1UnlockedAt||earned||entryPassed; /* latched: once earned, never re-locks */
 const parts=unlocked?["✓ B1 content unlocked — ready to start B1"]:[
  "Pass the B1 Entry Test (B1–B2 study) — 80% overall, 70% in every section, 9/10 particles"];
 return{lockin,entryPassed,correct:ps.correct,attempts:ps.attempts,pct,particles,coreOk,
  window:ps.window,unlocked,parts,remainingText:unlocked?"":parts.join(" · ")};
}
const b1LockedAssignment=a=>!!a&&(/^(asg-(news|drama)-)/.test(a.id||"")||a.b1Lock||a.cefr==="B1 stretch")&&!b1Status().unlocked;
function b1CheckCelebrate(){
 try{const st=b1Status(),m=ensureMeta();
  if(st.unlocked&&!m.b1UnlockedAt){m.b1UnlockedAt=Date.now();saveProg()}
  if(st.unlocked&&!m.b1CelebratedAt){m.b1CelebratedAt=Date.now();saveProg();
   playSfx("unlock",{force:true});toast("🔓 B1 content unlocked — ready to start B1. 잘했어요!");}
 }catch(e){}
}
window.__ksbB1={status:b1Status,unlocked:()=>b1Status().unlocked,lockedAssignment:b1LockedAssignment,
 check:b1CheckCelebrate,particleKeys:B1_PARTICLE_KEYS,coreKeys:B1_CORE_KEYS,
 particleMin:B1_PARTICLE_MIN,coreMin:B1_CORE_MIN,particlePct:B1_PARTICLE_PCT};
/* ---------- backup reminder ---------- */
function hasAnyData(){return saved.length||(prog.hist||[]).length||(prog.miss||[]).length||Object.keys(prog.seen||{}).length}
let _bannerShown=false;
function checkBackupBanner(){
 const slot=$id("bannerSlot");if(!slot)return;
 const _host=document.querySelector("#screen-"+curScreen+" > .scroll");
 if(_host){if(slot.parentNode!==_host)_host.prepend(slot)}
 else{const _mc=$id("maincol"),_sc=$id("screens");
  if(_mc&&_sc&&slot.parentNode!==_mc)_mc.insertBefore(slot,_sc)}
 const lb=+store.get("ksb_lastbackup")||0;
 const stale=hasAnyData()&&(!lb||Date.now()-lb>7*DAYMS)&&Date.now()>(SET.backupSnooze||0);
 if(!stale||curScreen==="practice"||_bannerShown){slot.innerHTML="";return}
 _bannerShown=true;
 const days=lb?Math.floor((Date.now()-lb)/DAYMS):null;
 slot.innerHTML=`<div class="banner" role="status"><p><b>Back up your Korean.</b> ${lb?`Last backup was ${days} day${days===1?"":"s"} ago.`:"You haven't downloaded a backup yet."} ${(localStorage.getItem("ksb_sync_code")?"Cloud sync is on — a backup file is still a good extra copy.":"Saved sentences and progress live only in this browser.")}</p>
  <button class="btn sm primary" id="bannerBackup" type="button">Back up now</button>
  <button class="btn sm ghost" id="bannerSnooze" type="button">Remind me later</button>
  <button class="btn sm ghost" id="bannerClose" type="button" aria-label="Dismiss backup reminder for 7 days" title="Dismiss for 7 days">×</button></div>`;
 $id("bannerBackup").onclick=()=>{backupData();toast("Backup downloaded");checkBackupBanner();paintStats()};
 $id("bannerSnooze").onclick=()=>{SET.backupSnooze=Date.now()+7*DAYMS;saveSet();slot.innerHTML=""};
 const _bc=$id("bannerClose");if(_bc)_bc.onclick=()=>{SET.backupSnooze=Date.now()+7*DAYMS;saveSet();slot.innerHTML=""};
}

/* ---------- dashboard ---------- */
const HILL=`<svg class="hill" viewBox="0 0 220 92" aria-hidden="true"><circle cx="168" cy="26" r="17" fill="#cd2e3a" opacity=".85"/><path d="M0 78 Q55 34 110 62 T220 58 V92 H0z" fill="#2f6fde" opacity=".8"/><path d="M0 86 Q70 58 140 76 T220 74 V92 H0z" fill="#2f6fde" opacity=".45"/><path d="M28 52 q14-12 30-2M52 40 q12-9 24-1" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/></svg>`;
function weekDots(){
 const days=(prog.time&&prog.time.days)||{},out=[];
 for(let i=6;i>=0;i--){const dd=new Date();dd.setHours(12,0,0,0);dd.setDate(dd.getDate()-i);const t=dd.getTime(),k=todayKey(t);
  const done=(days[k]||0)>30000||(prog.hist||[]).some(h=>todayKey(h[0])===k);
  out.push(`<i class="${done?"done":""}${i===0?" today":""}" title="${k}">${"SMTWTFS"[new Date(t).getDay()]}</i>`)}
 return `<div class="weekdots" aria-label="Last 7 days">${out.join("")}</div>`;
}

function contribGrid(weeks,homeRecorded){window.__ksbContribGrid=contribGrid;
 weeks=weeks||26;const days=(prog.time&&prog.time.days)||{},hist={};
 (prog.hist||[]).forEach(h=>{const k=window.__ksbAmsKey?window.__ksbAmsKey(h[0]):todayKey(h[0]);hist[k]=(hist[k]||0)+1});
 const now=window.__ksbNow?window.__ksbNow():new Date();now.setHours(12,0,0,0);
 const dow=(now.getDay()+6)%7;const start=new Date(now);start.setDate(now.getDate()-dow-(weeks-1)*7);
 const legend=`<div class="contrib-legend" aria-hidden="true"><span>Less</span><i class="cg l0"></i><i class="cg l1"></i><i class="cg l2"></i><i class="cg l3"></i><i class="cg l4"></i><span>More</span></div>`;
 const cell=(t)=>{
  if(t>now)return{html:'<i class="cg future" aria-hidden="true"></i>',recorded:false};
  const k=window.__ksbAmsKey?window.__ksbAmsKey(t.getTime()):todayKey(t.getTime());
  const ms=(window.__ksbDayMinutes?window.__ksbDayMinutes(k):0)*60000;const ans=hist[k]||0;
  const lv=ms>=1200000?4:ms>=600000?3:ms>=180000?2:ms>30000?1:0;
  const tip=`${k} · ${Math.round(ms/60000)} min`;
  return{html:`<i class="cg l${lv}" data-tip="${tip}" aria-label="${tip}" tabindex="-1"></i>`,
   recorded:ms>0};
 };
 const weekHTML=(w)=>{
  let html="",recordedDays=0;
  for(let d=0;d<7;d++){const t=new Date(start);t.setDate(start.getDate()+w*7+d);
   const c=cell(t);html+=c.html;if(c.recorded)recordedDays++}
  return{html,recordedDays};
 };
 if(!homeRecorded){
  /* Progress: unchanged full grid, every week and day in range. */
  let cells="";
  for(let w=0;w<weeks;w++)cells+=weekHTML(w).html;
  return `<div class="contrib-cap">Activity · last ${weeks} weeks</div><div class="contrib" role="group" aria-label="Activity, last ${weeks} weeks">${cells}</div>${legend}`;
 }
 /* Home only: contiguous weeks from one week before the first recorded
    activity in range through the current week. Empty weeks between
    recorded weeks are NOT skipped; empty days stay visible with
    tooltips. Compact normal column spacing (see .contrib CSS). */
 const rendered=[];
 for(let w=0;w<weeks;w++)rendered.push(weekHTML(w));
 const first=rendered.findIndex(r=>r.recordedDays>0);
 if(first<0){
  const emptyCells=weekHTML(weeks-2).html+weekHTML(weeks-1).html;
  return `<div class="contrib-cap">Study activity · none yet · today 0 min</div><div class="contrib" style="--cg:17px" role="group" aria-label="Recorded activity, none in the last ${weeks} weeks" data-active-weeks="0" data-recorded-days="0" data-shown-weeks="2">${emptyCells}</div><p class="hint" style="margin:4px 0">No recorded activity yet — a short session today starts the grid.</p>${legend}`;
 }
 let cells=first>0?weekHTML(first-1).html:""; /* the one pre-first week */
 let activeWeeks=0,recordedDays=0;
 for(let w=first;w<weeks;w++){
  cells+=rendered[w].html;
  if(rendered[w].recordedDays>0){activeWeeks++;recordedDays+=rendered[w].recordedDays}
 }
 const shownWeeks=Math.min(weeks,weeks-first+(first>0?1:0));
 const label=`Recorded activity, ${recordedDays} day${recordedDays===1?"":"s"} across ${activeWeeks} week${activeWeeks===1?"":"s"} in the last ${weeks} weeks, starting one week before the first recorded activity through the current week`;
  const cg=shownWeeks<=4?17:shownWeeks<=8?15:shownWeeks<=14?13:11;
  return `<div class="contrib-cap">Study activity · ${shownWeeks} week${shownWeeks===1?"":"s"} shown · today ${window.__ksbDayMinutes?window.__ksbDayMinutes(window.__ksbAmsToday()):0} min</div><div class="contrib" style="--cg:${cg}px" role="group" aria-label="${label}" data-active-weeks="${activeWeeks}" data-recorded-days="${recordedDays}" data-shown-weeks="${shownWeeks}">${cells}</div>${legend}`;
}
/* Contribution grid hover/tap/focus tooltip: date · minutes only. */
(function(){
 if(window.__contribTip)return;window.__contribTip=true;
 let tip=null,current=null;
 const hide=()=>{if(tip)tip.remove();tip=null;current=null};
 const show=(el)=>{
  if(!el||!el.dataset||!el.dataset.tip)return;
  if(current===el&&tip)return;
  hide();current=el;
  tip=document.createElement("div");tip.className="contrib-tip";
  tip.setAttribute("role","tooltip");tip.textContent=el.dataset.tip;
  document.body.appendChild(tip);
  const r=el.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight;
  let x=r.left+r.width/2-tw/2,y=r.top-th-8;
  x=Math.max(8,Math.min(x,innerWidth-tw-8));
  if(y<8)y=r.bottom+8;
  tip.style.left=x+"px";tip.style.top=y+"px";
 };
 const cellOf=e=>e.target&&e.target.closest?e.target.closest(".contrib .cg[data-tip]"):null;
 document.addEventListener("pointerover",e=>{const c=cellOf(e);if(c)show(c)});
 document.addEventListener("pointerout",e=>{const c=cellOf(e);
  if(c&&current===c&&!(e.relatedTarget&&c.contains(e.relatedTarget)))hide()});
 document.addEventListener("click",e=>{const c=cellOf(e);if(c){show(c);c.focus({preventScroll:true})}else hide()});
 document.addEventListener("focusin",e=>{const c=cellOf(e);if(c)show(c)});
 document.addEventListener("focusout",e=>{if(current&&e.target===current)hide()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")hide()});
 addEventListener("scroll",hide,true);addEventListener("resize",hide);
})();
function currentSentenceKo(){
 try{const a=activeSel();return isComplete(a)?plain(buildTokens(tense,a),true):""}catch(e){return""}
}
function resumeAge(t){if(!t)return"";const d=Date.now()-t;if(d<36e5)return Math.max(1,Math.round(d/60000))+" min ago";if(d<864e5)return Math.round(d/36e5)+" h ago";return Math.round(d/864e5)+" days ago"}
function resumeRowsHTML(exclude){
 const rows=[];
 const push=(surface,title,detail,updatedAt)=>rows.push({surface,title,detail,updatedAt:updatedAt||0});
 try{const r=prog.resume;if(r&&Array.isArray(r.plan)&&r.plan.length)push("session","Recommended session",Math.min(r.i||0,r.plan.length)+" of "+r.plan.length+" done",r.updatedAt||r.startedAt)}catch(e){}
 try{const u=JSON.parse(store.get("ksb_ui")||"null");const picked=u&&u.sel?Object.values(u.sel).filter(v=>v!=null).length:0;
  if(picked)push("builder","Builder sentence",picked+" part"+(picked===1?"":"s")+" picked"+(currentSentenceKo()?" · "+currentSentenceKo():""),u.updatedAt)}catch(e){}
 [["course",window.__ksbCourse],["assignments",window.__ksbAssignments],["conversation",window.__ksbConversation],["reading",window.__ksbReading]].forEach(([surface,mod])=>{
  try{const info=mod&&mod.resumeInfo&&mod.resumeInfo();if(info)push(surface,info.title,info.detail,info.updatedAt)}catch(e){}});
 rows.sort((a,b)=>b.updatedAt-a.updatedAt);
 const _modeOf={session:"session",builder:"build",course:"course",assignments:"assignments",conversation:"conversation",reading:"reading"};
 const _sch=window.__ksbSchedule;
 const kept=rows.filter(r=>r.surface!==exclude&&(!_sch||_sch.free()||_sch.allowed(_modeOf[r.surface])));
 rows.length=0;rows.push(...kept);
 if(!rows.length)return"";
 return `<div class="resume-list">${rows.map(r=>{const stale=r.updatedAt&&Date.now()-r.updatedAt>7*864e5;
  return `<div class="resume-row"><span><b>${esc(r.title)}</b><small>${esc(r.detail||"")}${r.updatedAt?" · "+resumeAge(r.updatedAt):""}${stale?" · untouched over a week":""}</small></span>
  <span class="resume-btns"><button class="btn sm primary" type="button" data-resume="${r.surface}">${stale?"Resume anyway":"Continue"}</button>${stale?`<button class="btn sm ghost" type="button" data-restart="${r.surface}">Restart</button>`:""}</span></div>`}).join("")}</div>`;
}
function wireResumeRows(){
 $id("dashGrid").querySelectorAll("[data-resume]").forEach(b=>b.onclick=()=>{
  const s=b.dataset.resume;
  if(s==="session"){showScreen("practice");switchTab("session");resumeRS()}
  else if(s==="builder"){showScreen("build")}
  else{showScreen(s);const mod={course:window.__ksbCourse,assignments:window.__ksbAssignments,conversation:window.__ksbConversation,reading:window.__ksbReading}[s];if(mod&&mod.resume)mod.resume()}
 });
 $id("dashGrid").querySelectorAll("[data-restart]").forEach(b=>b.onclick=()=>{
  const s=b.dataset.restart;
  if(!confirm("Restart this from the beginning? The saved in-progress attempt will be discarded."))return;
  if(s==="session"){prog.resume=null;ensureMeta().resumeClearedAt=Date.now();saveProg();showScreen("practice");switchTab("session");startRS()}
  else if(s==="builder"){try{for(const k in sel)sel[k]=null;structure="basic";tense="pres";Object.assign(st,DEF_ST);update("");saveUI()}catch(e){}showScreen("build")}
  else{const mod={course:window.__ksbCourse,assignments:window.__ksbAssignments,conversation:window.__ksbConversation,reading:window.__ksbReading}[s];if(mod&&mod.discard)mod.discard();showScreen(s);if(mod&&mod.render)mod.render();renderDashboard()}
 });
}
function renderDashboard(){
 try{reconcileStreak()}catch(e){}
 const h=(window.__ksbNow?window.__ksbNow():new Date()).getHours();
 $id("greeting").textContent=(h>=5&&h<12)?"좋은 아침이에요":(h>=18&&h<23)?"좋은 저녁이에요":"안녕하세요";
 const m=ensureMeta(),lv=levelOf(m.xp),weak=weakFeats(3),a2=a2Mastery(),b1=b1Status();b1CheckCelebrate();
 const resume=(prog.resume&&Array.isArray(prog.resume.plan)&&prog.resume.plan.length)?prog.resume:null;
 const ko=currentSentenceKo();
 const due=dueItems().length,miss=(prog.miss||[]).length;
 $id("greetingSub").textContent=m.streak.last===todayKey()
  ?`Daily streak ${streakDisplay(m)} day${streakDisplay(m)===1?'':'s'} — today's Korean is done. Any more is a bonus.`
  :"Continue first — small steps today, in order.";
 let contTitle,contBody,contBtn,contAct;
 const _hasRes=m=>{try{return m==="course"?!!(window.__ksbCourse&&window.__ksbCourse.resumeInfo&&window.__ksbCourse.resumeInfo()):m==="assignments"?!!(window.__ksbAssignments&&window.__ksbAssignments.resumeInfo&&window.__ksbAssignments.resumeInfo()):m==="conversation"?!!(window.__ksbConversation&&window.__ksbConversation.resumeInfo&&window.__ksbConversation.resumeInfo()):m==="reading"?!!(window.__ksbReading&&window.__ksbReading.resumeInfo&&window.__ksbReading.resumeInfo()):false}catch(e){return false}};
 if(resume){contTitle="Continue your session";contBody=`<p>${Math.min(resume.plan.length,Math.max(resume.i||0,(resume.res||[]).length))} of ${resume.plan.length} done · focus: ${esc(resume.focus||"everyday Korean")}</p>
   <div class="meter"><i style="width:${Math.round(resume.i/resume.plan.length*100)}%"></i></div>`;contBtn="Continue session";contAct="resume"}
 else if(ko){contTitle="Continue building";contBody=`<div class="cont-ko" lang="ko">${esc(ko)}</div><p>Your last sentence is still in the builder.</p>`;contBtn="Open builder";contAct="build"}
 else{
  const sch=window.__ksbSchedule;let req=[];
  try{if(sch&&!sch.free())req=sch.requiredToday().filter(m=>!sch.doneToday(m))}catch(e){}
  const mins=SET.sessionLen===8?"~2 min":SET.sessionLen===20?"~5 min":"~3 min";
  if(req.length){const m0=req[0],lbl=(sch.MODES[m0]&&sch.MODES[m0].label)||m0;
   contTitle="Today first: "+lbl;
   contBody=`<p>${(()=>{try{const r=sch.state().days[sch.nowDate().getFullYear()+"-"+String(sch.nowDate().getMonth()+1).padStart(2,"0")+"-"+String(sch.nowDate().getDate()).padStart(2,"0")]||{};return req.reduce((a,m)=>a+Math.max(0,(r.need[m]||0)-(r.done[m]||0)),0)}catch(e){return req.length}})()} required session${req.length===1?"":"s"} left today. Start with ${esc(lbl)}.</p>`;
   contBtn=(_hasRes(m0)?"Continue ":"Start ")+lbl;contAct=m0}
  else if(sch&&!sch.free()&&sch.requiredToday().length){
   contTitle="Today's required work is done ✓";
   contBody=`<p>Other scheduled modes stay locked today. Always open: dictation, 과제, B1 Entry Test.</p>`;
   contBtn="Daily dictation";contAct="dictation"}
  else{contTitle="Start today's session";contBody=`<p>A short recommended session (${mins}, ${SET.sessionLen} items), tuned to what you need most.</p>`;contBtn="Start session";contAct="session"}}
 /* Continue must never point at a weekday-locked mode */
 try{const sch2=window.__ksbSchedule;
  if(sch2&&!sch2.free()){
   const modeOf=a=>a==="resume"?"session":a==="build"?"build":a;
   if(!["dictation"].includes(contAct)&&!sch2.allowed(modeOf(contAct))){
    const req2=sch2.requiredToday().filter(m=>!sch2.doneToday(m));
    if(req2.length){const lbl=(sch2.MODES[req2[0]]&&sch2.MODES[req2[0]].label)||req2[0];
     contTitle="Today first: "+lbl;
     contBody=`<p>${(()=>{try{const r=sch2.state().days[sch2.nowDate().getFullYear()+"-"+String(sch2.nowDate().getMonth()+1).padStart(2,"0")+"-"+String(sch2.nowDate().getDate()).padStart(2,"0")]||{};return req2.reduce((a,m)=>a+Math.max(0,(r.need[m]||0)-(r.done[m]||0)),0)}catch(e){return req2.length}})()} required session${req2.length===1?"":"s"} left today. Your saved work stays saved for the weekend.</p>`;
     contBtn=(_hasRes(req2[0])?"Continue ":"Start ")+lbl;contAct=req2[0]}
    else{contTitle="Today's required work is done ✓";
     contBody=`<p>Daily dictation, 과제, the B1 Entry Test, Saved, Stats, Strengths, Backup and study time stay open.</p>`;
     contBtn="Daily dictation";contAct="dictation"}
   }
  }}catch(e){}
 const _buildLocked=(()=>{try{const s2=window.__ksbSchedule;return !!s2&&!s2.free()&&!s2.allowed("build")}catch(e){return false}})();
 const focusTxt=weak.length?weak.slice(0,2).map(w=>w.f.label).join(" · "):"keeping your A2 solid";
 const listenWeak=skillScore("listen")<=skillScore("read");
 const _grid=$id("dashGrid");
 const _keep=[..._grid.children].filter(c=>["schedToday","dictHomeCard","opHomeCard","b1pHomeStudy","homeProgress","abgBenchHome"].includes(c.id));
 _grid.innerHTML=`
 <div class="card wide continue-card"><span class="eyebrow">Continue</span><h2>${contTitle}</h2>${contBody}
  <div class="actions"><button class="btn speak" data-dash="${contAct}" type="button">${contBtn}</button>${(()=>{try{const s3=window.__ksbSchedule;if(s3&&!s3.free()&&s3.requiredToday().includes("predict")&&!s3.doneToday("predict")&&contAct!=="predict"){const r=s3.state().days[s3.nowDate().getFullYear()+"-"+String(s3.nowDate().getMonth()+1).padStart(2,"0")+"-"+String(s3.nowDate().getDate()).padStart(2,"0")]||{};const _pc=Math.min(10,(r.counts&&r.counts.predict)||0);return '<button class="btn ghost" data-dash="predict" type="button">'+(_pc?'Continue':'Start')+' Predict '+_pc+'/10</button>'}return ""}catch(e){return ""}})()}
  ${_buildLocked||contAct==="build"?"":'<button class="btn ghost" data-dash="build" type="button">Build a sentence</button>'}</div>${resumeRowsHTML(contAct==="resume"?"session":contAct==="build"?"builder":contAct)}</div>
 <div class="card"><span class="eyebrow">Course · Lessons 26–33 + B1 Entry Test</span><h2>School mode</h2><p>${window.__ksbCourse?window.__ksbCourse.dashSub():"Lessons 26–33, then the B1 Entry Test to unlock B1."}</p><div class="actions"><button class="btn speak" data-dash="course" type="button">Open course</button></div>
    <div class="card"><span class="eyebrow">과제</span><h3>Listening 과제</h3><p class="sub" id="dashAssignmentsSub">${(()=>{const D=window.__KSB_ASSIGNMENTS||[];const tot=D.length||82;const lk=D.filter(a=>b1LockedAssignment(a)).length||(b1.unlocked?0:16);
 const nA2=D.filter(a=>a.section!=="long"&&(a.cefr==="A2"||a.cefr==="A2+")&&!b1LockedAssignment(a)).length;
 const nLong=D.filter(a=>a.section==="long"&&!b1LockedAssignment(a)).length;
 const nA1=D.filter(a=>a.section!=="long"&&a.cefr==="A1"&&!b1LockedAssignment(a)).length;return (tot-lk)+" open: "+nA1+" A1 review · "+nA2+" A2/A2+ short · "+nLong+" long-form"+(lk?" · 🔒 "+lk+" at B1":"")})()}</p><button class="btn primary" data-dash="assignments">Open 과제</button></div></div>
 <div class="card"><span class="eyebrow">대화 연습 · daily conversation</span><h2>Talk like a native</h2><p>${window.__ksbConversation?window.__ksbConversation.dashSub():"Café, store, friend, directions, shopping, doctor — mic first, offline or online AI."}</p><div class="actions"><button class="btn primary" data-dash="conversation" type="button">Start talking</button></div></div>
  <div class="card"><span class="eyebrow">읽기 · reading</span><h2>Read a little Korean</h2><p>${window.__ksbReading?window.__ksbReading.dashSub():"Short graded stories, tap a word for its meaning."}</p><div class="actions"><button class="btn primary" data-dash="reading" type="button">Start reading</button></div></div>
  <div class="card"><span class="eyebrow">Recommended for you</span><h2>${SET.sessionLen===8?"~2":SET.sessionLen===20?"~5":"~3"} minutes · ${SET.sessionLen} items</h2>${(()=>{try{const sch=window.__ksbSchedule;return sch&&!sch.free()&&sch.requiredToday().some(m=>!sch.doneToday(m))?'<p class="hint">🔒 Weekday: Recommended is locked until Saturday — today\'s required modes are open in Practice.</p>':""}catch(e){return ""}})()}
  <button class="rec-row" data-dash="session" type="button"><span class="ric">🎯</span><span><b>Recommended session</b><small>Focus: ${esc(focusTxt)}</small></span><span class="chev">›</span></button>
  <button class="rec-row" data-dash="${listenWeak?"listen":"read"}" type="button"><span class="ric">${listenWeak?"🎧":"📖"}</span><span><b>${listenWeak?"Listening":"Reading"}</b><small>${listenWeak?"Listening needs the work more than reading right now":"Reading is your weaker skill right now"}</small></span><span class="chev">›</span></button>
  <button class="rec-row" data-dash="${miss?"mistakes":"review"}" type="button"><span class="ric">${miss?"↩":"🃏"}</span><span><b>${miss?`Review ${miss} mistake${miss===1?"":"s"}`:`Review saved (${due} due)`}</b><small>${miss?"Fixing old mistakes is the fastest progress":"Spaced repetition keeps sentences alive"}</small></span><span class="chev">›</span></button></div>
 <div class="card"><span class="eyebrow">Quick actions</span><h2>Jump in</h2>
  <div class="tiles">
   <button class="tile" data-dash="build" type="button"><span style="font-size:1.5rem">🧩</span>Build</button>
   <button class="tile" data-dash="listen" type="button"><span style="font-size:1.5rem">🎧</span>Listen</button>
   <button class="tile" data-dash="type" type="button"><span style="font-size:1.5rem">⌨️</span>Type</button>
   <button class="tile" data-dash="game" type="button"><span style="font-size:1.5rem">🏪</span>편의점 game</button>
  </div></div>
 <div class="card"><span class="eyebrow">Streak & XP</span><h2>XP Level ${lv.level}</h2>
  <div class="meter xp" role="progressbar" aria-label="XP progress" aria-valuemin="0" aria-valuemax="${lv.need}" aria-valuenow="${lv.into}"><i style="width:${Math.round(lv.into/lv.need*100)}%"></i></div>
  <p>${countNum("cardXp",lv.into)}/${lv.need} XP in Level ${lv.level} · ${lv.need-lv.into} XP to Level ${lv.level+1} · Daily streak ${countNum("cardStreak",streakDisplay(m))} day${streakDisplay(m)===1?"":"s"} (best ${Math.max(m.streak.longest||0,m.streak.cur||0)}, any day)</p>
  
  <p class="hint">Daily streak: 10 answers or finishing an activity, any day (weekends count). Weekday streak in Today queue is separate: Mon–Fri required work, weekends never break it.</p>
  ${contribGrid(26,true)}</div>
 <div class="card"><span class="eyebrow">Saved & mistakes</span>
  <div style="display:flex;gap:26px;margin:8px 0"><div><span class="bignum">${saved.length}</span><div class="hint">saved</div></div>
  <div><span class="bignum">${miss}</span><div class="hint">mistakes</div></div>
  <div><span class="bignum">${due}</span><div class="hint">due today</div></div></div>
  ${saved.length?`<p lang="ko" style="color:var(--text);font-weight:650">${esc(saved[0].ko)}</p>`:`<p>No saved sentences yet — build one and tap Save.</p>`}
  <div class="actions"><button class="btn sm" data-dash="saved" type="button">Open saved</button>
  <button class="btn sm ghost" data-dash="mistakes" type="button">Mistakes</button></div></div>
 ${b1.unlocked&&m.b1UnlockedAt&&!m.b1CardSeen?`<div class="card"><span class="eyebrow">🔓 B1 content unlocked</span><h2>Ready to start B1</h2><p>B1 content is open — Course Lessons 34–49, B1 Story Chain and Diary prompts, plus the KBS news and 드라마 tracks are open (first of each now, then pass one to unlock the next). 잘했어요!</p><div class="actions"><button class="btn primary" data-dash="assignments" type="button">Open 과제</button><button class="btn ghost" id="b1CardDismiss" type="button">Got it</button></div></div>`:""}
 <div class="card">${HILL}<span class="eyebrow">B1 grammar</span><h2>Later, on purpose</h2>
  <p>Solid A2 first: you're at <b style="color:var(--text)">${a2.pct}%</b> of A2 words & grammar (${a2.done}/${a2.total} mastered).</p>
  <div class="meter" role="progressbar" aria-label="A2 mastery" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${a2.pct}"><i style="width:${a2.pct}%"></i></div>
  <p>${a2.pct>=80?"Your A2 looks solid — B1 Unit 1 (-고 / -아/어서) is a good next step, as its own unit.":"Coming later as separate units: -고 / -아/어서, -지만 / -는데, relative clauses, -(으)면, and more."}</p></div>`;
 $id("dashGrid").querySelectorAll("[data-dash]").forEach(b=>b.onclick=()=>dashGo(b.dataset.dash));
 const _b1d=$id("b1CardDismiss");if(_b1d)_b1d.onclick=()=>{ensureMeta().b1CardSeen=Date.now();saveProg();renderDashboard()};
 wireResumeRows();
 _keep.forEach(c=>_grid.appendChild(c));
 runCountUps(document);
}
function dashGo(act){
 const _sch=window.__ksbSchedule;
 if(_sch&&!_sch.free()&&act!=="dictation"&&act!=="saved"){
  const _m=act==="resume"?"session":act;
  if(_sch.MODES[_m]&&!_sch.allowed(_m)&&!(act==="assignments"&&_sch.requiredToday().includes("longform"))){
   if(window.toast)toast("🔒 "+((_sch.MODES[_m]&&_sch.MODES[_m].label)||_m)+" unlocks "+_sch.unlockText(_m)+" — strict schedule");return}
 }
 if(act==="dictation"){showScreen("practice");switchTab("dictation");return}
 if(["assignments","conversation","reading","course"].includes(act)){showScreen(act);
  const mod={course:window.__ksbCourse,assignments:window.__ksbAssignments,conversation:window.__ksbConversation,reading:window.__ksbReading}[act];
  try{if(mod&&mod.resumeInfo&&mod.resumeInfo()&&mod.resume)mod.resume()}catch(e){}}
 else if(act==="build")showScreen("build");
 else if(act==="saved")showScreen("saved");
 else if(act==="session"){showScreen("practice");switchTab("session");startRS()}
 else if(act==="resume"){showScreen("practice");switchTab("session");resumeRS()}
 else{showScreen("practice");switchTab(act)}
}

/* ---------- search ---------- */
const SLOT_STEP={S:"S",T:"W",M:"W",P:"W",O:"O",H:"H",V:"V"};
const SLOT_DOT={S:"var(--role-s)",T:"var(--role-t)",M:"var(--role-h)",P:"var(--role-p)",O:"var(--role-o)",H:"var(--role-h)",V:"var(--role-v)"};
let searchSel=0,searchItems=[],searchOpener=null;
function openSearch(){
 const ov=$id("searchOverlay"),inp=$id("searchInput");
 if(!ov.hidden){inp.focus();return} /* Ctrl+K while open: keep the query */
 const ae=document.activeElement;
 searchOpener=ae&&ae!==document.body&&!ov.contains(ae)?ae:$id("searchBtn");
 ov.hidden=false;
 inp.setAttribute("aria-expanded","true");
 inp.value="";renderSearch("");setTimeout(()=>inp.focus(),30);
}
function closeSearch(restoreFocus){
 const ov=$id("searchOverlay");
 if(ov.hidden)return;
 ov.hidden=true;
 const inp=$id("searchInput");
 inp.setAttribute("aria-expanded","false");
 inp.removeAttribute("aria-activedescendant");
 if(restoreFocus!==false){
  const target=searchOpener&&searchOpener.isConnected?searchOpener:$id("searchBtn");
  if(target)target.focus({preventScroll:true});
 }
 searchOpener=null;
}
function renderSearch(q){
 q=q.trim().toLowerCase();const words=[],grammar=[],savedHits=[],vocabHits=[];
 if(q){
  try{if(window.__ksbVocab&&window.__ksbVocab.searchWords)
   vocabHits.push(...window.__ksbVocab.searchWords(q))}catch(e){}
  for(const slot of["S","T","M","P","O","H","V"])DB[slot].forEach((it,i)=>{
   if(it.ko.includes(q)||it.gl.toLowerCase().includes(q)||(it.alias||[]).some(a=>a.toLowerCase().includes(q)))words.push({slot,i,it})});
  FEATS.forEach(f=>{if(f.label.toLowerCase().includes(q)||f.desc.toLowerCase().includes(q)||f.g.toLowerCase().includes(q))grammar.push(f)});
  saved.forEach((s,i)=>{if(s.ko.includes(q)||s.en.toLowerCase().includes(q))savedHits.push({s,i})});
 }
 searchItems=[];
 let h="";
 const _vo=window.__ksbSchedule&&!window.__ksbSchedule.free();
 const _hint=_vo?`<p class="hint" style="padding:10px 14px 0">단어 results open today. Other results are view-only today (strict schedule) — look up meanings freely; opening them unlocks at the weekend or if you skip today.</p>`:"";
 if(!q)h=_hint+`<p class="hint" style="padding:14px">Try a Korean word, an English meaning, a grammar topic like “past”, or a saved sentence.</p><div style="display:flex;gap:8px;flex-wrap:wrap;padding:0 14px 14px">${["학교 · school","먹다 · to eat","past · grammar"].map(x=>`<button type="button" class="btn sm ghost" data-search-example="${x.split(" ·")[0]}">${x}</button>`).join("")}</div>`;
 const item=(inner)=>{const i=searchItems.length-1;
  return `<button type="button" class="sr-item" role="option" id="sr-opt-${i}" aria-selected="false" tabindex="-1" data-sri="${i}">${inner}</button>`};
 if(vocabHits.length){h+=`<div role="group" aria-label="단어"><div class="sr-group" aria-hidden="true">단어 · app vocab drill</div>`+vocabHits.slice(0,10).map(w=>{
   searchItems.push({kind:"vocab",w});
   return item(`<span class="ko" lang="ko">${esc(w.ko)}</span><small>${esc(w.en)} · ${w.pool==="waiting"?"waiting pool · not in your words yet":"in your words"}</small>`).replace('class="sr-item"','class="sr-item vd-search-item"')}).join("")+"</div>"}
 if(words.length){h+=`<div role="group" aria-label="Words"><div class="sr-group" aria-hidden="true">Words</div>`+words.slice(0,14).map(w=>{
   searchItems.push({kind:"word",...w});
   return item(`<span class="dot" style="background:${SLOT_DOT[w.slot]}"></span><span class="ko" lang="ko">${esc(w.it.ko)}</span><small>${esc(w.it.gl)} · ${slotName[w.slot]}</small>`)}).join("")+"</div>"}
 if(grammar.length){h+=`<div role="group" aria-label="Grammar"><div class="sr-group" aria-hidden="true">Grammar</div>`+grammar.slice(0,10).map(f=>{
   searchItems.push({kind:"grammar",f});
   return item(`<span><b>${esc(f.label)}</b><br><small>${esc(f.g)} — ${esc(f.desc)}</small></span>`)}).join("")+"</div>"}
 if(savedHits.length){h+=`<div role="group" aria-label="Saved"><div class="sr-group" aria-hidden="true">Saved</div>`+savedHits.slice(0,10).map(x=>{
   searchItems.push({kind:"saved",...x});
   return item(`<span><span class="ko" lang="ko">${esc(x.s.ko)}</span><br><small>${esc(x.s.en)}</small></span>`)}).join("")+"</div>"}
 if(q&&!searchItems.length)h=`<p class="hint" style="padding:14px">Nothing for “${esc(q)}” — try a Korean word or an English meaning.</p>`;
 if(q&&_hint)h=_hint+h;
 const resBox=$id("searchResults");
 resBox.setAttribute("role",searchItems.length?"listbox":"presentation");
 resBox.innerHTML=h;searchSel=0;paintSearchSel();
 $id("searchResults").querySelectorAll("[data-sri]").forEach(b=>{const _it=searchItems[+b.dataset.sri];if(_vo&&!(_it&&_it.kind==="vocab"))b.setAttribute("aria-disabled","true");b.onclick=()=>pickSearch(+b.dataset.sri)});
 $id("searchResults").querySelectorAll("[data-search-example]").forEach(b=>b.onclick=()=>{$id("searchInput").value=b.dataset.searchExample;renderSearch(b.dataset.searchExample);$id("searchInput").focus()});
}
function paintSearchSel(){
 let selEl=null;
 $id("searchResults").querySelectorAll(".sr-item").forEach((el,i)=>{
  const on=i===searchSel;
  el.classList.toggle("sel",on);
  el.setAttribute("aria-selected",String(on));
  if(on)selEl=el;
 });
 const inp=$id("searchInput");
 if(selEl){inp.setAttribute("aria-activedescendant",selEl.id);
  selEl.scrollIntoView({block:"nearest",behavior:"auto"});}
 else inp.removeAttribute("aria-activedescendant");
}
function pickSearch(i){
 const it=searchItems[i];if(!it)return;
 if(it.kind==="vocab"){closeSearch(false);showScreen("practice");switchTab("vocab",true);
  try{if(window.__ksbVocab&&window.__ksbVocab.search)window.__ksbVocab.search(it.w)}catch(e){}
  return}
 const _sch=window.__ksbSchedule;
 if(_sch&&!_sch.free()){if(window.toast)toast("🔒 Search is view-only on weekdays — strict schedule");return}
 closeSearch(false);
 if(it.kind==="word"){
  if(it.slot==="H"&&structure!=="how"&&structure!=="adj")setStructure("how");
  if(it.slot==="O"&&structure==="adj")setStructure("basic");
  if(["T","M","P"].includes(it.slot)&&structure==="basic")setStructure("details");
  sel[it.slot]=it.i;update("");showScreen("build");goStep(SLOT_STEP[it.slot]);
  toast(`${it.it.ko} added to your sentence`);
 }else if(it.kind==="grammar"){
  const ty=practiceTypeOf(it.f.key);
  if(ty){showScreen("practice");$id("pfocus").value=ty;switchTab("predict");newQuestion()}
  else{applyFeature(it.f.key);showScreen("build");goStep("final")}
 }else{
  if(it.s.cfg){loadConfig(it.s.cfg,"Opened your saved sentence.");showScreen("build");goStep("final")}
  else{showScreen("saved");toast("This older saved sentence can't reopen in the builder")}
 }
}

/* ---------- builder step flow ---------- */
let stepIdx=0,lastKo="",enRevealed=false,chipOrderKey=null;
function stepsFor(){
 const s=[{id:"structure",label:"Structure",q:"What kind of sentence?",panel:"step1"}];
 s.push({id:"S",label:"Who",q:"Who is it about?",panel:"bank-S"});
 if(structure!=="basic")s.push({id:"W",label:"Details",q:structure==="adj"?"When? (optional)":"When, with whom, where?",panel:"bank-W",optional:structure!=="full"});
 if(structure!=="adj")s.push({id:"O",label:"What",q:"What is it done to?",panel:"bank-O"});
 if(structure==="how"||structure==="adj")s.push({id:"H",label:"How",q:structure==="adj"?"How much? (optional)":"How is it done?",panel:"bank-H",optional:structure==="adj"});
 s.push({id:"V",label:structure==="adj"?"Adjective":"Verb",q:structure==="adj"?"What is it like?":"What happens? Pick the verb and form",panel:"bank-V"});
 s.push({id:"final",label:"Say it",q:"Your sentence — say it out loud",panel:"stepFinal"});
 return s;
}
function applySteps(){
 const _ae=document.activeElement;
 let _focusDesc=null;
 if(_ae&&_ae.closest&&_ae.closest("#screen-build")){
  if(_ae.dataset&&_ae.dataset.dot!==undefined)_focusDesc={dot:_ae.dataset.dot};
  else if(_ae.classList&&_ae.classList.contains("chip"))_focusDesc={chip:true};
  else if(_ae.id==="stepSkip"||_ae.id==="stepBack")_focusDesc={id:_ae.id};
  else if(_ae!==document.body)_focusDesc={generic:true};
 }
 const steps=stepsFor();
 if(stepIdx>=steps.length)stepIdx=steps.length-1;
 if(stepIdx<0)stepIdx=0;
 const all=SET.builder==="all";
 steps.forEach((st2,i)=>{
  const p=$id(st2.panel);if(!p)return;
  p.hidden=all?false:i!==stepIdx;
 });
 if(all){["bank-W","bank-H","bank-O"].forEach(id=>{const p=$id(id);
   if(id==="bank-W")p.hidden=structure==="basic";
   if(id==="bank-H")p.hidden=structure!=="how"&&structure!=="adj";
   if(id==="bank-O")p.hidden=structure==="adj";})}
 const cur=steps[stepIdx];
 const _chipKey=all?"all:"+structure:cur.id+":"+structure;
 if(_chipKey!==chipOrderKey){
  chipOrderKey=_chipKey;
  const _panels=all?["bank-S","bank-W","bank-O","bank-H","bank-V"]:[cur.panel];
  _panels.forEach(id=>{const p=$id(id);if(!p)return;
   p.querySelectorAll(".chips").forEach(g=>{if(g.children.length>1)g.append(...shuffle([...g.children]))})});
  if(typeof refreshChips==="function")refreshChips();
 }
 $id("stepEyebrow").textContent=all?"All steps":`Step ${stepIdx+1} of ${steps.length} · ${cur.label}`;
 $id("stepQuestion").textContent=all?"Pick your words":cur.q;
 $id("stepDots").innerHTML=steps.map((s2,i)=>`<button type="button" data-dot="${i}" class="${i<stepIdx?"done":i===stepIdx?"cur":""}" aria-label="Step ${i+1}: ${s2.label}"><i></i></button>`).join("");
 $id("stepDots").querySelectorAll("[data-dot]").forEach(b=>b.onclick=()=>{stepIdx=+b.dataset.dot;applySteps()});
 $id("stepBack").disabled=stepIdx===0;
 $id("stepNext").textContent=stepIdx===steps.length-1?"Practice →":"Next";
 $id("stepSkip").hidden=all||!cur.optional;
 $id("stepHead").style.display=all?"none":"flex";
 if(_focusDesc&&(!_ae.isConnected||_ae.closest("[hidden]")||_ae.disabled)){
  let target=null;
  if(_focusDesc.dot!==undefined)target=$id("stepDots").querySelector('[data-dot="'+_focusDesc.dot+'"]');
  if(!target&&(_focusDesc.chip||_focusDesc.generic)){
   const panel=$id(steps[stepIdx].panel);
   target=panel?panel.querySelector(".chip[tabindex='0'],.chip,.pill,.btn:not([disabled])"):null;
  }
  if(!target)target=$id("stepNext");
  if(target)target.focus({preventScroll:true});
 }
}
function goStep(id){
 const steps=stepsFor(),i=steps.findIndex(s=>s.id===id);
 if(i>=0)stepIdx=i;applySteps();
}
function firstIncompleteStep(){
 const a=activeSel(),steps=stepsFor();
 if(Object.values(sel).every(v=>v==null))return 0;
 if(a.S==null&&!unusedSlot("S"))return steps.findIndex(s=>s.id==="S");
 if(structure==="full"&&(a.T==null||a.P==null))return steps.findIndex(s=>s.id==="W");
 if(structure!=="adj"&&a.O==null&&a.V!=null&&!isAdj(V[a.V])&&V[a.V].tr!==false)return steps.findIndex(s=>s.id==="O");
 if(a.V==null)return steps.findIndex(s=>s.id==="V");
 return steps.length-1;
}
function afterUpdate(){
 applySteps();applyBlur();paintStats();
 const ko=currentSentenceKo();
 if(ko&&ko!==lastKo){enRevealed=false;applyBlur();
  if(motionOK()){const s=$id("sentence");s.classList.remove("shake");void s.offsetWidth}}
 lastKo=ko;
 if(curScreen==="home"&&!(document.readyState==="loading"&&!window.__ksbHomeOwnerReady))renderDashboard();
}
function applyBlur(){
 const tr=$id("translation");if(!tr)return;
 let raw=tr.dataset.en||"";
 if(!raw){
  /* one-time recovery from pre-fix markup; strip every stacked caption */
  raw=tr.textContent.replace(/^English/,"").replace(/(\s*tap to (reveal|hide))+\s*$/,"").trim();
  if(raw)tr.dataset.en=raw;
 }
 const hadFocus=tr.contains(document.activeElement);
 if(!raw){tr.innerHTML="";return}
 if(SET.english==="hide"){tr.innerHTML="";return}
 if(SET.english==="show"){tr.innerHTML=`<strong>English</strong>${esc(raw)}`;return}
 tr.innerHTML=`<strong>English</strong><button type="button" class="reveal-btn" aria-expanded="${enRevealed}" aria-label="${enRevealed?"English meaning shown. Activate to hide.":"English meaning hidden. Activate to reveal."}"><span class="blur-en${enRevealed?" revealed":""}"${enRevealed?"":' aria-hidden="true"'}>${esc(raw)}</span><span class="reveal-cap" aria-hidden="true">${enRevealed?"tap to hide":"tap to reveal"}</span></button>`;
 if(hadFocus){const b=tr.querySelector(".reveal-btn");if(b)b.focus({preventScroll:true})}
}
$id("translation").addEventListener("click",()=>{
 if(SET.english!=="blur")return;
 enRevealed=!enRevealed;applyBlur();
 if(enRevealed)announce("English: "+($id("translation").dataset.en||""));
});

/* ---------- settings screen ---------- */
function segCtl(key,opts,cur){return `<div class="seg" role="group" aria-label="${key}">${opts.map(([v,t])=>`<button type="button" data-set="${key}" data-val="${v}" aria-pressed="${String(cur)===String(v)}">${t}</button>`).join("")}</div>`}
function switchCtl(key,on,label){return `<button type="button" class="switch" data-setbool="${key}" role="switch" aria-checked="${!!on}" aria-label="${label}"></button>`}
function renderSettings(){
 const _sc=document.querySelector("#screen-settings .scroll");const _st=_sc?_sc.scrollTop:0;
 const _ae=document.activeElement;
 let _focusSel=null;
 if(_ae&&_ae.closest&&_ae.closest("#settingsBox")){
  if(_ae.dataset&&_ae.dataset.set)_focusSel='[data-set="'+_ae.dataset.set+'"][data-val="'+_ae.dataset.val+'"]';
  else if(_ae.dataset&&_ae.dataset.setbool)_focusSel='[data-setbool="'+_ae.dataset.setbool+'"]';
  else if(_ae.id)_focusSel="#"+_ae.id;
 }
 const lb=+store.get("ksb_lastbackup")||0;
 $id("settingsBox").innerHTML=`
 <div class="card setgroup"><h2>Appearance</h2>
  <div class="setrow"><div class="sl"><b>Theme</b><small>Auto follows your device.</small></div>
   ${segCtl("theme",[["auto","Auto"],["dark","Dark"],["light","Light"]],themeMode)}</div>
  <div class="setrow"><div class="sl"><b>Text size</b><small>Korean stays big either way.</small></div>
   <input type="range" id="fs" min="0.85" max="1.5" step="0.05" value="${parseFloat(store.get("ksb_fs"))||1}" aria-label="Text size">
   <output id="fsOut" for="fs">${Math.round((parseFloat(store.get("ksb_fs"))||1)*100)}%</output></div>
  <div class="setrow setrow-rail"><div class="sl"><b>Sidebar</b><small>Collapse to icons on PC.</small></div>${switchCtl("rail",SET.rail,"Collapse sidebar")}</div>
 </div>
 <div class="card setgroup"><h2>Learning</h2>
  <div class="setrow"><div class="sl"><b>English meanings</b><small>Blurred makes you guess first. Tap to reveal.</small></div>
   ${segCtl("english",[["blur","Blurred"],["show","Shown"],["hide","Hidden"]],SET.english)}</div>
  <div class="setrow"><div class="sl"><b>English on word chips</b><small>Small gloss under each Korean word.</small></div>${switchCtl("chipEn",SET.chipEn,"English on chips")}</div>
  <div class="setrow"><div class="sl"><b>Colour-coded structure</b><small>Subject, time, place, object, verb colours.</small></div>${switchCtl("roles",SET.roles,"Colour-coded structure")}</div>
  <div class="setrow"><div class="sl"><b>Builder</b><small>One step at a time, or everything at once.</small></div>
   ${segCtl("builder",[["steps","One step"],["all","All steps"]],SET.builder)}</div>
  <div class="setrow"><div class="sl"><b>Session length</b><small>Recommended session items.</small></div>
   ${segCtl("sessionLen",[[8,"8 · ~2 min"],[12,"12 · ~3 min"],[20,"20 · ~5 min"]],SET.sessionLen)}</div>
  <div class="setrow"><div class="sl"><b>Default speech level</b><small>Polite 해요 is the everyday default.</small></div>
   ${segCtl("level",[["polite","Polite 해요"],["casual","Casual 반말"],["formal","Formal 합니다"]],st.level)}</div>
 </div>
 <div class="card setgroup"><h2>Sound & motion</h2>
  <div class="setrow"><div class="sl"><b>Korean voice</b><small>Supertonic 3 runs on this device (voices F1/F5) after a one-time ~107 MB download, then works offline. Gemini is an optional fallback (free tier is only about 10 generations a day); cached clips still play. No device voice is used.</small></div>
   <div class="seg" role="group" aria-label="Korean voice engine">
    <button type="button" data-engine="supertonic" aria-pressed="${window.KoreanAudio&&KoreanAudio.getEngine()==="supertonic"}">Supertonic</button>
    <button type="button" data-engine="gemini" aria-pressed="${window.KoreanAudio&&KoreanAudio.getEngine()==="gemini"}">Gemini</button></div></div>
  <div class="setrow"><div class="sl"><b>Supertonic voice</b><small id="stStatus" role="status">${window.KoreanAudio&&KoreanAudio.supertonicReady()?"Downloaded — works offline.":"Not downloaded yet. Tap Download voice once (~107 MB), then it works offline."}</small>
   <small id="stPreviewNote">${window.KoreanAudio&&KoreanAudio.supertonicReady()?"Preview: pick F1 or F5, then use Test audio below.":"Preview is unavailable until the voice is downloaded — pick F1 or F5 now, tap Download voice, then use Test audio below."}</small>
   <small>Model: Supertonic 3 by Supertone Inc., int8 ONNX. Weights under the BigScience OpenRAIL-M licence — its use restrictions apply. Runtime: onnxruntime-web (MIT).</small></div>
   <div class="seg" role="group" aria-label="Supertonic voice">
    <button type="button" data-stvoice="F1" aria-pressed="${window.KoreanAudio&&KoreanAudio.supertonicVoice()==="F1"}">F1</button>
    <button type="button" data-stvoice="F5" aria-pressed="${window.KoreanAudio&&KoreanAudio.supertonicVoice()==="F5"}">F5</button></div>
   <button class="btn sm primary" id="stDownload" type="button">${window.KoreanAudio&&KoreanAudio.supertonicReady()?"Re-download":"Download voice"}</button>
   <button class="btn sm ghost" id="stCancel" type="button" hidden>Cancel</button>
   <button class="btn sm ghost danger" id="stDelete" type="button" ${window.KoreanAudio&&KoreanAudio.supertonicReady()?"":"hidden"}>Delete model</button></div>
  <div class="setrow"><div class="sl"><b>Korean voice speed</b><small>Applies to Supertonic and Gemini clips. Slow buttons stay slower. 과제 YouTube speed is separate.</small></div>
   ${segCtl("audioSpeed",[[0.75,"0.75×"],[0.9,"0.9×"],[1,"1×"],[1.2,"1.2×"]],window.__ksbAudioSpeed())}</div>
  <div class="setrow"><div class="sl"><b>Gemini TTS voice (optional)</b><small>Model gemini-3.8-flash-tts. Only used in Gemini mode or as fallback. Generated clips are cached in this browser and keep working offline.</small></div>
   <select id="ttsVoice" aria-label="Gemini TTS voice">${(window.KoreanAudio?KoreanAudio.voices:["Kore"]).map(v=>`<option value="${v}"${window.KoreanAudio&&KoreanAudio.getVoice()===v?" selected":""}>${v}</option>`).join("")}</select></div>
  <div class="setrow"><div class="sl"><b>Gemini API key (optional)</b><small>Stored only in this browser. Never included in backups, snapshots or the app itself. Not needed for Supertonic. Without any available audio, listening questions do not count as wrong.</small></div>
   <input type="password" id="ttsKey" autocomplete="off" placeholder="${window.KoreanAudio&&KoreanAudio.getKey()?"Key saved":"Paste key"}" aria-label="Gemini API key">
   <button class="btn sm" id="ttsKeySave" type="button">Save key</button>
   <button class="btn sm ghost" id="ttsKeyClear" type="button">Clear</button><button class="btn sm" id="ttsTest" type="button" aria-describedby="ttsTestOut">Test audio</button><small id="ttsTestOut" role="status">${window.KoreanAudio&&KoreanAudio.has&&KoreanAudio.has("안녕하세요")?"":"Test disabled — tap Download voice above, or add a Gemini key first."}</small></div>
  <div class="setrow"><div class="sl"><b>Sound effects</b><small>Satisfying ticks, pops and level-ups. Never vibration.</small></div>${switchCtl("sound",SET.sound,"Sound effects")}</div>
   <div class="setrow"><div class="sl"><b>Sound volume</b><small>Tap a level to hear it.</small></div>
    ${segCtl("sfxVolume",[[0.25,"25%"],[0.5,"50%"],[0.75,"75%"],[1,"100%"]],sfxVolume())}</div>
  <div class="setrow"><div class="sl"><b>Reduce motion</b><small>Auto follows your device setting.</small></div>
   ${segCtl("motion",[["auto","Auto"],["on","On"],["off","Off"]],SET.motion)}</div>
 </div>
 <div class="card setgroup"><h2>XP</h2>
  <div class="setrow"><div class="sl"><b>How XP pays</b><small>Typing, speaking, dictation and shadowing: full. Multiple choice: half. Builder chips: quarter. Correct answers in a weak area (under 90% recent): ×2. Same mode all day: 100% → 70% → 50% → 30%. After 300 XP today, awards pay 1. Wrong answers still pay a little — XP never goes down.</small></div></div>
 </div>
 <div id="convSettings"></div>
 <div id="fixitSettings"></div>
  <div class="card setgroup"><h2>Your data</h2>
  <div class="setrow"><div class="sl"><b>Backup</b><small>${lb?"Last backup file: "+new Date(lb).toLocaleDateString():"No backup file downloaded yet."} Saved, mistakes, progress and settings included. Your conversation API key is never included. Old backups import too.<br><span id="setSnapWhen">${window.__ksbSnapWhen?esc(window.__ksbSnapWhen()):"Last snapshot: none yet."}</span></small></div>
   <button class="btn sm primary" id="setBackup" type="button">Download</button>
   <button class="btn sm" id="setImport" type="button">Import</button>
   <button class="btn sm ghost" id="setBackupPane" type="button">Snapshots…</button></div>
  <div class="setrow"><div class="sl"><b>Reset progress</b><small>Saved sentences are kept. A snapshot is taken first.</small></div>
   <button class="btn sm ghost danger" id="setReset" type="button">Reset…</button></div>
 </div>
 <div class="card setgroup"><h2>Help</h2>
  <div class="setrow"><div class="sl"><b>Tour & shortcuts</b><small>Quick refresher, any time.</small></div>
   <button class="btn sm" id="setTour" type="button">Tour</button>
   <button class="btn sm" id="setHelp" type="button">Shortcuts</button></div>
  <p class="hint">오늘의 문장 · your data stays in this browser; Korean audio uses the downloadable Supertonic voice (offline after download), with optional Gemini TTS as fallback. Listening uses a synthetic voice — not a human recording. Optional voice typing (🎤 Say it in Korean) uses your browser's speech service: in Chrome/Edge/Safari your audio is sent to Google/Microsoft/Apple to recognise, unless on-device Korean recognition is already available; it needs internet and the hosted app (https or localhost). This app records and stores nothing; typing stays offline.</p><details class="all"><summary>About the Korean voice</summary>
  <p class="hint">Korean audio uses Supertonic 3 (voices F1/F5), downloaded once (~107 MB) in Settings → Sound & motion → Download voice and then unlimited and offline. Weights by Supertone Inc. under the BigScience OpenRAIL-M licence. Optional Gemini TTS (gemini-3.8-flash-tts) can be enabled in Settings as a fallback; its clips are cached in this browser (IndexedDB) and play offline.</p>
  
  <p class="hint">Voice: Supertonic F1/F5, chosen in Settings; Gemini TTS optional.</p></details>
   <details class="all"><summary>Sound effects credits</summary>
   <p class="hint">Correct tick: “Score tick, synth (Dice and Board Game UI Sounds)” by packsmithy (freesound.org/people/packsmithy/sounds/879252), CC BY 4.0. Level-up: “Level Up 03” by mokasza (freesound.org/people/mokasza/sounds/810755), CC BY 4.0. Wrong: “ui-mistake.wav” by StavSounds (Freesound 701703), CC0. XP bubble pop + tap keyboard click by Qvantor (Freesound 878245 / 878241), CC0. Combo points tick by BaggoNotes (Freesound 721514), CC0. Clips trimmed for UI use.</p></details>
 </div>`;
 const _tv=$id("ttsVoice");if(_tv)_tv.onchange=()=>{if(window.KoreanAudio)KoreanAudio.setVoice(_tv.value);toast("Gemini voice saved")};
 $id("settingsBox").querySelectorAll("[data-engine]").forEach(b=>b.onclick=()=>{
  if(window.KoreanAudio)KoreanAudio.setEngine(b.dataset.engine);
  toast(b.dataset.engine==="gemini"?"Gemini voice (Supertonic stays as fallback)":"Supertonic voice");
  renderSettings();});
 $id("settingsBox").querySelectorAll("[data-stvoice]").forEach(b=>b.onclick=()=>{
  if(window.KoreanAudio)KoreanAudio.setSupertonicVoice(b.dataset.stvoice);
  toast(window.KoreanAudio&&KoreanAudio.supertonicReady()?"Supertonic voice "+b.dataset.stvoice+" — use Test audio below to preview":"Supertonic voice "+b.dataset.stvoice+" selected — preview after Download voice, then Test audio");renderSettings();});
 const _std=$id("stDownload"),_stc=$id("stCancel"),_stdel=$id("stDelete");
 const paintSt=st=>{const o=$id("stStatus");if(!o)return;
  if(st.state==="downloading"){o.textContent="Downloading voice… "+Math.round(st.done/1048576)+" / "+Math.round(st.total/1048576)+" MB ("+Math.round(100*st.done/st.total)+"%)";
   if(_stc)_stc.hidden=false;if(_std)_std.disabled=true}
  else if(st.state==="ready"){o.textContent="Downloaded — works offline.";
   if(_stc)_stc.hidden=true;if(_std){_std.disabled=false;_std.textContent="Re-download"}
   if(_stdel)_stdel.hidden=false}
  else{o.textContent=st.error||"Not downloaded yet. Tap Download voice once (~107 MB), then it works offline.";
   if(_stc)_stc.hidden=true;if(_std)_std.disabled=false;if(_stdel)_stdel.hidden=true}};
 if(window.KoreanAudio&&!window.__ksbStWired){window.__ksbStWired=true;
  window.addEventListener("ksb-supertonic-status",e=>{if(window.__ksbPaintSt)window.__ksbPaintSt(e.detail)})}
 window.__ksbPaintSt=paintSt;
 if(_std)_std.onclick=async()=>{if(!window.KoreanAudio)return;
  try{await KoreanAudio.supertonicDownload();toast("Supertonic voice downloaded — works offline now")}
  catch(e){if(!(e&&e.cancelled))toast("Voice download failed: "+String(e&&e.message||e))}
  renderSettings();};
 if(_stc)_stc.onclick=()=>{if(window.KoreanAudio)KoreanAudio.supertonicCancel()};
 if(_stdel)_stdel.onclick=async()=>{if(!window.KoreanAudio)return;
  if(!confirm("Delete the downloaded Supertonic model (~107 MB)? Generated clips are kept. Korean audio will need Gemini or a re-download."))return;
  await KoreanAudio.supertonicDelete();toast("Supertonic model deleted");renderSettings();};
 const _tk=$id("ttsKeySave");if(_tk)_tk.onclick=()=>{const v=$id("ttsKey").value.trim();
  if(!v){toast("Paste a Gemini key first");return}
  if(window.KoreanAudio){KoreanAudio.setKey(v);$id("ttsKey").value="";toast("Gemini key saved in this browser");renderSettings()}};
 const _tc=$id("ttsKeyClear");if(_tc)_tc.onclick=()=>{if(window.KoreanAudio)KoreanAudio.setKey("");toast("Gemini key cleared");renderSettings()};
 const _tt=$id("ttsTest");if(_tt)_tt.onclick=async()=>{
  const eng=KoreanAudio.getEngine();_tt.disabled=true;
  const paint=t=>{const o=$id("ttsTestOut");if(o)o.textContent=t};
  paint("Testing…");
  try{const r=await KoreanAudio.test();
   if(r&&r.ok)paint(r.engine==="gemini"?"Audio OK — Gemini clip played."+(eng==="supertonic"?" (Supertonic unavailable, Gemini fallback used.)":"")
    :"Audio OK — Supertonic voice played."+(eng==="gemini"?" (Gemini failed, Supertonic fallback used.)":""));
   else paint("Audio did not play"+(r&&r.error?": "+r.error:"")+
    " — download the Supertonic voice in Settings → Sound & motion → Download voice, or add a Gemini key. Listening will not count as wrong.");
  }catch(e){paint(String((e&&e.friendly)||(e&&e.message)||e))}
  _tt.disabled=false;};
 $id("fs").addEventListener("input",e=>setFs(parseFloat(e.target.value)));
 $id("setBackup").onclick=()=>{backupData();toast("Backup downloaded");renderSettings();checkBackupBanner()};
 $id("setImport").onclick=()=>{restoreData()};
 $id("setBackupPane").onclick=()=>{showScreen("practice");switchTab("backup")};
 $id("setTour").onclick=()=>startTour();
 $id("setHelp").onclick=()=>{if(window.openHelp)window.openHelp();else alert("Press ? for shortcuts")};
 $id("setReset").onclick=()=>{
  if(!confirm("Reset progress, XP, mistakes, course, 과제, schedule and B1 state? Saved sentences, settings and keys are kept. A snapshot is taken first."))return;
  if(typeof snap==="function"&&snap("Before reset")===false){toast("Snapshot failed — reset cancelled so nothing is lost");return}
  prog={seen:{},quiz:{},ch:{done:0,gaveUp:0},rv:{reviewed:0},conf:{},hist:[],miss:[],time:null,meta:null,resume:null};
  ensureMeta();saveProg();flushProg();if(typeof paintMiss==="function")paintMiss();
  toast("Progress reset");setTimeout(()=>location.reload(),350);
 };
 $id("settingsBox").querySelectorAll("[data-set]").forEach(b=>b.onclick=()=>{
  const k=b.dataset.set,v=b.dataset.val;
  if(k==="theme"){themeMode=v;store.set("ksb_theme",v);store.set("ksb_prefs_at",String(Date.now()));applyTheme()}
  else if(k==="level"){st.level=v;update("")}
  else if(k==="sessionLen"){SET.sessionLen=+v;saveSet()}
  else if(k==="audioSpeed"){SET.audioSpeed=+v;saveSet();paintSpeedBtn()}
  else if(k==="sfxVolume"){SET.sfxVolume=+v;saveSet();SET.sound=true;saveSet();playSfx("correct",{force:true})}
  else{SET[k]=v;saveSet();applySet();applyBlur();applySteps();if(k==="english")renderSaved()}
  renderSettings();
 });
 $id("settingsBox").querySelectorAll("[data-setbool]").forEach(b=>b.onclick=()=>{
  const k=b.dataset.setbool;
  if(k==="rail"&&window.matchMedia("(max-width:1023px)").matches)return; /* dead control there; never persist */
  SET[k]=!SET[k];saveSet();applySet();renderSettings();
 });
 if(window.__ksbConversation&&window.__ksbConversation.renderSettings)window.__ksbConversation.renderSettings();
 if(window.__ksbFixit&&window.__ksbFixit.renderSettings)window.__ksbFixit.renderSettings();
 if(_focusSel){
  const target=$id("settingsBox").querySelector(_focusSel);
  if(target)target.focus({preventScroll:true});
 }
 if(_sc&&_st){_sc.scrollTop=_st;requestAnimationFrame(()=>{_sc.scrollTop=_st});setTimeout(()=>{_sc.scrollTop=_st},350)}
}
window.__ksbRenderSettings=renderSettings;

/* ---------- Hangul composer (2-set) ---------- */
const L19=["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const V21=["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
const T28=["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const VCOMBO={"ㅗㅏ":"ㅘ","ㅗㅐ":"ㅙ","ㅗㅣ":"ㅚ","ㅜㅓ":"ㅝ","ㅜㅔ":"ㅞ","ㅜㅣ":"ㅟ","ㅡㅣ":"ㅢ"};
const TCOMBO={"ㄱㅅ":"ㄳ","ㄴㅈ":"ㄵ","ㄴㅎ":"ㄶ","ㄹㄱ":"ㄺ","ㄹㅁ":"ㄻ","ㄹㅂ":"ㄼ","ㄹㅅ":"ㄽ","ㄹㅌ":"ㄾ","ㄹㅍ":"ㄿ","ㄹㅎ":"ㅀ","ㅂㅅ":"ㅄ"};
const TSPLIT={};Object.entries(TCOMBO).forEach(([k,v])=>TSPLIT[v]=k.split(""));
const isVow=j=>V21.includes(j),isCon=j=>L19.includes(j);
function makeComposer(){
 let text="",cur=null; /* cur={l,v,t} indices or null */
 const comp=c=>c.v==null?L19[c.l]:String.fromCharCode(0xAC00+c.l*588+c.v*28+c.t);
 function flush(){if(cur){text+=comp(cur);cur=null}}
 return{
  get value(){return text+(cur?comp(cur):"")},
  get composing(){return cur?comp(cur):""},
  get committed(){return text},
  reset(){text="";cur=null},
  set(v){text=v||"";cur=null},
  space(){flush();text+=" "},
  input(j){
   if(isVow(j)){
    if(!cur){text+=j;return}
    if(cur.v==null){cur.v=V21.indexOf(j);return}
    if(cur.t){
     const tail=T28[cur.t];
     if(TSPLIT[tail]){const[a,b]=TSPLIT[tail];cur.t=T28.indexOf(a);flush();cur={l:L19.indexOf(b),v:V21.indexOf(j),t:0}}
     else{cur.t=0;flush();cur={l:L19.indexOf(tail),v:V21.indexOf(j),t:0}}
     return;
    }
    const combo=VCOMBO[V21[cur.v]+j];
    if(combo){cur.v=V21.indexOf(combo);return}
    flush();text+=j;return;
   }
   if(isCon(j)){
    if(!cur){cur={l:L19.indexOf(j),v:null,t:0};return}
    if(cur.v==null){flush();cur={l:L19.indexOf(j),v:null,t:0};return}
    if(!cur.t){
     const ti=T28.indexOf(j);
     if(ti>0){cur.t=ti;return}
     flush();cur={l:L19.indexOf(j),v:null,t:0};return;
    }
    const combo=TCOMBO[T28[cur.t]+j];
    if(combo){cur.t=T28.indexOf(combo);return}
    flush();cur={l:L19.indexOf(j),v:null,t:0};return;
   }
   flush();text+=j;
  },
  backspace(){
   if(cur){
    if(cur.t){const tail=T28[cur.t];cur.t=TSPLIT[tail]?T28.indexOf(TSPLIT[tail][0]):0;return}
    if(cur.v!=null){
     const v=V21[cur.v];
     const base=Object.keys(VCOMBO).find(k=>VCOMBO[k]===v);
     cur.v=base?V21.indexOf(base[0]):null;return;
    }
    cur=null;return;
   }
   if(text){
    const last=text[text.length-1],code=last.charCodeAt(0);
    if(code>=0xAC00&&code<=0xD7A3){
     const c=code-0xAC00,l=Math.floor(c/588),v=Math.floor((c%588)/28),t=c%28;
     text=text.slice(0,-1);
     if(t)cur={l,v,t:TSPLIT[T28[t]]?T28.indexOf(TSPLIT[T28[t]][0]):0};
     else if(V21[v]&&Object.values(VCOMBO).includes(V21[v]))cur={l,v:V21.indexOf(Object.keys(VCOMBO).find(k=>VCOMBO[k]===V21[v])[0]),t:0};
     else cur={l,v:null,t:0};
    }else text=text.slice(0,-1);
   }
  }
 };
}
const HK_ROWS=[["ㅂ","ㅈ","ㄷ","ㄱ","ㅅ","ㅛ","ㅕ","ㅑ","ㅐ","ㅔ"],
 ["ㅁ","ㄴ","ㅇ","ㄹ","ㅎ","ㅗ","ㅓ","ㅏ","ㅣ"],
 ["ㅋ","ㅌ","ㅊ","ㅍ","ㅠ","ㅜ","ㅡ"]];
const HK_SHIFT={"ㅂ":"ㅃ","ㅈ":"ㅉ","ㄷ":"ㄸ","ㄱ":"ㄲ","ㅅ":"ㅆ","ㅐ":"ㅒ","ㅔ":"ㅖ"};
const QWERTY={q:"ㅂ",w:"ㅈ",e:"ㄷ",r:"ㄱ",t:"ㅅ",y:"ㅛ",u:"ㅕ",i:"ㅑ",o:"ㅐ",p:"ㅔ",a:"ㅁ",s:"ㄴ",d:"ㅇ",f:"ㄹ",g:"ㅎ",h:"ㅗ",j:"ㅓ",k:"ㅏ",l:"ㅣ",z:"ㅋ",x:"ㅌ",c:"ㅊ",v:"ㅍ",b:"ㅠ",n:"ㅜ",m:"ㅡ",
 Q:"ㅃ",W:"ㅉ",E:"ㄸ",R:"ㄲ",T:"ㅆ",O:"ㅒ",P:"ㅖ"};
function hangulKeyboardHTML(id){
 return `<div class="hk" id="${id}" role="group" aria-label="Korean keyboard">
  ${HK_ROWS.map((row,ri)=>`<div class="hk-row">${ri===2?`<button type="button" class="wide" data-hk="shift" aria-pressed="false">⇧ Shift</button>`:""}${row.map(j=>`<button type="button" data-hk="${j}" lang="ko">${j}</button>`).join("")}${ri===2?`<button type="button" class="wide" data-hk="back" aria-label="Backspace">⌫</button>`:""}</div>`).join("")}
  <div class="hk-row"><button type="button" class="wide" data-hk="space" style="max-width:260px">Space</button></div></div>`;
}
/* ---------- mic voice input: say it -> suggestion -> Use this -> edit -> Check ----------
   Free browser speech recognition (Web Speech API, ko-KR). No key, no payment.
   Honest tradeoff: in Chrome/Edge/Safari recognition is usually the browser
   vendor's online service (Google/Microsoft/Apple) unless an on-device Korean
   pack is already available; Firefox may not support it; file:// cannot use it.
   Typing/keyboard stay fully offline. Nothing is recorded or stored by this app. */
const VOICE_VARIANTS=[["되요","돼요"],["됬","됐"],["할께","할게"],["할께요","할게요"],
 ["몇일","며칠"],["금새","금세"],["왠만하면","웬만하면"],["왠지","웬지"],
 ["어의없","어이없"],["희안하","희한하"],["설레임","설렘"],["역활","역할"],["문안하","무난하"]];
function normVoice(s){
 let t=String(s==null?"":s).normalize("NFC")
  .replace(/[​‌‍﻿]/g,"")
  .replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0))
  .toLowerCase()
  .replace(/(\d),(?=\d)/g,"$1")
  .replace(/[\s.,!?…~·'"“”‘’「」『』()\[\]{}<>-]/g,"");
 for(const [a,b] of VOICE_VARIANTS)t=t.split(a).join(b);
 return t;
}
const VCHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ",
 VJUNG="ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ",
 VJONG=" ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
function voiceJamo(s){
 let out="";
 for(const ch of s){
  const c=ch.charCodeAt(0)-0xAC00;
  if(c>=0&&c<11172)out+=VCHO[Math.floor(c/588)]+VJUNG[Math.floor(c%588/28)]+(c%28?VJONG[c%28]:"");
  else out+=ch;
 }
 return out;
}
function voiceLev(a,b){
 const d=Array.from({length:a.length+1},(_,i)=>[i]);
 for(let j=1;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
  d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
 return d[a.length][b.length];
}
const VOICE_PARTICLES=["에서는","에게서","으로","에서","에게","한테","부터","까지",
 "처럼","보다","은","는","이","가","을","를","에","의","도","만","와","과","랑","로"];
function stripOneParticle(s){
 const out=new Set();
 for(const p of VOICE_PARTICLES){let i=s.indexOf(p);
  while(i>=0){out.add(s.slice(0,i)+s.slice(i+p.length));i=s.indexOf(p,i+1)}}
 return out;
}


/* ===== jamo-aware phonological / morphological matcher (A) =====
   Surface-sound equivalence for STT: liaison, palatalization, nasalization,
   tensification, h-weakening/aspiration, final neutralization, contractions.
   Phonetic identity is "close / natural-shift" (free mic retry, typed spelling
   still taught); true spoken contractions are "correct / variant-ok".
   English explanations only; Korean is Hangul only. */
function voiceSyllables(s){
 const out=[];
 for(const ch of String(s||"")){
  const c=ch.charCodeAt(0)-0xAC00;
  if(c>=0&&c<11172)out.push({cho:Math.floor(c/588),jung:Math.floor(c%588/28),jong:c%28});
  else out.push({raw:ch});
 }
 return out;
}
function voicePhonKey(s){
 const a=voiceSyllables(normVoice(s));
 const complexSplit={3:[1,9],5:[4,12],6:[0,2],9:[8,0],10:[8,6],11:[8,7],12:[8,9],13:[8,16],14:[8,17],15:[0,5],18:[17,9]};
 const simpleCho={1:0,2:1,4:2,7:3,8:5,16:6,17:7,19:9,20:10,22:12,23:14,24:15,25:16,26:17};
 const aspirate={0:15,3:16,7:17,12:14};
 const tense={0:1,3:4,7:8,9:10,12:13};
 for(let i=0;i<a.length-1;i++){
  const cur=a[i],nxt=a[i+1];
  if(cur.raw||nxt.raw||!cur.jong)continue;
  const jong=cur.jong,ncho=nxt.cho;
  if(jong===27&&ncho===11){cur.jong=0;continue} /* 좋아요 -> 조아요 */
  if(jong===27&&aspirate[ncho]!==undefined){cur.jong=0;nxt.cho=aspirate[ncho];continue} /* 놓고 -> 노코 */
  if(ncho===18&&{1:15,7:16,17:17,22:14}[jong]!==undefined){cur.jong=0;nxt.cho={1:15,7:16,17:17,22:14}[jong];continue} /* 먹히다 -> 머키다 */
  if(ncho===11&&jong!==21){
   if(jong===7&&nxt.jung===20){cur.jong=0;nxt.cho=12;continue} /* 굳이 -> 구지 */
   if(jong===25&&nxt.jung===20){cur.jong=0;nxt.cho=14;continue} /* 같이 -> 가치 */
   if(complexSplit[jong]){cur.jong=complexSplit[jong][0];nxt.cho=complexSplit[jong][1];if([1,7,17].includes(cur.jong)&&tense[nxt.cho]!==undefined)nxt.cho=tense[nxt.cho];continue} /* 읽어요 -> 일거요, 앉아요 -> 안자요, 없어요 -> 업서요 */
   if(simpleCho[jong]!==undefined){cur.jong=0;nxt.cho=simpleCho[jong];continue} /* 먹어요 -> 머거요, 한국어 -> 한구거 */
  }
  if(ncho===2||ncho===6){ /* nasalization: 먹는 -> 멍는, 학년 -> 항년, 십만 -> 심만, 읽는 -> 잉는 */
   if([1,2,3,9,24].includes(jong)){cur.jong=21;continue}
   if([7,19,20,22,23,25].includes(jong)){cur.jong=4;continue}
   if([17,18,26].includes(jong)){cur.jong=16;continue}
  }
  if(ncho===5){ /* 신라 -> 실라, 음료 -> 음뇨, 학년-type liquid nasalization */
   if(jong===4){cur.jong=8;continue}
   if(jong===16||jong===21){nxt.cho=2;continue}
   if([1,2,24].includes(jong)){cur.jong=21;nxt.cho=2;continue}
   if([17,26].includes(jong)){cur.jong=16;nxt.cho=2;continue}
  }
  if([1,2,3,7,9,13,14,17,18,19,20,22,23,24,25,26].includes(jong)&&tense[ncho]!==undefined){nxt.cho=tense[ncho];continue} /* 학교 -> 학꾜, 식당 -> 식땅, 먹다 -> 먹따 */
 }
 const neutral={2:1,3:1,9:1,24:1,5:4,6:4,19:7,20:7,22:7,23:7,25:7,18:17,26:17,10:16,11:8,12:8,13:8,15:8,14:17,27:0};
 return a.map(x=>x.raw?("!"+x.raw):(x.cho+"."+x.jung+"."+(neutral[x.jong]!==undefined?neutral[x.jong]:x.jong))).join("|");
}
const VOICE_CONTRACTIONS=[["무엇이에요","뭐예요"],["무엇이","뭐가"],["것이에요","거예요"],["이것이에요","이거예요"],["그것이에요","그거예요"],["저것이에요","저거예요"],["이것은","이건"],["그것은","그건"],["저것은","저건"],["이것이","이게"],["그것이","그게"],["저것이","저게"],["이것을","이걸"],["그것을","그걸"],["저것을","저걸"],["것은","건"],["것이","게"],["것을","걸"],["되어요","돼요"],["하여요","해요"],["보아요","봐요"],["주어요","줘요"],["재미있","재밌"],["할려고","하려고"],["갈려고","가려고"],["먹을려고","먹으려고"],["볼려고","보려고"],["살려고","사려고"],["올려고","오려고"],["줄려고","주려고"],["공부할려고","공부하려고"],["아니구요","아니고요"],["그렇구요","그렇고요"]];
function voiceMorphKey(s){
 let t=normVoice(s);
 for(const [a,b] of VOICE_CONTRACTIONS)t=t.split(a).join(b);
 t=t.replace(/^저는요/,"저는").replace(/^저는/,"전");
 return voicePhonKey(t);
}
function voiceJamoRoles(s){
 const out=[];
 for(const ch of normVoice(s)){
  const c=ch.charCodeAt(0)-0xAC00;
  if(c>=0&&c<11172){out.push({j:VCHO[Math.floor(c/588)],role:"cho"});out.push({j:VJUNG[Math.floor(c%588/28)],role:"jung"});if(c%28)out.push({j:VJONG[c%28],role:"jong"})}
  else out.push({j:ch,role:"raw"});
 }
 return out;
}
const VOICE_CONSONANT_GROUPS=["ㄱㄲㅋ","ㄷㄸㅌ","ㅂㅃㅍ","ㅅㅆ","ㅈㅉㅊ"];
function voiceConsonantConfusion(g,a){
 const x=voiceJamoRoles(g),y=voiceJamoRoles(a);
 if(x.length!==y.length||x.length<4)return"";
 let diffs=0,batchim=false;
 for(let i=0;i<x.length;i++){
  if(x[i].j===y[i].j)continue;
  diffs++;if(diffs>2)return"";
  if(x[i].role==="jong"&&y[i].role==="jong"){batchim=true;continue}
  if(!VOICE_CONSONANT_GROUPS.some(gr=>gr.includes(x[i].j)&&gr.includes(y[i].j)))return"";
 }
 return diffs?(batchim?"batchim":"consonant"):"";
}
const SPEAK_ENDINGS=["입니다","합니다","입니까","합니까","이에요","예요","해요","아요","어요","여요","세요","거든요","더라고요","네요","죠","요","이다","한다","해","아","어","여","지","네"];
function speakSegment(token){
 let t=normVoice(token),ending="",particle="";
 for(const e of SPEAK_ENDINGS)if(t.length>e.length&&t.endsWith(e)){ending=e;t=t.slice(0,-e.length);break}
 for(const p of VOICE_PARTICLES)if(t.length>p.length&&t.endsWith(p)){particle=p;t=t.slice(0,-p.length);break}
 return{stem:t,particle,ending};
}
const SPEAK_FIXTURES={version:1,cases:[
 {id:"exact-1",cat:"exact",given:"오늘 뭐 먹어요",target:"오늘 뭐 먹어요?",expect:"pass"},
 {id:"exact-2",cat:"exact",given:"학교에 가요",target:"학교에 가요.",expect:"pass"},
 {id:"contract-1",cat:"contraction",given:"뭐예요",target:"무엇이에요?",expect:"pass"},
 {id:"contract-2",cat:"contraction",given:"이건 제 거예요",target:"이것은 제 것이에요",expect:"pass"},
 {id:"contract-3",cat:"contraction",given:"재밌어요",target:"재미있어요",expect:"pass"},
 {id:"contract-4",cat:"contraction",given:"할려고 해요",target:"하려고 해요",expect:"pass"},
 {id:"liaison-1",cat:"liaison",given:"머거요",target:"먹어요",expect:"close"},
 {id:"liaison-2",cat:"liaison",given:"한구거 공부해요",target:"한국어 공부해요",expect:"close"},
 {id:"liaison-3",cat:"liaison",given:"일거요",target:"읽어요",expect:"close"},
 {id:"liaison-4",cat:"liaison",given:"안자요",target:"앉아요",expect:"close"},
 {id:"liaison-5",cat:"liaison",given:"업서요",target:"없어요",expect:"close"},
 {id:"palatal-1",cat:"palatalization",given:"가치 가요",target:"같이 가요",expect:"close"},
 {id:"palatal-2",cat:"palatalization",given:"구지 안 해요",target:"굳이 안 해요",expect:"close"},
 {id:"nasal-1",cat:"nasalization",given:"멍는 사람",target:"먹는 사람",expect:"close"},
 {id:"nasal-2",cat:"nasalization",given:"항년",target:"학년",expect:"close"},
 {id:"nasal-3",cat:"nasalization",given:"심만 원",target:"십만 원",expect:"close"},
 {id:"nasal-4",cat:"nasalization",given:"잉는 책",target:"읽는 책",expect:"close"},
 {id:"liquid-1",cat:"liquid",given:"실라",target:"신라",expect:"close"},
 {id:"tense-sound-1",cat:"tensification",given:"학꾜에 가요",target:"학교에 가요",expect:"close"},
 {id:"tense-sound-2",cat:"tensification",given:"식땅에 가요",target:"식당에 가요",expect:"close"},
 {id:"h-1",cat:"h-weakening",given:"조아요",target:"좋아요",expect:"close"},
 {id:"h-2",cat:"h-weakening",given:"마나요",target:"많아요",expect:"close"},
 {id:"h-3",cat:"h-aspiration",given:"노코 가요",target:"놓고 가요",expect:"close"},
 {id:"neutral-1",cat:"neutralization",given:"부억 뒤에 있어요",target:"부엌 뒤에 있어요",expect:"close"},
 {id:"neutral-2",cat:"neutralization",given:"갑또 비싸요",target:"값도 비싸요",expect:"close"},
 {id:"particle-1",cat:"particle",given:"학교를 가요",target:"학교에 가요",expect:"close"},
 {id:"particle-2",cat:"particle",given:"저는 학생이에요",target:"제가 학생이에요",expect:"close"},
 {id:"register-1",cat:"register",given:"오늘 뭐 먹어",target:"오늘 뭐 먹어요?",expect:"close"},
 {id:"register-2",cat:"register",given:"학생입니다",target:"학생이에요",expect:"close"},
 {id:"tense-1",cat:"tense",given:"어제 학교에 가요",target:"어제 학교에 갔어요",expect:"close"},
 {id:"consonant-1",cat:"consonant",given:"까페에 가요",target:"카페에 가요",expect:"close"},
 {id:"consonant-2",cat:"consonant",given:"바보 먹어요",target:"밥을 먹어요",expect:"close"},
 {id:"batchim-1",cat:"batchim",given:"집에 가요",target:"짐에 가요",expect:"close"},
 {id:"vocab-1",cat:"vocab",given:"오늘 영화 봐요",target:"오늘 책 읽어요",expect:"reject"},
 {id:"order-1",cat:"word-order",given:"가요 학교에 오늘",target:"오늘 학교에 가요",expect:"close"},
 {id:"missing-1",cat:"missing",given:"학교 가요",target:"오늘 학교에 가요",expect:"reject"},
 {id:"extra-1",cat:"extra",given:"오늘 학교에 빨리 가요",target:"오늘 학교에 가요",expect:"reject"},
 {id:"empty-1",cat:"empty",given:"",target:"학교에 가요",expect:"reject"},
 {id:"lowconf-1",cat:"low-confidence",given:"학",target:"학교에 가요",expect:"reject",confidence:0.31},
 {id:"neg-1",cat:"negative",given:"가요",target:"까페에 가요",expect:"reject"},
 {id:"neg-2",cat:"negative",given:"게 있어요",target:"개 있어요",expect:"close"},
 {id:"neg-3",cat:"negative",given:"사가 먹어요",target:"사과 먹어요",expect:"close"},
 {id:"legacy-1",cat:"legacy",given:"학교에 가요",target:"학교에 가요",expect:"pass",legacy:{saved:[{ko:"학교에 가요",en:"I go to school"}],miss:[{ko:"학교에 가요",wrong:"학교를 가요"}]}}
]};
function runSpeakFixtures(){
 let passTotal=0,passOk=0,notPassTotal=0,falsePass=0,closeTotal=0,closeOk=0;const failures=[];
 for(const c of SPEAK_FIXTURES.cases){
  const d=speakingDiff(c.given,[c.target]);
  const ok=c.expect==="pass"?d.verdict==="correct":c.expect==="close"?d.verdict==="close":d.verdict==="wrong";
  if(c.expect==="pass"){passTotal++;if(ok)passOk++}
  else{notPassTotal++;if(d.verdict==="correct")falsePass++;if(c.expect==="close"){closeTotal++;if(ok)closeOk++}}
  if(c.legacy&&(!c.legacy.saved[0].ko||!c.legacy.miss[0].wrong))failures.push({id:c.id,why:"legacy shape"});
  if(!ok)failures.push({id:c.id,cat:c.cat,expect:c.expect,got:d.verdict,reason:d.reason,tags:d.tags});
 }
 return{version:SPEAK_FIXTURES.version,total:SPEAK_FIXTURES.cases.length,passTotal,closeTotal,notPassTotal,falseRejectionRate:passTotal?(passTotal-passOk)/passTotal:0,falsePassRate:notPassTotal?falsePass/notPassTotal:0,closeAccuracy:closeTotal?closeOk/closeTotal:0,failures};
}

/* ===== shared speaking helper: normalizer, diff, metrics, session owner =====
   English explanations only; Korean is Hangul only (no romanization). */
const SPEAK_TAG_TEXT={particle:"Check the particle after the noun.",tense:"Check the tense — past, present or future.",ending:"Check the sentence ending.",register:"Check the speech level for this situation.",missing:"A word is missing.",extra:"There is an extra word.",changed:"One word is different.","number-form":"The number form is different.",filler:"Drop the filler at the start.","near-spelling":"This is very close — check one syllable.",different:"Compare it word by word with the target.",empty:"Nothing was captured yet.","natural-shift":"That sounds the same in natural speech — check the written form.","variant-ok":"Natural spoken variant — accepted.",contraction:"Natural spoken variant — accepted.",consonant:"Check the consonant sound — plain, tense or aspirated.",batchim:"Check the final consonant of the syllable.",stem:"Check the word stem before the ending.","word-order":"The words are there, but the order is different.",vocab:"A different word was used."};
function speakTokens(x){return String(x||"").normalize("NFC").replace(/[.,!?…~·'"“”‘’()\[\]{}<>-]/g," ").split(/\s+/).filter(Boolean)}
function speakRegister(x){const t=normVoice(x);if(/(입니다|합니다|입니까|합니까|니다|니까)$/.test(t))return"formal";if(/(이에요|예요|해요|아요|어요|여요|세요|죠|네요|거든요|더라고요|요)$/.test(t))return"polite";if(/(이다|한다|해|아|어|여|지|네|거든|더라고)$/.test(t))return"casual";return""}
function speakTense(x){const t=normVoice(x);if([...t].some(ch=>{const c=ch.charCodeAt(0)-0xAC00;return c>=0&&c<11172&&c%28===20}))return"past";if(/(겠|을거|ㄹ거|을게|ㄹ게)/.test(t))return"future";if(/(고있|는중)/.test(t))return"progressive";return"present"}
function speakingDiff(given,answers){
 const list=(Array.isArray(answers)?answers:[answers]).filter(Boolean);
 const base=gradeVoice(given,list);
 const target=base.answer||list[0]||"";
 const tags=new Set();
 if(base.reason&&base.reason!=="exact")tags.add(base.reason);
 const g=speakTokens(given),t=speakTokens(target);
 const gn=g.map(normVoice),tn=t.map(normVoice);
 const rows=[];const dp=Array.from({length:gn.length+1},()=>Array(tn.length+1).fill(0));
 for(let a=gn.length-1;a>=0;a--)for(let b=tn.length-1;b>=0;b--)dp[a][b]=gn[a]===tn[b]?dp[a+1][b+1]+1:Math.max(dp[a+1][b],dp[a][b+1]);
 let i=0,j=0;
 while(i<gn.length||j<tn.length){
  if(i<gn.length&&j<tn.length&&gn[i]===tn[j]){rows.push({kind:"same",given:g[i],target:t[j]});i++;j++}
  else if(j<tn.length&&(i>=gn.length||dp[i][j+1]>dp[i+1][j])){rows.push({kind:"missing",given:"",target:t[j]});tags.add("missing");j++}
  else if(i<gn.length&&(j>=tn.length||dp[i+1][j]>dp[i][j+1])){rows.push({kind:"extra",given:g[i],target:""});tags.add("extra");i++}
  else{rows.push({kind:"changed",given:g[i]||"",target:t[j]||""});tags.add("changed");i++;j++}
 }
 for(const r of rows){if(r.kind!=="changed"||base.reason==="natural-shift"||base.reason==="variant-ok")continue;const gs=speakSegment(r.given),ts=speakSegment(r.target);
  if(gs.stem===ts.stem&&gs.particle!==ts.particle)tags.add("particle");
  else if(gs.stem===ts.stem&&gs.ending!==ts.ending)tags.add("ending");
  else if(gs.stem!==ts.stem){const cc=voiceConsonantConfusion(gs.stem,ts.stem);tags.add(cc||"stem")}}
 if(g.length===t.length&&g.length>1&&[...gn].sort().join("|")===[...tn].sort().join("|")&&gn.join("|")!==tn.join("|"))tags.add("word-order");
 if(speakRegister(given)&&speakRegister(target)&&speakRegister(given)!==speakRegister(target))tags.add("register");
 if(speakTense(given)!==speakTense(target))tags.add("tense");
 if(base.verdict==="correct")tags.clear();
 const tagList=[...tags].filter(x=>SPEAK_TAG_TEXT[x]);
 const explanation=base.reason==="variant-ok"?"Natural spoken variant — accepted.":base.verdict==="correct"?"That matches.":tagList.map(x=>SPEAK_TAG_TEXT[x]).join(" ");
 return{...base,target,tags:tagList,rows,explanation};
}
function speakingDiffHTML(d){
 if(!d)return"";
 const rows=(d.rows||[]).filter(r=>r.kind!=="same").map(r=>`<p><span class="ksb-speak-tag">${esc(r.kind)}</span> <span lang="ko">${esc(r.given||"—")}</span> → <span lang="ko">${esc(r.target||"—")}</span></p>`).join("");
 return `<div class="ksb-speak-diff" role="status"><p><b>${d.verdict==="correct"?"Correct":d.verdict==="close"?"Close":"Not yet"}</b> — ${esc(d.explanation||"")}</p>${(d.tags||[]).map(t=>`<span class="ksb-speak-tag">${esc(t)}</span>`).join("")}${rows}</div>`;
}
function speakingState(){
 const m=ensureMeta();
 if(!m.speaking||typeof m.speaking!=="object")m.speaking={v:1,byId:{}};
 if(!m.speaking.byId||typeof m.speaking.byId!=="object")m.speaking.byId={};
 return m.speaking;
}
let speakRecordDedupe={key:"",at:0};
function recordSpeaking(exerciseId,result){
 try{
  const id=String(exerciseId||"speak:unknown").slice(0,120);
  const verdict=result&&result.verdict||(result&&result.ok?"correct":"wrong");
  const key=id+"|"+verdict+"|"+normVoice(result&&result.given||"")+"|"+normVoice(result&&result.target||"");
  const now=Date.now();
  if(speakRecordDedupe.key===key&&now-speakRecordDedupe.at<2500)return null;
  speakRecordDedupe={key,at:now};
  const st=speakingState(),cur=st.byId[id]||{attempts:0,correct:0,close:0,wrong:0,best:0,streak:0,bestStreak:0,tags:{},lastAt:0};
  cur.attempts++;cur[verdict==="correct"?"correct":verdict==="close"?"close":"wrong"]++;
  cur.best=Math.max(cur.best||0,verdict==="correct"?2:verdict==="close"?1:0);
  cur.streak=verdict==="correct"?(cur.streak||0)+1:0;
  cur.bestStreak=Math.max(cur.bestStreak||0,cur.streak);
  cur.lastAt=now;cur.tags=cur.tags&&typeof cur.tags==="object"?cur.tags:{};
  (result&&result.tags||[]).forEach(t=>{if(SPEAK_TAG_TEXT[t])cur.tags[t]=(cur.tags[t]||0)+1});
  st.byId[id]=cur;saveProg();
  return cur;
 }catch(e){return null}
}
let speakSessionOwner=null;
function speakClaimSession(label,stop){
 if(speakSessionOwner&&speakSessionOwner.stop!==stop){try{speakSessionOwner.stop()}catch(e){}}
 const owner={label:String(label||"speaking"),stop};speakSessionOwner=owner;
 return()=>{if(speakSessionOwner===owner)speakSessionOwner=null};
}
function speakStopSession(){const o=speakSessionOwner;speakSessionOwner=null;if(o)try{o.stop()}catch(e){}}
window.__ksbSpeaking={normalize:normVoice,phonKey:voicePhonKey,morphKey:voiceMorphKey,segment:speakSegment,fixtures:SPEAK_FIXTURES,runFixtures:runSpeakFixtures,diff:speakingDiff,diffHTML:speakingDiffHTML,record:recordSpeaking,state:speakingState,claim:speakClaimSession,stop:speakStopSession,tags:SPEAK_TAG_TEXT};
/* correct = exact after ASR-artefact normalisation. close = near miss (particle/
   ending/register/number-form/small spelling slip): NOT correct, but the first
   close on an unedited voice answer costs no attempt/heart/record. */
function gradeVoice(given,answers){
 const g=normVoice(given);
 if(!g)return{verdict:"wrong",reason:"empty"};
 for(const a of answers)if(g===normVoice(a))return{verdict:"correct",reason:"exact"};
 for(const a0 of answers){
  const a=normVoice(a0);
  if(/^(네|예|음|어)/.test(g)&&g.slice(1)===a)return{verdict:"close",reason:"filler",answer:a0};
  if(g+"요"===a||a+"요"===g)return{verdict:"close",reason:"ending",answer:a0};
  if(g.replace(/(입니다|이에요|예요|해요|합니다)$/,"")===a.replace(/(입니다|이에요|예요|해요|합니다)$/,"")&&
     /(입니다|이에요|예요|해요|합니다)$/.test(g+a))return{verdict:"close",reason:"register",answer:a0};
  const pron=s=>s.replace(/^(제가|저는|저를|저의|저도)/,"저§");
  if(pron(g)===pron(a)&&g!==a)return{verdict:"close",reason:"particle",answer:a0};
  const gs=stripOneParticle(g),as=stripOneParticle(a);
  if(gs.has(a)||as.has(g)||[...gs].some(x=>as.has(x)))return{verdict:"close",reason:"particle",answer:a0};
  const numRe=/\d+|(?:하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉|열|한|두|세|네|[일이삼사오육칠팔구십백천만억]+)(?=원|시|개|명|번|살|분|월|일|년|층|호|$)/g;
  if(/\d/.test(g+a)&&g.replace(numRe,"#")===a.replace(numRe,"#"))return{verdict:"close",reason:"number-form",answer:a0};
  const gt=speakTokens(given).map(normVoice),at=speakTokens(a0).map(normVoice);
  if(gt.length===at.length&&gt.length>1&&[...gt].sort().join("|")===[...at].sort().join("|"))return{verdict:"close",reason:"word-order",answer:a0};
  if(g.length>=2&&voiceMorphKey(g)===voiceMorphKey(a)&&voicePhonKey(g)!==voicePhonKey(a))return{verdict:"correct",reason:"variant-ok",answer:a0};
  if(g.length>=2&&voicePhonKey(g)===voicePhonKey(a))return{verdict:"close",reason:"natural-shift",answer:a0};
  const cc=voiceConsonantConfusion(g,a);
  if(cc)return{verdict:"close",reason:cc,answer:a0};
  const jg=voiceJamo(g),ja=voiceJamo(a),d=voiceLev(jg,ja);
  if(ja.length>=4&&jg[0]===ja[0]&&(d<=2||(d===3&&ja.length>=12)))return{verdict:"close",reason:"near-spelling",answer:a0};
 }
 return{verdict:"wrong",reason:"different"};
}
const micVoiceState=new WeakMap(); /* composer -> {text,closeUsed} transient only, never persisted */
function micIsVoiceAnswer(composer,text){
 const st=composer&&micVoiceState.get(composer);
 return !!(st&&String(text||"").trim()===st.text);
}
function micGrade(composer,text,answers){
 if(!micIsVoiceAnswer(composer,text))return null;
 const d=speakingDiff(text,answers);
 const st=micVoiceState.get(composer);
 recordSpeaking(st&&st.exerciseId||"mic:composer",{...d,given:text});
 return d;
}
/* true once per question: first close on unedited voice answer is free */
function micCloseProtect(composer){
 const st=composer&&micVoiceState.get(composer);
 if(!st||st.closeUsed)return false;
 st.closeUsed=true;return true;
}
let micGen=0,micSession=null,micLocalOK=false;
function micCtor(){return window.SpeechRecognition||window.webkitSpeechRecognition||null}
function micStopAll(){
 micGen++;
 if(micSession){const s=micSession;micSession=null;try{s.abort()}catch(e){}}
 try{stopRecording()}catch(e){}
 speakStopSession();
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)micStopAll()});
window.addEventListener("pagehide",micStopAll);
function micErrMsg(code){
 switch(code){
  case "not-allowed":return "Microphone blocked. Allow mic access for this page (icon in the address bar), then tap again. Keyboard still works.";
  case "service-not-allowed":return "This browser won't run speech recognition here. Try Chrome or Edge — keyboard still works.";
  case "no-speech":return "Didn't hear anything — tap the mic and try again, or type it.";
  case "audio-capture":return "No microphone found. Check your mic, or use the keyboard.";
  case "network":return "Voice input needs internet in this browser and couldn't connect. Check your connection, or type it.";
  case "language-not-supported":return "Korean voice input isn't available in this browser. Try Chrome — keyboard still works.";
  default:return "Voice input hit a snag — try again, or use the keyboard.";
 }
}
function micUnsupportedMsg(){
 if(location.protocol==="file:")return "Voice input needs the hosted app (https or localhost). Keyboard still works.";
 return "Voice input isn't supported in this browser — try Chrome or Edge. Keyboard still works.";
}
function wireMic(root,composer,onChange){
 const bar=document.createElement("div");
 bar.className="micbar";bar.dataset.state="idle";bar.dataset.micbar="1";
 const uid="mic-"+root.id;
 bar.innerHTML=`<button type="button" class="btn speak sm micbtn" data-mic="toggle" aria-pressed="false" aria-describedby="${uid}-status"><span class="micdot" aria-hidden="true"></span><span data-mic="label">🎤 Say it in Korean</span></button><span class="ksb-speak-badge" data-mic="badge">idle</span><span class="micstatus" id="${uid}-status" data-mic="status"></span><button type="button" class="btn ghost sm micclear" data-mic="clear">Clear</button>`;
 const sug=document.createElement("div");
 sug.className="micsug";sug.hidden=true;sug.dataset.micsug="1";
 sug.innerHTML=`<p class="micsug-k" data-mic="suglabel">You said</p><p class="micsug-text" lang="ko" data-mic="sugtext"></p><div class="actions micsug-actions"><button type="button" class="btn primary" data-mic="accept">Use this</button><button type="button" class="btn" data-mic="retry">🎤 Try again</button><button type="button" class="btn ghost" data-mic="type">Type instead</button><button type="button" class="btn ghost" data-mic="discard">Discard</button></div><p class="hint micsug-note">You can still edit it with the keyboard before you press Check. Voice uses your browser's speech service — in Chrome/Edge/Safari your audio is sent to Google/Microsoft/Apple to recognise, unless on-device Korean recognition is already available. This app records and stores nothing.</p>`;
 root.parentNode.insertBefore(bar,root);
 root.parentNode.insertBefore(sug,root);
 const q=s=>bar.querySelector(`[data-mic="${s}"]`),qs=s=>sug.querySelector(`[data-mic="${s}"]`);
 const toggle=q("toggle"),label=q("label"),status=q("status"),clear=q("clear"),badge=q("badge");let micTimer=null;
 const sugText=qs("sugtext"),sugLabel=qs("suglabel");
 let state="idle",finalText="",interimText="",session=null;
 const alive=()=>document.contains(root)&&document.contains(bar);
 function setState(s,msg){
  state=s;bar.dataset.state=s;
  toggle.setAttribute("aria-pressed",s==="listening"||s==="interim"||s==="requesting-mic"?"true":"false");
  label.textContent=(s==="listening"||s==="interim")?"■ Stop":"🎤 Say it in Korean";
  if(badge)badge.textContent=s;
  status.textContent=msg||"";
  const show=s==="listening"||s==="interim"||s==="suggestion"||s==="finalizing";
  sug.hidden=!show;root.hidden=show; /* suggestion replaces keyboard slot: no height growth */
  clear.disabled=!composer.value;
 }
 function paintSug(){
  sugText.innerHTML=((finalText?`<span class="final">${esc(finalText)}</span>`:"")+
   (interimText?`<span class="interim">${esc(interimText)}</span>`:""))||`<span class="interim">…</span>`;
  sugText.scrollTop=sugText.scrollHeight;
 }
 function toSuggestion(note){
  const t=(finalText+" "+interimText).trim().replace(/\s+/g," ");
  if(!t){setState("fallback","Didn't catch that — type it in Hangul below, or try again.");announce("Didn't catch that. Type it, or try again.");return}
  finalText=t;interimText="";paintSug();
  sugLabel.textContent="You said — use it, or try again";
  setState("suggestion",note||(composer.value.trim()?"Use this replaces what's in the box.":""));
  announce("Heard: "+t+". Use this, try again, or discard.");
  qs("accept").focus(); /* scrolls panel into view in short viewports */
 }
 function start(){
  if(!alive())return;
  const SR=micCtor();
  if(!SR||location.protocol==="file:"){
   const m=micUnsupportedMsg();setState("unsupported",m);announce(m);return;
  }
  micStopAll();
  setState("requesting-mic","Requesting microphone…");
  const gen=++micGen;
  finalText="";interimText="";paintSug();
  sugLabel.textContent="Listening — words appear here";
  let rec;
  try{rec=new SR()}catch(e){setState("error",micErrMsg(""));announce(micErrMsg(""));return}
  rec.lang="ko-KR";rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=3;
  if(micLocalOK&&"processLocally" in rec){try{rec.processLocally=true}catch(e){}}
  else if(typeof SR.available==="function"){
   /* prefer on-device only if already available; never install/force silently */
   try{Promise.resolve(SR.available({langs:["ko-KR"],processLocally:true}))
    .then(st=>{if(st==="available")micLocalOK=true}).catch(()=>{})}catch(e){}
  }
  let ended=false,errored=false;
  session={abort(){ended=true;clearTimeout(micTimer);try{rec.abort()}catch(e){}
    if(alive()&&(state==="listening"||state==="interim"||state==="requesting-mic"))setState("idle","");},
   recStop(){try{rec.stop()}catch(e){}}};
  micSession=session;
  rec.onresult=e=>{
   if(gen!==micGen||!alive())return;
   let fin="",inter="";
   for(let i=0;i<e.results.length;i++){
    const r=e.results[i];
    if(r.isFinal)fin=(fin+" "+r[0].transcript).trim();
    else inter+=r[0].transcript;
   }
   finalText=fin;interimText=inter;paintSug();
   if(inter&&state==="listening")setState("interim","Listening…");
  };
  rec.onerror=e=>{
   if(gen!==micGen||!alive())return;
   const code=e&&e.error;
   if(code==="aborted")return;
   errored=true;
   if(micSession===session)micSession=null;
   const m=micErrMsg(code);
   if((finalText+" "+interimText).trim()&&code!=="not-allowed"){toSuggestion(m);return}
   setState("fallback",m+" Type it in Hangul below instead.");
   announce(m);
  };
  rec.onend=()=>{
   if(gen!==micGen||!alive()||ended)return;
   if(micSession===session)micSession=null;
   if(state==="listening"&&!errored)toSuggestion("");
  };
  try{rec.start()}catch(e){
   if(micSession===session)micSession=null;
   setState("error",micErrMsg(""));announce(micErrMsg(""));return;
  }
  speakClaimSession("mic:"+root.id,()=>{try{rec.abort()}catch(e){}if(alive())setState("idle","")});
  setState("listening","Listening… tap Stop when done");
  announce("Listening. Speak Korean, then tap Stop.");
  clearTimeout(micTimer);micTimer=setTimeout(()=>{if(gen===micGen&&alive()&&(state==="listening"||state==="interim")){setState("finalizing","Finishing…");try{rec.stop()}catch(e){}setTimeout(()=>{if(alive()&&state==="finalizing")toSuggestion("")},800)}},25000);
 }
 toggle.onclick=()=>{
  if(state==="listening"||state==="interim"){
   setState("finalizing","Finishing…");const s=session;
   /* tap-to-stop: stop() delivers pending final; onend shows suggestion.
      Fallback timer in case a browser never fires onend. */
   try{s&&s.recStop&&s.recStop()}catch(e){}
   setTimeout(()=>{if(alive()&&(state==="listening"||state==="interim"||state==="finalizing")){micGen++;if(micSession===session)micSession=null;try{session&&session.abort()}catch(e){}toSuggestion("")}},1200);
  }else start();
 };
 qs("accept").onclick=()=>{
  if(!alive())return;
  const t=finalText.trim();if(!t)return;
  const prev=micVoiceState.get(composer);
  const keepClose=!!(prev&&prev.closeUsed&&composer.value.trim());
  composer.set(t);
  micVoiceState.set(composer,{text:t,closeUsed:keepClose,exerciseId:"mic:"+root.id});
  finalText="";interimText="";
  setState("idle","");onChange();
  const outId={lsKb:"lsTypeOut",typeKb:"typeOut",rsKb:"rsTypeOut",courseKb:"courseTypeOut",asgKb:"asgDictOut",convKb:"convTypeOut"}[root.id];
  const out=(outId&&$id(outId))||(root.closest(".qcard,.card")||document).querySelector(".typeout");
  if(out)out.focus({preventScroll:true});
  announce("Added. Edit it if you like, then press Check.");
 };
 qs("retry").onclick=()=>start();
 qs("type").onclick=()=>{finalText="";interimText="";setState("fallback","Type it in Hangul below.");const out=root.closest(".qcard,.card")?.querySelector(".typeout");if(out)out.focus({preventScroll:true})};
 qs("discard").onclick=()=>{
  finalText="";interimText="";setState("idle","");
  toggle.focus({preventScroll:true});
 };
 clear.onclick=()=>{
  composer.reset();micVoiceState.delete(composer);onChange();
  setState(state==="suggestion"?"idle":state,"");
 };
 if(!micCtor()||location.protocol==="file:")setState("fallback",micUnsupportedMsg()+" Type it in Hangul below instead.");
 else setState("idle","");
}

function wireKeyboard(rootId,composer,onChange){
 micStopAll();
 const root=$id(rootId);if(!root)return;let shift=false;
 wireMic(root,composer,onChange);
 root.querySelectorAll("[data-hk]").forEach(b=>b.onclick=()=>{
  const k=b.dataset.hk;
  if(k==="shift"){shift=!shift;b.classList.toggle("on",shift);b.setAttribute("aria-pressed",shift);
   root.querySelectorAll("[data-hk]").forEach(x=>{const j=x.dataset.hk;if(HK_SHIFT[j])x.textContent=shift?HK_SHIFT[j]:j});return}
  if(k==="back")composer.backspace();
  else if(k==="space")composer.space();
  else composer.input(shift&&HK_SHIFT[k]?HK_SHIFT[k]:k);
  sfx.click();onChange();
 });
}
function typeOutHTML(composer,placeholder){
 if(!composer.committed&&!composer.composing)
  return `<span class="hint typeout-ph">${esc(placeholder||"Type here…")}</span>`;
 return `${esc(composer.committed)}<span class="comp">${esc(composer.composing)}</span>`;
}

/* ---------- speaking shadowing (offline record & compare) ---------- */
let recState={stream:null,mr:null,chunks:[],url:null,timer:null};
function stopRecTracks(){try{recState.stream&&recState.stream.getTracks().forEach(t=>t.stop())}catch(e){}recState.stream=null}
let recStarting=false;
async function startRecording(onDone,onErr){
 if(recStarting||(recState.mr&&recState.mr.state==="recording"))return;
 recStarting=true;
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==="undefined"){
  recStarting=false;onErr("Recording isn't available in this browser or context. You can still listen, say it out loud, and grade yourself.");return;
 }
 micStopAll();
 try{
  recState.stream=await navigator.mediaDevices.getUserMedia({audio:true});
  SET.speakDenied=false;saveSet();
  speakClaimSession("record:shadow",()=>stopRecording());
  recState.chunks=[];recState.mr=new MediaRecorder(recState.stream);
  recState.mr.ondataavailable=e=>{if(e.data.size)recState.chunks.push(e.data)};
  recState.mr.onstop=()=>{
   recStarting=false;stopRecTracks();clearTimeout(recState.timer);
   if(recState.url)URL.revokeObjectURL(recState.url);
   recState.url=URL.createObjectURL(new Blob(recState.chunks,{type:recState.mr.mimeType||"audio/webm"}));
   onDone(recState.url);
  };
  recState.mr.start();
  recState.timer=setTimeout(()=>{if(recState.mr&&recState.mr.state==="recording")recState.mr.stop()},15000);
 }catch(e){
  recStarting=false;stopRecTracks();if(e&&(e.name==="NotAllowedError"||e.name==="SecurityError")){SET.speakDenied=true;saveSet()}
  onErr("Microphone permission was declined. No problem — listen, say it out loud, and grade yourself. You can re-enable the mic in your browser settings.");
 }
}
function stopRecording(){if(recState.mr&&recState.mr.state==="recording")recState.mr.stop()}

let speakItem=null;
function newSpeak(preset){
 if(preset)speakItem={ko:preset.ko,en:preset.en||"",stage:"listen",url:null,msg:""};
 else{const g=genSentence();speakItem={ko:g.ko,en:g.en,stage:"listen",url:null,msg:""}}
 renderSpeak();
}
function renderSpeak(){
 const box=$id("speakBox");if(!box)return;
 if(!speakItem){newSpeak();return}
 const it=speakItem;
 box.innerHTML=`<div class="qcard"><p class="qprompt">Shadowing: listen, then say it the same way. This app can't judge your pronunciation — you compare by ear, honestly.</p>
  <p class="rvbig" lang="ko">${esc(it.ko)}</p>
  <p class="hint">${esc(it.en)}</p>
  <div class="actions">
   <button class="btn speak" id="spHear" type="button">▶ Hear it</button>
   <button class="btn" id="spSlow" type="button">Slow</button>
   ${it.stage==="listen"?`<button class="btn primary" id="spRec" type="button">🎤 Record myself</button>`:""}
   ${it.stage==="recording"?`<button class="btn primary" id="spStop" type="button">■ Stop (max 15s)</button>`:""}
   ${it.url?`<button class="btn" id="spMine" type="button">▶ My recording</button>`:""}
  </div>
  ${it.msg?`<div class="fb bad"><p>${esc(it.msg)}</p></div>`:""}
  <div class="ksb-speak-row"><input class="ksb-speak-input" id="spTyped" lang="ko" placeholder="Type what you said in Hangul" aria-label="Type what you said in Hangul"><button class="btn" id="spCheckTyped" type="button">Check instantly</button><button class="btn ghost" id="spSavePhrase" type="button">Save to Review</button></div>
  <div id="spDiff">${it.diffHTML||""}</div>
  ${it.stage==="compare"||it.msg?`<p class="hint" style="margin-top:14px">How did it sound?</p>
   <div class="actions"><button class="btn" id="spMiss" type="button">Not yet</button>
   <button class="btn primary" id="spGot" type="button">Sounded close</button></div>`:""}
  <div class="actions"><button class="btn ghost" id="spNew" type="button">New sentence</button></div></div>`;
 $id("spHear").onclick=()=>speak(plainKo(it.ko),.9);
 $id("spSlow").onclick=()=>speak(plainKo(it.ko),.55);
 const rec=$id("spRec");if(rec)rec.onclick=()=>{
  it.stage="recording";it.msg="";renderSpeak();
  startRecording(url=>{it.url=url;it.stage="compare";renderSpeak()},
   msg=>{it.msg=msg;it.stage="listen";renderSpeak()});
 };
 const stop=$id("spStop");if(stop)stop.onclick=stopRecording;
 const mine=$id("spMine");if(mine)mine.onclick=()=>{try{new Audio(it.url).play()}catch(e){}};
 const typedBtn=$id("spCheckTyped");if(typedBtn)typedBtn.onclick=()=>{const v=$id("spTyped").value.trim();const d=speakingDiff(v,[it.ko]);it.diffHTML=speakingDiffHTML(d);recordSpeaking("speak:shadow",{...d,given:v});if(d.verdict!=="correct")logMiss({type:"speak",feat:"skill:speak",ko:it.ko,en:it.en,wrong:v,note:d.explanation},false);renderSpeak();const inp=$id("spTyped");if(inp)inp.value=v};
 const saveBtn=$id("spSavePhrase");if(saveBtn)saveBtn.onclick=()=>{if(window.__ksbSavePhrase)window.__ksbSavePhrase(it.ko,it.en,"Speaking");saveBtn.textContent="Saved ✓";saveBtn.disabled=true};
 const grade=ok=>{recordSpeaking("speak:shadow",{verdict:ok?"correct":"wrong",target:it.ko,tags:ok?[]:["different"]});
  window.__xpSuppress=(window.__xpSuppress||0)+1;try{recordQuiz("skill:speak",ok)}finally{window.__xpSuppress--}
  logMiss({type:"speak",feat:"skill:speak",ko:it.ko,en:it.en},ok);
  awardXP(ok?8:2,mine||rec,{mode:"speak",kind:"production",feat:"skill:speak",correct:ok});sfx[ok?"good":"bad"]();
  toast(ok?"좋아요! Keep shadowing.":"Good — it will come back in mistakes.");
  newSpeak();
 };
 const got=$id("spGot"),miss=$id("spMiss");
 if(got)got.onclick=()=>grade(true);
 if(miss)miss.onclick=()=>grade(false);
 $id("spNew").onclick=()=>newSpeak();
}

/* ---------- typing practice ---------- */
let typeItem=null;const typeComposer=makeComposer();
function newType(preset){
 let g=preset||null;
 for(let i=0;i<30&&!g;i++){const c=genSentence();if(c.ko.split(" ").length<=5)g=c}
 if(!g)g=genSentence();
 typeItem={ko:g.ko,en:g.en,attempts:0,hint:false,done:false,ok:null,dictation:!!(window.KoreanAudio&&KoreanAudio.has(plainKo(g.ko)))};
 typeComposer.reset();renderType();
 if(typeItem.dictation)speak(plainKo(g.ko),.9);
}
function renderType(){
 const box=$id("typeBox");if(!box)return;
 if(!typeItem){newType();return}
 const it=typeItem;
 box.innerHTML=`<div class="qcard"><p class="qprompt">${it.dictation?"Listen and type what you hear.":"Type this in Korean."}</p>
  ${it.dictation?`<div class="actions"><button class="btn speak" id="tyHear" type="button">▶ Play</button>
   <button class="btn" id="tySlow" type="button">Slow</button>
   ${it.hint||it.done?`<span class="hint">${esc(it.en)}</span>`:`<button class="btn ghost" id="tyHint" type="button">Hint: English</button>`}</div>`
  :`<p class="rvbig">${esc(it.en)}</p>`}
  <div class="typebox"><div class="typeout" id="typeOut" lang="ko" tabindex="0" aria-label="Your Korean typing. Use the keyboard below or your physical keyboard.">${typeOutHTML(typeComposer)}</div></div>
  ${it.done?`<div class="fb${it.ok?"":" bad"}"><p class="fbh">${it.ok?"✓ 맞아요! That's it.":"✗ Not quite."}</p>
   <p class="rvbig" lang="ko">${esc(it.ko)}</p><p class="hint">${esc(it.en)}</p>
   <div class="actions"><button class="btn sm" id="tyHear2" type="button">Hear it</button>
   <button class="btn primary" id="tyNext" type="button">Next</button></div></div>`
  :`<div id="tyFb"></div>
   <div class="actions" style="justify-content:center"><button class="btn primary" id="tyCheck" type="button">Check</button>
   <button class="btn ghost" id="tyShow" type="button">Show answer</button></div>
   ${hangulKeyboardHTML("typeKb")}`}
 </div>`;
 const hear=$id("tyHear");if(hear)hear.onclick=()=>speak(plainKo(it.ko),.9);
 const slow=$id("tySlow");if(slow)slow.onclick=()=>speak(plainKo(it.ko),.55);
 const hint=$id("tyHint");if(hint)hint.onclick=()=>{it.hint=true;renderType()};
 const hear2=$id("tyHear2");if(hear2)hear2.onclick=()=>speak(plainKo(it.ko),.9);
 const next=$id("tyNext");if(next)next.onclick=()=>newType();
 const check=$id("tyCheck");
 if(check)check.onclick=()=>{
  const typed=typeComposer.value.trim();
  if(!typed){toast("Type something first");return}
  const gv=micGrade(typeComposer,typed,[it.ko]);
  if(gv&&gv.verdict==="close"&&micCloseProtect(typeComposer)){
   sfx.bad();
   $id("tyFb").innerHTML=`<div class="fb bad"><p class="fbh">Close — the mic may have misheard.</p><p class="hint">${esc(gv.explanation||"Check the particle/ending.")} Edit it or say it again. That try didn't count.</p>${speakingDiffHTML(gv)}</div>`;
   announce("Close. Edit it or say it again; that try didn't count.");
   return;
  }
  it.attempts++;
  const ok=gv?gv.verdict==="correct":normKo(typed)===normKo(it.ko);
  if(ok||it.attempts>=2){
   it.done=true;it.ok=ok;
   window.__xpSuppress=(window.__xpSuppress||0)+1;try{recordQuiz("skill:type",ok)}finally{window.__xpSuppress--}
   logMiss({type:"type",feat:"skill:type",ko:it.ko,en:it.en,wrong:typed},ok);
   awardXP(ok?(it.attempts===1&&!it.hint?10:6):2,check,{mode:"type",kind:"production",feat:"skill:type",correct:ok});sfx[ok?"good":"bad"]();
   renderType();
  }else{
   sfx.bad();
   $id("tyFb").innerHTML=`<div class="fb bad"><p class="fbh">Not quite — one more try.</p><p class="hint">Hint: it means “${esc(it.en)}” and starts with <span lang="ko">${esc(it.ko.split(" ")[0][0])}</span>.</p></div>`;
  }
 };
 const show=$id("tyShow");
 if(show)show.onclick=()=>{
  it.done=true;it.ok=false;
  window.__xpSuppress=(window.__xpSuppress||0)+1;try{recordQuiz("skill:type",false)}finally{window.__xpSuppress--}
  logMiss({type:"type",feat:"skill:type",ko:it.ko,en:it.en,wrong:typeComposer.value.trim()},false);
  awardXP(2,show,{mode:"type",kind:"production",feat:"skill:type",correct:false});renderType();
 };
 wireKeyboard("typeKb",typeComposer,()=>{const o=$id("typeOut");if(o)o.innerHTML=typeOutHTML(typeComposer)});
 const out=$id("typeOut");
 if(out)out.addEventListener("keydown",e=>{
  if(e.key==="Backspace"){e.preventDefault();typeComposer.backspace()}
  else if(e.key===" "){e.preventDefault();typeComposer.space()}
  else if(e.key==="Enter"){e.preventDefault();if(check)check.click();return}
  else if(QWERTY[e.key]){e.preventDefault();typeComposer.input(QWERTY[e.key])}
  else return;
  out.innerHTML=typeOutHTML(typeComposer);
 });
}

/* ---------- convenience-store game ---------- */
const GAME=[
 {who:"점원 (clerk)",say:"어서 오세요!",sayEn:"Welcome!",sit:"Greet the clerk back, politely.",opts:["안녕하세요.","잘 가요.","맛있어요."],ans:0,en:"Hello.",hint:"Think of the polite greeting you would use walking into a shop.",why:"안녕하세요 is the polite everyday hello."},
 {who:"You",say:"",sayEn:"",sit:"You want this drink. Ask for it.",opts:["이거 주세요.","이거 뭐예요?","이거 맛있어요."],ans:0,en:"This one, please.",hint:"You need the magic shop word for \u201cplease give me\u201d.",why:"이거 주세요 = “This one, please.” 주세요 is the magic shop word."},
 {who:"You",say:"",sayEn:"",sit:"Ask how much it is.",opts:["얼마예요?","어디예요?","언제예요?"],ans:0,en:"How much is it?",hint:"Which question word asks about price — not place, not time?",why:"얼마예요? = “How much is it?”"},
 {who:"점원 (clerk)",say:"삼천 원이에요.",sayEn:"It's 3,000 won.",sit:"Say you'll pay by card.",opts:["카드로 계산할게요.","현금 없어요.","카드 주세요."],ans:0,en:"I\u2019ll pay by card.",hint:"Say how you will pay: the card, plus the \u201cby/with\u201d particle.",why:"카드로 계산할게요 = “I'll pay by card.” -로 means “by/with” here."},
 {who:"점원 (clerk)",say:"봉투 필요하세요?",sayEn:"Do you need a bag?",sit:"Say yes, please give me one.",opts:["네, 주세요.","아니요, 괜찮아요.","봉투 맛있어요."],ans:0,en:"Yes, please.",hint:"Agree politely, then ask them to give you one.",why:"네, 주세요 = “Yes, please.” 괜찮아요 would mean “No, I'm fine.”"},
 {who:"You",say:"",sayEn:"",sit:"Ask where the drinks are.",opts:["음료수는 어디예요?","음료수는 얼마예요?","음료수는 누구예요?"],ans:0,en:"Where are the drinks?",hint:"You need the question word for \u201cwhere\u201d.",why:"어디예요? asks where something is."},
 {who:"You",say:"",sayEn:"",sit:"Ask if they have water.",opts:["물 있어요?","물 주세요?","물 맛있어요?"],ans:0,en:"Do you have water?",hint:"Ask whether it exists — whether they have it.",why:"있어요? = “Do you have…?” — super useful in shops."},
 {who:"점원 (clerk)",say:"데워 드릴까요?",sayEn:"Shall I heat it up for you?",sit:"Say yes please.",opts:["네, 부탁해요.","아니요, 차가워요.","데워 맛있어요."],ans:0,en:"Yes, please.",hint:"A polite \u201cplease do\u201d word fits an offer like this.",why:"부탁해요 = “Please / I'm asking you.”"},
 {who:"You",say:"",sayEn:"",sit:"Say thank you as you leave.",opts:["감사합니다.","미안합니다.","축하합니다."],ans:0,en:"Thank you.",hint:"The formal thank-you used with shop staff.",why:"감사합니다 is the formal, polite thank-you — perfect for shops."},
 {who:"친구 (friend, 반말 casual)",say:"뭐 먹을래?",sayEn:"What do you want to eat? (casual)",sit:"Answer casually: “I want ramen.”",opts:["라면 먹고 싶어.","라면 먹고 싶습니다.","라면 주세요."],ans:0,en:"I want ramen.",casual:true,hint:"Match your friend: casual 반말, not polite or formal.",why:"With close friends, casual 반말 like 먹고 싶어 matches how they speak."},
 {who:"You",say:"",sayEn:"",sit:"Ask for one more, please.",opts:["하나 더 주세요.","하나만 주세요.","하나 없어요."],ans:0,en:"One more, please.",hint:"더 means \u201cmore\u201d — build \u201cone more, please\u201d.",why:"더 = more. 하나 더 주세요 = “One more, please.”"},
 {who:"점원 (clerk)",say:"영수증 필요하세요?",sayEn:"Do you need a receipt?",sit:"Say no, it's fine.",opts:["아니요, 괜찮아요.","네, 영수증 맛있어요.","영수증 어디예요?"],ans:0,en:"No, it\u2019s fine.",hint:"Politely decline the offer: \u201cit\u2019s fine\u201d.",why:"괜찮아요 politely declines offers."}
];
let game=null;
function startGame(){
 const casual=GAME.filter(r=>r.casual),polite=GAME.filter(r=>!r.casual);
 const picked=shuffle([...shuffle(polite).slice(0,5),...shuffle(casual).slice(0,1)]);
 const rounds=picked.map(r=>{
  const opts=shuffle(r.opts.map((t,i)=>({t,ok:i===r.ans})));
  return{...r,opts:opts.map(x=>x.t),ans:opts.findIndex(x=>x.ok)};
 });
 game={rounds,i:0,stars:0,attempts:0,done:false,answered:null,xp:0,missed:0};
 renderGame();
}
function renderGame(){
 const box=$id("gameBox");if(!box)return;
 if(!game){
  box.innerHTML=`<div class="game-scene"><span class="eyebrow">Surprise me</span><h2 style="margin:4px 0">🏪 편의점 미션</h2>
   <p class="hint">Six quick moments in a Korean convenience store. Pick what you'd really say — polite with the clerk, casual with a friend. Wrong answers get a hint, then the explanation.</p>
   ${ensureMeta().gameBest?`<p class="hint">Best so far: <span class="stars" role="img" aria-label="${ensureMeta().gameBest} of 6 stars">${"★".repeat(ensureMeta().gameBest)}${"☆".repeat(6-ensureMeta().gameBest)}</span></p>`:""}
   <div class="actions"><button class="btn speak" id="gameStart" type="button">Start the mission</button></div></div>`;
  $id("gameStart").onclick=startGame;return;
 }
 if(game.done){
  const m=ensureMeta();if(game.stars>(m.gameBest||0)){m.gameBest=game.stars;saveProg()}
  box.innerHTML=`<div class="game-scene" style="text-align:center"><span class="eyebrow">Mission complete</span>
   <p class="stars" style="font-size:2rem" role="img" aria-label="${game.stars} of 6 stars">${"★".repeat(Math.max(0,Math.min(6,game.stars)))}${"☆".repeat(6-Math.max(0,Math.min(6,game.stars)))}</p>
   <p class="rvbig">${game.stars>=5?"점원이 감동했어요!":game.stars>=3?"잘했어요! Nice shopping.":"괜찮아요 — practice makes it natural."}</p>
   <p class="hint">+${game.xp} XP${game.missed?" · phrases you missed are in Mistakes.":" · no misses — 완벽해요!"}</p>
   <div class="actions" style="justify-content:center"><button class="btn primary" id="gameAgain" type="button">Play again</button>
   <button class="btn ghost" id="gameHome" type="button">Home</button></div></div>`;
  $id("gameAgain").onclick=startGame;
  $id("gameHome").onclick=()=>showScreen("home");
  return;
 }
 const r=game.rounds[game.i],done=game.answered!=null,ok=done&&game.answered===r.ans;
 const phraseSaved=saved.some(x=>x.ko===r.opts[r.ans]);
 box.innerHTML=`<div class="game-scene">
  <div class="rs-head" style="margin:0"><span class="rvlab">Round ${game.i+1} of 6</span>
   <div class="meter"><i style="width:${Math.round((game.i+(done?1:0))/6*100)}%"></i></div>
   <span class="stars" role="img" aria-label="${game.stars} of 6 stars earned">${"★".repeat(game.stars)}${"☆".repeat(6-game.stars)}</span></div>
  ${r.say?`<div class="bubble"><div class="who">${esc(r.who)}</div><div class="ko" lang="ko">${esc(r.say)}</div>
   <div class="hint">${esc(r.sayEn)}</div>
   <div class="actions"><button class="btn sm" id="gameHear" type="button">▶ Hear it</button></div></div>`:""}
  <p class="qprompt">${esc(r.sit)}</p>
  <div class="opts" role="group" aria-label="What do you say?">
   ${r.opts.map((o,i)=>`<button type="button" class="opt${done?(i===r.ans?" right":i===game.answered?" wrong":""):""}" data-game="${i}" lang="ko" ${done?"disabled":""}>${esc(o)}</button>`).join("")}
  </div>
  <div id="gameFb">${done?`<div class="fb${ok?"":" bad"}"><p class="fbh">${ok?"✓ 맞아요!":"✗ The natural one is “"+esc(r.opts[r.ans])+"”."}</p>
   <p class="hint">${esc(r.why)}</p>
   <div class="actions"><button class="btn sm" id="gameHearAns" type="button">▶ Hear it</button>
   <button class="btn sm" id="gameSave" type="button"${phraseSaved?" disabled":""}>${phraseSaved?"Saved ✓":"Save phrase"}</button>
   <button class="btn primary" id="gameNext" type="button">${game.i===5?"Finish":"Next"}</button></div></div>`:""}</div>
 </div>`;
 const hear=$id("gameHear");if(hear)hear.onclick=()=>speak(plainKo(r.say),.9);
 box.querySelectorAll("[data-game]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.game;game.attempts++;
  if(i===r.ans){
   game.answered=i;if(game.attempts===1)game.stars++;
   const xp=game.attempts===1?10:6;game.xp+=awardXP(xp,b,{mode:"game",kind:"recognition",feat:r.casual?"level:casual":"level:polite",correct:true});sfx.good();
   logMiss({type:"game",feat:r.casual?"level:casual":"level:polite",ko:r.opts[r.ans],en:r.en||r.sit},true);
   renderGame();
  }else if(game.attempts===1){
   sfx.bad();b.disabled=true;b.classList.add("wrong");
   $id("gameFb").innerHTML=`<div class="fb bad"><p class="fbh">Not quite — hint:</p><p class="hint">${esc(r.hint||"Think about who you are talking to, and the speech level.")} Try again.</p></div>`;
  }else{
   game.answered=i;game.missed=(game.missed||0)+1;game.xp+=awardXP(2,b,{mode:"game",kind:"recognition",feat:r.casual?"level:casual":"level:polite",correct:false});sfx.bad();
   logMiss({type:"game",feat:r.casual?"level:casual":"level:polite",ko:r.opts[r.ans],en:r.en||r.sit,wrong:r.opts[i],note:r.why},false);
   renderGame();
  }
 });
 const ha=$id("gameHearAns");if(ha)ha.onclick=()=>speak(plainKo(r.opts[r.ans]),.9);
 const sv=$id("gameSave");if(sv)sv.onclick=()=>{
  const ko=r.opts[r.ans];
  if(!saved.some(s=>s.ko===ko)){
   saved.unshift({id:uid(),ko,en:r.en||r.sit,meta:"편의점 game",box:1,due:0});
   persist();renderSaved();paintStats();toast("Phrase saved to Review");
  }
  sv.textContent="Saved ✓";sv.disabled=true;
 };
 const nx=$id("gameNext");if(nx)nx.onclick=()=>{
  game.i++;game.attempts=0;game.answered=null;
  if(game.i>=6){game.done=true;game.xp+=awardXP(10,nx,{mode:"game",kind:"completion",round:true,correct:game.missed===0});touchStreak();sfx.done();
   if(game.stars>=5)confetti()}
  renderGame();
 };
}
function confetti(){
 if(!motionOK())return;
 const c=document.createElement("div");c.className="confetti";
 const cols=["#cd2e3a","#2f6fde","#e8a13a","#7bd88f"];
 for(let i=0;i<24;i++){const d=document.createElement("i");
  d.style.left=Math.random()*100+"vw";d.style.background=cols[i%4];
  d.style.animationDelay=(Math.random()*.25)+"s";c.appendChild(d)}
 document.body.appendChild(c);setTimeout(()=>c.remove(),1500);
}

/* ---------- Recommended session (~3 minutes) ---------- */
let RS=null;const rsComposer=makeComposer();
function rsPlan(){
 const weak=weakFeats(3),focus=weak.slice(0,2).map(w=>w.f.label).join(" · ")||"everyday Korean";
 const m=ensureMeta(),rot=["type","speak","type","listen"][m.sessionCount%4];
 const core=[
  {kind:dueItems().length?"review":"read"},
  {kind:"predict",feat:weak[0]&&weak[0].f.key},
  {kind:"translate"},
  {kind:"listen"},
  {kind:"predict",feat:weak[1]&&weak[1].f.key},
  {kind:"read"},
  {kind:dueItems().length>1?"review":"translate"},
  {kind:rot==="speak"&&SET.speakDenied?"type":rot},
  {kind:"predict",feat:weak[2]&&weak[2].f.key},
  {kind:"translate"},
  {kind:(prog.miss||[]).length?"mistake":"read"},
  {kind:skillScore("listen")<=skillScore("read")?"listen":"read"}
 ];
 let plan=core.slice();
 if(SET.sessionLen===8)plan=core.slice(0,8);
 if(SET.sessionLen===20)plan=core.concat(core.slice(0,8).map(x=>({...x})));
 if(!(prog.hist||[]).length)plan=[{kind:"read"},{kind:"predict",feat:"subj:topic"},{kind:"translate"},{kind:"listen"},
  {kind:"predict",feat:"tense:pres"},{kind:"read"},{kind:"translate"},{kind:"type"},
  {kind:"predict",feat:"level:polite"},{kind:"read"},{kind:"translate"},{kind:"listen"}].slice(0,SET.sessionLen);
 const tally={};(prog.miss||[]).forEach(m=>{if(m.feat&&FEAT[m.feat])tally[m.feat]=(tally[m.feat]||0)+(m.n||1)});
  Object.keys(tally).sort((a,b)=>tally[b]-tally[a]).slice(0,2).forEach((f,i)=>plan[i]={kind:"predict",feat:f});
  return{plan,focus};
}
function startRS(){
 const{plan,focus}=rsPlan();
 RS={plan,i:0,res:[],xp:0,startedAt:Date.now(),focus,requeues:0,cur:null,done:false};
 window.__rsActive=true;
 persistResume();rsMaterialize();renderRS();
}
function resumeRS(){
 const r=prog.resume;
 if(!r||!Array.isArray(r.plan)||!r.plan.length){startRS();return}
 const res=Array.isArray(r.res)?r.res:[];
 let i=Math.max(0,Math.min(r.plan.length,Math.max(r.i||0,Math.min(res.length,r.plan.length))));
 RS={plan:r.plan,i,res,xp:r.xp||0,startedAt:Date.now()-Math.min(Date.now()-(r.startedAt||Date.now()),30*60000),focus:r.focus,requeues:r.requeues||0,cur:null,done:false};
 window.__rsActive=true;
 rsMaterialize();
 if(RS.done){finishRS();return}
 renderRS();
}
function persistResume(){
 if(!RS||RS.done){if(prog.resume)ensureMeta().resumeClearedAt=Date.now();prog.resume=null}
 else prog.resume={plan:RS.plan,i:RS.i,res:RS.res,xp:RS.xp,startedAt:RS.startedAt,updatedAt:Date.now(),focus:RS.focus,requeues:RS.requeues};
 saveProg();
}
function rsMaterialize(){
 if(!RS||RS.i>=RS.plan.length){RS.done=true;RS.cur=null;return}
 const slot=RS.plan[RS.i];let item=null;
 for(let n=0;n<25&&!item;n++){
  try{item=rsMake(slot)}catch(e){item=null}
 }
 if(!item)item=rsMake({kind:"read"});
 item.attempts=0;item.hint=false;item.done=false;item.ok=null;item.disabled=new Set();item.retry=!!slot.retry;
 RS.cur=item;
 if(item.kind==="listen")speak(plainKo(item.ko),.9);
 if(item.kind==="type"&&item.dictation)speak(plainKo(item.ko),.9);
}
function rsMake(slot){
 const kind=slot.kind;
 if(kind==="predict"){
  let q=null;
  if(slot.feat){FORCE_FEAT=slot.feat;try{q=makeQuestion("adaptive")}finally{FORCE_FEAT=null}}
  if(!q)q=makeQuestion("adaptive");
  if(!q)throw new Error("q");
  return{kind,feat:q.feat,q,ko:q.ko,en:q.en,label:FEAT[q.feat]?FEAT[q.feat].label:q.feat};
 }
 if(kind==="translate"){const a=arrangeItem();return{kind,arr:a,ko:a.ko,en:a.en,feat:"tense:"+a.cfg.tense,label:"Translate"}}
 if(kind==="read"||kind==="listen"){
  const q=meaningQ();
  if(kind==="listen"&&!(window.KoreanAudio&&KoreanAudio.has(plainKo(q.ko))))kind="read";
  return{kind,mq:q,ko:q.ko,en:q.en,feat:"skill:"+kind,label:kind==="read"?"Reading":"Listening",gl:tokGlosses(q.cfg)};
 }
 if(kind==="review"){
  const due=dueItems(),pool=due.length?due:saved;
  if(!pool.length)return rsMake({kind:"read"});
  const it=slot.savedId?saved.find(s=>s.id===slot.savedId)||rand(pool):rand(pool);
  return{kind,savedId:it.id,ko:it.ko,en:it.en,label:"Review",revealed:false};
 }
 if(kind==="mistake"){
  const L=(prog.miss||[]).slice().sort((a,b)=>b.n-a.n||a.t-b.t);
  if(!L.length)return rsMake({kind:"read"});
  const e=slot.missK?L.find(x=>x.k===slot.missK)||L[0]:L[0];
  return{kind,missK:e.k,feat:e.feat,ko:e.ko,en:e.en,ans:e.ans||"",label:"Mistake retry",revealed:false,rows:e.rows,note:e.note};
 }
 if(kind==="type"){
  let g=null;for(let i=0;i<30&&!g;i++){const c=genSentence();if(c.ko.split(" ").length<=5)g=c}
  if(!g)g=genSentence();
  rsComposer.reset();
  return{kind,ko:g.ko,en:g.en,feat:"skill:type",label:"Typing",dictation:!!(window.KoreanAudio&&KoreanAudio.has(plainKo(g.ko)))};
 }
 if(kind==="speak"){
  const g=genSentence();
  return{kind,ko:g.ko,en:g.en,feat:"skill:speak",label:"Speaking",stage:"listen",url:null,msg:""};
 }
 return rsMake({kind:"read"});
}
function rsHint(it){
 switch(it.kind){
  case"predict":{const f=FEAT[it.feat];return f?`Think about ${f.label} — ${f.desc}.`:"Look at the word before the gap."}
  case"translate":return `It starts with ${it.arr.words[0]}. Korean puts the verb last.`;
  case"read":case"listen":{const v=it.gl&&it.gl[it.gl.length-1];return v?`The last word ${v.text} means: ${v.gl}.`:"Listen for the verb at the end."}
  case"type":return `It means “${it.en}”.`;
  case"review":case"mistake":return `It starts with ${it.ko.split(" ")[0]}.`;
  default:return "Take your time — say it out loud first.";
 }
}
function rsExplain(it){
 let rows="";
 if(it.kind==="predict"&&it.q.rows)rows=`<dl>${it.q.rows.slice(0,2).map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>`;
 else if(it.gl)rows=glossListHTML(it.gl);
 else if(it.rows)rows=`<dl>${it.rows.slice(0,2).map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>`;
 else if(it.note)rows=`<p class="hint">${esc(it.note)}</p>`;
 return `<p class="rvbig" lang="ko" style="margin:6px 0">${fillBlankHTML(it.ko,it.ans)}</p> <p class="hint">${esc(it.en)}</p>${rows}`;
}
function rsFinish(ok,anchor){
 const it=RS.cur;if(it.done)return;
 it.done=true;it.ok=ok;
 /* record into the same progress/mistakes stores as the old modes */
 if(it.kind==="predict"){recordQuiz(it.feat,ok&&(it.attempts||0)<=1&&!it.hintUsed);noteAnswer(it.q,ok,it.chosen);mqPredict(it.q,ok,it.chosen)}
 else if(it.kind==="translate"){recordQuiz(it.feat,ok);logMiss({type:"arrange",feat:it.feat,ko:it.ko,en:it.en},ok)}
 else if(it.kind==="read"||it.kind==="listen"){recordQuiz(it.feat,ok);logMiss({type:it.kind,feat:it.feat,ko:it.ko,en:it.en,wrong:it.chosen||""},ok)}
 else if(it.kind==="type"){recordQuiz(it.feat,ok);logMiss({type:"type",feat:it.feat,ko:it.ko,en:it.en,wrong:rsComposer.value.trim()},ok)}
 else if(it.kind==="speak"){recordQuiz(it.feat,ok);recordSpeaking("rs:speak",{verdict:ok?"correct":"wrong",target:it.ko,tags:ok?[]:["different"]});logMiss({type:"speak",feat:it.feat,ko:it.ko,en:it.en},ok)}
 else if(it.kind==="review"){const s=saved.find(x=>x.id===it.savedId);if(s)leitnerGrade(s,ok)}
 else if(it.kind==="mistake"){const e=(prog.miss||[]).find(x=>x.k===it.missK);
  if(e)logMiss({type:e.type,feat:e.feat,ko:e.ko,en:e.en},ok)}
 let xp;
 if(it.kind==="review"||it.kind==="mistake")xp=ok?8:2;
 else if(it.kind==="speak")xp=ok?8:2;
 else if(it.retry)xp=ok?5:2;
 else xp=ok?(it.attempts<=1&&!it.hint?10:it.hint&&it.attempts<=1?6:6):2;
 RS.xp+=awardXP(xp,anchor,{mode:"recommended",kind:(it.kind==="type"||it.kind==="speak")?"production":it.kind==="translate"?"builder":"recognition",feat:it.feat,correct:ok});
 RS.res.push({kind:it.kind,ok,label:it.label,ko:it.ko,en:it.en,retry:it.retry});
 if(!ok&&!it.retry&&RS.requeues<4){
  RS.requeues++;
  const slot={...RS.plan[RS.i],retry:true};
  if(it.kind==="review")slot.savedId=it.savedId;
  if(it.kind==="mistake")slot.missK=it.missK;
  RS.plan.splice(Math.min(RS.plan.length,RS.i+3),0,slot);
 }
 sfx[ok?"good":"bad"]();
 persistResume();renderRS();
 announce(ok?"Correct. "+fillBlankText(it.ko,it.ans):"Not quite. "+fillBlankText(it.ko,it.ans));
}
function rsWrong(anchor){
 const it=RS.cur;it.attempts++;
 if(it.attempts===1&&!it.hintShown2){it.hint=true;sfx.bad();renderRS();return}
 rsFinish(false,anchor);
}
function renderRS(){
 const box=$id("ss");if(!box)return;
 $id("practiceHub").hidden=!!(RS&&!RS.done);
 if(!RS){renderHub();return}
 if(RS.done){renderRSSummary(box);return}
 const it=RS.cur,n=RS.plan.length;
 let h=`<div class="rs-head"><span class="rvlab">${RS.i+1} of ${n} · ${esc(it.label)}${it.retry?' <span class="retry-tag">↩ retry</span>':""}</span>
  <div class="meter" role="progressbar" aria-label="Session progress" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${RS.i}"><i style="width:${Math.round(RS.i/n*100)}%"></i></div>
  <button class="btn sm ghost" id="rsEnd" type="button">End</button></div>`;
 h+=`<div class="qcard">`;
 if(it.kind==="predict"){
  const q=it.q;
  h+=`<p class="qprompt">${esc(q.prompt)}</p><div class="qsent" lang="ko">${qSentHTML({...q,answered:it.done?0:null})}</div>
  <div class="translation"><strong>English</strong>${esc(q.en)}</div>
  <div class="opts" role="group" aria-label="Answer choices">${q.choices.map((c,i)=>
   `<button type="button" class="opt${it.done?(c===q.answer?" right":c===it.chosen?" wrong":""):it.disabled.has(i)?" wrong":""}" data-rs="opt" data-i="${i}" lang="ko" ${it.done||it.disabled.has(i)?"disabled":""}><kbd>${i+1}</kbd>${esc(c)}</button>`).join("")}</div>`;
 }else if(it.kind==="translate"){
  const a=it.arr,used=new Set(a.picked);
  h+=`<p class="qprompt">Build the Korean sentence. Tap the words in order — some are extras.</p>
  <div class="translation"><strong>English</strong>${esc(a.en)}</div>
  <div class="qsent" lang="ko">${a.picked.length?a.picked.map(id=>`<span class="token k-N">${esc(a.chips.find(x=>x.id===id).w)}</span>`).join(" "):'<span class="hint">Your sentence appears here.</span>'}</div>
  <div class="opts chips" role="group" aria-label="Words">${a.chips.map(x=>
   `<button type="button" class="opt" data-rs="chip" data-i="${x.id}" lang="ko" ${used.has(x.id)||it.done?"disabled":""}>${esc(x.w)}</button>`).join("")}</div>
  ${it.done?"":`<div class="actions"><button class="btn" data-rs="undo" type="button" ${a.picked.length?"":"disabled"}>Undo</button>
   <button class="btn primary" data-rs="check" type="button" ${a.picked.length?"":"disabled"}>Check</button></div>`}`;
 }else if(it.kind==="read"||it.kind==="listen"){
  if(it.kind==="listen"&&!it.done)h+=`<p class="qprompt">Listen — what does it mean?</p>
   <div class="actions"><button class="btn speak" data-rs="play" type="button">▶ Play</button>
   <button class="btn" data-rs="slow" type="button">Slow</button></div>`;
  else h+=`<p class="qprompt">What does this mean?</p><p class="qsent" lang="ko">${esc(it.ko)}</p>`;
  h+=`<div class="opts" role="group" aria-label="Answer choices">${it.mq.choices.map((c,i)=>
   `<button type="button" class="opt${it.done?(c===it.en?" right":c===it.chosen?" wrong":""):it.disabled.has(i)?" wrong":""}" data-rs="opt" data-i="${i}" ${it.done||it.disabled.has(i)?"disabled":""}><kbd>${i+1}</kbd>${esc(c)}</button>`).join("")}</div>`;
 }else if(it.kind==="review"||it.kind==="mistake"){
  h+=`<p class="qprompt">Say it in Korean, out loud if you can.</p> <p class="rvbig">${esc(it.en)}</p>
  ${it.revealed||it.done?`<div class="rvans"><p class="rvbig" lang="ko">${fillBlankHTML(it.ko,it.ans)}</p></div>
   ${it.done?"":`<div class="actions"><button class="btn" data-rs="grade" data-i="0" type="button">Not yet</button>
   <button class="btn primary" data-rs="grade" data-i="1" type="button">Got it</button></div>`}`
  :`<div class="actions"><button class="btn primary" data-rs="reveal" type="button">Show answer</button></div>`}`;
 }else if(it.kind==="type"){
  h+=`<p class="qprompt">${it.dictation?"Listen and type what you hear.":"Type this in Korean."}</p>
  ${it.dictation?`<div class="actions"><button class="btn speak" data-rs="play" type="button">▶ Play</button><button class="btn" data-rs="slow" type="button">Slow</button></div>`
   :`<p class="rvbig">${esc(it.en)}</p>`}
  <div class="typebox"><div class="typeout" id="rsTypeOut" lang="ko" tabindex="0" aria-label="Your Korean typing">${typeOutHTML(rsComposer)}</div></div>
  ${it.done?"":`<div class="actions" style="justify-content:center"><button class="btn primary" data-rs="check" type="button">Check</button></div>${hangulKeyboardHTML("rsKb")}`}`;
 }else if(it.kind==="speak"){
  h+=`<p class="qprompt">Shadow it: listen, then say it the same way.</p>
  <p class="rvbig" lang="ko">${esc(it.ko)}</p><p class="hint">${esc(it.en)}</p>
  <div class="actions"><button class="btn speak" data-rs="play" type="button">▶ Hear it</button>
  <button class="btn" data-rs="slow" type="button">Slow</button>
  ${it.stage==="listen"&&!it.done?`<button class="btn primary" data-rs="rec" type="button">🎤 Record myself</button>`:""}
  ${it.stage==="recording"?`<button class="btn primary" data-rs="stoprec" type="button">■ Stop</button>`:""}
  ${it.url?`<button class="btn" data-rs="mine" type="button">▶ My recording</button>`:""}</div>
  ${it.msg?`<div class="fb bad"><p>${esc(it.msg)}</p></div>`:""}
  ${(it.stage==="compare"||it.msg)&&!it.done?`<div class="actions"><button class="btn" data-rs="grade" data-i="0" type="button">Not yet</button>
   <button class="btn primary" data-rs="grade" data-i="1" type="button">Sounded close</button></div>`
  :!it.done?`<div class="actions"><button class="btn ghost" data-rs="show" type="button">Skip for now</button></div>`:""}`;
 }
 if(it.hint&&!it.done)h+=`<div class="fb bad"><p class="fbh">Hint</p><p class="hint">${esc(rsHint(it))}</p></div>`;
 if(it.done){
  h+=`<div class="fb${it.ok?"":" bad"}"><p class="fbh">${it.ok?"✓ 맞아요! That's it.":"✗ Not quite — here's the natural way."}</p> ${rsExplain(it)}
   <div class="actions"><button class="btn sm" data-rs="play" type="button">▶ Hear it</button>
   <button class="btn primary" data-rs="next" type="button">${RS.i>=RS.plan.length-1?"See summary":"Next"}</button></div></div>`;
 }else if(it.kind!=="review"&&it.kind!=="mistake"&&it.kind!=="speak"){
  h+=`<div class="actions"><button class="btn ghost" data-rs="hint" type="button">Hint</button>
   <button class="btn ghost" data-rs="show" type="button">Show answer</button></div>`;
 }
 h+=`</div>`;
 box.innerHTML=h;
 wireRS(box,it);
}
function wireRS(box,it){
 const end=$id("rsEnd");if(end)end.onclick=()=>{
  if(RS.res.length>=3){RS.done=true;finishRS()}else{RS=null;window.__rsActive=false;persistResume();renderHub();$id("ss").innerHTML=""}
 };
 box.querySelectorAll("[data-rs]").forEach(b=>b.onclick=()=>{
  const act=b.dataset.rs,i=+b.dataset.i;
  if(act==="play")speak(plainKo(it.ko),.9);
  else if(act==="slow")speak(plainKo(it.ko),.55);
  else if(act==="hint"){it.hint=true;it.hintUsed=true;renderRS()}
  else if(act==="show"){it.attempts=2;rsFinish(false,b)}
  else if(act==="next"){RS.i++;persistResume();
   if(RS.i>=RS.plan.length){RS.done=true;finishRS()}else{rsMaterialize();renderRS()}}
  else if(act==="opt"){
   if(it.kind==="predict"){it.chosen=it.q.choices[i];
    if(it.chosen===it.q.answer){it.attempts++;rsFinish(true,b)}
    else{it.disabled.add(i);rsWrong(b)}}
   else{it.chosen=it.mq.choices[i];
    if(it.chosen===it.en){it.attempts++;rsFinish(true,b)}
    else{it.disabled.add(i);rsWrong(b)}}
  }
  else if(act==="chip"){if(!it.arr.picked.includes(i)){it.arr.picked.push(i);sfx.click();renderRS()}}
  else if(act==="undo"){it.arr.picked.pop();renderRS()}
  else if(act==="check"){
   if(it.kind==="translate"){it.attempts++;
    if(arrangeOK(it.arr))rsFinish(true,b);else rsWrong(b)}
   else if(it.kind==="type"){const typed=rsComposer.value.trim();
    if(!typed){toast("Type something first");return}
    const gv=micGrade(rsComposer,typed,[it.ko]);
    if(gv&&gv.verdict==="close"&&micCloseProtect(rsComposer)){
     sfx.bad();toast("Close — "+(gv.explanation||"the mic may have misheard.")+" Edit it or say it again; that try didn't count.");
     announce("Close. "+(gv.explanation||"")+" Edit it or say it again; that try didn't count.");return}
    it.attempts++;
    if(gv?gv.verdict==="correct":normKo(typed)===normKo(it.ko))rsFinish(true,b);else rsWrong(b)}
  }
  else if(act==="reveal"){it.revealed=true;renderRS()}
  else if(act==="grade"){it.attempts++;rsFinish(i===1,b)}
  else if(act==="rec"){it.stage="recording";it.msg="";renderRS();
   startRecording(url=>{it.url=url;it.stage="compare";renderRS()},
    msg=>{it.msg=msg;it.stage="listen";renderRS()})}
  else if(act==="stoprec")stopRecording();
  else if(act==="mine"){try{new Audio(it.url).play()}catch(e){}}
 });
 wireKeyboard("rsKb",rsComposer,()=>{const o=$id("rsTypeOut");if(o)o.innerHTML=typeOutHTML(rsComposer)});
 const out=$id("rsTypeOut");
 if(out)out.addEventListener("keydown",e=>{
  if(e.key==="Backspace"){e.preventDefault();rsComposer.backspace()}
  else if(e.key===" "){e.preventDefault();rsComposer.space()}
  else if(QWERTY[e.key]){e.preventDefault();rsComposer.input(QWERTY[e.key])}
  else return;
  out.innerHTML=typeOutHTML(rsComposer);
 });
}
function finishRS(){
 if(RS._finished)return;RS._finished=true;
 prog.resume=null;ensureMeta().resumeClearedAt=Date.now();saveProg();
 const m=ensureMeta();m.sessionCount++;touchStreak();
 RS.xp+=awardXP(10,null,{mode:"recommended",kind:"completion",round:true});window.__rsActive=false;
 saveProg();sfx.done();if(window.autoSnap)autoSnap("After session");
 const first=RS.res.filter(r=>!r.retry),acc=first.length?first.filter(r=>r.ok).length/first.length:0;
 if(acc>=.8)confetti();
 renderRS();
}
function renderRSSummary(box){
 const first=RS.res.filter(r=>!r.retry),ok=first.filter(r=>r.ok).length;
 const retries=RS.res.filter(r=>r.retry),missed=RS.res.filter(r=>!r.ok);
 const mins=Math.max(1,Math.round((Date.now()-RS.startedAt)/60000));
 const m=ensureMeta(),lv=levelOf(m.xp);
 box.innerHTML=`<div class="qcard" style="text-align:center">
  <span class="eyebrow">Session done · about ${mins} min</span>
  <p class="rvbig">잘했어요! ${ok}/${first.length} first try</p>
  ${retries.length?`<p class="hint">${retries.filter(r=>r.ok).length}/${retries.length} retries fixed.</p>`:""}
  <div class="summary-stats">
   <div><span class="bignum">+${RS.xp}</span><small>XP earned</small></div>
   <div><span class="bignum">Lv ${lv.level}</span><small>${lv.need-lv.into} XP to next</small></div>
   <div><span class="bignum">${typeof streakDisplay==="function"?streakDisplay(m):m.streak.cur}</span><small>daily streak</small></div>
  </div>
  <div class="meter xp"><i style="width:${Math.round(lv.into/lv.need*100)}%"></i></div>
  ${missed.length?`<p class="hint" style="text-align:left"><b style="color:var(--text)">Watch out for:</b> ${esc([...new Set(missed.map(r=>r.label))].slice(0,2).join(" · "))} — it'll come back next time.</p>
   <ul class="feats" style="text-align:left">${missed.slice(0,4).map(r=>`<li class="feat"><span class="fl"><span lang="ko">${esc(r.ko)}</span><small>${esc(r.en)}</small></span></li>`).join("")}</ul>`
  :`<p class="hint">No mistakes. 정말 잘했어요!</p>`}
  <div class="actions" style="justify-content:center">
   <button class="btn primary" id="rsDone" type="button">Done</button>
   <button class="btn" id="rsAgain" type="button">One more session</button>
   ${(prog.miss||[]).length?`<button class="btn ghost" id="rsMistakes" type="button">Review mistakes (${prog.miss.length})</button>`:""}
  </div></div>`;
 $id("practiceHub").hidden=true;
 $id("rsDone").onclick=()=>{RS=null;showScreen("home")};
 $id("rsAgain").onclick=()=>startRS();
 const mm=$id("rsMistakes");if(mm)mm.onclick=()=>{RS=null;switchTab("mistakes")};
 announce(`Session finished. ${ok} of ${first.length} correct first try.`);
}

/* ---------- practice hub ---------- */
function renderHub(){
 const hub=$id("practiceHub");if(!hub)return;
 if(RS&&!RS.done){hub.hidden=true;return}
 hub.hidden=false;
 const weak=weakFeats(2),focus=weak.map(w=>w.f.label).join(" · ")||"everyday Korean";
 const due=dueItems().length,miss=(prog.miss||[]).length;
 const resume=!!(prog.resume&&Array.isArray(prog.resume.plan)&&prog.resume.plan.length);
 const modes=[
  ["translate","🧩","Translate","Build the Korean for an English sentence"],
  ["listen","🎧","Listen","Hear it first, text hidden until you answer"],
  ["read","📖","Read","Korean only — tap words for help"],
  ["dictation","🎧","Dictation","Daily: type what you hear, ~3 min"],
  ["type","⌨️","Type","Type Korean with the in-app Hangul keyboard"],
  ["speak","🎤","Speak","Shadow a sentence, record, compare"],
  ["review","🃏","Review",due?`${due} saved sentence${due===1?"":"s"} due`:"Saved sentences as flashcards"],
  ["mistakes","↩","Mistakes",miss?`${miss} waiting to be fixed`:"No mistakes waiting — nice"],
  ["game","🏪","편의점 game","Surprise me: six shop moments"],
  ["predict","🎯","Predict","Fill the particle or ending gap"],
  ["fix","🔧","Fix it","Spot the one mistake"],
  ["strengths","📊","Strengths","Topics ranked, strongest first"],
  ["progress","🌱","Progress","Your A2 journey so far"]
 ];
 hub.innerHTML=`
 <div class="card hero-card"><span class="eyebrow">Recommended for you · ${SET.sessionLen===8?"~2":SET.sessionLen===20?"~5":"~3"} min · ${SET.sessionLen} items</span>
  <h2>${resume?"Continue your session":"Today's session"}</h2>
  <p>Focus: ${esc(focus)}. Gentle hints first, explanations after mistakes, and anything you miss comes back later in the session.</p>
  <div class="actions"><button class="btn speak" id="hubStart" type="button">${resume?"Continue":"Start session"}</button>
  ${resume?`<button class="btn ghost" id="hubFresh" type="button">Start fresh</button>`:`<button class="btn ghost" data-mode="predict" type="button">Predict</button>`}</div></div>
 <div class="modegrid">${modes.map(([k,ic,t,d])=>`
  <button type="button" class="modecard" data-mode="${k}"><span class="mic">${ic}</span><h3>${t}</h3><p>${d}</p></button>`).join("")}
 </div>`;
 $id("hubStart").onclick=()=>resume?resumeRS():startRS();
 const fresh=$id("hubFresh");if(fresh)fresh.onclick=()=>{prog.resume=null;ensureMeta().resumeClearedAt=Date.now();saveProg();startRS()};
 hub.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>switchTab(b.dataset.mode));
 if(!RS)$id("ss").innerHTML="";
}

/* ---------- hooks into preserved engine ---------- */
const _update=update;
update=function(msg){const r=_update(msg);afterUpdate();return r};
const _switchTab=switchTab;
switchTab=function(name,focus){
 const _ok=_switchTab(name,focus);if(_ok===false)return false;
 if(name==="session"){if(RS)renderRS();else renderHub()}
 if(name==="type"&&!typeItem)newType();
 if(name==="speak"&&!speakItem)newSpeak();
 if(name==="game")renderGame();
 if(name==="translate")renderChStats();
 return true;
};
const _recordQuiz=recordQuiz;
recordQuiz=function(key,ok){
 _recordQuiz(key,ok);noteAnswerDay();
 if((!window.__rsActive||curTab!=="session")&&!window.__xpSuppress){
  const prod=key==="skill:type"||key==="skill:speak"||(key==="skill:listen"&&typeof ls!=="undefined"&&ls&&ls.mode==="type");
  const mode=window.__xpModeOverride||(key.startsWith("skill:")?key.slice(6):"predict");
  const builder=mode==="translate";
  awardXP(ok?6:2,null,{mode,kind:prod?"production":builder?"builder":"recognition",feat:key,correct:ok});
  sfx[ok?"good":"bad"]()}
};
const _saveCurrent=saveCurrent;
saveCurrent=function(){
 const before=saved.length;_saveCurrent();
 if(saved.length>before){sfx.pop();toast("Saved — it'll come back in Review");paintStats();checkBackupBanner()}
 else if(currentSentenceKo())toast("Already in your saved sentences");
};
const _renderSaved=renderSaved;
renderSaved=function(){
 _renderSaved();
 const q=($id("savedSearch")||{}).value||"";
 if(q.trim()){const needle=q.trim().toLowerCase();
  $id("slist").querySelectorAll(".sitem").forEach(li=>{
   li.style.display=li.textContent.toLowerCase().includes(needle)?"":"none"})}
 paintStats();
};
const _renderSession=renderSession;
renderSession=function(){if(RS)renderRS();else renderHub()};
window.renderRecommended=renderHub;

/* ---------- global click / key handling for new UI ---------- */
document.addEventListener("click",e=>{
 const t=e.target.closest?e.target.closest("button"):null;if(!t)return;
 if(t.id==="chStart"||t.id==="chNew")showScreen("build");
 if(t.dataset.try||t.dataset.sopen!==undefined||t.id==="qOpen"){showScreen("build");goStep("final")}
 if(t.dataset.practice)showScreen("practice");
 if(t.id==="pgFocus"){e.stopPropagation();showScreen("practice");switchTab("session");startRS();return}
 if(curScreen!=="build")return;
 if(t.matches(".chip")&&!t.classList.contains("dis")){
  const slot=t.dataset.slot;
  if(sel[slot]===+t.dataset.i&&(slot==="S"||slot==="O"||slot==="H")){
   setTimeout(()=>{if(stepIdx<stepsFor().length-1){stepIdx++;applySteps()}},motionOK()?190:0);
  }
 }
 if(t.dataset.structure)setTimeout(()=>goStep("S"),motionOK()?190:0);
 if(t.dataset.tok)setTimeout(()=>goStep("final"),30);
 if(t.dataset.goto)setTimeout(()=>goStep(t.dataset.goto==="W"?"W":t.dataset.goto),30);
 if(t.dataset.act==="random")setTimeout(()=>goStep("final"),30);
 if(t.dataset.act==="reset")setTimeout(()=>{stepIdx=0;applySteps()},30);
});
document.addEventListener("keydown",e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openSearch();return}
 const tag=(e.target.tagName||"").toLowerCase();
 if(e.key==="/"&&!e.isComposing&&!e.ctrlKey&&!e.metaKey&&tag!=="input"&&tag!=="textarea"&&tag!=="select"&&!(e.target.closest&&e.target.closest(".typeout"))&&!document.querySelector("dialog[open]")){e.preventDefault();openSearch();return}
 if(e.key==="Escape"&&!$id("searchOverlay").hidden){closeSearch();return}
 if(!$id("searchOverlay").hidden){
  if(e.key==="Tab"){
   e.preventDefault();
   const box=$id("searchOverlay").querySelector(".searchbox");
   const focusables=[...box.querySelectorAll("input,button:not([tabindex='-1'])")].filter(el=>!el.disabled);
   if(focusables.length){
    const idx=focusables.indexOf(document.activeElement);
    const next=e.shiftKey
     ?focusables[idx<=0?focusables.length-1:idx-1]
     :focusables[idx<0||idx===focusables.length-1?0:idx+1];
    next.focus();
   }
   return;
  }
  if(e.key==="ArrowDown"){e.preventDefault();searchSel=Math.min(searchItems.length-1,searchSel+1);paintSearchSel()}
  if(e.key==="ArrowUp"){e.preventDefault();searchSel=Math.max(0,searchSel-1);paintSearchSel()}
  if(e.key==="Enter"&&searchItems.length){e.preventDefault();pickSearch(searchSel)}
  return;
 }
 if((e.key==="e"||e.key==="E")&&curScreen==="build"&&tag!=="input"&&tag!=="textarea"){
  if(SET.english==="blur"){enRevealed=!enRevealed;applyBlur()}
 }
});

/* ---------- wire static controls ---------- */
function wireStatic(){
 buildNav();
 $id("railBtn").onclick=()=>{
  if(window.matchMedia("(max-width:1023px)").matches)return; /* hidden/dead there; never persist */
  SET.rail=!SET.rail;saveSet();applySet();
 };
 $id("searchClose").onclick=()=>closeSearch();
 const skip=$id("skipLink");
 if(skip)skip.addEventListener("click",e=>{
  e.preventDefault();
  const target=document.querySelector(skip.getAttribute("href"));
  if(target)target.focus({preventScroll:true});
 });
 $id("searchBtn").onclick=openSearch;
 $id("themeQuick").onclick=cycleTheme;
 paintSpeedBtn();
 $id("speedBtn").onclick=()=>{const order=[1,0.9,0.75,1.2];const cur=window.__ksbAudioSpeed();SET.audioSpeed=order[(order.indexOf(cur)+1)%order.length];saveSet();paintSpeedBtn();announce("Korean voice speed "+SET.audioSpeed+"×")};
 $id("searchOverlay").addEventListener("click",e=>{if(e.target===$id("searchOverlay"))closeSearch()});
 $id("searchInput").addEventListener("input",e=>renderSearch(e.target.value));
 $id("stepBack").onclick=()=>{if(stepIdx>0){stepIdx--;applySteps()}};
 $id("stepNext").onclick=()=>{
  const steps=stepsFor();
  if(stepIdx>=steps.length-1){showScreen("practice");switchTab("session");startRS()}
  else{stepIdx++;applySteps()}
 };
 $id("stepSkip").onclick=()=>{if(stepIdx<stepsFor().length-1){stepIdx++;applySteps()}};
 $id("gameBtn").onclick=()=>{showScreen("practice");switchTab("game");if(!game)startGame()};
 $id("sayItBtn").onclick=()=>{
  const ko=currentSentenceKo();
  showScreen("practice");switchTab("speak");
  if(ko)newSpeak({ko,en:$id("translation").dataset.en||""});
 };
 $id("practiceThisBtn").onclick=()=>{
  const ko=currentSentenceKo();
  showScreen("practice");switchTab("type");
  if(ko)newType({ko,en:$id("translation").dataset.en||""});
 };
 $id("savedSearch").addEventListener("input",()=>renderSaved());
}

/* =====================================================================
   ANKI-BEGIN deck integration (one-time import of the user's old deck)
   Transplant: copy this whole block into the app-layer IIFE, just before
   its init section, plus the ANKI css block and the ANKI backup-merge
   block in merge(). Everything else is hooks/wrappers — no other edits.
   Storage: additive only, inside prog.meta.anki (ksb_progress), so it
   rides along in backups/snapshots and old backups still import.
   No import button: data ships baked in, below.
   ===================================================================== */

/* ---- DATA (integrator: replace both placeholder arrays with the real
   ~50 words / ~150 sentences from the data lanes; keep this shape) ----
   word:     {id, ko, en, state:"mature"|"rusty"|"new",
              interval?:days, register?:"polite"|"casual"|"formal", note?}
   sentence: {id, ko, en, state, interval?, register?,
              topic?:string, game?:true for 편의점-game-suitable lines}
   state meaning (user answers): mature = seen before, tested only
   occasionally, earns the one-time XP seed; rusty = separate review
   list, never pushed into the top Recommended session; new = fresh. */
const ANKI_WORDS=[{"id": "w-모르다", "ko": "모르다", "en": "to not know", "state": "mature", "interval": 335, "alias": ["몰라요", "don't know", "do not know"]}, {"id": "w-준비하다", "ko": "준비하다", "en": "to prepare", "state": "mature", "interval": 518, "alias": ["준비해요", "get ready"]}, {"id": "w-여행하다", "ko": "여행하다", "en": "to travel", "state": "mature", "interval": 494, "alias": ["여행해요", "trip"]}, {"id": "w-시작하다", "ko": "시작하다", "en": "to start", "state": "mature", "interval": 320, "alias": ["시작해요", "begin"]}, {"id": "w-끝나다", "ko": "끝나다", "en": "to finish / end", "state": "mature", "interval": 493, "alias": ["끝나요", "end", "be over"]}, {"id": "w-기다리다", "ko": "기다리다", "en": "to wait", "state": "mature", "interval": 317, "alias": ["기다려요", "wait for"]}, {"id": "w-이해하다", "ko": "이해하다", "en": "to understand", "state": "mature", "interval": 387, "alias": ["이해해요"]}, {"id": "w-물어보다", "ko": "물어보다", "en": "to ask", "state": "mature", "interval": 400, "alias": ["물어봐요", "ask a question"]}, {"id": "w-추천하다", "ko": "추천하다", "en": "to recommend", "state": "mature", "interval": 339, "alias": ["추천해요", "recommendation"]}, {"id": "w-사용하다", "ko": "사용하다", "en": "to use", "state": "mature", "interval": 256, "alias": ["사용해요"]}, {"id": "w-좋아하다", "ko": "좋아하다", "en": "to like", "state": "mature", "interval": 212, "alias": ["좋아해요", "like"]}, {"id": "w-알다", "ko": "알다", "en": "to know", "state": "mature", "interval": 207, "alias": ["알아요", "know"]}, {"id": "w-기억하다", "ko": "기억하다", "en": "to remember", "state": "mature", "interval": 274, "alias": ["기억해요", "memory"]}, {"id": "w-맞다", "ko": "맞다", "en": "to be correct / right", "state": "mature", "interval": 371, "alias": ["맞아요", "that's right", "correct"]}, {"id": "w-싫다", "ko": "싫다", "en": "to dislike / not want", "state": "mature", "interval": 330, "alias": ["싫어요", "dislike", "don't like"]}, {"id": "w-행복하다", "ko": "행복하다", "en": "happy", "state": "mature", "interval": 419, "alias": ["행복해요", "happiness"]}, {"id": "w-심심하다", "ko": "심심하다", "en": "bored", "state": "mature", "interval": 360, "alias": ["심심해요", "bored"]}, {"id": "w-아프다", "ko": "아프다", "en": "sick / hurting", "state": "mature", "interval": 420, "alias": ["아파요", "hurts", "ill", "pain"]}, {"id": "w-배고프다", "ko": "배고프다", "en": "hungry", "state": "mature", "interval": 224, "alias": ["배고파요", "hungry"]}, {"id": "w-목마르다", "ko": "목마르다", "en": "thirsty", "state": "rusty", "interval": 365, "alias": ["목말라요", "thirsty"]}, {"id": "w-무섭다", "ko": "무섭다", "en": "scary / scared", "state": "mature", "interval": 356, "alias": ["무서워요", "scared", "afraid"]}, {"id": "w-맛없다", "ko": "맛없다", "en": "not tasty / tastes bad", "state": "mature", "interval": 406, "alias": ["맛없어요", "tastes bad"]}, {"id": "w-재미없다", "ko": "재미없다", "en": "boring / not fun", "state": "mature", "interval": 317, "alias": ["재미없어요", "not fun"]}, {"id": "w-필요하다", "ko": "필요하다", "en": "needed / necessary", "state": "mature", "interval": 333, "alias": ["필요해요", "need", "necessary"]}, {"id": "w-한국 드라마", "ko": "한국 드라마", "en": "K-drama / Korean drama", "state": "mature", "interval": 447, "alias": ["K-drama", "Korean drama", "kdrama"]}, {"id": "w-넷플릭스", "ko": "넷플릭스", "en": "Netflix", "state": "mature", "interval": 376, "alias": ["Netflix"]}, {"id": "w-마인크래프트", "ko": "마인크래프트", "en": "Minecraft", "state": "mature", "interval": 441, "alias": ["Minecraft"]}, {"id": "w-디스코드", "ko": "디스코드", "en": "Discord", "state": "mature", "interval": 432, "alias": ["Discord"]}, {"id": "w-노트북", "ko": "노트북", "en": "laptop", "state": "mature", "interval": 374, "alias": ["laptop", "notebook computer"]}, {"id": "w-컴퓨터", "ko": "컴퓨터", "en": "computer", "state": "mature", "interval": 232, "alias": ["computer"]}, {"id": "w-게임", "ko": "게임", "en": "game", "state": "mature", "interval": 144, "alias": ["game", "video game"]}, {"id": "w-유튜브", "ko": "유튜브", "en": "YouTube", "state": "mature", "interval": 219, "alias": ["YouTube", "youtube"]}, {"id": "w-문제", "ko": "문제", "en": "problem / question", "state": "mature", "interval": 390, "alias": ["problem", "question (test)"]}, {"id": "w-계획", "ko": "계획", "en": "plan", "state": "mature", "interval": 284, "alias": ["plan"]}, {"id": "w-감기", "ko": "감기", "en": "a cold (illness)", "state": "mature", "interval": 258, "alias": ["cold (illness)", "flu-like cold"]}, {"id": "w-고기", "ko": "고기", "en": "meat", "state": "mature", "interval": 171, "alias": ["meat"]}, {"id": "w-바다", "ko": "바다", "en": "sea / beach", "state": "mature", "interval": 406, "alias": ["sea", "ocean", "beach"]}, {"id": "w-대학", "ko": "대학", "en": "university", "state": "mature", "interval": 307, "alias": ["university", "college"]}, {"id": "w-교실", "ko": "교실", "en": "classroom", "state": "mature", "interval": 258, "alias": ["classroom"]}, {"id": "w-편의점", "ko": "편의점", "en": "convenience store", "state": "mature", "interval": 231, "alias": ["convenience store"]}, {"id": "w-가게", "ko": "가게", "en": "shop / store", "state": "mature", "interval": 167, "alias": ["shop", "store"]}, {"id": "w-사람", "ko": "사람", "en": "person", "state": "mature", "interval": 310, "alias": ["person", "people"]}, {"id": "w-간호사", "ko": "간호사", "en": "nurse", "state": "mature", "interval": 341, "alias": ["nurse"]}, {"id": "w-경찰", "ko": "경찰", "en": "police officer / the police", "state": "mature", "interval": 210, "alias": ["police", "police officer"]}, {"id": "w-생일", "ko": "생일", "en": "birthday", "state": "mature", "interval": 510, "alias": ["birthday"]}, {"id": "w-처음", "ko": "처음", "en": "first time", "state": "mature", "interval": 125, "alias": ["first time", "first"]}, {"id": "w-진짜", "ko": "진짜", "en": "really", "state": "mature", "interval": 438, "alias": ["really", "truly"]}, {"id": "w-먼저", "ko": "먼저", "en": "first / before others", "state": "mature", "interval": 281, "alias": ["first", "before"]}, {"id": "w-다시", "ko": "다시", "en": "again", "state": "mature", "interval": 247, "alias": ["again"]}, {"id": "w-아직", "ko": "아직", "en": "still / yet", "state": "mature", "interval": 160, "alias": ["still", "yet", "not yet"]}, {"id": "w-경험", "ko": "경험", "en": "experience", "state": "rusty", "interval": 54}, {"id": "w-문장", "ko": "문장", "en": "sentence", "state": "rusty", "interval": 69}, {"id": "w-문법", "ko": "문법", "en": "grammar", "state": "rusty", "interval": 146}, {"id": "w-계정", "ko": "계정", "en": "account", "state": "rusty", "interval": 77}, {"id": "w-발음", "ko": "발음", "en": "pronunciation", "state": "rusty", "interval": 65}, {"id": "w-경우", "ko": "경우", "en": "case / situation", "state": "rusty", "interval": 84}, {"id": "w-경기", "ko": "경기", "en": "match / game (sport)", "state": "rusty", "interval": 83}, {"id": "w-졸리다", "ko": "졸리다", "en": "sleepy", "state": "rusty", "interval": 190}, {"id": "w-닫다", "ko": "닫다", "en": "to close", "state": "rusty", "interval": 137}, {"id": "w-답변", "ko": "답변", "en": "answer / reply", "state": "rusty", "interval": 121}, {"id": "w-기회", "ko": "기회", "en": "chance / opportunity", "state": "rusty", "interval": 87}, {"id": "w-목적", "ko": "목적", "en": "purpose", "state": "rusty", "interval": 75}, {"id": "w-기온", "ko": "기온", "en": "temperature (weather)", "state": "rusty", "interval": 93}, {"id": "w-잊다", "ko": "잊다", "en": "to forget", "state": "rusty", "interval": 303}, {"id": "w-영상", "ko": "영상", "en": "video", "state": "rusty", "interval": 130}, {"id": "w-의미", "ko": "의미", "en": "meaning", "state": "rusty", "interval": 190}, {"id": "w-실수", "ko": "실수", "en": "mistake", "state": "rusty", "interval": 162}, {"id": "w-잘생기다", "ko": "잘생기다", "en": "handsome / good-looking", "state": "rusty", "interval": 186}, {"id": "w-틀리다", "ko": "틀리다", "en": "to be wrong / incorrect", "state": "rusty", "interval": 252}, {"id": "w-경제", "ko": "경제", "en": "economy", "state": "rusty", "interval": 126}, {"id": "w-넣다", "ko": "넣다", "en": "to put in", "state": "rusty", "interval": 70}, {"id": "w-굉장히", "ko": "굉장히", "en": "extremely / very", "state": "rusty", "interval": 104}, {"id": "w-가위", "ko": "가위", "en": "scissors", "state": "rusty", "interval": 116}, {"id": "w-각", "ko": "각", "en": "each", "state": "rusty", "interval": 77}, {"id": "w-간단하다", "ko": "간단하다", "en": "simple", "state": "rusty", "interval": 81}, {"id": "w-감동", "ko": "감동", "en": "being moved / touched (emotionally)", "state": "rusty", "interval": 49}, {"id": "w-결과", "ko": "결과", "en": "result", "state": "rusty", "interval": 70}, {"id": "w-고모", "ko": "고모", "en": "paternal aunt (father's sister)", "state": "rusty", "interval": 113}, {"id": "w-고추", "ko": "고추", "en": "chilli pepper", "state": "rusty", "interval": 96}, {"id": "w-막", "ko": "막", "en": "just now / just about to", "state": "rusty", "interval": 170}, {"id": "w-금연", "ko": "금연", "en": "no smoking", "state": "rusty", "interval": 87}, {"id": "w-절대", "ko": "절대", "en": "never / absolutely", "state": "rusty", "interval": 345}, {"id": "w-목표", "ko": "목표", "en": "goal", "state": "rusty", "interval": 135}, {"id": "w-자신감", "ko": "자신감", "en": "confidence", "state": "rusty", "interval": 213}, {"id": "w-설정", "ko": "설정", "en": "settings", "state": "rusty", "interval": 191}, {"id": "w-것", "ko": "것", "en": "thing", "state": "rusty", "interval": 257}, {"id": "w-저희", "ko": "저희", "en": "we (humble)", "state": "rusty", "interval": 213}, {"id": "w-정도", "ko": "정도", "en": "degree / extent / about", "state": "rusty", "interval": 114}, {"id": "w-딱", "ko": "딱", "en": "exactly / just right", "state": "rusty", "interval": 87}, {"id": "w-상황", "ko": "상황", "en": "situation", "state": "rusty", "interval": 72}, {"id": "w-모습", "ko": "모습", "en": "appearance / look", "state": "rusty", "interval": 103}, {"id": "w-사고", "ko": "사고", "en": "accident", "state": "rusty", "interval": 181}, {"id": "w-결정", "ko": "결정", "en": "decision", "state": "rusty", "interval": 32}, {"id": "w-개인", "ko": "개인", "en": "individual / personal", "state": "rusty", "interval": 69}, {"id": "w-거울", "ko": "거울", "en": "mirror", "state": "rusty", "interval": 53}, {"id": "w-공휴일", "ko": "공휴일", "en": "public holiday", "state": "rusty", "interval": 97}, {"id": "w-과거", "ko": "과거", "en": "past", "state": "rusty", "interval": 48}, {"id": "w-과학", "ko": "과학", "en": "science", "state": "rusty", "interval": 79}, {"id": "w-관계", "ko": "관계", "en": "relationship", "state": "rusty", "interval": 55}, {"id": "w-국내", "ko": "국내", "en": "domestic / within the country", "state": "rusty", "interval": 75}, {"id": "w-국수", "ko": "국수", "en": "noodles", "state": "rusty", "interval": 156}, {"id": "w-규칙", "ko": "규칙", "en": "rule", "state": "rusty", "interval": 109}, {"id": "w-기침", "ko": "기침", "en": "cough", "state": "rusty", "interval": 52}, {"id": "w-긴장되다", "ko": "긴장되다", "en": "to get nervous", "state": "rusty", "interval": 44}, {"id": "w-편도", "ko": "편도", "en": "one-way (ticket)", "state": "rusty", "interval": 115}, {"id": "w-신호등", "ko": "신호등", "en": "traffic light", "state": "rusty", "interval": 128}, {"id": "w-기사님", "ko": "기사님", "en": "driver (polite address)", "state": "rusty", "interval": 28}, {"id": "w-맞은편", "ko": "맞은편", "en": "opposite side / across from", "state": "rusty", "interval": 20}, {"id": "w-글쎄요", "ko": "글쎄요", "en": "well… / I'm not sure", "state": "rusty", "interval": 10}];
const ANKI_SENTENCES=[{"id": "anki-s001", "ko": "따뜻한 걸로 주세요.", "en": "A hot one, please.", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2", "game": true, "sit": "Ask for a hot one.", "wrongs": ["아이스로 주세요.", "따뜻한 거 맛있어요.", "따뜻한 거 어디예요?"]}, {"id": "anki-s002", "ko": "리필 되나요?", "en": "Can I get a refill?", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2", "game": true, "sit": "Ask if you can get a refill.", "wrongs": ["리필 맛있어요?", "리필 어디예요?", "리필 필요 없어요."]}, {"id": "anki-s003", "ko": "아이스로 주세요.", "en": "Iced, please.", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2", "game": true, "sit": "Ask for it iced.", "wrongs": ["따뜻하게 주세요.", "아이스 맛있어요.", "아이스 어디예요?"]}, {"id": "anki-s004", "ko": "여기 앉아도 돼요?", "en": "Can I sit here?", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2", "game": true, "sit": "Ask if you may sit here.", "wrongs": ["여기 앉으면 안 돼요?", "여기 맛있어요?", "여기 어디예요?"]}, {"id": "anki-s005", "ko": "여기 자리 있어요?", "en": "Is this seat free?", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2", "game": true, "sit": "Ask if this seat is free.", "wrongs": ["여기 자리 없어요.", "자리 맛있어요?", "자리 얼마예요?"]}, {"id": "anki-s006", "ko": "와이파이 비밀번호가 뭐예요?", "en": "What's the Wi-Fi password?", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2", "game": true, "sit": "Ask for the Wi-Fi password.", "wrongs": ["와이파이 비밀번호 어디예요?", "와이파이 비밀번호 맛있어요?", "와이파이 비밀번호 필요 없어요."]}, {"id": "anki-s007", "ko": "와이파이 있어요?", "en": "Is there Wi-Fi?", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2", "game": true, "sit": "Ask if there is Wi-Fi.", "wrongs": ["와이파이 맛있어요?", "와이파이 얼마예요?", "와이파이 없어요."]}, {"id": "anki-s008", "ko": "창가 자리 있어요?", "en": "Do you have a window seat?", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2", "game": true, "sit": "Ask if they have a window seat.", "wrongs": ["창가 자리 없어요.", "창가 맛있어요?", "창가 자리 얼마예요?"]}, {"id": "anki-s009", "ko": "커피는 하루에 딱 두 잔만 마실 거예요.", "en": "I'll drink exactly two cups of coffee a day.", "state": "mature", "register": "polite", "topic": "cafe", "level": "A2"}, {"id": "anki-s010", "ko": "다시 말해 주세요.", "en": "Please say it again.", "state": "mature", "register": "polite", "topic": "conversation", "level": "A2"}, {"id": "anki-s011", "ko": "설명해 주세요.", "en": "Please explain it.", "state": "mature", "register": "polite", "topic": "conversation", "level": "A2"}, {"id": "anki-s012", "ko": "아 참, 깜빡했어요.", "en": "Oh, I forgot.", "state": "mature", "register": "polite", "topic": "conversation", "level": "A2"}, {"id": "anki-s013", "ko": "이게 가장 중요해요.", "en": "This is the most important thing.", "state": "mature", "register": "polite", "topic": "conversation", "level": "A2"}, {"id": "anki-s014", "ko": "저도 그렇게 생각해요.", "en": "I think so too.", "state": "mature", "register": "polite", "topic": "conversation", "level": "A2"}, {"id": "anki-s015", "ko": "조금만 기다려 주세요.", "en": "Please wait just a moment.", "state": "mature", "register": "polite", "topic": "conversation", "level": "A2", "game": true, "sit": "Ask them to wait just a moment.", "wrongs": ["오래 기다려 주세요.", "조금만 가 주세요.", "기다릴 필요 없어요."]}, {"id": "anki-s016", "ko": "죄송한데, 다시 한 번 말씀해 주시겠어요?", "en": "Sorry, could you say that one more time?", "state": "mature", "register": "polite", "topic": "conversation", "level": "A2"}, {"id": "anki-s017", "ko": "천천히 말해 주세요.", "en": "Please speak slowly.", "state": "mature", "register": "polite", "topic": "conversation", "level": "A2"}, {"id": "anki-s018", "ko": "상황이 이렇게 되었네요.", "en": "So this is how things turned out.", "state": "mature", "register": "polite", "topic": "conversation", "level": "B1-stretch"}, {"id": "anki-s019", "ko": "경찰을 불러 주세요.", "en": "Please call the police.", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2"}, {"id": "anki-s020", "ko": "그냥 집에서 쉬고 싶어요.", "en": "I just want to rest at home.", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2"}, {"id": "anki-s021", "ko": "문제가 있어요.", "en": "There is a problem.", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2"}, {"id": "anki-s022", "ko": "생각보다 오래 걸렸어요.", "en": "It took longer than I thought.", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2"}, {"id": "anki-s023", "ko": "오늘은 조금 바빠요.", "en": "I'm a little busy today.", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2"}, {"id": "anki-s024", "ko": "오늘은 좀 피곤해서 일찍 자야겠어요.", "en": "I'm a bit tired today, so I should go to bed early.", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2"}, {"id": "anki-s025", "ko": "저는 산책을 좋아해요.", "en": "I like going for walks.", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2"}, {"id": "anki-s026", "ko": "지갑이 없어요.", "en": "I don't have my wallet.", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2"}, {"id": "anki-s027", "ko": "화장실 좀 써도 돼요?", "en": "Can I use the bathroom?", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2", "game": true, "sit": "Ask if you can use the bathroom.", "wrongs": ["화장실 좀 맛있어요?", "화장실 어디예요?", "화장실 쓰면 안 돼요?"]}, {"id": "anki-s028", "ko": "화장실이 어디 있어요?", "en": "Where is the bathroom?", "state": "mature", "register": "polite", "topic": "daily-life", "level": "A2", "game": true, "sit": "Ask where the bathroom is.", "wrongs": ["화장실이 얼마예요?", "화장실이 뭐예요?", "화장실이 맛있어요?"]}, {"id": "anki-s029", "ko": "너무 창피한 날이었다.", "en": "It was such an embarrassing day.", "state": "mature", "register": "written-diary", "topic": "diary", "level": "A2"}, {"id": "anki-s030", "ko": "정말 아쉬웠다.", "en": "It was such a shame.", "state": "mature", "register": "written-diary", "topic": "diary", "level": "A2"}, {"id": "anki-s031", "ko": "그곳으로 가는 중에 우리는 벚꽃 나무 밑에서 사진을 찍었다.", "en": "On the way there, we took a photo under the cherry blossom trees.", "state": "mature", "register": "written-diary", "topic": "diary", "level": "B1-stretch"}, {"id": "anki-s032", "ko": "그래서 나는 기대를 많이 했다.", "en": "So I was really looking forward to it.", "state": "mature", "register": "written-diary", "topic": "diary", "level": "B1-stretch"}, {"id": "anki-s033", "ko": "그래서 추석 기분을 더 느낄 수 있었다.", "en": "So I could really feel the Chuseok spirit.", "state": "mature", "register": "written-diary", "topic": "diary", "level": "B1-stretch"}, {"id": "anki-s034", "ko": "계단으로 올라가세요.", "en": "Go up the stairs.", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s035", "ko": "길을 몰라요.", "en": "I don't know the way.", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s036", "ko": "길을 잃었어요.", "en": "I'm lost.", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s037", "ko": "여기까지 어떻게 가요?", "en": "How do I get there?", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s038", "ko": "오른쪽으로 도세요.", "en": "Turn right.", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s039", "ko": "왼쪽으로 도세요.", "en": "Turn left.", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s040", "ko": "이 방향이 맞아요?", "en": "Is this the right direction?", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s041", "ko": "지도 좀 보여 주세요.", "en": "Please show me the map.", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s042", "ko": "편의점을 지나서 오른쪽에 있어요.", "en": "It's on the right, past the convenience store.", "state": "mature", "register": "polite", "topic": "directions", "level": "A2"}, {"id": "anki-s043", "ko": "저는 가족들이랑 다 같이 모여서 여행 가기로 했어요.", "en": "My whole family is getting together, and we decided to go on a trip.", "state": "mature", "register": "polite", "topic": "family", "level": "B1-stretch"}, {"id": "anki-s044", "ko": "그거 때문에 너무 힘들어요.", "en": "Because of that, it's really tough.", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s045", "ko": "그거 진짜 재미있었어요.", "en": "That was really fun.", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s046", "ko": "그때는 좀 긴장했어요.", "en": "I was a bit nervous then.", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s047", "ko": "오늘 기분이 좋아요.", "en": "I feel good today.", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s048", "ko": "오늘 너무 피곤해서 쉬고 있어요.", "en": "I'm resting because I'm so tired today.", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s049", "ko": "저도 그게 가장 걱정이었어요.", "en": "That's what worried me the most.", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s050", "ko": "지금 너무 피곤해서 아무것도 하고 싶지 않아요.", "en": "I'm so tired right now I don't want to do anything.", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s051", "ko": "진짜 재미있어요!", "en": "It's really fun!", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s052", "ko": "할 일이 없어서 좀 심심해요.", "en": "I'm a bit bored because I have nothing to do.", "state": "mature", "register": "polite", "topic": "feelings", "level": "A2"}, {"id": "anki-s053", "ko": "막 도착해서 정신이 없어요.", "en": "I just arrived, so I'm a bit frazzled.", "state": "mature", "register": "polite", "topic": "feelings", "level": "B1-stretch"}, {"id": "anki-s054", "ko": "너무 맛있어요!", "en": "It's so delicious!", "state": "mature", "register": "polite", "topic": "food", "level": "A2"}, {"id": "anki-s055", "ko": "배고파 죽겠어요.", "en": "I'm starving.", "state": "mature", "register": "polite", "topic": "food", "level": "A2"}, {"id": "anki-s056", "ko": "오늘 너무 배고파서 밥 먹으러 갈까요?", "en": "I'm really hungry today — shall we go eat?", "state": "mature", "register": "polite", "topic": "food", "level": "A2"}, {"id": "anki-s057", "ko": "잘 먹었습니다.", "en": "Thanks for the meal (said after eating).", "state": "mature", "register": "formal", "topic": "food", "level": "A2"}, {"id": "anki-s058", "ko": "지금 너무 배고파요.", "en": "I'm really hungry right now.", "state": "mature", "register": "polite", "topic": "food", "level": "A2"}, {"id": "anki-s059", "ko": "지금 목이 너무 말라서 아무거나 다 좋아요.", "en": "I'm so thirsty right now that anything is fine.", "state": "mature", "register": "polite", "topic": "food", "level": "A2"}, {"id": "anki-s060", "ko": "포장해 주세요.", "en": "To go, please.", "state": "mature", "register": "polite", "topic": "food", "level": "A2", "game": true, "sit": "Ask for it to go.", "wrongs": ["여기서 먹을게요.", "포장 맛있어요.", "포장 어디예요?"]}, {"id": "anki-s061", "ko": "감기약 주세요.", "en": "Cold medicine, please.", "state": "mature", "register": "polite", "topic": "health", "level": "A2", "game": true, "sit": "Ask for cold medicine.", "wrongs": ["두통약 주세요.", "감기약 맛있어요.", "감기약 어디예요?"]}, {"id": "anki-s062", "ko": "두통약 있어요?", "en": "Do you have headache medicine?", "state": "mature", "register": "polite", "topic": "health", "level": "A2", "game": true, "sit": "Ask if they have headache medicine.", "wrongs": ["감기약 있어요?", "두통약 얼마예요?", "두통이 맛있어요?"]}, {"id": "anki-s063", "ko": "물이 없어서 너무 목말라요.", "en": "I'm so thirsty because there's no water.", "state": "mature", "register": "polite", "topic": "health", "level": "A2"}, {"id": "anki-s064", "ko": "알레르기 있어요.", "en": "I have an allergy.", "state": "mature", "register": "polite", "topic": "health", "level": "A2", "game": true, "sit": "Tell them you have an allergy.", "wrongs": ["알레르기 주세요.", "알레르기 맛있어요.", "알레르기 없어요."]}, {"id": "anki-s065", "ko": "처방전 필요해요?", "en": "Do I need a prescription?", "state": "mature", "register": "polite", "topic": "health", "level": "A2"}, {"id": "anki-s066", "ko": "내가 청소할게요. 좀 쉬세요.", "en": "I'll clean up. You rest a bit.", "state": "mature", "register": "polite", "topic": "home", "level": "A2"}, {"id": "anki-s067", "ko": "자기 전에 이를 닦아요.", "en": "I brush my teeth before bed.", "state": "mature", "register": "polite", "topic": "home", "level": "A2"}, {"id": "anki-s068", "ko": "집에 와서 샤워하고 일곱 시에 저녁을 먹어요.", "en": "I come home, shower, and eat dinner at seven.", "state": "mature", "register": "polite", "topic": "home", "level": "A2"}, {"id": "anki-s069", "ko": "방 있어요?", "en": "Do you have a room available?", "state": "mature", "register": "polite", "topic": "hotel", "level": "A2", "game": true, "sit": "Ask if a room is available.", "wrongs": ["방이 맛있어요?", "방이 얼마예요?", "방이 없어요."]}, {"id": "anki-s070", "ko": "조식 포함이에요?", "en": "Is breakfast included?", "state": "mature", "register": "polite", "topic": "hotel", "level": "A2", "game": true, "sit": "Ask if breakfast is included.", "wrongs": ["조식 맛있어요?", "조식 어디예요?", "조식 필요 없어요."]}, {"id": "anki-s071", "ko": "짐 맡길 수 있어요?", "en": "Can I leave my luggage here?", "state": "mature", "register": "polite", "topic": "hotel", "level": "A2", "game": true, "sit": "Ask if you can leave your luggage here.", "wrongs": ["짐 맛있어요?", "짐 어디예요?", "짐 필요 없어요."]}, {"id": "anki-s072", "ko": "체크아웃 몇 시예요?", "en": "What time is check-out?", "state": "mature", "register": "polite", "topic": "hotel", "level": "A2", "game": true, "sit": "Ask what time check-out is.", "wrongs": ["체크인 몇 시예요?", "체크아웃 어디예요?", "체크아웃 맛있어요?"]}, {"id": "anki-s073", "ko": "체크인 몇 시예요?", "en": "What time is check-in?", "state": "mature", "register": "polite", "topic": "hotel", "level": "A2", "game": true, "sit": "Ask what time check-in is.", "wrongs": ["체크아웃 몇 시예요?", "체크인 어디예요?", "체크인 맛있어요?"]}, {"id": "anki-s074", "ko": "내일 시험 때문에 오늘은 바빠요.", "en": "I'm busy today because of an exam tomorrow.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s075", "ko": "아직 한국어를 잘 못해요.", "en": "I still can't speak Korean well.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s076", "ko": "이 단어 뜻을 몰라요.", "en": "I don't know what this word means.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s077", "ko": "이게 훨씬 자연스러워요.", "en": "This sounds much more natural.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s078", "ko": "저는 한국어를 매일 공부해요.", "en": "I study Korean every day.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s079", "ko": "저는 한국어를 배워요.", "en": "I'm learning Korean.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s080", "ko": "한국어 공부가 진짜 재미있어요.", "en": "Studying Korean is really fun.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s081", "ko": "한국어 문법은 조금 어려워요.", "en": "Korean grammar is a little difficult.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s082", "ko": "한국어를 조금 할 수 있어요.", "en": "I can speak a little Korean.", "state": "mature", "register": "polite", "topic": "learning", "level": "A2"}, {"id": "anki-s083", "ko": "계속 공부하면 가능해요.", "en": "If you keep studying, it's possible.", "state": "mature", "register": "polite", "topic": "learning", "level": "B1-stretch"}, {"id": "anki-s084", "ko": "이 문법은 생각보다 쉬운 것 같아요.", "en": "This grammar seems easier than I thought.", "state": "mature", "register": "polite", "topic": "learning", "level": "B1-stretch"}, {"id": "anki-s085", "ko": "저는 한국에 온 지 얼마 안 됐으니까 당연히 한국말을 잘 못해요.", "en": "I haven't been in Korea long, so of course I don't speak Korean well yet.", "state": "mature", "register": "polite", "topic": "learning", "level": "B1-stretch"}, {"id": "anki-s086", "ko": "처음에는 어려워도 계속하면 괜찮아요.", "en": "Even if it's hard at first, it'll be okay if you keep going.", "state": "mature", "register": "polite", "topic": "learning", "level": "B1-stretch"}, {"id": "anki-s087", "ko": "한국 노래나 영화로 공부하면 재미있을 거예요.", "en": "Studying with Korean songs or movies would be fun.", "state": "mature", "register": "polite", "topic": "learning", "level": "B1-stretch"}, {"id": "anki-s088", "ko": "한국어 수업이 끝난 다음에 친구와 탁구를 쳤어요.", "en": "After Korean class, I played table tennis with a friend.", "state": "mature", "register": "polite", "topic": "learning", "level": "B1-stretch"}, {"id": "anki-s089", "ko": "이 노래를 진짜 좋아해서 매일 들어요.", "en": "I really like this song, so I listen to it every day.", "state": "mature", "register": "polite", "topic": "personal", "level": "A2"}, {"id": "anki-s090", "ko": "이 영화는 진짜 무서워서 혼자 못 봐요.", "en": "This movie is so scary I can't watch it alone.", "state": "mature", "register": "polite", "topic": "personal", "level": "A2"}, {"id": "anki-s091", "ko": "이 영화는 진짜 재미있어요.", "en": "This movie is really good.", "state": "mature", "register": "polite", "topic": "personal", "level": "A2"}, {"id": "anki-s092", "ko": "이건 제 취향이 아니에요.", "en": "This isn't really to my taste.", "state": "mature", "register": "polite", "topic": "personal", "level": "A2"}, {"id": "anki-s093", "ko": "저는 게임을 하고 유튜브를 봐요.", "en": "I play games and watch YouTube.", "state": "mature", "register": "polite", "topic": "personal", "level": "A2"}, {"id": "anki-s094", "ko": "저는 음악을 자주 들어요.", "en": "I listen to music often.", "state": "mature", "register": "polite", "topic": "personal", "level": "A2"}, {"id": "anki-s095", "ko": "저는 한국 드라마를 봐요.", "en": "I watch Korean dramas.", "state": "mature", "register": "polite", "topic": "personal", "level": "A2"}, {"id": "anki-s096", "ko": "열 시까지는 못 가요.", "en": "I can't get there by ten.", "state": "mature", "register": "polite", "topic": "plans", "level": "A2"}, {"id": "anki-s097", "ko": "오늘 저녁에 시간 있어요?", "en": "Are you free this evening?", "state": "mature", "register": "polite", "topic": "plans", "level": "A2"}, {"id": "anki-s098", "ko": "다음 주가 설날인데 무슨 계획 있어요?", "en": "Next week is Lunar New Year — do you have any plans?", "state": "mature", "register": "polite", "topic": "plans", "level": "B1-stretch"}, {"id": "anki-s099", "ko": "물 좀 주세요.", "en": "Water, please.", "state": "mature", "register": "polite", "topic": "restaurant", "level": "A2", "game": true, "sit": "Ask for some water.", "wrongs": ["물 좀 맛있어요.", "물 어디예요?", "물 필요 없어요."]}, {"id": "anki-s100", "ko": "숟가락 주세요.", "en": "A spoon, please.", "state": "mature", "register": "polite", "topic": "restaurant", "level": "A2", "game": true, "sit": "Ask for a spoon.", "wrongs": ["젓가락 주세요.", "숟가락 맛있어요.", "숟가락 어디예요?"]}, {"id": "anki-s101", "ko": "안 맵게 해 주세요.", "en": "Please make it not spicy.", "state": "mature", "register": "polite", "topic": "restaurant", "level": "A2", "game": true, "sit": "Ask them to make it not spicy.", "wrongs": ["맵게 해 주세요.", "안 매워요.", "매운 거 주세요."]}, {"id": "anki-s102", "ko": "여기서 먹을 거예요.", "en": "I'll eat here.", "state": "mature", "register": "polite", "topic": "restaurant", "level": "A2", "game": true, "sit": "Say you'll eat here.", "wrongs": ["포장해 주세요.", "여기서 안 먹을 거예요.", "여기서 맛있어요."]}, {"id": "anki-s103", "ko": "젓가락 주세요.", "en": "Chopsticks, please.", "state": "mature", "register": "polite", "topic": "restaurant", "level": "A2", "game": true, "sit": "Ask for chopsticks.", "wrongs": ["숟가락 주세요.", "젓가락 맛있어요.", "젓가락 어디예요?"]}, {"id": "anki-s104", "ko": "다른 사이즈 있어요?", "en": "Do you have this in another size?", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Ask if they have another size.", "wrongs": ["다른 색깔 있어요?", "사이즈가 맛있어요?", "사이즈 필요 없어요."]}, {"id": "anki-s105", "ko": "옷을 사러 동대문시장에 가요.", "en": "I'm going to Dongdaemun Market to buy clothes.", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2"}, {"id": "anki-s106", "ko": "이거 다른 색깔 있어요?", "en": "Do you have this in another color?", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Ask if they have this in another color.", "wrongs": ["이거 다른 사이즈 있어요?", "색깔이 맛있어요?", "색깔 필요 없어요."]}, {"id": "anki-s107", "ko": "이거 살게요.", "en": "I'll buy this one.", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Say you'll buy this one.", "wrongs": ["이거 안 살게요.", "이거 맛있어요.", "이거 어디예요?"]}, {"id": "anki-s108", "ko": "이거 어떻게 쓰는 거예요?", "en": "How do you use this?", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Ask how to use this.", "wrongs": ["이거 얼마예요?", "이거 어디예요?", "이거 맛있어요?"]}, {"id": "anki-s109", "ko": "이거 얼마예요?", "en": "How much is this?", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Ask how much this is.", "wrongs": ["이거 어디예요?", "이거 뭐예요?", "이거 맛있어요?"]}, {"id": "anki-s110", "ko": "좀 깎아 주세요.", "en": "Could you give me a discount?", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Ask for a discount.", "wrongs": ["좀 비싸게 해 주세요.", "가격을 올려 주세요.", "할인 필요 없어요."]}, {"id": "anki-s111", "ko": "추천해 주세요.", "en": "Please recommend something.", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Ask them to recommend something.", "wrongs": ["설명해 주세요.", "추천 맛있어요.", "추천 필요 없어요."]}, {"id": "anki-s112", "ko": "충전기 있어요?", "en": "Do you have a charger?", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Ask if they have a charger.", "wrongs": ["충전기 맛있어요?", "충전기 얼마예요?", "충전기 없어요."]}, {"id": "anki-s113", "ko": "카드 돼요?", "en": "Do you take cards?", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2", "game": true, "sit": "Ask if you can pay by card.", "wrongs": ["현금 돼요?", "카드 주세요.", "카드 맛있어요?"]}, {"id": "anki-s114", "ko": "필요 없어요.", "en": "I don't need it.", "state": "mature", "register": "polite", "topic": "shopping", "level": "A2"}, {"id": "anki-s115", "ko": "내일 또 만나요!", "en": "Let's meet again tomorrow!", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s116", "ko": "다음에 또 봬요.", "en": "See you again next time.", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s117", "ko": "도와주셔서 감사합니다.", "en": "Thank you for helping me.", "state": "mature", "register": "formal", "topic": "social", "level": "A2"}, {"id": "anki-s118", "ko": "약속을 지켜 줘서 고마워.", "en": "Thanks for keeping your promise.", "state": "mature", "register": "casual", "topic": "social", "level": "A2"}, {"id": "anki-s119", "ko": "어디에 가요?", "en": "Where are you going?", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s120", "ko": "여기요, 도와주세요.", "en": "Excuse me, please help me.", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s121", "ko": "오늘 뭐 해요?", "en": "What are you doing today?", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s122", "ko": "죄송합니다, 잠시 실례합니다.", "en": "Sorry, excuse me for a moment.", "state": "mature", "register": "formal", "topic": "social", "level": "A2"}, {"id": "anki-s123", "ko": "지금 뭐 해요?", "en": "What are you doing now?", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s124", "ko": "지금 통화 괜찮아요?", "en": "Is now a good time to talk?", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s125", "ko": "축하해요! 진짜 잘했어요.", "en": "Congratulations! You did really well.", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s126", "ko": "친구들과 식사하고 나서 노래방에도 갔어요.", "en": "After eating with my friends, we went to a karaoke place too.", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s127", "ko": "친구하고 같이 공원에 가요.", "en": "I'm going to the park with a friend.", "state": "mature", "register": "polite", "topic": "social", "level": "A2"}, {"id": "anki-s128", "ko": "화이팅! 다 잘 될 거야.", "en": "You got this! Everything will work out.", "state": "mature", "register": "casual", "topic": "social", "level": "A2"}, {"id": "anki-s129", "ko": "우리 처음 만났을 때 기억나요?", "en": "Do you remember when we first met?", "state": "mature", "register": "polite", "topic": "social", "level": "B1-stretch"}, {"id": "anki-s130", "ko": "데이터 안 터져요.", "en": "My mobile data isn't working.", "state": "mature", "register": "polite", "topic": "tech", "level": "A2"}, {"id": "anki-s131", "ko": "기차 시간이 얼마나 남았어요?", "en": "How long is it until the train?", "state": "mature", "register": "polite", "topic": "transport", "level": "A2"}, {"id": "anki-s132", "ko": "다음 역이 어디예요?", "en": "What's the next station?", "state": "mature", "register": "polite", "topic": "transport", "level": "A2"}, {"id": "anki-s133", "ko": "버스 정류장이 어디예요?", "en": "Where is the bus stop?", "state": "mature", "register": "polite", "topic": "transport", "level": "A2"}, {"id": "anki-s134", "ko": "여기서 내려 주세요.", "en": "Please let me off here.", "state": "mature", "register": "polite", "topic": "transport", "level": "A2", "game": true, "sit": "Ask the driver to let you off here.", "wrongs": ["다음 역에서 내려 주세요.", "여기서 올라가 주세요.", "여기서 기다려 주세요."]}, {"id": "anki-s135", "ko": "지하철역이 어디예요?", "en": "Where is the subway station?", "state": "mature", "register": "polite", "topic": "transport", "level": "A2", "game": true, "sit": "Ask where the subway station is.", "wrongs": ["지하철역이 얼마예요?", "지하철역이 뭐예요?", "지하철역이 맛있어요?"]}, {"id": "anki-s136", "ko": "표 한 장 주세요.", "en": "One ticket, please.", "state": "mature", "register": "polite", "topic": "transport", "level": "A2", "game": true, "sit": "Ask for one ticket.", "wrongs": ["표 두 장 주세요.", "표 맛있어요.", "표 어디예요?"]}, {"id": "anki-s137", "ko": "걸어서 갈 수 있어요?", "en": "Can I walk there?", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s138", "ko": "걸어서 얼마나 걸려요?", "en": "How long does it take on foot?", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s139", "ko": "공항에 가요.", "en": "I'm going to the airport.", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s140", "ko": "먼저 시내를 구경할래요?", "en": "Do you want to look around downtown first?", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s141", "ko": "사진 좀 찍어 주시겠어요?", "en": "Could you take a photo for me?", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s142", "ko": "얼마나 걸려요?", "en": "How long does it take?", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s143", "ko": "여권을 잃어버렸어요.", "en": "I lost my passport.", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s144", "ko": "여행 계획을 세우는 중이에요.", "en": "I'm planning a trip.", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s145", "ko": "유심 어디서 사요?", "en": "Where can I buy a SIM card?", "state": "mature", "register": "polite", "topic": "travel", "level": "A2", "game": true, "sit": "Ask where you can buy a SIM card.", "wrongs": ["유심 얼마예요?", "유심 맛있어요?", "유심 필요 없어요."]}, {"id": "anki-s146", "ko": "차로 가면 얼마나 걸려요?", "en": "How long does it take by car?", "state": "mature", "register": "polite", "topic": "travel", "level": "A2"}, {"id": "anki-s147", "ko": "오늘 날씨가 좋아요.", "en": "The weather is good today.", "state": "mature", "register": "polite", "topic": "weather", "level": "A2"}, {"id": "anki-s148", "ko": "주말에 날씨가 더울까요?", "en": "Do you think it'll be hot this weekend?", "state": "mature", "register": "polite", "topic": "weather", "level": "A2"}, {"id": "anki-s149", "ko": "사실은 요즘 일이 너무 많아서 이번 여름에는 휴가를 못 가요.", "en": "Actually, I have so much work these days that I can't go on holiday this summer.", "state": "mature", "register": "polite", "topic": "work", "level": "A2"}, {"id": "anki-s150", "ko": "토요일하고 일요일은 쉬는 날이에요.", "en": "Saturday and Sunday are my days off.", "state": "mature", "register": "polite", "topic": "work", "level": "A2"}];
const ANKI_BANK_SHARE=.35;      /* share of Listen/Read/Translate items from the bank */
const ANKI_GAME_ROUNDS=2;       /* of the game's 6 rounds */
const ANKI_XP_PER_MATURE=1;     /* one-time seed per mature card… */
const ANKI_XP_SEED_CAP=100;     /* …capped, so it stays modest */
const ANKI_SEED_MIN_ITEMS=20;   /* don't seed off placeholder-sized data */
const ANKI_WEEKLY_N=12;         /* words per weekly check */
const ANKI_RUSTY_SESSION_CAP=20;

/* ---- state (prog.meta.anki; additive, backup-included) ---- */
function ankiState(){
 const m=ensureMeta();
 if(!m.anki||typeof m.anki!=="object")m.anki={};
 const A=m.anki;
 if(!A.word||typeof A.word!=="object")A.word={};
 if(!A.sent||typeof A.sent!=="object")A.sent={};
 if(!A.weekly||typeof A.weekly!=="object")A.weekly={lastPromptAt:0,lastDoneAt:0,lastScore:null};
 return A;
}
const ankiNorm=(list)=> (Array.isArray(list)?list:[])
 .filter(x=>x&&typeof x.ko==="string"&&x.ko.trim()&&typeof x.en==="string"&&x.en.trim())
 .map(x=>({...x,id:String(x.id||x.ko),state:["mature","rusty","new"].includes(x.state)?x.state:"new"}));
const AK_WORDS=ankiNorm(ANKI_WORDS),AK_SENTS=ankiNorm(ANKI_SENTENCES);
const ankiHasData=()=>AK_WORDS.length+AK_SENTS.length>0;
const ankiWordStat=id=>ankiState().word[id]||{n:0,ok:0,streak:0,last:0};
const ankiSentStat=id=>ankiState().sent[id]||{n:0,ok:0,last:0};
/* rusty = deck-rusty and not yet back in shape (2 correct in a row here) */
const ankiRusty=()=>AK_WORDS.filter(w=>w.state==="rusty"&&ankiWordStat(w.id).streak<2)
 .sort((a,b)=>ankiWordStat(a.id).last-ankiWordStat(b.id).last||(a.interval||0)-(b.interval||0));
const ankiByState=(list,s)=>list.filter(x=>x.state===s);
function ankiNoteWord(id,ok){
 const A=ankiState(),s=A.word[id]||(A.word[id]={n:0,ok:0,streak:0,last:0});
 s.n++;if(ok){s.ok++;s.streak=(s.streak||0)+1}else s.streak=0;s.last=Date.now();saveProg();
}
function ankiNoteSent(id,ok){
 const A=ankiState(),s=A.sent[id]||(A.sent[id]={n:0,ok:0,last:0});
 s.n++;if(ok)s.ok++;s.last=Date.now();saveProg();
}

/* ---- one-time XP seed for mature cards (idempotent) ----
   Flag lives in prog.meta.anki.seeded, inside ksb_progress, so it is in
   every backup. Reload: flag present, no grant. Merge-import: merge()
   ORs the flag and takes max XP, no double grant. Replace-import of a
   pre-seed backup rolls XP back too, so re-seeding only restores the
   seed, never doubles it. Reset-progress likewise wipes XP first. */
function ankiSeed(){
 if(!ankiHasData())return 0;
 const A=ankiState();
 if(A.seeded)return 0;
 if(AK_WORDS.length+AK_SENTS.length<ANKI_SEED_MIN_ITEMS)return 0; /* placeholder guard */
 const mature=ankiByState(AK_WORDS,"mature").length+ankiByState(AK_SENTS,"mature").length;
 const xp=Math.min(ANKI_XP_SEED_CAP,mature*ANKI_XP_PER_MATURE);
 const m=ensureMeta();
 if(xp>0)m.xp+=xp; /* direct, not awardXP: seed must not eat the daily cap */
 A.seeded={at:Date.now(),xp,mature};
 saveProg();
 if(xp>0)setTimeout(()=>{try{toast(`Welcome back — +${xp} XP for the Korean you already know`);paintStats()}catch(e){}},900);
 return xp;
}

/* ---- sentence bank: shared pickers / question shapes ---- */
function ankiSentPick(pool){
 const list=(pool&&pool.length?pool:AK_SENTS).filter(s=>s.ko.split(/\s+/).length<=7&&((window.__ksbB1&&window.__ksbB1.unlocked())||!/^B[12]/.test(s.level||"")));
 if(!list.length)return null;
 const w=list.map(s=>{
  let x=s.state==="mature"?.5:s.state==="rusty"?1.3:1; /* mature: only occasionally */
  if(Date.now()-ankiSentStat(s.id).last<DAYMS)x*=.35;   /* not again today */
  return x;
 });
 let r=Math.random()*w.reduce((a,b)=>a+b,0);
 for(let i=0;i<list.length;i++){r-=w[i];if(r<=0)return list[i]}
 return list[list.length-1];
}
function ankiDistractors(sent,field,n){
 const seen=new Set([sent[field]]),out=[];
 for(const s of shuffle(AK_SENTS.filter(x=>(window.__ksbB1&&window.__ksbB1.unlocked())||!/^B[12]/.test(x.level||"")))){
  if(out.length>=n)break;
  if(!seen.has(s[field])){seen.add(s[field]);out.push(s[field])}
 }
 return out;
}
/* meaning-question shape shared by Listen/Read tabs and the session */
function ankiMeaningQ(){
 if(AK_SENTS.length<4)return null;
 const s=ankiSentPick();if(!s)return null;
 const d=ankiDistractors(s,"en",3);if(d.length<3)return null;
 return{ko:s.ko,en:s.en,choices:shuffle([s.en,...d]),answered:null,ankiId:s.id};
}
function ankiGloss(q){
 return q.ko.replace(/[.?!]$/,"").split(/\s+/).map(text=>{
  const bare=text.replace(/[.?!]$/,"");
  const w=AK_WORDS.find(x=>x.ko===bare);
  return{text,slot:"N",gl:w?w.en:"from your deck"};
 });
}
const ankiBankRoll=()=>AK_SENTS.length>=4&&Math.random()<ANKI_BANK_SHARE;

/* ---- Listen / Read standalone tabs ---- */
const _ankiNewListen=newListen;
newListen=function(){
 if(ankiBankRoll()){
  const q=ankiMeaningQ();
  if(q){
   ls={...q,audioUnavailable:!(window.KoreanAudio&&KoreanAudio.has(plainKo(q.ko))),mode:$id("lsMode").value,typed:"",ok:null,hint:false,gl:ankiGloss(q)};
   renderListen();playListen(ls,.9);return;
  }
 }
 _ankiNewListen();
};
const _ankiNewRead=newRead;
newRead=function(){
 if(ankiBankRoll()){
  const q=ankiMeaningQ();
  if(q){rd={...q,gl:ankiGloss(q),open:new Set()};renderRead();return}
 }
 _ankiNewRead();
};

/* ---- Translate (arrange) — used by Recommended session + old session.
   Bank items carry cfg:{tense:"pres"} so existing recording paths work;
   answers therefore count toward the present-tense feature. ---- */
const _ankiArrangeItem=arrangeItem;
arrangeItem=function(){
 if(ankiBankRoll()){
  const s=ankiSentPick(AK_SENTS.filter(x=>{const n=x.ko.split(/\s+/).length;return n>=3&&n<=6}));
  if(s){
   const words=s.ko.replace(/[.?!]$/,"").split(/\s+/);
   const decoys=[];
   for(const t of shuffle(AK_SENTS)){
    if(decoys.length>=2)break;
    for(const w of t.ko.replace(/[.?!]$/,"").split(/\s+/))
     if(decoys.length<2&&!words.includes(w)&&!decoys.includes(w))decoys.push(w);
   }
   return{type:"translate",en:s.en,ko:s.ko,cfg:{tense:"pres"},words,
    tail:words.slice(-1),chips:shuffle([...words,...decoys].map((w,i)=>({id:i,w}))),
    picked:[],done:false,ok:null,ankiId:s.id};
  }
 }
 return _ankiArrangeItem();
};

/* ---- Recommended session: bank Listen/Read items (Translate via
   arrangeItem above). Rusty words are deliberately NOT added to
   rsPlan — they live in their own list below. ---- */
const _ankiRsMake=rsMake;
rsMake=function(slot){
 if((slot.kind==="read"||slot.kind==="listen")&&ankiBankRoll()){
  const q=ankiMeaningQ();
  if(q)return{kind:(slot.kind==="listen"&&!(window.KoreanAudio&&KoreanAudio.has(plainKo(q.ko))))?"read":slot.kind,mq:q,ko:q.ko,en:q.en,feat:"skill:"+slot.kind,
   label:slot.kind==="read"?"Reading":"Listening",gl:ankiGloss(q),ankiId:q.ankiId};
 }
 return _ankiRsMake(slot);
};

/* ---- 편의점 game: swap in bank rounds (shopping/food first) ---- */
const _ankiStartGame=startGame;
startGame=function(){
 _ankiStartGame();
 if(!game||game.done||AK_SENTS.length<4)return;
 const pool=AK_SENTS.filter(s=>s.game||s.topic==="shopping"||s.topic==="food");
 const used=new Set();let placed=0;
 for(const pos of[1,4,2,3,0,5]){
  if(placed>=ANKI_GAME_ROUNDS||pos>=game.rounds.length)break;
  if(game.rounds[pos]&&game.rounds[pos].casual)continue; /* never overwrite the 반말 round */
  const s=ankiSentPick((pool.length?pool:AK_SENTS).filter(x=>!used.has(x.id)));
  if(!s)break;
  const d=(s.wrongs&&s.wrongs.length>=2)?s.wrongs.slice(0,2):ankiDistractors(s,"ko",2);if(d.length<2)break;
  used.add(s.id);
  const opts=shuffle([s.ko,...d]);
  game.rounds[pos]={who:"Your deck",say:"",sayEn:"",
   sit:s.sit||`How do you say “${s.en}”?`,opts,ans:opts.indexOf(s.ko),
   why:`${s.ko} = “${s.en}” — from your old deck.`,ankiId:s.id};
  placed++;
 }
 if(placed)renderGame();
};

/* ---- observe answers in host modes to keep bank stats honest ---- */
const _ankiLogMiss=window.logMiss;
if(typeof _ankiLogMiss==="function"){
 window.logMiss=function(o,ok){
  try{
   if(o&&o.ko){
    const s=AK_SENTS.find(x=>x.ko===o.ko);
    if(s)ankiNoteSent(s.id,!!ok);
    const w=AK_WORDS.find(x=>x.ko===o.ko);
    if(w)ankiNoteWord(w.id,!!ok);
   }
  }catch(e){}
  return _ankiLogMiss(o,ok);
 };
}

/* ---- word quiz engine: rusty review + weekly check ---- */
let AKQ=null;
function ankiWordChoices(word,dir){
 const field=dir==="ko2en"?"en":"ko",seen=new Set([word[field]]),out=[];
 for(const w of shuffle(AK_WORDS)){
  if(out.length>=3)break;
  if(!seen.has(w[field])){seen.add(w[field]);out.push(w[field])}
 }
 return shuffle([word[field],...out]);
}
function ankiStartQuiz(mode,items){
 if(!items.length){toast("Nothing to review right now");return}
 AKQ={mode,items:items.slice(),i:0,score:0,firstTry:0,answered:null,retried:new Set(),graduated:0};
 $id("practiceHub").hidden=true;
 ankiRenderQuiz();
}
function ankiRenderQuiz(){
 const box=$id("ss");if(!box||!AKQ)return;
 if(AKQ.i>=AKQ.items.length)return ankiQuizSummary(box);
 const w=AKQ.items[AKQ.i],dir=AKQ.i%2?"en2ko":"ko2en";
 if(!AKQ.choices||AKQ.choicesFor!==AKQ.i){AKQ.choices=ankiWordChoices(w,dir);AKQ.choicesFor=AKQ.i;AKQ.dir=dir}
 const done=AKQ.answered!=null,answer=dir==="ko2en"?w.en:w.ko;
 const title=AKQ.mode==="weekly"?"Weekly word check":"Rusty words";
 box.innerHTML=`<div class="rs-head"><span class="rvlab">${title} · ${AKQ.i+1} of ${AKQ.items.length}${AKQ.retried.has(w.id)?' <span class="retry-tag">↩ retry</span>':""}</span>
  <div class="meter" role="progressbar" aria-label="${title} progress" aria-valuemin="0" aria-valuemax="${AKQ.items.length}" aria-valuenow="${AKQ.i}"><i style="width:${Math.round(AKQ.i/AKQ.items.length*100)}%"></i></div>
  <button class="btn sm ghost" id="ankiQuit" type="button">End</button></div>
 <div class="qcard">
  <p class="anki-quiz-sub">${dir==="ko2en"?"What does this mean?":"How do you say this in Korean?"}
   <span class="anki-tag ${w.state}">${w.state==="mature"?"seen before":w.state}</span></p>
  <p class="anki-quiz-prompt" ${dir==="ko2en"?'lang="ko"':""}>${esc(dir==="ko2en"?w.ko:w.en)}</p>
  ${dir==="ko2en"?`<div class="actions" style="justify-content:center"><button class="btn sm" id="ankiHear" type="button">▶ Hear it</button></div>`:""}
  <div class="opts" role="group" aria-label="Answer choices">
   ${AKQ.choices.map((c,i)=>`<button type="button" class="opt${done?(c===answer?" right":i===AKQ.answered?" wrong":""):""}" data-anki-opt="${i}" ${dir==="en2ko"?'lang="ko"':""} ${done?"disabled":""}><kbd>${i+1}</kbd>${esc(c)}</button>`).join("")}
  </div>
  ${done?`<div class="fb${AKQ.choices[AKQ.answered]===answer?"":" bad"}">
   <p class="fbh">${AKQ.choices[AKQ.answered]===answer?"✓ 맞아요!":"✗ Not quite."}</p>
   <p class="rvbig" lang="ko" style="margin:6px 0">${esc(w.ko)}</p><p class="hint">${esc(w.en)}${w.note?" · "+esc(w.note):""}</p>
   <div class="actions"><button class="btn sm" id="ankiHear2" type="button">▶ Hear it</button>
   <button class="btn primary" id="ankiNext" type="button">${AKQ.i>=AKQ.items.length-1?"See summary":"Next"}</button></div></div>`:""}
 </div>`;
 $id("ankiQuit").onclick=()=>{AKQ=null;renderHub();$id("ss").innerHTML=""};
 const hear=()=>speak(plainKo(w.ko),.9);
 const h1=$id("ankiHear"),h2=$id("ankiHear2");
 if(h1)h1.onclick=hear;if(h2)h2.onclick=hear;
 box.querySelectorAll("[data-anki-opt]").forEach(b=>b.onclick=()=>{
  if(AKQ.answered!=null)return;
  const i=+b.dataset.ankiOpt,ok=AKQ.choices[i]===answer,retry=AKQ.retried.has(w.id);
  AKQ.answered=i;
  const wasRusty=w.state==="rusty"&&ankiWordStat(w.id).streak<2;
  ankiNoteWord(w.id,ok);noteAnswerDay();
  if(ok){AKQ.score++;if(!retry)AKQ.firstTry++;
   if(wasRusty&&ankiWordStat(w.id).streak>=2)AKQ.graduated++}
  awardXP(ok?(retry?3:6):2,b,{mode:"anki",kind:"recognition",correct:ok});sfx[ok?"good":"bad"]();
  if(!ok&&!retry){AKQ.retried.add(w.id);AKQ.items.push(w)} /* missed returns once */
  ankiRenderQuiz();
  announce(ok?"Correct.":"Not quite. "+w.ko+" means "+w.en);
 });
 const nx=$id("ankiNext");
 if(nx){nx.onclick=()=>{AKQ.i++;AKQ.answered=null;AKQ.choices=null;ankiRenderQuiz()};nx.focus({preventScroll:true})}
}
function ankiQuizSummary(box){
 const total=AKQ.items.filter((w,i)=>AKQ.items.indexOf(w)===i).length;
 const pct=total?Math.round(AKQ.firstTry/total*100):0;
 if(AKQ.mode==="weekly"){
  const A=ankiState();
  A.weekly.lastDoneAt=Date.now();A.weekly.lastScore=AKQ.firstTry+"/"+total;saveProg();
 }
 const rustyLeft=ankiRusty().length;
 box.innerHTML=`<div class="qcard" style="text-align:center">
  <span class="eyebrow">${AKQ.mode==="weekly"?"Weekly word check done":"Rusty review done"}</span>
  <p class="rvbig">잘했어요! ${AKQ.firstTry}/${total} first try</p>
  <p class="hint">${pct>=80?"Still in there.":pct>=50?"Coming back — that's the point of the rusty list.":"Rusty indeed. They'll come back in the list."}
  ${AKQ.graduated?` ${AKQ.graduated} word${AKQ.graduated===1?"":"s"} back in shape and off the rusty list.`:""}
  ${rustyLeft?` ${rustyLeft} rusty word${rustyLeft===1?"":"s"} left.`:" No rusty words left — nice."}</p>
  <div class="actions" style="justify-content:center">
   <button class="btn primary" id="ankiDone" type="button">Done</button>
   ${rustyLeft&&AKQ.mode!=="weekly"?`<button class="btn" id="ankiAgain" type="button">Review more rusty</button>`:""}
  </div></div>`;
 sfx.done();announce(`Finished. ${AKQ.firstTry} of ${total} correct first try.`);
 $id("ankiDone").onclick=()=>{AKQ=null;$id("ss").innerHTML="";renderHub()};
 const ag=$id("ankiAgain");
 if(ag)ag.onclick=()=>ankiStartQuiz("rusty",ankiRusty().slice(0,ANKI_RUSTY_SESSION_CAP));
}
function ankiWeeklyItems(){
 const byLast=(a,b)=>ankiWordStat(a.id).last-ankiWordStat(b.id).last;
 const rusty=ankiRusty(),mature=ankiByState(AK_WORDS,"mature").sort(byLast),
       fresh=ankiByState(AK_WORDS,"new").sort(byLast);
 const picked=[],take=(list,n)=>{for(const w of list){if(picked.length>=ANKI_WEEKLY_N||n<=0)break;
  if(!picked.includes(w)){picked.push(w);n--}}};
 take(rusty,8);          /* mostly rusty… */
 take(mature,2);         /* …mature only occasionally… */
 take(fresh,ANKI_WEEKLY_N);
 take(rusty,ANKI_WEEKLY_N);take(mature,ANKI_WEEKLY_N);
 return shuffle(picked);
}
const ankiWeeklyDue=()=>{
 const wk=ankiState().weekly;
 return AK_WORDS.length>=8&&Date.now()-Math.max(wk.lastPromptAt||0,wk.lastDoneAt||0)>=7*DAYMS;
};
function ankiStartWeekly(){
 const A=ankiState();A.weekly.lastPromptAt=Date.now();saveProg(); /* gate from start, not finish */
 ankiStartQuiz("weekly",ankiWeeklyItems());
}

/* ---- Practice hub section: rusty list + weekly check (below the
   Recommended card and mode grid; never inside Recommended itself) ---- */
const _ankiRenderHub=renderHub;
renderHub=function(){
 _ankiRenderHub();
 const hub=$id("practiceHub");
 if(!hub||hub.hidden||!ankiHasData()||AKQ)return;
 const rusty=ankiRusty(),wk=ankiState().weekly;
 const sec=document.createElement("section");
 sec.className="card anki-card";sec.id="ankiHub";
 sec.innerHTML=`
  ${ankiWeeklyDue()?`<div class="anki-prompt" role="status">
   <p><b>Weekly word check</b> — ${Math.min(ANKI_WEEKLY_N,AK_WORDS.length)} words from your old deck, mostly the rusty ones. About a minute.</p>
   <button class="btn primary sm" id="ankiWeeklyStart" type="button">Start</button>
   <button class="btn ghost sm" id="ankiWeeklyLater" type="button">Later</button></div>`:""}
  <span class="eyebrow">From your old deck</span>
  <h2>Rusty words</h2>
  <p class="hint" style="margin:0">${rusty.length
   ?`${rusty.length} word${rusty.length===1?"":"s"} you used to know, kept separate from your recommended session. Two correct in a row and a word leaves the list.`
   :"Nothing rusty right now — every deck word is back in shape."}
   ${ankiByState(AK_WORDS,"mature").length} mature words count as already known and only pop up occasionally.</p>
  ${rusty.length?`<div class="anki-chips">${rusty.slice(0,12).map(w=>
   `<button type="button" class="anki-chip" data-anki-chip="${esc(w.id)}" title="Hear it"><span lang="ko">${esc(w.ko)}</span><small>${esc(w.en)}</small></button>`).join("")}
   ${rusty.length>12?`<span class="anki-chip" aria-hidden="true">+${rusty.length-12} more</span>`:""}</div>`:""}
  <div class="actions">
   ${rusty.length?`<button class="btn primary" id="ankiRustyStart" type="button">Review rusty words</button>`:""}
   <button class="btn" id="ankiWeeklyBtn" type="button">Weekly word check (${Math.min(ANKI_WEEKLY_N,AK_WORDS.length)})</button>
   ${wk.lastDoneAt?`<span class="hint" style="align-self:center">Last check ${new Date(wk.lastDoneAt).toISOString().slice(0,10)}${wk.lastScore?" · "+esc(wk.lastScore):""}</span>`:""}
  </div>`;
 hub.appendChild(sec);
 const rs=$id("ankiRustyStart");
 if(rs)rs.onclick=()=>ankiStartQuiz("rusty",ankiRusty().slice(0,ANKI_RUSTY_SESSION_CAP));
 $id("ankiWeeklyBtn").onclick=ankiStartWeekly;
 const ws=$id("ankiWeeklyStart");if(ws)ws.onclick=ankiStartWeekly;
 const wl=$id("ankiWeeklyLater");
 if(wl)wl.onclick=()=>{ /* snooze a full week: prompt at most once/week */
  const A=ankiState();A.weekly.lastPromptAt=Date.now();saveProg();renderHub();
 };
 sec.querySelectorAll("[data-anki-chip]").forEach(b=>b.onclick=()=>{
  const w=AK_WORDS.find(x=>x.id===b.dataset.ankiChip);
  if(w){speak(plainKo(w.ko),.9);toast(`${w.ko} — ${w.en}`)}
 });
};

/* ---- Progress: one small Anki line, nowhere else ---- */
const _ankiRenderProgress=renderProgress;
renderProgress=function(){
 _ankiRenderProgress();
 const pg=$id("pg");if(!pg||!ankiHasData())return;
 const wk=ankiState().weekly;
 const line=document.createElement("p");
 line.className="anki-progress-line";
 line.innerHTML=`🃏 Anki deck (separate from 단어): ${AK_WORDS.length} words (${ankiByState(AK_WORDS,"mature").length} mature · ${ankiRusty().length} rusty) and ${AK_SENTS.length} sentences mixed into Listen, Read, Translate and the game.${wk.lastDoneAt?` Last word check ${new Date(wk.lastDoneAt).toISOString().slice(0,10)}${wk.lastScore?" ("+esc(wk.lastScore)+")":""}.`:""}`;
 const actions=pg.querySelector(".pg-actions")||pg.querySelector(".actions");
 if(actions&&actions.parentNode)actions.parentNode.insertBefore(line,actions);else pg.appendChild(line);
};

/* ---- search: deck words + sentences are findable ---- */
const _ankiRenderSearch=renderSearch;
renderSearch=function(q){
 _ankiRenderSearch(q);
 const needle=String(q||"").trim().toLowerCase();
 if(!needle||!ankiHasData())return;
 const wordHits=AK_WORDS.filter(w=>w.ko.includes(needle)||w.en.toLowerCase().includes(needle)||(w.alias||[]).some(a=>a.toLowerCase().includes(needle))).slice(0,8);
 const sentHits=AK_SENTS.filter(s=>((window.__ksbB1&&window.__ksbB1.unlocked())||!/^B[12]/.test(s.level||""))&&(s.ko.includes(needle)||s.en.toLowerCase().includes(needle))).slice(0,4);
 if(!wordHits.length&&!sentHits.length)return;
 const box=$id("searchResults");
 if(!searchItems.length)box.innerHTML=""; /* drop the "Nothing for…" line */
 let h=`<div class="sr-group">From your Anki deck (separate from 단어)</div>`;
 h+=wordHits.map(w=>{
  searchItems.push({kind:"anki-word",w});
  return`<button type="button" class="sr-item" data-sri="${searchItems.length-1}"><span class="ko" lang="ko">${esc(w.ko)}</span><small>${esc(w.en)}</small><span class="anki-tag ${w.state}">${w.state==="mature"?"seen before":w.state}</span></button>`;
 }).join("");
 h+=sentHits.map(s=>{
  searchItems.push({kind:"anki-sent",s});
  return`<button type="button" class="sr-item" data-sri="${searchItems.length-1}"><span><span class="ko" lang="ko">${esc(s.ko)}</span><br><small>${esc(s.en)}</small></span><span class="anki-tag ${s.state}">${s.state==="mature"?"seen before":s.state}</span></button>`;
 }).join("");
 box.insertAdjacentHTML("beforeend",h);
 box.querySelectorAll("[data-sri]").forEach(b=>{const _it=searchItems[+b.dataset.sri];
  if(window.__ksbSchedule&&!window.__ksbSchedule.free()&&!(_it&&_it.kind==="vocab"))b.setAttribute("aria-disabled","true");
  else b.removeAttribute("aria-disabled");
  b.onclick=()=>pickSearch(+b.dataset.sri)});
 paintSearchSel();
};
const _ankiPickSearch=pickSearch;
pickSearch=function(i){
 const it0=searchItems[i];
 if(it0&&it0.kind==="vocab"){_ankiPickSearch(i);return}
 const _sch=window.__ksbSchedule;
 if(_sch&&!_sch.free()){if(window.toast)toast("🔒 Search is view-only on weekdays — strict schedule");return}
 const it=searchItems[i];
 if(it&&(it.kind==="anki-word"||it.kind==="anki-sent")){
  closeSearch();showScreen("practice");switchTab("session");
  toast(it.kind==="anki-word"?`${it.w.ko} — ${it.w.en}`:`${it.s.ko} — ${it.s.en}`);
  setTimeout(()=>{const sec=$id("ankiHub");if(sec)sec.scrollIntoView({block:"nearest"})},60);
  return;
 }
 _ankiPickSearch(i);
};

/* ---- init + integrator/test handle ---- */
ankiSeed();
window.__anki={words:AK_WORDS,sentences:AK_SENTS,state:ankiState,rusty:ankiRusty,
 weeklyDue:ankiWeeklyDue,startWeekly:ankiStartWeekly,
 startRusty:()=>ankiStartQuiz("rusty",ankiRusty().slice(0,ANKI_RUSTY_SESSION_CAP)),
 meaningQ:ankiMeaningQ,seed:ankiSeed};
/* ANKI-END deck integration */

/* ADAPTIVE-BEGIN recommendation engine (2026-12-19)
   Offline, deterministic, explainable. Mastery = Beta posterior per tag
   (grammar feat / skill / topic / course lesson), outcome-weighted
   (first/hint/close/wrong), asymmetric decay (success stales faster).
   Item score = weak-but-learnable + due + novelty + stretch - mastered
   - too-hard, variety caps + reserved stretch/novel quotas so sessions
   are never comfort-only. Difficulty ceiling rises with A2 mastery AND
   coverage; B1-stretch unlocks only when A2 is solid. Suggest-only:
   nothing auto-unlocks. State: prog.meta.adaptive (backup deep-merged). */
const ADP_DAY=864e5,ADP_PRIOR=1;
const adpClamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const ADP_W={first:{a:1,b:0},hint:{a:.45,b:.25},close:{a:.3,b:.45},wrong:{a:0,b:1}};
function adpEmptyTag(){return{a:1,b:1,lastAt:null,attempts:0,first:0,hint:0,close:0,wrong:0}}
function adpState(){
 const m=ensureMeta();
 if(!m.adaptive||typeof m.adaptive!=="object"||!m.adaptive.tags){
  m.adaptive={v:1,tags:{},items:{},seededAt:Date.now()};
  adpSeed(m.adaptive);saveProg();
 }
 if(!m.adaptive.items)m.adaptive.items={};
 return m.adaptive;
}
function adpSeed(st){
 const now=Date.now(),bump=(name,da,db,at)=>{
  const t=st.tags[name]||(st.tags[name]=adpEmptyTag());
  t.a+=da;t.b+=db;t.lastAt=t.lastAt==null?at:Math.max(t.lastAt,at);};
 /* existing quiz history per feat */
 for(const k of Object.keys(prog.quiz||{})){
  const q=prog.quiz[k];if(!q||!q[1])continue;
  const n=Math.min(q[1],20)*.6,rate=q[0]/q[1];
  const last=[...(prog.hist||[])].reverse().find(h=>h[1]===k);
  bump(k,n*rate,n*(1-rate),last?last[0]:now-7*ADP_DAY);
 }
 /* saved mistakes: weak evidence on their feat */
 const missBy={};(prog.miss||[]).forEach(m=>{if(m.feat)missBy[m.feat]=(missBy[m.feat]||0)+1});
 for(const k of Object.keys(missBy))bump(k,.1,Math.min(missBy[k],4)*.6,now-3*ADP_DAY);
 /* Anki rusty/mature words: known-but-old vocab evidence */
 try{AK_WORDS.forEach(w=>{
   const at=now-(w.state==="rusty"?150:60)*ADP_DAY;
   bump("vocab:anki",w.state==="rusty"?.02:.05,.01,at);});
 }catch(e){}
 /* assignment/course progress: passed items seen, not novel */
 try{const ai=(ensureMeta().assignments||{}).items||{};
  for(const id of Object.keys(ai))if(ai[id]&&ai[id].passedAt)
   st.items["asg:"+id]={seen:1,lastAt:ai[id].passedAt,dueAt:ai[id].reviewDueAt||ai[id].passedAt+14*ADP_DAY,intervalDays:14,lapses:0,streak:1};
 }catch(e){}
}
function adpEff(tag,now){
 if(!tag)return{a:1,b:1,mean:.5,evidence:0,confidence:0,adj:.5,ageDays:Infinity};
 const age=tag.lastAt==null?Infinity:Math.max(0,(now-tag.lastAt)/ADP_DAY);
 const a=1+(tag.a-1)*Math.exp(-age/120),b=1+(tag.b-1)*Math.exp(-age/360);
 const mean=a/(a+b),ev=(a-1)+(b-1),conf=ev/(ev+3);
 return{a,b,mean,evidence:ev,confidence:conf,adj:.5*(1-conf)+mean*conf,ageDays:age};
}
const adpMastered=e=>e.mean>=.85&&e.adj>=.75&&e.evidence>=4;
const ADP_CORE=FEATS.filter(f=>!f.key.startsWith("skill:")).map(f=>f.key);
function adpProgression(st,now){
 let wS=0,mS=0,cov=0;
 for(const k of ADP_CORE){const e=adpEff(st.tags[k],now),w=.25+e.confidence;
  wS+=w;mS+=w*e.adj;if(e.evidence>=2)cov++;}
 const a2=wS?mS/wS:.5,coverage=cov/ADP_CORE.length;
 const readiness=adpClamp((a2-.45)/.4,0,1)*adpClamp(coverage/.8,0,1);
 return{a2Mastery:a2,coverage,readiness,ceiling:2.2+2.3*readiness,
  a2Solid:a2>=.72&&coverage>=.7};
}
function adpRecord(item,outcome,now){
 now=now||Date.now();const w=ADP_W[outcome];if(!w||!item||!item.id)return;
 const st=adpState();
 const weighted=(item.tags&&item.tags.length?item.tags:["general"]).map((t,i)=>[t,i===0?1:.35]);
 if(item.skill)weighted.push(["skill:"+item.skill,.7]);
 for(const [name,k] of weighted){
  const t=st.tags[name]||(st.tags[name]=adpEmptyTag());
  const e=adpEff(t,now);t.a=e.a+w.a*k;t.b=e.b+w.b*k;t.lastAt=now;
  t.attempts=(t.attempts||0)+k;t[outcome]=(t[outcome]||0)+k;
 }
 const prev=st.items[item.id]||{seen:0,lastAt:null,dueAt:null,intervalDays:1,lapses:0,streak:0};
 const it={...prev,seen:(prev.seen||0)+1,lastAt:now};
 if(outcome==="first"){it.intervalDays=adpClamp((prev.intervalDays||1)*2.2,1,60);it.streak=(prev.streak||0)+1}
 else if(outcome==="hint"){it.intervalDays=adpClamp((prev.intervalDays||1)*1.4,1,60);it.streak=(prev.streak||0)+1}
 else if(outcome==="close"){it.intervalDays=adpClamp((prev.intervalDays||1)*.7,.5,60);it.streak=0}
 else{it.intervalDays=.25;it.streak=0;it.lapses=(prev.lapses||0)+1}
 it.dueAt=now+it.intervalDays*ADP_DAY;st.items[item.id]=it;saveProg();
}
function adpScore(item,st,pr,now){
 const tagEffs=item.tags.map(t=>adpEff(st.tags[t],now));
 const effs=[...tagEffs,adpEff(st.tags["skill:"+item.skill],now)];
 const adj=.6*Math.min(...effs.map(e=>e.adj))+.4*(effs.reduce((s,e)=>s+e.adj,0)/effs.length);
 const conf=effs.reduce((s,e)=>s+e.confidence,0)/effs.length;
 const bump=Math.exp(-((adj-.45)**2)/(2*.28**2));
 const weak=1.6*conf*(1.6*(1-adj)+.9*bump);
 const cAdj=.6*Math.min(...tagEffs.map(e=>e.adj))+.4*(tagEffs.reduce((s,e)=>s+e.adj,0)/tagEffs.length);
 const adjFit=String(item.level).startsWith("B1")?Math.max(cAdj,pr.a2Mastery-.2):cAdj;
 const fit=-1.1*Math.min((item.difficulty-(1.1+3.1*adjFit))**2,2.3);
 const rec=st.items[item.id];let due=0,novelty=0;
 if(!rec||!rec.seen)novelty=1.1*(.5+.5*(1-conf));
 else{const od=(now-rec.dueAt)/ADP_DAY;
  due=od>=0?1.6*adpClamp(.35+od/Math.max(rec.intervalDays,1),0,1.5)/1.5
           :-.8*adpClamp(-od/Math.max(rec.intervalDays,1),0,1);}
 const minAge=Math.min(...tagEffs.map(e=>e.ageDays));
 if(minAge!==Infinity)due+=.5*adpClamp((minAge-14)/30,0,1);
 const over=item.difficulty-pr.ceiling;let stretch=0,tooHard=0;
 if(over>.7)tooHard=3*(over-.7);
 else if(over>-.3)stretch=.8*Math.max(0,1-Math.abs(over-.2)/.6)*
   (String(item.level).startsWith("B1")&&!pr.a2Solid?0:1);
 if(String(item.level).startsWith("B1")&&!pr.a2Solid)tooHard+=1.5;
 const allM=effs.every(adpMastered);
 const mast=allM&&due<=.2?2.6:0;
 const b1Boost=String(item.level).startsWith("B1")&&pr.a2Solid?.9:0;
 const parts={weak,due,novelty,stretch:stretch+b1Boost,fit,mastered:-mast,tooHard:-tooHard};
 return{item,total:weak+due+novelty+stretch+b1Boost+fit-mast-tooHard,adj,conf,allMastered:allM,parts};
}
function adpReason(sc,pr){
 const p=sc.parts;
 if(p.due>.5)return"Due for review — spaced repetition keeps it alive";
 if(p.weak>1.5)return"Weak spot right now, still learnable";
 if(p.stretch>.4)return String(sc.item.level).startsWith("B1")
   ?"B1 stretch — your A2 is solid enough":"A stretch above your comfort zone";
 if(p.novelty>.6)return"New for you — broadens your coverage";
 if(p.weak>.7)return"Shaky area worth another rep";
 return"Steady practice at your level";
}
function adpTie(seed,id){let h=2166136261;const s=seed+"|"+id;
 for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}
 return(h>>>0)/4294967296}
function adpRecommend(catalogue,size,now,seed){
 now=now||Date.now();seed=seed||todayKey();
 const st=adpState(),pr=adpProgression(st,now);
 const scored=catalogue.map(it=>adpScore(it,st,pr,now))
  .sort((x,y)=>(y.total-x.total)||(adpTie(seed,x.item.id)-adpTie(seed,y.item.id)));
 const maxTag=Math.max(2,Math.ceil(size/3)),maxFam=Math.ceil(size*.5),
  maxSkill=Math.max(3,Math.ceil(size*.5)),maxMast=Math.ceil(size*.15);
 const isStretch=sc=>sc.item.difficulty>=pr.ceiling-.5&&sc.parts.tooHard===0;
 const isNovel=sc=>!(st.items[sc.item.id]&&st.items[sc.item.id].seen>0);
 const picked=[],ids=new Set(),tc={},fc={},skc={};let mast=0;
 const fam=t=>String(t).split(":")[0];
 const tryPick=(sc,relax)=>{
  if(ids.has(sc.item.id)||picked.length>=size)return false;
  if(!relax){
   if(sc.item.tags.some(t=>(tc[t]||0)>=maxTag))return false;
   if((fc[fam(sc.item.tags[0])]||0)>=maxFam)return false;
   if((skc[sc.item.skill]||0)>=maxSkill)return false;
   if(sc.allMastered&&mast>=maxMast)return false;}
  picked.push(sc);ids.add(sc.item.id);
  sc.item.tags.forEach(t=>tc[t]=(tc[t]||0)+1);
  fc[fam(sc.item.tags[0])]=(fc[fam(sc.item.tags[0])]||0)+1;
  skc[sc.item.skill]=(skc[sc.item.skill]||0)+1;
  if(sc.allMastered)mast++;return true;};
 let n=0;const sQ=Math.ceil(size*.2),nQ=Math.max(1,Math.ceil(size*.1));
 for(const sc of scored){if(n>=sQ)break;if(isStretch(sc)&&tryPick(sc,false))n++}
 n=picked.filter(isNovel).length;
 for(const sc of scored){if(n>=nQ)break;if(isNovel(sc)&&tryPick(sc,false))n++}
 while(picked.length<size){
  let best=null,bv=-Infinity;
  for(const sc of scored){
   if(ids.has(sc.item.id))continue;
   if(sc.item.tags.some(t=>(tc[t]||0)>=maxTag))continue;
   if((fc[fam(sc.item.tags[0])]||0)>=maxFam)continue;
   if((skc[sc.item.skill]||0)>=maxSkill)continue;
   if(sc.allMastered&&mast>=maxMast)continue;
   const v=sc.total-.55*Math.max(...sc.item.tags.map(t=>tc[t]||0))
     -.3*(fc[fam(sc.item.tags[0])]||0)-.35*(skc[sc.item.skill]||0);
   if(v>bv){bv=v;best=sc}}
  if(!best||!tryPick(best,false))break;}
 for(const sc of scored){if(picked.length>=size)break;tryPick(sc,true)}
 return{progression:pr,picks:picked.map(sc=>({item:sc.item,score:sc.total,
  parts:sc.parts,reason:adpReason(sc,pr)}))};
}
/* Catalogue across everything: grammar feats, skills, course next,
   과제 next/review (unlocked only — suggest, never skip), mistakes,
   rusty words, B1-stretch sentences. */
function adpCatalogue(){
 const cat=[];
 FEATS.filter(f=>!f.key.startsWith("skill:")).forEach((f,i)=>{
  const ord=ORDERED.findIndex(o=>o.key===f.key);
  cat.push({id:"feat:"+f.key,tags:[f.key],skill:"grammar",level:"A2",
   difficulty:2+1.6*(ord/Math.max(ORDERED.length-1,1)),
   title:f.label,sub:f.g+" · Predict drill",act:"feat",feat:f.key});
  cat.push({id:"feat-hard:"+f.key,tags:[f.key],skill:"production",level:"A2-hard",
   difficulty:Math.min(4.3,3+1.3*(ord/Math.max(ORDERED.length-1,1))),
   title:f.label+" (harder)",sub:f.g+" · stretch drill",act:"feat",feat:f.key});});
 [["listen","Listening practice","listening",2.6],["read","Reading practice","reading",2.4],
  ["type","Typing / dictation","dictation",2.8],["speak","Speaking practice","production",3],
  ["fix","Spotting mistakes","grammar",2.7]].forEach(([tab,title,skill,d])=>
  cat.push({id:"skill:"+tab,tags:["skill:"+tab],skill,level:"A2",difficulty:d,
   title,sub:"Practice mode",act:"tab",tab}));
 if((prog.miss||[]).length)cat.push({id:"mistakes",tags:[...new Set(prog.miss.map(m=>m.feat).filter(Boolean))].slice(0,3).length?[...new Set(prog.miss.map(m=>m.feat).filter(Boolean))].slice(0,3):["general"],
  skill:"grammar",level:"A2",difficulty:2.5,title:"Review "+prog.miss.length+" mistakes",
  sub:"Fixing old mistakes is the fastest progress",act:"tab",tab:"mistakes"});
 try{const r=ankiRusty();if(r.length)cat.push({id:"rusty",tags:["vocab:anki"],
  skill:"vocab",level:"A2",difficulty:2.3,title:"Rusty words ("+r.length+")",
  sub:"Words you used to know, coming back",act:"rusty"});}catch(e){}
 try{const b1=AK_SENTS.filter(s=>String(s.level||"").startsWith("B1"));
  if(b1.length&&(window.__ksbB1&&window.__ksbB1.unlocked()))cat.push({id:"b1stretch",tags:["grammar:b1"],skill:"reading",
   level:"B1-stretch",difficulty:4,title:"B1 stretch sentences",
   sub:b1.length+" harder sentences from your deck",act:"tab",tab:"read"});}catch(e){}
 try{const D=window.__COURSE_DATA__,meta=ensureMeta(),c=meta.course||{};
  if(D&&D.lessons){
   {const l=D.lessons.find(x=>(x.n<34||(window.__ksbB1&&window.__ksbB1.unlocked()))&&!((c.lessons||{})[x.n]||{}).completedAt);
    if(l)cat.push({id:"course:lesson"+l.n,tags:["course:lesson"+l.n],skill:"grammar",
     level:"A2",difficulty:2.9,title:"Lesson "+l.n+": "+(l.title||l.topic||""),
     sub:"Course · next lesson",act:"course-lesson",n:l.n});
    else if(!(window.__ksbB1&&window.__ksbB1.unlocked()))cat.push({id:"course:entry",tags:["course:entry"],skill:"production",
     level:"A2",difficulty:3.4,title:"B1 Entry Test",
     sub:"Listening · Reading · Writing · Speaking — unlocks B1",act:"course-entry"});}}
 }catch(e){}
 try{const DATA=window.__KSB_ASSIGNMENTS||[],ai=(ensureMeta().assignments||{}).items||{};
  const passed=id=>!!(ai[id]&&ai[id].passedAt);
  const unlocked=i=>{if(b1LockedAssignment(DATA[i]))return false;
   if(DATA[i]&&DATA[i].drama)return passed(DATA[i].id)||!(DATA[i-1]&&DATA[i-1].drama)||passed(DATA[i-1].id);
   if(DATA[i]&&DATA[i].track)return passed(DATA[i].id)||!(DATA[i-1]&&DATA[i-1].track===DATA[i].track)||passed(DATA[i-1].id);
   return i===0||passed(DATA[i].id)||passed(DATA[i-1].id)};
  DATA.forEach((a,i)=>{
   if(b1LockedAssignment(a))return; /* B1-locked: never recommended */
   const review=passed(a.id)&&ai[a.id].reviewDueAt&&ai[a.id].reviewDueAt<=Date.now();
   if(review||(unlocked(i)&&!passed(a.id)))
    cat.push({id:"asg:"+a.id,tags:["topic:"+String(a.topic||a.channel||"listening").toLowerCase().slice(0,40)],
     skill:"listening",level:a.cefr==="B1 stretch"?"B1":a.cefr==="A2+"?"A2+":"A2",difficulty:1.8+(a.level||2)*.45,
     title:"과제: "+a.title,sub:a.channel+(review?" · review due":" · next assignment"),
     act:"assignment",asgId:a.id});});
 }catch(e){}
 return cat;
}
function adpFocusAreas(n){
 const st=adpState(),now=Date.now();
 return FEATS.filter(f=>!f.key.startsWith("skill:"))
  .map(f=>{const e=adpEff(st.tags[f.key],now);return{f,e}})
  .filter(x=>x.e.evidence>=1&&!adpMastered(x.e))
  .sort((a,b)=>a.e.adj-b.e.adj).slice(0,n||5);
}
function adpGo(item){
 const _sch=window.__ksbSchedule;
 if(_sch&&!_sch.free()&&item.act!=="course-entry"&&item.act!=="course-placement"){
  const _m=item.act==="tab"?item.tab:item.act==="assignment"?"assignments":item.act==="course-lesson"?"course":"predict";
  if(!["dictation","progress","backup","strengths","vocab"].includes(_m)&&!_sch.allowed(_m)){
   if(window.toast)toast("🔒 Next up unlocks "+_sch.unlockText(_m)+" — strict schedule");return}}
 if(item.act==="feat"){showScreen("practice");switchTab("predict");
  try{FORCE_FEAT=item.feat}catch(e){}}
 else if(item.act==="tab"){showScreen("practice");switchTab(item.tab)}
 else if(item.act==="rusty"){showScreen("practice");switchTab("session");
  setTimeout(()=>{const b=$id("ankiRustyStart");if(b)b.click()},80)}
 else if(item.act==="assignment"){showScreen("assignments");
  if(window.__ksbAssignments&&window.__ksbAssignments.open)window.__ksbAssignments.open(item.asgId)}
 else if(item.act==="course-lesson"){showScreen("course");
  if(window.__ksbCourse&&window.__ksbCourse.openLesson)window.__ksbCourse.openLesson(item.n)}
 else if(item.act==="course-entry"||item.act==="course-placement"){
  if(window.__ksbB1Plus&&window.__ksbB1Plus.open)window.__ksbB1Plus.open("entry");else showScreen("course")}
 else showScreen("course");
}
/* Dashboard: Next up for you (top 3, reason each) */
/* Next-up card removed: Home declutter/game wrapper deleted it on every render (dead render + flicker). adpGo stays gated for other callers. */
/* Progress: focus areas */
const _adpRenderProgress=renderProgress;
renderProgress=function(){
 _adpRenderProgress();
 try{
  const pg=$id("pg");if(!pg||pg.querySelector("#adpFocus"))return;
  const st=adpState(),pr=adpProgression(st,Date.now()),focus=adpFocusAreas(5);
  const sec=document.createElement("div");sec.id="adpFocus";
  sec.innerHTML=`<h3 class="pgh">Weak spots</h3>
   <p class="pgsum">Lowest estimated mastery first — tap Practice to drill one.</p>`+
   (focus.length?`<ul class="feats">${focus.map(({f,e})=>`<li class="feat">
     <span class="fdot" aria-hidden="true">!</span>
     <span class="fl">${esc(f.label)}<small>${esc(f.desc)}</small></span>
     <span class="fq">${Math.round(e.adj*100)}%</span>
     <button class="btn sm" type="button" data-adp-feat="${esc(f.key)}">Practice</button></li>`).join("")}</ul>`
    :`<p class="note">No weak spots with enough evidence yet — answer a few questions and this fills in.</p>`);
  const det=pg.querySelector("#pgDetails");
  if(det&&det.parentNode)det.parentNode.insertBefore(sec,det);else pg.appendChild(sec);
  sec.querySelectorAll("[data-adp-feat]").forEach(b=>b.onclick=()=>{
   showScreen("practice");switchTab("predict");try{FORCE_FEAT=b.dataset.adpFeat}catch(e){}});
 }catch(e){}
};
/* Recommended session: engine picks focus feats + skill balance */
const _adpRsPlan=rsPlan;
rsPlan=function(){
 const base=_adpRsPlan();
 try{
  if(!(prog.hist||[]).length)return base;
  const{picks}=adpRecommend(adpCatalogue(),12);
  const feats=picks.filter(p=>p.item.act==="feat").map(p=>p.item.feat);
  const weak=weakFeats(3).map(w=>w.f.key);
  const chosen=[...new Set([...feats,...weak])].slice(0,3);
  let fi=0;
  base.plan=base.plan.map(slot=>slot.kind==="predict"&&chosen[fi]
    ?{...slot,feat:chosen[fi++]}:slot);
  const top=picks[0];
  if(top)base.focus=chosen.length?chosen.map(k=>FEAT[k]?FEAT[k].label:k).join(" · "):base.focus;
  base.adaptiveReason=top?top.reason:null;
 }catch(e){}
 return base;
};
/* Event funnel: recordQuiz covers predict/listen/read/type/speak/fix/RS */
const _adpRecordQuiz=recordQuiz;
recordQuiz=function(key,ok){
 _adpRecordQuiz(key,ok);
 try{
  const skill=key.startsWith("skill:")?({listen:"listening",read:"reading",type:"dictation",speak:"production",fix:"grammar"}[key.slice(6)]||"grammar"):"grammar";
  adpRecord({id:"quiz:"+key,tags:[key],skill,level:"A2",difficulty:2.6},ok?"first":"wrong");
 }catch(e){}
 try{b1CheckCelebrate()}catch(e){}
};
window.__ksbAdaptive={record:adpRecord,recommend:adpRecommend,catalogue:adpCatalogue,
 state:adpState,progression:()=>adpProgression(adpState(),Date.now()),
 focusAreas:adpFocusAreas,eff:adpEff,score:adpScore,go:adpGo,
 _pure:{eff:adpEff,progression:adpProgression,score:adpScore,core:ADP_CORE}};
/* ADAPTIVE-END */

/* ===== Game expansion 2026-12-23: A2 locations, decluttered home =====
   편의점 -> 카페 -> 식당 -> 지하철 -> mixed. Finish 3 missions in a
   location to unlock the next. 8 turns/run (~2 min), no timer, no speaking.
   Question format = original game: English situation prompt, clerk line
   with translation, 3 options, hint after 1st wrong, reveal after 2nd.
   XP only: this module never calls touchStreak/noteAnswerDay. */
(function(){
"use strict";
const LOCS=[
 {id:"store",ko:"편의점",en:"Convenience store",icon:"🏪",who:"점원",goal:"편의점에서 물건을 사요."},
 {id:"cafe",ko:"카페",en:"Café",icon:"☕",who:"점원",goal:"카페에서 음료를 주문해요."},
 {id:"food",ko:"식당",en:"Restaurant",icon:"🍚",who:"점원",goal:"식당에서 음식을 주문해요."},
 {id:"subway",ko:"지하철",en:"Subway",icon:"🚇",who:"직원",goal:"지하철로 여행해요."},
 {id:"health",ko:"병원/약국",en:"Hospital & pharmacy",icon:"🏥",who:"의사",goal:"병원과 약국에서 말해요."},
 {id:"directions",ko:"길 묻기/택시",en:"Directions & taxi",icon:"🚕",who:"기사님",goal:"길을 묻고 택시를 타요."},
 {id:"mix",ko:"모두",en:"Mixed endless",icon:"🎲",who:"점원",goal:"모든 장소에서 연습해요."}
];
const ITEMS={
 store:[["물","병",1000,"water"],["우유","개",1500,"milk"],["주스","병",2000,"juice"],["콜라","병",1500,"cola"],["빵","개",2000,"bread"],["김밥","개",3500,"gimbap"],["라면","개",1500,"ramen"],["과자","개",2000,"snacks"],["아이스크림","개",2500,"ice cream"],["초콜릿","개",1500,"chocolate"],["우산","개",5000,"umbrella"]],
 cafe:[["아메리카노","잔",4500,"Americano"],["카페라떼","잔",5000,"café latte"],["녹차","잔",4500,"green tea"],["홍차","잔",4500,"black tea"],["주스","잔",5500,"juice"],["우유","잔",4000,"milk"],["케이크","개",6000,"cake"],["빵","개",3500,"bread"],["쿠키","개",2500,"cookie"],["물","병",1000,"water"]],
 food:[["김치찌개","개",9000,"kimchi stew",1],["된장찌개","개",9000,"soybean stew",0],["비빔밥","개",10000,"bibimbap",1],["불고기","개",15000,"bulgogi",0],["냉면","개",11000,"cold noodles",0],["떡볶이","개",6000,"tteokbokki",1],["김밥","개",4000,"gimbap",0],["밥","개",1500,"rice",0],["콜라","병",2000,"cola",0],["물","병",1000,"water",0]]
};
const NAT=["","한","두","세","네","다섯","여섯","일곱","여덟","아홉","열"];
const SINO=["","일","이","삼","사","오","육","칠","팔","구"];
const COUNTERS=["개","병","잔","명","장"];
const STATIONS=["서울역","강남역","홍대입구역","명동역","잠실역","건대입구역","신촌역","왕십리역"];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const won=n=>n+"원";
function state(){
 const m=ensureMeta();
 if(!m.game2||typeof m.game2!=="object")m.game2={};
 const g=m.game2;
 if(!g.loc||typeof g.loc!=="object")g.loc={};
 LOCS.forEach(l=>{if(!g.loc[l.id])g.loc[l.id]={done:0,best:0,tier:1,recent:[]}});
 if(typeof g.best!=="number")g.best=0;
 return g;
}
function unlocked(id){
 if(id==="store")return true;
 try{return treeState().unlockedNodes.some(n=>n.startsWith(id))}catch(e){}
 const g=state(),i=LOCS.findIndex(l=>l.id===id);
 if(i<=0)return true;
 return (g.loc[LOCS[i-1].id].done||0)>=3;
}
function turn(o){ // opts: [{t,why}] first is correct; old format = 3 options
 const chosen=[o.opts[0]].concat(shuffle(o.opts.slice(1)).slice(0,2));
 const opts=shuffle(chosen.map((x,i)=>({t:x.t,why:x.why||"",ok:i===0})));
 return{who:o.who||"",say:o.say||"",sayEn:o.sayEn||"",sit:o.sit||o.hint,goalKo:o.goalKo,hint:o.hint,why:o.why,en:o.en||o.hint,
  opts:opts.map(x=>x.t),whys:opts.map(x=>x.why),ans:opts.findIndex(x=>x.ok),feat:o.feat||"level:polite"};
}
const topicP=w=>{const c=w.charCodeAt(w.length-1);return (c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28)?"은":"는"};
const subjP=w=>{const c=w.charCodeAt(w.length-1);return (c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28)?"이":"가"};
function qtyTurn(loc,item,q,who){
 const[name,counter,,en]=item;
 const enQ=q===1?en:({cake:"cakes",cookie:"cookies",umbrella:"umbrellas",snacks:"snacks","ice cream":"ice creams"}[en]||en);
 const wrongC=shuffle(COUNTERS.filter(c=>c!==counter)).slice(0,2);
 return turn({who,goalKo:"주문해요.",sit:`Order: ${en}, ${q} please.`,hint:`Order ${q} ${enQ}. People/things use native numbers + the right counter (${counter} here).`,
  why:`${name} ${NAT[q]} ${counter} 주세요 — native number + ${counter}.`,
  en:`${q} ${enQ}, please.`,
  opts:[{t:`${name} ${NAT[q]} ${counter} 주세요.`},
   {t:`${name} ${NAT[q]} ${wrongC[0]} 주세요.`,why:`${wrongC[0]} is the wrong counter for ${en} — ${counter} is the counter used here.`},
   {t:`${name} ${SINO[q]} ${counter} 주세요.`,why:`Counters take native numbers (${NAT[q]}), not Sino-Korean (${SINO[q]}).`},
   {t:`${name} ${NAT[q===9?8:q+1]} ${counter} 주세요.`,why:`That is ${q===9?8:q+1}, not ${q}.`}]});
}
function shopTurns(loc,mastery){
 const L=LOCS.find(x=>x.id===loc),g=state(),tier=mastery?3:(g.loc[loc].tier||1);
 const items=shuffle(ITEMS[loc].slice()),a=items[0],b=items[1];
 const maxQ=tier===1?3:tier===2?5:9;
 const qa=ri(1,maxQ),qb=ri(1,tier===1?2:maxQ);
 const turns=[];
 turns.push(turn({who:L.who,say:"안녕하세요!",sayEn:"Hello!",goalKo:"물건이 있는지 물어봐요.",
  hint:`Ask if they have ${a[3]}.`,why:"있어요? = “Do you have…?”",en:`Do you have ${a[3]}?`,
  opts:[{t:`${a[0]}${subjP(a[0])} 있어요?`},{t:`${a[0]}${topicP(a[0])} 얼마예요?`,why:"얼마예요 asks the price, not if they have it."},
   {t:`${a[0]}${topicP(a[0])} 어디예요?`,why:"어디예요 asks where, not if they have it."},
   {t:`${a[0]}${topicP(a[0])} 누구예요?`,why:"누구예요 asks who a person is."}]}));
 turns.push(qtyTurn(loc,a,qa,L.who));
 if(loc==="cafe"){
  const drink=items.find(x=>x[1]==="잔")||a;
  const hot=Math.random()<.5,mod=hot?"따뜻한":"차가운",other=hot?"차가운":"따뜻한";
  turns.push(turn({who:L.who,say:"따뜻하게 드릴까요? 차갑게 드릴까요?",sayEn:"Hot or cold?",goalKo:"음료를 주문해요.",
   hint:`Say you want it ${hot?"hot":"cold"}.`,why:`${mod} = ${hot?"hot/warm":"cold"} before the drink.`,en:`${hot?"Hot":"Cold"}, please.`,
   opts:[{t:`${mod} ${drink[0]} 주세요.`},{t:`${other} ${drink[0]} 주세요.`,why:`${other} means ${hot?"cold":"hot/warm"} — the opposite.`},
    {t:`${mod} ${drink[0]} 어디예요?`,why:"어디예요 asks where it is, it does not order."},
    {t:`${mod} ${drink[0]} 누구예요?`,why:"누구예요 is for people."}]}));
 }else if(loc==="food"){
  const spicy=a[4]===1;
  turns.push(turn({who:L.who,say:a[0]+topicP(a[0])+(spicy?" 매워요.":" 안 매워요."),sayEn:"The "+a[3]+(spicy?" is spicy.":" is not spicy."),goalKo:"음식에 대해 말해요.",
   hint:spicy?"Say: it is spicy, it is okay.":"Say: it is not spicy.",
   why:spicy?"매워요 = spicy. 괜찮아요 = it is okay.":"안 매워요 = not spicy (안 + adjective).",
   en:spicy?"It is spicy. It is okay.":"It is not spicy.",
   opts:spicy?[{t:"매워요. 괜찮아요."},{t:"안 매워요.",why:"안 매워요 means not spicy — but this dish is spicy."},
     {t:"매워요. 누구예요?",why:"누구예요 asks who a person is."},{t:"차가워요. 괜찮아요.",why:"차가워요 means cold, not spicy."}]
    :[{t:"안 매워요."},{t:"매워요.",why:"매워요 means spicy — this dish is not spicy."},
     {t:"안 차가워요.",why:"차가워요 is about temperature, not spiciness."},{t:"누구예요?",why:"누구예요 asks who a person is."}]}));
 }else{
  turns.push(turn({who:L.who,say:"봉투 필요하세요?",sayEn:"Do you need a bag?",goalKo:"대답해요.",
   hint:"Say: yes, please give me one.",why:"네, 주세요 = yes, please.",en:"Yes, please.",
   opts:[{t:"네, 주세요."},{t:"아니요, 괜찮아요.",why:"That politely says no — you want the bag."},
    {t:"봉투 맛있어요.",why:"맛있어요 means delicious — a bag is not food."},
    {t:"봉투 어디예요?",why:"어디예요 asks where the bag is."}]}));
 }
 turns.push(qtyTurn(loc,b,qb,L.who));
 turns.push(turn({who:L.who,say:`${a[0]} ${won(a[2])}, ${b[0]} ${won(b[2])}이에요.`,sayEn:`${a[3]} is ${a[2]} won, ${b[3]} is ${b[2]} won.`,goalKo:"둘 다 사요.",
  hint:"Say: I will take both, please.",
  why:"둘 다 주세요 = both, please. 둘 = two, 다 = all/both.",en:"Both, please.",
  opts:[{t:"둘 다 주세요."},{t:"하나만 주세요.",why:"하나만 means only one — you want both."},
   {t:"안 사요.",why:"안 사요 means you will not buy it."},
   {t:"누구예요?",why:"누구예요 asks who a person is."}]}));
 const card=Math.random()<.5;
 turns.push(turn({who:L.who,say:"카드예요? 현금이에요?",sayEn:"Card or cash?",goalKo:"계산해요.",
  hint:card?"Say you will pay by card.":"Say you will pay in cash.",
  why:card?"카드로 계산해 주세요 — 로 = by/with.":"현금으로 계산해 주세요 — 으로 after a consonant.",
  en:card?"By card, please.":"In cash, please.",
  opts:card?[{t:"카드로 계산해 주세요."},{t:"현금으로 계산해 주세요.",why:"현금 is cash — you are paying by card."},
    {t:"카드 주세요.",why:"카드 주세요 asks them to give you a card."},
    {t:"카드 어디예요?",why:"어디예요 asks where the card is."}]
   :[{t:"현금으로 계산해 주세요."},{t:"카드로 계산해 주세요.",why:"카드 is card — you are paying in cash."},
    {t:"현금 주세요.",why:"현금 주세요 asks them to give you cash."},
    {t:"현금 누구예요?",why:"누구예요 asks who a person is."}]}));
 if(loc==="food"){
  const ppl=ri(1,tier===1?3:5);
  turns.push(turn({who:L.who,say:"몇 명이에요?",sayEn:"How many people?",sit:`Say: ${ppl} ${ppl===1?"person":"people"}.`,goalKo:"대답해요.",
   hint:`Say: ${ppl} ${ppl===1?"person":"people"}. People use 명.`,
   why:`${NAT[ppl]} 명이에요 — people are counted with 명.`,en:`${ppl} ${ppl===1?"person":"people"}.`,
   opts:[{t:`${NAT[ppl]} 명이에요.`},{t:`${NAT[ppl]} 개예요.`,why:"개 counts things, not people."},
    {t:`${SINO[ppl]} 명이에요.`,why:`명 takes native numbers: ${NAT[ppl]}.`},
    {t:`${NAT[ppl===5?4:ppl+1]} 명이에요.`,why:"Wrong number of people."}]}));
 }else if(loc==="cafe"){
  const here=Math.random()<.5;
  turns.push(turn({who:L.who,say:"여기서 드시겠어요?",sayEn:"Eating here?",goalKo:"대답해요.",
   hint:here?"Say: yes, I eat here.":"Say: takeaway, please.",
   why:here?"여기서 먹어요 = I eat here (에서 = place of action).":"포장해 주세요 = takeaway, please.",
   en:here?"Yes, here.":"Takeaway, please.",
   opts:here?[{t:"네, 여기서 먹어요."},{t:"포장해 주세요.",why:"포장해 주세요 is takeaway — you are staying."},
     {t:"여기 어디예요?",why:"어디예요 asks where here is."},{t:"여기 누구예요?",why:"누구예요 asks who."}]
    :[{t:"포장해 주세요."},{t:"네, 여기서 먹어요.",why:"That says you eat here — you want takeaway."},
     {t:"포장 어디예요?",why:"어디예요 asks where."},{t:"포장 누구예요?",why:"누구예요 asks who."}]}));
 }else{
  turns.push(turn({who:L.who,say:"영수증 필요하세요?",sayEn:"Do you need a receipt?",goalKo:"대답해요.",
   hint:"Say: no, it is fine.",why:"아니요, 괜찮아요 politely declines.",en:"No, it is fine.",
   opts:[{t:"아니요, 괜찮아요."},{t:"네, 영수증 맛있어요.",why:"맛있어요 means delicious — a receipt is not food."},
    {t:"영수증 어디예요?",why:"어디예요 asks where the receipt is."},
    {t:"영수증 누구예요?",why:"누구예요 asks who."}]}));
 }
 turns.push(turn({who:L.who,say:"여기 있어요.",sayEn:"Here you are.",goalKo:"인사해요.",
  hint:"Say thank you as you leave.",why:"감사합니다 is the polite thank-you for staff.",en:"Thank you.",
  opts:[{t:"감사합니다."},{t:"미안합니다.",why:"미안합니다 means sorry."},
   {t:"축하합니다.",why:"축하합니다 means congratulations."},
   {t:"안녕히 가세요.",why:"안녕히 가세요 is what staff say to you as you leave."}]}));
 return turns;
}
function subwayTurns(mastery){
 const g=state(),tier=mastery?3:(g.loc.subway.tier||1);
 const dest=pick(STATIONS),transfer=pick(STATIONS.filter(s=>s!==dest));
 const line=ri(1,9),exit=ri(1,8),tickets=mastery?ri(6,9):ri(1,tier===1?3:5),fare=1500;
 const left=Math.random()<.5,dir=left?"왼쪽":"오른쪽",other=left?"오른쪽":"왼쪽";
 const turns=[];
 turns.push(turn({who:"직원",say:"안녕하세요!",sayEn:"Hello!",goalKo:"가고 싶은 곳을 말해요.",
  hint:`Say you want to go to ${dest}.`,why:"-에 가고 싶어요 = I want to go to…",en:`I want to go to ${dest}.`,
  opts:[{t:`${dest}에 가고 싶어요.`},{t:`${dest}에서 가고 싶어요.`,why:"에서 is where an action happens — destination takes 에."},
   {t:`${dest}을 가고 싶어요.`,why:"Destination takes 에, not 을."},
   {t:`${dest} 누구예요?`,why:"누구예요 asks who a person is."}]}));
 turns.push(turn({who:"직원",say:dest+"에 가요.",sayEn:"It goes to "+dest+".",goalKo:"호선을 물어봐요.",
  hint:"Ask which line it is.",why:"몇 호선이에요? = which line is it?",en:"Which line is it?",
  opts:[{t:"몇 호선이에요?"},{t:"몇 명이에요?",why:"몇 명 counts people."},
   {t:"몇 개예요?",why:"몇 개 counts things."},{t:"누구예요?",why:"누구예요 asks who."}]}));
 turns.push(turn({who:"직원",say:line+"호선이에요.",sayEn:"It is line "+line+".",sit:`Buy ${tickets} ticket${tickets===1?"":"s"}.`,goalKo:"표를 사요.",
  hint:`Buy ${tickets} ticket${tickets===1?"":"s"}. Tickets use 장.`,
  why:`표 ${NAT[tickets]} 장 주세요 — tickets are counted with 장.`,en:`${tickets} ticket${tickets===1?"":"s"}, please.`,
  opts:[{t:`표 ${NAT[tickets]} 장 주세요.`},{t:`표 ${NAT[tickets]} 개 주세요.`,why:"표 is flat — it takes 장, not 개."},
   {t:`표 ${NAT[tickets]} 명 주세요.`,why:"명 counts people."},
   {t:`표 ${SINO[tickets]} 장 주세요.`,why:`장 takes native numbers: ${NAT[tickets]}.`}]}));
 turns.push(turn({who:"직원",say:"표 한 장에 "+won(fare)+"이에요.",sayEn:"One ticket is "+won(fare)+".",goalKo:"카드로 계산해요.",
  hint:"Say you will pay by card.",
  why:"카드로 계산해 주세요 — 로 = by/with.",en:"By card, please.",
  opts:[{t:"카드로 계산해 주세요."},{t:"현금으로 계산해 주세요.",why:"현금 is cash — you are paying by card."},
   {t:"카드 주세요.",why:"카드 주세요 asks them to give you a card."},
   {t:"카드 어디예요?",why:"어디예요 asks where the card is."}]}));
 turns.push(turn({who:"직원",say:transfer+"에서 환승해요.",sayEn:"You transfer at "+transfer+".",goalKo:"환승을 말해요.",
  hint:`Say you transfer at ${transfer}.`,why:"-에서 환승해요 = transfer at…",en:`I transfer at ${transfer}.`,
  opts:[{t:`${transfer}에서 환승해요.`},{t:`${transfer}에 환승해요.`,why:"Transfer happens at a place: 에서, not 에."},
   {t:`${transfer}을 환승해요.`,why:"Place of action takes 에서."},
   {t:`${transfer} 누구예요?`,why:"누구예요 asks who."}]}));
 turns.push(turn({who:"직원",say:dest+"에 도착해요.",sayEn:"You arrive at "+dest+".",goalKo:"출구를 물어봐요.",
  hint:"Ask which exit number.",why:"몇 번 출구예요? = which exit?",en:"Which exit?",
  opts:[{t:"몇 번 출구예요?"},{t:"몇 명 출구예요?",why:"명 counts people; exits use 번."},
   {t:"몇 개 출구예요?",why:"개 counts things; exits use 번."},
   {t:"누구 출구예요?",why:"누구 asks who."}]}));
 turns.push(turn({who:"직원",say:exit+"번 출구예요. "+dir+"으로 가세요.",sayEn:"Exit "+exit+". Go "+(left?"left":"right")+".",goalKo:"방향을 말해요.",
  hint:`Say you go to the ${left?"left":"right"}.`,why:`${dir}으로 가요 = go to the ${left?"left":"right"} (으로 = direction).`,
  en:`I go ${left?"left":"right"}.`,
  opts:[{t:`${dir}으로 가요.`},{t:`${other}으로 가요.`,why:`${other} is the ${left?"right":"left"} — wrong way.`},
   {t:`${dir}에서 가요.`,why:"Direction takes 으로, not 에서."},
   {t:`${dir} 누구예요?`,why:"누구예요 asks who."}]}));
 turns.push(turn({who:"직원",say:"여기예요. "+dest+"이에요.",sayEn:"Here it is. This is "+dest+".",goalKo:"인사해요.",
  hint:"Say thank you.",why:"감사합니다 — polite thank-you.",en:"Thank you.",
  opts:[{t:"감사합니다."},{t:"미안합니다.",why:"미안합니다 means sorry."},
   {t:"축하합니다.",why:"축하합니다 means congratulations."},
   {t:"얼마예요?",why:"얼마예요 asks a price — you already arrived."}]}));
 return turns;
}
const SCENARIO_TURNS={"directions":[{"en":"Where is the subway station?","hint":"지하철역이 + 어디예요?","opts":[{"t":"지하철역이 어디예요?"},{"t":"지하철역을 어디예요.","why":"을/를 marks an object; the station is the subject here, so use 이."},{"t":"지하철역에 어디예요?","why":"에 marks a location you go to or are at; it cannot mark the subject of 어디예요."},{"t":"지하철역이 어디세요?","why":"어디세요 is honorific and used for a person, not for a place."}],"say":"네, 무슨 일이세요?","sayEn":"Yes, how can I help?","sit":"Ask where the subway station is.","who":"행인","why":"The place you ask about is the subject, so it takes 이/가: 지하철역이 어디예요?"},{"en":"How do I get to the museum?","hint":"박물관에 + 어떻게 가요?","opts":[{"t":"박물관에 어떻게 가요?"},{"t":"박물관을 어떻게 가요?","why":"A destination takes 에, not the object marker 을/를."},{"t":"박물관에 어떻게 갔어요?","why":"갔어요 is past tense, asking how someone went, not how to get there."},{"t":"박물관에 어떻게 가세요?","why":"가세요 asks about the other person's trip; you are asking about your own route."}],"say":"어디 가세요?","sayEn":"Where are you going?","sit":"Ask how to get to the museum.","who":"행인","why":"The destination takes 에 with 가다: 박물관에 어떻게 가요?"},{"en":"Should I go left at the bank?","hint":"은행에서 + 왼쪽으로 가면 돼요?","opts":[{"t":"은행에서 왼쪽으로 가면 돼요?"},{"t":"은행에 왼쪽으로 가면 돼요?","why":"은행에 means 'to the bank'; for turning at the bank, use 에서."},{"t":"은행에서 왼쪽에 가면 돼요?","why":"Direction takes 으로, not 에: 왼쪽으로 가다."},{"t":"은행에서 왼쪽을 가면 돼요?","why":"왼쪽 is a direction here, not an object, so 을/를 is wrong."}],"say":"저기 은행 보이세요?","sayEn":"Can you see that bank over there?","sit":"Ask if you should go left at the bank.","who":"행인","why":"에서 marks the place where the action happens, and direction takes 으로: 왼쪽으로."},{"en":"Please go right here.","hint":"여기서 + 오른쪽으로 가 주세요","opts":[{"t":"여기서 오른쪽으로 가 주세요."},{"t":"여기서 오른쪽에 가 주세요.","why":"에 marks a destination point; a direction like 오른쪽 takes 으로."},{"t":"여기서 오른쪽을 가 주세요.","why":"오른쪽 is not an object of 가다, so 을/를 is wrong."},{"t":"여기서 오른쪽으로 가 주셨어요.","why":"주셨어요 is past tense, 'you went', not a request."}],"say":"네, 어디로 갈까요?","sayEn":"Yes, which way shall we go?","sit":"Tell the driver to go right here, please.","who":"기사님","why":"Direction takes 으로: 오른쪽으로. 가 주세요 politely asks the driver to go that way for you."},{"en":"Yes, please go straight.","hint":"똑바로 + 가 주세요","opts":[{"t":"네, 똑바로 가 주세요."},{"t":"네, 똑바로를 가 주세요.","why":"똑바로 is an adverb, not a noun object, so it takes no 을/를."},{"t":"네, 똑바로에 가 주세요.","why":"에 goes on place nouns; the adverb 똑바로 takes no particle."},{"t":"네, 똑바로 가 주셨어요.","why":"주셨어요 is past tense; a request needs 주세요."}],"say":"똑바로 갈까요?","sayEn":"Shall I go straight?","sit":"Say yes, please go straight.","who":"기사님","why":"똑바로 is an adverb meaning 'straight'; it takes no particle before 가 주세요."},{"en":"Please stop here.","hint":"여기서 + 세워 주세요","opts":[{"t":"여기서 세워 주세요."},{"t":"여기를 세워 주세요.","why":"여기 is the place where the stopping happens, not the object being stopped, so 를 is wrong."},{"t":"여기서 세워 주셨어요.","why":"주셨어요 is past tense, 'you stopped', not a request."},{"t":"여기서 서 주세요.","why":"서다 means a person stands; for stopping a car, use 세우다."}],"say":"다 왔어요.","sayEn":"We are almost there.","sit":"Ask the driver to stop the car here, please.","who":"기사님","why":"세우다 means 'to stop a vehicle'. 여기서 세워 주세요 is the standard way to ask a driver to pull over."},{"en":"Please go to the airport.","hint":"공항까지 + 가 주세요","opts":[{"t":"공항까지 가 주세요."},{"t":"공항부터 가 주세요.","why":"부터 means 'from', so this says to start from the airport."},{"t":"공항까지를 가 주세요.","why":"까지 already marks the destination; adding 를 after it is wrong."},{"t":"공항까지 가 주셨어요.","why":"주셨어요 is past tense; a request needs 주세요."}],"say":"어디까지 가세요?","sayEn":"How far are you going?","sit":"Ask the driver to go to the airport, please.","who":"기사님","why":"까지 means 'as far as / to' and is the standard particle for a taxi destination: 공항까지."},{"en":"How long does it take to get to the airport?","hint":"공항까지 + 얼마나 걸려요?","opts":[{"t":"공항까지 얼마나 걸려요?"},{"t":"공항까지 얼마나 걸렸어요?","why":"걸렸어요 is past tense, asking how long it already took."},{"t":"공항까지 몇 걸려요?","why":"몇 needs a counter after it; for duration use 얼마나."},{"t":"공항까지 얼마나 걸리세요?","why":"걸리세요 is honorific for a person; time taking is not honored."}],"say":"네, 출발할게요.","sayEn":"Okay, we will get going.","sit":"Ask how long it takes to get to the airport.","who":"기사님","why":"걸리다 means 'to take time'. Ask about duration with 얼마나 걸려요."},{"en":"Is it far from here?","hint":"여기서 + 멀어요?","opts":[{"t":"여기서 멀어요?"},{"t":"여기를 멀어요?","why":"멀다 describes distance, not an action on an object, so 를 is wrong."},{"t":"여기서 멀으세요?","why":"멀으세요 is not a form; 멀다 has no honorific like this for a place."},{"t":"여기서 멀었어요?","why":"멀었어요 is past tense; you are asking about the distance now."}],"say":"역은 저쪽이에요.","sayEn":"The station is over that way.","sit":"Ask if it is far from here.","who":"행인","why":"Distance from a place uses 에서: 여기서 멀어요?"},{"en":"That is a relief because it is close.","hint":"가까워서 + 다행이에요","opts":[{"t":"가까워서 다행이에요."},{"t":"가까워서 다행이세요.","why":"다행이세요 would honor a person; a situation takes 다행이에요."},{"t":"가까워서 다행을이에요.","why":"다행이에요 is a fixed expression; no 을/를 goes inside it."},{"t":"가까워서 다행이었어요.","why":"다행이었어요 is past tense, 'it was a relief'; you mean right now."}],"say":"아니요, 가까워요.","sayEn":"No, it is close.","sit":"Say that is a relief because it is close.","who":"행인","why":"아서/어서 gives a reason: 가까워서 다행이에요, 'it is a relief because it is close'."},{"en":"Is the pharmacy across the street?","hint":"약국이 + 길 건너편에 있어요?","opts":[{"t":"약국이 길 건너편에 있어요?"},{"t":"약국을 길 건너편에 있어요?","why":"약국 is the subject of 있어요, so it takes 이, not 을."},{"t":"약국이 길 건너편을 있어요?","why":"A location takes 에 with 있다, not the object marker 을/를."},{"t":"약국이 길 건너편으로 있어요?","why":"으로 marks direction of movement; a fixed location takes 에."}],"say":"약국 찾으세요?","sayEn":"Are you looking for a pharmacy?","sit":"Ask if the pharmacy is across the street.","who":"행인","why":"건너편 means 'the opposite side'. A location takes 에 with 있어요: 건너편에 있어요."},{"en":"Should I cross the street at the traffic light?","hint":"신호등에서 + 길을 건너면 돼요?","opts":[{"t":"신호등에서 길을 건너면 돼요?"},{"t":"신호등에 길을 건너면 돼요?","why":"The place where an action happens takes 에서, not 에."},{"t":"신호등에서 길에 건너면 돼요?","why":"길 is what you cross, so it takes the object marker 을, not 에."},{"t":"신호등에서 길을 건너면 되세요?","why":"되세요 is honorific for the other person; for your own route use 돼요."}],"say":"저기 신호등 보이세요?","sayEn":"Can you see that traffic light over there?","sit":"Ask if you should cross the street at the traffic light.","who":"행인","why":"에서 marks where you cross, and 길 is the object of 건너다, so it takes 을: 길을 건너면 돼요."}],"health":[{"en":"I want to make an appointment for tomorrow.","hint":"내일 + 예약하고 싶어요","opts":[{"t":"내일 예약하고 싶어요."},{"t":"내일을 예약하고 싶어요.","why":"내일 is a time word here, not an object, so 을/를 is wrong."},{"t":"내일 예약하고 싶으세요.","why":"싶으세요 is honorific and asks about the other person, not about you."},{"t":"내일 예약했어요.","why":"예약했어요 is past tense: 'I already made an appointment', not 'I want to make one'."}],"say":"안녕하세요. 예약하셨어요?","sayEn":"Hello. Did you make an appointment?","sit":"Say you want to make an appointment for tomorrow.","who":"직원","why":"Time words like 내일 usually take no particle. 예약하고 싶어요 means 'I want to make an appointment'."},{"en":"Yes, I have insurance.","hint":"보험 + 이/가 + 있어요","opts":[{"t":"네, 보험이 있어요."},{"t":"네, 보험을 있어요.","why":"있다 is not a transitive verb, so the thing you have takes 이/가, not 을/를."},{"t":"네, 보험에 있어요.","why":"보험에 있어요 would mean you are located in the insurance; 에 marks location."},{"t":"네, 보험이 있으세요.","why":"있으세요 is the honorific form used to ask about the other person."}],"say":"보험이 있으세요?","sayEn":"Do you have insurance?","sit":"Say yes, you have insurance.","who":"직원","why":"With 있다/없다, the thing you have takes 이/가: 보험이 있어요."},{"en":"My head hurts.","hint":"머리 + 이/가 + 아파요","opts":[{"t":"머리가 아파요."},{"t":"머리를 아파요.","why":"아프다 describes a state, so the hurting body part takes 이/가, not the object marker 을/를."},{"t":"머리에 아파요.","why":"에 marks a location or destination; it does not mark the subject of 아프다."},{"t":"머리가 아프세요.","why":"아프세요 is honorific and describes the other person's pain, not yours."}],"say":"어디가 아프세요?","sayEn":"Where does it hurt?","sit":"Tell the doctor your head hurts.","who":"의사","why":"The body part that hurts is the subject, so it takes 이/가: 머리가 아파요."},{"en":"My stomach hurts too.","hint":"배 + 도 + 아파요","opts":[{"t":"배도 아파요."},{"t":"배를도 아파요.","why":"도 replaces the subject marker; you cannot stack 을/를 and 도 like this."},{"t":"배에도 아파요.","why":"배에도 means 'in the stomach too', which does not fit 아프다 here."},{"t":"배도 아프세요.","why":"아프세요 is honorific for the other person; for yourself use 아파요."}],"say":"다른 곳도 아프세요?","sayEn":"Does anywhere else hurt?","sit":"Say your stomach hurts too.","who":"의사","why":"도 means 'too/also' and replaces 이/가: 배도 아파요."},{"en":"My throat hurts and I have a cough.","hint":"목이 아프고 + 기침이 나요","opts":[{"t":"목이 아프고 기침이 나요."},{"t":"목을 아프고 기침을 나요.","why":"Both 목 and 기침 are subjects here, so they take 이/가, not 을/를."},{"t":"목이 아프고 기침에 나요.","why":"에 marks location; 기침 needs the subject marker 이 before 나요."},{"t":"목이 아프고 기침이 나세요.","why":"나세요 is honorific for a person; a cough is not honored."}],"say":"증상이 어떠세요?","sayEn":"What are your symptoms?","sit":"Say your throat hurts and you have a cough.","who":"의사","why":"고 connects two facts. A cough 'comes out' with 기침이 나요, with 이/가 on 기침."},{"en":"Yes, I have had a fever since last night.","hint":"어젯밤부터 + 열이 나요","opts":[{"t":"네, 어젯밤부터 열이 나요."},{"t":"네, 어젯밤까지 열이 나요.","why":"까지 means 'until', the opposite direction from 'since'."},{"t":"네, 어젯밤부터 열을 나요.","why":"열 is the subject of 나다 here, so it takes 이, not 을."},{"t":"네, 어젯밤부터 열이 나세요.","why":"나세요 is honorific for a person; a fever is not honored, so use 나요."}],"say":"열도 나세요?","sayEn":"Do you have a fever too?","sit":"Say yes, you have had a fever since last night.","who":"의사","why":"부터 means 'since/from'. 열이 나다 is the fixed expression for having a fever."},{"en":"It has hurt since two days ago.","hint":"이틀 전부터 + 아파요","opts":[{"t":"이틀 전부터 아파요."},{"t":"이틀 전에서부터 아파요.","why":"에서부터 is not used after a time expression like 이틀 전; just use 전부터."},{"t":"이틀 전까지 아파요.","why":"까지 means 'until two days ago', not 'since two days ago'."},{"t":"이틀 전에 아팠어요.","why":"이틀 전에 아팠어요 means 'it hurt two days ago', a finished past event, not ongoing since then."}],"say":"언제부터 아프셨어요?","sayEn":"Since when have you been hurting?","sit":"Say it has hurt since two days ago.","who":"의사","why":"Answer 언제부터 with a time plus 부터: 이틀 전부터. No extra particle goes between 전 and 부터."},{"en":"Yes, here is the prescription.","hint":"여기 + 처방전이 있어요","opts":[{"t":"네, 여기 처방전이 있어요."},{"t":"네, 여기 처방전을 있어요.","why":"있다 takes 이/가 on the existing thing, not the object marker 을/를."},{"t":"네, 여기 처방전이 있으세요.","why":"있으세요 asks about the other person; you are talking about your own prescription."},{"t":"네, 여기 처방전이에요.","why":"처방전이에요 means 'this is a prescription'; it does not say you have one here."}],"say":"처방전이 있으세요?","sayEn":"Do you have a prescription?","sit":"Say yes, here is the prescription.","who":"약사","why":"The thing that exists takes 이/가 with 있어요: 처방전이 있어요."},{"en":"Cold medicine, please.","hint":"감기약 + 주세요","opts":[{"t":"감기약 주세요."},{"t":"감기약이 주세요.","why":"이/가 marks a subject; the medicine you are asking for is not the subject of 주세요."},{"t":"감기약 드세요.","why":"드세요 means 'please eat/take it', telling the pharmacist to take the medicine."},{"t":"감기약 주셨어요.","why":"주셨어요 is past tense, 'you gave it', not a request."}],"say":"다른 거 필요하세요?","sayEn":"Do you need anything else?","sit":"Ask for cold medicine, please.","who":"약사","why":"주세요 means 'please give me'. The object marker 을/를 is often dropped in short requests like 감기약 주세요."},{"en":"How many times a day should I take it?","hint":"하루에 몇 번 + 먹어야 해요?","opts":[{"t":"하루에 몇 번 먹어야 해요?"},{"t":"하루에 몇 개 먹어야 해요?","why":"개 counts things like pills; 몇 개 asks how many pills, not how many times."},{"t":"하루로 몇 번 먹어야 해요?","why":"하루에 is the fixed phrase for 'per day'; 로 marks direction or means, not frequency."},{"t":"하루에 몇 번 먹었어요?","why":"먹었어요 is past tense, asking how many times you already took it."}],"say":"이 약을 드세요.","sayEn":"Please take this medicine.","sit":"Ask how many times a day you should take it.","who":"약사","why":"Frequency uses 번 (times): 하루에 몇 번. 먹어야 해요 asks what you should do."},{"en":"Okay, I will take it after meals.","hint":"식후에 + 먹을게요","opts":[{"t":"네, 식후에 먹을게요."},{"t":"네, 식후를 먹을게요.","why":"식후 is a time, not something you eat, so 을/를 is wrong; use 에."},{"t":"네, 식전에 먹을게요.","why":"식전 means 'before a meal', the opposite of 식후."},{"t":"네, 식후에 드세요.","why":"드세요 tells the other person to take it; for your own intention use 먹을게요."}],"say":"하루에 세 번 드세요.","sayEn":"Take it three times a day.","sit":"Confirm that you will take it after meals.","who":"약사","why":"식후 means 'after a meal' and takes 에 for time: 식후에. 먹을게요 states your intention."},{"en":"No, I have no allergies.","hint":"알레르기가 + 없어요","opts":[{"t":"아니요, 알레르기가 없어요."},{"t":"아니요, 알레르기를 없어요.","why":"없다 is not transitive; 알레르기 takes 가, not 를."},{"t":"아니요, 알레르기가 아니에요.","why":"아니에요 means 'it is not an allergy', which answers a different question."},{"t":"아니요, 알레르기가 없으세요.","why":"없으세요 is the honorific form for asking about the other person."}],"say":"알레르기가 있으세요?","sayEn":"Do you have any allergies?","sit":"Say no, you have no allergies.","who":"약사","why":"없다 works like 있다: the missing thing takes 이/가, so 알레르기가 없어요."}]};
function scenarioTurns(loc){return shuffle(SCENARIO_TURNS[loc].slice()).slice(0,8).map(t=>turn({who:t.who,say:t.say,sayEn:t.sayEn,sit:t.sit,hint:t.hint,why:t.why,en:t.en,goalKo:t.en,opts:t.opts}));}
function startScenario(loc){run={loc,node:null,mastery:false,corrupted:false,failed:false,turns:makeTurns(loc),i:0,stars:0,attempts:0,xp:0,missed:0,done:false,answered:null,hintShown:false,firstTry:[],pointsEarned:0,masteryStars:0};game=run;renderGame();}
function makeTurns(loc,mastery){
 if(loc==="subway")return subwayTurns(mastery);
 if(loc==="health"||loc==="directions")return scenarioTurns(loc);
 if(loc==="mix"){
  const all=["store","cafe","food","subway","health","directions"].map(id=>makeTurns(id,mastery));
  return shuffle(all.flatMap(ts=>ts.slice(0,2)).concat(all.flatMap(ts=>ts.slice(4,6)))).slice(0,8);
 }
 return shopTurns(loc,mastery);
}
let run=null;
function bestText(){
 const g=state();
 if(g.best){const b=Math.min(8,g.best);return "Best: "+"★".repeat(b)+"☆".repeat(8-b)+" ("+g.best+(g.best>8?"/12 B1":"/8")+")"}
 const legacy=ensureMeta().gameBest||0;
 return legacy?"Best: "+"★".repeat(legacy)+"☆".repeat(6-legacy)+" ("+legacy+"/6)":"No finished mission yet";
}
/* Skill tree v2 (PoE2 style, user picks 2026-12-23): 41 mission nodes,
   4 place branches from center root, every node is a mission, points
   earned by finishing missions, CLICK an available node to unlock it
   (burst + confetti + unlock sound), no respec, keystone at each branch
   end = bigger harder B1 mission (labelled B1, explicit exception to
   A2 game content), taegeuk red/blue. */
const BRANCH_COLOR={store:"#cd2e3a",food:"#cd2e3a",cafe:"#2e6be6",subway:"#2e6be6",mix:"#e8a13a"};
const NODE_THEMES={
 store:[["문이 열렸어요","The Door Opens"],["얼마예요?","How Much Is It?"],["봉투 필요해요?","Do You Need a Bag?"],["데워 주세요","Please Heat This Up"],["적립해 주세요","Add My Points"],["다 팔렸어요","It's Sold Out"],["계산이 잘못됐어요","The Bill Is Wrong"],["1+1 행사","Buy One, Get One"],["밤늦은 편의점","The Late-Night Store"],["환불 소동","The Refund Incident"]],
 cafe:[["커피 한 잔 주세요","One Coffee, Please"],["덜 달게 해 주세요","Less Sweet, Please"],["자리 있어요?","Is There a Seat?"],["케이크 추천해 주세요","Recommend a Cake"],["이름 불러 드릴게요","We'll Call Your Name"],["조용한 자리","A Quieter Seat"],["쏟았어요!","I Spilled It!"],["단골 손님","The Regular"],["마감 시간","Closing Time"],["아르바이트 면접","The Part-Time Job Interview"]],
 food:[["몇 분이세요?","How Many People?"],["메뉴 주세요","The Menu, Please"],["맵지 않게 해 주세요","Not Spicy, Please"],["반찬 더 주세요","More Side Dishes"],["불판 바꿔 주세요","Change the Grill Plate"],["주문이 잘못 나왔어요","The Wrong Order"],["계산해 주세요","The Bill, Please"],["예약했어요","I Have a Reservation"],["회식 자리","The Team Dinner"],["열두 명의 저녁","Dinner for Twelve"]],
 subway:[["카드 충전해 주세요","Charge My Card"],["몇 호선이에요?","Which Line Is It?"],["방송 듣기","Listening to Announcements"],["자리가 없어요","No Seats"],["갈아타세요","Please Transfer"],["길을 잃었어요","I'm Lost"],["카드를 잃어버렸어요","I Lost My Card"],["막차 시간","The Last Train"],["너무 붐벼요","It's Too Crowded"],["파업 날의 출근","Commuting on Strike Day"]]
};
const NODE_POS={
 store:[[1116,862],[1197,748],[1308,658],[1318,491],[1446,599],[1463,448],[1500,337],[1484,194],[1709,383],[1694,173]],
 cafe:[[884,862],[786,762],[717,638],[554,599],[682,491],[537,448],[434,393],[291,383],[516,194],[306,173]],
 food:[[884,1138],[803,1252],[692,1342],[682,1509],[554,1401],[537,1552],[500,1663],[516,1806],[291,1617],[306,1827]],
 subway:[[1116,1138],[1214,1238],[1283,1362],[1446,1401],[1318,1509],[1463,1552],[1566,1607],[1709,1617],[1484,1806],[1694,1827]]
};
const NODES=[{id:"root",loc:"mix",n:0,x:1000,y:1000,ko:"오늘 어디 갈까요?",en:"Where to Today? · 모두 mixed",cost:0,earn:2,key:false,pre:[]}];
["store","cafe","food","subway"].forEach(loc=>{
 NODE_THEMES[loc].forEach((t,i)=>{
  const n=i+1;
  const pre=n===1?["root"]:n===4||n===5?[loc+"3"]:n===6?[loc+"4",loc+"5"]:n===8||n===9?[loc+"7"]:n===10?[loc+"8",loc+"9"]:[loc+(n-1)];
  NODES.push({id:loc+n,loc,n,x:NODE_POS[loc][i][0],y:NODE_POS[loc][i][1],ko:t[0],en:t[1],
   cost:n===4?2:n===5?1:n===8?3:n===9?2:n===1?1:n<=6?2:3,earn:n===10?5:n===4?3:n===8?4:n>=7?3:2,key:n===10,pre});
 });
});
const nodeById=id=>NODES.find(n=>n.id===id);
/* Build choices (3): each branch forks at 4|5 and 8|9. Unlocking one
   fork node CLOSES the other forever (no respec); the gate node after
   the fork (6 / keystone 10) then needs only the chosen path cleared.
   Left fork costs more, earns more; right fork is cheaper. Both viable.
   Mastery (4): replay a cleared mission at mastery tier (harder traps,
   bigger quantities, still A2 / B1 keystone, no calculations) to earn
   up to 3 mastery stars per node. A branch keystone needs 6 mastery
   stars from that branch before it can be click-unlocked. Finishing or
   mastering NEVER auto-unlocks anything: click node + spend points. */
const FORKS=[];
["store","cafe","food","subway"].forEach(loc=>{
 FORKS.push({id:loc+"ForkA",loc,options:[loc+"4",loc+"5"],gate:loc+"6"});
 FORKS.push({id:loc+"ForkB",loc,options:[loc+"8",loc+"9"],gate:loc+"10"});
});
const forkForNode=id=>FORKS.find(f=>f.options.includes(id));
const forkForGate=id=>FORKS.find(f=>f.gate===id);
const KEYSTONE_MASTERY=6;
function forkChoice(f){const g=treeState();return (g.choices||{})[f.id]||null}
function nodeClosed(id){
 if(nodeUnlocked(id))return false;
 const f=forkForNode(id);if(!f)return false;
 const c=forkChoice(f);return !!c&&c!=="both"&&c!==id;
}
function masteryStars(id){const r=treeState().nodeDone[id];return r?Math.min(3,r.mastery||0):0}
function branchMastery(loc){return NODES.filter(n=>n.loc===loc&&n.n>=1&&n.n<=9)
 .reduce((a,n)=>a+masteryStars(n.id),0)}
let pendingChoice=null,pendingPrestige=false;
function prestigeLevel(){return 0} /* prestige removed 2026-12-26; old g.prestige data kept harmlessly */
function corruptedDone(id){const r=treeState().nodeDone[id];return !!(r&&r.corrupted)}
function treeFullyCleared(){
 const g=treeState();
 return ["store","cafe","food","subway"].every(loc=>nodeCleared(loc+"10"))
  &&NODES.every(n=>nodeClosed(n.id)||nodeCleared(n.id));
}
function treeState(){
 const g=state();
 if(!Array.isArray(g.unlockedNodes))g.unlockedNodes=[];
 if(!g.nodeDone||typeof g.nodeDone!=="object")g.nodeDone={};
 if(typeof g.points!=="number")g.points=0;
 if(!g.choices||typeof g.choices!=="object")g.choices={};
 if(typeof g.prestige!=="number")g.prestige=0;
 if(!(g.treeV>=2)){ /* migration: allocated places stay unlocked, fair points */
  const un=new Set(g.unlockedNodes);un.add("root");un.add("store1");
  let earned=2,spent=0;
  ["store","cafe","food","subway"].forEach((loc,i)=>{
   const done=g.loc[loc].done||0;
   const wasOpen=i===0||(g.loc[["store","cafe","food","subway"][i-1]].done||0)>=3;
   if(wasOpen)un.add(loc+"1");
   const cleared=Math.min(done,9);
   for(let n=1;n<=cleared;n++){un.add(loc+n);
    if(!g.nodeDone[loc+n])g.nodeDone[loc+n]={done:1,best:g.loc[loc].best||0};
    earned+=nodeById(loc+n).earn;}
   if(done>0&&!g.nodeDone.root)g.nodeDone.root={done:1,best:g.best||0};
  });
  un.forEach(id=>{if(id!=="root"&&id!=="store1")spent+=nodeById(id)?nodeById(id).cost:0});
  g.unlockedNodes=[...un];
  g.points=Math.max(1,earned-spent);
  g.treeV=2;saveProg();
 }
 if(!(g.treeV>=3)){ /* choices/mastery migration: unlocked+cleared preserved;
    a fork with one side already unlocked counts as chosen, both = grandfathered */
  FORKS.forEach(f=>{
   if(g.choices[f.id])return;
   const open=f.options.filter(o=>g.unlockedNodes.includes(o));
   if(open.length===2)g.choices[f.id]="both";
   else if(open.length===1)g.choices[f.id]=open[0];
  });
  g.treeV=3;saveProg();
 }
 return g;
}
const nodeUnlocked=id=>treeState().unlockedNodes.includes(id);
const nodeCleared=id=>!!(treeState().nodeDone[id]&&treeState().nodeDone[id].done>0);
function nodeAvailable(nd){
 if(nodeUnlocked(nd.id)||nodeClosed(nd.id))return false;
 const gf=forkForGate(nd.id);
 if(gf){
  const c=forkChoice(gf);if(!c)return false;
  const opts=c==="both"?gf.options:[c];
  if(!opts.some(o=>nodeCleared(o)))return false;
 }else if(!nd.pre.every(p=>nodeCleared(p)))return false;
 if(nd.key&&!(window.__ksbB1&&window.__ksbB1.unlocked()))return false;
  if(nd.key&&branchMastery(nd.loc)<KEYSTONE_MASTERY)return false;
 return true;
}
let justUnlocked=null;
function unlockNode(id){
 const g=treeState(),nd=nodeById(id);
 if(!nd||nodeUnlocked(id)||!nodeAvailable(nd)||g.points<nd.cost)return false;
 const f=forkForNode(id);
 if(f&&!g.choices[f.id])g.choices[f.id]=id; /* build choice: other path closes */
 pendingChoice=null;
 g.points-=nd.cost;g.unlockedNodes.push(id);justUnlocked=id;saveProg();
 sfx.unlock();confetti();
 return true;
}
function treeProgress(){
 const g=treeState();
 return{unlocked:g.unlockedNodes.length,total:NODES.length,points:g.points,
  cleared:NODES.filter(n=>nodeCleared(n.id)).length,
  mastery:NODES.reduce((a,n)=>a+masteryStars(n.id),0),
  closed:NODES.filter(n=>nodeClosed(n.id)).length,prestige:prestigeLevel(),
  corrupted:NODES.filter(n=>corruptedDone(n.id)).length,fullyCleared:treeFullyCleared()};
}
/* B1 keystone turns: bigger (12), harder, labelled B1. Old format. */
function bt(who,sit,say,sayEn,ok,w1,w2,hint,why){
 return turn({who,sit,say,sayEn,hint,why,en:sit,feat:"level:b1",
  opts:[{t:ok},{t:w1,why:"Not quite — check the form."},{t:w2,why:"Not quite — check the meaning."}]});
}
function keystoneTurns(loc){
 const K={
 store:[
  bt("점원","Ask if any stock is left and where it is.","어떤 거 찾으세요?","What are you looking for?","도시락을 찾고 있는데요, 재고가 남아 있어요? 어디에 있어요?","도시락을 찾고 있는데요, 품절이 남아 있어요?","도시락을 찾으라고 했는데요, 재고가 있어요?","Background first with -는데요, then ask about stock.","-고 있는데요 sets the scene. 재고 = stock left; 품절 = sold out."),
  bt("점원","Say you and your friend had decided to share the 1+1 drink, ask if another flavour remains.","죄송해요. 원플러스원 음료는 품절이에요.","Sorry, the 1+1 drink is sold out.","친구랑 나눠 마시기로 했는데요, 다른 맛은 남아 있어요?","친구가 나눠 마시자고 했는데요, 다른 맛은 남아 있어요?","친구랑 나눠 마시라고 했는데요, 다른 맛은 남아 있어요?","A decision already made together.","-기로 했는데요 = we had decided. -자고 is a suggestion, -라고 is an instruction."),
  bt("점원","Ask the clerk to warm your food, and ask whether you are allowed to eat here.","도시락 데워 드릴까요? 저쪽에 앉을 자리도 있어요.","Shall I warm your lunchbox? There are seats over there.","데워 주세요. 여기서 먹어도 돼요?","데워 드세요. 여기서 먹어도 돼요?","데워 주세요. 여기서 먹으면 돼요?","Ask them to do it for you, then ask permission.","데워 주세요 asks the clerk. 먹어도 돼요 asks permission; 먹으면 돼요 asks if it's the right way."),
  bt("점원","Relay: your friend told you not to buy anything spicy. Ask for a mild one.","매운 라면도 있어요.","We have spicy ramen too.","친구가 매운 건 사지 말라고 했는데요, 안 매운 거 있어요?","친구가 매운 건 안 산다고 했는데요, 안 매운 거 있어요?","친구가 매운 건 사자고 했는데요, 안 매운 거 있어요?","A negative instruction from your friend.","-지 말라고 했어요 reports 'don't buy'. -다고 would just report a statement."),
  bt("점원","It's raining. Ask to borrow an umbrella and whether returning it tomorrow is allowed.","비가 많이 오네요.","It's raining a lot.","우산 좀 빌려도 돼요? 내일 돌려드려도 돼요?","우산 좀 빌리면 돼요? 내일 돌려드리면 돼요?","우산 좀 빌려 드세요. 내일 돌려드려도 돼요?","Permission, twice.","-아/어도 돼요 asks permission. 빌리면 돼요 asks if borrowing is the right method."),
  bt("점원","Say you decided to split the cost. Ask if paying with two cards is allowed.","계산 도와드릴까요?","Shall I help you pay?","친구랑 나눠 내기로 했는데요, 카드 두 장으로 계산해도 돼요?","친구가 나눠 내라고 했는데요, 카드 두 개로 계산해도 돼요?","친구랑 나눠 내자고 했는데요, 카드 두 장으로 계산하면 돼요?","Decision + counter for cards.","-기로 했는데요 decision; cards count with 장, not 개."),
  bt("점원","Ask for a bag and two sets of chopsticks. Say no receipt is needed.","봉투 필요하세요?","Do you need a bag?","봉투 하나 주세요. 젓가락도 두 개 주세요. 영수증은 안 주셔도 돼요.","봉투 하나 드세요. 젓가락도 두 명 주세요. 영수증은 안 주셔도 돼요.","봉투 하나 주세요. 젓가락도 두 개 주세요. 영수증은 주셔야 돼요.","Things count with 개; 'you don't need to' is 안 -아/어도 돼요.","안 주셔도 돼요 = you don't need to give it."),
  bt("점원","Final: a drink was charged twice. Politely ask staff to check and cancel it if it's wrong.","영수증 여기 있어요.","Here's your receipt.","음료가 두 번 결제됐는데요, 확인해 주시겠어요? 잘못됐으면 취소해 주세요.","음료가 두 번 결제했는데요, 확인해 드리겠어요? 잘못됐으면 취소해 주세요.","음료가 두 번 결제됐는데요, 확인해 주시겠어요? 안 잘못됐으면 취소해 주세요.","Problem background, polite request, condition.","-는데요 problem, -아/어 주시겠어요 polite request, -으면 if."),
  bt("점원","Ask until when the promotion runs, and whether you can exchange the free item.","원플러스원 행사 중이에요.","The 1+1 promotion runs until this week.","행사는 언제까지예요? 무료 상품을 다른 걸로 바꿔도 돼요?","행사는 언제까지예요? 무료 상품을 다른 걸로 바꾸면 돼요?","행사는 언제까지예요? 무료 상품을 다른 걸로 바꿔 드세요?","Permission to exchange.","바꿔도 돼요 asks permission."),
  bt("점원","Say the food passed its expiry date yesterday. Ask for a refund.","무슨 일이세요?","What's the matter?","이 도시락은 유통기한이 어제 지났는데요, 환불해 주시겠어요?","이 도시락은 유통기한이 어제 지나라고 했는데요, 환불해 주시겠어요?","이 도시락은 유통기한이 어제 지났는데요, 환불해 드리겠어요?","State the problem softly, then request.","지났는데요 background; 환불해 주시겠어요 polite request."),
  bt("점원","Relay: your friend asked you to buy water too. Ask where it is.","찾는 거 있으세요?","Is there something you're looking for?","친구가 물도 사 달라고 했는데요, 물은 어디에 있어요?","친구가 물도 사 주라고 했는데요, 물은 어디에 있어요?","친구가 물도 산다고 했는데요, 물은 어디에 있어요?","A request relayed to you: -아/어 달라고.","사 달라고 했어요 = asked me to buy it for them."),
  bt("점원","Thank them and say you'll come again tomorrow because the staff are kind.","감사합니다. 또 오세요.","Thank you. Come again.","친절하셔서 내일 또 올게요. 감사합니다.","친절하라고 내일 또 올게요. 감사합니다.","친절하시면 내일 또 올게요. 감사합니다.","Reason with -아/어서.","-아/어서 gives the reason: because you're kind.")
 ],
 cafe:[
  bt("점원","Ask whether you may sit by the window, and ask for your drink less sweet.","주문 도와드릴까요? 창가 자리는 비어 있어요.","May I take your order? The window seat is free.","창가에 앉아도 돼요? 그리고 덜 달게 해 주세요.","창가에 앉으면 돼요? 그리고 덜 달게 해 주세요.","창가에 앉아도 돼요? 그리고 덜 달아서 해 주세요.","Permission, then how it should be made.","앉아도 돼요 permission; 덜 달게 = less sweet (how)."),
  bt("점원","Ask for an extra shot, but less strong if possible.","샷 추가하시겠어요?","Would you like an extra shot?","샷 하나 추가해 주세요. 가능하면 연하게 해 주세요.","샷 하나 추가해 드세요. 가능하면 연하게 해 주세요.","샷 하나 추가해 주세요. 가능하면 연해서 해 주세요.","How: 연하게.","-게 describes how; -아/어서 gives a reason."),
  bt("점원","Your friend said she can't drink regular milk. Ask to change to oat milk; almond is fine if there's no oat.","어떤 우유로 해 드릴까요? 귀리 우유랑 아몬드 우유도 있어요.","Which milk? We have oat and almond too.","친구가 일반 우유는 못 마신다고 했는데요, 귀리 우유로 바꿔도 돼요? 없으면 아몬드 우유도 괜찮아요.","친구가 일반 우유는 못 마시라고 했는데요, 귀리 우유로 바꿔도 돼요? 없으면 아몬드 우유도 괜찮아요.","친구가 일반 우유는 못 마신다고 했는데요, 귀리 우유로 바꿔도 돼요? 있으면 아몬드 우유도 괜찮아요.","Statement relay + fallback condition.","못 마신다고 했어요 reports her statement; 없으면 = if there isn't any."),
  bt("점원","Say you plan to work here. Ask if you may use the outlet and stay a long time.","콘센트는 저쪽에 있어요.","The outlet is over there.","여기서 일하려고 하는데요, 콘센트 써도 돼요? 오래 있어도 돼요?","여기서 일하라고 하는데요, 콘센트 쓰면 돼요? 오래 있으면 돼요?","여기서 일하려고 하는데요, 콘센트 써 드세요? 오래 있어도 돼요?","Plan background: -려고 하는데요.","-려고 하는데요 = I plan to…; 써도 돼요 permission."),
  bt("점원","Your friend said she'll be late. You had decided to order together; ask if you may order first.","주문하시겠어요?","Would you like to order?","친구가 늦는다고 했는데요, 같이 시키기로 했지만 먼저 시켜도 돼요?","친구가 늦으라고 했는데요, 같이 시키기로 했지만 먼저 시키면 돼요?","친구가 늦는다고 했는데요, 같이 시키라고 했지만 먼저 시켜도 돼요?","Statement + decision + permission.","늦는다고 했어요 statement; -기로 했지만 decision, but…"),
  bt("점원","Say: if closing is near, takeaway please; if there is time, you will drink here.","마감은 아홉 시예요.","We close at nine.","마감 시간이 가까우면 포장해 주세요. 시간이 있으면 여기서 마실게요.","마감이 가까우면 매장해 주세요. 시간이 있으면 여기서 마실게요.","마감이 가까워도 포장해 주세요. 시간이 있어도 여기서 마실게요.","Two conditions, two plans.","-으면 if; 포장 takeaway vs 매장 in-store."),
  bt("점원","Mention a nut allergy. If the cake has nuts, ask for a different cake.","케이크 추천해 드릴까요?","Shall I recommend a cake?","견과류 알레르기가 있는데요, 견과류가 들어 있으면 다른 케이크로 바꿔 주세요.","견과류 알레르기가 있는데요, 견과류가 안 들어 있으면 다른 케이크로 바꿔 주세요.","견과류 알레르기가 있는데요, 견과류가 들어 있어도 다른 케이크로 바꿔 주세요.","Background + condition.","들어 있으면 = if it contains; 들어 있어도 = even if it contains."),
  bt("점원","Final: you ordered iced but got hot. Ask for a replacement; offer to pay any extra charge.","주문하신 음료 나왔어요.","Your drink is ready.","아이스로 주문했는데요, 뜨거운 게 나왔어요. 바꿔 주시겠어요? 추가 요금이 있으면 낼게요.","아이스로 주문하라고 했는데요, 뜨거운 게 나왔어요. 바꿔 드리겠어요? 추가 요금이 있으면 낼게요.","아이스로 주문했는데요, 뜨거운 게 나왔어요. 바꿔 주시겠어요? 추가 요금이 없으면 낼게요.","Polite correction + condition.","주문했는데요 background contrast; 바꿔 주시겠어요 polite request."),
  bt("점원","Ask for the Wi-Fi password and whether you may stay until closing.","와이파이는 영수증에 있어요.","The Wi-Fi is on the receipt.","와이파이 비밀번호 알려 주세요. 마감까지 있어도 돼요?","와이파이 비밀번호 알려 드세요. 마감까지 있으면 돼요?","와이파이 비밀번호 알려 주세요. 마감까지 있어도 되세요?","Request + permission.","알려 주세요; 있어도 돼요 permission."),
  bt("점원","Say the staff remembered your order, so you're happy. Thank them.","오늘도 같은 걸로 드릴까요?","The same as usual today?","주문을 기억해 주셔서 기뻐요. 감사합니다.","주문을 기억해 주라고 기뻐요. 감사합니다.","주문을 기억해 주시면 기뻐요. 감사합니다.","Reason: -아/어 주셔서.","-아/어 주셔서 = because you did it for me."),
  bt("점원","Relay your friend's order: she asked for a latte to go.","친구분 음료도 주문하시겠어요?","Will you order your friend's drink too?","친구가 카페라떼를 포장해 달라고 했는데요, 그렇게 해 주세요.","친구가 카페라떼를 포장해 주라고 했는데요, 그렇게 해 주세요.","친구가 카페라떼를 포장한다고 했는데요, 그렇게 해 주세요.","Relayed request: -아/어 달라고.","포장해 달라고 했어요 = asked to have it packed."),
  bt("점원","Ask if you can pay for both drinks together, since you decided to treat your friend.","계산 도와드릴까요?","Shall I help you pay?","친구한테 사 주기로 했는데요, 두 잔 같이 계산해도 돼요?","친구한테 사 주라고 했는데요, 두 잔 같이 계산하면 돼요?","친구한테 사 주자고 했는데요, 두 잔 같이 계산해도 돼요?","Decision background.","사 주기로 했는데요 = I decided to treat her.")
 ],
 food:[
  bt("점원","Say a friend told you the reservation was made under your name. Ask if the table is ready.","예약하셨어요?","Did you reserve?","친구가 제 이름으로 예약했다고 했는데요, 자리가 준비됐어요?","친구가 제 이름으로 예약하라고 했는데요, 자리가 준비됐어요?","친구가 제 이름으로 예약하자고 했는데요, 자리가 준비됐어요?","Reported statement.","예약했다고 했어요 = said they reserved."),
  bt("점원","One more person is coming. Ask if you may use the next seat; if none, you'll wait.","몇 분이세요?","How many people?","한 명 더 오는데요, 옆자리 써도 돼요? 자리가 없으면 기다릴게요.","한 개 더 오는데요, 옆자리 쓰면 돼요? 자리가 없으면 기다릴게요.","한 명 더 오는데요, 옆자리 써도 돼요? 자리가 있으면 기다릴게요.","People count with 명; fallback condition.","한 명; 없으면 기다릴게요 if there's no seat."),
  bt("점원","Say you can't handle spicy food well. Ask for a recommendation.","메뉴판 여기 있어요.","Here's the menu.","매운 음식을 잘 못 먹는데요, 안 매운 거 추천해 주세요.","매운 음식을 잘 못 먹으라고 하는데요, 안 매운 거 추천해 주세요.","매운 음식을 잘 못 먹는데요, 안 매운 거 추천해 드세요.","Soft limitation, then request.","못 먹는데요 background; 추천해 주세요 request."),
  bt("점원","Ask for the spicy flavour removed. If that's not possible, less spicy instead.","이 메뉴는 조금 매운데 괜찮으세요?","This is a little spicy, is that okay?","매운맛을 빼 주세요. 안 되면 덜 맵게 해 주세요.","매운맛을 빼 드세요. 안 되면 덜 맵게 해 주세요.","매운맛을 빼 주세요. 안 돼도 덜 맵게 해 주세요.","Fallback if impossible.","안 되면 = if not possible; 안 돼도 = even if not possible."),
  bt("점원","Your friend said he'll be 10 minutes late. Ask if you may order the set first; you had decided to share it.","예약하신 분이 아직 안 오셨어요.","Your guest hasn't arrived yet.","친구가 10분쯤 늦는다고 했는데요, 세트 메뉴를 먼저 시켜도 돼요? 나눠 먹기로 했거든요.","친구가 10분쯤 늦으라고 했는데요, 세트 메뉴를 먼저 시켜도 돼요? 나눠 먹기로 했거든요.","친구가 10분쯤 늦는다고 했는데요, 세트 메뉴를 먼저 시켜도 돼요? 나눠 먹으라고 했거든요.","Statement + permission + decision reason.","늦는다고 했어요; 나눠 먹기로 했거든요 decision as reason."),
  bt("점원","Ask for more side dishes, and whether you may get water yourself.","반찬 더 드릴까요?","More side dishes?","반찬 좀 더 주세요. 물은 제가 가져와도 돼요?","반찬 좀 더 드세요. 물은 제가 가져오면 돼요?","반찬 좀 더 주세요. 물은 제가 가져와도 되세요?","Request + permission.","더 주세요; 가져와도 돼요 permission."),
  bt("점원","Say you decided to pay separately. Ask if splitting across two cards is allowed.","계산 도와드릴까요?","Shall I help you pay?","따로 내기로 했는데요, 카드 두 장으로 나눠 계산해도 돼요?","따로 내라고 했는데요, 카드 두 개로 나눠 계산해도 돼요?","따로 내자고 했는데요, 카드 두 장으로 나눠 계산하면 돼요?","Decision + card counter.","내기로 했는데요; 카드 두 장."),
  bt("점원","Final: ask to pack the leftovers, and relay your friend's request to include the sauce.","남은 음식 포장해 드릴까요?","Shall I pack the leftovers?","남은 음식 포장해 주시겠어요? 친구가 소스도 넣어 달라고 했어요.","남은 음식 포장해 드리겠어요? 친구가 소스도 넣어 주라고 했어요.","남은 음식 포장해 주시겠어요? 친구가 소스도 넣는다고 했어요.","Polite request + relayed request.","포장해 주시겠어요; 넣어 달라고 했어요 relayed request."),
  bt("점원","Ask if the set menu can be changed for 12 people, and what the budget per person is.","단체 예약 도와드릴까요?","Shall I help with a group booking?","열두 명용 세트 메뉴를 바꿀 수 있어요? 한 사람당 얼마예요?","열두 개 세트 메뉴를 바꿀 수 있어요? 한 사람당 얼마예요?","열두 명용 세트 메뉴를 바꿔도 돼요? 한 개에 얼마예요?","People 명; possibility -을 수 있어요.","바꿀 수 있어요 = can change; 한 명에 per person."),
  bt("점원","Say two guests have allergies, so ask to remove shrimp if it's included.","알레르기 있으신 분 계세요?","Does anyone have allergies?","두 분이 알레르기가 있어서 새우가 들어 있으면 빼 주세요.","두 분이 알레르기가 있어서 새우가 안 들어 있으면 빼 주세요.","두 분이 알레르기가 있어서 새우가 들어 있어도 빼 주세요.","Reason + condition.","있어서 reason; 들어 있으면 if included."),
  bt("점원","Ask about the deposit and what happens if you cancel the day before.","예약금 안내해 드릴게요.","I'll explain the deposit.","예약금은 얼마예요? 전날 취소하면 어떻게 돼요?","예약금은 얼마예요? 전날 취소해도 어떻게 돼요?","예약금은 얼마예요? 전날 안 취소하면 어떻게 돼요?","Condition: if you cancel.","취소하면 어떻게 돼요 = what happens if…"),
  bt("점원","Confirm: Friday 7pm, 12 people, set menu. Say you'll call if the number changes.","예약 확인해 드릴게요.","I'll confirm your reservation.","금요일 일곱 시, 열두 명, 세트 메뉴로 예약할게요. 인원이 바뀌면 전화할게요.","금요일 일곱 시, 열두 개, 세트 메뉴로 예약할게요. 인원이 바뀌어도 전화할게요.","금요일 일곱 시, 열두 명, 세트 메뉴로 예약하라고 했어요. 인원이 바뀌면 전화할게요.","Confirm + conditional promise.","바뀌면 전화할게요 = if it changes, I'll call.")
 ],
 subway:[
  bt("직원","Give your destination as background and ask where you should transfer.","어디 가세요?","Where are you going?","강남역에 가는데요, 어디에서 갈아타야 해요?","강남역에 가라고 하는데요, 어디에서 내려야 해요?","강남역에 가는데요, 어디에서 갈아타도 돼요?","Transfer = 갈아타다; must = -아야 해요.","갈아타야 해요 = have to transfer."),
  bt("직원","Ask staff to repeat slowly, then confirm going to the opposite side is the correct route.","환승은 반대쪽 승강장에서 하시면 됩니다.","Transfer on the opposite platform.","천천히 다시 말씀해 주세요. 반대쪽으로 가면 돼요?","천천히 다시 말씀해 드세요. 반대쪽으로 가면 돼요?","천천히 다시 말씀해 주세요. 반대쪽으로 가도 돼요?","Correct route check, not permission.","가면 돼요 checks the route; 가도 돼요 asks permission."),
  bt("직원","Your card isn't scanning. Ask if you may try again, and where to go if it still fails.","카드에 문제가 있으세요?","Is there a problem with your card?","교통카드가 안 찍히는데요, 다시 찍어도 돼요? 안 되면 어디로 가야 해요?","교통카드가 안 찍히는데요, 다시 찍으면 돼요? 안 되면 어디로 가도 돼요?","교통카드가 안 찍히라고 하는데요, 다시 찍어도 돼요? 되면 어디로 가야 해요?","Problem + permission + fallback.","안 찍히는데요 problem; 안 되면 if it doesn't work."),
  bt("직원","Ask whether you can still transfer if the train is delayed.","열차가 조금 지연되고 있어요.","The train is a little delayed.","열차가 지연되면 환승할 수 있어요?","열차가 지연돼도 환승할 수 있어요?","열차가 안 지연되면 환승할 수 있어요?","Condition + possibility.","지연되면 if delayed; -을 수 있어요 can."),
  bt("직원","Your friend told you to take the last train. Ask if buses still run if you miss it; you had decided to meet at Exit 3.","막차는 11시 40분에 출발해요.","The last train leaves at 11:40.","친구가 막차를 타라고 했는데요, 놓치면 버스도 아직 다녀요? 3번 출구에서 만나기로 했거든요.","친구가 막차를 탄다고 했는데요, 놓치면 버스도 아직 다녀요? 3번 출구에서 만나기로 했거든요.","친구가 막차를 타라고 했는데요, 안 놓치면 버스도 아직 다녀요? 3번 출구에서 만나기로 했거든요.","Instruction relay + condition + decision.","타라고 했어요 instruction; 놓치면 if I miss it."),
  bt("직원","Say you had decided to meet at Exit 3. Ask which exit is closer if it rains.","비가 오면 2번 출구가 가까워요.","If it rains, Exit 2 is closer.","3번 출구에서 만나기로 했는데요, 비가 오면 어느 출구가 더 가까워요?","3번 출구에서 만나라고 했는데요, 비가 와도 어느 출구가 더 가까워요?","3번 출구에서 만나자고 했는데요, 비가 오면 어느 출구가 더 가까워요?","Decision background + condition.","만나기로 했는데요 decision."),
  bt("직원","Relay your friend's question: which exit should she use? Ask how you should answer.","무슨 일이세요?","What's the matter?","친구가 어느 출구로 나가냐고 했는데요, 뭐라고 대답하면 돼요?","친구가 어느 출구로 나가라고 했는데요, 뭐라고 대답하면 돼요?","친구가 어느 출구로 나간다고 했는데요, 뭐라고 대답해도 돼요?","Reported question: -냐고.","나가냐고 했어요 reports her question."),
  bt("직원","Final: you left an umbrella on the train. Ask staff to contact you if it's found.","분실물 안내 도와드릴까요?","Shall I help with lost property?","열차에 우산을 두고 내렸는데요, 찾으면 연락해 주시겠어요?","열차에 우산을 두고 내리라고 했는데요, 찾으면 연락해 드리겠어요?","열차에 우산을 두고 내렸는데요, 안 찾으면 연락해 주시겠어요?","Problem + condition + polite request.","두고 내렸는데요; 찾으면 if found; 연락해 주시겠어요."),
  bt("직원","Say service is disrupted today, so ask which bus goes to your office.","오늘 운행이 중단됐어요.","Service is suspended today.","오늘 운행이 중단돼서 버스로 가려고 하는데요, 회사까지 가는 버스가 있어요?","오늘 운행이 중단되라고 버스로 가려고 하는데요, 회사까지 가는 버스가 있어요?","오늘 운행이 중단되면 버스로 가려고 하는데요, 회사까지 가는 버스가 있어요?","Reason + plan.","중단돼서 because suspended; 가려고 하는데요 plan."),
  bt("사장님","Say you'll be late because of the strike, and ask your boss if arriving at ten is allowed.","네, 말씀하세요.","Yes, go ahead.","파업 때문에 늦을 것 같은데요, 열 시에 도착해도 돼요?","파업 때문에 늦으라고 하는데요, 열 시에 도착하면 돼요?","파업 때문에 늦을 것 같은데요, 열 시에 도착해도 되세요?","Soft prediction + permission.","늦을 것 같은데요 = I think I'll be late."),
  bt("직원","Ask staff to tell you if the train starts running again.","운행 재개되면 안내해 드릴게요.","We'll announce when service resumes.","운행이 다시 시작되면 알려 주시겠어요?","운행이 다시 시작돼도 알려 주시겠어요?","운행이 다시 시작되면 알려 드리겠어요?","Condition + polite request.","시작되면 if it starts; 알려 주시겠어요."),
  bt("직원","Thank them: because they explained kindly, you found the way.","조심히 가세요.","Take care.","친절하게 설명해 주셔서 길을 찾았어요. 감사합니다.","친절하게 설명해 주라고 길을 찾았어요. 감사합니다.","친절하게 설명해 주시면 길을 찾았어요. 감사합니다.","Reason: -아/어 주셔서.","설명해 주셔서 = because you explained for me.")
 ]
 };
 return shuffle(K[loc].slice());
}
function makeNodeTurns(nd,mastery,corrupted){
 const hard=mastery||corrupted;
 if(!nd||nd.id==="root")return makeTurns("mix",hard);
 if(nd.key)return keystoneTurns(nd.loc);
 const base=makeTurns(nd.loc,hard);
 if(hard&&nd.loc!=="subway"){ /* harder tier: big-quantity counter traps */
  const lo=corrupted?7:5;
  const items=shuffle(ITEMS[nd.loc].slice());
  base[1]=qtyTurn(nd.loc,items[0],ri(lo,9),LOCS.find(l=>l.id===nd.loc).who);
  base[3]=qtyTurn(nd.loc,items[1],ri(lo,9),LOCS.find(l=>l.id===nd.loc).who);
 }
 /* theme focus: later nodes get an extra quantity/price challenge turn */
 if(nd.n>=4&&nd.loc!=="subway"){
  const items=shuffle(ITEMS[nd.loc].slice()),it=items[0];
  base[6]=qtyTurn(nd.loc,it,hard?ri(6,9):ri(2,nd.n>=7?9:5),LOCS.find(l=>l.id===nd.loc).who);
 }
 if(nd.n>=7&&nd.loc==="subway"){
  const dest=pick(STATIONS);
  base[6]=turn({who:"직원",say:dest+"에 도착해요.",sayEn:"You arrive at "+dest+".",goalKo:"출구를 물어봐요.",
   hint:"Ask which exit number.",why:"몇 번 출구예요? = which exit?",en:"Which exit?",
   opts:[{t:"몇 번 출구예요?"},{t:"몇 명 출구예요?",why:"명 counts people."},{t:"몇 개 출구예요?",why:"개 counts things."},{t:"누구 출구예요?",why:"누구 asks who."}]});
 }
 return base;
}
let treeView=null,treeSel=null;
function renderIntro(){
 const box=$id("gameBox");if(!box)return;
 if(!treeView)treeView=innerWidth<600?{x:-820,y:-820,k:1.82}:{x:0,y:0,k:1};
 const g=treeState(),tp=treeProgress();
 const byId={};NODES.forEach(n=>byId[n.id]=n);
 if(!treeSel||!byId[treeSel])treeSel="root";
 const sel=byId[treeSel];
 const edges=[];
 NODES.forEach(n=>n.pre.forEach(p=>edges.push([p,n.id])));
 const line=e=>{const a=byId[e[0]],b=byId[e[1]];
  const dead=nodeClosed(a.id)||nodeClosed(b.id);
  const lit=!dead&&nodeUnlocked(a.id)&&nodeUnlocked(b.id);
  const avail=!dead&&!nodeUnlocked(b.id)&&nodeAvailable(b);
  const col=BRANCH_COLOR[b.loc]||"#888";
  return (lit?`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" stroke-width="22" stroke-linecap="round" opacity="0.16"/>`:"")
   +`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${lit?col:avail?col:"var(--border,#888)"}" stroke-width="${lit?9:4}" stroke-linecap="round" ${avail?'stroke-dasharray="14 12" class="tree-flow"':""} opacity="${dead?0.12:lit?0.95:avail?0.8:0.3}"/>`};
 const node=n=>{
  const un=nodeUnlocked(n.id),cl=nodeCleared(n.id),av=nodeAvailable(n),closed=nodeClosed(n.id),mst=masteryStars(n.id);
  const afford=av&&g.points>=n.cost;
  const r=n.id==="root"?78:n.key?66:44;
  const col=BRANCH_COLOR[n.loc];
  const st=g.nodeDone[n.id];
  const fill=cl?col:un?col:"var(--card,#222)";
  const icon=n.id==="root"?"🎲":n.key?"👑":esc(LOCS.find(l=>l.id===n.loc).icon);
  return `<g data-node="${n.id}" class="tree-node${closed?" closed":cl?" alloc":un?" avail":av?" can":" locked"}${n.key?" key":""}${justUnlocked===n.id?" just-unlocked":""}" role="button" tabindex="0"
    aria-label="${esc(n.en)}${n.key?", B1 keystone":""}${closed?", closed by your build choice":cl?", cleared, mastery "+mst+" of 3 stars":un?", unlocked":av?", available to unlock for "+n.cost+" points":", locked"}"
    style="cursor:pointer;opacity:${closed?0.32:un||av?1:0.5}${closed?";filter:grayscale(1)":""}">
   ${justUnlocked===n.id?`<circle class="tree-burst" cx="${n.x}" cy="${n.y}" r="${r+10}" fill="none" stroke="${col}" stroke-width="8"/>
   <circle class="tree-burst b2" cx="${n.x}" cy="${n.y}" r="${r+10}" fill="none" stroke="#e8a13a" stroke-width="5"/>`:""}
   <circle cx="${n.x}" cy="${n.y}" r="${r+26}" fill="transparent"/>
   ${n.id==="root"
     ?`<circle class="tree-dot" cx="${n.x}" cy="${n.y}" r="${r}" fill="#0047a0" stroke="${n.id===treeSel?"#e8a13a":"#fff"}" stroke-width="${n.id===treeSel?8:4}"/>
       <path d="M ${n.x-r} ${n.y} A ${r} ${r} 0 0 1 ${n.x+r} ${n.y} A ${r/2} ${r/2} 0 0 1 ${n.x} ${n.y} A ${r/2} ${r/2} 0 0 0 ${n.x-r} ${n.y} Z" fill="#cd2e3a" opacity="0.92"/>
       <circle cx="${n.x-r/2}" cy="${n.y}" r="${r/2}" fill="#cd2e3a" opacity="0.92"/><circle cx="${n.x+r/2}" cy="${n.y}" r="${r/2}" fill="#0047a0"/>`
     :`<circle class="tree-dot" cx="${n.x}" cy="${n.y}" r="${r}" fill="${fill}" fill-opacity="${cl?0.95:un?0.45:0.6}"
       stroke="${n.id===treeSel?"#e8a13a":un||av?col:"var(--border,#888)"}" stroke-width="${n.id===treeSel?8:4}"/>`}
   ${n.key?`<g><rect x="${n.x-42}" y="${n.y-r-44}" width="84" height="40" rx="20" fill="#cd2e3a"/><text x="${n.x}" y="${n.y-r-16}" text-anchor="middle" font-size="27" font-weight="800" fill="#fff">B1</text></g>`:""}
   <text x="${n.x}" y="${n.y+16}" text-anchor="middle" font-size="${n.key||n.id==="root"?52:40}">${closed?"✕":un||av?icon:"🔒"}</text>
   ${cl?`<text x="${n.x+r-6}" y="${n.y-r+18}" text-anchor="middle" font-size="36" fill="#7bd88f" font-weight="800">✓</text>`:""}
   ${un||av||closed||n.key||n.n===1?`<text x="${n.x}" y="${n.y+r+42}" text-anchor="middle" font-size="31" font-weight="700" fill="currentColor" lang="ko">${esc(n.ko)}</text>`:""}
   ${closed?`<text x="${n.x}" y="${n.y+r+80}" text-anchor="middle" font-size="25" font-weight="700" fill="currentColor">✕ closed</text>`
    :av?`<g><rect x="${n.x-62}" y="${n.y+r+54}" width="124" height="38" rx="19" fill="${afford?"#e8a13a":"#666"}"/>
     <text x="${n.x}" y="${n.y+r+81}" text-anchor="middle" font-size="25" font-weight="800" fill="#111">◆ ${n.cost} ${forkForNode(n.id)&&!forkChoice(forkForNode(n.id))?"choose":"unlock"}</text></g>`
    :cl?`<text x="${n.x}" y="${n.y+r+80}" text-anchor="middle" font-size="27" fill="#e8a13a" aria-hidden="true">${"★".repeat(mst)}${"☆".repeat(3-mst)}</text>`
    :st&&st.best?`<text x="${n.x}" y="${n.y+r+80}" text-anchor="middle" font-size="26" fill="#e8a13a">${"★".repeat(Math.min(8,st.best))}</text>`:""}
  </g>`};
 const selUn=nodeUnlocked(sel.id),selCl=nodeCleared(sel.id),selAv=nodeAvailable(sel),selClosed=nodeClosed(sel.id);
 const selFork=forkForNode(sel.id),selGateFork=forkForGate(sel.id);
 const selOther=selFork?byId[selFork.options.find(o=>o!==sel.id)]:null;
 const selMastery=masteryStars(sel.id),branchMst=sel.loc==="mix"?0:branchMastery(sel.loc);
 const keyGateShort=sel.key&&!selUn&&branchMst<KEYSTONE_MASTERY;
 const selDetail=selClosed?`✕ Closed by your build choice — you took ${byId[forkChoice(selFork)].ko} instead. No respec.`
  :selCl?`Cleared ✓${corruptedDone(sel.id)?" · ☠ corrupted cleared":""} · best ${(g.nodeDone[sel.id]||{}).best||0}/${sel.key?12:8} · mastery ${"★".repeat(selMastery)}${"☆".repeat(3-selMastery)} — Mastery replay is harder (bigger quantities, sharper traps) and earns up to ★★★.`
  :selUn?`${sel.key?"B1 keystone · 12 harder turns. ":""}Finish it to earn ◆ ${sel.earn} points.`
  :selAv?(g.points>=sel.cost?(selFork&&!forkChoice(selFork)
      ?`⚠ Build choice: unlocking this (◆ ${sel.cost}, earns ◆ ${sel.earn}) closes ${selOther.ko} forever. The other path costs ◆ ${selOther.cost}, earns ◆ ${selOther.earn}. No respec.`
      :`Click the node (or Unlock) to spend ◆ ${sel.cost} and open this mission. Finishing never auto-unlocks — you click to unlock.`)
    :`Costs ◆ ${sel.cost} — you have ◆ ${g.points}. Clear an unlocked mission to earn points, then click this node to unlock it.`)
  :keyGateShort?`Locked 🔒 — B1 keystone needs ★ ${KEYSTONE_MASTERY} mastery stars in this branch (you have ★ ${branchMst}/${KEYSTONE_MASTERY}). Replay cleared branch missions with Mastery replay to earn stars, then click this node and spend ◆ ${sel.cost} to unlock.`
  :selGateFork&&!forkChoice(selGateFork)?`Locked 🔒 — pick a path at the fork first: unlock ${selGateFork.options.map(o=>byId[o].ko).join(" or ")} (the other closes), clear it, then click this node to unlock.`
  :`Locked 🔒 — clear ${sel.pre.filter(p=>!nodeClosed(p)).map(p=>byId[p].ko).join(" + ")} first, then click this node to unlock it (◆ ${sel.cost}).`;
 box.innerHTML=`<div class="game-scene"><style>
  .tree-node .tree-dot{transition:filter .25s ease}
  .tree-node.alloc .tree-dot{filter:drop-shadow(0 0 14px rgba(232,161,58,.55))}
  .tree-node.can .tree-dot{animation:treePulse 2s ease-in-out infinite}
  .tree-node.closed .tree-dot{stroke-dasharray:7 7}
  .tree-node:hover .tree-dot,.tree-node:focus-visible .tree-dot{filter:drop-shadow(0 0 16px #e8a13a)}
  .tree-node:focus{outline:none}
  .tree-flow{animation:treeFlow 1.1s linear infinite}
  @keyframes treeFlow{to{stroke-dashoffset:-26}}
  @keyframes treePulse{0%,100%{filter:drop-shadow(0 0 2px #e8a13a)}50%{filter:drop-shadow(0 0 18px #e8a13a)}}
  .tree-node.just-unlocked{transform-origin:center;transform-box:fill-box;animation:treePop .65s cubic-bezier(.2,1.6,.4,1)}
  @keyframes treePop{0%{transform:scale(.6)}55%{transform:scale(1.28)}100%{transform:scale(1)}}
  .tree-burst{transform-origin:center;transform-box:fill-box;animation:treeBurst .8s ease-out forwards}
  .tree-burst.b2{animation-delay:.14s}
  @keyframes treeBurst{0%{transform:scale(.7);opacity:1}100%{transform:scale(2.3);opacity:0}}
  .pts-tick{display:inline-block;animation:ptsTick .6s ease}
  @keyframes ptsTick{0%{transform:scale(1.5);color:#e8a13a}100%{transform:scale(1)}}
  @media (prefers-reduced-motion:reduce){.tree-node.can .tree-dot,.tree-flow,.tree-node.just-unlocked,.tree-burst{animation:none}}
 </style><span class="eyebrow">Skill tree · A2 missions · B1 keystones · no timer</span>
  <h2 style="margin:4px 0">🏪 편의점 미션</h2>
  <p class="hint">Every node is a mission. Finish missions to earn ◆ points — <b>next mission stays locked until you click its node to unlock it</b>. Forks are build choices: one path closes the other. Mastery replays earn ★ toward B1 keystones (★ ${KEYSTONE_MASTERY} per branch). ☠ Corrupted = harder, one fail ends the run, better rewards.${tp.unlocked}/${tp.total} unlocked · ${tp.cleared} cleared · ★ ${tp.mastery} mastery · <span class="${justUnlocked?"pts-tick":""}"><b>◆ ${tp.points} points</b></span> · ${bestText()}</p>
  <div style="position:relative;border:1px solid var(--border,#888);border-radius:16px;overflow:hidden;background:#0002">
   <svg id="treeSvg" viewBox="0 0 2000 2000" style="display:block;width:100%;height:min(82vh,760px);min-height:480px;touch-action:none;user-select:none" role="group" aria-label="Mission skill tree">
    <defs><pattern id="treeDots" width="72" height="72" patternUnits="userSpaceOnUse">
     <circle cx="4" cy="4" r="3" fill="currentColor" opacity="0.13"/></pattern></defs>
    <rect x="-800" y="-800" width="3600" height="3600" fill="url(#treeDots)"/>
    <circle cx="1000" cy="1000" r="560" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="8 14" opacity="0.12"/>
    <circle cx="1000" cy="1000" r="980" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="8 14" opacity="0.1"/>
    <g id="treeG" transform="translate(${treeView.x} ${treeView.y}) scale(${treeView.k})">
     ${edges.map(line).join("")}${NODES.map(node).join("")}
    </g>
   </svg>
   <div style="position:absolute;top:8px;right:8px;display:flex;gap:6px">
    <button class="btn sm" id="treeZoomIn" type="button" aria-label="Zoom in">+</button>
    <button class="btn sm" id="treeZoomOut" type="button" aria-label="Zoom out">−</button>
    <button class="btn sm" id="treeZoomReset" type="button" aria-label="Reset view">⌂</button>
   </div>
  </div>
  <div id="treeDetail" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px;border:1px solid var(--border,#888);border-radius:14px;padding:12px 14px">
   <div style="flex:1 1 220px"><b lang="ko">${esc(sel.ko)}</b>
    <span class="hint"> · ${esc(sel.en)}${sel.key?" · <b>B1 keystone</b>":""} · ${selClosed?"Closed ✕":selCl?"Cleared ✓ · mastery "+"★".repeat(selMastery)+"☆".repeat(3-selMastery):selUn?"Unlocked":selAv?"Available ◆ "+sel.cost:"Locked 🔒"}</span>
    <div class="hint">${esc(selDetail)}</div></div>
   ${pendingChoice===sel.id?`<span role="alert" style="flex:1 1 100%;border:1px solid #cd2e3a;border-radius:12px;padding:10px 12px">⚠ <b>Build choice — no respec.</b> Unlock <b lang="ko">${esc(sel.ko)}</b> for ◆ ${sel.cost} and close <b lang="ko">${esc(selOther?selOther.ko:"")}</b> forever?
     <span class="actions" style="margin-top:8px"><button class="btn speak" id="treeChoiceConfirm" type="button">◆ Unlock this path · ${sel.cost}</button>
     <button class="btn ghost" id="treeChoiceCancel" type="button">Cancel</button></span></span>`
    :selAv&&g.points>=sel.cost?`<button class="btn speak" id="treeUnlock" type="button" style="font-size:1.05rem;padding:12px 26px">◆ Unlock · ${sel.cost}</button>`:""}
   ${selUn?`<button class="btn speak" id="treePlay" data-loc="${sel.loc}" data-treenode="${sel.id}" type="button" style="font-size:1.05rem;padding:12px 26px">▶ Play</button>`:""}
   ${selCl?`<button class="btn" id="treeMastery" type="button" style="font-size:1.05rem;padding:12px 22px">★ Mastery replay</button>
   <button class="btn" id="treeCorrupted" type="button" style="font-size:1.05rem;padding:12px 22px">☠ Corrupted${corruptedDone(sel.id)?" ✓":""}</button>`:""}
  </div></div>`;
 {const sc=document.createElement("div");sc.style.cssText="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px";
  sc.innerHTML='<button class="btn" data-scenario="health" type="button" style="flex:1 1 200px;padding:14px">🏥 <span lang="ko">병원/약국</span> · Hospital &amp; pharmacy</button><button class="btn" data-scenario="directions" type="button" style="flex:1 1 200px;padding:14px">🚕 <span lang="ko">길 묻기/택시</span> · Directions &amp; taxi</button>';
  box.appendChild(sc);sc.querySelectorAll("[data-scenario]").forEach(b=>b.onclick=()=>startScenario(b.dataset.scenario));}
 justUnlocked=null;
 const play=$id("treePlay");if(play)play.onclick=()=>startGame(play.dataset.loc,play.dataset.treenode);
 const mast=$id("treeMastery");if(mast)mast.onclick=()=>startGame(sel.loc,sel.id,{mastery:true});
 const corr=$id("treeCorrupted");if(corr)corr.onclick=()=>startGame(sel.loc,sel.id,{corrupted:true});
 const tryUnlock=()=>{
   const f=forkForNode(sel.id);
   if(f&&!forkChoice(f)){pendingChoice=sel.id;sfx.click();renderIntro();
    const d=$id("treeDetail");if(d&&d.scrollIntoView)d.scrollIntoView({block:"nearest"});return}
   if(unlockNode(sel.id))renderIntro();
 };
 const unl=$id("treeUnlock");if(unl)unl.onclick=tryUnlock;
 const cc=$id("treeChoiceConfirm");if(cc)cc.onclick=()=>{if(unlockNode(sel.id))renderIntro()};
 const cx=$id("treeChoiceCancel");if(cx)cx.onclick=()=>{pendingChoice=null;sfx.click();renderIntro()};
 const svg=$id("treeSvg"),grp=$id("treeG");
 grp.style.transformOrigin="0 0";
 const apply=smooth=>{grp.style.transition=smooth?"transform .28s ease":"none";
  grp.style.transform=`translate(${treeView.x}px,${treeView.y}px) scale(${treeView.k})`};
 apply(false);
 const zoom=(f,smooth)=>{treeView.k=Math.max(0.55,Math.min(3,treeView.k*f));apply(smooth!==false)};
 $id("treeZoomIn").onclick=()=>zoom(1.25);
 $id("treeZoomOut").onclick=()=>zoom(0.8);
 $id("treeZoomReset").onclick=()=>{treeView=innerWidth<600?{x:-820,y:-820,k:1.82}:{x:0,y:0,k:1};apply(true)};
 svg.addEventListener("wheel",e=>{e.preventDefault();zoom(e.deltaY<0?1.12:0.89)},{passive:false});
 const pts=new Map();let moved=0,lastPinch=0;
 svg.addEventListener("pointerdown",e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;svg.setPointerCapture(e.pointerId)});
 svg.addEventListener("pointermove",e=>{
  if(!pts.has(e.pointerId))return;
  const prev=pts.get(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const rect=svg.getBoundingClientRect(),scale=2000/Math.min(rect.width,rect.height);
  if(pts.size===1){
   const dx=(e.clientX-prev.x)*scale,dy=(e.clientY-prev.y)*scale;
   moved+=Math.abs(e.clientX-prev.x)+Math.abs(e.clientY-prev.y);
   treeView.x+=dx;treeView.y+=dy;apply(false);
  }else if(pts.size===2){
   const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
   if(lastPinch)zoom(d/lastPinch,false);
   lastPinch=d;moved+=10;
  }
 });
 const release=e=>{pts.delete(e.pointerId);if(pts.size<2)lastPinch=0};
 svg.addEventListener("pointerup",release);svg.addEventListener("pointercancel",release);
 box.querySelectorAll("[data-node]").forEach(el=>{
  const pickNode=()=>{
   if(moved>8)return;
   const nd=nodeById(el.dataset.node);
   treeSel=nd.id;
   if(nodeAvailable(nd)&&treeState().points>=nd.cost){
    const f=forkForNode(nd.id);
    if(f&&!forkChoice(f)){pendingChoice=nd.id;sfx.click();renderIntro();
     const d=$id("treeDetail");if(d&&d.scrollIntoView)d.scrollIntoView({block:"nearest"});return}
    unlockNode(nd.id);renderIntro();return}
   sfx.click();renderIntro();
  };
  el.addEventListener("click",pickNode);
  el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();moved=0;pickNode()}});
 });
}

startGame=function(loc,nodeId,opts){
 loc=loc||"store";
 let nd=nodeId?nodeById(nodeId):null;
 if(!nd)nd=NODES.find(n=>n.loc===loc&&nodeUnlocked(n.id)&&!nodeCleared(n.id))
   ||NODES.find(n=>n.loc===loc&&nodeUnlocked(n.id));
 if(!nd||!nodeUnlocked(nd.id)){renderIntro();return}
 const mastery=!!(opts&&opts.mastery&&nodeCleared(nd.id));
 const corrupted=!!(opts&&opts.corrupted&&nodeCleared(nd.id));
 run={loc:nd.loc,node:nd.id,mastery,corrupted,failed:false,turns:makeNodeTurns(nd,mastery,corrupted),i:0,stars:0,attempts:0,xp:0,missed:0,done:false,answered:null,hintShown:false,firstTry:[],pointsEarned:0,masteryStars:0};
 game=run;renderGame();
};
function hearable(t){try{return !!(window.KoreanAudio&&window.KoreanAudio.has&&window.KoreanAudio.has(t))}catch(e){return false}}
renderGame=function(){
 const box=$id("gameBox");if(!box)return;
 if(!run){renderIntro();return}
 if(run.done){
  const L=LOCS.find(l=>l.id===run.loc),g=state();
  const nd=nodeById(run.node);
  box.innerHTML=`<div class="game-scene" style="text-align:center"><span class="eyebrow">${run.failed?"☠ Corrupted run ended — one fail":run.corrupted?"☠ Corrupted clear!":run.mastery?"★ Mastery complete":"Mission complete"} · <span lang="ko">${esc(L.ko)}</span></span>
   <p class="stars" style="font-size:2rem" role="img" aria-label="${run.stars} of ${run.turns.length} stars">${"★".repeat(run.stars)}${"☆".repeat(run.turns.length-run.stars)}</p>
   <p class="rvbig" lang="ko">${run.stars>=Math.ceil(run.turns.length*0.75)?"잘했어요!":run.stars>=4?"좋아요!":"괜찮아요."}</p>
   <p class="hint">+${run.xp} XP${run.missed?" · phrases you missed are in Mistakes.":" · no misses!"}
   ${run.failed?" · no completion reward — try Corrupted again":""}${run.pointsEarned?" · ◆ +"+run.pointsEarned+" points — next mission stays locked until you click its node in the tree to unlock it":""}${run.mastery?" · mastery "+"★".repeat(run.masteryStars)+"☆".repeat(3-run.masteryStars)+" on this mission"+(nd&&!nd.key&&nd.loc!=="mix"?" · branch mastery ★ "+branchMastery(nd.loc)+"/"+KEYSTONE_MASTERY+" toward the B1 keystone (still click to unlock it)":""):""}</p>
   <div class="actions" style="justify-content:center">
    <button class="btn primary" id="gameAgain" type="button">${run.corrupted?"☠ Corrupted again":run.mastery?"★ Mastery again":"Play again"}</button>
    <button class="btn ghost" id="gamePlaces" type="button">Skill tree</button>
    <button class="btn ghost" id="gameHome" type="button">Home</button></div></div>`;
  $id("gameAgain").onclick=()=>run.node?startGame(run.loc,run.node,{mastery:run.mastery,corrupted:run.corrupted}):startScenario(run.loc);
  $id("gamePlaces").onclick=()=>{run=null;game=null;renderIntro()};
  $id("gameHome").onclick=()=>showScreen("home");
  return;
 }
 const r=run.turns[run.i],done=run.answered!=null,ok=done&&run.answered===r.ans;
 const L=LOCS.find(l=>l.id===run.loc);
 const phraseSaved=saved.some(x=>x.ko===r.opts[r.ans]);
 box.innerHTML=`<div class="game-scene">
  <div class="rs-head" style="margin:0"><span class="rvlab"><span lang="ko">${esc(L.icon+" "+L.ko)}</span>${run.node&&nodeById(run.node)?" · <span lang=\"ko\">"+esc(nodeById(run.node).ko)+"</span>"+(nodeById(run.node).key?" · B1":"")+(run.corrupted?" · ☠ Corrupted — one fail ends it":run.mastery?" · ★ Mastery":"")+(prestigeLevel()?" · ⭐ P"+prestigeLevel():""):""} · Round ${run.i+1} of ${run.turns.length}</span>
   <div class="meter"><i style="width:${Math.round((run.i+(done?1:0))/run.turns.length*100)}%"></i></div>
   <span class="stars" role="img" aria-label="${run.stars} of ${run.turns.length} stars earned">${"★".repeat(run.stars)}${"☆".repeat(run.turns.length-run.stars)}</span></div>
  ${r.say?`<div class="bubble"><div class="who">${esc(r.who)}</div><div class="ko" lang="ko">${esc(r.say)}</div>
   ${run.corrupted?"":`<div class="hint">${esc(r.sayEn)}</div>`}
   <div class="actions"><button class="btn sm" id="gameHear" type="button">▶ Hear it</button></div></div>`:""}
  <p class="qprompt">${esc(r.sit)}</p>
  <div class="opts" role="group" aria-label="What do you say?">
   ${r.opts.map((o,i)=>`<button type="button" class="opt${done?(i===r.ans?" right":i===run.answered?" wrong":""):""}" data-game="${i}" lang="ko" ${done?"disabled":""}>${esc(o)}</button>`).join("")}
  </div>
  <div id="gameFb">${done?`<div class="fb${ok?"":" bad"}"><p class="fbh">${ok?"✓ 맞아요!":"✗ The natural one is \u201c"+esc(r.opts[r.ans])+"\u201d."}</p>
   <p class="hint">${esc(r.why)}</p>
   <div class="actions"><button class="btn sm" id="gameHearAns" type="button">▶ Hear it</button>
   <button class="btn sm" id="gameSave" type="button"${phraseSaved?" disabled":""}>${phraseSaved?"Saved ✓":"Save phrase"}</button>
   <button class="btn primary" id="gameNext" type="button">${run.i===run.turns.length-1?"Finish":"Next"}</button></div></div>`:""}</div>
 </div>`;
 const hear=$id("gameHear");if(hear)hear.onclick=()=>speak(plainKo(r.say),.9);
 box.querySelectorAll("[data-game]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.game;run.attempts++;
  if(i===r.ans){
   run.answered=i;run.firstTry.push(run.attempts===1);
   if(run.attempts===1)run.stars++;
   const xp=run.corrupted?(run.attempts===1?20:12):(run.attempts===1?10:6);
   run.xp+=awardXP(xp,b,{mode:"game",kind:"recognition",feat:r.feat,correct:true});sfx.good();
   logMiss({type:"game",feat:r.feat,ko:r.opts[r.ans],en:r.en},true);
   renderGame();
  }else if(run.corrupted){
   run.failed=true;run.done=true;run.missed++;sfx.bad();
   logMiss({type:"game",feat:r.feat,ko:r.opts[r.ans],en:r.en,wrong:r.opts[i],note:r.why},false);
   saveProg();if(window.autoSnap)autoSnap("After corrupted mission (failed)");renderGame();
  }else if(run.attempts===1){
   sfx.bad();b.disabled=true;b.classList.add("wrong");
   $id("gameFb").innerHTML=`<div class="fb bad"><p class="fbh">Not quite — hint:</p><p class="hint">${esc(r.hint||"Think about who you are talking to, and the speech level.")} Try again.</p></div>`;
  }else{
   run.answered=i;run.firstTry.push(false);run.missed++;
   run.xp+=awardXP(2,b,{mode:"game",kind:"recognition",feat:r.feat,correct:false});sfx.bad();
   logMiss({type:"game",feat:r.feat,ko:r.opts[r.ans],en:r.en,wrong:r.opts[i],note:r.why},false);
   renderGame();
  }
 });
 const ha=$id("gameHearAns");if(ha)ha.onclick=()=>speak(plainKo(r.opts[r.ans]),.9);
 const sv=$id("gameSave");if(sv)sv.onclick=()=>{
  const ko=r.opts[r.ans];
  if(!saved.some(x=>x.ko===ko)){
   saved.unshift({id:uid(),ko,en:r.en,meta:L.ko+" game",box:1,due:0});
   persist();renderSaved();paintStats();toast("Phrase saved to Review");
  }
  sv.textContent="Saved \u2713";sv.disabled=true;
 };
 const nx=$id("gameNext");if(nx)nx.onclick=()=>{
  run.i++;run.attempts=0;run.answered=null;run.hintShown=false;
  if(run.i>=run.turns.length){
   run.done=true;
   const g=state(),st=g.loc[run.loc];
   st.done=(st.done||0)+1;st.best=Math.max(st.best||0,run.stars);
   const nd=nodeById(run.node),firstClear=nd&&!nodeCleared(nd.id);
   if(nd){const rec=g.nodeDone[nd.id]||(g.nodeDone[nd.id]={done:0,best:0});
    rec.done=(rec.done||0)+1;rec.best=Math.max(rec.best||0,run.stars);
    if(run.mastery){const frac=run.stars/run.turns.length;
     run.masteryStars=frac>=0.875?3:frac>=0.625?2:frac>=0.375?1:0;
     rec.mastery=Math.max(rec.mastery||0,run.masteryStars);
     rec.masteryRuns=(rec.masteryRuns||0)+1}
    if(run.corrupted&&!rec.corrupted){rec.corrupted=1;g.points=(g.points||0)+2;run.pointsEarned=(run.pointsEarned||0)+2}
    if(firstClear&&!run.mastery&&!run.corrupted){g.points=(g.points||0)+nd.earn;run.pointsEarned=nd.earn}}
   g.best=Math.max(g.best||0,run.stars);
   st.recent=(st.recent||[]).concat(run.firstTry).slice(-20);
   if(st.recent.length>=16){
    const acc=st.recent.filter(Boolean).length/st.recent.length;
    if(acc>=0.8&&st.tier<3)st.tier++;
    else if(acc<0.5&&st.tier>1)st.tier--;
   }
   saveProg();
   run.xp+=awardXP(run.corrupted?25:10,nx,{mode:"game",kind:"completion",round:true,correct:run.missed===0});
   sfx.done();if(run.stars>=Math.ceil(run.turns.length*0.75))confetti();
   if(run.pointsEarned)setTimeout(()=>sfx.unlock(),380);if(window.autoSnap)autoSnap("After mission"+(run.mastery?" ★":run.corrupted?" ☠":""));
  }
  renderGame();
 };
};
/* Home: game big card (tree progress, tap opens tree) + Continue +
   A2→B1 progress + streak. Nothing else. */
function a2ToB1Progress(){
 let ringFrac=0,cov=0,coreTotal=54,ringReady=false;
 try{
  const core=FEATS.filter(f=>!f.key.startsWith("skill:"));coreTotal=core.length;
  const A=window.__ksbAdaptive;
  if(A&&A.state&&A.eff){const st=A.state(),now=Date.now();let credit=0,ev=0;
   for(const f of core){const e=A.eff(st.tags[f.key],now);
    credit+=e.adj*Math.min(1,e.evidence/2);ev+=e.evidence;if(e.evidence>=2)cov++}
   ringFrac=core.length?credit/core.length:0;ringReady=cov>=1||ev>=2;
   if(!ringReady)ringFrac=0;}
 }catch(e){}
 const b1=b1Status();
 let lessons=0;try{const ls=(ensureMeta().course||{}).lessons||{};
  for(let n=26;n<=33;n++)if(ls[n]&&ls[n].completedAt)lessons++}catch(e){}
 const lockinFrac=b1.lockin?1:0.85*lessons/8;
 let particleFrac=0;
 try{const ps=b1ParticleStats();
  const coreCov=B1_CORE_KEYS.reduce((a,k)=>a+Math.min(ps.perKey[k]||0,5)/5,0)/B1_CORE_KEYS.length;
  particleFrac=b1.particles?1:Math.min(ps.attempts/30,1)*
   (ps.attempts?Math.min((ps.correct/ps.attempts)/0.9,1):0)*(0.7+0.3*coreCov);
 }catch(e){}
 const pct=b1.unlocked&&ringFrac>=0.99?100:
  Math.round(100*(0.5*ringFrac+0.25*lockinFrac+0.25*particleFrac));
 return{pct,ringPct:Math.round(ringFrac*100),cov,coreTotal,ringReady,b1,lessons};
}
const _prevRenderDashboard=renderDashboard;
renderDashboard=function(){
 _prevRenderDashboard();
 try{
  const grid=$id("dashGrid");if(!grid)return;
  const cards=[...grid.children];
  const cont=cards.find(c=>c.classList&&c.classList.contains("continue-card"));
  const streak=cards.find(c=>/Streak & XP/.test(c.textContent||""));
  /* Game is off Home (Practice tab): never create/prepend a game card.
     Keep Continue, Streak and the injector-owned cards; drop the rest
     of the base dashboard cards. */
  const KEEP=["schedToday","dictHomeCard","opHomeCard","b1pHomeStudy","homeProgress","abgBenchHome"];
  cards.forEach(c=>{if(c!==cont&&c!==streak&&!KEEP.includes(c.id))c.remove()});
  const pr=a2ToB1Progress();
  const progSig=[pr.pct,pr.cov,pr.coreTotal,pr.ringReady?1:0,pr.b1.unlocked?1:0,pr.b1.remainingText||""].join("|");
  let prog=$id("homeProgress");
  if(prog&&prog.dataset.progSig===progSig){
   /* unchanged: keep node (and its hc-head) untouched */
  }else{
  if(prog)prog.remove();
  prog=document.createElement("div");
  prog.className="card";prog.id="homeProgress";prog.style.cursor="pointer";
  prog.innerHTML=`<span class="eyebrow">A2 → B1 progress</span>
   <h2>${pr.pct}% <span class="hint" style="font-size:.95rem">to ready to start B1</span></h2>
   <div class="meter" role="progressbar" aria-label="A2 to B1 progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pr.pct}"><i style="width:${pr.pct}%"></i></div>
   <p class="hint">${pr.ringReady?`Coverage ${pr.cov}/${pr.coreTotal} A2 topics`:"Answer a few questions and this fills in"} · ${pr.b1.unlocked?"🔓 B1 content unlocked":esc(pr.b1.remainingText)}</p>
   <p class="hint">Estimate only.</p>`;
  prog.dataset.progSig=progSig;
  if(streak)grid.insertBefore(prog,streak);else grid.appendChild(prog);
  prog.onclick=()=>{try{showScreen("practice/progress")}catch(e){}};
  }
  /* Single Home owner finishes the render synchronously, same task:
     injectors, order, declutter, decorate, dock — before any paint. */
  if(window.__ksbHomeAssemble)window.__ksbHomeAssemble();
 }catch(e){}
};
const _prevDashGo=dashGo;
dashGo=function(act){
 if(act==="game"){showScreen("practice");switchTab("game");run=null;game=null;renderIntro();return}
 _prevDashGo(act);
};
window.__ksbGame2={state,unlocked,startGame,renderIntro,makeTurns,makeNodeTurns,NODES,nodeById,nodeUnlocked,nodeCleared,nodeAvailable,unlockNode,treeProgress,treeState,a2ToB1Progress,LOCS,FORKS,forkForNode,forkForGate,forkChoice,nodeClosed,masteryStars,branchMastery,KEYSTONE_MASTERY,prestigeLevel,corruptedDone,treeFullyCleared,
 get run(){return run}};
})();


/* ---------- init ---------- */
ensureMeta();applySet();wireStatic();
stepIdx=firstIncompleteStep();try{const _u=JSON.parse(store.get("ksb_ui")||"null");if(_u&&Number.isInteger(_u.stepIdx))stepIdx=Math.max(0,Math.min(stepsFor().length-1,_u.stepIdx))}catch(e){}
const startHash=(location.hash||"").replace("#","").toLowerCase();
const _startAlias={stats:"practice/progress",progress:"practice/progress",backup:"practice/backup",mistakes:"practice/mistakes",dictation:"practice/dictation",game:"practice/game"};
const _startRoute=_startAlias[startHash]||startHash;
showScreen(NAV.some(n=>n[0]===_startRoute.split("/")[0])?_startRoute:"home",false);
applySteps();applyBlur();renderSaved();paintStats();checkBackupBanner();

window.toast=toast;window.__ksbSavePhrase=(ko,en,meta)=>{en=String(en||'').trim()||('Say it in Korean'+(meta?' · '+meta:''));if(!saved.some(x=>x.ko===ko)){saved.unshift({id:uid(),ko,en,meta:meta||'과제',box:1,due:0});persist();renderSaved();paintStats();toast('Phrase saved to Review')}else{const ex=saved.find(x=>x.ko===ko);if(ex&&!String(ex.en||'').trim()){ex.en=en;persist();renderSaved()}}return true};window.__ksbApp={showScreen,startRS,resumeRS,renderDashboard,makeComposer,weakFeats,levelOf,ensureMeta,awardXP,touchStreak,reconcileStreak,noteAnswerDay,paintStats,saveProg,flushProg,makeComposer,hangulKeyboardHTML,wireKeyboard,typeOutHTML,QWERTY,micStopAll,micGrade,micCloseProtect,gradeVoice,normVoice,speakingDiff,speakingDiffHTML,recordSpeaking,get RS(){return RS},get SET(){return SET},get prog(){return prog},get saved(){return saved}};
})();
