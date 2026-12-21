import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {register,client,seed,identity} from './tanap-bot.mjs';
const ctx=vm.createContext({});
vm.runInContext(await fs.readFile(new URL('../opbr-bot-fast.js',import.meta.url),'utf8'),ctx);
const {answer,replyId,contextual}=ctx.OPBRBotFast;
assert.match(contextual('а это влияет на урон?','Тана пидор, что такое CRIT?'),/шанс критического удара/);
assert.match(contextual('сколько длится?','Тана, что такое Tremor?'),/нет общей длительности/);
assert.equal(contextual('а это влияет на урон?','Тана, что такое Tremor?'),'');
assert.equal(contextual('а это влияет на урон?','а это влияет на урон?'),'');
assert.match(answer('помогите'),/фан-помощник/);
assert.match(answer('Подскажите, что такое Knockback?'),/отбрасывание/);
assert.match(answer('Подскажите пожалуйста, что значит HP?'),/здоровье/);
assert.match(answer('@TanaP BOT: ПОДСКАЖИ, ЧТО ТАКОЕ CD?'),/восстановления/);
assert.match(answer('Как собрать саппорт?'),/10 персонажей/);
assert.match(answer('що такое CRIT'),/вероятность крита/);
assert.match(answer('Что такое tremor'),/дрожь/);
assert.match(answer('Тана пи, що таке tremor?'),/дрожь/);
assert.match(answer('What is Tremor?'),/control effect/);
for(const q of ['Тана','Эй, Тана Пи!', 'Тана пидор', '@Тана, ты тут?'])assert.match(answer(q),/Я тут/);
for(const q of ['катана','пидор','Тана пидор какой лучший раннер?', 'это Тана?'])assert.equal(answer(q),'');
assert.match(answer('Тана, що таке tremor?'),/дрожь/);
assert.match(answer('Тана, что такое CD?'),/восстановления/);
assert.match(answer('Привет, Тана Пи: как дела?'),/На связи/);
assert.match(answer('Тана пидор, что такое CRIT?'),/вероятность крита/);
assert.match(answer('Эй, Тана Пи, ты дебил, скажи что такое Tremor?'),/дрожь/);
assert.equal(answer('пидор, что такое CRIT?'),'');
assert.equal(answer('Тана пидор это не ко мне, что такое CRIT?'),'');

assert.equal(answer('пишите всё что такое crit'),'');
assert.equal(answer('атака'),'');
assert.equal(answer('Плохая атака'),'');
assert.equal(replyId('bad'),'');
assert.equal(replyId('ffffffff-b8f0-4792-b534-6372d415a807'),'');
assert.equal(replyId('a8cc1198-b8f0-4792-b534-6372d415a807'),'ffffffff-b8f0-4792-b534-6372d415a807');
const fastRules=await fs.readFile(new URL('../firestore.rules',import.meta.url),'utf8');
for(const q of ['помогите','Подскажите, что такое Knockback?','Подскажите пожалуйста, что значит HP?','@TanaP BOT: ПОДСКАЖИ, ЧТО ТАКОЕ CD?','Как собрать саппорт?','що такое CRIT','Что такое tremor','What is Tremor?']){
 assert(fastRules.includes(JSON.stringify(answer(q))),'matching immutable server answer for '+q);
}
console.log('PASS exact known replies, natural RU help, no unrelated messages, same reviewed text shipped to Rules');

const calls=[];
const user='ClientTestAuth', sourceId='a8cc1198-b8f0-4792-b534-6372d415a810';
const fixtureNow=new Date().toISOString();
const ui=vm.createContext({
 AbortController,URL,Date,Set,Map,Promise,setTimeout,clearTimeout,
 OPBRPlayerConfig:{projectId:'opbrbase',accountSite:'https://opbrbase.web.app'},
 location:{origin:'https://opbrbase.web.app'},
 document:{hidden:false,addEventListener(){},removeEventListener(){}},
 OPBRAccountAPI:{local:true,session:()=>({id:user}),identity:async()=>({id:user,token:'test'})},
 OPBRPublicCard:{forChat:async()=>({id:'c31a43dd-c18d-44e5-a98e-b42cb0fca0ab',nick:'Test Player',avatarId:0})},
 fetch:async(url,opt)=>{
  const q=JSON.parse(opt.body);calls.push(q);
  return {ok:true,json:async()=>q.writes?{commitTime:fixtureNow}:[]};
 }
});
for(const js of ['opbr-bot-identity.js','opbr-bot-fast.js','opbr-community-api-core.js'])vm.runInContext(await fs.readFile(new URL('../'+js,import.meta.url),'utf8'),ui);
const core=ui.OPBRCommunityCore, stop=core.onChat(()=>{});
await new Promise(r=>setTimeout(r,0));calls.length=0;
for(const [text,id] of [['Подскажите, что такое CD?',sourceId],['Тана Пи кто админ','a8cc1198-b8f0-4792-b534-6372d415a811'],['а это влияет на урон?','a8cc1198-b8f0-4792-b534-6372d415a817']]){
 calls.length=0;
 await core.sendChat(text,id);
 const commits=calls.filter(x=>x.writes);
 assert.deepEqual(commits.map(x=>x.writes.length),[2]);
 assert.equal(commits[0].writes[0].update.fields.text.stringValue,text);
 assert.ok(commits[0].writes[0].update.name.endsWith('/'+id));
}
stop();
console.log('PASS chat sends and rate limits without creating replies');

if(!process.argv.includes('--emulator')) process.exit();

const project='demo-tanap-fast', pwd='OnlyForLocalEmulator-1234!';
const makeAccount=async s=>client(await register({email:s+'@local.test',password:pwd,create:true,project}),project);
const db=await makeAccount('bot');
await seed(db);
const sv=stringValue=>({stringValue}), iv=n=>({integerValue:String(n)});
async function member(label,card){
 const d=await makeAccount(label.toLowerCase().replaceAll(' ','_'));
 await d.commit([
  d.write('/player_profiles/'+d.uid,{nickname:sv(label),payload:sv('{}'),avatarId:iv(0)}),
  d.write('/player_nicknames/'+label.toLowerCase(),{uid:sv(d.uid)}),
  d.write('/player_nickname_changes/'+d.uid,{nick:sv(label)},'lastAt'),
 ]);
 await d.commit([
  d.write('/community_card_settings/'+d.uid,{cardId:sv(card)}),
  d.write('/community_card_owners/'+card,{uid:sv(d.uid)}),
  d.write('/community_cards/'+card,{nick:sv(label),avatarId:iv(0)})
 ]);
 return {d,label,card};
}
const u=await member('Fast Tester','c31a43dd-c18d-44e5-a98e-b42cb0fca0ab');
const source='a8cc1198-b8f0-4792-b534-6372d415a807';
const ordinary='/community_chat/'+source, fast='/community_chat/'+replyId(source);
const writes=[
 u.d.write(ordinary,{nick:sv(u.label),avatarId:iv(0),authorId:sv(u.card),text:sv('Тана Пи кто админ?')},'createdAt',{exists:false}),
 u.d.write('/community_chat_rate/'+u.d.uid,{messageId:sv(source)},'lastAt')
];
const denied=p=>assert.rejects(p,e=>e.status===403);
const reply={nick:sv(identity.name),avatarId:iv(identity.avatar),authorId:sv(identity.card),text:sv(answer('Что такое CRIT?')),replyTo:sv(source)};
await denied(u.d.commit([...writes,u.d.write(fast,reply,'createdAt',{exists:false})]));
assert.equal((await u.d.query('community_chat',{limit:30})).length,0);
await u.d.commit(writes);
const worker='a8cc1198-b8f0-4792-b534-6372d415a808';
await denied(db.commit([
 db.write('/community_chat/'+worker,reply,'createdAt',{exists:false}),
 db.write('/community_chat_rate/'+db.uid,{messageId:sv(worker)},'lastAt')
]));
const rows=await u.d.query('community_chat',{limit:30});
assert.equal(rows.length,1);
assert.match(rows[0].fields.text.stringValue,/кто админ/);
console.log('PASS emulator: ordinary chat works; cached instant and bot account writes fail');
