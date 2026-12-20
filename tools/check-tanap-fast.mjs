import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {register,client,seed,identity,tick} from './tanap-bot.mjs';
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
let rejectFast=true;const fixtureNow=new Date().toISOString();
const ui=vm.createContext({
 AbortController,URL,Date,Set,Map,Promise,setTimeout,clearTimeout,
 OPBRPlayerConfig:{projectId:'opbrbase',accountSite:'https://opbrbase.web.app'},
 location:{origin:'https://opbrbase.web.app'},
 document:{hidden:false,addEventListener(){},removeEventListener(){}},
 OPBRAccountAPI:{local:true,session:()=>({id:user}),identity:async()=>({id:user,token:'test'})},
 OPBRPublicCard:{forChat:async()=>({id:'c31a43dd-c18d-44e5-a98e-b42cb0fca0ab',nick:'Test Player',avatarId:0})},
 fetch:async(url,opt)=>{
  const q=JSON.parse(opt.body);calls.push(q);
  if(q.writes?.length===3&&rejectFast)return {ok:false,status:403,json:async()=>({error:{status:'PERMISSION_DENIED'}})};
  return {ok:true,json:async()=>q.writes?{commitTime:fixtureNow}:[]};
 }
});
for(const js of ['opbr-bot-identity.js','opbr-bot-fast.js','opbr-community-api-core.js'])vm.runInContext(await fs.readFile(new URL('../'+js,import.meta.url),'utf8'),ui);
const core=ui.OPBRCommunityCore, stop=core.onChat(()=>{});
await new Promise(r=>setTimeout(r,0));calls.length=0;
await core.sendChat('Подскажите, что такое CD?',sourceId);
assert.deepEqual(calls.map(x=>x.writes?.length),[3,2],'fallback sends the original without the bot');
assert.equal(calls[0].writes[0].update.name,calls[1].writes[0].update.name,'fallback preserves create-only message ID');
assert.equal(calls[0].writes[2].update.fields.replyTo.stringValue,sourceId);
calls.length=0;rejectFast=false;
await core.sendChat('помогите','a8cc1198-b8f0-4792-b534-6372d415a811');
assert.equal(calls[0].writes.length,3);
assert(calls[1]?.structuredQuery,'reads the reply immediately after successful commit');
const mixed='Тана пидор, что такое CRIT?', continuation='а это влияет на урон?';
await core.sendChat(mixed,'a8cc1198-b8f0-4792-b534-6372d415a812');
calls.length=0;
await core.sendChat(continuation,'a8cc1198-b8f0-4792-b534-6372d415a817');
assert.equal(calls[0].writes.length,3);
assert.equal(calls[0].writes[0].update.fields.replyTo,undefined,'unquoted continuation stays unquoted in the real user post');
assert.equal(calls[0].writes[2].update.fields.text.stringValue,contextual(continuation,mixed));
stop();
console.log('PASS successful client sends trigger immediate read; rejected fast reply falls back to original');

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
const namedMember=await member('Call Tester','c31a43dd-c18d-44e5-a98e-b42cb0fca0ba');
const tauntMember=await member('Taunt Tester','c31a43dd-c18d-44e5-a98e-b42cb0fca0bb');
const critMember=await member('Crit Tester','c31a43dd-c18d-44e5-a98e-b42cb0fca0ae');
const tremorMember=await member('Tremor Tester','c31a43dd-c18d-44e5-a98e-b42cb0fca0af');
const v=await member('Other Tester','c31a43dd-c18d-44e5-a98e-b42cb0fca0ac');
const z=await member('Third Tester','c31a43dd-c18d-44e5-a98e-b42cb0fca0ad');
const source='a8cc1198-b8f0-4792-b534-6372d415a807';
const other='a8cc1198-b8f0-4792-b534-6372d415a808';
const help='a8cc1198-b8f0-4792-b534-6372d415a809';
const question='Подскажите, что такое Knockback?';
const base=(m,id,text,author=m.card)=>[
 m.d.write('/community_chat/'+id,{nick:sv(m.label),avatarId:iv(0),authorId:sv(author),text:sv(text)},'createdAt',{exists:false}),
 m.d.write('/community_chat_rate/'+m.d.uid,{messageId:sv(id)},'lastAt')
];
const bot=(m,id,text=answer(question),idOverride=replyId(id))=>m.d.write('/community_chat/'+idOverride,{nick:sv(identity.name),avatarId:iv(identity.avatar),authorId:sv(identity.card),text:sv(text),replyTo:sv(id)},'createdAt',{exists:false});
const deny=async p=>assert.rejects(p,e=>e.status===403);
await deny(u.d.commit([bot(u,source)]));
await deny(u.d.commit([...base(u,source,question),bot(u,source,'Untrusted message')]));
await deny(u.d.commit([...base(u,source,'Обычный разговор'),bot(u,source)]));
await deny(u.d.commit([...base(u,source,question,v.card),bot(u,source)]));
await deny(u.d.commit([...base(u,source,question),bot(u,source,answer(question),replyId(other))]));
await deny(u.d.commit(base(u,replyId(source),'Reserved ordinary')));
assert.equal((await u.d.query('community_chat',{limit:30})).length,0,'failed batches leaked no posts');
await u.d.commit([...base(u,source,question),bot(u,source)]);
assert.equal((await u.d.get('/community_chat/'+replyId(source))).fields.text.stringValue,answer(question));
await deny(v.d.commit([bot(v,source)]));
await deny(u.d.commit([{...u.d.write('/community_chat/'+replyId(source),{text:sv('Changed after write')}),updateMask:{fieldPaths:['text']}}]));
const fallback='@TanaP как вывести состав из игры в таблицу?';
await v.d.commit(base(v,other,fallback));
await z.d.commit([...base(z,help,'помогите'),bot(z,help,answer('помогите'))]);
assert.equal((await u.d.get('/community_chat/'+replyId(help))).fields.text.stringValue,answer('помогите'));
const critId='a8cc1198-b8f0-4792-b534-6372d415a813',tremorId='a8cc1198-b8f0-4792-b534-6372d415a814';
const critText='Тана пидор, що такое CRIT',tremorText='Эй, Тана Пи, ты дебил, скажи что такое Tremor?';
await deny(critMember.d.commit([...base(critMember,critId,critText),bot(critMember,critId,answer(tremorText))]));
await critMember.d.commit([...base(critMember,critId,critText),bot(critMember,critId,answer(critText))]);
await tremorMember.d.commit([...base(tremorMember,tremorId,tremorText),bot(tremorMember,tremorId,answer(tremorText))]);
assert.equal((await u.d.get('/community_chat/'+replyId(critId))).fields.text.stringValue,answer(critText));
assert.equal((await u.d.get('/community_chat/'+replyId(tremorId))).fields.text.stringValue,answer(tremorText));
const call='a8cc1198-b8f0-4792-b534-6372d415a815', taunt='a8cc1198-b8f0-4792-b534-6372d415a816';
const callText='Тана Пи', tauntText='тана пидор';
await deny(namedMember.d.commit([...base(namedMember,call,'привет всем'),bot(namedMember,call,answer(callText))]));
await namedMember.d.commit([...base(namedMember,call,callText),bot(namedMember,call,answer(callText))]);
await tauntMember.d.commit([...base(tauntMember,taunt,tauntText),bot(tauntMember,taunt,answer(tauntText))]);
assert.equal((await u.d.get('/community_chat/'+replyId(call))).fields.text.stringValue,answer(callText));
assert.match((await u.d.get('/community_chat/'+replyId(taunt))).fields.text.stringValue,/Я тут/);
// In the isolated demo, age the previous message and rate together to avoid
// waiting out the human posting cooldown. Never do this against a real project.
async function age(uid,id,ms){
 const fsHost=process.env.FIRESTORE_EMULATOR_HOST;
 assert.match(fsHost||'',/^127\.0\.0\.1:\d+$/);
 const dbPath='projects/'+project+'/databases/(default)/documents', stamp={timestampValue:new Date(Date.now()-ms).toISOString()};
 const ticks=await fetch('http://'+fsHost+'/v1/'+dbPath+':commit',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({writes:[
  {update:{name:dbPath+'/community_chat/'+id,fields:{createdAt:stamp}},updateMask:{fieldPaths:['createdAt']}},
  {update:{name:dbPath+'/community_chat_rate/'+uid,fields:{lastAt:stamp}},updateMask:{fieldPaths:['lastAt']}}
 ]})});
 assert.equal(ticks.status,200,await ticks.clone().text());
}
const quickId='a8cc1198-b8f0-4792-b534-6372d415a818', stolen='a8cc1198-b8f0-4792-b534-6372d415a819', oldId='a8cc1198-b8f0-4792-b534-6372d415a820';
const contested=contextual(continuation,critText);
assert.ok(contested);
await age(critMember.d.uid,critId,30000);
await age(namedMember.d.uid,call,30000);
await deny(critMember.d.commit([...base(critMember,quickId,continuation),bot(critMember,quickId,'Forged contextual reply')]));
await deny(namedMember.d.commit([...base(namedMember,stolen,continuation),bot(namedMember,stolen,contested)]));
await critMember.d.commit([...base(critMember,quickId,continuation),bot(critMember,quickId,contested)]);
assert.equal((await u.d.get('/community_chat/'+replyId(quickId))).fields.text.stringValue,contested);
await age(tremorMember.d.uid,tremorId,5*60000);
await deny(tremorMember.d.commit([...base(tremorMember,oldId,'сколько длится?'),bot(tremorMember,oldId,contextual('сколько длится?',tremorText))]));

assert.deepEqual(await tick(db,{tips:false}),{accepted:0,posted:'reply'});
const chat=await u.d.query('community_chat',{limit:30});
assert.equal(chat.filter(x=>x.fields?.replyTo?.stringValue===source).length,1);
assert.equal(chat.filter(x=>x.fields?.replyTo?.stringValue===help).length,1);
assert.equal(chat.filter(x=>x.fields?.replyTo?.stringValue===other).length,1);
console.log('PASS emulator: exact immediate reply as source sender, no spoof/replay/overwrite, rollback invalid batch, scheduled fallback without duplicates');
