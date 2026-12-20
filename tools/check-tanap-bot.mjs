import assert from 'node:assert/strict';
import fs from 'node:fs';
import {addressed, answer, identity, kyivDay, postId, tipFor, contextFor, needsModelFallback, register, seed, client, verify, tick} from './tanap-bot.mjs';
assert.equal(identity.name,'TanaP BOT');
assert(addressed('Кто такой Танапи?'));
assert.match(answer('Кто такой Танапи?'),/Могу объяснить/);
assert(addressed('помогите, пожалуйста'));
assert(addressed('Подскажите, пожалуйста, что значит Stagger?'));
assert(addressed('Подскажи как собрать саппорт'));
assert(addressed('Что такое Knockback?'));
assert(!addressed('Помогите посчитать ипотеку'));
assert(!addressed('Подскажите что приготовить на ужин'));
assert.match(answer('Подскажите, пожалуйста, что значит Stagger?'),/пошатывание/);
assert.match(answer('помогите, пожалуйста'),/Могу объяснить/);
assert(addressed('@TanaP BOT, что такое Knockback?'));
assert(addressed(' @Танапи: что такое CD?'));
assert(addressed('А если он падает?',true));
assert.match(answer('@TanaP что такое Knockback?'),/отбрасывание/);
assert.match(answer('@TanaP кто такая Гунко?'),/Гунко/);
assert.match(answer('@TanaP персонаж Луффи'),/несколько версий/);
assert.match(answer('@TanaP как предложить саппорт?'),/Предложить саппорт/);
assert.match(answer('@TanaP скажи точную дату следующего обновления'),/не угадываю/);
assert.match(answer('@TanaP xyzzzzzzz'),/Не нашёл точного ответа/);
assert.equal(kyivDay(new Date('2026-12-19T22:00:00Z')),'2026-12-20');
assert.equal(postId('tip:'+kyivDay(new Date('2026-12-19T12:00:00Z'))),postId('tip:2026-12-19'));
assert.notEqual(postId('tip:2026-12-19'),postId('tip:2026-12-20'));
assert(tipFor('2026-12-19').length>20);
console.log('PASS bot name, explicit requests, corpus answers, no rumor claims, deterministic Kyiv day dedup');
for(const [message,pattern] of [
 ['що такое CRIT',/вероятность крита/],
 ['Что такое tremor',/дрожь/],
 ['Что такое tremro?',/дрожь/],
 ['What is tremr?',/prevents the target/],
 ['Кто наносит больше урона раннерам',/Нусдзюро.*100%.*50%.*profile\/346/],
 ['Стоит ли мне начинать смотреть аниме Ван-Пис?',/East Blue/],
 ['а ну как дерьмовый мой тана пи скажи да весь ложь доложи Луччи ли всех сильнее сексуальнее и быстрее?',/дело вкуса/],
 ['Что такое гомосексуальность',/сексуальная ориентация/],
 ['Тана пи помоги',/Могу объяснить/],
 ['Где найти токен?',/черепка/],
 ['Где получить гемы?',/активность/],
 ['Кто такая Гунко?',/profile\/365/]
]){
 assert(addressed(message),message);
 assert.match(answer(message),pattern,message);
}
for(const message of ['Тана', 'Тана Пи, ты тут?', 'эй, тана-пи', 'Где ты, тана?', 'ну и тана пидор', 'тана пидор', 'А ну, Тана Пи!', '@Тана'])assert(addressed(message),message);
for(const message of ['Катана лежит', 'Не танаппии и не танатор', 'утана', 'пидор', 'привет'])assert(!addressed(message),message);
assert.match(answer('тана пидор'),/О чём поговорим/);
assert.doesNotMatch(answer('тана пидор'),/пидор/iu);
for(const [q,re] of [
 ['Тана пидор, что такое CRIT?',/шанс|вероятность/],
 ['Ну, Тана Пи, ты дебил, скажи что такое Tremor?',/дрожь/],
 ['Тана, бля, как найти токены?',/черепка/],
 ['Что такое CRIT, Тана?',/шанс|вероятность/],
 ['Тана, идиот, скажи, а это увеличивает урон?',/множитель/]
]){assert(addressed(q),q);assert.match(answer(q, q.includes('увеличивает')?'Что такое CRIT?':''),re,q);}
assert(needsModelFallback('Тана, дурак, объясни, почему я всегда ставлю дедлайны на понедельник?'));
assert(!needsModelFallback('Тана, ты тупой'));

assert.match(answer('А как дела, Тана?'),/На связи/);
assert.match(answer('Тана, что такое CRIT?'),/вероятность|шанс/);
assert.match(answer('А можно пример?','Тана что такое CRIT?'),/20%/);
assert.match(answer('а почему?','Что такое Tremor?'),/иммунитет/);
assert.match(answer('да','Луччи ли всех сильнее сексуальнее и быстрее?'),/Луччи/i);
assert(!addressed('А почему?'));
assert(!addressed('гандон'));
assert(addressed('@TanaP гандон'));
assert.match(answer('@TanaP гандон'),/Я тут/);
assert(!needsModelFallback('@TanaP гандон'));
assert(!needsModelFallback('Что такое Tremor?'));
assert(!needsModelFallback('А сколько длится?', 'Что такое Tremor?'));
assert(needsModelFallback('@TanaP подскажи как сыграть в этой ситуации?'));
assert(!addressed('спасибо',true));
assert(!addressed('И где мой ответ'));
assert.match(answer('И где мой ответ','Что такое tremor'),/дрожь/);
assert.match(answer('А какой цвет?','Кто такая Гунко?'),/красный/);
assert.match(answer('А это увеличивает урон?','Що таке CRIT'),/не его множитель/);
assert.match(answer('А сколько длится?','Что такое Tremor?'),/конкретного навыка/);
assert.doesNotMatch(answer('What is tremr?'),/undefined/);
assert.match(fs.readFileSync(new URL('../characters/ex/nusjuro-five-elders.html',import.meta.url),'utf8'),/\+100% урона по Runner/);
assert.match(fs.readFileSync(new URL('../characters/ex/nusjuro-five-elders.html',import.meta.url),'utf8'),/\+50% урона по Runner/);
const wf=fs.readFileSync(new URL('../.github/workflows/tanap-bot.yml',import.meta.url),'utf8');
assert.match(wf,/if: github\.ref == 'refs\/heads\/main'/);
assert.match(wf,/ref: refs\/heads\/production/);
assert.doesNotMatch(wf,/ref:.*default_branch/);
const slot=n=>'05d751dd-5bac-4152-82ee-'+String(n).padStart(12,'0');
const now=new Date('2026-12-20T07:00:00Z');
const row=(n,author,text,minutes,reply='')=>({id:slot(n),author,nick:author===identity.card?identity.name:'Test only',text,at:new Date(+now-minutes*60000).toISOString(),reply});
const original=row(1,'alpha','Что такое гомосексуальность',260);
const other=row(2,'beta','Что такое tremor',255);
const follow=row(3,'alpha','И где мой ответ',250);
const stray=row(4,'gamma','И где мой ответ',245);
const contextual=row(5,'delta','Кто наносит больше урона раннерам',210);
const orphan=row(6,'epsilon','Кто такая Гунко?',740);
const quote=row(7,'delta','А какой цвет?',205,orphan.id);
const fastExisting=row(8,'zeta','Что такое tremor',208);
const fastReply=row(9,identity.card,'Tremor — дрожь.',208,fastExisting.id);
const records=[original,other,follow,stray,contextual,orphan,quote,fastExisting,fastReply];
const openTurn=row(20,'alpha','Тана что такое CRIT?',33), botTurn=row(21,identity.card,'CRIT — шанс критического удара.',32,openTurn.id);
const ownExample=row(22,'alpha','А можно пример?',31), alienExample=row(23,'beta','А можно пример?',31);
const contextRows=[botTurn,openTurn,ownExample,alienExample];
assert.equal(contextFor(ownExample,contextRows)?.id,openTurn.id);
assert.equal(contextFor(alienExample,contextRows),null);
assert.equal(contextFor(ownExample,[openTurn,ownExample,alienExample])?.id,openTurn.id);
assert.equal(contextFor(alienExample,[openTurn,ownExample,alienExample]),null);
const extra=row(29,'alpha','и ещё, как найти токены?',32);
assert.equal(contextFor(extra,[openTurn,extra])?.id,openTurn.id);
assert(addressed(extra.text,false,openTurn.text));
assert.match(answer(extra.text,openTurn.text),/черепка/);
const plainQuestion=row(30,'alpha','Это повышает шансы в атаке?',32);
const directedElsewhere=row(31,'alpha','@Other каков шанс?',32);
const replyElsewhere=row(32,'beta','А какой шанс?',31,openTurn.id);
assert.equal(contextFor(plainQuestion,[openTurn,plainQuestion])?.id,openTurn.id);
assert(addressed(plainQuestion.text,false,openTurn.text));
assert.equal(contextFor(directedElsewhere,[openTurn,directedElsewhere]),null);
assert.equal(contextFor(replyElsewhere,[openTurn,replyElsewhere]),null);
assert.equal(contextFor({...ownExample,at:new Date(+now-20*60000).toISOString()},contextRows),null);
assert(addressed(ownExample.text,false,contextFor(ownExample,contextRows).text));
assert(!addressed(alienExample.text,false,contextFor(alienExample,contextRows)?.text));
const echo=row(24,identity.card,'Например, крит меняет вероятность попадания.',30,ownExample.id);
const linkedAgain=row(25,'alpha','А почему?',29,echo.id);
assert.equal(contextFor(linkedAgain,[...contextRows,echo])?.id,openTurn.id);
assert.match(answer(linkedAgain.text,contextFor(linkedAgain,[...contextRows,echo]).text),/20%/);


assert.equal(contextFor(follow,records).id,original.id);
assert.equal(contextFor(stray,records),null);
assert.equal(contextFor(quote,records),null,'ignore context outside 45 minutes');
const firestore=(r)=>({name:'/community_chat/'+r.id,fields:{authorId:{stringValue:r.author},nick:{stringValue:r.nick},text:{stringValue:r.text},replyTo:{stringValue:r.reply},createdAt:{timestampValue:r.at}}});
const sent=[];
const mock={
 uid:'local-bot',
 get:async k=>{
  if(k.startsWith('/player_profiles'))return {fields:{nickname:{stringValue:identity.name},avatarId:{integerValue:identity.avatar}}};
  if(k.startsWith('/community_card_settings'))return {fields:{cardId:{stringValue:identity.card}}};
  if(k.startsWith('/community_cards'))return {fields:{nick:{stringValue:identity.name}}};
  const r=records.find(v=>k==='/community_chat/'+v.id);return r?firestore(r):null;
 },
 query:async (collection)=>collection==='community_chat'?records.map(firestore).reverse():[],
 write:(path,fields)=>({path,fields}),
 commit:async ([w])=>{sent.push(w.fields);records.push({...row(99,identity.card,w.fields.text.stringValue,0,w.fields.replyTo.stringValue),id:w.path.split('/').at(-1)});}
};
assert.deepEqual(await tick(mock,{now,tips:false,maxReplies:3,delay:0}),{accepted:0,posted:'reply'});
assert.deepEqual(sent.map(x=>x.replyTo.stringValue),[other.id,follow.id,contextual.id]);
assert.match(sent[1].text.stringValue,/романтическое/);
assert.deepEqual(await tick(mock,{now,tips:false}),{accepted:0,posted:'none'});
console.log('PASS screenshot prompts, private author context, missed 4-hour schedule, bounded catch-up, no fast/worker duplicate, release gate');


const publicReply=row(10,'theta','Ищу короткий сериал, а длинные не успеваю смотреть.',44);
const unrelated=row(11,'other-author','Обычная беседа, не вопрос для бота.',43);
const custom=row(12,'theta','@TanaP на что обратить внимание при выборе?',42,publicReply.id);
const known=row(13,'iota','Что такое Tremor?',41);
records.push(publicReply,unrelated,custom,known);
const requests=[];
assert.deepEqual(await tick(mock,{now,tips:false,maxReplies:3,delay:0,cloudAnswer:async(data)=>{
 requests.push(data); return 'Выбирай короткий сезон и начни с одной серии.';
}}),{accepted:0,posted:'reply'});
assert.equal(requests.length,1);
assert.equal(requests[0].question,custom.text);
assert.deepEqual(requests[0].context,[{text:publicReply.text,at:publicReply.at}]);
assert.equal(sent.find(x=>x.replyTo.stringValue===custom.id).text.stringValue,'Выбирай короткий сезон и начни с одной серии.');
assert.match(sent.find(x=>x.replyTo.stringValue===known.id).text.stringValue,/дрожь/);
console.log('PASS optional provider runs only on the scoped unknown public question; known answers remain local');

if(!process.argv.includes('--emulator'))process.exit();
const project='demo-tanap-bot', pwd='OnlyForLocalEmulator-1234!';
const accounts=[
 await register({email:'bot@local.test',password:pwd,create:true,project}),
 await register({email:'member@local.test',password:pwd,create:true,project})
];
const db=client(accounts[0],project), user=client(accounts[1],project), uid=user.uid;
const sv=stringValue=>({stringValue}), iv=n=>({integerValue:String(n)});
const profile='/player_profiles/'+uid, userName='Bot Test Player', userCard='c31a43dd-c18d-44e5-a98e-b42cb0fca0ab';
await seed(db);await verify(db);await assert.rejects(verify(user));
await user.commit([
 user.write(profile,{nickname:sv(userName),payload:sv('{}'),avatarId:iv(0)}),
 user.write('/player_nicknames/bot test player',{uid:sv(uid)}),
 user.write('/player_nickname_changes/'+uid,{nick:sv(userName)},'lastAt'),
]);
await user.commit([
 user.write('/community_card_settings/'+uid,{cardId:sv(userCard)}),
 user.write('/community_card_owners/'+userCard,{uid:sv(uid)}),
 user.write('/community_cards/'+userCard,{nick:sv(userName),avatarId:iv(0)})
]);
await user.commit([user.write('/community_friend_requests/'+uid+'_'+db.uid,{fromUid:sv(uid),toUid:sv(db.uid),fromNick:sv(userName),toNick:sv(identity.name),fromCard:sv(userCard),toCard:sv(identity.card),status:sv('pending')},'createdAt')]);
const message='a8cc1198-b8f0-4792-b534-6372d415a807';
await user.commit([user.write('/community_chat/'+message,{nick:sv(userName),avatarId:iv(0),authorId:sv(userCard),text:sv('Подскажите, что значит Stagger?')},'createdAt'),user.write('/community_chat_rate/'+uid,{messageId:sv(message)},'lastAt')]);
await assert.rejects(user.commit([user.write('/community_chat/'+postId('fake'),{nick:sv(identity.name),avatarId:iv(identity.avatar),authorId:sv(identity.card),text:sv('Fake bot')},'createdAt'),user.write('/community_chat_rate/'+uid,{messageId:sv(postId('fake'))},'lastAt')]));
assert.deepEqual(await tick(db,{tips:false}),{accepted:1,posted:'reply'});
assert.deepEqual(await tick(db,{tips:false}),{accepted:0,posted:'none'});
const f=await user.get('/community_friend_requests/'+uid+'_'+db.uid);
assert.equal(f.fields.status.stringValue,'accepted');
await assert.rejects(user.query('community_chat',{limit:100}),e=>e.status===403,'ordinary account cannot use extended backlog');
await assert.rejects(db.query('community_chat',{limit:101}),e=>e.status===403,'even bot is capped at 100');
await assert.rejects(user.get('/community_chat/'+postId('reply:'+message)),e=>e.status===403,'ordinary account cannot bypass get restriction');
assert.equal((await db.get('/community_chat/'+postId('reply:'+message))).fields.replyTo.stringValue,message);
const chat=await user.query('community_chat',{limit:30});
const r=chat.find(ro=>ro.name.endsWith(postId('reply:'+message)));
assert.equal(r.fields.replyTo.stringValue,message);
assert.match(r.fields.text.stringValue,/пошатывание/);
console.log('PASS Firebase Auth/Firestore emulator: isolated bot profile, unauthorized impersonation denied, reply and idempotency, incoming friendship accepted');
