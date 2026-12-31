/* ===== A2 -> B1 bridge: connectors, narration, grammar contrast, 1-min retell (2026-12-30) ===== */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const app=()=>window.__ksbApp||{};
function meta(){const a=app();const p=a.prog||{};p.meta=p.meta||{};const m=p.meta.a2b1&&typeof p.meta.a2b1==="object"?p.meta.a2b1:(p.meta.a2b1={});
 ["conn","narr","contrast","retell","opinion","refuse","gist","readinf","diary"].forEach(k=>{if(!m[k]||typeof m[k]!=="object")m[k]={done:0,correct:0,total:0,lastAt:0}});
 if(!Array.isArray(m.retellLog))m.retellLog=[];m.retellLog=m.retellLog.filter(x=>x&&typeof x==="object").slice(0,30);
 return m}
function save(){try{app().saveProg&&app().saveProg()}catch(e){}}
function finish(mode,correct,total,anchor){
 const m=meta();m[mode].done++;m[mode].correct+=correct;m[mode].total+=total;m[mode].lastAt=Date.now();save();
 try{app().awardXP&&app().awardXP(10,anchor||null,{mode:"a2b1-"+mode,kind:"completion",round:true,correct:correct===total})}catch(e){}
 try{app().touchStreak&&app().touchStreak()}catch(e){}
 try{window.__ksbSnapWhen&&window.__ksbSnapWhen()}catch(e){}
}

/* ---- 1. Connector drills: 그래서 / 그런데 / 하지만 / 그러면 / 그리고 ---- */
const CONN=[
 {a:"비가 많이 왔어요.",b:"집에 일찍 갔어요.",ans:"그래서",en:"It rained a lot. So I went home early.",why:"그래서 = so / therefore: the second sentence is the result of the first."},
 {a:"한국어를 공부하고 싶어요.",b:"시간이 없어요.",ans:"그런데",en:"I want to study Korean. But I have no time.",why:"그런데 = but / however, and it also softens into 'by the way'. Here it turns against the wish."},
 {a:"이 식당은 비싸요.",b:"음식이 정말 맛있어요.",ans:"하지만",en:"This restaurant is expensive. But the food is really good.",why:"하지만 = but, a clear contrast between expensive and delicious."},
 {a:"내일 비가 오면 어떻게 해요?",b:"집에서 영화를 봐요.",ans:"그러면",en:"What if it rains tomorrow? Then let's watch a film at home.",why:"그러면 = then / in that case: it answers a condition or a question."},
 {a:"아침에 운동했어요.",b:"샤워하고 아침을 먹었어요.",ans:"그리고",en:"I exercised in the morning. And I showered and ate breakfast.",why:"그리고 = and: it simply adds the next thing, no cause or contrast."},
 {a:"어제 너무 피곤했어요.",b:"일찍 잤어요.",ans:"그래서",en:"I was so tired yesterday. So I went to bed early.",why:"그래서 links cause to result: tired, so early bed."},
 {a:"친구를 만나러 갔어요.",b:"친구가 집에 없었어요.",ans:"그런데",en:"I went to meet my friend. But my friend wasn't home.",why:"그런데 introduces the unexpected turn: the friend was out."},
 {a:"한국어는 어려워요.",b:"재미있어요.",ans:"하지만",en:"Korean is hard. But it's fun.",why:"하지만 contrasts hard with fun. 그래서 would wrongly say 'so it's fun'."},
 {a:"배가 고파요.",b:"뭐 먹을까요?",ans:"그러면",en:"I'm hungry. Then what shall we eat?",why:"그러면 = then: it moves from a situation to a suggestion or question."},
 {a:"책을 읽었어요.",b:"음악도 들었어요.",ans:"그리고",en:"I read a book. And I listened to music too.",why:"그리고 adds a second activity. Nothing here is a result or a contrast."},
 {a:"길이 많이 막혔어요.",b:"회의에 늦었어요.",ans:"그래서",en:"Traffic was really bad. So I was late for the meeting.",why:"그래서: bad traffic caused being late."},
 {a:"새 휴대폰을 사고 싶어요.",b:"돈이 부족해요.",ans:"그런데",en:"I want to buy a new phone. But I don't have enough money.",why:"그런데 turns from the wish to the problem."},
 {a:"겨울은 추워요.",b:"눈이 와서 예뻐요.",ans:"하지만",en:"Winter is cold. But the snow makes it pretty.",why:"하지만 = but: cold, yet pretty."},
 {a:"지금 출발하면 늦어요.",b:"택시를 타요.",ans:"그러면",en:"If we leave now we'll be late. Then let's take a taxi.",why:"그러면 answers the problem with a plan: in that case, taxi."},
 {a:"시장에서 사과를 샀어요.",b:"빵도 샀어요.",ans:"그리고",en:"I bought apples at the market. And I bought bread too.",why:"그리고 simply adds bread to the shopping."},
 {a:"감기에 걸렸어요.",b:"오늘은 집에서 쉬어요.",ans:"그래서",en:"I caught a cold. So I'm resting at home today.",why:"그래서: the cold is the reason for resting."},
 {a:"영화가 재미있었어요.",b:"조금 길었어요.",ans:"그런데",en:"The film was fun. But it was a bit long.",why:"그런데 adds a small 'but' after praise — very natural in speech."},
 {a:"그는 키가 커요.",b:"농구를 잘 못해요.",ans:"하지만",en:"He's tall. But he's not good at basketball.",why:"하지만 contrasts tall with not good at basketball."},
 {a:"주말에 시간이 있어요?",b:"같이 등산 가요.",ans:"그러면",en:"Do you have time this weekend? Then let's go hiking together.",why:"그러면 = then: it builds a suggestion on the answer."},
 {a:"한국 친구를 만났어요.",b:"같이 저녁을 먹었어요.",ans:"그리고",en:"I met a Korean friend. And we had dinner together.",why:"그리고 adds what happened next."},
 {a:"시험이 어려웠어요.",b:"점수가 낮았어요.",ans:"그래서",en:"The exam was hard. So my score was low.",why:"그래서 links the hard exam to the low score."},
 {a:"일찍 일어나려고 했어요.",b:"늦게 일어났어요.",ans:"그런데",en:"I tried to get up early. But I got up late.",why:"그런데: the plan and the result don't match."},
 {a:"이 옷은 예뻐요.",b:"저한테는 조금 커요.",ans:"하지만",en:"These clothes are pretty. But they're a bit big on me.",why:"하지만 contrasts pretty with too big."},
 {a:"내일은 쉬는 날이에요.",b:"늦게까지 잘 거예요.",ans:"그래서",en:"Tomorrow is a day off. So I'll sleep in late.",why:"그래서: day off, so sleeping in."}
];
const CONN_OPTS=["그래서","그런데","하지만","그러면","그리고"];

/* ---- 2. Past / future narration ---- */
const NARR=[
 {en:"Yesterday I studied Korean, and tomorrow I'll meet a friend.",opts:["어제 한국어를 공부했고, 내일 친구를 만날 거예요.","어제 한국어를 공부하고, 내일 친구를 만났어요.","내일 한국어를 공부했고, 어제 친구를 만날 거예요.","어제 한국어를 공부할 거고, 내일 친구를 만났어요."],ans:0,why:"어제 takes past 공부했고 (-고 links, past on the verb before it in a two-time sentence), 내일 takes future 만날 거예요."},
 {en:"Last week I went to Busan. Next week I'll go to Jeju.",opts:["지난주에 부산에 갈 거예요. 다음 주에 제주에 갔어요.","지난주에 부산에 갔어요. 다음 주에 제주에 갈 거예요.","지난주에 부산에 가요. 다음 주에 제주에 가요.","다음 주에 부산에 갔어요. 지난주에 제주에 갈 거예요."],ans:1,why:"지난주 = last week (past 갔어요), 다음 주 = next week (future 갈 거예요)."},
 {en:"This morning I drank coffee. Tonight I'll watch a drama.",opts:["오늘 아침에 커피를 마실 거예요. 오늘 밤에 드라마를 봤어요.","오늘 밤에 커피를 마셨어요. 오늘 아침에 드라마를 볼 거예요.","오늘 아침에 커피를 마셨어요. 오늘 밤에 드라마를 볼 거예요.","오늘 아침에 커피를 마셔요. 오늘 밤에 드라마를 봐요."],ans:2,why:"아침 already passed → 마셨어요. 밤 is still coming → 볼 거예요."},
 {en:"When I was young I lived in the countryside, but now I live in Seoul.",opts:["어렸을 때 시골에 살 거예요. 지금은 서울에 살았어요.","어렸을 때 시골에 살아요. 지금은 서울에 살아요.","지금 시골에 살았어요. 어렸을 때 서울에 살아요.","어렸을 때 시골에 살았어요. 지금은 서울에 살아요."],ans:3,why:"어렸을 때 (when I was young) is past 살았어요; 지금 is present 살아요."},
 {en:"I ate lunch, then I went to the library.",opts:["점심을 먹고 도서관에 갔어요.","점심을 먹을 거고 도서관에 갔어요.","도서관에 가고 점심을 먹을 거예요.","점심을 먹어서 도서관에 갈 거예요."],ans:0,why:"먹고 … 갔어요: -고 chains the actions and the final verb carries the past tense."},
 {en:"Tomorrow I'll get up early and exercise.",opts:["내일 일찍 일어났고 운동했어요.","내일 일찍 일어나서 운동할 거예요.","어제 일찍 일어나서 운동할 거예요.","내일 일찍 일어나서 운동했어요."],ans:1,why:"내일 needs future: 운동할 거예요. 일어나서 links getting up to exercising."},
 {en:"It rained yesterday, so today the weather is cool.",opts:["오늘 비가 왔어요. 그래서 어제 날씨가 시원해요.","어제 비가 올 거예요. 그래서 오늘 날씨가 시원했어요.","어제 비가 왔어요. 그래서 오늘 날씨가 시원해요.","어제 비가 와요. 그래서 오늘 날씨가 시원할 거예요."],ans:2,why:"Yesterday's rain is past 왔어요; today's cool weather is present 시원해요."},
 {en:"Next year I want to travel to Korea.",opts:["작년에 한국에 여행 가고 싶어요.","내년에 한국에 여행 갔어요.","내년에 한국에 여행 가고 싶었어요.","내년에 한국에 여행 가고 싶어요."],ans:3,why:"내년 (next year) + present want 싶어요. 싶었어요 would mean 'wanted' in the past."},
 {en:"I finished work and came home.",opts:["일을 끝내고 집에 왔어요.","일을 끝낼 거고 집에 왔어요.","집에 오고 일을 끝낼 거예요.","일을 끝내서 집에 올 거예요."],ans:0,why:"끝내고 … 왔어요: sequence in the past, tense on the last verb."},
 {en:"Last night I couldn't sleep well, so I'm tired today.",opts:["오늘 밤에 잘 못 잤어요. 그래서 어제 피곤해요.","어젯밤에 잘 못 잤어요. 그래서 오늘 피곤해요.","어젯밤에 잘 못 잘 거예요. 그래서 오늘 피곤했어요.","어젯밤에 잘 못 자요. 그래서 오늘 피곤할 거예요."],ans:1,why:"어젯밤 past 못 잤어요 → 그래서 오늘 피곤해요 (present result)."},
 {en:"On the weekend I'll clean my room and rest.",opts:["주말에 방을 청소했고 쉴 거예요.","주말에 방을 청소하고 쉬었어요.","주말에 방을 청소하고 쉴 거예요.","지난 주말에 방을 청소하고 쉴 거예요."],ans:2,why:"Future plan: 청소하고 쉴 거예요 — the future ending goes on the final verb."},
 {en:"When I arrived at the station, the train had already left.",opts:["역에 도착할 때 기차가 이미 떠날 거예요.","역에 도착했을 때 기차가 이미 떠났어요.","역에 도착할 때 기차가 이미 떠났어요.","역에 도착했을 때 기차가 이미 떠날 거예요."],ans:1,why:"도착했을 때 = when I arrived (past). 떠났어요 keeps the whole scene in the past."},
 {en:"I used to drink a lot of coffee, but these days I drink tea.",opts:["예전에는 커피를 많이 마실 거예요. 요즘은 차를 마셨어요.","예전에는 커피를 많이 마셨어요. 요즘은 차를 마셔요.","요즘은 커피를 많이 마셨어요. 예전에는 차를 마셔요.","예전에는 커피를 많이 마셔요. 요즘은 차를 마셨어요."],ans:1,why:"예전에는 (in the past) 마셨어요 vs 요즘은 (these days) 마셔요."},
 {en:"After I graduate, I'll look for a job.",opts:["졸업한 후에 취직했어요.","졸업하기 전에 취직할 거예요.","졸업한 후에 취직할 거예요.","졸업한 후에 취직해요."],ans:2,why:"졸업한 후에 = after graduating; the job search is future 취직할 거예요."},
 {en:"Yesterday was busy, but tomorrow will be quiet.",opts:["어제는 바쁠 거예요. 내일은 조용했어요.","어제는 바빴어요. 내일은 조용할 거예요.","내일은 바빴어요. 어제는 조용할 거예요.","어제는 바빠요. 내일은 조용해요."],ans:1,why:"어제 바빴어요 (past), 내일 조용할 거예요 (future)."},
 {en:"First I'll eat, then I'll study.",opts:["먼저 공부하고 그다음에 먹을 거예요.","먼저 먹었고 그다음에 공부했어요.","먼저 먹고 그다음에 공부할 거예요.","먼저 먹을 거고 그다음에 공부했어요."],ans:2,why:"먼저 … 그다음에 orders the plan; future 공부할 거예요 ends it."},
 {en:"I met my friend last month, and I'll meet her again this month.",opts:["지난달에 친구를 만날 거예요. 이번 달에 또 만났어요.","지난달에 친구를 만났어요. 이번 달에 또 만날 거예요.","이번 달에 친구를 만났어요. 지난달에 또 만날 거예요.","지난달에 친구를 만나요. 이번 달에 또 만나요."],ans:1,why:"지난달 past 만났어요, 이번 달 future 만날 거예요."},
 {en:"It will probably rain tomorrow, so I'll take an umbrella.",opts:["내일 비가 왔어요. 그래서 우산을 가져갔어요.","내일 비가 올 것 같아요. 그래서 우산을 가져갈 거예요.","어제 비가 올 것 같아요. 그래서 우산을 가져갈 거예요.","내일 비가 올 것 같았어요. 그래서 우산을 가져갔어요."],ans:1,why:"올 것 같아요 = it looks like it will rain; plan 가져갈 거예요."}
];

/* ---- 7. Grammar contrast ---- */
const CONTRAST=[
 {pair:"-아서/어서 vs -(으)니까",q:"비가 ___ 우산을 가져가세요.",opts:["와서","오니까","오고","오면"],ans:1,why:"Before a command or suggestion (가져가세요), use -(으)니까. -아서/어서 can't come before commands."},
 {pair:"-아서/어서 vs -(으)니까",q:"배가 ___ 밥을 많이 먹었어요.",opts:["고파서","고프니까","고프고","고프면"],ans:0,why:"A plain cause for a past action: -아서/어서 (고파서). -(으)니까 sounds like you're explaining or persuading."},
 {pair:"-아서/어서 vs -(으)니까",q:"시간이 ___ 택시를 탑시다.",opts:["없어서","없으니까","없고","없으면"],ans:1,why:"탑시다 is a suggestion, so -(으)니까. -아서/어서 is blocked before suggestions."},
 {pair:"-아서/어서 vs -(으)니까",q:"어제 늦게 ___ 오늘 피곤해요.",opts:["잤어서","잤으니까","자서","자면"],ans:2,why:"-아서/어서 never takes past tense: 자서, not 잤어서. The past lives in 피곤해요's context."},
 {pair:"-는데 vs -지만",q:"날씨가 좋은데 ___ 좀 추워요.",opts:["바람이 불어요","바람이 불지만","바람이 불어서","바람이 불면"],ans:0,why:"-는데 already sets up the background/contrast, so the second part stays plain: 좋은데 바람이 불어요."},
 {pair:"-는데 vs -지만",q:"한국어는 어렵지만 ___",opts:["재미있어요","재미있는데","재미있어서","재미있으면"],ans:0,why:"-지만 = but, inside one sentence: 어렵지만 재미있어요."},
 {pair:"-는데 vs -지만",q:"저는 커피를 좋아하는데, 동생은 ___",opts:["차를 좋아해요","차를 좋아하지만","차를 좋아해서","차를 좋아하면"],ans:0,why:"-는데 contrasts two people's tastes: 저는 … 좋아하는데, 동생은 차를 좋아해요."},
 {pair:"-고 vs -아서/어서",q:"손을 ___ 밥을 먹어요.",opts:["씻고","씻어서","씻으니까","씻지만"],ans:1,why:"씻어서: washing hands is the necessary step before eating, so -아서/어서 (means/preparation), not plain -고."},
 {pair:"-고 vs -아서/어서",q:"노래를 듣___ 공부해요.",opts:["고","어서","으니까","지만"],ans:0,why:"듣고 공부해요: two things at the same time / in sequence with -고. 들어서 would mean studying because you listened."},
 {pair:"-(으)면 vs -(으)ㄹ 때",q:"집에 ___ 전화해 주세요.",opts:["가면","갈 때","가서","가니까"],ans:0,why:"가면 = if/when you get home (a condition for the request). 갈 때 is about the time of going."},
 {pair:"-(으)면 vs -(으)ㄹ 때",q:"어렸___ 시골에 살았어요.",opts:["으면","을 때","어서","으니까"],ans:1,why:"어렸을 때 = when I was young. -(으)면 would make it a condition, which doesn't fit a memory."},
 {pair:"-려고 vs -기 위해서",q:"한국어를 배우___ 한국에 왔어요.",opts:["려고","기 위해서","아서","니까"],ans:0,why:"배우려고 왔어요: -려고 + 오다/가다 is the natural spoken purpose pattern."},
 {pair:"-려고 vs -기 위해서",q:"건강을 ___ 매일 운동해요.",opts:["위해서","려고","아서","는데"],ans:0,why:"건강을 위해서 = for the sake of health. -려고 needs a verb stem, not a noun + 을/를."},
 {pair:"-아서/어서 vs -(으)니까",q:"맛있___ 많이 드세요.",opts:["어서","으니까","고","지만"],ans:1,why:"드세요 is a polite command/suggestion, so 맛있으니까. -아서/어서 can't precede it."},
 {pair:"-는데 vs -지만",q:"영화는 재미있었는데 ___",opts:["조금 길었어요","조금 길었지만","조금 길어서","조금 길면"],ans:0,why:"재미있었는데 sets the scene; the second clause is plain past 길었어요."},
 {pair:"-고 vs -아서/어서",q:"밥을 다 먹___ 설거지를 했어요.",opts:["고","어서","니까","지만"],ans:0,why:"먹고 설거지를 했어요: first finish eating, then wash up — sequence with -고. 먹어서 would say washing up happened because of eating."},
 {pair:"-(으)면 vs -(으)ㄹ 때",q:"시간이 있___ 같이 밥 먹어요.",opts:["으면","을 때","어서","는데"],ans:0,why:"있으면 = if you have time: a condition before a suggestion."},
 {pair:"-려고 vs -기 위해서",q:"건강하___ 매일 운동해요.",opts:["려고","기 위해서","아서","니까"],ans:1,why:"건강하기 위해서 = in order to be healthy. 건강하려고 doesn't work: -려고 needs an action you intend, not a state."},
 {pair:"-아서/어서 vs -(으)니까",q:"머리가 ___ 약을 먹었어요.",opts:["아파서","아프니까","아프고","아프면"],ans:0,why:"Plain cause + past action: 아파서 약을 먹었어요."},
 {pair:"-는데 vs -지만",q:"값은 비싸지만 ___ 좋아요.",opts:["품질이","품질인데","품질이어서","품질이면"],ans:0,why:"비싸지만 품질이 좋아요: -지만 joins the contrast in one sentence."}
];

/* ---- Opinion ladder: soft -> strong opinion + reason ---- */
const OPINION=[
 {q:"You mildly like a cafe. Pick the softest opinion.",opts:["이 카페가 제일 좋아요.","이 카페가 괜찮은 것 같아요.","이 카페가 최고예요.","이 카페만 가야 해요."],ans:1,why:"괜찮은 것 같아요 = I think it's okay — soft and hedged with -은 것 같아요."},
 {q:"Add a reason: 저는 아침 운동이 좋아요. ___",opts:["왜냐하면 하루가 가벼워지기 때문이에요.","그래서 하루가 가벼워요.","하지만 하루가 가벼워요.","그러면 하루가 가벼워요."],ans:0,why:"왜냐하면 … 때문이에요 gives the reason after an opinion."},
 {q:"Strongest agreement?",opts:["그런 것 같아요.","맞아요, 저도 그렇게 생각해요.","글쎄요.","아닐 수도 있어요."],ans:1,why:"저도 그렇게 생각해요 = I think so too — clear agreement. 글쎄요 hedges."},
 {q:"Politely disagree about a film.",opts:["그 영화는 재미없어요.","저는 조금 다르게 생각해요.","그 영화 보지 마세요.","왜 그 영화를 좋아해요?"],ans:1,why:"조금 다르게 생각해요 softens disagreement instead of a flat negative."},
 {q:"Opinion + reason in one sentence.",opts:["한국어가 재미있어요. 그래서 공부해요.","한국어가 재미있어서 계속 공부하고 싶어요.","한국어가 재미있지만 공부해요.","한국어가 재미있으면 공부해요."],ans:1,why:"-아서 links the feeling to the wish: fun, so I want to keep studying."},
 {q:"Which is a guess, not a fact?",opts:["내일 비가 와요.","내일 비가 올 것 같아요.","내일 비가 왔어요.","내일 비가 오지 않아요."],ans:1,why:"-을 것 같아요 marks a guess about the future."},
 {q:"Recommend with a reason.",opts:["이 책을 읽어 보세요. 이야기가 재미있거든요.","이 책을 읽어 보세요. 그래서 재미있어요.","이 책을 읽으면 재미있어요.","이 책은 재미있지만 읽어 보세요."],ans:0,why:"-거든요 adds a friendly reason after a suggestion."},
 {q:"Soft negative opinion about food.",opts:["맛이 없어요.","저한테는 조금 매운 것 같아요.","먹지 마세요.","왜 이렇게 매워요?"],ans:1,why:"저한테는 … 것 같아요 makes it personal and soft, not absolute."},
 {q:"Rank: which says 'I really think so'?",opts:["그럴 수도 있어요.","정말 그렇게 생각해요.","글쎄요, 잘 모르겠어요.","아마 그럴 거예요."],ans:1,why:"정말 그렇게 생각해요 is the firmest opinion here."},
 {q:"Opinion about studying daily.",opts:["매일 조금씩 공부하는 게 좋은 것 같아요.","매일 공부하면 안 돼요.","공부는 매일 해요.","공부하는 게 좋아요?"],ans:0,why:"-는 게 좋은 것 같아요 = I think doing X is good — a B1 opinion frame."},
 {q:"Give opinion then example.",opts:["예를 들면 김치찌개가 맛있어요.","한국 음식이 맛있어요. 예를 들면 김치찌개요.","김치찌개 때문에 한국 음식이 맛있어요.","한국 음식이 맛있으면 김치찌개요."],ans:1,why:"Opinion first, then 예를 들면 adds the example."},
 {q:"Hedge: you're not sure.",opts:["확실해요.","잘 모르겠지만 그런 것 같아요.","맞아요.","틀렸어요."],ans:1,why:"잘 모르겠지만 … 것 같아요 hedges both ways — classic B1 softener."}
];
/* ---- Polite refusal / request roleplay ---- */
const REFUSE=[
 {q:"Friend invites you tonight, you're tired. Polite refusal?",opts:["안 가요.","오늘은 좀 피곤해서 다음에 같이 가요.","왜 가요?","혼자 가세요."],ans:1,why:"Reason + 다음에 같이 가요 keeps the door open politely."},
 {q:"Coworker asks for help, you're busy.",opts:["바빠요.","지금은 일이 많아서 조금 이따가 도와드릴게요.","도와줄 수 없어요.","다른 사람한테 물어보세요."],ans:1,why:"-아/어 드릴게요 + a later time softens a no at work."},
 {q:"Decline more food at a host's home.",opts:["배불러요.","정말 맛있었어요. 배가 불러서 더는 못 먹겠어요.","안 먹어요.","맛이 없어요."],ans:1,why:"Praise first, then 배가 불러서 — the polite Korean refusal order."},
 {q:"Someone offers a drink you don't want.",opts:["싫어요.","괜찮아요, 저는 물이면 돼요.","왜 줘요?","안 마셔요."],ans:1,why:"괜찮아요 + alternative (물이면 돼요) declines without friction."},
 {q:"Ask a stranger to move a little.",opts:["비키세요.","죄송한데 조금만 비켜 주시겠어요?","여기 서 있지 마세요.","빨리 가세요."],ans:1,why:"죄송한데 + -아/어 주시겠어요? is the polite request frame."},
 {q:"Refuse a sales pitch in a shop.",opts:["안 사요.","괜찮아요, 구경만 할게요.","비싸요.","왜 팔아요?"],ans:1,why:"구경만 할게요 = I'm just looking — standard polite exit."},
 {q:"Friend asks to borrow money, you can't.",opts:["돈 없어요.","미안해요, 지금은 저도 여유가 없어요.","왜 빌려요?","다른 친구한테 빌리세요."],ans:1,why:"미안해요 + 여유가 없어요 explains without a hard no."},
 {q:"Decline a meeting time, suggest another.",opts:["그 시간은 안 돼요.","그 시간은 어려울 것 같아요. 내일은 어때요?","회의 하지 마세요.","몰라요."],ans:1,why:"어려울 것 같아요 + alternative time = polite reschedule."},
 {q:"Ask for the bill politely.",opts:["계산해요.","계산해 주시겠어요?","돈 내세요.","얼마예요? 빨리요."],ans:1,why:"-아/어 주시겠어요? turns a demand into a request."},
 {q:"Refuse overtime tonight.",opts:["오늘은 못 해요.","오늘은 약속이 있어서 먼저 가 보겠습니다.","왜 해야 해요?","내일 하세요."],ans:1,why:"약속이 있어서 + 가 보겠습니다 is formal-polite for work."},
 {q:"Someone apologises for being late. Warm reply?",opts:["늦었어요.","괜찮아요, 저도 방금 왔어요.","왜 늦었어요?","다음에는 오지 마세요."],ans:1,why:"괜찮아요 + 저도 방금 왔어요 removes the guilt."},
 {q:"Decline a second helping of coffee.",opts:["커피 싫어요.","감사해요, 한 잔이면 충분해요.","안 마셔요.","왜 또 줘요?"],ans:1,why:"감사해요 + 충분해요 declines with thanks."}
];
/* ---- Listening gist ladder: audio first, gist then detail ---- */
const GIST=[
 {ko:"오늘은 날씨가 좋아서 공원에서 산책을 했어요. 사람들이 많았지만 기분이 좋았어요.",q:"What is the gist?",opts:["She walked in a park on a nice day","She stayed home because of rain","She met friends at a cafe","She exercised at a gym"],ans:0,why:"날씨가 좋아서 공원에서 산책을 했어요 — park walk, nice weather."},
 {ko:"어제 시장에 가서 사과랑 빵을 샀어요. 사과가 싸서 많이 샀어요.",q:"Why did she buy a lot of apples?",opts:["They were expensive","They were cheap","They were sweet","They were big"],ans:1,why:"사과가 싸서 많이 샀어요 — cheap, so she bought many."},
 {ko:"내일 친구 생일이라서 케이크를 만들 거예요. 처음 만들어서 조금 걱정돼요.",q:"How does she feel about making the cake?",opts:["Confident","A bit worried","Angry","Bored"],ans:1,why:"처음 만들어서 조금 걱정돼요 — first time, a bit worried."},
 {ko:"저는 아침마다 커피를 마셔요. 커피를 안 마시면 졸려요.",q:"What happens without coffee?",opts:["She gets hungry","She gets sleepy","She gets a headache","She feels happy"],ans:1,why:"커피를 안 마시면 졸려요 — sleepy without it."},
 {ko:"주말에 부산에 다녀왔어요. 바다를 보고 회도 먹었어요.",q:"What did she do in 부산?",opts:["Saw the sea and ate raw fish","Climbed a mountain","Visited a museum","Went shopping only"],ans:0,why:"바다를 보고 회도 먹었어요."},
 {ko:"한국어 공부가 어려워서 가끔 포기하고 싶어요. 그래도 재미있어서 계속해요.",q:"Why does she keep studying?",opts:["It is easy","It is fun","Her friend studies too","She needs it for work"],ans:1,why:"그래도 재미있어서 계속해요 — still, it's fun."},
 {ko:"비가 많이 와서 버스가 늦었어요. 그래서 회의에 조금 늦었어요.",q:"Why was she late?",opts:["She woke up late","Traffic was slow","The bus was late in the rain","The meeting moved"],ans:2,why:"비가 많이 와서 버스가 늦었어요."},
 {ko:"새로 산 신발이 편해서 매일 신어요. 색깔도 마음에 들어요.",q:"Why does she wear the shoes daily?",opts:["They were a gift","They are comfortable","They were cheap","They are new"],ans:1,why:"편해서 매일 신어요 — comfortable."},
 {ko:"오늘은 집에서 한국 드라마를 봤어요. 이야기가 슬퍼서 울었어요.",q:"Why did she cry?",opts:["She was tired","The story was sad","She was happy","Her eyes hurt"],ans:1,why:"이야기가 슬퍼서 울었어요."},
 {ko:"친구가 한국에 가서 선물을 사 왔어요. 예쁜 컵을 받았어요.",q:"What gift did she get?",opts:["A pretty cup","A book","Clothes","Snacks"],ans:0,why:"예쁜 컵을 받았어요."}
];
/* ---- 읽기 inference: short passage, infer ---- */
const READINF=[
 {pass:"민수는 매일 아침 여섯 시에 일어나요. 운동을 하고 샤워를 해요. 그리고 회사에 가요.",q:"What can you infer about 민수?",opts:["He dislikes mornings","He has a regular morning routine","He works at home","He exercises at night"],ans:1,why:"매일 같은 순서 — a fixed routine."},
 {pass:"오늘 카페에 사람이 너무 많았어요. 자리가 없어서 그냥 집에 왔어요.",q:"Why did she go home?",opts:["The cafe was closed","There was no seat","Coffee was expensive","It was raining"],ans:1,why:"자리가 없어서 그냥 집에 왔어요."},
 {pass:"지영은 한국어를 2년 공부했어요. 지금은 한국 친구와 전화로 이야기할 수 있어요.",q:"What does this suggest?",opts:["She just started","Her Korean improved a lot","She dislikes phone calls","She lives in Korea"],ans:1,why:"2년 + 전화로 이야기할 수 있어요 — real progress."},
 {pass:"비가 와서 우산을 썼는데도 옷이 젖었어요. 바람이 너무 강했어요.",q:"Why did her clothes get wet despite the umbrella?",opts:["The umbrella broke","The wind was strong","She forgot the umbrella","It snowed"],ans:1,why:"바람이 너무 강했어요."},
 {pass:"이 식당은 작지만 항상 사람이 많아요. 음식이 맛있고 가격도 싸요.",q:"Why is it always busy?",opts:["It is big","Food is good and cheap","It is near a station","It is new"],ans:1,why:"맛있고 가격도 싸요 — both reasons given."},
 {pass:"준호는 어제 늦게까지 일했어요. 오늘은 커피를 세 잔이나 마셨어요.",q:"Why three coffees today?",opts:["He loves coffee","He is probably tired","Coffee was free","He met friends"],ans:1,why:"늦게까지 일했어요 → tired today. Inference, not stated."},
 {pass:"할머니는 매일 시장에 가요. 가게 사람들이 할머니를 다 알아요.",q:"What can you infer?",opts:["She is a regular there","She works at the market","She lives far away","She dislikes shopping"],ans:0,why:"가게 사람들이 다 알아요 — she's a regular."},
 {pass:"시험이 끝나서 친구들과 영화를 봤어요. 오랜만에 웃었어요.",q:"How did she feel before?",opts:["Relaxed","Probably stressed","Hungry","Sleepy only"],ans:1,why:"오랜만에 웃었어요 suggests she hadn't laughed in a while — exam stress."},
 {pass:"새 휴대폰은 사진이 정말 잘 나와요. 그래서 요즘 사진을 많이 찍어요.",q:"Why more photos lately?",opts:["More free time","The camera is good","Friends ask for photos","She travels more"],ans:1,why:"사진이 잘 나와요 → 그래서 많이 찍어요."},
 {pass:"겨울에는 해가 일찍 져요. 다섯 시인데 벌써 어두워요.",q:"What is implied?",opts:["Winter days are short","It is cloudy today","She wakes up late","The clock is wrong"],ans:0,why:"해가 일찍 져요 — short winter days."}
];
/* ---- Diary chunk reuse: reuse the chunk in a new sentence ---- */
const DIARY=[
 {chunk:"-아서/어서 기분이 좋았어요",q:"Reuse it: 친구 ___ 기분이 좋았어요.",opts:["만나서","만나면","만나지만","만나려고"],ans:0,why:"만나서 기분이 좋았어요 reuses the chunk with a new verb."},
 {chunk:"생각보다 재미있었어요",q:"Which diary line reuses the chunk correctly?",opts:["영화가 생각보다 재미있었어요.","영화가 생각보다 재미있으면요.","생각보다 영화 재미있어요?","영화는 생각보다 재미있지만요."],ans:0,why:"생각보다 + past adjective — same frame, new topic."},
 {chunk:"오랜만에 친구를 만났어요",q:"Reuse 오랜만에 with family.",opts:["오랜만에 가족과 밥을 먹었어요.","가족과 오랜만에면 밥을 먹었어요.","오랜만에 가족 밥 먹으면요.","가족이 오랜만에 밥을 먹지만요."],ans:0,why:"오랜만에 + past action — chunk intact."},
 {chunk:"-기 위해서 공부해요",q:"Reuse: 건강___ 운동해요.",opts:["하기 위해서","하면 위해서","하지만 위해서","하려고 위해서"],ans:0,why:"건강하기 위해서 — verb stem + 기 위해서."},
 {chunk:"처음에는 어려웠는데 익숙해졌어요",q:"Reuse for cooking.",opts:["요리가 처음에는 어려웠는데 익숙해졌어요.","요리는 처음에 어렵면 익숙해졌어요.","처음에는 요리 어렵지만 익숙해요?","요리가 어려운데 처음에는 익숙해졌어요."],ans:0,why:"Same 처음에는 …는데 …졌어요 arc, new subject."},
 {chunk:"덕분에 즐거웠어요",q:"Reuse: 친구 ___ 즐거웠어요.",opts:["덕분에","때문에","위해서","대신에"],ans:0,why:"덕분에 is for positive thanks — 친구 덕분에."},
 {chunk:"-는 동안 음악을 들었어요",q:"Reuse: 기다리___ 책을 읽었어요.",opts:["는 동안","면 동안","지만 동안","려고 동안"],ans:0,why:"기다리는 동안 — while waiting."},
 {chunk:"마음에 들어서 자주 입어요",q:"Reuse for shoes.",opts:["신발이 마음에 들어서 자주 신어요.","신발이 마음에 들면 자주 신어요.","마음에 신발 들어서 신어요.","신발을 마음에 들어서 입어요."],ans:0,why:"마음에 들어서 + 자주, verb changed to 신어요 for shoes."},
 {chunk:"피곤해서 일찍 잤어요",q:"Reuse with a different reason.",opts:["머리가 아파서 일찍 잤어요.","머리가 아프면 일찍 잤어요.","머리가 아프지만 일찍 잤어요.","머리가 아프려고 일찍 잤어요."],ans:0,why:"-아서 cause frame reused: 아파서 일찍 잤어요."},
 {chunk:"다음에는 더 잘하고 싶어요",q:"Which keeps the chunk natural?",opts:["다음에는 한국어로 더 잘 말하고 싶어요.","다음에는 더 잘하면 싶어요.","다음에 더 잘하고 싶지만요.","더 잘하고 다음에는 싶어요."],ans:0,why:"다음에는 … 더 잘 …고 싶어요 — frame preserved."}
];

const MODES={
 conn:{title:"Connector drills",ko:"그래서 · 그런데 · 하지만 · 그러면",desc:"Pick the connector that fits the logic between two sentences."},
 narr:{title:"Past → future narration",ko:"어제 · 오늘 · 내일",desc:"Tell it in the right tense: yesterday, today, tomorrow."},
 contrast:{title:"Grammar contrast",ko:"-아서 vs -(으)니까",desc:"Near-twins, different jobs. Pick the one that fits."},
 opinion:{title:"Opinion ladder",ko:"제 생각에는 · 왜냐하면",desc:"Soft to strong opinions, with reasons."},
 refuse:{title:"Polite refusal",ko:"죄송한데 · 다음에 같이 가요",desc:"Say no politely, request politely."},
 gist:{title:"Listening gist ladder",ko:"듣고 · 무슨 이야기예요?",desc:"Listen first, catch the gist, then the detail."},
 readinf:{title:"읽기 inference",ko:"읽고 · 왜 그럴까요?",desc:"Short passage, infer what is not said."},
 diary:{title:"Diary chunk reuse",ko:"일기 · 덩어리 다시 쓰기",desc:"Reuse yesterday\u2019s chunks in new diary lines."},
 retell:{title:"1-minute retell",ko:"처음에 · 그다음에 · 마지막에",desc:"Watch a short 과제 segment, then retell it in 60 seconds."}
};

let root=null,state=null,timer=null;
function statsLine(k){const m=meta()[k];return m.done?("Done "+m.done+"×"+(m.total?" · "+Math.round(m.correct/m.total*100)+"%":"")):"Not tried yet"}
function home(){
 clearInterval(timer);state=null;
 root.innerHTML='<div class="a2b1-grid">'+Object.keys(MODES).map(k=>{
  const d=MODES[k];
  return '<button type="button" class="a2b1-card" data-a2b1-mode="'+k+'"><span class="a2b1-ko">'+E(d.ko)+'</span><strong>'+E(d.title)+'</strong><span>'+E(d.desc)+'</span><small>'+E(statsLine(k))+'</small></button>';
 }).join("")+'</div><p class="hint">A2 → B1 bridge · short sessions · progress saves automatically.</p>';
 root.querySelectorAll("[data-a2b1-mode]").forEach(b=>b.addEventListener("click",()=>start(b.dataset.a2b1Mode)));
}
function start(mode){ if(mode==="retell")return retellHome(); quiz(mode); }

function quiz(mode){
 const bank={conn:CONN,narr:NARR,contrast:CONTRAST,opinion:OPINION,refuse:REFUSE,gist:GIST,readinf:READINF,diary:DIARY}[mode];
 const items=shuffle(bank).slice(0,mode==="gist"?5:8);
 state={mode,items,i:0,correct:0,answered:false,hintUsed:false};
 renderQ();
}
function renderQ(){
 const s=state,it=s.items[s.i];
 let prompt="",opts=[];
 if(s.mode==="conn"){prompt='<p class="a2b1-ko-big">'+E(it.a)+'</p><p class="a2b1-ko-big">___ '+E(it.b)+'</p><p class="hint">'+E(it.en)+'</p>';
  opts=shuffle([it.ans].concat(shuffle(CONN_OPTS.filter(o=>o!==it.ans)).slice(0,3)));}
 else if(s.mode==="narr"){prompt='<p class="a2b1-en-big">'+E(it.en)+'</p>';opts=shuffle(it.opts);}
 else if(s.mode==="contrast"){prompt='<p class="a2b1-pair">'+E(it.pair)+'</p><p class="a2b1-ko-big">'+E(it.q)+'</p>';opts=shuffle(it.opts);}
 else if(s.mode==="gist"){prompt='<p class="a2b1-en-big">'+E(it.q)+'</p><div class="a2b1-actions"><button type="button" class="btn primary" data-a2b1-listen>▶ Listen</button><span class="hint">Text stays hidden — gist first.</span></div>';opts=shuffle(it.opts);}
 else if(s.mode==="readinf"){prompt='<p class="a2b1-ko-big" lang="ko">'+E(it.pass)+'</p><p class="a2b1-en-big">'+E(it.q)+'</p>';opts=shuffle(it.opts);}
 else if(s.mode==="diary"){prompt='<p class="a2b1-pair" lang="ko">'+E(it.chunk)+'</p><p class="a2b1-ko-big">'+E(it.q)+'</p>';opts=shuffle(it.opts);}
 else{prompt='<p class="a2b1-en-big">'+E(it.q)+'</p>';opts=shuffle(it.opts);}
 const ansText=s.mode==="conn"?it.ans:it.opts[it.ans];
 s.ansText=ansText;s.answered=false;s.hintUsed=false;
 root.innerHTML=
  '<div class="a2b1-head"><button type="button" class="btn sm ghost" data-a2b1-home>← A2→B1</button><span>'+E(MODES[s.mode].title)+' · '+(s.i+1)+' / '+s.items.length+'</span></div>'
  +'<div class="a2b1-bar"><i style="width:'+Math.round(s.i/s.items.length*100)+'%"></i></div>'
  +prompt
  +'<div class="a2b1-opts">'+opts.map(o=>'<button type="button" class="opt a2b1-opt" data-a2b1-opt>'+E(o)+'</button>').join("")+'</div>'
  +'<div class="a2b1-actions"><button type="button" class="btn sm" data-a2b1-hint>Hint</button><span data-a2b1-hinttext></span></div>'
  +'<div data-a2b1-feedback aria-live="polite"></div>';
 root.querySelector("[data-a2b1-home]").addEventListener("click",home);
 root.querySelector("[data-a2b1-hint]").addEventListener("click",e=>{
   s.hintUsed=true;
   const hint={conn:"Think: result, contrast, condition, or just adding?",narr:"Check the time words first: 어제/지난주 past, 내일/다음 주 future.",contrast:"One of the pair is blocked here — commands, past tense, or noun vs verb?",opinion:"How strong is the opinion? -은 것 같아요 softens.",refuse:"Reason first, alternative after — never a flat no.",gist:"Listen for the main action and the reason word -아서/어서.",readinf:"The answer is implied — look for the clue sentence.",diary:"Keep the chunk frame, change only the content words."}[s.mode]||"";
   root.querySelector("[data-a2b1-hinttext]").textContent=hint;e.currentTarget.disabled=true;});
 root.querySelectorAll("[data-a2b1-opt]").forEach(b=>b.addEventListener("click",()=>answer(b)));
 const lb=root.querySelector("[data-a2b1-listen]");
 if(lb)lb.addEventListener("click",()=>{
  const ka=window.KoreanAudio;
  if(ka&&ka.playText)ka.playText(it.ko.replace(/[.!?]+$/,""),1,{onMissing:()=>{lb.textContent="No voice — Settings → Sound & motion → Download voice"},onError:()=>{lb.textContent="No voice — Settings → Sound & motion → Download voice"}});
  else lb.textContent="No voice — Settings → Sound & motion → Download voice";
 });
}
function answer(btn){
 const s=state;if(!s||s.answered)return;s.answered=true;
 const it=s.items[s.i],ok=btn.textContent.trim()===s.ansText;
 if(ok)s.correct++;
 root.querySelectorAll("[data-a2b1-opt]").forEach(b=>{b.disabled=true;
   if(b.textContent.trim()===s.ansText)b.classList.add("right");
   else if(b===btn)b.classList.add("wrong");});
 try{window.__ksbSfx&&(ok?window.__ksbSfx.good():window.__ksbSfx.bad())}catch(e){}
 const fb=root.querySelector("[data-a2b1-feedback]");
 fb.innerHTML='<div class="a2b1-why '+(ok?"ok":"no")+'"><strong>'+(ok?"맞아요!":"아쉬워요.")+'</strong> '+E(it.why)+'</div>'
  +'<button type="button" class="btn primary" data-a2b1-next>'+(s.i+1<s.items.length?"Next":"Finish")+'</button>';
 const nx=fb.querySelector("[data-a2b1-next]");nx.focus();
 nx.addEventListener("click",()=>{s.i++;if(s.i<s.items.length)renderQ();else quizDone();});
}
function quizDone(){
 const s=state;finish(s.mode,s.correct,s.items.length,root);
 root.innerHTML='<div class="a2b1-done"><p class="a2b1-ko-big">'+s.correct+' / '+s.items.length+'</p>'
  +'<p>'+(s.correct===s.items.length?"완벽해요! B1 is getting closer.":s.correct>=6?"잘했어요! Almost there.":"괜찮아요. Mistakes are how connectors stick.")+'</p>'
  +'<div class="a2b1-actions"><button type="button" class="btn primary" data-a2b1-again>Again</button><button type="button" class="btn" data-a2b1-home>All modes</button></div></div>';
 root.querySelector("[data-a2b1-again]").addEventListener("click",()=>quiz(s.mode));
 root.querySelector("[data-a2b1-home]").addEventListener("click",home);
}

/* ---- 8. 1-minute retell ---- */
function retellPool(){
 const all=window.__KSB_ASSIGNMENTS||[];
 return all.filter(a=>a&&a.videoId&&a.cefr!=="B1 stretch"&&a.gist&&(a.end-a.start)>=45&&(a.end-a.start)<=240);
}
function retellHome(){
 const pool=retellPool();
 if(!pool.length){root.innerHTML='<p class="hint">No retell videos available yet.</p>';return}
 const m=meta(),seen=new Set(m.retellLog.map(x=>x.id));
 const fresh=pool.filter(a=>!seen.has(a.id));
 const a=(fresh.length?fresh:pool)[Math.floor(Math.random()*(fresh.length?fresh.length:pool.length))];
 state={mode:"retell",asg:a,phase:"watch",left:60};
 const src="https://www.youtube.com/embed/"+encodeURIComponent(a.videoId)+"?start="+Math.max(0,a.start|0)+"&end="+(a.end|0)+"&rel=0&cc_load_policy=1&cc_lang_pref=ko";
 root.innerHTML=
  '<div class="a2b1-head"><button type="button" class="btn sm ghost" data-a2b1-home>← A2→B1</button><span>1-minute retell · '+E(a.cefr||"A2")+'</span></div>'
  +'<p class="a2b1-en-big">'+E(a.title)+'</p>'
  +'<p class="hint">Watch once with Korean subtitles. Then retell it in Korean for 60 seconds — speaking or typing. 처음에 → 그다음에 → 그래서 → 마지막에.</p>'
  +'<div class="a2b1-video"><iframe src="'+src+'" title="'+E(a.title)+'" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>'
  +'<div class="a2b1-actions"><button type="button" class="btn primary" data-a2b1-retell-start>I watched it — start retell</button>'
  +'<button type="button" class="btn" data-a2b1-retell-skip>Another video</button></div>';
 root.querySelector("[data-a2b1-home]").addEventListener("click",home);
 root.querySelector("[data-a2b1-retell-skip]").addEventListener("click",retellHome);
 root.querySelector("[data-a2b1-retell-start]").addEventListener("click",retellGo);
}
function retellGo(){
 const a=state.asg;state.phase="speak";state.left=60;
 root.innerHTML=
  '<div class="a2b1-head"><span>Retell: '+E(a.title)+'</span><strong class="a2b1-timer" data-a2b1-timer>1:00</strong></div>'
  +'<p class="a2b1-starters">처음에 … · 그다음에 … · 그래서 … · 마지막에 …</p>'
  +'<textarea class="a2b1-text" data-a2b1-text rows="5" placeholder="여기에 한국어로 써 보세요. Speak aloud, or type — English keys work in the app keyboard modes."></textarea>'
  +'<div class="a2b1-actions"><button type="button" class="btn" data-a2b1-mic>🎙 Speak</button>'
  +'<button type="button" class="btn primary" data-a2b1-retell-done>Done</button></div>'
  +'<div data-a2b1-feedback aria-live="polite"></div>';
 const ta=root.querySelector("[data-a2b1-text]");ta.focus();
 const tick=()=>{state.left--;const t=root.querySelector("[data-a2b1-timer]");
   if(t)t.textContent=Math.floor(Math.max(0,state.left)/60)+":"+String(Math.max(0,state.left)%60).padStart(2,"0");
   if(state.left<=0){clearInterval(timer);if(t)t.textContent="0:00";}};
 clearInterval(timer);timer=setInterval(tick,1000);
 const mic=root.querySelector("[data-a2b1-mic]");
 mic.addEventListener("click",()=>{
   const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!SR){mic.textContent="Mic not available here";mic.disabled=true;return}
   const r=new SR();r.lang="ko-KR";r.interimResults=false;
   mic.textContent="듣고 있어요…";mic.disabled=true;
   r.onresult=e=>{const t=e.results[0][0].transcript;ta.value=(ta.value?ta.value+" ":"")+t;};
   r.onend=()=>{mic.textContent="🎙 Speak";mic.disabled=false;ta.focus();};
   r.onerror=()=>{mic.textContent="🎙 Speak";mic.disabled=false;};
   try{r.start()}catch(e){mic.disabled=false;mic.textContent="🎙 Speak";}
 });
 root.querySelector("[data-a2b1-retell-done]").addEventListener("click",()=>retellDone(ta.value.trim()));
}
function retellDone(text){
 clearInterval(timer);
 const a=state.asg,m=meta();
 const words=text?text.split(/\s+/).length:0;
 const checks=[["처음에",/처음/],["그다음에",/그다음|그리고|그 후에/],["그래서",/그래서|때문에/],["마지막에",/마지막|결국/]];
 const hit=checks.filter(c=>c[1].test(text)).length;
 m.retellLog.unshift({id:a.id,title:a.title,at:Date.now(),words,hit,text:text.slice(0,600)});
 m.retellLog=m.retellLog.slice(0,30);save();
 finish("retell",hit,4,root);
 root.innerHTML='<div class="a2b1-done"><p class="a2b1-ko-big">잘했어요!</p>'
  +'<p>'+words+' words · connectors used: '+checks.map(c=>(c[1].test(text)?"[x] ":"[ ] ")+c[0]).join(" · ")+'</p>'
  +(text?'<p class="a2b1-mine">'+E(text)+'</p>':"")
  +'<p class="hint">What actually happened: '+E(a.gist)+'</p>'
  +'<div class="a2b1-actions"><button type="button" class="btn primary" data-a2b1-retell-again>Another retell</button>'
  +'<button type="button" class="btn" data-a2b1-home>All modes</button></div></div>';
 root.querySelector("[data-a2b1-retell-again]").addEventListener("click",retellHome);
 root.querySelector("[data-a2b1-home]").addEventListener("click",home);
}

function init(){
 root=$("a2b1Box");if(!root||root.dataset.started)return;root.dataset.started=1;meta();home();
}
window.__ksbA2B1=init;
document.addEventListener("click",e=>{
 const t=e.target.closest&&e.target.closest('[data-tab="a2b1"]');
 if(t)setTimeout(init,30);
});
if(document.readyState!=="loading")setTimeout(()=>{const p=$("pane-a2b1");if(p&&!p.hidden)init()},60);
})();
