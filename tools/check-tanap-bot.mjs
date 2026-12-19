import assert from 'node:assert/strict';
import {addressed, answer, identity, kyivDay, postId, tipFor, register, seed, client, verify, tick} from './tanap-bot.mjs';
assert.equal(identity.name,'TanaP BOT');
assert(!addressed('Кто такой Танапи?'));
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
const chat=await user.query('community_chat',{limit:30});
const r=chat.find(ro=>ro.name.endsWith(postId('reply:'+message)));
assert.equal(r.fields.replyTo.stringValue,message);
assert.match(r.fields.text.stringValue,/пошатывание/);
console.log('PASS Firebase Auth/Firestore emulator: isolated bot profile, unauthorized impersonation denied, reply and idempotency, incoming friendship accepted');
