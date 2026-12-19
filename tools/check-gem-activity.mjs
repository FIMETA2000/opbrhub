import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {register,client,seed,identity} from './tanap-bot.mjs';
const ctx=vm.createContext({Event,dispatchEvent:e=>events.push(e.type),OPBRGemShop:{live:false}});
const events=[];
for(const file of ['opbr-gem-activity.js','opbr-bot-fast.js'])vm.runInContext(await fs.readFile(new URL('../'+file,import.meta.url),'utf8'),ctx);
const {receipt,chatRate,commit}=ctx.OPBRGemActivity, fast=ctx.OPBRBotFast;
const s={source:'chat',item:'a8cc1198-b8f0-4792-b534-6372d415a807'};
assert.equal(receipt('db','Named',s),null,'no live receipt in mirror demo');
ctx.OPBRGemShop.live=true;
assert.equal(receipt('db','Named',s).update.fields.amount.integerValue,'1');
assert.equal(receipt('db','Named',{...s,source:'custom'}),null);
assert.equal(receipt('db','Named',{...s,source:'review',scope:'bad'}),null);
const calls=[];
assert.equal(await commit(async w=>{calls.push(w.length);if(w.length===4)throw Object.assign(Error('denied'),{http:403});return 'old path';},[{},{}],'db','Named',s),'old path');
assert.deepEqual(calls,[4,2]);assert.equal(events.length,0);
assert.equal(await commit(async w=>w.length,[{},{}],'db','Named',s),4);
assert.equal(await commit(async w=>w.length,[{},{}],'db','Named',s),2,'rolling client cache does not affect chat');
assert.deepEqual(events,['opbr:gems-changed']);
console.log('PASS live-only receipt, exact +1, create-only, fallback, wallet notification');
if(!process.argv.includes('--emulator'))process.exit();

const project='demo-gem-activity', pwd='OnlyForLocalEmulator-1234!';
const sv=stringValue=>({stringValue}), iv=n=>({integerValue:String(n)}), ts=timestampValue=>({timestampValue});
const key=(n)=>'c31a43dd-c18d-44e5-a98e-b42cb0fca'+n.toString(16).padStart(3,'0');
const create={exists:false};
const db='projects/'+project+'/databases/(default)/documents';
const admin=client({uid:'emulator-admin',token:'owner'},project);
const bot=client(await register({email:'gemtest-bot@local.test',password:pwd,create:true,project}),project);
await seed(bot);
let ids=1;
async function member(label){
 const u=client(await register({email:label.toLowerCase().replaceAll(' ','_')+'@local.test',password:pwd,create:true,project}),project), card=key(ids++);
 await u.commit([
  u.write('/player_profiles/'+u.uid,{nickname:sv(label),payload:sv('{}'),avatarId:iv(0)}),
  u.write('/player_nicknames/'+label.toLowerCase(),{uid:sv(u.uid)}),
  u.write('/player_nickname_changes/'+u.uid,{nick:sv(label)},'lastAt')
 ]);
 await u.commit([
  u.write('/community_card_settings/'+u.uid,{cardId:sv(card)}),
  u.write('/community_card_owners/'+card,{uid:sv(u.uid)}),
  u.write('/community_cards/'+card,{nick:sv(label),avatarId:iv(0)})
 ]);return {u,card,label};
}
const p=await member('Gem Author'), q=await member('Gem Other');
const r=(m,source,item,scope='',parent='')=>receipt(db,m.u.uid,{source,item,scope,parent});
const rate=(m,id)=>chatRate(db,m.u.uid,id);
const gem=(m,id)=>[r(m,'chat',id),rate(m,id)];
const den=async x=>assert.rejects(x,e=>e.status===403||e.status===409||e.status===412);
const first=key(100), next=key(101), bad=key(102);
const qa='Подскажите, что такое CD?';
function chat(m,item,text){
 return [
  m.u.write('/community_chat/'+item,{nick:sv(m.label),authorId:sv(m.card),avatarId:iv(0),text:sv(text)},'createdAt',create),
  m.u.write('/community_chat_rate/'+m.u.uid,{messageId:sv(item)},'lastAt')
 ];
}
await den(p.u.commit([r(p,'chat',first)]));
const forged=r(p,'chat',bad);forged.update.fields.amount=iv(2);
await den(p.u.commit([...chat(p,bad,'Forged amount'),forged,rate(p,bad)]));
const fastBot=p.u.write('/community_chat/'+fast.replyId(first),{nick:sv(identity.name),authorId:sv(identity.card),avatarId:iv(identity.avatar),text:sv(fast.answer(qa)),replyTo:sv(first)},'createdAt',create);
await p.u.commit([...chat(p,first,qa),fastBot,...gem(p,first)]);
await den(p.u.commit([r(p,'chat',first)]));
await den(q.u.commit([r(q,'chat',first)]));
await den(p.u.commit([...chat(p,next,'Too fast'),...gem(p,next)]));
await q.u.commit(chat(q,next,'Legacy chat is untouched'));
const accepted=(m,source,id,scope='',parent='')=>admin.get(r(m,source,id,scope,parent).update.name.slice(db.length));
assert.equal((await accepted(p,'chat',first)).fields.amount.integerValue,'1');
assert.equal(await accepted(q,'chat',next),null);
const repeated=key(140), distinct=key(141), during=key(142);
const priorChat='/community_chat_rate/'+p.u.uid, gemPath='/gem_chat_reward_rate/'+p.u.uid;
const stamp=(seconds)=>ts(new Date(Date.now()-seconds*1000).toISOString());
await admin.commit([admin.write(priorChat,{messageId:sv(first),lastAt:stamp(61)})]);
await den(p.u.commit([...chat(p,during,'Distinct but inside five minutes'),...gem(p,during)]));
await p.u.commit(chat(p,during,'Distinct but inside five minutes'));
assert.equal(await accepted(p,'chat',during),null);
await admin.commit([admin.write(priorChat,{messageId:sv(first),lastAt:stamp(61)}),admin.write(gemPath,{item:sv(first),lastAt:stamp(299)})]);
await den(p.u.commit([...chat(p,distinct,'Still inside exactly five minutes'),...gem(p,distinct)]));
await admin.commit([admin.write(gemPath,{item:sv(first),lastAt:stamp(301)})]);
await den(p.u.commit([rate(p,distinct)]));
await den(p.u.commit([...chat(p,distinct,'Marker omitted'),r(p,'chat',distinct)]));
await admin.commit([admin.write('/community_chat_rate/'+p.u.uid,{messageId:sv(first),lastAt:ts(new Date(Date.now()-61000).toISOString())})]);
await den(p.u.commit([...chat(p,repeated,qa.toUpperCase()),...gem(p,repeated)]));
await p.u.commit(chat(p,repeated,qa.toUpperCase()));
assert.equal(await accepted(p,'chat',repeated),null);
await admin.commit([admin.write('/community_chat_rate/'+p.u.uid,{messageId:sv(repeated),lastAt:ts(new Date(Date.now()-61000).toISOString())})]);
await p.u.commit([...chat(p,distinct,'Новое сообщение'),...gem(p,distinct)]);
assert.equal((await accepted(p,'chat',distinct)).fields.amount.integerValue,'1');

const char='293', char2='178', set=key(103), tpost=key(104)+'-all';
const tierCreated='2026-12-18T00:00:00Z', epoch=Date.parse(tierCreated)+'-0';
await admin.commit([
 admin.write('/community_medal_sets/'+char+'/sets/'+set,{author:sv(q.card)}),
 admin.write('/community_tier_lists/'+tpost,{createdAt:ts(tierCreated),author:sv(q.card)})
]);
const reviewPath=(scope,c)=>'/community_character_reviews/'+scope+'/entries/'+c;
function review(m,scope,n,receipt=true){
 const entry=m.u.write(reviewPath(scope,m.card),{nick:sv(m.label),text:sv('Legitimate review'),notice:sv(n),pros:sv(''),cons:sv('')},'createdAt',create);
 entry.updateTransforms.push({fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'});
 return [entry,
  m.u.write('/community_character_review_rate/'+m.u.uid,{card:sv(m.card),character:sv(scope)},'lastAt'),
  m.u.write('/community_review_events/'+n,{character:sv(scope),review:sv(m.card),subject:sv('review'),actor:sv(m.card),event:sv('comment')},'createdAt',create),
  ...(receipt?[r(m,'review',m.card,scope)]:[])
 ];
}
await p.u.commit(review(p,char,key(106)));
assert.equal((await accepted(p,'review',p.card,char)).fields.reason.stringValue,'comment');
await den(p.u.commit(review(p,char2,key(107),false)));
const parentAt=(await admin.get(reviewPath(char,p.card))).fields.createdAt.timestampValue;
function reply(m,scope,root,n,withNotice=false,receipt=true){
 const info={character:sv(scope),review:sv(root.card),subject:sv(n),actor:sv(m.card),event:sv('reply')};
 return [
  m.u.write(reviewPath(scope,root.card)+'/replies/'+n,{nick:sv(m.label),author:sv(m.card),text:sv('A real reply'),parentAt:ts(parentAt)},'createdAt',create),
  m.u.write('/community_review_reply_rate/'+m.u.uid,{character:sv(scope),review:sv(root.card),reply:sv(n)},'lastAt'),
  m.u.write('/community_review_events/'+n,info,'createdAt',create),
  ...(withNotice?[m.u.write('/community_mailboxes/'+root.u.uid+'/inbox/review-'+n,{...info,kind:sv('character')},'createdAt',create)]:[]),
  ...(receipt?[r(m,'reply',n,scope,root.card)]:[])
 ];
}
await den(p.u.commit(reply(p,char,p,key(109),false,false)));
await q.u.commit(reply(q,char,p,key(110),true));
assert.equal((await accepted(q,'reply',key(110),char,p.card)).fields.reason.stringValue,'comment');
await den(q.u.commit(review(q,char2,key(111),false)));
function medal(m,n,add=true){
 return [
  m.u.write('/community_medal_sets/'+char+'/sets/'+set+'/comments/'+n,{nick:sv(m.label),author:sv(m.card),text:sv('Legitimate medal comment')},'createdAt',create),
  m.u.write('/community_medal_comment_rate/'+m.u.uid,{character:sv(char),setId:sv(set),commentId:sv(n)},'lastAt'),
  ...(add?[r(m,'medal',n,char,set)]:[])
 ];
}
function tier(m,n,add=true){
 return [
  m.u.write('/community_tier_lists/'+tpost+'/activity/'+epoch+'/comments/'+n,{nick:sv(m.label),author:sv(m.card),text:sv('Legitimate tier comment')},'createdAt',create),
  m.u.write('/community_tier_comment_rate/'+m.u.uid,{post:sv(tpost),comment:sv(n),epoch:sv(epoch)},'lastAt'),
  ...(add?[r(m,'tier',n,tpost,epoch)]:[])
 ];
}
await p.u.commit(medal(p,key(112)));
await p.u.commit(tier(p,key(114)));
await den(p.u.commit(medal(p,key(113),false)));
await den(p.u.commit(tier(p,key(115),false)));
assert.equal((await accepted(p,'medal',key(112),char,set)).fields.amount.integerValue,'1');
assert.equal((await accepted(p,'tier',key(114),tpost,epoch)).fields.amount.integerValue,'1');
const weaken=admin.write('/community_medal_comment_rate/'+p.u.uid,{lastAt:ts(new Date(Date.now()-601000).toISOString())});
await admin.commit([{...weaken,updateMask:{fieldPaths:['lastAt']}}]);
await p.u.commit(medal(p,key(116),false));
assert.equal(await accepted(p,'medal',key(116),char,set),null,'legacy comments remain after cooldown');
console.log('PASS emulator all five source types, bot and chat cooldown coexist, no duplicate/forged/standalone reward, comments independent and 10-minute rules include legacy clients');
