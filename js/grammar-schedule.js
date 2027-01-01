
/* ===== Clause Combiner + Noun-Modifier + Natural Reduction (2026-12-25) ===== */
(function(){
"use strict";
const CLAUSE=[{"answer": 0, "chunks": ["오늘은", "못", "가요.", "일이", "있거든요."], "conn": "-거든요", "en": "I can't go today. I have work, you see.", "ko": "오늘은 못 가요. 일이 있거든요.", "options": ["오늘은 못 가요. 일이 있거든요.", "일이 있잖아요. 일이 있거든요.", "일이 있어서. 일이 있거든요.", "일이 있지만. 일이 있거든요."], "explain": "-거든요 gives a reason the listener doesn't know yet, at the end of its own sentence.", "trap": "Contrast: -거든요 is new information; -잖아요 assumes you both know it."}, {"answer": 0, "chunks": ["많이", "드세요.", "제가", "만들었거든요."], "conn": "-거든요", "en": "Eat a lot. I made it, you see.", "ko": "많이 드세요. 제가 만들었거든요.", "options": ["많이 드세요. 제가 만들었거든요.", "제가 만들었잖아요. 제가 만들었거든요.", "제가 만들었어서. 제가 만들었거든요.", "제가 만들었는데도. 제가 만들었거든요."], "explain": "-거든요 gives a reason the listener doesn't know yet, at the end of its own sentence.", "trap": "Contrast: -거든요 is new information; -잖아요 assumes you both know it."}, {"answer": 0, "chunks": ["지금", "배불러요.", "방금", "먹었거든요."], "conn": "-거든요", "en": "I'm full. I just ate, you see.", "ko": "지금 배불러요. 방금 먹었거든요.", "options": ["지금 배불러요. 방금 먹었거든요.", "방금 먹었잖아요. 방금 먹었거든요.", "방금 먹었어서. 방금 먹었거든요.", "방금 먹었지만. 방금 먹었거든요."], "explain": "-거든요 gives a reason the listener doesn't know yet, at the end of its own sentence.", "trap": "Contrast: -거든요 is new information; -잖아요 assumes you both know it."}, {"answer": 0, "chunks": ["우산", "가져가요.", "비가", "오잖아요."], "conn": "-잖아요", "en": "Take an umbrella. It's raining, as you can see.", "ko": "우산 가져가요. 비가 오잖아요.", "options": ["우산 가져가요. 비가 오잖아요.", "비가 오거든요. 비가 오잖아요.", "비가 왔어서. 비가 오잖아요.", "비가 오지만. 비가 오잖아요."], "explain": "-잖아요 points to something the listener already knows.", "trap": "Contrast: -잖아요 means “as you know”; -거든요 would tell it as news."}, {"answer": 0, "chunks": ["천천히", "해요.", "시간", "많잖아요."], "conn": "-잖아요", "en": "Take your time. We have lots of time, you know.", "ko": "천천히 해요. 시간 많잖아요.", "options": ["천천히 해요. 시간 많잖아요.", "시간 많거든요. 시간 많잖아요.", "시간 많았어서. 시간 많잖아요.", "시간 많지만. 시간 많잖아요."], "explain": "-잖아요 points to something the listener already knows.", "trap": "Contrast: -잖아요 means “as you know”; -거든요 would tell it as news."}, {"answer": 0, "chunks": ["또", "커피", "마셔요?", "아까", "마셨잖아요."], "conn": "-잖아요", "en": "More coffee? You had some earlier, remember.", "ko": "또 커피 마셔요? 아까 마셨잖아요.", "options": ["또 커피 마셔요? 아까 마셨잖아요.", "아까 마셨거든요. 아까 마셨잖아요.", "아까 마셨어서. 아까 마셨잖아요.", "아까 마시려고. 아까 마셨잖아요."], "explain": "-잖아요 points to something the listener already knows.", "trap": "Contrast: -잖아요 means “as you know”; -거든요 would tell it as news."},{"answer":1,"chunks":["아침에","일어나고","커피를","마셨어요"],"conn":"-고","en":"I got up in the morning and drank coffee.","explain":"-고 links two actions in sequence: got up, then drank coffee. The past tense goes on the final verb, 마셨어요, so 일어나고 stays in its plain stem form.","ko":"아침에 일어나고 커피를 마셨어요.","options":["아침에 일어났어서 커피를 마셨어요.","아침에 일어나고 커피를 마셨어요.","아침에 일어나는데 커피를 마셨어요.","아침에 일어나니까 커피를 마셨어요."],"trap":"Do not use -(으)니까 here: that would mean drinking coffee because you got up, not simply doing one thing and then the next."},{"answer":0,"chunks":["그녀는","한국어를","공부하고","드라마를","봤어요"],"conn":"-고","en":"She studied Korean and watched a drama.","explain":"-고 simply adds one completed action to another. The past tense is carried by the final verb, 봤어요, not by 공부하고.","ko":"그녀는 한국어를 공부하고 드라마를 봤어요.","options":["그녀는 한국어를 공부하고 드라마를 봤어요.","그녀는 한국어를 공부해서 드라마를 봤어요.","그녀는 한국어를 공부하는데 드라마를 봤어요.","그녀는 한국어를 공부하니까 드라마를 봤어요."],"trap":"공부해서 and 공부하니까 would turn studying into the reason for watching the drama, which the English does not say."},{"answer":3,"chunks":["우리는","점심을","먹고","카페에","갔어요"],"conn":"-고","en":"We ate lunch and went to a cafe.","explain":"-고 puts the actions in order: ate lunch, then went. Because both actions are in the past, the tense marker appears on the final verb, 갔어요.","ko":"우리는 점심을 먹고 카페에 갔어요.","options":["우리는 점심을 먹는데 카페에 갔어요.","우리는 점심을 먹으니까 카페에 갔어요.","우리는 점심을 먹고 카페에 가요.","우리는 점심을 먹고 카페에 갔어요."],"trap":"먹고 카페에 가요 is a well-formed sentence, but it is present tense, so it does not match the past-tense English."},{"answer":2,"chunks":["제","친구는","정말","친절하고","재미있어요"],"conn":"-고","en":"My friend is really kind and funny.","explain":"-고 can also join two descriptions with the meaning 'and'. The sentence tense sits on the final predicate, 재미있어요.","ko":"제 친구는 정말 친절하고 재미있어요.","options":["제 친구는 정말 친절해서 재미있어요.","제 친구는 정말 친절한데 재미있어요.","제 친구는 정말 친절하고 재미있어요.","제 친구는 정말 친절하니까 재미있어요."],"trap":"친절한데 sets up a contrast or background, like 'kind, but...', while the English simply lists two positive qualities."},{"answer":1,"chunks":["내일은","운동하고","친구를","만날","거예요"],"conn":"-고","en":"Tomorrow I will exercise and meet a friend.","explain":"-고 sequences the two planned actions. The future meaning is expressed once, at the end, in 만날 거예요.","ko":"내일은 운동하고 친구를 만날 거예요.","options":["내일은 운동해서 친구를 만날 거예요.","내일은 운동하고 친구를 만날 거예요.","내일은 운동하는데 친구를 만날 거예요.","내일은 운동하니까 친구를 만날 거예요."],"trap":"운동하니까 would mean meeting the friend because of exercising; -고 keeps it as a simple plan of two actions."},{"answer":3,"chunks":["어제","그는","책을","읽고","일찍","잤어요"],"conn":"-고","en":"Yesterday he read a book and went to bed early.","explain":"-고 links reading and then sleeping as a sequence. 어제 and the past-tense final verb 잤어요 place the whole sentence in the past.","ko":"어제 그는 책을 읽고 일찍 잤어요.","options":["어제 그는 책을 읽는데 일찍 잤어요.","어제 그는 책을 읽으니까 일찍 잤어요.","어제 그는 책을 읽고 일찍 자요.","어제 그는 책을 읽고 일찍 잤어요."],"trap":"읽으니까 makes reading the reason he slept early. For a plain sequence, use 읽고 and put the past tense only on the last verb."},{"answer":1,"chunks":["비가","와서","집에","있었어요"],"conn":"-아서/어서","en":"Because it rained, I stayed at home.","explain":"-아서/어서 gives the reason: rain is why I stayed home. The first clause takes no past-tense marker before -아서/어서; the past tense goes on the main verb, 있었어요.","ko":"비가 와서 집에 있었어요.","options":["비가 왔어서 집에 있었어요.","비가 와서 집에 있었어요.","비가 오는데 집에 있었어요.","비가 와서 집에 있을 거예요."],"trap":"왔어서 is the classic mistake: never put -았/었- in the clause before -아서/어서, even when the whole event is in the past."},{"answer":0,"chunks":["배가","고파서","밥을","많이","먹었어요"],"conn":"-아서/어서","en":"I was hungry, so I ate a lot of rice.","explain":"-아서/어서 marks hunger as the reason for eating a lot. 고프다 becomes 고파서 with no past-tense marker; the past tense appears only in 먹었어요.","ko":"배가 고파서 밥을 많이 먹었어요.","options":["배가 고파서 밥을 많이 먹었어요.","배가 고팠어서 밥을 많이 먹었어요.","배가 고픈데 밥을 많이 먹었어요.","배가 고파서 밥을 많이 먹어요."],"trap":"고팠어서 wrongly adds a past-tense marker before -아서/어서. The reason clause stays tenseless and the main clause carries the tense."},{"answer":3,"chunks":["길이","막혀서","회사에","늦었어요"],"conn":"-아서/어서","en":"The roads were congested, so I was late for work.","explain":"-아서/어서 connects the cause, congested roads, to the result, being late. 막혀서 has no past-tense marker; 늦었어요 carries the past tense.","ko":"길이 막혀서 회사에 늦었어요.","options":["길이 막혔어서 회사에 늦었어요.","길이 막히는데 회사에 늦었어요.","길이 막혀서 회사에 늦을 거예요.","길이 막혀서 회사에 늦었어요."],"trap":"막혔어서 looks logical because the congestion already happened, but -아서/어서 forbids a past-tense marker in its clause."},{"answer":2,"chunks":["감기에","걸려서","병원에","갔어요"],"conn":"-아서/어서","en":"I caught a cold, so I went to the hospital.","explain":"-아서/어서 gives the reason for going to the hospital. 걸려서 contains no past-tense marker; the past tense is on the main verb, 갔어요.","ko":"감기에 걸려서 병원에 갔어요.","options":["감기에 걸렸는데 병원에 갔어요.","감기에 걸려서 병원에 가요.","감기에 걸려서 병원에 갔어요.","감기에 걸렸어서 병원에 갔어요."],"trap":"걸렸는데 would present catching a cold as background or contrast, and 걸렸어서 breaks the no-past-tense rule before -아서/어서."},{"answer":0,"chunks":["날씨가","추워서","따뜻한","옷을","입었어요"],"conn":"-아서/어서","en":"It was cold, so I wore warm clothes.","explain":"-아서/어서 marks the cold weather as the reason. 춥다 becomes 추워서 with no past-tense marker before the connector; 입었어요 shows the event is past.","ko":"날씨가 추워서 따뜻한 옷을 입었어요.","options":["날씨가 추워서 따뜻한 옷을 입었어요.","날씨가 추웠어서 따뜻한 옷을 입었어요.","날씨가 추운데 따뜻한 옷을 입었어요.","날씨가 추워서 따뜻한 옷을 입어요."],"trap":"추웠어서 is wrong for the same reason as other past forms before -아서/어서: keep the reason clause tenseless."},{"answer":3,"chunks":["저는","너무","피곤해서","일찍","잤어요"],"conn":"-아서/어서","en":"I was so tired that I went to bed early.","explain":"-아서/어서 gives tiredness as the reason for sleeping early. 피곤해서 has no past-tense marker, and the main clause 잤어요 is a statement, which -아서/어서 requires.","ko":"저는 너무 피곤해서 일찍 잤어요.","options":["저는 너무 피곤했어서 일찍 잤어요.","저는 너무 피곤한데 일찍 잤어요.","저는 너무 피곤해서 일찍 자요.","저는 너무 피곤해서 일찍 잤어요."],"trap":"피곤했어서 adds the forbidden past-tense marker. Also remember -아서/어서 cannot be followed by a command or a suggestion."},{"answer":2,"chunks":["비가","오니까","우산을","가져가세요"],"conn":"-(으)니까","en":"It is raining, so take an umbrella.","explain":"-(으)니까 gives a reason and, unlike -아서/어서, it can be followed by an imperative such as 가져가세요. The reason clause is in the present because it is raining now.","ko":"비가 오니까 우산을 가져가세요.","options":["비가 와서 우산을 가져가세요.","비가 오는데 우산을 가져가세요.","비가 오니까 우산을 가져가세요.","비가 오니까 우산을 가져갔어요."],"trap":"와서 가져가세요 is the key mistake: -아서/어서 can never be followed by a command. Use -(으)니까 before imperatives."},{"answer":0,"chunks":["시간이","없으니까","빨리","가요"],"conn":"-(으)니까","en":"We have no time, so let's go quickly.","explain":"-(으)니까 gives the reason for a suggestion: 가요 here means 'let's go'. 있다 and 없다 take -으니까, giving 없으니까.","ko":"시간이 없으니까 빨리 가요.","options":["시간이 없으니까 빨리 가요.","시간이 없어서 빨리 가요.","시간이 없는데 빨리 가요.","시간이 없으니까 빨리 갔어요."],"trap":"없어서 빨리 가요 breaks the rule that -아서/어서 cannot precede a propositive ('let's...') main clause."},{"answer":3,"chunks":["배가","고프니까","밥을","먹읍시다"],"conn":"-(으)니까","en":"I am hungry, so let's eat.","explain":"-(으)니까 states the speaker's reason and can introduce a suggestion like 먹읍시다. 고프다 attaches -니까 directly, giving 고프니까.","ko":"배가 고프니까 밥을 먹읍시다.","options":["배가 고파서 밥을 먹읍시다.","배가 고픈데 밥을 먹읍시다.","배가 고프니까 밥을 먹었어요.","배가 고프니까 밥을 먹읍시다."],"trap":"고파서 먹읍시다 is wrong because -아서/어서 cannot be followed by 'let's' forms; switch to -(으)니까."},{"answer":1,"chunks":["길이","막히니까","지하철을","타세요"],"conn":"-(으)니까","en":"The roads are congested, so take the subway.","explain":"-(으)니까 gives the reason for the advice, and it is the connector that allows an imperative main clause like 타세요.","ko":"길이 막히니까 지하철을 타세요.","options":["길이 막혀서 지하철을 타세요.","길이 막히니까 지하철을 타세요.","길이 막히는데 지하철을 타세요.","길이 막히니까 지하철을 탔어요."],"trap":"막혀서 타세요 pairs -아서/어서 with a command, which is not allowed; a reason before a command needs -(으)니까."},{"answer":3,"chunks":["날씨가","추우니까","문을","닫으세요"],"conn":"-(으)니까","en":"It is cold, so please close the door.","explain":"-(으)니까 gives the reason and permits the imperative 닫으세요. 춥다 changes its final consonant before a vowel, giving 추우니까.","ko":"날씨가 추우니까 문을 닫으세요.","options":["날씨가 추워서 문을 닫으세요.","날씨가 추운데 문을 닫으세요.","날씨가 추우니까 문을 닫았어요.","날씨가 추우니까 문을 닫으세요."],"trap":"추워서 닫으세요 is the common error: -아서/어서 reasons cannot lead into a request or command."},{"answer":1,"chunks":["집에","가니까","아무도","없었어요"],"conn":"-(으)니까","en":"When I went home, nobody was there.","explain":"-(으)니까 also marks discovery: upon going home, the speaker found nobody there. The past tense sits in the main clause, 없었어요.","ko":"집에 가니까 아무도 없었어요.","options":["집에 가는데 아무도 없었어요.","집에 가니까 아무도 없었어요.","집에 가니까 아무도 없어요.","집에 가니까 아무도 있었어요."],"trap":"Do not read every -(으)니까 as 'because'. After a movement verb it often means 'when I went and found that...', with the discovery in the past tense."},{"answer":2,"chunks":["저는","김치를","좋아하는데","동생은","싫어해요"],"conn":"-는데","en":"I like kimchi, but my younger sibling dislikes it.","explain":"-는데 sets up a contrast between the two people's tastes. 좋아하다 is a verb, so it takes -는데: 좋아하는데. Both clauses are present tense.","ko":"저는 김치를 좋아하는데 동생은 싫어해요.","options":["저는 김치를 좋아해서 동생은 싫어해요.","저는 김치를 좋아하고 동생은 싫어해요.","저는 김치를 좋아하는데 동생은 싫어해요.","저는 김치를 좋아하니까 동생은 싫어해요."],"trap":"좋아하고 would just add the two facts with 'and' and lose the 'but' contrast that -는데 provides."},{"answer":0,"chunks":["오늘은","날씨가","좋은데","집에만","있어요"],"conn":"-는데","en":"The weather is nice today, but I am just staying at home.","explain":"-는데 gives background that contrasts with staying home. 좋다 is an adjective, so it takes -은데: 좋은데, not 좋는데.","ko":"오늘은 날씨가 좋은데 집에만 있어요.","options":["오늘은 날씨가 좋은데 집에만 있어요.","오늘은 날씨가 좋는데 집에만 있어요.","오늘은 날씨가 좋아서 집에만 있어요.","오늘은 날씨가 좋고 집에만 있어요."],"trap":"좋는데 wrongly uses the verb form -는데 on an adjective. Adjectives take -ㄴ데 or -은데 depending on the final sound."},{"answer":3,"chunks":["영화가","재미있는데","너무","길어요"],"conn":"-는데","en":"The movie is interesting, but it is too long.","explain":"-는데 contrasts a good point with a drawback. 재미있다 ends in 있다, so it takes -는데: 재미있는데. The main clause 길어요 is present tense.","ko":"영화가 재미있는데 너무 길어요.","options":["영화가 재미있어서 너무 길어요.","영화가 재미있고 너무 길어요.","영화가 재미있는데 너무 길었어요.","영화가 재미있는데 너무 길어요."],"trap":"재미있고 would list 'interesting and long' neutrally; -는데 signals the 'but' that makes the length a complaint."},{"answer":2,"chunks":["저는","지금","바쁜데","나중에","전화할게요"],"conn":"-는데","en":"I am busy right now, but I will call you later.","explain":"-는데 presents being busy as background for the promise to call later. 바쁘다 is an adjective, so it takes -ㄴ데: 바쁜데. The future promise is in 전화할게요.","ko":"저는 지금 바쁜데 나중에 전화할게요.","options":["저는 지금 바쁘는데 나중에 전화할게요.","저는 지금 바쁜데 나중에 전화했어요.","저는 지금 바쁜데 나중에 전화할게요.","저는 지금 바쁘고 나중에 전화할게요."],"trap":"바쁘는데 uses the verb ending on an adjective. Check the word type first: verb -는데, adjective -ㄴ데/은데."},{"answer":1,"chunks":["비가","오는데","우산이","없어요"],"conn":"-는데","en":"It is raining, but I do not have an umbrella.","explain":"-는데 sets the rainy background against the problem of having no umbrella. 오다 is a verb, so it takes -는데: 오는데.","ko":"비가 오는데 우산이 없어요.","options":["비가 와서 우산이 없어요.","비가 오는데 우산이 없어요.","비가 오고 우산이 없어요.","비가 오니까 우산이 없어요."],"trap":"오니까 우산이 없어요 would absurdly mean having no umbrella because it is raining; -는데 keeps it as contrast, not cause."},{"answer":3,"chunks":["형은","키가","큰데","저는","작아요"],"conn":"-는데","en":"My older brother is tall, but I am short.","explain":"-는데 contrasts the brother's height with the speaker's. 크다 is an adjective ending in a vowel, so it takes -ㄴ데: 큰데.","ko":"형은 키가 큰데 저는 작아요.","options":["형은 키가 크는데 저는 작아요.","형은 키가 커서 저는 작아요.","형은 키가 크고 저는 작아요.","형은 키가 큰데 저는 작아요."],"trap":"크는데 applies the verb form to an adjective. With adjectives, use -ㄴ데 after a vowel and -은데 after a consonant."},{"answer":1,"chunks":["비가","오지만","산책하러","갈","거예요."],"conn":"-지만","en":"It's raining, but I'm going to go for a walk.","explain":"-지만 contrasts the two clauses: rain now, but a walk anyway. Unlike -(으)면 or -면서, the -지만 clause can carry its own tense, so 오지만 is present here while the main clause is future.","ko":"비가 오지만 산책하러 갈 거예요.","options":["비가 왔지만 산책하러 갈 거예요.","비가 오지만 산책하러 갈 거예요.","비가 오면 산책하러 갈 거예요.","비가 오면서 산책하러 갈 거예요."],"trap":"왔지만 moves the rain into the past, and 오면 turns the contrast into a condition ('if it rains')."},{"answer":2,"chunks":["저는","한국어가","어렵지만","재미있어요."],"conn":"-지만","en":"For me, Korean is difficult but fun.","explain":"-지만 links two opposite feelings about the same thing, and it works after adjectives too: 어렵- + 지만. Both clauses are present tense here; -지만 allows tense on either side when the times differ.","ko":"저는 한국어가 어렵지만 재미있어요.","options":["저는 한국어가 어려웠지만 재미있어요.","저는 한국어가 어렵지만 재미있었어요.","저는 한국어가 어렵지만 재미있어요.","저는 한국어가 어렵려고 재미있어요."],"trap":"어려웠지만 or 재미있었어요 shifts one side into the past, and -려고 cannot attach to an adjective like 어렵다 to show intention."},{"answer":3,"chunks":["어제는","바빴지만","친구를","만났어요."],"conn":"-지만","en":"Yesterday I was busy, but I met a friend.","explain":"-지만 shows contrast, and here both events are finished, so past tense appears in both clauses: 바빴지만 and 만났어요. -지만 is one of the connectors that allows a past marker before it.","ko":"어제는 바빴지만 친구를 만났어요.","options":["어제는 바쁘지만 친구를 만났어요.","어제는 바빴지만 친구를 만날 거예요.","어제는 바쁘면 친구를 만났어요.","어제는 바빴지만 친구를 만났어요."],"trap":"바쁘지만 is present tense and clashes with 어제, while 바쁘면 makes it a condition instead of a contrast."},{"answer":2,"chunks":["커피는","좋아하지만","밤에는","안","마셔요."],"conn":"-지만","en":"I like coffee, but I don't drink it at night.","explain":"-지만 contrasts a general liking with a habit that goes against it. Both clauses are present tense for a general truth; -지만 would still allow past tense on either side if the time changed.","ko":"커피는 좋아하지만 밤에는 안 마셔요.","options":["커피는 좋아하지만 밤에는 안 마셨어요.","커피는 좋아하면 밤에는 안 마셔요.","커피는 좋아하지만 밤에는 안 마셔요.","커피는 좋아하려고 밤에는 안 마셔요."],"trap":"좋아하면 means 'if I like it', and 안 마셨어요 changes a habit into one past event."},{"answer":3,"chunks":["우리","집은","작지만","아주","깨끗해요."],"conn":"-지만","en":"Our house is small, but very clean.","explain":"-지만 after the adjective 작다 contrasts size with cleanliness. Both descriptions are true now, so both stay present; -지만 permits tense in its own clause, but adding past tense would change the meaning.","ko":"우리 집은 작지만 아주 깨끗해요.","options":["우리 집은 작았지만 아주 깨끗해요.","우리 집은 작으면 아주 깨끗해요.","우리 집은 작지만 아주 깨끗했어요.","우리 집은 작지만 아주 깨끗해요."],"trap":"작았지만 or 깨끗했어요 puts one description in the past, and 작으면 makes it conditional."},{"answer":0,"chunks":["시험은","끝났지만","아직","결과가","안","나왔어요."],"conn":"-지만","en":"The exam has ended, but the results haven't come out yet.","explain":"-지만 contrasts a finished exam with results that are still missing. The past marker in 끝났지만 is allowed because -지만 clauses carry their own tense, matching the past main clause.","ko":"시험은 끝났지만 아직 결과가 안 나왔어요.","options":["시험은 끝났지만 아직 결과가 안 나왔어요.","시험은 끝나지만 아직 결과가 안 나왔어요.","시험은 끝났지만 아직 결과가 안 나올 거예요.","시험은 끝나면 아직 결과가 안 나왔어요."],"trap":"끝나지만 sounds like the exam ends regularly, and 끝나면 turns the contrast into 'if the exam ends'."},{"answer":1,"chunks":["시간이","있으면","같이","점심을","먹어요."],"conn":"-(으)면","en":"If you have time, let's eat lunch together.","explain":"-(으)면 makes a plain condition: 있- ends in a consonant, so it takes -으면. For a plain 'if', the if-clause has no past marker even when talking about a possible future; the main clause carries the suggestion.","ko":"시간이 있으면 같이 점심을 먹어요.","options":["시간이 있었으면 같이 점심을 먹어요.","시간이 있으면 같이 점심을 먹어요.","시간이 있지만 같이 점심을 먹어요.","시간이 있으면서 같이 점심을 먹어요."],"trap":"있었으면 is the 'if only I had had time' counterfactual form, not a plain open condition."},{"answer":2,"chunks":["비가","오면","집에","있을","거예요."],"conn":"-(으)면","en":"If it rains, I'll stay at home.","explain":"-(으)면 states the condition and the main clause gives the plan. 오다 ends in a vowel, so it takes -면 directly, with no past marker in the if-clause; the future meaning sits in 있을 거예요.","ko":"비가 오면 집에 있을 거예요.","options":["비가 왔으면 집에 있을 거예요.","비가 오지만 집에 있을 거예요.","비가 오면 집에 있을 거예요.","비가 오면서 집에 있을 거예요."],"trap":"왔으면 suggests wishing about rain that already happened, and 오지만 states rain as a fact instead of a condition."},{"answer":3,"chunks":["이","옷이","싸면","두","개","살게요."],"conn":"-(으)면","en":"If these clothes are cheap, I'll buy two.","explain":"-(으)면 works after adjectives too: 싸다 ends in a vowel, so 싸- + 면. The condition has no past marker; the speaker's decision is in the main clause, 살게요.","ko":"이 옷이 싸면 두 개 살게요.","options":["이 옷이 쌌으면 두 개 살게요.","이 옷이 싸지만 두 개 살게요.","이 옷이 싸려고 두 개 살게요.","이 옷이 싸면 두 개 살게요."],"trap":"쌌으면 looks back at a price that already was, and 싸지만 asserts the clothes are cheap instead of making it a condition."},{"answer":3,"chunks":["모르면","저한테","바로","물어보세요."],"conn":"-(으)면","en":"If you don't know, ask me right away.","explain":"-(으)면 gives the condition for the instruction that follows: 모르다 becomes 모르면. A plain condition takes no past marker, even though the asking would happen after the not-knowing.","ko":"모르면 저한테 바로 물어보세요.","options":["몰랐으면 저한테 바로 물어보세요.","모르지만 저한테 바로 물어보세요.","모리면 저한테 바로 물어보세요.","모르면 저한테 바로 물어보세요."],"trap":"몰랐으면 is the regret form ('if only I hadn't known / had known'), and 모리면 is a misspelling of the stem."},{"answer":0,"chunks":["주말에","날씨가","좋으면","등산하러","가요."],"conn":"-(으)면","en":"If the weather is good on the weekend, let's go hiking.","explain":"좋다 ends in a consonant, so the condition is 좋- + 으면. For a plain future condition there is no past marker before -(으)면; the plan in the main clause carries the time reference.","ko":"주말에 날씨가 좋으면 등산하러 가요.","options":["주말에 날씨가 좋으면 등산하러 가요.","주말에 날씨가 좋았으면 등산하러 가요.","주말에 날씨가 좋지만 등산하러 가요.","주말에 날씨가 좋으려고 등산하러 가요."],"trap":"좋았으면 is a wish about weather already past, and 좋지만 states good weather as a fact."},{"answer":3,"chunks":["돈을","모으면","새","자전거를","살","거예요."],"conn":"-(으)면","en":"If I save up money, I'll buy a new bicycle.","explain":"모으다 becomes 모으면 for the condition 'if I save up'. The if-clause stays in the plain stem form with no past marker; the future plan is expressed in 살 거예요.","ko":"돈을 모으면 새 자전거를 살 거예요.","options":["돈을 모았으면 새 자전거를 살 거예요.","돈을 모으지만 새 자전거를 살 거예요.","돈을 모으려고 새 자전거를 살 거예요.","돈을 모으면 새 자전거를 살 거예요."],"trap":"모았으면 means 'if only I had saved', and 모으려고 reverses the logic into buying a bike in order to save."},{"answer":1,"chunks":["한국어를","배우려고","학원에","다녀요."],"conn":"-려고","en":"I go to an academy in order to learn Korean.","explain":"-려고 expresses intention or purpose: 배우- ends in a vowel, so 배우려고. The -려고 clause never takes a tense marker and shares its subject with the main clause; the tense sits on 다녀요.","ko":"한국어를 배우려고 학원에 다녀요.","options":["한국어를 배웠으려고 학원에 다녀요.","한국어를 배우려고 학원에 다녀요.","한국어를 배우면 학원에 다녀요.","한국어를 배우면서 학원에 다녀요."],"trap":"배웠으려고 wrongly puts past tense inside the purpose clause, and 배우면서 would mean learning at the same time as attending."},{"answer":2,"chunks":["점심을","먹으려고","식당에","갔어요."],"conn":"-려고","en":"I went to a restaurant to eat lunch.","explain":"-려고 gives the purpose of going: 먹- ends in a consonant, so 먹으려고. The purpose clause has no tense of its own and the same subject as the main clause; the past tense is only on 갔어요.","ko":"점심을 먹으려고 식당에 갔어요.","options":["점심을 먹었으려고 식당에 갔어요.","점심을 먹으면 식당에 갔어요.","점심을 먹으려고 식당에 갔어요.","점심을 먹으면서 식당에 갔어요."],"trap":"먹었으려고 adds an impossible past marker before -려고, and 먹으면서 would mean eating while going."},{"answer":0,"chunks":["일찍","일어나려고","알람을","맞췄어요."],"conn":"-려고","en":"I set an alarm in order to get up early.","explain":"-려고 states the intention behind setting the alarm. It attaches to the plain stem 일어나- with no tense marker, and the person intending is the same person who set the alarm; past tense goes on 맞췄어요.","ko":"일찍 일어나려고 알람을 맞췄어요.","options":["일찍 일어나려고 알람을 맞췄어요.","일찍 일어났으려고 알람을 맞췄어요.","일찍 일어나면 알람을 맞췄어요.","일찍 일어나면서 알람을 맞췄어요."],"trap":"일어났으려고 is ungrammatical because -려고 cannot follow a past-tense form."},{"answer":3,"chunks":["동생","선물을","사려고","시장에","갈","거예요."],"conn":"-려고","en":"I'll go to the market to buy a present for my younger sibling.","explain":"-려고 marks the purpose of the trip: 사- + 려고. The purpose clause carries no tense and shares the subject with the main clause, whose future form 갈 거예요 sets the time.","ko":"동생 선물을 사려고 시장에 갈 거예요.","options":["동생 선물을 샀으려고 시장에 갈 거예요.","동생 선물을 사면서 시장에 갈 거예요.","동생 선물을 사면 시장에 갈 거예요.","동생 선물을 사려고 시장에 갈 거예요."],"trap":"샀으려고 puts past tense inside the purpose clause, and 사면 makes buying the present a condition instead of a goal."},{"answer":1,"chunks":["건강해지려고","매일","아침","운동해요."],"conn":"-려고","en":"I exercise every morning in order to get healthier.","explain":"-려고 expresses the goal behind the habit: 건강해지- + 려고. Even though getting healthier is in the future, the -려고 clause itself takes no tense marker and keeps the same subject as 운동해요.","ko":"건강해지려고 매일 아침 운동해요.","options":["건강해졌으려고 매일 아침 운동해요.","건강해지려고 매일 아침 운동해요.","건강해지면 매일 아침 운동해요.","건강해지면서 매일 아침 운동해요."],"trap":"건강해지면 means 'if I get healthier', which reverses the logic, and 건강해졌으려고 is an impossible past form."},{"answer":2,"chunks":["사진을","찍으려고","카메라를","가져왔어요."],"conn":"-려고","en":"I brought a camera to take photos.","explain":"-려고 gives the purpose of bringing the camera: 찍- ends in a consonant, so 찍으려고. The purpose clause has no tense marker and the same subject as the main clause; only 가져왔어요 is past.","ko":"사진을 찍으려고 카메라를 가져왔어요.","options":["사진을 찍었으려고 카메라를 가져왔어요.","사진을 찍으면서 카메라를 가져왔어요.","사진을 찍으려고 카메라를 가져왔어요.","사진을 찍으면 카메라를 가져왔어요."],"trap":"찍었으려고 wrongly adds past tense before -려고, and 찍으면서 would mean taking photos while bringing the camera."},{"answer":1,"chunks":["음악을","들으면서","방에서","공부해요."],"conn":"-면서","en":"I study in my room while listening to music.","explain":"-면서 links two actions happening at the same time by the same person: 듣다 becomes 들으면서. The -면서 clause takes no tense marker; the present tense is carried by the main verb 공부해요.","ko":"음악을 들으면서 방에서 공부해요.","options":["음악을 들었으면서 방에서 공부해요.","음악을 들으면서 방에서 공부해요.","음악을 들으면 방에서 공부해요.","음악을 듣지만 방에서 공부해요."],"trap":"들었으면서 adds a past marker that -면서 never allows, and 들으면 turns simultaneity into a condition."},{"answer":2,"chunks":["커피를","마시면서","친구와","이야기했어요."],"conn":"-면서","en":"I talked with a friend while drinking coffee.","explain":"-면서 shows drinking and talking happening together, with the same subject doing both. Even for a past scene, tense appears only on the main verb 이야기했어요, never inside the -면서 clause.","ko":"커피를 마시면서 친구와 이야기했어요.","options":["커피를 마셨으면서 친구와 이야기했어요.","커피를 마시면 친구와 이야기했어요.","커피를 마시면서 친구와 이야기했어요.","커피를 마시면서 친구와 이야기해요."],"trap":"마셨으면서 is ungrammatical, and 이야기해요 would make the whole scene present tense."},{"answer":3,"chunks":["길에서","걸으면서","전화하지","마세요."],"conn":"-면서","en":"Don't make a phone call while walking on the street.","explain":"-면서 combines walking and phoning as simultaneous actions by the same person: 걷다 becomes 걸으면서. The -면서 clause has no tense; the command form is carried by the main clause 전화하지 마세요.","ko":"길에서 걸으면서 전화하지 마세요.","options":["길에서 걸었으면서 전화하지 마세요.","길에서 걸으면 전화하지 마세요.","길에서 걸으면서 전화하세요.","길에서 걸으면서 전화하지 마세요."],"trap":"걸었으면서 adds an impossible past marker, and 걸으면 changes 'while walking' into 'if you walk'."},{"answer":0,"chunks":["밥을","먹으면서","텔레비전을","봤어요."],"conn":"-면서","en":"I watched TV while eating.","explain":"-면서 marks eating and watching as simultaneous, same-subject actions. The past time of the whole sentence is shown once, on the main verb 봤어요; the -면서 clause itself never carries tense.","ko":"밥을 먹으면서 텔레비전을 봤어요.","options":["밥을 먹으면서 텔레비전을 봤어요.","밥을 먹었으면서 텔레비전을 봤어요.","밥을 먹으면 텔레비전을 봤어요.","밥을 먹으면서 텔레비전을 봐요."],"trap":"먹었으면서 is ungrammatical, and 봐요 would move the scene to the present."},{"answer":3,"chunks":["노래를","부르면서","설거지를","해요."],"conn":"-면서","en":"I do the dishes while singing.","explain":"-면서 joins two actions done at once by the same person: 부르- + 면서. The -면서 clause stays tenseless, and the main verb 해요 gives the present-habit reading.","ko":"노래를 부르면서 설거지를 해요.","options":["노래를 불렀으면서 설거지를 해요.","노래를 부르면 설거지를 해요.","노래를 부르려고 설거지를 해요.","노래를 부르면서 설거지를 해요."],"trap":"부르려고 would mean doing dishes in order to sing, and 불렀으면서 adds a past marker -면서 cannot take."},{"answer":1,"chunks":["지하철에서","책을","읽으면서","메모를","했어요."],"conn":"-면서","en":"I took notes while reading a book on the subway.","explain":"-면서 shows reading and note-taking happening at the same time, done by the same subject. Tense belongs only to the main verb 했어요; the -면서 clause itself has no tense marker.","ko":"지하철에서 책을 읽으면서 메모를 했어요.","options":["지하철에서 책을 읽었으면서 메모를 했어요.","지하철에서 책을 읽으면서 메모를 했어요.","지하철에서 책을 읽으면 메모를 했어요.","지하철에서 책을 읽으면서 메모를 해요."],"trap":"읽었으면서 is ungrammatical, and 읽으면 turns the simultaneous action into a condition."}], MODIFIER=[{"answer":2,"chunks":["지금","책을","읽는","학생이","저기","있어요."],"en":"The student who is reading a book now is over there.","explain":"The reading is happening now, so the verb takes the present noun-modifier -는: 읽는 학생. Rule: present verb + -는 + noun.","form":"-는","ko":"지금 책을 읽는 학생이 저기 있어요.","options":["지금 책을 읽은 학생이 저기 있어요.","지금 책을 읽을 학생이 저기 있어요.","지금 책을 읽는 학생이 저기 있어요.","지금 책을 읽었던 학생이 저기 있어요."],"trap":"읽은 is past, 읽을 is future/intended, and 읽었던 points to an earlier, recalled past — none fits 지금."},{"answer":0,"chunks":["매일","운동하는","사람이","건강해요."],"en":"A person who exercises every day is healthy.","explain":"Exercising every day is a present habit, so 운동하다 takes -는: 운동하는 사람. Rule: present or habitual verb + -는 + noun.","form":"-는","ko":"매일 운동하는 사람이 건강해요.","options":["매일 운동하는 사람이 건강해요.","매일 운동한 사람이 건강해요.","매일 운동할 사람이 건강해요.","매일 운동했던 사람이 건강해요."],"trap":"운동한 is past, 운동할 is future/intended, and 운동했던 describes a past habit, not a current one."},{"answer":3,"chunks":["저기서","노래하는","가수를","알아요?"],"en":"Do you know the singer who is singing over there?","explain":"The singer is singing now, so 노래하다 takes the present modifier -는: 노래하는 가수. Rule: present verb + -는 + noun.","form":"-는","ko":"저기서 노래하는 가수를 알아요?","options":["저기서 노래한 가수를 알아요?","저기서 노래할 가수를 알아요?","저기서 노래했던 가수를 알아요?","저기서 노래하는 가수를 알아요?"],"trap":"노래한 and 노래했던 put the singing in the past, and 노래할 puts it in the future."},{"answer":1,"chunks":["시간이","있는","사람이","도와주면","좋겠어요."],"en":"I wish a person who has time would help me.","explain":"있다 is an exception: even though it describes a state, its present noun-modifier is 있는, like an action verb. Rule: 있다/없다 + -는 + noun in the present.","form":"-는","ko":"시간이 있는 사람이 도와주면 좋겠어요.","options":["시간이 있은 사람이 도와주면 좋겠어요.","시간이 있는 사람이 도와주면 좋겠어요.","시간이 있을 사람이 도와주면 좋겠어요.","시간이 있었던 사람이 도와주면 좋겠어요."],"trap":"있은 does not exist; 있을 suggests future or possibility, and 있었던 is past."},{"answer":1,"chunks":["커피를","마시는","여자가","제","친구예요."],"en":"The woman drinking coffee is my friend.","explain":"She is drinking now, so 마시다 takes the present modifier -는: 마시는 여자. Rule: present verb + -는 + noun.","form":"-는","ko":"커피를 마시는 여자가 제 친구예요.","options":["커피를 마신 여자가 제 친구예요.","커피를 마시는 여자가 제 친구예요.","커피를 마실 여자가 제 친구예요.","커피를 마셨던 여자가 제 친구예요."],"trap":"마신 is past, 마실 is future/intended, and 마셨던 is an earlier recalled past."},{"answer":2,"chunks":["한국어를","공부하는","친구가","한국말을","잘해요."],"en":"My friend who studies Korean speaks Korean well.","explain":"Studying Korean is the friend's current activity, so 공부하다 takes -는: 공부하는 친구. Rule: present verb + -는 + noun.","form":"-는","ko":"한국어를 공부하는 친구가 한국말을 잘해요.","options":["한국어를 공부한 친구가 한국말을 잘해요.","한국어를 공부할 친구가 한국말을 잘해요.","한국어를 공부하는 친구가 한국말을 잘해요.","한국어를 공부했던 친구가 한국말을 잘해요."],"trap":"공부한 and 공부했던 are past, and 공부할 is future/intended."},{"answer":3,"chunks":["맛이","없는","음식은","먹고","싶지","않아요."],"en":"I don't want to eat food that has no taste.","explain":"없다 is an exception like 있다: its present noun-modifier is 없는. Rule: 있다/없다 + -는 + noun in the present.","form":"-는","ko":"맛이 없는 음식은 먹고 싶지 않아요.","options":["맛이 없은 음식은 먹고 싶지 않아요.","맛이 없을 음식은 먹고 싶지 않아요.","맛이 없었던 음식은 먹고 싶지 않아요.","맛이 없는 음식은 먹고 싶지 않아요."],"trap":"없은 does not exist; 없을 suggests future or possibility, and 없었던 is past."},{"answer":0,"chunks":["버스를","기다리는","사람들이","줄을","서","있어요."],"en":"The people waiting for the bus are standing in line.","explain":"They are waiting now, so 기다리다 takes the present modifier -는: 기다리는 사람들. Rule: present verb + -는 + noun.","form":"-는","ko":"버스를 기다리는 사람들이 줄을 서 있어요.","options":["버스를 기다리는 사람들이 줄을 서 있어요.","버스를 기다린 사람들이 줄을 서 있어요.","버스를 기다릴 사람들이 줄을 서 있어요.","버스를 기다렸던 사람들이 줄을 서 있어요."],"trap":"기다린 is past, 기다릴 is future/intended, and 기다렸던 is an earlier recalled past."},{"answer":1,"chunks":["어제","산","옷이","너무","커요."],"en":"The clothes I bought yesterday are too big.","explain":"The buying already happened yesterday, so 사다 takes the past modifier -(으)ㄴ: 산 옷. Rule: past verb + -(으)ㄴ + noun; a vowel-final stem adds just ㄴ.","form":"-(으)ㄴ","ko":"어제 산 옷이 너무 커요.","options":["어제 사는 옷이 너무 커요.","어제 산 옷이 너무 커요.","어제 살 옷이 너무 커요.","어제 샀던 옷이 너무 커요."],"trap":"사는 is present and 살 is future/intended; 샀던 adds a recalled, earlier-past nuance the sentence does not need."},{"answer":3,"chunks":["지난주에","만난","친구와","저녁을","먹었어요."],"en":"I had dinner with a friend I met last week.","explain":"The meeting happened last week, so 만나다 takes the past modifier -(으)ㄴ: 만난 친구. Rule: past verb + -(으)ㄴ + noun; a vowel-final stem adds just ㄴ.","form":"-(으)ㄴ","ko":"지난주에 만난 친구와 저녁을 먹었어요.","options":["지난주에 만나는 친구와 저녁을 먹었어요.","지난주에 만날 친구와 저녁을 먹었어요.","지난주에 만나은 친구와 저녁을 먹었어요.","지난주에 만난 친구와 저녁을 먹었어요."],"trap":"만나는 is present, 만날 is future/intended, and 만나은 is not a real form — the ㄴ attaches directly to the stem."},{"answer":0,"chunks":["제가","만든","음식이","조금","매워요."],"en":"The food I made is a little spicy.","explain":"The food is already made, so 만들다 takes the past modifier -(으)ㄴ: 만든 음식. Rule: past verb + -(으)ㄴ + noun; a ㄹ-final stem drops the ㄹ before ㄴ.","form":"-(으)ㄴ","ko":"제가 만든 음식이 조금 매워요.","options":["제가 만든 음식이 조금 매워요.","제가 만드는 음식이 조금 매워요.","제가 만들 음식이 조금 매워요.","제가 만들은 음식이 조금 매워요."],"trap":"만드는 is present, 만들 is future/intended, and 만들은 keeps a ㄹ that must drop."},{"answer":2,"chunks":["어제","본","영화가","재미있었어요."],"en":"The movie I watched yesterday was fun.","explain":"The watching happened yesterday, so 보다 takes the past modifier -(으)ㄴ: 본 영화. Rule: past verb + -(으)ㄴ + noun; a vowel-final stem adds just ㄴ.","form":"-(으)ㄴ","ko":"어제 본 영화가 재미있었어요.","options":["어제 보는 영화가 재미있었어요.","어제 볼 영화가 재미있었어요.","어제 본 영화가 재미있었어요.","어제 보은 영화가 재미있었어요."],"trap":"보는 is present, 볼 is future/intended, and 보은 is not a real form — no 으 is added after a vowel."},{"answer":3,"chunks":["지난달에","읽은","책이","재미있었어요."],"en":"The book I read last month was interesting.","explain":"The reading is finished, so 읽다 takes the past modifier -(으)ㄴ: 읽은 책. Rule: past verb + -(으)ㄴ + noun; a consonant-final stem adds 은.","form":"-(으)ㄴ","ko":"지난달에 읽은 책이 재미있었어요.","options":["지난달에 읽는 책이 재미있었어요.","지난달에 읽을 책이 재미있었어요.","지난달에 읽었던 책이 재미있었어요.","지난달에 읽은 책이 재미있었어요."],"trap":"읽는 is present and 읽을 is future/intended; 읽었던 adds a recalled, earlier-past nuance."},{"answer":0,"chunks":["오늘","예쁜","꽃을","샀어요."],"en":"Today I bought pretty flowers.","explain":"예쁘다 is an adjective describing the flowers now, and present adjectives take -(으)ㄴ: 예쁜 꽃, with the ㅡ dropping. Rule: present adjective + -(으)ㄴ + noun — adjectives do not use -는.","form":"-(으)ㄴ","ko":"오늘 예쁜 꽃을 샀어요.","options":["오늘 예쁜 꽃을 샀어요.","오늘 예쁘는 꽃을 샀어요.","오늘 예쁠 꽃을 샀어요.","오늘 예뻤던 꽃을 샀어요."],"trap":"예쁘는 wrongly uses the verb form -는; 예쁠 is future, and 예뻤던 means flowers that used to be pretty."},{"answer":1,"chunks":["큰","집에","살고","싶어요."],"en":"I want to live in a big house.","explain":"크다 here is the adjective 'big' in the present, so it takes -(으)ㄴ: 큰 집. Rule: present adjective + -(으)ㄴ + noun — adjectives do not use -는.","form":"-(으)ㄴ","ko":"큰 집에 살고 싶어요.","options":["크는 집에 살고 싶어요.","큰 집에 살고 싶어요.","클 집에 살고 싶어요.","컸던 집에 살고 싶어요."],"trap":"크는 wrongly uses the verb form -는; 클 suggests a house that will grow, and 컸던 is past."},{"answer":2,"chunks":["저는","좋은","날씨에","산책해요."],"en":"I take a walk in good weather.","explain":"좋다 is a present adjective, so it takes -(으)ㄴ: 좋은 날씨. Rule: present adjective + -(으)ㄴ + noun; a consonant-final stem adds 은.","form":"-(으)ㄴ","ko":"저는 좋은 날씨에 산책해요.","options":["저는 좋는 날씨에 산책해요.","저는 좋을 날씨에 산책해요.","저는 좋은 날씨에 산책해요.","저는 좋았던 날씨에 산책해요."],"trap":"좋는 wrongly uses the verb form -는; 좋을 is future, and 좋았던 is past."},{"answer":0,"chunks":["내일","만날","사람이","선생님이에요."],"en":"The person I will meet tomorrow is a teacher.","explain":"The meeting is planned for tomorrow, so 만나다 takes the future/intention modifier -(으)ㄹ: 만날 사람. Rule: future or intended verb + -(으)ㄹ + noun; a vowel-final stem adds just ㄹ.","form":"-(으)ㄹ","ko":"내일 만날 사람이 선생님이에요.","options":["내일 만날 사람이 선생님이에요.","내일 만나는 사람이 선생님이에요.","내일 만난 사람이 선생님이에요.","내일 만났던 사람이 선생님이에요."],"trap":"만나는 is present, and 만난 and 만났던 are past — all clash with 내일."},{"answer":1,"chunks":["다음","주에","갈","곳을","정했어요."],"en":"We decided on a place to go next week.","explain":"The trip is still ahead, so 가다 takes the future/intention modifier -(으)ㄹ: 갈 곳. Rule: future or intended verb + -(으)ㄹ + noun; a vowel-final stem adds just ㄹ.","form":"-(으)ㄹ","ko":"다음 주에 갈 곳을 정했어요.","options":["다음 주에 가는 곳을 정했어요.","다음 주에 갈 곳을 정했어요.","다음 주에 간 곳을 정했어요.","다음 주에 갔던 곳을 정했어요."],"trap":"가는 is present, and 간 and 갔던 are past — the place has not been visited yet."},{"answer":3,"chunks":["오늘","저녁에","먹을","음식을","이미","샀어요."],"en":"I already bought the food we will eat this evening.","explain":"The eating is planned for this evening, so 먹다 takes the future/intention modifier -(으)ㄹ: 먹을 음식. Rule: future or intended verb + -(으)ㄹ + noun; a consonant-final stem adds 을.","form":"-(으)ㄹ","ko":"오늘 저녁에 먹을 음식을 이미 샀어요.","options":["오늘 저녁에 먹는 음식을 이미 샀어요.","오늘 저녁에 먹은 음식을 이미 샀어요.","오늘 저녁에 먹었던 음식을 이미 샀어요.","오늘 저녁에 먹을 음식을 이미 샀어요."],"trap":"먹는 is present, and 먹은 and 먹었던 mean the food was already eaten."},{"answer":2,"chunks":["주말에","볼","영화를","골랐어요?"],"en":"Have you chosen a movie to watch this weekend?","explain":"The watching is planned for the weekend, so 보다 takes the future/intention modifier -(으)ㄹ: 볼 영화. Rule: future or intended verb + -(으)ㄹ + noun; a vowel-final stem adds just ㄹ.","form":"-(으)ㄹ","ko":"주말에 볼 영화를 골랐어요?","options":["주말에 보는 영화를 골랐어요?","주말에 본 영화를 골랐어요?","주말에 볼 영화를 골랐어요?","주말에 봤던 영화를 골랐어요?"],"trap":"보는 is present, and 본 and 봤던 mean the movie was already watched."},{"answer":0,"chunks":["내년에","살","집을","찾고","있어요."],"en":"I'm looking for a house to live in next year.","explain":"Living there is a future plan, so 살다 takes the future/intention modifier -(으)ㄹ: 살 집. Rule: future or intended verb + -(으)ㄹ + noun; a ㄹ-final stem already ends in ㄹ, so nothing more is added.","form":"-(으)ㄹ","ko":"내년에 살 집을 찾고 있어요.","options":["내년에 살 집을 찾고 있어요.","내년에 사는 집을 찾고 있어요.","내년에 산 집을 찾고 있어요.","내년에 살았던 집을 찾고 있어요."],"trap":"사는 is present, 산 means a house already bought, and 살았던 is a house lived in before."},{"answer":3,"chunks":["곧","도착할","버스에","사람이","많아요."],"en":"The bus that will arrive soon is crowded.","explain":"The bus has not arrived yet, so 도착하다 takes the future modifier -(으)ㄹ: 도착할 버스. Rule: future verb + -(으)ㄹ + noun; 하다 becomes 할.","form":"-(으)ㄹ","ko":"곧 도착할 버스에 사람이 많아요.","options":["곧 도착하는 버스에 사람이 많아요.","곧 도착한 버스에 사람이 많아요.","곧 도착했던 버스에 사람이 많아요.","곧 도착할 버스에 사람이 많아요."],"trap":"도착하는 is present, and 도착한 and 도착했던 mean it already arrived."},{"answer":1,"chunks":["이건","휴가","동안","읽을","책이에요."],"en":"This is a book I will read during the holiday.","explain":"The reading is an intention for the holiday, so 읽다 takes the future/intention modifier -(으)ㄹ: 읽을 책. Rule: future or intended verb + -(으)ㄹ + noun; a consonant-final stem adds 을.","form":"-(으)ㄹ","ko":"이건 휴가 동안 읽을 책이에요.","options":["이건 휴가 동안 읽는 책이에요.","이건 휴가 동안 읽을 책이에요.","이건 휴가 동안 읽은 책이에요.","이건 휴가 동안 읽었던 책이에요."],"trap":"읽는 is present, and 읽은 and 읽었던 mean the book was already read."},{"answer":2,"chunks":["내일","입을","옷을","준비했어요."],"en":"I prepared clothes to wear tomorrow.","explain":"The clothes are for wearing tomorrow, so 입다 takes the future/intention modifier -(으)ㄹ: 입을 옷. Rule: future or intended verb + -(으)ㄹ + noun; a consonant-final stem adds 을.","form":"-(으)ㄹ","ko":"내일 입을 옷을 준비했어요.","options":["내일 입는 옷을 준비했어요.","내일 입은 옷을 준비했어요.","내일 입을 옷을 준비했어요.","내일 입었던 옷을 준비했어요."],"trap":"입는 is present, and 입은 and 입었던 mean clothes already worn."}];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function drill(kind){
 const box=document.getElementById(kind==="clause"?"clauseBox":"modifierBox"); if(!box)return;
 if(!(window.__ksbB1&&window.__ksbB1.unlocked())){
  const st=window.__ksbB1?window.__ksbB1.status():null;
  box.innerHTML=`<div class="game-scene" style="text-align:center"><span class="eyebrow">🔒 B1 content</span>
  <p><b>${kind==="clause"?"Clause Combiner":"Noun-Modifier"}</b> unlocks when B1 content is unlocked — ready to start B1.</p>
  <p class="hint">${st?st.remainingText:""}</p></div>`;return;
 }
 let items;
 if(kind==="clause"){
  const warm=sh(CLAUSE.filter(x=>x.conn==="-고")).slice(0,2);
  const rest=sh(CLAUSE.filter(x=>!warm.includes(x))).slice(0,8);
  items=warm.concat(rest);
 }else items=sh(MODIFIER).slice(0,10);
 let i=0,score=0,answered=false,placed=[];
 function render(){
  if(i>=items.length){
   box.innerHTML=`<div class="game-scene" style="text-align:center"><span class="eyebrow">${kind==="clause"?"Clause Combiner":"Noun-Modifier"} complete</span>
   <p class="rvbig">${score}/${items.length} — ${score>=8?"잘했어요!":score>=5?"좋아요!":"괜찮아요."}</p>
   <div class="actions" style="justify-content:center"><button class="btn primary" id="drillAgain" type="button">Again</button></div></div>`;
   box.querySelector("#drillAgain").onclick=()=>drill(kind); return;
  }
  const it=items[i], build=i%2===1; answered=false; placed=[];
  const head=`<p class="asg-meta"><span>${i+1}/${items.length} · ${esc(kind==="clause"?it.conn:it.form)}${kind==="clause"&&i<2?" · warmup":""}</span><span>Score ${score}</span></p>
  <p class="asg-q">${esc(it.en)}</p>`;
  if(!build){
   const opts=sh(it.options.map((t,oi)=>({t,oi})));
   box.innerHTML=head+`<div class="asg-opts" role="group" aria-label="Answer choices">${opts.map(o=>`<button class="asg-opt" data-oi="${o.oi}" type="button" lang="ko" data-split-src="${esc(o.t)}">${kind==="clause"&&window.__ksbSplitHTML?window.__ksbSplitHTML(o.t):esc(o.t)}</button>`).join("")}</div><div id="drillFb"></div>`;
   box.querySelectorAll("[data-oi]").forEach(b=>b.onclick=()=>finish(+b.dataset.oi===it.answer,it.options[+b.dataset.oi],b));
  }else{
   const chips=sh(it.chunks.map((t,ci)=>({t,ci})));
   box.innerHTML=head+`<p class="asg-credit">Build it — tap the chunks in order. Tap a placed chunk to take it back.</p>
   <div class="asg-build-out" id="drillOut" lang="ko" aria-live="polite"></div>
   <div class="asg-chips" id="drillChips">${chips.map(c=>`<button class="asg-chip" data-ci="${c.ci}" type="button" lang="ko">${esc(c.t)}</button>`).join("")}</div>
   <div class="asg-actions"><button class="btn primary" id="drillCheck" type="button">Check</button><button class="btn ghost" id="drillClear" type="button">Clear</button></div><div id="drillFb"></div>`;
   const paint=()=>{const outEl=box.querySelector("#drillOut");const txt=placed.map(ci=>it.chunks[ci]).join(" ");outEl.dataset.splitSrc=txt;outEl.innerHTML=kind==="clause"&&window.__ksbSplitHTML?window.__ksbSplitHTML(txt):esc(txt);
    box.querySelectorAll("[data-ci]").forEach(c=>c.disabled=placed.includes(+c.dataset.ci));};
   box.querySelectorAll("[data-ci]").forEach(c=>c.onclick=()=>{placed.push(+c.dataset.ci);paint()});
   box.querySelector("#drillOut").onclick=()=>{placed.pop();paint()};
   box.querySelector("#drillClear").onclick=()=>{placed=[];paint()};
   box.querySelector("#drillCheck").onclick=()=>{
    if(placed.length!==it.chunks.length)return;
    finish(placed.every((ci,pi)=>ci===pi),placed.map(ci=>it.chunks[ci]).join(" "),null);
   };
  }
 }
 function finish(ok,wrongText,btn){
  if(answered)return; answered=true; const it=items[i]; if(ok)score++;
  box.querySelectorAll("button").forEach(b=>b.disabled=true);
  if(btn)btn.classList.add(ok?"right":"wrong");
  try{awardXP(ok?8:2,null,{mode:kind,kind:i%2?"production":"recognition",feat:"grammar:"+kind+":"+(kind==="clause"?it.conn:it.form),correct:ok})}catch(e){}
  if(!ok){try{logMiss({type:kind,feat:"grammar:"+kind,ko:it.ko,en:it.en,wrong:wrongText,note:it.explain})}catch(e){}}
  const fb=box.querySelector("#drillFb");
  fb.innerHTML=`<div class="asg-fb ${ok?"good":"bad"}"><b>${ok?"맞아요 — correct.":"Not quite."}</b>
   ${ok?"":`<div lang="ko" data-split-src="${esc(it.ko)}">${kind==="clause"&&window.__ksbSplitHTML?window.__ksbSplitHTML(it.ko):esc(it.ko)}</div><div>${esc(it.explain)}</div>`}${it.trap?`<div>${esc(it.trap)}</div>`:""}</div>
   <div class="asg-actions"><button class="btn primary" id="drillNext" type="button">Next</button></div>`;
  fb.querySelector("#drillNext").onclick=()=>{i++;render()};
 }
 render();
}
window.__ksbClause=()=>drill("clause"); window.__ksbModifier=()=>drill("modifier");
window.__ksbClauseRefresh=()=>{document.querySelectorAll("#clauseBox [data-split-src]").forEach(el=>{el.innerHTML=window.__ksbSplitHTML?window.__ksbSplitHTML(el.dataset.splitSrc):el.dataset.splitSrc})};
document.addEventListener("click",e=>{
 const t=e.target.closest&&e.target.closest("[data-tab]"); if(!t)return;
 if(t.dataset.tab==="clause"&&!document.getElementById("clauseBox").dataset.started){document.getElementById("clauseBox").dataset.started=1;drill("clause")}
 if(t.dataset.tab==="modifier"&&!document.getElementById("modifierBox").dataset.started){document.getElementById("modifierBox").dataset.started=1;drill("modifier")}
});

/* ---- Natural Reduction: Textbook / Natural / Casual, display layer everywhere Korean is shown.
   Underlying data, answers and typing checks are untouched; only rendered text nodes change.
   Excluded: inputs/textareas/contenteditable, script/style, [data-no-reduce]. ---- */
const NATURAL=[
  [/그러니까/g,"그니까"],[/그런데/g,"근데"],[/재미있/g,"재밌"],[/라고 하는/g,"라는"],[/(?<![가-힣])것은/g,"건"],[/(?<![가-힣])것을/g,"걸"],[/(?<![가-힣])것이/g,"게"],
 [/(?<![가-힣])저는/g,"전"],[/(?<![가-힣])나는/g,"난"],[/(?<![가-힣])저를/g,"절"],[/(?<![가-힣])나를/g,"날"],[/(?<![가-힣])저에게/g,"저한테"],[/(?<![가-힣])나에게/g,"나한테"],
 [/이것은/g,"이건"],[/그것은/g,"그건"],[/저것은/g,"저건"],[/이것을/g,"이걸"],[/그것을/g,"그걸"],[/저것을/g,"저걸"],
 [/이것이/g,"이게"],[/그것이/g,"그게"],[/저것이/g,"저게"],[/이것/g,"이거"],[/그것/g,"그거"],[/저것/g,"저거"],
 [/무엇이/g,"뭐가"],[/무엇을/g,"뭘"],[/무엇/g,"뭐"],[/여기에서/g,"여기서"],[/거기에서/g,"거기서"],[/저기에서/g,"저기서"],[/어디에서/g,"어디서"],
 [/그러면/g,"그럼"],[/그렇지만/g,"근데"],[/아니에요/g,"아녜요"],[/아니예요/g,"아녜요"],
 [/하고 싶어요/g,"하고 싶어요"],[/해야 해요/g,"해야 돼요"],[/해야 합니다/g,"해야 돼요"],
 [/감사합니다/g,"감사해요"],[/죄송합니다/g,"죄송해요"],[/알겠습니다/g,"알겠어요"],[/모르겠습니다/g,"모르겠어요"]
];
const CASUAL_EXTRA=[
 [/안녕하세요/g,"안녕"],[/감사해요/g,"고마워"],[/죄송해요/g,"미안해"],[/주세요/g,"줘"],
 [/이에요/g,"야"],[/예요/g,"야"],[/해요/g,"해"],[/가요/g,"가"],[/와요/g,"와"],[/봐요/g,"봐"],[/줘요/g,"줘"],
 [/있어요/g,"있어"],[/없어요/g,"없어"],[/먹어요/g,"먹어"],[/마셔요/g,"마셔"],[/읽어요/g,"읽어"],[/들어요/g,"들어"],
 [/싶어요/g,"싶어"],[/돼요/g,"돼"],[/알겠어요/g,"알겠어"],[/모르겠어요/g,"모르겠어"],[/괜찮아요/g,"괜찮아"],
 [/좋아요/g,"좋아"],[/싫어요/g,"싫어"],[/맞아요/g,"맞아"],[/아녜요/g,"아니야"],[/그래요/g,"그래"]
];
let mode=localStorage.getItem("ksb_reduction")||"textbook";
const originals=new WeakMap();
function reduceWith(t,m){
 if(m==="textbook")return t;
 let out=t; for(const [re,rep] of NATURAL)out=out.replace(re,rep);
 if(m==="casual")for(const [re,rep] of CASUAL_EXTRA)out=out.replace(re,rep);
 return out;
}
function reduceText(t){return reduceWith(t,mode)}
function applyNode(node){
 if(!node||node.nodeType!==3)return;
 const p=node.parentElement; if(!p)return;
 if(p.closest("script,style,textarea,input,[contenteditable],[data-no-reduce]"))return;
 if(!/[\uAC00-\uD7A3]/.test(node.nodeValue))return;
 if(!originals.has(node))originals.set(node,node.nodeValue);
 const orig=originals.get(node);
 // if app re-rendered this node with new text, adopt it as the new original
 const cur=node.nodeValue;
 const base=(cur===orig||cur===reduceWith(orig,"natural")||cur===reduceWith(orig,"casual"))?orig:cur;
 if(base!==orig)originals.set(node,base);
 const next=reduceText(base);
 if(next!==cur)node.nodeValue=next;
}
function applyAll(root){
 const w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT);
 const nodes=[]; while(w.nextNode())nodes.push(w.currentNode);
 nodes.forEach(applyNode);
}
let queued=false;
const obs=new MutationObserver(muts=>{
 if(mode==="textbook"||queued)return; queued=true;
 requestAnimationFrame(()=>{queued=false;applyAll(document.body)});
});
function setMode(m){
 mode=m; localStorage.setItem("ksb_reduction",m);
 document.querySelectorAll("[data-reduction]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.reduction===m)));
 applyAll(document.body);
}
window.__ksbReduction={get:()=>mode,set:setMode,reduce:reduceText,apply:()=>applyAll(document.body)};
// toggle UI injected into Settings + Practice tabs row end
function injectUI(){
 const sb=document.getElementById("settingsBox");
 if(sb&&!document.getElementById("reductionBox")){
  const d=document.createElement("div"); d.id="reductionBox"; d.className="card";
  d.innerHTML=`<span class="eyebrow">Natural reduction</span><h2>How Korean is shown</h2>
  <p class="hint">Textbook = full forms. Natural = spoken contractions (저는 → 전, 이것 → 이거). Casual = natural + 반말 endings. Display only — answers and typing checks stay textbook.</p>
  <div class="actions" role="group" aria-label="Natural reduction">${[["textbook","Textbook"],["natural","Natural"],["casual","Casual"]].map(([v,l])=>`<button class="btn" data-reduction="${v}" type="button" aria-pressed="${mode===v}">${l}</button>`).join("")}</div>`;
  sb.prepend(d);
  d.querySelectorAll("[data-reduction]").forEach(b=>b.onclick=()=>setMode(b.dataset.reduction));
 }
}
const settingsObs=new MutationObserver(()=>injectUI());
settingsObs.observe(document.body,{childList:true,subtree:true});
injectUI();
obs.observe(document.body,{childList:true,subtree:true,characterData:true});
if(mode!=="textbook")applyAll(document.body);
})();



(function(){
"use strict";
const q=s=>document.querySelector(s);
const make=(html)=>{const d=document.createElement("div");d.className="x-tool";d.innerHTML=html;return d};
const toggle=b=>{const on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",on);return on};
/* Pronunciation: liaison, nasalization, ㄷ/ㅌ+이 */
function say(text){
 const a=[...text].map(c=>{const n=c.charCodeAt(0)-0xAC00;return n>=0&&n<11172?[n/588|0,(n%588)/28|0,n%28]:c});
 const move={1:0,2:1,4:2,7:3,8:5,16:6,17:7,19:9,20:10,22:12,23:14,24:15,25:16,26:17};
 const split={3:[1,10],5:[4,12],6:[4,18],9:[8,0],10:[8,6],11:[8,7],12:[8,10],13:[8,16],14:[8,17],15:[8,18],18:[17,10]};
 for(let i=0;i<a.length-1;i++){const x=a[i],y=a[i+1];if(!Array.isArray(x)||!Array.isArray(y)||!x[2])continue;
  const t=x[2];
  if(y[0]===11){
   if(t===21)continue;
   if(t===27){x[2]=0}
   else if((t===7||t===25)&&y[1]===20){x[2]=0;y[0]=t===7?12:14}
   else if(split[t]){const [k,n]=split[t];if(n===18){x[2]=0;y[0]=move[k]}else{x[2]=k;y[0]=n===10?10:n}}
   else{x[2]=0;y[0]=move[t]}
  }else if(y[0]===2||y[0]===6){
   if([1,2,3,9,24].includes(t))x[2]=21;
   else if([7,19,20,22,23,25,27].includes(t))x[2]=4;
   else if([17,18,26,14].includes(t))x[2]=16;
  }
 }
 return a.map(x=>Array.isArray(x)?String.fromCharCode(0xAC00+x[0]*588+x[1]*28+x[2]):x).join("");
}
window.__ksbSay=say;
[["#pane-speak",".rvbig"],["#pane-listen",'[lang="ko"]:not(button):not(dt)']].forEach(([id,sel])=>{
 const pane=q(id);if(!pane)return;
 const t=make('<button type="button" class="btn sm" aria-pressed="false">발음 보기</button> <span lang="ko" data-no-reduce aria-live="polite"></span>');pane.prepend(t);
 const b=t.querySelector("button"),out=t.querySelector("span");
 const paint=()=>{const el=[...pane.querySelectorAll(sel)].find(e=>!t.contains(e));const v=b.getAttribute("aria-pressed")==="true"&&el?"["+say(el.textContent.trim())+"]":"";if(out.textContent!==v)out.textContent=v};
 b.onclick=()=>{toggle(b);paint()};new MutationObserver(paint).observe(pane,{childList:true,subtree:true});
});
/* 2-minute monologue */
const pane=q("#pane-speak");
if(pane){
 const P=["주말에 보통 뭐 해요? 왜 그걸 좋아해요?","최근에 갔던 곳 중에서 어디가 제일 좋았어요?","한국어를 왜 배우기 시작했어요?","요즘 가장 스트레스 받는 일이 뭐예요?","살고 있는 동네를 소개해 주세요."];
 const t=make('<button type="button" class="btn">🎙️ 2-Minute Prompt</button><div hidden><p lang="ko" class="rvbig"></p><p>Try to use: <b lang="ko">-는데 · -아서/어서 · -거든요</b></p><p role="timer">2:00</p><button type="button" class="btn primary">Start recording</button> <button type="button" class="btn">New question</button><audio controls hidden></audio><p></p></div>');
 pane.append(t);
 const [open,start,next]=t.querySelectorAll("button"),body=t.querySelector("div"),ask=body.querySelector("p"),clock=body.querySelector("[role=timer]"),au=body.querySelector("audio"),msg=body.lastElementChild;
 let n=Math.random()*P.length|0,mr,tick,url,stream,busy=false,cancel=false;
 const show=()=>ask.textContent=P[n%P.length];show();
 const stop=()=>{clearInterval(tick);if(mr&&mr.state!=="inactive")mr.stop();stream?.getTracks().forEach(x=>x.stop());start.textContent="Start recording"};
 open.onclick=()=>{body.hidden=!body.hidden;if(body.hidden)stop()};
 next.onclick=()=>{stop();n++;show();clock.textContent="2:00";au.hidden=true};
 start.onclick=async()=>{
  if(busy)return;if(mr&&mr.state==="recording"){stop();return}
  busy=true;cancel=false;msg.textContent="";
  try{if(window.__ksbApp)window.__ksbApp.micStopAll();stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(window.__ksbSpeaking)window.__ksbSpeaking.claim("speak:monologue",stop);
   if(cancel||pane.hidden){stream.getTracks().forEach(x=>x.stop());return}
   const chunks=[];mr=new MediaRecorder(stream);mr.ondataavailable=e=>chunks.push(e.data);
   mr.onstop=()=>{if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob(chunks,{type:mr.mimeType}));au.src=url;au.hidden=false;msg.textContent="Listen back: did you use all three connectors?"};
   mr.start();start.textContent="Stop";au.hidden=true;const end=Date.now()+120000;
   const paint=()=>{const s=Math.max(0,Math.ceil((end-Date.now())/1000));clock.textContent=(s/60|0)+":"+String(s%60).padStart(2,"0");if(!s)stop()};paint();tick=setInterval(paint,250);
  }catch(e){msg.textContent="Couldn’t record. Check that this browser allows microphone access."}
  finally{busy=false}
 };
 new MutationObserver(()=>{if(pane.hidden){cancel=true;stop()}}).observe(pane,{attributes:true,attributeFilter:["hidden"]});
}
})();


(function(){
"use strict";
const P={gemini:["Gemini","https://generativelanguage.googleapis.com/v1beta/openai/chat/completions","gemini-3.5-flash-lite"],
 openai:["OpenAI","https://api.openai.com/v1/chat/completions","gpt-6-luna"],
 anthropic:["Claude","https://api.anthropic.com/v1/messages","claude-haiku-5-5"]};
const SYS="You help an A2-B1 Korean learner who just answered an exercise wrongly. In plain English, under 90 words, say why their answer does not fit and give one new Korean example with its translation. The app's marked correct answer is authoritative: explain it, and never tell the learner their answer was correct. In a spot-the-mistake exercise the first sentence shown contains a deliberate error. No markdown.";
const get=k=>{try{return localStorage.getItem(k)||""}catch(e){return ""}};
async function ask(text){
 let id="gemini";try{id=JSON.parse(get("ksb_conv_prefs")).provider||id}catch(e){}
 if(!P[id])id="gemini";
 const [name,url,model]=P[id],key=get("ksb_conv_key_"+id).trim();
 if(!key)throw new Error("Add your "+name+" API key in the conversation (대화) AI settings first.");
 if(navigator.onLine===false)throw new Error("You’re offline. This needs an internet connection.");
 const claude=id==="anthropic",user={role:"user",content:text},ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),30000);
 try{
  const res=await fetch(url,{method:"POST",signal:ctl.signal,
   headers:claude?{"Content-Type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"}:{"Content-Type":"application/json","Authorization":"Bearer "+key},
   body:JSON.stringify(claude?{model,max_tokens:600,system:SYS,messages:[user]}:{model,messages:[{role:"system",content:SYS},user]})});
  if(!res.ok)throw new Error(name+" returned error "+res.status+". Check your key and limits, then try again.");
  const d=await res.json(),out=claude?(d.content||[]).map(b=>b.text||"").join(""):d.choices?.[0]?.message?.content;
  if(!out)throw new Error("No explanation came back. Try again.");
  return out;
 }finally{clearTimeout(t)}
}
["pane-predict","pane-fix","clauseBox"].forEach(pid=>{
 const pane=document.getElementById(pid);if(!pane)return;
 let picked="";
 pane.addEventListener("click",e=>{const b=e.target.closest("button");if(b&&!b.closest(".fb,.asg-fb")){const c=b.cloneNode(true);c.querySelectorAll("kbd").forEach(k=>k.remove());picked=c.textContent.trim()}},true);
 const add=()=>{
  const fb=pane.querySelector(".fb.bad,.asg-fb.bad");if(!fb||fb.querySelector(".x-ai"))return;
  const wrap=document.createElement("div");wrap.className="x-ai x-tool";wrap.setAttribute("data-no-reduce","");
  wrap.innerHTML='<button type="button" class="btn sm">Explain my mistake (online AI)</button><p aria-live="polite" style="white-space:pre-wrap"></p>';
  fb.append(wrap);const btn=wrap.querySelector("button"),out=wrap.querySelector("p");
  btn.onclick=async()=>{
   const card=(pane.querySelector(".qcard")||pane).cloneNode(true);card.querySelectorAll(".x-ai,kbd").forEach(x=>x.remove());
   const clean=el=>{if(!el)return "";const c=el.cloneNode(true);c.querySelectorAll("kbd").forEach(k=>k.remove());return c.textContent.trim()};
   const wrong=clean(pane.querySelector(".opt.wrong,.asg-opt.wrong"))||clean(pane.querySelector("#drillOut"))||picked;
   btn.disabled=true;out.textContent="Asking…";
   try{out.textContent=await ask((pid==="pane-fix"?"Spot-the-mistake exercise.\n":"")+"Exercise screen:\n"+card.textContent.replace(/\s+/g," ").slice(0,1500)+"\n\nMy wrong answer: "+wrong)}
   catch(e){out.textContent=e.name==="AbortError"?"The request timed out. Try again.":e.message;btn.disabled=false}
  };
 };
 new MutationObserver(add).observe(pane,{childList:true,subtree:true});
});
})();


/* ===== Story Chain (B1-B2 #1, 2026-12-25) ===== */
(function(){
"use strict";
const STORIES=[{"id":"story-01","title":"An Unexpected Meeting at a Café","summary":"A visit to a café turns into a happy reunion with an old friend.","sentences":[{"role":"배경","ko":"어제 오후에 집 근처 카페에 갔는데 오랜만에 친구를 만났어요.","en":"Yesterday afternoon I went to a café near my house and ran into a friend I had not seen in a long time.","chunks":["어제","오후에","집","근처","카페에","갔는데","오랜만에","친구를","만났어요."],"connector":"-는데","wrongOptions":["지난주 토요일에 서점에 갔는데 새 소설을 한 권 샀어요.","어제 저녁에 공원에 갔는데 혼자 천천히 산책을 했어요."]},{"role":"사건","ko":"너무 반가워서 창가에 앉아 한참 동안 이야기를 나눴어요.","en":"I was so glad to see my friend that we sat by the window and talked for a long time.","chunks":["너무","반가워서","창가에","앉아","한참","동안","이야기를","나눴어요."],"connector":"-아서/어서","wrongOptions":["너무 피곤해서 커피만 마시고 일찍 집으로 돌아갔어요.","너무 바빠서 짧게 인사만 하고 바로 자리에서 일어났어요."]},{"role":"결과·느낌","ko":"친구가 요즘 매일 아침 한국어를 열심히 공부하고 있더라고요.","en":"I found that my friend has been studying Korean hard every morning these days.","chunks":["친구가","요즘","매일","아침","한국어를","열심히","공부하고","있더라고요."],"connector":"-더라고요","wrongOptions":["친구가 요즘 매일 저녁 기타를 열심히 연습하고 있더라고요.","친구가 요즘 주말마다 일찍 일어나서 운동을 하더라고요."]}]},{"id":"story-02","title":"The Wallet on the Subway","summary":"A wallet dropped on the subway is safely handed in, with everything still inside.","sentences":[{"role":"배경","ko":"어제 저녁에 지하철에서 급하게 내리다가 지갑을 바닥에 떨어뜨렸어요.","en":"Yesterday evening, while getting off the subway in a hurry, I dropped my wallet on the floor.","chunks":["어제","저녁에","지하철에서","급하게","내리다가","지갑을","바닥에","떨어뜨렸어요."],"connector":"-다가","wrongOptions":["어제 아침에 버스에서 급하게 내리다가 우산을 자리에 두고 내렸어요.","계단을 빠르게 내려가다가 휴대폰을 바닥에 떨어뜨릴 뻔했어요."]},{"role":"사건","ko":"걱정돼서 역무원에게 바로 물어봤는데 누군가 지갑을 맡겼다고 했어요.","en":"Worried, I asked a station employee right away, and they said someone had handed in the wallet.","chunks":["걱정돼서","역무원에게","바로","물어봤는데","누군가","지갑을","맡겼다고","했어요."],"connector":"-는데","wrongOptions":["친구에게 바로 전화했는데 지갑을 전혀 못 봤다고 했어요.","집에 급히 돌아갔는데 지갑이 책상 위에 그대로 있었어요."]},{"role":"결과·느낌","ko":"다행히 지갑 안에 신분증과 카드가 그대로 다 있었거든요.","en":"Fortunately, my ID and cards were all still inside the wallet, you see.","chunks":["다행히","지갑","안에","신분증과","카드가","그대로","다","있었거든요."],"connector":"-거든요","wrongOptions":["다행히 집 열쇠가 가방 작은 주머니 안에 있었거든요.","사실 지갑 안에 현금이 생각보다 많이 들어 있었거든요."]}]},{"id":"story-03","title":"Caught in the Rain","summary":"Leaving home without an umbrella leads to an unexpected soaking, but help is nearby.","sentences":[{"role":"배경","ko":"오늘 아침에 날씨가 맑아서 우산을 집에 두고 나왔어요.","en":"The weather was clear this morning, so I left my umbrella at home.","chunks":["오늘","아침에","날씨가","맑아서","우산을","집에","두고","나왔어요."],"connector":"-아서/어서","wrongOptions":["오늘 아침에 시간이 없어서 아침밥을 거르고 급히 나왔어요.","어제 저녁에 날씨가 추워서 두꺼운 외투를 입고 나왔어요."]},{"role":"사건","ko":"저녁에 집으로 천천히 돌아오다가 갑자기 강한 비를 맞았어요.","en":"In the evening, on my way slowly back home, I suddenly got caught in heavy rain.","chunks":["저녁에","집으로","천천히","돌아오다가","갑자기","강한","비를","맞았어요."],"connector":"-다가","wrongOptions":["시장에 천천히 걸어가다가 갑자기 오랜 친구를 길에서 만났어요.","공원을 혼자 걷다가 갑자기 피곤해서 집으로 돌아갔어요."]},{"role":"결과·느낌","ko":"다행히 근처 편의점에서 큰 우산을 빌릴 수 있었거든요.","en":"Fortunately, I was able to borrow a big umbrella at a nearby convenience store, you see.","chunks":["다행히","근처","편의점에서","큰","우산을","빌릴","수","있었거든요."],"connector":"-거든요","wrongOptions":["근처 작은 카페에서 따뜻한 차를 천천히 마셨거든요.","다행히 집까지 거리가 걸어서 갈 만큼 가까웠거든요."]}]},{"id":"story-04","title":"My First Kimchi Stew","summary":"A first attempt at kimchi stew comes out too salty, but a small fix saves dinner.","sentences":[{"role":"배경","ko":"지난 주말에 처음으로 김치찌개를 끓였는데 맛이 너무 짰어요.","en":"Last weekend I made kimchi stew for the first time, but it tasted far too salty.","chunks":["지난","주말에","처음으로","김치찌개를","끓였는데","맛이","너무","짰어요."],"connector":"-는데","wrongOptions":["지난 주말에 처음으로 된장찌개를 끓였는데 맛이 조금 싱거웠어요.","어제 저녁에 떡볶이를 만들었는데 생각보다 너무 매웠어요."]},{"role":"사건","ko":"그래서 냄비에 물을 더 넣어서 간을 다시 천천히 맞췄어요.","en":"So I added more water to the pot and slowly adjusted the seasoning again.","chunks":["그래서","냄비에","물을","더","넣어서","간을","다시","천천히","맞췄어요."],"connector":"-아서/어서","wrongOptions":["냄비에 설탕을 더 넣어서 맛을 조금 더 달게 했어요.","저녁에 밥을 더 지어서 가족과 함께 맛있게 먹었어요."]},{"role":"결과·느낌","ko":"저녁에 가족들이 생각보다 훨씬 맛있다고 웃으며 하더라고요.","en":"In the evening, my family said with a smile that it was much tastier than they had expected.","chunks":["저녁에","가족들이","생각보다","훨씬","맛있다고","웃으며","하더라고요."],"connector":"-더라고요","wrongOptions":["가족들이 생각보다 조금 맵다고 물을 마시며 하더라고요.","동생이 내일 저녁에 또 먹고 싶다고 하더라고요."]}]},{"id":"story-05","title":"Starting to Exercise Again","summary":"Feeling out of shape, the narrator starts running again and finishes despite needing a break.","sentences":[{"role":"배경","ko":"요즘 조금만 걸어도 숨이 차고 쉽게 지치거든요.","en":"These days I get out of breath and tire easily even from walking a little, you see.","chunks":["요즘","조금만","걸어도","숨이","차고","쉽게","지치거든요."],"connector":"-거든요","wrongOptions":["요즘 밤에 잠을 너무 늦게 자서 아침마다 피곤하거든요.","요즘 계단을 오르면 다리가 아프고 쉽게 지치거든요."]},{"role":"사건","ko":"그래서 오늘 아침에 공원에서 뛰다가 중간에 잠깐 걸었어요.","en":"So this morning, while running in the park, I walked for a bit in the middle.","chunks":["그래서","오늘","아침에","공원에서","뛰다가","중간에","잠깐","걸었어요."],"connector":"-다가","wrongOptions":["그래서 어제 저녁에 공원에서 걷다가 벤치에서 잠깐 쉬었어요.","그래서 아침에 자전거를 타다가 강가에서 잠깐 쉬었어요."]},{"role":"결과·느낌","ko":"그래도 끝까지 천천히 운동해서 기분이 정말 상쾌하고 좋았어요.","en":"Still, I exercised slowly to the end, so I felt really refreshed and good.","chunks":["그래도","끝까지","천천히","운동해서","기분이","정말","상쾌하고","좋았어요."],"connector":"-아서/어서","wrongOptions":["그래도 아침 일찍 일어나서 하루 종일 기분이 좋았어요.","운동을 마치고 따뜻한 물로 샤워해서 몸이 가벼웠어요."]}]},{"id":"story-06","title":"A Photo in the New Home","summary":"While unpacking after a move, the narrator finds an old photo and notices how much they have changed.","sentences":[{"role":"배경","ko":"지난달에 새집으로 이사했는데 방이 생각보다 조금 작았어요.","en":"I moved into a new home last month, but the room was a little smaller than I had expected.","chunks":["지난달에","새집으로","이사했는데","방이","생각보다","조금","작았어요."],"connector":"-는데","wrongOptions":["지난달에 새 회사로 옮겼는데 일이 생각보다 훨씬 많았어요.","어제 호텔에 도착했는데 방이 생각보다 넓고 깨끗했어요."]},{"role":"사건","ko":"주말에 짐을 하나씩 정리하다가 오래된 가족 사진을 발견했어요.","en":"On the weekend, while unpacking my things one by one, I found an old family photo.","chunks":["주말에","짐을","하나씩","정리하다가","오래된","가족","사진을","발견했어요."],"connector":"-다가","wrongOptions":["주말에 책을 하나씩 정리하다가 오래된 편지를 발견했어요.","옷장을 천천히 정리하다가 작아진 겨울 옷을 찾았어요."]},{"role":"결과·느낌","ko":"사진 속 제 모습이 지금보다 훨씬 어려 보이고 다르더라고요.","en":"I looked much younger and quite different in the photo from how I look now.","chunks":["사진","속","제","모습이","지금보다","훨씬","어려","보이고","다르더라고요."],"connector":"-더라고요","wrongOptions":["사진 속 우리 집이 지금보다 훨씬 작아 보이고 다르더라고요.","사진 속 친구들이 모두 환하게 웃고 서 있더라고요."]}]},{"id":"story-07","title":"Help Before the Presentation","summary":"A rushed presentation goes better than expected thanks to a colleague's help.","sentences":[{"role":"배경","ko":"어제 발표 자료를 너무 급하게 준비해서 실수가 많았어요.","en":"Yesterday I prepared the presentation materials in too much of a hurry, so there were many mistakes.","chunks":["어제","발표","자료를","너무","급하게","준비해서","실수가","많았어요."],"connector":"-아서/어서","wrongOptions":["회의 자료를 너무 늦게 보내서 걱정이 정말 많았어요.","시험 공부를 너무 급하게 해서 모르는 문제가 많았어요."]},{"role":"사건","ko":"다행히 동료가 아침에 자료를 다시 확인해 줬거든요.","en":"Fortunately, a colleague checked the materials again for me in the morning, you see.","chunks":["다행히","동료가","아침에","자료를","다시","확인해","줬거든요."],"connector":"-거든요","wrongOptions":["동료가 아침에 따뜻한 커피를 사다 줬거든요.","상사가 발표 시간을 조금 늦춰 줬거든요."]},{"role":"결과·느낌","ko":"발표 뒤에 상사도 제 노력을 알아봐 주시더라고요.","en":"After the presentation, my boss seemed to recognize my effort, too.","chunks":["발표","뒤에","상사도","제","노력을","알아봐","주시더라고요."],"connector":"-더라고요","wrongOptions":["동료들도 발표를 끝까지 잘 들었다고 하더라고요.","상사도 자료가 생각보다 정말 깔끔하다고 하시더라고요."]}]},{"id":"story-08","title":"A Quiet Seaside Village","summary":"A train trip leads to a quiet seaside village and a refreshing walk.","sentences":[{"role":"배경","ko":"주말에 기차를 타고 가다가 작은 바닷가 마을에서 내렸어요.","en":"On the weekend, while riding the train, I got off at a small seaside village.","chunks":["주말에","기차를","타고","가다가","작은","바닷가","마을에서","내렸어요."],"connector":"-다가","wrongOptions":["주말에 버스를 타고 가다가 작은 시장에서 내렸어요.","아침에 자전거를 타고 가다가 강가에서 잠깐 쉬었어요."]},{"role":"사건","ko":"오후에 마을에 도착했는데 관광객이 거의 없었고 거리가 조용했어요.","en":"When I arrived in the village in the afternoon, there were almost no tourists and the streets were quiet.","chunks":["오후에","마을에","도착했는데","관광객이","거의","없었고","거리가","조용했어요."],"connector":"-는데","wrongOptions":["오후에 마을에 도착했는데 식당이 이미 모두 문을 닫았어요.","오후에 바다에 도착했는데 사람들이 아주 많았고 해변이 시끄러웠어요."]},{"role":"결과·느낌","ko":"바닷바람이 시원해서 해변을 따라 한참 동안 천천히 걸었어요.","en":"The sea breeze was refreshing, so I walked slowly along the beach for a long time.","chunks":["바닷바람이","시원해서","해변을","따라","한참","동안","천천히","걸었어요."],"connector":"-아서/어서","wrongOptions":["날씨가 따뜻해서 바닷가 벤치에 앉아 한참 쉬었어요.","배가 고파서 작은 식당에서 따뜻한 밥을 먹었어요."]}]},{"id":"story-09","title":"The Last Copy of a Book","summary":"A trip to the library for the last copy of a book nearly goes wrong on the bus.","sentences":[{"role":"배경","ko":"찾던 책이 집 근처 도서관에 한 권밖에 없었거든요.","en":"The library near my house had only one copy of the book I was looking for, you see.","chunks":["찾던","책이","집","근처","도서관에","한","권밖에","없었거든요."],"connector":"-거든요","wrongOptions":["읽던 책을 어제 집 책상 위에 두고 왔거든요.","도서관 문이 곧 닫힐 시간이라 마음이 급했거든요."]},{"role":"사건","ko":"그래서 급히 버스를 타고 가다가 내릴 곳을 놓쳤어요.","en":"So while riding the bus in a hurry, I missed my stop.","chunks":["그래서","급히","버스를","타고","가다가","내릴","곳을","놓쳤어요."],"connector":"-다가","wrongOptions":["그래서 급히 버스를 타고 가다가 오랜 친구를 만났어요.","그래서 지하철을 타고 가다가 깜빡 잠이 들었어요."]},{"role":"결과·느낌","ko":"한 정거장 더 갔는데 다행히 책이 아직 남아 있었어요.","en":"I went one stop further, but fortunately the book was still there.","chunks":["한","정거장","더","갔는데","다행히","책이","아직","남아","있었어요."],"connector":"-는데","wrongOptions":["도서관에 겨우 도착했는데 찾던 책이 이미 없었어요.","한 정거장 더 갔는데 갑자기 비가 오기 시작했어요."]}]},{"id":"story-10","title":"The Cat by the Door","summary":"A small cat outside the house warms up to the narrator after being offered food.","sentences":[{"role":"배경","ko":"어제 저녁에 집 앞에 작은 고양이가 앉아 있더라고요.","en":"Yesterday evening there was a small cat sitting in front of my house.","chunks":["어제","저녁에","집","앞에","작은","고양이가","앉아","있더라고요."],"connector":"-더라고요","wrongOptions":["공원 벤치에 작은 강아지가 조용히 앉아 있더라고요.","집 앞에 낯선 자전거가 벽 옆에 세워져 있더라고요."]},{"role":"사건","ko":"배가 고파 보여서 그릇에 사료를 조금 담아 줬어요.","en":"It looked hungry, so I put a little cat food in a bowl for it.","chunks":["배가","고파","보여서","그릇에","사료를","조금","담아","줬어요."],"connector":"-아서/어서","wrongOptions":["목이 말라 보여서 그릇에 물을 조금 담아 줬어요.","날씨가 추워 보여서 작은 담요를 덮어 줬어요."]},{"role":"결과·느낌","ko":"고양이가 천천히 먹다가 갑자기 제 손에 머리를 비볐어요.","en":"While eating slowly, the cat suddenly rubbed its head against my hand.","chunks":["고양이가","천천히","먹다가","갑자기","제","손에","머리를","비볐어요."],"connector":"-다가","wrongOptions":["고양이가 천천히 먹다가 갑자기 어디론가 빠르게 도망갔어요.","고양이가 그릇 옆에서 자다가 갑자기 눈을 떴어요."]}]},{"id":"story-11","title":"The Morning of the Exam","summary":"After a sleepless night of studying, the narrator struggles during the exam but does not give up.","sentences":[{"role":"배경","ko":"시험 전날 밤늦게까지 공부했는데 잠을 거의 못 잤어요.","en":"I studied late the night before the exam and hardly slept.","chunks":["시험","전날","밤늦게까지","공부했는데","잠을","거의","못","잤어요."],"connector":"-는데","wrongOptions":["시험 전날 일찍 잤는데 아침에 너무 늦게 일어났어요.","수업 시간에 열심히 들었는데 내용이 생각보다 어려웠어요."]},{"role":"사건","ko":"아침에 시험을 보다가 잠깐 답을 쓰는 것을 멈췄어요.","en":"In the morning, while taking the exam, I stopped writing my answers for a moment.","chunks":["아침에","시험을","보다가","잠깐","답을","쓰는","것을","멈췄어요."],"connector":"-다가","wrongOptions":["아침에 시험을 보다가 실수로 연필을 바닥에 떨어뜨렸어요.","문제를 천천히 읽다가 남은 시간을 조용히 확인했어요."]},{"role":"결과·느낌","ko":"그래도 마지막 문제까지 끝까지 포기하지 않았거든요.","en":"Still, I did not give up on the last question until the very end, you see.","chunks":["그래도","마지막","문제까지","끝까지","포기하지","않았거든요."],"connector":"-거든요","wrongOptions":["그래도 어려운 문제를 모두 끝까지 풀었거든요.","사실 시험 문제가 생각보다 훨씬 쉬웠거든요."]}]},{"id":"story-12","title":"A Call to Grandmother","summary":"A phone call with grandmother brings news of her garden and excitement for an upcoming visit.","sentences":[{"role":"배경","ko":"어제 할머니 목소리가 듣고 싶어서 저녁에 전화를 걸었어요.","en":"Yesterday I wanted to hear my grandmother's voice, so I called her in the evening.","chunks":["어제","할머니","목소리가","듣고","싶어서","저녁에","전화를","걸었어요."],"connector":"-아서/어서","wrongOptions":["어제 친구 목소리가 듣고 싶어서 저녁에 전화를 걸었어요.","할머니께 드릴 선물을 사서 주말에 집으로 갔어요."]},{"role":"사건","ko":"할머니께서 요즘 정원에서 채소를 기르고 계신다고 하시더라고요.","en":"She told me she has been growing vegetables in her garden lately.","chunks":["할머니께서","요즘","정원에서","채소를","기르고","계신다고","하시더라고요."],"connector":"-더라고요","wrongOptions":["할머니께서 요즘 매일 아침 산책을 하신다고 하시더라고요.","할머니께서 요즘 새 요리를 배우고 계신다고 하시더라고요."]},{"role":"결과·느낌","ko":"다음 달에 할머니 댁에 가기로 했는데 벌써 기대돼요.","en":"I am visiting my grandmother's house next month, and I am already looking forward to it.","chunks":["다음","달에","할머니","댁에","가기로","했는데","벌써","기대돼요."],"connector":"-는데","wrongOptions":["다음 달에 가족과 여행을 가기로 했는데 벌써 기대돼요.","다음 주에 오랜 친구를 만나기로 했는데 벌써 기대돼요."]}]},{"id":"b1story_01","title":"A Rainy Morning","level":"B1","sentences":[{"role":"배경","ko":"아침에 비가 많이 오기 때문에 평소보다 일찍 집에서 나왔어요.","en":"Because it was raining a lot in the morning, I left home earlier than usual.","chunks":["아침에","비가","많이","오기","때문에","평소보다","일찍","집에서","나왔어요."],"connector":"-기 때문에","spoken":"","wrongOptions":["주말에 길이 많이 막히기 때문에 약속 시간보다 일찍 출발했어요.","감기에 걸렸기 때문에 오늘은 집에서 푹 쉬기로 했어요."]},{"role":"사건","ko":"버스가 늦을 것 같아서 지하철역까지 빠르게 걸어갔어요.","en":"I thought the bus would be late, so I walked quickly to the subway station.","chunks":["버스가","늦을","것","같아서","지하철역까지","빠르게","걸어갔어요."],"connector":"-(으)ㄹ 것 같아서","spoken":"","wrongOptions":["비가 더 올 것 같아서 편의점에서 우산을 하나 샀어요.","길이 많이 막힐 것 같아서 회사에 조금 늦겠다고 했어요."]},{"role":"결과·느낌","ko":"다행히 약속 시간에 늦지 않았지만 신발이 다 젖었어요.","en":"Fortunately I was not late for the appointment, but my shoes got completely wet.","chunks":["다행히","약속","시간에","늦지","않았지만","신발이","다","젖었어요."],"connector":"-지만","spoken":"","wrongOptions":["다행히 비는 금방 그쳤지만 바람이 계속 강하게 불었어요.","약속 장소에는 일찍 도착했지만 친구가 아직 안 왔어요."]}]},{"id":"b1story_02","title":"Cooking for a Friend","level":"B1","sentences":[{"role":"배경","ko":"친구가 저녁에 우리 집에 오기로 해서 음식을 준비해야 했어요.","en":"My friend was coming to my place in the evening, so I had to prepare food.","chunks":["친구가","저녁에","우리","집에","오기로","해서","음식을","준비해야","했어요."],"connector":"-기로 해서","spoken":"","wrongOptions":["동생이 주말에 우리 집에 오기로 해서 방을 미리 청소해 뒀어요.","부모님이 내일 우리 집에 오시기로 해서 집을 깨끗이 치웠어요."]},{"role":"사건","ko":"김치찌개를 끓이다가 간을 보니 조금 싱거웠어요.","en":"While making kimchi stew, I tasted it and it was a little bland.","chunks":["김치찌개를","끓이다가","간을","보니","조금","싱거웠어요."],"connector":"-다가","spoken":"","wrongOptions":["국을 끓이다가 전화가 와서 잠깐 자리를 비웠어요.","샐러드를 만들다가 소스가 부족한 걸 알게 됐어요."]},{"role":"결과·느낌","ko":"소금을 조금 넣었더니 간이 딱 맞아서 안심했어요.","en":"When I added a little salt, the seasoning was just right, so I felt relieved.","chunks":["소금을","조금","넣었더니","간이","딱","맞아서","안심했어요."],"connector":"-더니","spoken":"","wrongOptions":["설탕을 조금 넣었더니 맛이 훨씬 부드러워졌어요.","물을 조금 더 넣었더니 국물이 덜 짜게 됐어요."]}]},{"id":"b1story_03","title":"The Broken Phone","level":"B1","sentences":[{"role":"배경","ko":"지하철에서 내릴 때 휴대폰을 떨어뜨려서 화면이 깨졌어요.","en":"When I got off the subway, I dropped my phone and the screen cracked.","chunks":["지하철에서","내릴","때","휴대폰을","떨어뜨려서","화면이","깨졌어요."],"connector":"-(으)ㄹ 때","spoken":"","wrongOptions":["버스에서 내릴 때 가방을 자리에 두고 내릴 뻔했어요.","계단을 내려갈 때 발을 헛디뎌서 넘어질 뻔했어요."]},{"role":"사건","ko":"수리점에 갔는데 수리비가 비싸면 새것을 사려고 했어요.","en":"I went to a repair shop, planning to buy a new one if the repair was expensive.","chunks":["수리점에","갔는데","수리비가","비싸면","새것을","사려고","했어요."],"connector":"-(으)면","spoken":"","wrongOptions":["백화점에 갔는데 마음에 드는 옷이 있으면 사려고 했어요.","서점에 들렀는데 재미있는 소설이 있으면 한 권 사려고 했어요."]},{"role":"결과·느낌","ko":"생각보다 싸게 고칠 수 있어서 정말 다행이었어요.","en":"I was able to get it fixed more cheaply than I expected, which was a real relief.","chunks":["생각보다","싸게","고칠","수","있어서","정말","다행이었어요."],"connector":"-(으)ㄹ 수 있어서","spoken":"","wrongOptions":["예약 없이 바로 들어갈 수 있어서 정말 편했어요.","친구가 집까지 태워 줄 수 있어서 정말 고마웠어요."]}]},{"id":"b1story_04","title":"A New Cafe","level":"B1","sentences":[{"role":"배경","ko":"회사 근처에 새 카페가 생겼는데 분위기가 조용해 보였어요.","en":"A new cafe opened near my office, and the atmosphere looked quiet.","chunks":["회사","근처에","새","카페가","생겼는데","분위기가","조용해","보였어요."],"connector":"-아/어 보이다","spoken":"","wrongOptions":["동네에 새 빵집이 생겼는데 빵이 정말 맛있어 보였어요.","역 앞에 새 식당이 생겼는데 메뉴가 다양해 보였어요."]},{"role":"사건","ko":"사람이 많아도 앉을 자리가 있을 것 같아서 들어가 봤어요.","en":"Even if it was crowded, I thought there would be a seat, so I went in.","chunks":["사람이","많아도","앉을","자리가","있을","것","같아서","들어가","봤어요."],"connector":"-아/어도","spoken":"","wrongOptions":["가격이 조금 비싸도 맛있을 것 같아서 주문해 봤어요.","시간이 조금 걸려도 괜찮을 것 같아서 기다려 봤어요."]},{"role":"결과·느낌","ko":"커피가 맛있었지만 가격이 비싸기 때문에 자주 가기는 어려울 것 같아요.","en":"The coffee was good, but because it is expensive, I probably cannot go often.","chunks":["커피가","맛있었지만","가격이","비싸기","때문에","자주","가기는","어려울","것","같아요."],"connector":"-기 때문에","spoken":"","wrongOptions":["음식은 맛있었지만 양이 적기 때문에 배가 금방 고팠어요.","영화는 재미있었지만 시간이 길기 때문에 조금 피곤했어요."]}]},{"id":"b1story_05","title":"Learning to Swim","level":"B1","sentences":[{"role":"배경","ko":"수영을 배우고 싶었지만 물이 무서워서 계속 미뤘어요.","en":"I wanted to learn to swim, but I kept putting it off because I was afraid of the water.","chunks":["수영을","배우고","싶었지만","물이","무서워서","계속","미뤘어요."],"connector":"-지만","spoken":"","wrongOptions":["운전을 배우고 싶었지만 시간이 없어서 계속 미뤘어요.","기타를 배우고 싶었지만 손가락이 아파서 그만뒀어요."]},{"role":"사건","ko":"친구가 같이 가 주면 용기가 날 것 같아서 수영 강습을 신청했어요.","en":"I thought I would feel braver if my friend came with me, so I signed up for swimming lessons.","chunks":["친구가","같이","가","주면","용기가","날","것","같아서","수영","강습을","신청했어요."],"connector":"-(으)면","spoken":"","wrongOptions":["선생님이 천천히 가르쳐 주면 금방 배울 것 같았어요.","친구가 옆에 있어 주면 덜 무서울 것 같아서 안심했어요."]},{"role":"결과·느낌","ko":"처음에는 힘들어도 연습하다 보니 조금씩 익숙해졌어요.","en":"Even though it was hard at first, as I kept practicing I gradually got used to it.","chunks":["처음에는","힘들어도","연습하다","보니","조금씩","익숙해졌어요."],"connector":"-아/어도","spoken":"","wrongOptions":["처음에는 어려워도 매일 연습하니 조금씩 나아졌어요.","처음에는 어색해도 자주 말하다 보니 익숙해졌어요."]}]},{"id":"b1story_06","title":"Working Late","level":"B1","sentences":[{"role":"배경","ko":"내일 발표 자료를 오늘 끝내야 해서 늦게까지 회사에 있었어요.","en":"I had to finish tomorrow's presentation materials today, so I stayed at the office late.","chunks":["내일","발표","자료를","오늘","끝내야","해서","늦게까지","회사에","있었어요."],"connector":"-아/어야 해서","spoken":"","wrongOptions":["내일 아침 일찍 출발해야 해서 오늘은 일찍 잠자리에 들었어요.","주말에 이사를 해야 해서 미리 짐을 싸기 시작했어요."]},{"role":"사건","ko":"피곤해 보였는지 동료가 커피를 사다 줬어요.","en":"I must have looked tired, because a coworker bought me a coffee.","chunks":["피곤해","보였는지","동료가","커피를","사다","줬어요."],"connector":"-아/어 보이다","spoken":"","wrongOptions":["배고파 보였는지 친구가 빵을 하나 건네줬어요.","추워 보였는지 동생이 담요를 가져다줬어요."]},{"role":"결과·느낌","ko":"덕분에 발표를 잘할 수 있어서 마음이 놓였어요.","en":"Thanks to that, I was able to give the presentation well, and I felt relieved.","chunks":["덕분에","발표를","잘할","수","있어서","마음이","놓였어요."],"connector":"-(으)ㄹ 수 있어서","spoken":"","wrongOptions":["덕분에 일을 빨리 끝낼 수 있어서 일찍 퇴근했어요.","덕분에 자료를 제때 보낼 수 있어서 안심했어요."]}]},{"id":"b1story_07","title":"Hiking on Sunday","level":"B1","sentences":[{"role":"배경","ko":"산에 오를 때 신을 신발이 없어서 새 운동화를 샀어요.","en":"I did not have shoes to wear for hiking, so I bought new sneakers.","chunks":["산에","오를","때","신을","신발이","없어서","새","운동화를","샀어요."],"connector":"-(으)ㄹ 때","spoken":"","wrongOptions":["비가 올 때 쓸 우산이 없어서 편의점에서 하나 샀어요.","여행을 갈 때 입을 옷이 없어서 쇼핑을 하러 갔어요."]},{"role":"사건","ko":"산을 오르다가 길이 미끄러워서 천천히 걸었어요.","en":"While climbing the mountain, the path was slippery, so I walked slowly.","chunks":["산을","오르다가","길이","미끄러워서","천천히","걸었어요."],"connector":"-다가","spoken":"","wrongOptions":["계단을 오르다가 숨이 차서 잠깐 쉬었어요.","산길을 걷다가 예쁜 꽃을 보고 사진을 찍었어요."]},{"role":"결과·느낌","ko":"정상에서 본 풍경이 너무 예뻐서 사진도 많이 찍었어요.","en":"The view from the top was so beautiful that I took lots of photos too.","chunks":["정상에서","본","풍경이","너무","예뻐서","사진도","많이","찍었어요."],"connector":"-아서/어서","spoken":"","wrongOptions":["바닷가에서 본 노을이 너무 예뻐서 한참 바라봤어요.","공원에 핀 꽃이 너무 예뻐서 사진을 여러 장 찍었어요."]}]},{"id":"b1story_08","title":"A Gift for Mom","level":"B1","sentences":[{"role":"배경","ko":"엄마 생신이 다음 주인데 어떤 선물을 사야 할지 고민했어요.","en":"My mom's birthday is next week, and I wondered what gift I should buy.","chunks":["엄마","생신이","다음","주인데","어떤","선물을","사야","할지","고민했어요."],"connector":"-는데","spoken":"","wrongOptions":["친구 결혼식이 다음 달인데 어떤 옷을 입어야 할지 고민했어요.","동생 졸업식이 이번 주말인데 어떤 꽃을 사야 할지 고민했어요."]},{"role":"사건","ko":"꽃을 좋아하실 것 같아서 작은 화분을 골랐어요.","en":"I thought she would like flowers, so I chose a small potted plant.","chunks":["꽃을","좋아하실","것","같아서","작은","화분을","골랐어요."],"connector":"-(으)ㄹ 것 같아서","spoken":"","wrongOptions":["책을 좋아하실 것 같아서 소설책을 한 권 골랐어요.","차를 좋아하실 것 같아서 예쁜 찻잔을 하나 골랐어요."]},{"role":"결과·느낌","ko":"엄마가 정말 기뻐하셔서 저도 마음이 따뜻해졌어요.","en":"My mom was really happy, so my heart felt warm too.","chunks":["엄마가","정말","기뻐하셔서","저도","마음이","따뜻해졌어요."],"connector":"-아서/어서","spoken":"","wrongOptions":["동생이 정말 좋아해서 저도 기분이 좋아졌어요.","친구가 깜짝 놀라서 저도 같이 웃음이 났어요."]}]}];
const STORY_AUDIO={};
const NOTES={
 "-는데":"-는데 sets the background, then the next part adds what happened or contrasts with it.",
 "-아서/어서":"-아서/어서 gives the reason or the way: because / by doing. No past-tense ending before it, and no command after it.",
 "-다가":"-다가: while doing one thing, something else happens. Same person does both actions.",
 "-거든요":"-거든요 explains a reason the listener does not know yet. It ends its own sentence.",
 "-더라고요":"-더라고요: I saw / heard it myself in the past, and I am telling you now."
};
const esc=s=>String(s==null?"":s).replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let queue=[],qi=0,mode="pick",step=0,score=0,answered=false,placed=[],started=false,audioEl=null,endAwarded=false;
function b1Open(){return !!(window.__ksbB1&&window.__ksbB1.status().unlocked)}
function allStories(){const custom=window.__ksbCustomStories?window.__ksbCustomStories():[];
 return STORIES.concat(custom).filter(st=>b1Open()||st.level==="A2")}
function lockedStoryCount(){const custom=window.__ksbCustomStories?window.__ksbCustomStories():[];
 return b1Open()?0:STORIES.concat(custom).filter(st=>st.level!=="A2").length}
function rebuildQueue(){queue=sh(allStories().map((_,i)=>i));qi=0}
rebuildQueue();
function dispHTML(ko,spoken){const txt=window.__ksbSpokenOn&&window.__ksbSpokenOn()?(spoken||(window.__ksbSpokenText?window.__ksbSpokenText(ko):ko)):ko;return window.__ksbSplitHTML?window.__ksbSplitHTML(txt):esc(txt)}
const box=()=>document.getElementById("storyBox");
const story=()=>allStories()[queue[qi%queue.length]];
function rolesHTML(allDone){
 return `<div class="story-roles" aria-label="Story parts">${story().sentences.map((x,i)=>`<span class="story-role${!allDone&&i===step?" on":(allDone||i<step)?" story-done":""}">${(allDone||i<step)?"✓ ":""}${i+1}. ${esc(x.role)}</span>`).join('<span aria-hidden="true">→</span>')}</div>`;
}
function headHTML(){
 const st=story();
 return `<p class="asg-meta"><span>Story ${(qi%queue.length)+1}/${allStories().length} · ${esc(st.title)}${st.level?" · "+esc(st.level):""}${st.custom?" · custom":""}</span><span>Score ${score}/3</span></p>
 <div class="pbar" style="margin:8px 0"><span class="seg" role="group" aria-label="Story Chain mode">
 <button type="button" data-story-mode="pick" aria-pressed="${mode==="pick"}">Pick</button>
 <button type="button" data-story-mode="build" aria-pressed="${mode==="build"}">Build</button></span>
 <button class="btn sm" type="button" data-split-toggle aria-pressed="${window.__ksbSplitOn?window.__ksbSplitOn():true}">Split clauses</button> <button class="btn sm" type="button" data-spoken-toggle aria-pressed="${window.__ksbSpokenOn?window.__ksbSpokenOn():false}">Spoken</button></div>
 ${rolesHTML()}
 ${step>0?`<div class="story-chat">${st.sentences.slice(0,step).map((x,i)=>`<div class="story-bubble" lang="ko" data-split-src="${esc(x.ko)}" data-spoken-src="${esc(x.spoken||"")}"><span class="story-step">${i+1}. ${["배경","사건","결과"][i]||esc(x.role)}</span>${dispHTML(x.ko,x.spoken)}</div>`).join("")}</div>`:""}`;
}
function render(){
 const b=box();if(!b)return;
 if(!allStories().length){
  const st2=window.__ksbB1?window.__ksbB1.status():null;
  b.innerHTML=`<div class="game-scene" style="text-align:center"><span class="eyebrow">🔒 B1 content</span>
  <p><b>Story Chain</b> unlocks when B1 content is unlocked — ready to start B1.</p>
  <p class="hint">${st2?st2.remainingText:""}</p></div>`;return;
 }
 const st=story(),it=st.sentences[step];answered=false;placed=[];endAwarded=false;
 let h=headHTML()+`<p class="asg-q">${esc(it.en)}</p><p class="asg-credit">Connector: <b lang="ko">${esc(it.connector)}</b> · ${esc(it.role)}</p>`;
 if(mode==="pick"){
  const opts=sh([it.ko,...it.wrongOptions]);
  h+=`<div class="asg-opts" role="group" aria-label="Answer choices">${opts.map(o=>`<button class="asg-opt" type="button" lang="ko" data-story-opt="${esc(o)}" data-split-src="${esc(o)}">${dispHTML(o,o===it.ko?it.spoken:null)}</button>`).join("")}</div>`;
 }else{
  const chips=sh(it.chunks.map((t,ci)=>({t,ci})));
  h+=`<p class="asg-credit">Build it — tap the chunks in order. Tap the sentence to take the last chunk back.</p>
  <div class="asg-build-out" id="storyOut" lang="ko" aria-live="polite"></div>
  <div class="asg-chips">${chips.map(c=>`<button class="asg-chip" type="button" lang="ko" data-story-chip="${c.ci}">${esc(c.t)}</button>`).join("")}</div>
  <div class="asg-actions"><button class="btn primary" id="storyCheck" type="button" disabled>Check</button><button class="btn ghost" id="storyClear" type="button">Clear</button></div>`;
 }
 b.innerHTML=h+`<div id="storyFb"></div>`;
 wire();
}
function wire(){
 const b=box();
 b.querySelectorAll("[data-story-mode]").forEach(btn=>btn.onclick=()=>{if(mode!==btn.dataset.storyMode){mode=btn.dataset.storyMode;step=0;score=0;render()}});
 b.querySelectorAll("[data-story-opt]").forEach(btn=>btn.onclick=()=>finish(btn.dataset.storyOpt===story().sentences[step].ko,btn.dataset.storyOpt,btn));
 const it=story().sentences[step];
 const paint=()=>{
  const out=b.querySelector("#storyOut");if(!out)return;
  const txt=placed.map(ci=>it.chunks[ci]).join(" ");out.dataset.splitSrc=txt;out.innerHTML=dispHTML(txt,null);
  b.querySelectorAll("[data-story-chip]").forEach(c=>c.disabled=placed.includes(+c.dataset.storyChip));
  const chk=b.querySelector("#storyCheck");if(chk)chk.disabled=placed.length!==it.chunks.length;
 };
 b.querySelectorAll("[data-story-chip]").forEach(c=>c.onclick=()=>{placed.push(+c.dataset.storyChip);paint()});
 const out=b.querySelector("#storyOut");if(out)out.onclick=()=>{placed.pop();paint()};
 const clr=b.querySelector("#storyClear");if(clr)clr.onclick=()=>{placed=[];paint()};
 const chk=b.querySelector("#storyCheck");if(chk)chk.onclick=()=>finish(placed.every((ci,pi)=>ci===pi),placed.map(ci=>it.chunks[ci]).join(" "),null);
}
function finish(ok,wrongText,btn){
 if(answered)return;answered=true;
 const st=story(),it=st.sentences[step];if(ok)score++;
 const b=box();
 b.querySelectorAll("button").forEach(x=>{if(!x.dataset.storyMode&&x.dataset.splitToggle===undefined&&x.dataset.spokenToggle===undefined)x.disabled=true});
 if(btn)btn.classList.add(ok?"right":"wrong");
 try{window.__ksbApp.awardXP(ok?8:2,null,{mode:"story",kind:mode==="build"?"production":"recognition",feat:"grammar:story:"+it.connector,correct:ok})}catch(e){}
 try{window.logMiss({type:"story",feat:"grammar:story:"+it.connector,ko:it.ko,en:it.en,wrong:ok?"":wrongText,note:NOTES[it.connector]||""},ok)}catch(e){}
 const last=step===2;
 b.querySelector("#storyFb").innerHTML=`<div class="asg-fb ${ok?"good":"bad"}"><b>${ok?"맞아요 — correct.":"Not quite."}</b>
  ${ok?"":`<div lang="ko" data-split-src="${esc(it.ko)}" data-spoken-src="${esc(it.spoken||"")}">${dispHTML(it.ko,it.spoken)}</div>`}<div>${esc(NOTES[it.connector]||"")}</div></div>
  <div class="asg-actions"><button class="btn primary" id="storyNext" type="button">${last?"See the full story":"Next sentence"}</button></div>`;
 b.querySelector("#storyNext").onclick=()=>{if(last)renderEnd();else{step++;render()}};
 if(window.announce)announce(ok?"Correct.":"Not quite. "+it.ko);
 b.querySelector("#storyNext").focus({preventScroll:true});
}
function renderEnd(){
 const b=box(),st=story();
 const fullKo=st.sentences.map(x=>x.ko).join(" ");
 const fullEn=st.sentences.map(x=>x.en).join(" ");
 b.innerHTML=`<p class="asg-meta"><span>${esc(st.title)}</span><span>Score ${score}/3</span></p>
 <div class="pbar" style="margin:8px 0"><span class="seg" role="group" aria-label="Story Chain mode">
 <button type="button" data-story-mode="pick" aria-pressed="${mode==="pick"}">Pick</button>
 <button type="button" data-story-mode="build" aria-pressed="${mode==="build"}">Build</button></span>
 <button class="btn sm" type="button" data-split-toggle aria-pressed="${window.__ksbSplitOn?window.__ksbSplitOn():true}">Split clauses</button> <button class="btn sm" type="button" data-spoken-toggle aria-pressed="${window.__ksbSpokenOn?window.__ksbSpokenOn():false}">Spoken</button></div>
 ${rolesHTML(true)}
 <div class="qcard" style="margin:8px 0"><div class="story-chat story-full">${st.sentences.map((x,i)=>`<div class="story-bubble story-reveal" lang="ko" data-split-src="${esc(x.ko)}" data-spoken-src="${esc(x.spoken||"")}" style="animation-delay:${i*120}ms"><span class="story-step">${i+1}. ${["배경","사건","결과"][i]||esc(x.role)}</span>${dispHTML(x.ko,x.spoken)}<small>${esc(x.en)}</small></div>`).join("")}</div>
 <div class="asg-actions">
  <button class="btn primary" id="storyListen" type="button">▶ Listen to the story</button>
  <button class="btn" id="storySave" type="button">Save story</button>
  <button class="btn" id="storyAgain" type="button">Again</button>
  <button class="btn" id="storyNew" type="button">Next story</button>
 </div></div>`;
 if(!endAwarded){endAwarded=true;try{window.__ksbApp.awardXP(10,null,{mode:"story",kind:"completion",round:true,correct:score===3})}catch(e){}}
 if(window.autoSnap)try{autoSnap("After Story Chain · "+st.title)}catch(e){}
 b.querySelector("#storyListen").onclick=()=>{
  const b64=st.custom?null:STORY_AUDIO[st.id];
  if(!b64){if(window.KoreanAudio)window.KoreanAudio.playText(fullKo,.9,{onMissing:()=>{if(window.toast)toast("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice.")},onError:()=>{if(window.toast)toast("Audio couldn't play here")}});else if(window.toast)toast("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice.");return}
  try{
   if(audioEl){audioEl.pause()}
   audioEl=new Audio(""+b64);
   const g=window.__ksbAudioSpeed?window.__ksbAudioSpeed():1;
   audioEl.playbackRate=g;audioEl.preservesPitch=true;
   const p=audioEl.play();if(p&&p.catch)p.catch(()=>{if(window.toast)toast("Audio couldn't play here — tap Listen again")});
  }catch(e){if(window.toast)toast("Audio couldn't play here")}
 };
 b.querySelector("#storySave").onclick=e=>{if(window.__ksbSavePhrase)window.__ksbSavePhrase(fullKo,fullEn,"Story Chain");e.currentTarget.textContent="Saved ✓";e.currentTarget.disabled=true};
 b.querySelectorAll("[data-story-mode]").forEach(btn=>btn.onclick=()=>{mode=btn.dataset.storyMode;step=0;score=0;render()});
 b.querySelector("#storyAgain").onclick=()=>{step=0;score=0;render()};
 b.querySelector("#storyNew").onclick=()=>{qi++;if(qi%queue.length===0)queue=sh(queue);step=0;score=0;render()};
}
window.__ksbStoryStart=function(){if(!started){started=true;render()}};
window.__ksbStoryRefresh=()=>{document.querySelectorAll("#storyBox [data-split-src]").forEach(el=>{const small=el.querySelector("small");const smallHTML=small?small.outerHTML:"";el.innerHTML=dispHTML(el.dataset.splitSrc,el.dataset.spokenSrc||null)+smallHTML})};
window.__ksbStoryReload=()=>{rebuildQueue();step=0;score=0;if(started)render()};
window.__ksbStory={stories:STORIES,render:()=>{started=true;render()},end:renderEnd,get state(){return{qi,step,score,mode,started}}};
document.addEventListener("click",e=>{
 const t=e.target.closest&&e.target.closest("[data-tab]");
 if(t&&t.dataset.tab==="story")window.__ksbStoryStart();
});
})();


/* ===== Custom Content Packs: import storyChains + b2NuanceExamples =====
   Stored separately from personal backup in localStorage
   customStoryChains / customNuanceExamples. Not included in backup download. */
(function(){
"use strict";
const SKEY="customStoryChains",NKEY="customNuanceExamples";
const esc=s=>String(s==null?"":s).replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const str=(v,max)=>typeof v==="string"&&v.trim()&&v.length<=(max||500)?v.trim():null;
function load(key){try{const v=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(v)?v:[]}catch(e){return[]}}
function save(key,v){localStorage.setItem(key,JSON.stringify(v))}
const ROLES=["배경","사건","결과·느낌"];
function normStory(raw){
 if(!raw||typeof raw!=="object")return null;
 const id=str(raw.id,80),title=str(raw.title,160);
 const lines=Array.isArray(raw.lines)?raw.lines:Array.isArray(raw.sentences)?raw.sentences:null;
 if(!id||!title||!lines||lines.length!==3)return null;
 const sentences=[];
 for(let i=0;i<3;i++){
  const l=lines[i]||{};
  const ko=str(l.korean||l.ko,300),en=str(l.english||l.en,400);
  if(!ko||!en)return null;
  let chunks=Array.isArray(l.tiles)?l.tiles:Array.isArray(l.chunks)?l.chunks:ko.split(/\s+/);
  chunks=chunks.filter(c=>typeof c==="string"&&c.trim()).map(c=>c.trim());
  if(!chunks.length||chunks.join(" ")!==ko)chunks=ko.split(/\s+/);
  const conn=str(l.hinge||l.connector,60)||"";
  const wrong=Array.isArray(l.wrongOptions)?l.wrongOptions.filter(w=>typeof w==="string"&&w.trim()&&w.trim()!==ko).map(w=>{w=w.trim();return w.length>=ko.length/2||!conn||!ko.includes(conn)?w:ko.replace(conn,w)}).filter(w=>w!==ko).slice(0,2):[];
  sentences.push({role:ROLES[i],ko,en,chunks,connector:conn,spoken:str(l.spoken,300)||"",wrongOptions:wrong});
 }
 return{id,title,summary:str(raw.summary,300)||"",level:str(raw.level,20)||"",custom:true,sentences};
}
function normNuance(raw){
 if(!raw||typeof raw!=="object")return null;
 const id=str(raw.id,80),ko=str(raw.korean||raw.ko,400),en=str(raw.english||raw.en,400),target=str(raw.target,120);
 if(!id||!ko||!en||!target||!ko.includes(target))return null;
 let dist=Array.isArray(raw.distractors)?raw.distractors:Array.isArray(raw.options)?raw.options.filter(o=>o!==target):[];
 dist=[...new Set(dist.filter(d=>typeof d==="string"&&d.trim()&&d.trim()!==target).map(d=>d.trim()))].slice(0,3);
 if(dist.length<3)return null;
  return{id,ko,en,target,distractors:dist,spoken:str(raw.spoken,400)||"",category:str(raw.category,120)||"B2 Nuance",contrastNote:str(raw.contrastNote,500)||""};
}
function withWrongOptions(stories){
 /* custom stories without wrongOptions: borrow same-role lines from other custom stories */
 stories.forEach(st=>st.sentences.forEach((sent,i)=>{
  if(sent.wrongOptions.length>=2)return;
  const pool=[];
  stories.forEach(other=>{if(other!==st&&other.sentences[i]&&other.sentences[i].ko!==sent.ko)pool.push(other.sentences[i].ko)});
  for(const cand of pool){if(sent.wrongOptions.length>=2)break;if(!sent.wrongOptions.includes(cand))sent.wrongOptions.push(cand)}
 }));
 return stories;
}
window.__ksbCustomStories=()=>withWrongOptions(load(SKEY).map(normStory).filter(Boolean));
window.__ksbCustomNuance=()=>load(NKEY).map(normNuance).filter(Boolean);
window.__ksbImportPack=function(text){
 if(typeof text!=="string"||text.length>2000000)throw new Error("Pack too large (2 MB max)");
 let data;try{data=JSON.parse(text)}catch(e){throw new Error("Not valid JSON")}
 if(!data||typeof data!=="object"||Array.isArray(data))throw new Error("Pack must be a JSON object");
 const rawStories=Array.isArray(data.storyChains)?data.storyChains.slice(0,200):[];
 const rawNuance=Array.isArray(data.b2NuanceExamples)?data.b2NuanceExamples.slice(0,200):[];
 if(!rawStories.length&&!rawNuance.length)throw new Error("No storyChains or b2NuanceExamples in pack");
 const curS=load(SKEY),curN=load(NKEY);
 const idsS=new Set(curS.map(x=>x&&x.id)),idsN=new Set(curN.map(x=>x&&x.id));
 let addedS=0,addedN=0,skipped=0,invalid=0;
 rawStories.forEach(raw=>{
  const n=normStory(raw);
  if(!n){invalid++;return}
  if(idsS.has(n.id)){skipped++;return}
  idsS.add(n.id);curS.push(raw);addedS++;
 });
 rawNuance.forEach(raw=>{
  const n=normNuance(raw);
  if(!n){invalid++;return}
  if(idsN.has(n.id)){skipped++;return}
  idsN.add(n.id);curN.push(raw);addedN++;
 });
 save(SKEY,curS);save(NKEY,curN);
 if(window.__ksbStoryReload)window.__ksbStoryReload();
 const msg=`Content pack: +${addedS} stories, +${addedN} nuance${skipped?`, ${skipped} duplicates skipped`:""}${invalid?`, ${invalid} invalid skipped`:""}`;
 if(window.toast)toast(msg);
 return{addedS,addedN,skipped,invalid,totalS:curS.length,totalN:curN.length,msg};
};
window.__ksbResetPacks=function(){
 localStorage.removeItem(SKEY);localStorage.removeItem(NKEY);
 if(window.__ksbStoryReload)window.__ksbStoryReload();
 if(window.toast)toast("Custom content packs reset");
};
function counts(){return{s:window.__ksbCustomStories().length,n:window.__ksbCustomNuance().length}}
function injectSettings(){
 const box=document.getElementById("settingsBox");
 if(!box||document.getElementById("packSettings"))return;
 const help=[...box.querySelectorAll(".setgroup")].find(g=>g.querySelector("h2")&&g.querySelector("h2").textContent==="Help");
 const c=counts();
 const sec=document.createElement("div");
 sec.className="card setgroup";sec.id="packSettings";
 sec.innerHTML=`<h2>Custom Content Packs</h2>
  <div class="setrow"><div class="sl"><b>Import a pack</b><small>Story Chain + B2 Nuance examples from a JSON pack file. Stored on this device only, separate from your personal backup — packs are not included in backup downloads. Currently: ${c.s} custom stories · ${c.n} nuance examples.</small></div></div>
  <div class="setrow"><div class="sl"><label for="packFile"><b>Pack file</b></label><small>JSON with storyChains and/or b2NuanceExamples. Duplicates by id are skipped. If both file and paste are given, the file is imported.</small></div>
   <input type="file" id="packFile" accept=".json,application/json"></div>
  <div class="setrow"><div class="sl"><label for="packPaste"><b>Or paste pack JSON</b></label></div></div>
  <textarea id="packPaste" rows="4" style="width:100%" placeholder='{"storyChains":[...],"b2NuanceExamples":[...]}' aria-label="Paste content pack JSON"></textarea>
  <div class="actions" style="margin-top:10px">
   <button class="btn sm primary" id="packImport" type="button" disabled>Import pack</button>
   <button class="btn sm ghost danger" id="packReset" type="button" ${c.s||c.n?"":"disabled"}>Reset Custom Packs</button>
  </div>
  <p class="hint" id="packStatus" aria-live="polite"></p>`;
 if(help)box.insertBefore(sec,help);else box.appendChild(sec);
 const status=sec.querySelector("#packStatus");
 const _pi=sec.querySelector("#packImport"),_pf=sec.querySelector("#packFile"),_pp=sec.querySelector("#packPaste");const _packGate=()=>{_pi.disabled=!((_pf.files&&_pf.files[0])||_pp.value.trim())};_pf.addEventListener("change",_packGate);_pp.addEventListener("input",_packGate);
 const doImport=text=>{
  try{const r=window.__ksbImportPack(text);status.textContent=r.msg+`. Total custom: ${r.totalS} stories · ${r.totalN} nuance.`;const _pr=sec.querySelector("#packReset");if(_pr)_pr.disabled=!(r.totalS||r.totalN)}
  catch(e){status.textContent="Import failed: "+e.message;if(window.toast)toast("Import failed: "+e.message)}
 };
 sec.querySelector("#packImport").onclick=()=>{
  const f=sec.querySelector("#packFile").files[0];
  const paste=sec.querySelector("#packPaste").value.trim();
  if(f){f.text().then(doImport).catch(()=>{status.textContent="Import failed: could not read file"})}
  else if(paste)doImport(paste);
  else status.textContent="Choose a pack file or paste JSON first.";
 };
 sec.querySelector("#packReset").onclick=()=>{
  if(!confirm("Reset custom content packs? Built-in stories and your progress are not affected."))return;
  window.__ksbResetPacks();sec.remove();injectSettings();
 };
}
if((load(SKEY).length||load(NKEY).length)&&window.__ksbStoryReload)window.__ksbStoryReload();
new MutationObserver(()=>injectSettings()).observe(document.body,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",injectSettings);
})();


/* ===== Micro-animations hooks (#5) ===== */
(function(){
"use strict";
const reduced=()=>document.body.classList.contains("reducemotion")||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
function waveHTML(){return '<span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'}
function addWave(btn){
 if(!btn||btn.querySelector(".wave"))return;
 btn.insertAdjacentHTML("beforeend",waveHTML());
 const clear=()=>{const w=btn.querySelector(".wave");if(w)w.remove()};
 const el=window.KoreanAudio&&window.KoreanAudio.element;
 if(el){const onEnd=()=>{clear();el.removeEventListener("ended",onEnd)};el.addEventListener("ended",onEnd)}
 setTimeout(clear,6000);
}
window.__ksbMiniConfetti=function(anchor){
 if(reduced())return;
 const r=anchor?anchor.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/3,width:0};
 const c=document.createElement("div");c.className="mini-confetti";c.setAttribute("aria-hidden","true");
 const colors=["var(--warn)","var(--blue)","var(--ok)","var(--red)"];
 for(let i=0;i<14;i++){
  const p=document.createElement("i");
  p.style.left=(r.left+r.width/2)+"px";p.style.top=r.top+"px";
  p.style.background=colors[i%colors.length];
  p.style.setProperty("--dx",((Math.random()-.5)*220)+"px");
  p.style.setProperty("--dy",((Math.random()-.7)*180)+"px");
  c.appendChild(p);
 }
 document.body.appendChild(c);setTimeout(()=>c.remove(),240);
};
document.addEventListener("click",e=>{
 const t=e.target.closest&&e.target.closest("button");if(!t)return;
 if(t.matches(".tile,.opt,.asg-opt,.asg-chip,.chip,.token")&&!reduced()){
  t.classList.remove("micro-pop");void t.offsetWidth;t.classList.add("micro-pop");
  setTimeout(()=>t.classList.remove("micro-pop"),200);
 }
 if(t.dataset.splitToggle!==undefined&&t.getAttribute("aria-pressed")==="true"){
  document.querySelectorAll(".split-hinge").forEach(h=>{h.classList.remove("pulse");void h.offsetWidth;h.classList.add("pulse")});
 }
 if(t.matches("[data-speak],[data-lplay],#storyListen,.btn.speak"))addWave(t);
},true);
/* mic waveform while listening */
new MutationObserver(()=>{
 document.querySelectorAll('.micbar[data-state="listening"] .micbtn').forEach(addWave);
 document.querySelectorAll('.micbar:not([data-state="listening"]) .micbtn .wave').forEach(w=>w.remove());
}).observe(document.body,{attributes:true,subtree:true,attributeFilter:["data-state"]});
/* story-end mini confetti + hinge pulse on correct feedback */
new MutationObserver(()=>{
 const end=document.querySelector("#storyBox .story-reveal");
 if(end&&!end.dataset.celebrated){end.dataset.celebrated="1";window.__ksbMiniConfetti(end)}
 document.querySelectorAll("#storyFb .asg-fb.good .split-hinge,#drillFb .asg-fb.good .split-hinge").forEach(h=>h.classList.add("pulse"));
}).observe(document.body,{childList:true,subtree:true});
})();


/* ===== A+B+G: light diary with correction, understood-% trend, monthly benchmark =====
   A: Practice > 일기 Diary. Draft first (mic / on-screen keyboard / English-key mapping),
      then offline pattern checks in natural spoken form; optional online correction only
      if the user already saved a 대화 key (text is sent to that provider, disclosed in UI).
      Corrected sentences feed Mistakes and can be saved to Review; a previous corrected
      chunk is offered for reuse. 3x/week suggestion, skippable, no guilt, no catch-up.
   B: Progress > K-drama ladder. Long-form understood % history (seeded from existing
      last scores, then recorded as new long-form results land), Korean-subs -> no-subs.
   G: Home > Monthly benchmark, active only on the 1st of the month; other days Home
      shows the last result + next date, no pressure. Same retell prompt and same
      listening clip every month, side-by-side with last month (ease / % / duration).
      Progress keeps the history table. Recording is playback-only, audio not stored.
   State lives in prog.meta.abg so backups/snapshots carry it; merge unions by id/month. */
(function(){
"use strict";
const app=()=>window.__ksbApp;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $id=id=>document.getElementById(id);
const DAY=864e5;
function state(){
 const m=app().ensureMeta();
 if(!m.abg||typeof m.abg!=="object")m.abg={};
 const s=m.abg;
 if(!Array.isArray(s.diary))s.diary=[];
 if(!Array.isArray(s.skips))s.skips=[];
 if(!Array.isArray(s.understood))s.understood=[];
 if(!Array.isArray(s.benchmarks))s.benchmarks=[];
 if(!Array.isArray(s.enjoy))s.enjoy=[];
 return s;
}
function save(){try{app().saveProg()}catch(e){}}
const todayKey=(t)=>{const d=new Date(t||Date.now());return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const monthKey=(t)=>todayKey(t).slice(0,7);
const fmtDate=t=>new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short"});

/* ---------- A: prompts (A2 patterns, B1 conversation connectors) ---------- */
const PROMPTS=[
 {ko:"오늘 뭐 했어요? 왜 그랬어요?",en:"What did you do today, and why? Try -아서/어서.",chip:"-아서/어서"},
 {ko:"요즘 뭐가 제일 재미있어요?",en:"What is most fun these days? Give a reason with -거든요.",chip:"-거든요"},
 {ko:"어제 무슨 일이 있었어요?",en:"What happened yesterday? Tell it like a story: background, event, feeling.",chip:"-는데"},
 {ko:"주말에 뭐 할 거예요? 누구랑요?",en:"Weekend plans — with whom, and what if it rains? Try -(으)면.",chip:"-(으)면"},
 {ko:"한국 드라마에서 뭐 봤어요? 어땠어요?",en:"What did you watch? How was it? Try -더라고요 for what you noticed.",chip:"-더라고요"},
 {ko:"요즘 한국어가 어때요? 뭐가 어려워요?",en:"How is Korean going? What is hard, but what got easier? Try -지만.",chip:"-지만"},
 {ko:"좋아하는 음식이 뭐예요? 왜요?",en:"Favourite food and why. Compare with 보다 if you can.",chip:"보다"},
 {ko:"오늘 기분이 어때요? 무슨 일이 있었어요?",en:"How do you feel today, and what happened?",chip:"-다가"},
 {ko:"다음에 한국에 가면 뭐 하고 싶어요?",en:"If you go to Korea, what do you want to do? Try -고 싶어요.",chip:"-고 싶어요"},
 {ko:"친구랑 보통 뭐 해요?",en:"What do you usually do with friends? Try -(으)면서 or 같이.",chip:"같이"},
 {ko:"요즘 새로 시작한 게 있어요?",en:"Anything new you started lately? Try -기 시작했어요.",chip:"-기 시작했어요"},
 {ko:"오늘 뭐 먹었어요? 맛있었어요?",en:"What did you eat today? Was it good?",chip:"-아서/어서"}
];
const B1_PROMPTS=[
 {ko:"요즘 한국 드라마를 보는 게 한국어 공부에 도움이 된다고 생각해요? 왜요?",en:"Opinion + reason: does watching K-drama help your Korean? Try -기 때문에.",chip:"-기 때문에"},
 {ko:"한국어를 배우는 게 어렵지만 재미있는 이유는 뭐예요?",en:"Opinion: why is Korean hard but fun? Try -지만.",chip:"-지만"},
 {ko:"주말에 쉬는 게 좋을 것 같아요, 아니면 친구를 만나는 게 좋을 것 같아요?",en:"Choose and give a reason. Try -(으)ㄹ 것 같아요.",chip:"-(으)ㄹ 것 같아요"},
 {ko:"비가 와도 산책하는 게 좋다고 생각해요?",en:"Even if it rains? Opinion with -아/어도.",chip:"-아/어도"},
 {ko:"한국에 살면 뭐가 제일 좋을 것 같아요? 뭐가 어려울 것 같아요?",en:"If you lived in Korea... Try -(으)면.",chip:"-(으)면"},
 {ko:"요즘 뉴스를 보는 게 중요하다고 생각해요? 왜요?",en:"Opinion + reason with -기 때문에.",chip:"-기 때문에"},
 {ko:"혼자 공부하는 게 좋을 것 같아요, 같이 공부하는 게 좋을 것 같아요?",en:"Compare two ways and choose. Try -(으)ㄹ 것 같아요.",chip:"-(으)ㄹ 것 같아요"},
 {ko:"한국 음식을 매일 먹어도 괜찮을 것 같아요?",en:"Even every day? Try -아/어도.",chip:"-아/어도"},
 {ko:"드라마를 자막 없이 보면 뭐가 어려울 것 같아요?",en:"No subtitles: what would be hard? Try -(으)면.",chip:"-(으)면"},
 {ko:"한국어를 잘하려면 뭐가 제일 중요하다고 생각해요?",en:"What matters most to get good at Korean? Give reasons.",chip:"-기 때문에"}
];
function promptDayKey(){
 const d=window.__ksbNow?window.__ksbNow():new Date();
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function promptOfDay(){
 const key=promptDayKey(),s=state();
 const saved=s.promptDay;
 if(saved&&saved.date===key&&saved.ko){
  const all=PROMPTS.concat(B1_PROMPTS),hit=all.find(p=>p.ko===saved.ko);
  if(hit)return hit;
 }
 const kp=key.split("-"),seed=(+kp[0])*372+(+kp[1])*31+(+kp[2]);
 const m=app().ensureMeta();
 const open=(window.__ksbB1&&window.__ksbB1.status().unlocked)||!!m.b1UnlockedAt||!!(m.b1plus&&m.b1plus.entry&&m.b1plus.entry.passed);
 const pool=open?PROMPTS.concat(B1_PROMPTS):PROMPTS.filter(p=>!["-거든요","-는데","-(으)면","-더라고요","-지만","-다가"].includes(p.chip));
 const pick=pool[seed%pool.length];
 s.promptDay={date:key,ko:pick.ko};save();
 return pick;
}
function weekInfo(){
 const now=new Date(),dow=(now.getDay()+6)%7; /* Mon=0 */
 const mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-dow).getTime();
 const s=state(),days=new Set(s.diary.filter(e=>e.at>=mon).map(e=>todayKey(e.at)));
 return{mon,count:days.size,days};
}

/* ---------- A: offline pattern correction (natural spoken form) ----------
   Conservative rules only: spelling, particle allomorphs on known nouns,
   place-particle choice, formal->spoken endings, spoken contractions.
   It never invents content and says so in the UI. */
const NOUNS=["집","학교","카페","식당","공원","회사","시장","도서관","영화","음식","밥","물","커피","책","친구","가족","엄마","아빠","동생","언니","오빠","형","누나","선생님","학생","사람","시간","날씨","음악","노래","드라마","한국어","한국","서울","버스","지하철","택시","자전거","컴퓨터","핸드폰","돈","선물","사진","옷","신발","방","부엌","화장실","병원","약국","가게","편의점","마트","바다","산","강","하늘","비","눈","바람","꽃","나무","강아지","고양이","아침","점심","저녁","밤","오늘","어제","내일","주말","생일","여행","운동","공부","일","게임","축구","수영","요리","청소","쇼핑","산책","이야기","질문","대답","생각","기분","마음","얼굴","목소리","이름","나이","나라","도시","동네","길","다리","문","창문","의자","책상","침대","가방","지갑","열쇠","우산","모자"];
const batchim=ch=>{const c=ch.charCodeAt(0)-0xAC00;return c>=0&&c<11172&&(c%28)!==0};
const SPELL=[["되요","돼요","되요 is always written 돼요."],["됬","됐","됬 is written 됐."],["할께","할게","할게요/할게 is written with 게, not 께."],["몇일","며칠","며칠 is the spelling for “a few days / what date”."],["금새","금세","금세 means “in no time”."],["어의없","어이없","어이없다 is the spelling."],["희안하","희한하","희한하다 is the spelling."],["설레임","설렘","설렘 is the noun form."],["역활","역할","역할 means “role”."],["하였","했","했어요 is the natural spoken form of 하였어요."],["되었","됐","됐어요 is the natural spoken form of 되었어요."]];
const SPOKEN=[["것은","건"],["것을","걸"],["것이","게"],["그러니까","그니까"],["그런데","근데"],["재미있","재밌"],["라고 하는","라는"],["다고 하는","다는"],["저에게","저한테"],["나에게","나한테"],["여기에서","여기서"],["거기에서","거기서"],["어디에서","어디서"]];
const FORMAL=[["먹습니다","먹어요"],["갑니다","가요"],["옵니다","와요"],["합니다","해요"],["있습니다","있어요"],["없습니다","없어요"],["봅니다","봐요"],["듣습니다","들어요"],["읽습니다","읽어요"],["마십니다","마셔요"],["삽니다","사요"],["좋습니다","좋아요"],["맛있습니다","맛있어요"],["재미있습니다","재밌어요"],["감사합니다","감사해요"]];
const PLACES=["집","학교","카페","식당","공원","회사","시장","도서관","병원","약국","편의점","마트","가게","부엌","방","바다","산"];
function correctSentence(raw){
 let t=String(raw||"").trim().replace(/\s+/g," ");
 const notes=[];
 const apply=(from,to,note)=>{if(t.includes(from)){t=t.split(from).join(to);if(note&&!notes.includes(note))notes.push(note)}};
 SPELL.forEach(([a,b,n])=>apply(a,b,n));
 FORMAL.forEach(([a,b])=>apply(a,b,"Spoken polite "+b+" sounds more natural in conversation than the formal written ending."));
 /* double particles */
 [["을를","을"],["를을","를"],["은는","은"],["는은","는"]].forEach(([a,b])=>apply(a,b,"One particle is enough here."));
 /* place particle: 에 for going/being, 에서 for doing */
 PLACES.forEach(p=>{
  const doing=new RegExp(p+"에\\s*(먹|마시|공부|일하|운동|놀|자|읽|보|사|만나|이야기|요리|청소|쇼핑|산책)");
  if(doing.test(t)){t=t.replace(p+"에",p+"에서");notes.push("Use "+p+"에서 when you do something there; "+p+"에 is for going to / being at a place.")}
  const going=new RegExp(p+"에서\\s*(가요|갔어요|와요|왔어요|갑니다|옵니다)");
  if(going.test(t)){t=t.replace(p+"에서",p+"에");notes.push("Use "+p+"에 with 가다/오다 (going to a place).")}
 });
 /* particle allomorphs on known nouns */
 const pairs=[["은","는"],["이","가"],["을","를"],["과","와"],["이랑","랑"],["으로","로"]];
 t=t.split(" ").map(tok=>{
  const punct=(tok.match(/[.!?]+$/)||[""])[0],core=punct?tok.slice(0,-punct.length):tok;
  for(const noun of NOUNS){
   if(!core.startsWith(noun)||core.length<=noun.length)continue;
   const rest=core.slice(noun.length),has=batchim(noun[noun.length-1]);
   for(const [withB,withoutB] of pairs){
    if(rest===withB&&!has){notes.push(noun+" ends without 받침, so use "+withoutB+" instead of "+withB+".");return noun+withoutB+punct}
    if(rest===withoutB&&has){notes.push(noun+" ends with 받침, so use "+withB+" instead of "+withoutB+".");return noun+withB+punct}
   }
  }
  return tok;
 }).join(" ");
 /* 에게 -> 한테 in speech (people) */
 if(/에게/.test(t)&&!/(학교|회사|집|나라|도시)에게/.test(t)){t=t.replace(/에게/g,"한테");notes.push("한테 is the everyday spoken form of 에게 for people.")}
 /* drop redundant 저는/나는 at the start: natural spoken Korean */
 if(/^(저는|나는)\s/.test(t)){t=t.replace(/^(저는|나는)\s/,"");notes.push("Dropping 저는/나는 at the start sounds more natural when it is already clear who you mean.")}
 /* spoken contractions */
 SPOKEN.forEach(([a,b])=>apply(a,b,"Spoken contraction: "+a+" is usually said "+b+"."));
 /* 입니다 -> 이에요/예요 */
 t=t.replace(/([가-힣])입니다/g,(m,ch)=>{notes.push("이에요/예요 is the spoken polite form; 입니다 is formal/written.");return ch+(batchim(ch)?"이에요":"예요")});
 if(!/[.!?]$/.test(t))t+=".";
 return{ko:t,notes:[...new Set(notes)]};
}
function splitSentences(text){
 return String(text||"").replace(/\s+/g," ").trim()
  .split(/(?<=[.!?])\s+|\n+/).map(s=>s.trim()).filter(Boolean);
}

/* ---------- A: optional online correction (existing 대화 key only) ---------- */
function onlineKey(){
 try{
  const prefs=JSON.parse(localStorage.getItem("ksb_conv_prefs")||"{}");
  const provider=prefs.provider||"gemini";
  const key=(localStorage.getItem("ksb_conv_key_"+provider)||"").trim();
  return key?{provider,key}:null;
 }catch(e){return null}
}
const PROVIDERS={
 gemini:{url:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",model:"gemini-3.5-flash-lite",shape:"openai"},
 openai:{url:"https://api.openai.com/v1/chat/completions",model:"gpt-6-luna",shape:"openai"},
 anthropic:{url:"https://api.anthropic.com/v1/messages",model:"claude-haiku-5-5",shape:"anthropic"}
};
async function onlineCorrect(sentences){
 const ok=onlineKey();if(!ok)throw new Error("no key");
 const prov=PROVIDERS[ok.provider]||PROVIDERS.gemini;
 const system="You correct a Korean learner's diary sentences (A2 moving to B1). Reply with JSON only: {\"items\":[{\"corrected\":\"natural spoken polite Korean, same meaning\",\"en\":\"short English meaning\",\"note\":\"one short English note on the main fix, or empty\"}]}. One item per input sentence, same order. Hangul only for Korean, never romanization. Keep it simple and spoken, not textbook.";
 const user="Correct these sentences:\n"+sentences.map((s,i)=>(i+1)+". "+s).join("\n");
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),30000);
 let res;
 try{
  if(prov.shape==="anthropic"){
   res=await fetch(prov.url,{method:"POST",signal:ctl.signal,
    headers:{"content-type":"application/json","x-api-key":ok.key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
    body:JSON.stringify({model:prov.model,max_tokens:900,system,messages:[{role:"user",content:user}]})});
  }else{
   res=await fetch(prov.url,{method:"POST",signal:ctl.signal,
    headers:{"content-type":"application/json","Authorization":"Bearer "+ok.key},
    body:JSON.stringify({model:prov.model,messages:[{role:"system",content:system},{role:"user",content:user}],response_format:{type:"json_object"}})});
  }
 }finally{clearTimeout(timer)}
 if(!res.ok)throw new Error("online correction failed");
 const data=await res.json();
 const text=prov.shape==="anthropic"
  ?((data.content||[]).map(c=>c.text||"").join(""))
  :(((data.choices||[])[0]||{}).message||{}).content||"";
 const parsed=JSON.parse(text.replace(/^```(?:json)?|```$/g,"").trim());
 const items=Array.isArray(parsed.items)?parsed.items:[];
 if(items.length!==sentences.length)throw new Error("online correction shape");
 return items.map(it=>({ko:String(it.corrected||"").trim(),en:String(it.en||"").trim(),notes:it.note?[String(it.note).trim()]:[]}));
}

/* ---------- A: diary UI ---------- */
let composer=null,checked=null,busy=false;
function reuseChunk(){
 const s=state();
 for(let i=s.diary.length-1;i>=0;i--){
  const e=s.diary[i];
  if(e&&Array.isArray(e.items)&&e.items.length){
   const it=e.items.find(x=>x.ko&&x.ko!==x.orig)||e.items[0];
   if(it&&it.ko)return{ko:it.ko,at:e.at};
  }
 }
 return null;
}
function reuseChunk7(){
 const s=state(),now=Date.now();let best=null;
 s.diary.forEach(e=>{
  const age=(now-(e.at||0))/DAY;
  if(age<5||age>9||!Array.isArray(e.items))return;
  const it=e.items.find(x=>x.ko&&x.ko!==x.orig)||e.items[0];
  if(it&&it.ko&&(!best||Math.abs(age-7)<Math.abs(best.age-7)))best={ko:it.ko,at:e.at,age:Math.round(age)};
 });
 return best;
}
function chunkReused(chunk,text){
 const words=String(chunk||"").replace(/[.!?]/g,"").split(/\s+/).filter(Boolean);
 const t=String(text||"");
 if(words.length<3)return t.includes(words.join(" "));
 for(let i=0;i+2<words.length;i++)if(t.includes(words.slice(i,i+3).join(" ")))return true;
 return false;
}
function renderDiary(){
 const box=$id("diaryBox");if(!box)return;
 const p=promptOfDay(),w=weekInfo(),s=state(),reuse=reuseChunk7()||reuseChunk();
 const doneToday=s.diary.some(e=>todayKey(e.at)===todayKey());
 const lowEnjoy=s.enjoy.slice(-2).length===2&&s.enjoy.slice(-2).every(x=>x<3);
 const dots=["월","화","수","목","금","토","일"].map((d,i)=>{
  const day=todayKey(w.mon+i*DAY),isToday=day===promptDayKey(),done=w.days.has(day);
  const names=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  return `<span class="abg-dot${done?" on":""}${isToday?" today":""}" title="${day}${isToday?" · today":""}" aria-label="${names[i]} ${day}${isToday?", today":""}${done?", diary done":""}"${isToday?' aria-current="date"':""}>${d}</span>`;
 }).join("");
 let h=`<div class="abg-card">
  <p class="rvlab">일기 · Diary — 3× a week is plenty, skipping is fine</p>
  <p class="rvlab" id="diaryPromptLabel">Today's prompt · ${E(promptDayKey())} — same prompt all day</p>
  <p class="abg-prompt" lang="ko" aria-labelledby="diaryPromptLabel">${E(p.ko)}</p>
  <p class="abg-en">${E(p.en)}</p>
  <div class="abg-chips"><span class="abg-chip" lang="ko">${E(p.chip)}</span><span class="abg-chip">3–5 sentences</span><span class="abg-chip">draft first, then check</span></div>
  <div class="abg-week">${dots}<span class="abg-en">${w.count} this week${doneToday?" · done today ✓":""} · no catch-up, no guilt</span></div>
  ${lowEnjoy?`<p class="abg-note">Last two diary sessions felt like a chore. Shrink it: 2 sentences counts, or skip this week — the enjoyable core matters more.</p>`:""}
  ${reuse?`<div class="abg-sent"><p class="abg-note" style="margin:0">${reuse.age?`♻️ 7-day check — chunk from ${reuse.age} days ago (${fmtDate(reuse.at)}). Can you reuse part of it in a new sentence today?`:`Reuse this chunk from ${fmtDate(reuse.at)} if it fits:`}</p><p class="abg-ko" lang="ko" style="margin:4px 0">${E(reuse.ko)}</p></div>`:""}
  <div class="typebox diary-typebox"><div class="typeout diary-input" id="diaryOut" lang="ko" tabindex="0" role="textbox" aria-multiline="true" aria-placeholder="Write your diary sentences here…" aria-label="Your diary sentences. Use the keyboard below, the mic, or your physical keyboard."><span class="hint typeout-ph">Write your diary sentences here…</span></div></div>
  <div class="actions" style="justify-content:center">
   <button class="btn primary" id="diaryCheck" type="button">Check my sentences</button>
   ${onlineKey()?`<button class="btn" id="diaryOnline" type="button">Online correction</button>`:""}
   <button class="btn ghost" id="diarySkip" type="button">Skip today</button>
  </div>
  <p class="abg-note">Offline check catches common patterns only — it is not a full correction.${onlineKey()?" Online correction sends these sentences to your saved 대화 provider.":""}</p>
  <div id="diaryResult">${checked?checkedHTML():""}</div>
 </div>`;
 box.innerHTML=h;
 if(!composer)composer=app().makeComposer();
 const paint=()=>{const o=$id("diaryOut");if(o)o.innerHTML=app().typeOutHTML(composer,"Write your diary sentences here…")};
 paint();
 /* keyboard + mic */
 const kb=document.createElement("div");
 kb.innerHTML=app().hangulKeyboardHTML("diaryKb");
 const card=box.querySelector(".abg-card");
 card.insertBefore(kb,$id("diaryResult"));
 app().wireKeyboard("diaryKb",composer,paint);
 const out=$id("diaryOut");
 out.addEventListener("keydown",e=>{
  const Q=app().QWERTY||{};
  if(e.key==="Backspace"){e.preventDefault();composer.backspace()}
  else if(e.key===" "){e.preventDefault();composer.space()}
  else if(e.key==="Enter"){e.preventDefault();composer.space()}
  else if(Q[e.key]){e.preventDefault();composer.input(Q[e.key])}
  else return;
  paint();
 });
 $id("diaryCheck").onclick=()=>doCheck(false);
 const on=$id("diaryOnline");if(on)on.onclick=()=>doCheck(true);
 $id("diarySkip").onclick=()=>{
  const st=state();
  if(!st.skips.includes(todayKey()))st.skips.push(todayKey());
  save();checked=null;
  if(window.toast)toast("Skipped — no debt, come back when it sounds fun.");
  renderDiary();
 };
 wireResult();
}
function checkedHTML(){
 if(!checked)return"";
 const items=checked.items.map((it,i)=>`
  <div class="abg-sent">
   ${it.ko!==it.orig?`<p class="abg-ko orig" lang="ko" style="margin:0">${E(it.orig)}</p>`:""}
   <p class="abg-ko" lang="ko" style="margin:2px 0">${E(it.ko)}</p>
   ${it.en?`<p class="abg-en" style="margin:2px 0">${E(it.en)}</p>`:""}
   ${it.notes.map(n=>`<p class="abg-note">${E(n)}</p>`).join("")}
   ${!it.notes.length&&it.ko===it.orig?`<p class="abg-note">No common-pattern issues found offline.</p>`:""}
   <div class="actions"><button class="btn sm" type="button" data-diary-hear="${i}">Hear it</button>
   <button class="btn sm" type="button" data-diary-save="${i}">Save to Review</button></div>
  </div>`).join("");
 return `<h3 style="margin-top:16px">Natural version</h3>${items}
  <p class="abg-note">Say each corrected sentence out loud once — that is the conversation rep.</p>
  <div class="actions"><button class="btn primary" id="diaryDone" type="button">Save entry</button></div>
  <div id="diaryEnjoy"></div>`;
}
function wireResult(){
 if(!checked)return;
 document.querySelectorAll("[data-diary-hear]").forEach(b=>b.onclick=()=>{
  const it=checked.items[+b.dataset.diaryHear];
  if(it&&window.KoreanAudio)KoreanAudio.playText(it.ko.replace(/[.!?]$/,""),.9,{onMissing:()=>{if(window.toast)toast("No Korean voice yet — download the Supertonic voice in Settings → Sound & motion → Download voice, or read it aloud yourself.")}});
 });
 document.querySelectorAll("[data-diary-save]").forEach(b=>b.onclick=()=>{
  const it=checked.items[+b.dataset.diarySave];
  if(it&&window.__ksbSavePhrase){window.__ksbSavePhrase(it.ko,it.en||"","일기");b.textContent="Saved ✓";b.disabled=true}
 });
 const done=$id("diaryDone");
 if(done)done.onclick=saveEntry;
}
async function doCheck(online){
 if(busy)return;
 const text=composer?composer.value.trim():"";
 const sentences=splitSentences(text);
 if(!sentences.length){if(window.toast)toast("Write or say one sentence first — draft first.");return}
 if(sentences.length>8){if(window.toast)toast("Keep it light: 3–5 sentences is the whole point.");return}
 busy=true;
 try{
  let items;
  if(online){
   items=await onlineCorrect(sentences);
   items=items.map((it,i)=>({orig:sentences[i],ko:it.ko||sentences[i],en:it.en||"",notes:it.notes||[]}));
  }else{
   items=sentences.map(s=>{const c=correctSentence(s);return{orig:s,ko:c.ko,en:"",notes:c.notes}});
  }
  checked={items,at:Date.now(),online:!!online};
 }catch(e){
  if(window.toast)toast("Online correction did not work — offline check instead.");
  checked={items:sentences.map(s=>{const c=correctSentence(s);return{orig:s,ko:c.ko,en:"",notes:c.notes}}),at:Date.now(),online:false};
 }
 busy=false;
 const r=$id("diaryResult");
 if(r){r.innerHTML=checkedHTML();wireResult();r.scrollIntoView({block:"nearest"})}
}
function saveEntry(){
 if(!checked)return;
 const s=state(),now=Date.now();
 const entry={id:"diary-"+now,at:now,online:checked.online,
  items:checked.items.map(it=>({orig:it.orig,ko:it.ko,en:it.en||"",notes:it.notes||[]}))};
 const rc=reuseChunk7();
 if(rc)entry.reuseCheck={chunk:rc.ko,fromAt:rc.at,age:rc.age,
  reused:chunkReused(rc.ko,entry.items.map(it=>it.orig+" "+it.ko).join(" "))};
 s.diary.push(entry);
 if(s.diary.length>200)s.diary=s.diary.slice(-200);
 /* recurring errors -> Mistakes (existing queue, no second queue) */
 entry.items.forEach(it=>{
  if(it.ko!==it.orig&&window.logMiss){
   window.logMiss({type:"diary",feat:"skill:type",ko:it.ko,en:it.en||"",wrong:it.orig,note:(it.notes||[]).join(" ")},false);
  }
 });
 save();
 try{app().awardXP(15,null,{mode:"diary",kind:"production",round:true,correct:true})}catch(e){}
 try{app().touchStreak()}catch(e){}
 if(window.autoSnap)autoSnap("After 일기 · "+todayKey(now));
 const enjoyBox=$id("diaryEnjoy");
 const doneBtn=$id("diaryDone");
 if(doneBtn){doneBtn.disabled=true;doneBtn.textContent="Saved ✓"}
 if(enjoyBox){
  enjoyBox.innerHTML=`${entry.reuseCheck?`<p class="abg-note">${entry.reuseCheck.reused?"♻️ 7-day chunk reused — nice, it stuck.":"♻️ 7-day chunk not reused this time — no guilt, it will come back."}</p>`:""}<p class="abg-note">Would you do this on a tired weekday?</p>
   <div class="actions abg-rate">${[1,2,3,4,5].map(n=>`<button class="btn sm" type="button" data-enjoy="${n}" aria-pressed="false">${n}</button>`).join("")}</div>`;
  enjoyBox.querySelectorAll("[data-enjoy]").forEach(b=>b.onclick=()=>{
   const st=state();st.enjoy.push(+b.dataset.enjoy);
   if(st.enjoy.length>60)st.enjoy=st.enjoy.slice(-60);
   save();
   enjoyBox.innerHTML=`<p class="abg-note">${+b.dataset.enjoy<3?"Noted — shrink or skip next time, no guilt.":"Good — this size works."}</p>`;
   checked=null;if(composer)composer.reset();
   setTimeout(renderDiary,900);
  });
 }else{checked=null;if(composer)composer.reset();renderDiary()}
}

/* ---------- B: understood-% trend + ladder ---------- */
function longData(){
 const DATA=window.__KSB_ASSIGNMENTS||[];
 return DATA.filter(a=>a.section==="long");
}
function seedUnderstood(){
 const s=state();
 const items=((app().ensureMeta().assignments||{}).items)||{};
 const known=new Set(s.understood.map(u=>u.id+"|"+u.at));
 let changed=false;
 longData().forEach(a=>{
  const it=items[a.id];
  if(it&&it.lastAt&&it.lastTotal){
   const key=a.id+"|"+it.lastAt;
   if(!known.has(key)){
    s.understood.push({id:a.id,title:a.title||a.id,at:it.lastAt,
     pct:Math.round((it.lastScore||0)/it.lastTotal*100),score:it.lastScore||0,total:it.lastTotal,selfPct:it.selfPct==null?null:it.selfPct});
    changed=true;
   }
  }
 });
 s.understood.sort((a,b)=>a.at-b.at);
 if(s.understood.length>300)s.understood=s.understood.slice(-300);
 if(changed)save();
 return s.understood;
}
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):null;
function ladderStage(hist){
 const last3=hist.slice(-3).map(u=>u.pct),a3=avg(last3);
 if(hist.length<3||a3==null)return{stage:0,label:"Korean subtitles — building",a3,
  note:"Finish a few long-form episodes with Korean subtitles. English stays off; understood % is the score."};
 if(a3<60)return{stage:0,label:"Korean subtitles — building",a3,
  note:"Keep Korean subtitles on. Around 60%+ on recent episodes means the subtitles are carrying less weight."};
 if(a3<80)return{stage:1,label:"Korean subtitles — comfortable",a3,
  note:"Korean subtitles are working. Try rewatching one finished Breeze or Didi chunk with subtitles off (manual captions can switch off; web-drama Korean is burned in and stays), just to feel the gap."};
 return{stage:2,label:"Try no subtitles on a rewatch",a3,
  note:"Recent episodes are 80%+. Rewatch a familiar Breeze or Didi episode with no subtitles (web-drama Korean is burned in, so it cannot switch off); new episodes still start with Korean subtitles."};
}
function softDemotion(hist){
 const last2=hist.slice(-2);
 const b1=window.__ksbB1&&window.__ksbB1.status().unlocked;
 const dismissed=state().demotionDismissedAt||0;
 return b1&&last2.length===2&&last2.every(u=>u.pct<40)&&Date.now()-dismissed>7*DAY?last2:null;
}
function trendHTML(){
 const hist=seedUnderstood();
 const lad=ladderStage(hist);
 const recent=hist.slice(-10);
 const bars=recent.map(u=>`<div class="abg-bar" style="height:${Math.max(8,u.pct)}%" title="${E(u.title)} · ${fmtDate(u.at)}"><span>${u.pct}%</span></div>`).join("");
 const steps=["Korean subtitles — building","Korean subtitles — comfortable","Try no subtitles on a rewatch","No subtitles (later stretch)"];
 return `<div class="abg-card" id="abgTrend">
  <h3>🎬 K-drama ladder</h3>
  <p class="abg-en">Goal: Korean subtitles first, no subtitles later. Long-form understood % over time — no pass mark.</p>
  ${hist.length?`<div class="abg-bars">${bars}</div>
   <p class="abg-en">Last ${recent.length}: ${recent.map(u=>u.pct+"%").join(" · ")}${lad.a3!=null?" · recent average "+lad.a3+"%":""}</p>
   <p class="abg-en">Latest: ${E(hist[hist.length-1].title)} · ${fmtDate(hist[hist.length-1].at)}</p>
   ${(()=>{const cal=hist.filter(u=>u.selfPct!=null);if(!cal.length)return"";const gap=Math.round(cal.reduce((n,u)=>n+Math.abs(u.selfPct-u.pct),0)/cal.length);const bias=Math.round(cal.reduce((n,u)=>n+(u.selfPct-u.pct),0)/cal.length);return `<p class="abg-en">Calibration (${cal.length}): average gap ${gap} points · you tend to ${bias>3?"overestimate":bias<-3?"underestimate":"judge it well"}${Math.abs(bias)>3?" by "+Math.abs(bias):""}.</p>`})()}`
  :`<p class="abg-en">No long-form results yet. Finish one episode in 과제 Long-form and your understood % lands here.</p>`}
  ${(()=>{const dem=softDemotion(hist);return dem?`<div class="abg-compare" style="grid-template-columns:1fr"><div>
   <h4>🌿 Soft step back?</h4>
   <p>Last two B1 understood scores were ${dem[0].pct}% and ${dem[1].pct}% (under 40% twice).</p>
   <p>Suggestion: one A2 review week — Course Lessons 26–33 review, A2 과제, A2 Diary prompts — then try B1 again. <b>B1 content stays unlocked</b>; nothing is taken away.</p>
   <button class="btn sm ghost" type="button" id="abgDemotionDismiss">Not now</button>
  </div></div>`:""})()}
  <div class="abg-ladder">${steps.map((s,i)=>`<div class="abg-step${i===lad.stage?" on":""}">${i<lad.stage?"✓ ":i===lad.stage?"→ ":""}${E(s)}</div>`).join("")}</div>
  <p class="abg-note">${E(lad.note)}</p>
 </div>`;
}

/* ---------- G: monthly benchmark (Home, 1st of month only) ---------- */
/* Same prompt + same clip every month so ease / understood % / duration compare
   like-for-like. Clip: Jaerim bakery segment already in 과제 (manual Korean
   captions, A2 real-life speech), fixed 0:09-1:39 slice. */
const BENCH_PROMPT={ko:"지난달에 뭐 했어요?",en:"Same prompt every month: retell last month — what happened, what was fun, what was hard. Try -는데, -거든요, -더라고요."};
const BENCH_CLIP={id:"jaerim-bakery-9-99",videoId:"LWGNKfztgcI",start:9,end:99,title:"Rainy Morning Bakery Run"};
let rec=null,recUrl=null,recStart=0,recTimer=null,benchEase=null,benchPct=null,benchDur=0,benchRedo=false,benchClipLoaded=false;
const fmtFullDate=t=>new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
function benchInfo(now){
 const d=now||(window.__ksbNow?window.__ksbNow():new Date()),s=state(),mk=monthKey(d.getTime());
 const sorted=s.benchmarks.filter(b=>b&&typeof b.month==="string"&&/^\d{4}-\d{2}$/.test(b.month)&&b.month<=mk)
  .sort((a,b)=>a.month<b.month?-1:1);
 const done=sorted.find(b=>b.month===mk)||null;
 const last=sorted.length?sorted[sorted.length-1]:null;
 const prev=done?sorted.filter(b=>b.month<mk).pop()||null:last;
 const isFirst=d.getDate()===1;
 const next=new Date(d.getFullYear(),d.getMonth()+(isFirst&&!done?0:1),1);
 return{mk,done,last,prev,isFirst,next,active:isFirst&&(!done||benchRedo),sorted};
}
const benchPctOf=b=>b?(b.listenPct!=null?b.listenPct:b.understoodAvg):null;
function benchVals(b){
 if(!b)return{dur:"—",ease:"—",pct:"—"};
 const pct=benchPctOf(b);
 return{dur:b.retellSec?Math.round(b.retellSec)+"s":"—",
  ease:b.ease?b.ease+"/5":"—",pct:pct!=null?pct+"%":"—"};
}
function benchTrendHTML(sorted,currentPct){
 const pts=(sorted||[]).filter(b=>benchPctOf(b)!=null).slice(-12);
 const vals=pts.map(b=>Math.max(0,Math.min(100,+benchPctOf(b)||0)));
 if(currentPct!=null&&!pts.length)vals.push(currentPct);
 if(!vals.length)return `<p class="abg-en">Trend appears after your first score.</p>`;
 const first=vals[0],last=vals[vals.length-1],delta=last-first;
 const bars=vals.map((v,i)=>`<div class="abg-bar" style="height:${Math.max(8,v)}%" title="${E(pts[i]?pts[i].month:"This month")} · ${v}%"><span>${v}%</span></div>`).join("");
 const label=vals.length<2?"First score — trend starts next month":`${delta>0?"+":""}${delta} points since ${pts[0].month}`;
 return `<div class="abg-bars" role="img" aria-label="Benchmark score trend: ${vals.join(", ")} percent">${bars}</div>
 <p class="abg-en">${E(label)} · ${vals.map(v=>v+"%").join(" → ")}</p>`;
}
function benchCompareHTML(prevLabel,prev,thisLabel,thisVals){
 return `<div class="abg-compare" style="grid-template-columns:1fr">
  <div><h4>Score</h4><p style="font-size:1.6rem;font-weight:700"><span id="benchCmpPct">${E(thisVals.pct)}</span></p>
  <p class="abg-en">${prev?E(prevLabel)+" · "+E(benchVals(prev).pct):"No previous score"}</p></div>
 </div>`;
}
function benchHomeHTML(){
 const info=benchInfo();
 if(!info.active){
  const last=info.last,before=last?info.sorted.filter(b=>b.month<last.month).pop()||null:null;
  return `<div class="card abg-home-bench" id="abgBenchHome" data-bench-sig="${benchSig(info)}">
   <span class="eyebrow">📅 Monthly benchmark</span>
   ${last?`<h2 style="font-size:1.25rem;margin:6px 0">${E(last.month)} · score ${E(benchVals(last).pct)}</h2>
   ${benchTrendHTML(info.sorted)}`
   :`<h2 style="font-size:1.25rem;margin:6px 0">No benchmark yet</h2>
   <p class="abg-en">Same retell prompt + same listening clip, once a month. Completion counts, perfection does not.</p>`}
   <p class="abg-note">Next benchmark: <b>${fmtFullDate(info.next)}</b>. Nothing to do until then — no pressure.</p>
   ${info.isFirst&&info.done?`<div class="actions"><button class="btn sm" id="benchRedo" type="button">Redo today's benchmark</button></div>`:""}
  </div>`;
 }
 return `<div class="card abg-home-bench" id="abgBenchHome" data-bench-sig="${benchSig(info)}">
  <span class="eyebrow">📅 Monthly benchmark · today is the 1st</span>
  <h2 style="font-size:1.25rem;margin:6px 0">Monthly benchmark</h2>
  <p class="abg-prompt" lang="ko">${E(BENCH_PROMPT.ko)}</p>
  <p class="abg-en">${E(BENCH_PROMPT.en)}</p>
  <div class="actions">
   <button class="btn primary" id="benchRec" type="button">🎙️ Record retell (max 2 min)</button>
   <button class="btn" id="benchStop" type="button" hidden>■ Stop</button>
   <button class="btn" id="benchPlay" type="button" hidden>▶ My recording</button>
   <span class="abg-en" id="benchTime" aria-live="polite"></span>
  </div>
  <p class="abg-note">How easy did speaking feel? 1 = hardest, 5 = easiest.</p>
  <div class="actions abg-rate">${[1,2,3,4,5].map(n=>`<button class="btn sm" type="button" data-bench-ease="${n}" aria-pressed="false">${n}</button>`).join("")}</div>
  <p class="abg-note">Same listening clip every month — Korean subtitles only. How much did you understand?</p>
  <div class="abg-clip" id="benchClip"><button type="button" id="benchClipBtn">▶ Play the monthly clip<br><span class="abg-en">${E(BENCH_CLIP.title)} · 0:09–1:39</span></button></div>
  <input class="abg-range" id="benchPctRange" type="range" min="0" max="100" step="5" value="0" aria-label="Understood percent">
  <p class="abg-note">Understood: <b id="benchPctOut">—</b> (move the slider after watching)</p>
  ${benchCompareHTML(info.prev?info.prev.month:"Last month",info.prev,"This month",{dur:"—",ease:"—",pct:"—"})}
  ${benchTrendHTML(info.sorted)}
  <div class="actions"><button class="btn" id="benchSave" type="button">Save this month's benchmark</button></div>
  <p class="abg-note">Recording is playback-only here; audio is not stored. Saved: duration, ease, understood %.</p>
 </div>`;
}
function benchHistoryHTML(){
 const info=benchInfo();
 const rows=info.sorted.slice(-6).map(b=>{const v=benchVals(b);return `<tr><td>${E(b.month)}</td><td>score ${E(v.pct)}</td></tr>`}).join("");
 return `<div class="abg-card" id="abgBenchHistory">
  <h3>📅 Monthly benchmark history</h3>
  <p class="abg-en">The benchmark itself lives on Home and only updates on the 1st of the month. Next: ${fmtFullDate(info.next)}.</p>
  ${benchTrendHTML(info.sorted)}
  ${rows?`<table class="abg-table"><tr><th>Month</th><th>Score</th></tr>${rows}</table>`:`<p class="abg-en">No benchmarks yet.</p>`}
 </div>`;
}
function benchSig(info){
 info=info||benchInfo();
 const d=window.__ksbNow?window.__ksbNow():new Date();
 return [d.getFullYear(),d.getMonth()+1,d.getDate(),info.active?"active":"summary",benchRedo?"redo":"",
  info.last?info.last.month+"/"+(info.last.at||0):"none"].join("-");
}
function injectHomeBenchmark(force){
 const grid=$id("dashGrid");if(!grid)return;
 const sig=benchSig(),old=$id("abgBenchHome");
 if(old&&old.dataset.benchSig===sig)return;
 if(rec&&rec.state==="recording"){try{rec.stop()}catch(e){}}
 const wrap=document.createElement("div");wrap.innerHTML=benchHomeHTML();
 const card=wrap.firstChild;
 if(old)old.replaceWith(card);
 else grid.appendChild(card); /* order owner seats it */
 wireBench();
}
function wireBench(){
 const redoBtn=$id("benchRedo");
 if(redoBtn)redoBtn.onclick=()=>{benchRedo=true;injectHomeBenchmark(true)};
 const recBtn=$id("benchRec");if(!recBtn)return;
 benchEase=null;benchPct=null;benchDur=0;recStart=0;benchClipLoaded=false;
 const setCmp=(id,v)=>{const e=$id(id);if(e)e.textContent=v};
 const clipBtn=$id("benchClipBtn");
 if(clipBtn)clipBtn.onclick=()=>{
  if(location.protocol==="file:"){
   $id("benchClip").innerHTML=`<button type="button" id="benchClipBtn">Open the hosted app to play the clip — YouTube blocks local files.</button>`;
   wireBench();return;
  }
  benchClipLoaded=true;
  const src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(BENCH_CLIP.videoId)+
   "?start="+BENCH_CLIP.start+"&end="+BENCH_CLIP.end+
   "&cc_load_policy=1&cc_lang_pref=ko&hl=ko&rel=0&playsinline=1&autoplay=1";
  $id("benchClip").innerHTML=`<iframe src="${E(src)}" title="Monthly benchmark clip" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
 };
 const range=$id("benchPctRange");
 if(range)range.oninput=()=>{benchPct=+range.value;$id("benchPctOut").textContent=benchPct+"%";setCmp("benchCmpPct",benchPct+"%")};
 const stopBtn=$id("benchStop"),playBtn=$id("benchPlay"),timeEl=$id("benchTime");
 recBtn.onclick=async()=>{
  try{
   if(window.__ksbApp)window.__ksbApp.micStopAll();
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(window.__ksbSpeaking)window.__ksbSpeaking.claim("benchmark:retell",()=>{if(rec&&rec.state==="recording")rec.stop()});
   const chunks=[];rec=new MediaRecorder(stream);
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   rec.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop());
    clearInterval(recTimer);
    if(recUrl)URL.revokeObjectURL(recUrl);
    recUrl=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType||"audio/webm"}));
    playBtn.hidden=false;stopBtn.hidden=true;recBtn.hidden=false;recBtn.focus();
    benchDur=Math.min(120,Math.round((Date.now()-recStart)/1000));recStart=0;
    timeEl.textContent=benchDur+"s recorded";setCmp("benchCmpDur",benchDur+"s");
   };
   recStart=Date.now();rec.start();
   recBtn.hidden=true;stopBtn.hidden=false;playBtn.hidden=true;stopBtn.focus();
   recTimer=setInterval(()=>{
    const sec=Math.round((Date.now()-recStart)/1000);
    timeEl.textContent=sec+"s / 120s";
    if(sec>=120&&rec&&rec.state==="recording")rec.stop();
   },500);
  }catch(e){
   timeEl.textContent="Mic unavailable — say it out loud anyway and rate the ease.";
  }
 };
 stopBtn.onclick=()=>{if(rec&&rec.state==="recording")rec.stop()};
 playBtn.onclick=()=>{if(recUrl)try{new Audio(recUrl).play()}catch(e){}};
 document.querySelectorAll("[data-bench-ease]").forEach(b=>b.onclick=()=>{
  benchEase=+b.dataset.benchEase;
  document.querySelectorAll("[data-bench-ease]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  setCmp("benchCmpEase",benchEase+"/5");
 });
 $id("benchSave").onclick=()=>{
  if((window.__ksbNow?window.__ksbNow():new Date()).getDate()!==1){if(window.toast)toast("Benchmark updates on the 1st of the month");return}
  if(rec&&rec.state==="recording"){if(window.toast)toast("Stop the recording first");return}
  if(benchEase==null||benchPct==null){if(window.toast)toast("Pick ease 1–5 and understood % first — recording is optional");return}
  if(!benchClipLoaded){if(window.toast)toast("Play the monthly clip first, then rate understood %");return}
  const s=state(),hist=seedUnderstood();
  const mk=monthKey((window.__ksbNow?window.__ksbNow():new Date()).getTime());
  const entry={month:mk,at:Date.now(),prompt:BENCH_PROMPT.ko,clip:BENCH_CLIP.id,
   retellSec:benchDur||(recStart?Math.min(120,Math.round((Date.now()-recStart)/1000)):0),
   ease:benchEase||null,
   listenPct:benchPct,
   understoodAvg:benchPct,
   longAvg:avg(hist.slice(-3).map(u=>u.pct)),
   longCount:hist.length};
  const ix=s.benchmarks.findIndex(b=>b.month===mk);
  if(ix>=0)s.benchmarks[ix]=entry;else s.benchmarks.push(entry);
  benchRedo=false;
  s.benchmarks.sort((a,b)=>a.month<b.month?-1:1);
  save();
  if(ix<0)try{app().awardXP(10,null,{mode:"benchmark",kind:"production",round:true,correct:true})}catch(e){}
  if(window.autoSnap)autoSnap("After monthly benchmark · "+mk);
  if(window.toast)toast("Benchmark saved for "+mk);
  injectHomeBenchmark(true);
  injectProgress(true);
 };
}

/* ---------- Progress injection ---------- */
function injectProgress(force){
 const pg=$id("pg");if(!pg)return;
 if(!force&&$id("abgTrend"))return;
 const oldT=$id("abgTrend"),oldB=$id("abgBench"),oldH=$id("abgBenchHistory");
 if(oldT)oldT.remove();if(oldB)oldB.remove();if(oldH)oldH.remove();
 const wrap=document.createElement("div");
 wrap.innerHTML=trendHTML()+benchHistoryHTML();
 while(wrap.firstChild)pg.appendChild(wrap.firstChild);
 const dem=$id("abgDemotionDismiss");
 if(dem)dem.onclick=()=>{state().demotionDismissedAt=Date.now();save();injectProgress(true)};
}
let injectQueued=false;
function queueInject(){
 if(injectQueued)return;injectQueued=true;
 setTimeout(()=>{injectQueued=false;seedUnderstood();injectProgress(true)},60);
}

/* ---------- wiring ---------- */
function renderActiveTab(){
 const tab=window.__ksbTabName||(location.hash.match(/^#practice\/(\w+)/)||[])[1];
 if(tab==="diary")renderDiary();
 if(tab==="progress")queueInject();
 if(tab==="clause"&&window.__ksbClause&&!document.getElementById("clauseBox").dataset.started){document.getElementById("clauseBox").dataset.started=1;window.__ksbClause()}
 if(tab==="modifier"&&window.__ksbModifier&&!document.getElementById("modifierBox").dataset.started){document.getElementById("modifierBox").dataset.started=1;window.__ksbModifier()}
}
window.addEventListener("hashchange",()=>setTimeout(renderActiveTab,0));
renderActiveTab();
/* record new long-form results as they land (finishRun writes lastAt) */
setInterval(()=>{try{seedUnderstood()}catch(e){}},20000);
/* Home benchmark card: re-inject after dashboard re-renders (observer) and
   when the date rolls over to/from the 1st while the app stays open. */
setInterval(()=>{try{injectHomeBenchmark(false)}catch(e){}},60000);
window.__ksbABG={renderDiary,correctSentence,splitSentences,seedUnderstood,ladderStage,softDemotion,reuseChunk7,chunkReused,state,injectProgress,injectHomeBenchmark,benchInfo,benchHomeHTML,benchHistoryHTML,benchTrendHTML,setDraft(t){if(!composer)composer=app().makeComposer();composer.set(t);const o=$id("diaryOut");if(o)o.innerHTML=app().typeOutHTML(composer,"Write your diary sentences here…")}};
})();


/* Strict weekday rotation, no override except Skip today (exact phrase, every time).
   Mon Course+Clause, Tue Long-form+Diary, Wed Story+Speak,
   Thu 과제+Noun-Modifier/Predict, Fri Game+Diary+Mistakes. Weekends free.
   Complete 1 session of each required mode. Rest stays locked all day, even
   after today's sessions are done. Missed required modes move to the next day
   (carryover, shown on Today) until completed. Skip unlocks that date only;
   unfinished required modes still move to the next day.
   Always open: 과제 (Thu required), Home (incl. Monthly benchmark at all times), Settings, Saved,
   Progress/Stats, Backup. State: prog.meta.schedule + scheduleSkip. */
(function(){
"use strict";
const $id=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const MODES={
 course:{label:"Course",days:[1],need:"1 lesson",count:1},
 clause:{label:"Clause Combiner",days:[1],need:"1 drill (10)",count:10},
 longform:{label:"Long-form",days:[2],need:"1 episode"},
 diary:{label:"일기 Diary",days:[2,5],need:"1 diary"},
 story:{label:"Story Chain",days:[3],need:"1 story"},
 speak:{label:"Speak",days:[3],need:"5 shadow lines",count:5},
  read:{label:"Read",days:[3],need:"1 drill (10)",count:10},
 assignments:{label:"과제",days:[4],need:"1 assignment"},
 modifier:{label:"Noun-Modifier",days:[4],need:"1 drill (10)",count:10},
 predict:{label:"Predict",days:[4],need:"10 answers",count:10},
 game:{label:"🏪 Game",days:[5],need:"1 mission"},
 mistakes:{label:"Mistakes",days:[5],need:"5 drill items",count:5},
 session:{label:"Recommended session",days:[]},translate:{label:"Translate",days:[]},
 listen:{label:"Listen",days:[]},type:{label:"Type",days:[]},
 review:{label:"Review",days:[]},fix:{label:"Fix it",days:[]},
 build:{label:"Build",days:[]},conversation:{label:"대화",days:[]},reading:{label:"읽기",days:[]}
};
const WEEK=[
 {day:1,name:"Monday",modes:["course","clause"]},
 {day:2,name:"Tuesday",modes:["longform","diary"]},
 {day:3,name:"Wednesday",modes:["story","speak"]},
 {day:4,name:"Thursday",modes:["assignments","modifier","predict"]},
 {day:5,name:"Friday",modes:["game","diary","mistakes"]}
];
const DAYNAME=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const ALWAYS_TABS=["strengths","progress","dictation","backup","vocab","a2b1","echo"];
const keyOf=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
/* Online date verification: if online, fetch real time for Europe/Amsterdam
   (timeapi.io, fallback worldtimeapi.org) and run the schedule/benchmark date
   from it (monotonic elapsed, so local clock changes mid-session don't move
   it). Offline or fetch fails: fall back to this device's clock. Either way
   the Today card discloses which source is in use. */
const SCHED_TZ="Europe/Amsterdam";
let verifiedDate=null,verifyPromise=null;
let _nowCache=null;
function nowDate(){
 if(verifiedDate)return new Date(verifiedDate.wallMs+(performance.now()-verifiedDate.mono));
 const realNow=Date.now();
 if(_nowCache&&realNow-_nowCache.real<250)
  return new Date(_nowCache.wall+(realNow-_nowCache.real));
 /* Amsterdam wall clock even when the device timezone differs */
 try{const parts=new Intl.DateTimeFormat("en-CA",{timeZone:SCHED_TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).formatToParts(new Date());
  const o={};parts.forEach(x=>o[x.type]=+x.value);
  const d=new Date(o.year,o.month-1,o.day,o.hour%24,o.minute,o.second);
  _nowCache={real:realNow,wall:d.getTime()};
  return d}catch(e){return new Date()}
}
window.__ksbNow=nowDate;
window.__ksbDateInfo=()=>({verified:!!verifiedDate,tz:SCHED_TZ,source:verifiedDate?verifiedDate.source:"device clock"});
function dateSourceNote(){
 return verifiedDate
  ?"🌐 Date verified online · "+SCHED_TZ+" ("+verifiedDate.source+")"
  :"📴 Offline — Amsterdam date from this device's clock";
}
async function verifyDateOnline(){
 if(verifyPromise)return verifyPromise;
 if(!navigator.onLine)return;
 verifyPromise=(async()=>{
  const attempt=async(url,parse)=>{
   const ctrl=("AbortController" in window)?new AbortController():null;
   const timer=ctrl?setTimeout(()=>ctrl.abort(),3500):null;
   try{const r=await fetch(url,{signal:ctrl?ctrl.signal:undefined,cache:"no-store"});
    if(!r.ok)return null;return parse(await r.json());
   }catch(e){return null}finally{if(timer)clearTimeout(timer)}
  };
  let wallMs=await attempt(
   "https://timeapi.io/api/time/current/zone?timeZone="+encodeURIComponent(SCHED_TZ),
   j=>{const v=[j.year,j.month,j.day,j.hour,j.minute,j.seconds].map(Number);
    if(v.some(x=>!isFinite(x))||v[1]<1||v[1]>12||v[2]<1||v[2]>31)return null;
    return new Date(v[0],v[1]-1,v[2],v[3],v[4],v[5],+j.milliSeconds||0).getTime()});
  let source=wallMs!=null?"timeapi.io":"";
  if(wallMs==null){
   wallMs=await attempt("https://worldtimeapi.org/api/timezone/"+SCHED_TZ,j=>{
    if(!isFinite(+j.unixtime))return null;
    const parts=new Intl.DateTimeFormat("en-GB",{timeZone:SCHED_TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"})
     .formatToParts(new Date(j.unixtime*1000));
    const g=t=>+parts.find(x=>x.type===t).value;
    return new Date(g("year"),g("month")-1,g("day"),g("hour"),g("minute"),g("second")).getTime()});
   if(wallMs!=null)source="worldtimeapi.org";
  }
  if(wallMs!=null&&isFinite(wallMs)&&wallMs>Date.UTC(2020,0,1)&&wallMs<Date.UTC(2100,0,1)){
   const prevKey=todayKey();
   verifiedDate={wallMs,mono:performance.now(),source};
   try{
    if(todayKey()!==prevKey){
     /* Verified date is a different day: schedule really changes. */
     state();injectToday(true);paintLocks();guardScreen();paintConfirm();
     if(window.__ksbABG&&window.__ksbABG.injectHomeBenchmark)window.__ksbABG.injectHomeBenchmark(true);
     if(window.__ksbHomeAssemble)window.__ksbHomeAssemble();
    }else{
     /* Same day: update the date-source note in place only — no card
        replace, no Home re-render, toggles/focus stay put. */
     const note=document.querySelector("#schedToday .sched-date-note");
     if(note&&note.textContent!==dateSourceNote())note.textContent=dateSourceNote();
     paintConfirm();
    }
   }catch(e){}
  }
 })();
 try{await verifyPromise}finally{verifyPromise=null}
}
const todayKey=()=>keyOf(nowDate());
const parseKey=k=>{const[a,b,c]=k.split("-").map(Number);return new Date(a,b-1,c,12)};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
function meta(){try{return window.__ksbApp.ensureMeta()}catch(e){return{}}}
function save(){try{window.__ksbApp.saveProg()}catch(e){}}
function b1Open(){return !!(window.__ksbB1&&window.__ksbB1.unlocked())}
function subMode(mode){
 if(b1Open())return mode;
 if(mode==="clause"||mode==="modifier")return"predict";
 if(mode==="story")return"read";
 return mode;
}
function scheduledOn(date){const w=WEEK.find(x=>x.day===date.getDay());
 if(!w)return[];
 /* Canonical slots: Thursday modifier slot is locked pre-B1, so the
    day is 과제+Predict x1 — never Predict x2 from alias conversion. */
 return w.modes.filter(m=>b1Open()||m!=="modifier").map(subMode)}
function applyB1Visibility(){
 const open=b1Open();
 ["clause","modifier","story"].forEach(tab=>{
  document.querySelectorAll(`[data-tab="${tab}"]`).forEach(el=>{
   const v=open?"":"none";if(el.style.display!==v)el.style.display=v});
 });
 document.querySelectorAll('option[value="b2nuance"]').forEach(el=>{
  if(el.hidden===open)el.hidden=!open;if(el.disabled===open)el.disabled=!open});
}
function migrateRec(rec){
 if(!rec||typeof rec!=="object")return{need:{},carry:{},done:{},counts:{}};
 if(rec.need){rec.counts=rec.counts||{};rec.partialBase=rec.partialBase||{};return rec}
 const need={},carry={},done={};
 (rec.modes||[]).forEach(m=>{need[m]=(need[m]||0)+1});
 (rec.carry||[]).forEach(m=>{carry[m]=(carry[m]||0)+1});
 Object.entries(rec.done||{}).forEach(([m,v])=>{done[m]=v?1:0});
 const out={need,carry,done,counts:rec.counts||{},partialBase:rec.partialBase||{}};
 Object.keys(rec).forEach(k=>{if(k.startsWith("dom_"))out[k]=rec[k]?1:0});
 return out;
}
let _stateCache=null;
function state(){
 const m=meta();
 const _ck=todayKey()+"|"+(b1Open()?"b1":"a2");
 if(_stateCache&&_stateCache.meta===m&&_stateCache.key===_ck&&m.schedule===_stateCache.s)
  return _stateCache.s;
 const _done=s=>{_stateCache={meta:m,key:_ck,s};return s};
 if(!m.schedule||typeof m.schedule!=="object")m.schedule={};
 const s=m.schedule;
 if(!s.days||typeof s.days!=="object")s.days={};
 Object.keys(s.days).forEach(k=>{s.days[k]=migrateRec(s.days[k])});
 if(!b1Open()){
  const convSum=o=>{const out={};Object.entries(o||{}).forEach(([m,n])=>{const x=subMode(m);out[x]=(out[x]||0)+n});return out};
  const convMax=o=>{const out={};Object.entries(o||{}).forEach(([m,n])=>{const x=subMode(m);out[x]=Math.max(out[x]||0,n)});return out};
  Object.entries(s.days).forEach(([k,rec])=>{
   rec.orig=rec.orig||{};
   ["clause","modifier","story"].forEach(m=>{if(rec.need[m])rec.orig[subMode(m)]=m});
   rec.need=convSum(rec.need);rec.carry=convSum(rec.carry);
   if(parseKey(k).getDay()===4){
    const sched=Math.max(0,(rec.need.predict||0)-(rec.carry.predict||0));
    if(sched>1){rec.need.predict-=sched-1;
     if(rec.done.predict)rec.done.predict=Math.min(rec.done.predict,rec.need.predict)}}
   rec.done=convMax(rec.done);rec.counts=convMax(rec.counts);
   rec.partialBase=convMax(rec.partialBase);
   ["clause","modifier","story"].forEach(m=>{if(rec["dom_"+m]){rec["dom_"+subMode(m)]=1;delete rec["dom_"+m]}});
  });
  if(s.pending&&typeof s.pending==="object"&&!Array.isArray(s.pending))s.pending=convSum(s.pending);
 }else{
  /* B1 just unlocked (or merged): convert scheduled substitutes back,
     weekday by weekday, so Monday is Clause not Clause+Predict. */
  Object.entries(s.days).forEach(([k,rec])=>{
   const dow=parseKey(k).getDay();
   const sched=m=>Math.max(0,(rec.need[m]||0)-(rec.carry[m]||0));
   const move=(src,dst,amt)=>{if(amt<=0)return;
    rec.need[dst]=Math.max(rec.need[dst]||0,(rec.carry[dst]||0)+amt);
    rec.need[src]-=amt;if(rec.need[src]<=0)delete rec.need[src];
    if(rec.done[src])rec.done[dst]=Math.max(rec.done[dst]||0,Math.min(rec.done[src],amt));
    ["counts","partialBase"].forEach(f=>{rec[f]=rec[f]||{};
     if(rec[f][src])rec[f][dst]=Math.max(rec[f][dst]||0,rec[f][src])});
    if(rec["dom_"+src])rec["dom_"+dst]=1};
   if(dow===1)move("predict","clause",Math.min(1,sched("predict")));
   if(dow===3)move("read","story",Math.min(1,sched("read")));
   if(dow===4&&sched("predict")>1)move("predict","modifier",sched("predict")-1);
  });
 }
 if(Array.isArray(s.pending)){const o={};s.pending.forEach(x=>{o[x]=(o[x]||0)+1});s.pending=o}
 if(!s.pending||typeof s.pending!=="object"||Array.isArray(s.pending))s.pending={};
 const cleanCounts=o=>{const out={};Object.entries(o||{}).forEach(([m,n])=>{
  if(!MODES[m])return;const v=Math.floor(+n);if(isFinite(v)&&v>0)out[m]=Math.min(50,v)});return out};
 s.pending=cleanCounts(s.pending);
 Object.values(s.days).forEach(rec=>{if(!rec||typeof rec!=="object")return;
  rec.need=cleanCounts(rec.need);rec.carry=cleanCounts(rec.carry);
  rec.done=cleanCounts(rec.done);rec.counts=cleanCounts(rec.counts);
  rec.partialBase=cleanCounts(rec.partialBase);
  Object.keys(rec.carry).forEach(m=>{rec.carry[m]=Math.min(rec.carry[m],rec.need[m]||0);
   if(!rec.carry[m])delete rec.carry[m]})});
 const tk=todayKey();
 if(s.lastSeen&&s.lastSeen>tk){
  /* Future record (clock ahead / merged): keep it, but do not let it
     freeze debt. Rewind lastSeen to the latest day that is not future;
     initDay augments the future day with real carry when it arrives. */
  const past=Object.keys(s.days).filter(k=>k<=tk).sort();
  s.lastSeen=past.length?past[past.length-1]:tk;
  if(!s.days[tk]){initDay(tk,Object.assign({},s.pending));save();return _done(s)}
 }
 if(!s.lastSeen){s.lastSeen=tk;initDay(tk,Object.assign({},s.pending));save();return _done(s)}
 if(s.lastSeen<tk){
  let d=parseKey(s.lastSeen),guard=0;
  while(keyOf(d)<tk&&guard++<370){
   const k=keyOf(d);
   if(!s.days[k])initDay(k,Object.assign({},s.pending));
   const rec=s.days[k],pend={};
   Object.entries(rec.need).forEach(([mode,n])=>{
    const left=n-(rec.done[mode]||0);if(left>0)pend[mode]=left});
   s.pending=pend;
   d=addDays(d,1);
  }
  s.lastSeen=tk;
  initDay(tk,Object.assign({},s.pending));
  save();
 }else if(!s.days[tk]){initDay(tk,Object.assign({},s.pending));save()}
 return _done(s);
 function initDay(k,carry){
  const sched={};scheduledOn(parseKey(k)).forEach(mode=>{sched[mode]=(sched[mode]||0)+1});
  /* Partial progress: scan back per mode past closed weekend days
     (empty counts) to the latest real count/partial for unfinished work. */
  const prevPartial={};
  const prevKeys=Object.keys(s.days).filter(x=>x<k).sort().reverse();
  for(const pk of prevKeys){const pr=s.days[pk];
   Object.keys(Object.assign({},pr.counts||{},pr.partialBase||{})).forEach(mode=>{
    if(prevPartial[mode]!=null)return;
    if((pr.done[mode]||0)>=(pr.need[mode]||0)&&pr.need[mode])return;
    const v=(pr.credited&&pr.credited[mode]>0)?((pr.counts&&pr.counts[mode])||0):((pr.counts&&pr.counts[mode])||(pr.partialBase&&pr.partialBase[mode])||0);
    if(v>0)prevPartial[mode]=v});
  }
  if(s.days[k]){const rec=s.days[k];
   Object.entries(carry).forEach(([mode,n])=>{
    rec.need[mode]=Math.max(rec.need[mode]||0,(sched[mode]||0)+n);
    rec.carry[mode]=Math.max(rec.carry[mode]||0,Math.min(n,rec.need[mode]))});
   rec.partialBase=rec.partialBase||{};
   Object.entries(prevPartial).forEach(([mode,v])=>{
    if(rec.partialBase[mode]==null&&rec.need[mode])rec.partialBase[mode]=v});
   return}
  const need=Object.assign({},sched);
  Object.entries(carry).forEach(([mode,n])=>{need[mode]=(need[mode]||0)+n});
  const partial={};Object.entries(prevPartial).forEach(([mode,v])=>{
   if(need[mode])partial[mode]=v});
  s.days[k]={need,carry:Object.assign({},carry),done:{},counts:{},partialBase:partial,at:Date.now()};
 }
}
function todayRec(){const s=state();return s.days[todayKey()]}
function requiredToday(){return Object.keys(todayRec().need)}
function carryToday(){return Object.keys(todayRec().carry)}
function doneToday(mode){const r=todayRec();return (r.done[mode]||0)>=(r.need[mode]||0)&&!!r.need[mode]}
function skipped(){return meta().scheduleSkip===todayKey()}
function isWeekend(){const d=nowDate().getDay();return d===0||d===6}
function free(){return isWeekend()||skipped()}
function allowed(mode){
 if(mode==="assignments"||mode==="longform")return true; /* 과제 always open daily (2026-12-28); Thu 과제 / Tue Long-form stay required */
 if(["clause","modifier","story"].includes(mode)&&!b1Open())return false;
 if(free())return true;
 if(!MODES[mode])return true;
 return requiredToday().includes(mode)||(MODES[mode].days||[]).includes(nowDate().getDay());
}
function unlockText(mode){
 if(free())return"";
 const m=MODES[mode];if(!m)return"";
 if(m.days.includes(nowDate().getDay()))return"today";
 for(let i=1;i<=7;i++){
  const d=addDays(nowDate(),i);
  if(d.getDay()===0||d.getDay()===6)return DAYNAME[d.getDay()]+" (weekend, free)";
  if(m.days.includes(d.getDay()))return DAYNAME[d.getDay()];
 }
 return"the weekend";
}
function lockToast(mode){
 const m=MODES[mode];
 if(window.toast)toast("🔒 "+(m?m.label:mode)+" unlocks "+unlockText(mode)+" — strict schedule, no override");
}
function markDone(mode){
 const rec=todayRec();
 if(!rec.need[mode]||(rec.done[mode]||0)>=rec.need[mode])return false;
 rec.done[mode]=(rec.done[mode]||0)+1;rec.at=Date.now();
 if(rec.carry[mode]&&rec.done[mode]>=rec.carry[mode]){
  const sc=state();sc.tombstone=sc.tombstone||{};
  sc.tombstone[mode]=todayKey()} /* epoch tombstone: debt cleared here */
 save();
 if(window.toast)toast("✓ "+MODES[mode].label+" session done"+(rec.need[mode]>1?" ("+rec.done[mode]+"/"+rec.need[mode]+")":" for today"));
 injectToday(true);paintLocks();
 return true;
}
function countProgress(mode,totalToday){
 const rec=todayRec(),need=MODES[mode]&&MODES[mode].count;
 if(!need||!rec.need[mode]||doneToday(mode))return;
 rec.credited=rec.credited||{};
 const base=(rec.partialBase&&rec.partialBase[mode])||0;
 /* Watermark: sessions already credited from this count pool are
    subtracted, so re-polling the same total never double-credits. */
 let prog=base+(totalToday||0)-(rec.credited[mode]||0)*need;
 if(prog<0)prog=0;
 while(prog>=need&&(rec.done[mode]||0)<rec.need[mode]){
  prog-=need;rec.credited[mode]=(rec.credited[mode]||0)+1;markDone(mode)}
 const finalCount=doneToday(mode)?0:prog;
 /* Changed guard: the 2s poll must not save or rebuild HTML when
    nothing moved (markDone already saved/injected on credit). */
 if(rec.counts[mode]!==finalCount){
  rec.counts[mode]=finalCount;save();injectToday(true);
 }
}
function pollCounted(){
 try{
  const rec=todayRec(),m=meta(),xp=m.xpModes||{};
  const counts=(xp.date===todayKey()&&xp.counts)||{};
  ["clause","modifier","predict","speak","mistakes","read"].forEach(mode=>{
   if(rec.need[mode]&&!doneToday(mode))countProgress(mode,counts[mode]||0);
  });
  /* end-screen backups + mistakes all-clear */
  const clauseBox=$id("clauseBox"),modBox=$id("modifierBox"),ms=$id("ms");
  const domMark=(mode,present)=>{
   const key="dom_"+mode;
   if(present&&!rec[key]){rec[key]=1;save();markDone(mode)}
   if(!present&&rec[key]){delete rec[key];save()}
  };
  domMark("clause",!!(clauseBox&&/Clause Combiner complete/.test(clauseBox.textContent||"")));
  domMark("modifier",!!(modBox&&/Noun-Modifier complete/.test(modBox.textContent||"")));
  domMark("mistakes",!!(ms&&(/Drill finished/.test(ms.textContent||"")||/All clear/.test(ms.textContent||""))));
 }catch(e){}
}
/* ---------- completion detection ---------- */
function assignmentModeFromLabel(label){
 const title=String(label||"").replace(/^After 과제( review)? · /,"").replace(/ \(not yet\)$/,"");
 const list=window.__KSB_ASSIGNMENTS||[];
 const a=list.find(x=>x.title===title);
 return a&&a.section==="long"?"longform":"assignments";
}
function hookCompletion(){
 const app=window.__ksbApp;if(!app||app.__schedHooked)return;
 app.__schedHooked=true;
 const origAward=app.awardXP;
 app.awardXP=function(n,anchor,opts){
  const r=origAward.call(app,n,anchor,opts);
  try{
   if(opts&&opts.round){
    if(opts.mode==="diary")markDone("diary");
    else if(opts.mode==="story")markDone("story");
    /* course/assignments/game via autoSnap labels (exact, no double-count) */
   }
  }catch(e){}
  return r;
 };
 const origSnap=window.autoSnap;
 if(origSnap&&!window.__schedSnapHooked){
  window.__schedSnapHooked=true;
  window.autoSnap=function(label){
   try{
    const L=String(label||"");
    if(L.startsWith("After 과제")&&!L.endsWith("(not yet)"))markDone(assignmentModeFromLabel(L));
    else if(L.startsWith("After Lesson")||L.startsWith("After B1 Entry Test")||L.startsWith("After Lock-In"))markDone("course");
    else if(L.startsWith("After mission")||L.startsWith("After corrupted mission"))markDone("game");
   }catch(e){}
   return origSnap(label);
  };
 }
 setInterval(pollCounted,2000);
}
/* ---------- Today card on Home ---------- */
function modeBtn(mode){
 const rec=todayRec(),done=doneToday(mode),need=MODES[mode]&&MODES[mode].count;
 const inst=rec.need[mode]>1?" ×"+rec.need[mode]:"";
 const prog=need&&!done?" "+Math.min(rec.counts[mode]||0,need)+"/"+need:"";
 return `<button class="btn ${done?"sched-done":"ghost"}" type="button" data-sched-go="${mode}">${done?"✓ ":""}${E(modeLabel(mode))}${inst}${prog}</button>`;
}

/* ---------- missed-work debt view ----------
   Debt-first allocation: sessions done today pay carried debt first.
   Origin/age approximated by walking history back while the mode persists
   in carry; recurring modes make exact origin ambiguous, so label "since". */
function modeLabel(mode){return (MODES[mode]&&MODES[mode].label)||mode}
function debtInfo(){
 const rec=todayRec(),s=state(),tk=todayKey(),rows=[];
 let debtTotal=0,remainingTotal=0,todayNew=0;
 Object.keys(rec.need).forEach(mode=>{
  const need=rec.need[mode]||0,done=Math.min(rec.done[mode]||0,need);
  const carry=Math.min(rec.carry[mode]||0,need);
  const remaining=need-done;
  const debtLeft=Math.max(0,carry-done);
  const newLeft=Math.max(0,remaining-debtLeft);
  debtTotal+=debtLeft;remainingTotal+=remaining;todayNew+=newLeft;
  if(debtLeft>0){
   let since=null;const keys=Object.keys(s.days).filter(k=>k<tk).sort().reverse();
   for(const k of keys){const r=s.days[k];
    if(r&&((r.carry&&r.carry[mode])||((r.need[mode]||0)-(r.done[mode]||0)>0&&k<tk))){since=k}
    else break}
   rows.push({mode,debtLeft,remaining,since});
  }
 });
 rows.sort((a,b)=>b.debtLeft-a.debtLeft);
 let tomorrow=addDays(nowDate(),1);
 while(tomorrow.getDay()===0||tomorrow.getDay()===6)tomorrow=addDays(tomorrow,1);
 const tomorrowNew=scheduledOn(tomorrow).length;
 return{rows,debtTotal,remainingTotal,todayNew,tomorrowNew,
  forecast:remainingTotal+tomorrowNew,tomorrowName:DAYNAME[tomorrow.getDay()]};
}
function debtHTML(){
 const info=debtInfo();
 if(!info.debtTotal)return "";
 const age=k=>{if(!k)return"earlier";
  const d=Math.round((parseKey(todayKey())-parseKey(k))/864e5);
  return "since "+k+(d>0?" ("+d+" day"+(d===1?"":"s")+" ago)":"")};
 const rows=info.rows.map(r=>`<li><span class="debt-mode">${E(modeLabel(r.mode))} ×${r.debtLeft}</span>
  <span class="debt-meta">carried ${E(age(r.since))} · ${r.remaining} left for this mode today</span>
  <button class="btn sm" type="button" data-sched-go="${E(r.mode)}">Do it</button></li>`).join("");
 return `<div class="debt-box" id="debtView"><h3>Carried over</h3>
  <p><span class="debt-total">${info.debtTotal} carried session${info.debtTotal===1?"":"s"}</span>
  <span class="debt-meta"> · ${info.todayNew} new left today · ${info.remainingTotal} left in total.
  Sessions done today count toward carried work first.</span></p>
  <ul class="debt-rows">${rows}</ul>
  <p class="debt-meta">If none of it is done before ${E(info.tomorrowName)}, it starts with ${info.forecast} item${info.forecast===1?"":"s"} (${info.remainingTotal} left today + ${info.tomorrowNew} new). Anything still unfinished moves to the next weekday.</p></div>`;
}
function todayHTML(){
 const d=nowDate(),day=d.getDay(),rec=todayRec();
 const rows=WEEK.map(w=>`<div class="sched-row${w.day===day?" on today":""}"${w.day===day?' aria-current="date" aria-label="Today, '+w.name+'"':""}><b>${w.name}</b><span>${[...new Set(w.modes.map(subMode))].map(m=>E(MODES[m].label)+(w.modes.map(subMode).filter(x=>x===m).length>1?" ×"+w.modes.map(subMode).filter(x=>x===m).length:"")).join(" + ")}</span>${w.day===day?'<span class="badge">Today</span>':""}</div>`).join("")
  +`<div class="sched-row${isWeekend()?" on today":""}"${isWeekend()?' aria-current="date" aria-label="Today, weekend"':""}><b>Sat / Sun</b><span>Free — everything unlocked, no guilt</span>${isWeekend()?'<span class="badge">Today</span>':""}</div>`;
 const carry=carryToday();
 const carryNote=debtHTML();
 const reqModes=requiredToday();
 const needList=reqModes.length?`<p class="abg-en">Complete: ${reqModes.map(m=>E(modeLabel(m))+(rec.need[m]>1?" ×"+rec.need[m]:"")+((MODES[m]&&MODES[m].need)?" ("+E(MODES[m].need)+")":"")+(doneToday(m)?" ✓":"")).join(" · ")}</p>`:"";
 let head,body,actions="";
 if(isWeekend()){
  head="Weekend — everything unlocked";
  body=`<p class="abg-en">No schedule today. Do anything, or nothing.${carry.length?" Carried work below can be done today, or it moves to Monday.":""}</p>${carryNote}${needList}`;
  if(requiredToday().length)actions=`<div class="actions">${requiredToday().map(modeBtn).join("")}</div>`;
 }else if(skipped()){
  head=DAYNAME[day]+" skipped — everything unlocked today";
  body=`<p class="abg-en">Schedule resumes next weekday. Unfinished required sessions carry over to the next weekday.</p>${carryNote}${needList}`;
  actions=`<div class="actions">${requiredToday().map(modeBtn).join("")}</div>`;
 }else{
  const allDone=requiredToday().every(m=>doneToday(m));
  head="Today: "+scheduledOn(d).map(modeLabel).join(" + ")+(allDone?" — all done ✓":"");
  body=`<p class="abg-en">Other scheduled modes stay locked today. Always open: dictation, 과제 (required Thu; Long-form Tue), B1 Entry Test, Saved, Stats, Strengths, Backup.</p>${carryNote}${needList}`;
  actions=`<div class="actions">${requiredToday().map(modeBtn).join("")}
    <button class="btn ghost" type="button" id="schedSkipBtn">Skip today</button></div>
    <p class="hint skip-note">Skip unlocks today's schedule locks only. Unfinished required work carries to the next weekday.</p>`;
 }
 const bench=d.getDate()===1
  ?`<p class="abg-note">📅 Monthly benchmark is today — it's on this Home screen below.</p>`
  :`<p class="abg-note">📅 Monthly benchmark is always on this Home screen below; it updates on the 1st.</p>`;
 const sig=schedSig();
 return `<div class="card sched-today" id="schedToday" data-sched-sig="${E(sig)}">
  <span class="eyebrow">🗓️ Weekday schedule · strict</span>
  <h2 style="font-size:1.3rem;margin:6px 0">${E(head)}</h2>${body}${bench}${actions}
  <div class="sched-week">${rows}</div>
  <p class="abg-note sched-date-note">${E(dateSourceNote())}</p></div>`;
}
function schedSig(){
 const rec=todayRec();
 return [todayKey(),free()?"free":"locked",skipped()?"skip":"",b1Open()?"b1":"a2",
  requiredToday().map(m=>m+(rec.done[m]||0)+"/"+rec.need[m]+"c"+(rec.carry[m]||0)+":"+(rec.counts[m]||0)).join(",")].join("-");
}
function injectToday(force){
 const grid=$id("dashGrid");if(!grid)return;
 const old=$id("schedToday");
 /* Sig first: no HTML built at all when the card is already current. */
 if(old&&old.dataset.schedSig===schedSig())return;
 const wrap=document.createElement("div");wrap.innerHTML=todayHTML();
 const card=wrap.firstChild;
 if(old)old.replaceWith(card);else grid.appendChild(card);
 const skip=$id("schedSkipBtn");if(skip)skip.onclick=openSkip;
 card.querySelectorAll("[data-sched-go]").forEach(b=>b.onclick=()=>goMode(b.dataset.schedGo));
}
function goMode(mode){
 const app=window.__ksbApp;if(!app)return;
 if(mode==="course"){app.showScreen("course");return}
 if(mode==="longform"||mode==="assignments"){
  app.showScreen("assignments");
  if(mode==="longform"){const _g=window.__ksbNavGen;setTimeout(()=>{if(window.__ksbNavGen!==_g||window.__screen!=="assignments")return;const c=document.querySelector('[data-asg-filter="long"]');if(c&&!c.classList.contains("on"))c.click()},350)}
  return;
 }
 app.showScreen("practice/"+mode);
}

/* ---------- First-use date/time confirmation (once, persisted) ---------- */
function scheduleConfirmed(){return !!meta().scheduleConfirmed}
let confirmModal=null,confirmTimer=null;
function fmtConfirmDate(d){
 return d.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})
  +" · "+d.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
}
function paintConfirm(){
 if(!confirmModal)return;
 const when=confirmModal.querySelector("#schedConfirmWhen");
 const src=confirmModal.querySelector("#schedConfirmSource");
 if(when)when.textContent=fmtConfirmDate(nowDate());
 const wk=confirmModal.querySelector("#schedConfirmWeek");
 if(wk)wk.textContent=b1Open()
  ?"Mon Course+Clause Combiner · Tue Long-form+Diary · Wed Story Chain+Speak · Thu 과제+Noun-Modifier+Predict · Fri Game+Diary+Mistakes · Weekends free. 과제 is always open (required Thu). Missed sessions move to the next day."
  :"Mon Course+Predict · Tue Long-form+Diary · Wed Read+Speak · Thu 과제+Predict (Noun-Modifier locked until B1) · Fri Game+Diary+Mistakes · Weekends free. Clause, Story and Noun-Modifier replace Predict/Read after B1 unlock. 과제 is always open (required Thu). Missed sessions move to the next day.";
 if(src)src.textContent=dateSourceNote()+(verifiedDate?" · Timezone: "+SCHED_TZ:"");
}
function openConfirm(){
 if(scheduleConfirmed())return;
 if(!confirmModal){
  confirmModal=document.createElement("div");confirmModal.className="sched-modal";confirmModal.id="schedConfirmModal";
  confirmModal.innerHTML=`<div class="sched-backdrop"></div>
   <div class="sched-dialog" role="dialog" aria-modal="true" aria-labelledby="schedConfirmTitle">
    <h2 id="schedConfirmTitle">🗓️ Confirm date &amp; time</h2>
    <p class="abg-en">Before the strict weekday schedule starts, check this is correct. This screen shows once only.</p>
    <p class="sched-phrase" id="schedConfirmWhen"></p>
    <p class="abg-note" id="schedConfirmSource"></p>
    <p class="abg-en" id="schedConfirmWeek"></p>
    <p class="abg-note">Wrong? Fix this device's clock or go online, then recheck.</p>
    <div class="actions">
     <button class="btn primary" id="schedConfirmBtn" type="button">Correct — start schedule</button>
     <button class="btn ghost" id="schedRecheckBtn" type="button">Recheck online</button>
    </div></div>`;
  document.body.appendChild(confirmModal);
  confirmModal.querySelector("#schedRecheckBtn").onclick=async()=>{
   await verifyDateOnline();paintConfirm();injectToday(true);
  };
  confirmModal.querySelector("#schedConfirmBtn").onclick=()=>{
   const m=meta(),tk=todayKey();
   m.scheduleConfirmed={at:Date.now(),date:tk,tz:SCHED_TZ,verified:!!verifiedDate,
    source:verifiedDate?verifiedDate.source:"device clock"};
   /* Schedule starts at confirmation: no retroactive missed days. Keep
      today's record if it already exists (existing user, same day). */
   const sc=m.schedule;
   if(!sc||sc.lastSeen!==tk||!sc.days||!sc.days[tk]){
    const need0={};scheduledOn(nowDate()).forEach(x=>{need0[x]=(need0[x]||0)+1});
    m.schedule={days:{},pending:{},lastSeen:tk};
    m.schedule.days[tk]={need:need0,carry:{},done:{},counts:{},partialBase:{}};
   }
   save();
   if(window.autoSnap)autoSnap("Schedule date confirmed · "+tk);
   closeConfirm();injectToday(true);paintLocks();guardScreen();
   if(window.toast)toast("Schedule started — "+DAYNAME[nowDate().getDay()]);
  };
 }
 confirmModal.hidden=false;paintConfirm();
 clearInterval(confirmTimer);confirmTimer=setInterval(paintConfirm,1000);
 setTimeout(()=>{const b=confirmModal.querySelector("#schedConfirmBtn");if(b)b.focus()},60);
}
function closeConfirm(){
 if(confirmModal)confirmModal.hidden=true;
 clearInterval(confirmTimer);confirmTimer=null;
}

/* ---------- Skip today confirmation (exact phrase, every time) ---------- */
const SKIP_PHRASE="I confirm to skip this day";
let modal=null;
function openSkip(){
 if(!modal){
  modal=document.createElement("div");modal.className="sched-modal";modal.id="schedSkipModal";
  modal.innerHTML=`<div class="sched-backdrop" data-sched-cancel></div>
   <div class="sched-dialog" role="dialog" aria-modal="true" aria-labelledby="schedSkipTitle">
    <h2 id="schedSkipTitle">Skip today?</h2>
    <p class="abg-en">This unlocks today's schedule locks only — B1 content stays locked until the B1 Entry Test is passed. Unfinished required sessions carry to the next weekday. You can still do them today.</p>
    <p class="abg-en">Type exactly:</p>
    <p class="sched-phrase">${SKIP_PHRASE}</p>
    <input id="schedSkipInput" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type the confirmation phrase">
    <div class="actions">
     <button class="btn primary" id="schedSkipConfirm" type="button" disabled>Skip today</button>
     <button class="btn ghost" type="button" data-sched-cancel>Cancel</button>
    </div></div>`;
  document.body.appendChild(modal);
  const input=modal.querySelector("#schedSkipInput"),confirm=modal.querySelector("#schedSkipConfirm");
  input.addEventListener("input",()=>{confirm.disabled=input.value.trim()!==SKIP_PHRASE});
  input.addEventListener("keydown",e=>{if(e.key==="Enter"&&input.value.trim()===SKIP_PHRASE)confirm.click()});
  modal.querySelectorAll("[data-sched-cancel]").forEach(b=>b.onclick=closeSkip);
  confirm.onclick=()=>{
   if(input.value.trim()!==SKIP_PHRASE)return;
   meta().scheduleSkip=todayKey();save();
   if(window.autoSnap)autoSnap("Skipped schedule day · "+todayKey());
   closeSkip();injectToday(true);paintLocks();try{if(window.__ksbApp&&window.__ksbApp.renderDashboard)window.__ksbApp.renderDashboard()}catch(e){}
   if(window.toast)toast("Today skipped — schedule unlocked for today; unfinished work carries to the next weekday");
  };
  modal.addEventListener("keydown",e=>{if(e.key==="Escape")closeSkip()});
 }
 modal.hidden=false;
 const input=modal.querySelector("#schedSkipInput");
 input.value="";modal.querySelector("#schedSkipConfirm").disabled=true;
 setTimeout(()=>input.focus(),50);
}
function closeSkip(){if(modal)modal.hidden=true}

/* ---------- lock painting ---------- */
function screenMode(screen){
 if(screen==="course")return"course";
 if(screen==="build")return"build";
 if(screen==="conversation")return"conversation";
 if(screen==="reading")return"reading";
 if(screen==="assignments")return"assignments"; /* 과제 always open */
 return null;
}
function tabMode(tab){return ALWAYS_TABS.includes(tab)?null:tab}
function dashMode(act){
 if(act==="saved")return null;
 if(act==="resume")return"session";
 if(act==="assignments")return screenMode("assignments");
 if(MODES[act])return act;
 return null;
}
function paintLocks(){
 document.querySelectorAll("[data-tab]").forEach(b=>{
  const mode=b.dataset.tab;
  if(ALWAYS_TABS.includes(mode))return;
  const locked=!allowed(mode);
  if(b.classList.contains("sched-locked")!==locked)b.classList.toggle("sched-locked",locked);
  if(locked){if(b.getAttribute("aria-disabled")!=="true")b.setAttribute("aria-disabled","true");
   const _t="Unlocks "+unlockText(mode);if(b.title!==_t)b.title=_t}
  else{if(b.hasAttribute("aria-disabled"))b.removeAttribute("aria-disabled");if(b.title)b.removeAttribute("title")}
  let lock=b.querySelector(".sched-lock");
  if(locked&&!lock){lock=document.createElement("span");lock.className="sched-lock";lock.textContent="🔒";lock.setAttribute("aria-hidden","true");b.appendChild(lock)}
  if(!locked&&lock)lock.remove();
 });
 document.querySelectorAll("[data-screen]").forEach(b=>{
  const mode=screenMode(b.dataset.screen);
  if(!mode)return;
  const locked=!allowed(mode);
  if(b.classList.contains("sched-locked")!==locked)b.classList.toggle("sched-locked",locked);
  if(locked){const _t="Unlocks "+unlockText(mode);if(b.title!==_t)b.title=_t}
  else if(b.title&&/Unlocks/.test(b.title))b.removeAttribute("title");
 });
  document.querySelectorAll("[data-dash],[data-sub],[data-mode],[data-screen]").forEach(b=>{
   const act=b.dataset.dash||b.dataset.sub||b.dataset.mode||b.dataset.screen;
   const mode=dashMode(act)||screenMode(act);if(!mode)return;
   const locked=!allowed(mode);
   if(b.classList.contains("sched-locked")!==locked)b.classList.toggle("sched-locked",locked);
   if(locked){if(b.getAttribute("aria-disabled")!=="true")b.setAttribute("aria-disabled","true");
    const _t="Unlocks "+unlockText(mode);if(!b.title||/Unlocks/.test(b.title)){if(b.title!==_t)b.title=_t}}
   else{if(b.hasAttribute("aria-disabled"))b.removeAttribute("aria-disabled");
    if(b.title&&/Unlocks/.test(b.title))b.removeAttribute("title")}
   let lock=b.querySelector(":scope > .sched-lock");
   if(locked&&!lock){lock=document.createElement("span");lock.className="sched-lock";lock.setAttribute("aria-hidden","true");lock.textContent="🔒";b.appendChild(lock)}
   if(!locked&&lock)lock.remove();
  });
}

/* ---------- gating (capture, before app handlers; no override) ---------- */
document.addEventListener("click",e=>{
 if(free())return;
 const t=e.target.closest?e.target:null;if(!t)return;
 const blockMode=mode=>{
  if(mode&&!allowed(mode)){e.preventDefault();e.stopPropagation();lockToast(mode);return true}
  return false;
 };
 const sub=t.closest("[data-sub]");
 if(sub){
  const v=sub.dataset.sub;
  if(v==="practice"){
   const _g150=window.__ksbNavGen;setTimeout(()=>{if(window.__screen!=="practice"||window.__ksbNavGen!==_g150)return;
    const sel=document.querySelector('.tab[aria-selected="true"]');
    const mode2=sel?tabMode(sel.dataset.tab):null;
    if(mode2&&!allowed(mode2)){
     const first=requiredToday().find(m=>document.querySelector(`[data-tab="${m}"]`));
     if(first)document.querySelector(`[data-tab="${first}"]`).click();
    }
   },150);
  }else if(blockMode(screenMode(v)))return;
 }
 const modeCard=t.closest("[data-mode]");
 if(modeCard&&blockMode(modeCard.dataset.mode))return;
 const tryIt=t.closest("[data-try]");
 if(tryIt){const v=tryIt.dataset.try||"";
  if(blockMode(v.startsWith("skill:")?v.slice(6):"build"))return}
 if(t.closest("[data-practice],[data-adp-feat]")&&blockMode("predict"))return;
 if(t.closest("[data-sopen],#qOpen")&&blockMode("build"))return;
 if(t.closest("#pgFocus,#hubStart,#hubFresh,#rsAgain,#ankiRustyStart,#ankiWeeklyBtn,#ankiWeeklyStart")&&blockMode("session"))return;
 if(t.closest("#rsMistakes,#mistakesBtn")&&blockMode("mistakes"))return;
 if(t.closest("#gameBtn")&&blockMode("game"))return;
 if(t.closest("#sayItBtn")&&blockMode("speak"))return;
 if(t.closest("#practiceThisBtn")&&blockMode("type"))return;
 if(t.closest("[data-sri]")&&!t.closest(".vd-search-item")){e.preventDefault();e.stopPropagation();
  if(window.toast)toast("🔒 Search is view-only on weekdays — strict schedule");return}
 const tab=t.closest("[data-tab]");
 if(tab){const mode=tabMode(tab.dataset.tab);
  if(mode&&!allowed(mode)){e.preventDefault();e.stopPropagation();lockToast(mode);return}}
 /* 과제 filter/open: always open daily, no weekday guard (2026-12-28) */
 const dash=t.closest("[data-dash]");
 if(dash){const mode=dashMode(dash.dataset.dash);
  if(mode&&!allowed(mode)){e.preventDefault();e.stopPropagation();lockToast(mode);return}}
 const resume=t.closest("[data-resume],[data-restart]");
 if(resume){const surface=resume.dataset.resume||resume.dataset.restart;
  const mode=surface==="builder"?"build":dashMode(surface);
  if(mode&&!allowed(mode)){e.preventDefault();e.stopPropagation();lockToast(mode);return}}
 if(t.closest("#homeGameCard")&&!allowed("game")){
  e.preventDefault();e.stopPropagation();lockToast("game");return}
 const scr=t.closest("[data-screen]");
 if(scr){const mode=screenMode(scr.dataset.screen);
  if(mode&&!allowed(mode)){e.preventDefault();e.stopPropagation();lockToast(mode);return}
  if(scr.dataset.screen==="practice"){
   const _g150=window.__ksbNavGen;setTimeout(()=>{if(window.__screen!=="practice"||window.__ksbNavGen!==_g150)return;
    const sel=document.querySelector('.tab[aria-selected="true"]');
    const mode2=sel?tabMode(sel.dataset.tab):null;
    if(mode2&&!allowed(mode2)){
     const first=requiredToday().find(m=>document.querySelector(`[data-tab="${m}"]`));
     if(first)document.querySelector(`[data-tab="${first}"]`).click();
     else{try{window.__ksbApp.showScreen("home")}catch(err){}lockToast(mode2)}
    }
   },120);
  }}
},true);
document.addEventListener("keydown",e=>{
 if(free())return;
 if(e.key==="Enter"&&e.target&&e.target.id==="searchInput"&&
  !document.querySelector(".sr-item.sel.vd-search-item")){
  e.preventDefault();e.stopPropagation();
  if(window.toast)toast("🔒 Search is view-only on weekdays — strict schedule");return}
 const tab=e.target.closest?e.target.closest(".tab"):null;if(!tab)return;
 if(!["ArrowRight","ArrowLeft","Home","End"].includes(e.key))return;
 const tabs=[...document.querySelectorAll(".tab:not([hidden])")];
 const i=Math.max(0,tabs.findIndex(b=>b.dataset.tab===tab.dataset.tab));
 let n=-1;
 if(e.key==="ArrowRight")n=(i+1)%tabs.length;
 else if(e.key==="ArrowLeft")n=(i-1+tabs.length)%tabs.length;
 else if(e.key==="Home")n=0;else n=tabs.length-1;
 const mode=tabMode(tabs[n].dataset.tab);
 if(mode&&!allowed(mode)){e.preventDefault();e.stopPropagation();lockToast(mode)}
},true);
function guardScreen(){
 if(free())return;
 const mode=screenMode(window.__screen);
 if(mode&&!allowed(mode)){
  try{window.__ksbApp.showScreen("home")}catch(e){}
  lockToast(mode);return;
 }
 /* 과제 screen: always open, no forced Long-form filter */
 if(window.__screen==="practice"){
  const sel=document.querySelector('.tab[aria-selected="true"]');
  const mode2=sel?tabMode(sel.dataset.tab):null;
  if(mode2&&!allowed(mode2)){
   const first=requiredToday().find(m=>document.querySelector(`[data-tab="${m}"]`));
   if(first)document.querySelector(`[data-tab="${first}"]`).click();
   else{try{window.__ksbApp.showScreen("home")}catch(e){}lockToast(mode2)}
  }
 }
}
window.addEventListener("hashchange",()=>guardScreen());
try{
 const screensEl=$id("screens");
 if(screensEl&&window.MutationObserver)
  new MutationObserver(()=>{try{guardScreen()}catch(e){}})
   .observe(screensEl,{attributes:true,subtree:true,attributeFilter:["class","aria-selected"]});
}catch(e){}
hookCompletion();
verifyDateOnline().then(()=>{try{paintConfirm()}catch(e){}});
if(!scheduleConfirmed())setTimeout(openConfirm,150);
window.addEventListener("online",()=>{verifyDateOnline()});
try{state();injectToday(false);paintLocks();guardScreen();applyB1Visibility()}catch(e){}
setInterval(()=>{try{state();injectToday(false);paintLocks();guardScreen();applyB1Visibility()}catch(e){}},60000);
let _lockRaf=false;
document.addEventListener("click",()=>{if(_lockRaf)return;_lockRaf=true;
 requestAnimationFrame(()=>{_lockRaf=false;try{paintLocks()}catch(e){}})});
window.__ksbSchedule={allowed,free,skipped,isWeekend,requiredToday,carryToday,doneToday,unlockText,injectToday,openSkip,openConfirm,scheduleConfirmed,markDone,countProgress,state,nowDate,verifyDateOnline,MODES,WEEK,debtInfo,paintLocks};
})();
