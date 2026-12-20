import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const id=process.argv[2]||'demo-opbr-cosmetics';
const auth=process.env.FIREBASE_AUTH_EMULATOR_HOST,fs=process.env.FIRESTORE_EMULATOR_HOST;
assert(/^demo-[a-z-]+$/.test(id)&&/^127\.0\.0\.1:\d+$/.test(auth||'')&&/^127\.0\.0\.1:\d+$/.test(fs||''));
const db='projects/'+id+'/databases/(default)/documents',base='http://'+fs+'/v1/'+db;
const S=stringValue=>({stringValue}),I=n=>({integerValue:String(n)}),A=values=>({arrayValue:{values}});
const post=(url,body,token)=>fetch(url,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});
const update=(path,fields)=>({update:{name:db+path,fields}});
async function status(call,expected){const r=await call;assert.equal(r.status,expected,await r.clone().text());return r}
async function signup(nick){
 const r=await status(post('http://'+auth+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',{email:nick+'@localhost.test',password:'TestingOnly-124352',returnSecureToken:true}),200);
 const a=await r.json();return {uid:a.localId,token:a.idToken,nick,card:crypto.randomUUID()};
}
const [buyer,visitor,owner]=await Promise.all([signup('Buyer'),signup('Visitor'),signup('Owner')]);
const write=(token,...writes)=>post(base+':commit',{writes},token);
const profile=u=>'/community_cards/'+u.card;
const pixel=['gift-square','frozen-rink','lantern-woods','polar-express','mansion-courtyard','pumpkin-harvest','ghost-galleon','witchwood-trail','beach'].map(x=>'pixel-'+x);
const cover='halloween-clocktower',film='gem-prism-drift';
const frames=['copper-glow','silver-glow','gold-glow','obsidian-glow'];
const fx=['fx-halloween-pumpkins','fx-halloween-bats','fx-new-year-garlands','fx-new-year-ornaments'];
const list=['halloween-pumpkin-plaza','halloween-shadow-castle','halloween-moonlit-village','halloween-midnight-ball','halloween-pumpkin-courtyard',cover,'gem-dressrosa-tyrant','gem-soul-king','new-year-festive-castle','new-year-snowbound-castle','pirates-sunflower-field','pirates-drum-island','pirates-coral-reef','pirates-bubble-grove','pirates-colosseum','strawhat-going-merry','blackbeard-hachinosu','egghead-future-island'];
await status(write('owner',...([buyer,visitor,owner].flatMap(u=>[
 update('/player_profiles/'+u.uid,{nickname:S(u.nick),avatarId:I(45)}),
 update('/community_card_settings/'+u.uid,{cardId:S(u.card)}),
 update('/community_card_owners/'+u.card,{uid:S(u.uid)})
 ])),update('/site_roles/'+owner.uid,{owner:{booleanValue:true}}),
 update('/token_drop_accounts/'+buyer.uid,{shopOwned:A([...list,...pixel,...fx,...frames.map(x=>'avatar-'+x)].map(S))})),200);
const legacy={frame:S('steel'),cover:S('flag'),background:S('custom'),coverCharacterId:I(45),effect:S('off'),characters:A([I(0),I(0),I(0)]),medals:A([I(0),I(0),I(0)])};
function cosmetics(u,patch={}){return write(u.token,update(profile(u),{nick:S(u.nick),avatarId:I(45),style:{mapValue:{fields:{...legacy,...patch}}}}))}
for(const item of [...list,...pixel]){
 await status(cosmetics(buyer,{cover:S(item)}),200);
 await status(cosmetics(visitor,{cover:S(item)}),403);
 await status(cosmetics(owner,{cover:S(item)}),200);
}
await status(cosmetics(owner,{cover:S('unguarded-halloween')}),403);
await status(cosmetics(buyer,{cover:S(cover),motionBackground:S(film)}),403);
await status(cosmetics(visitor,{motionBackground:S(film)}),403);
await status(cosmetics(buyer,{cover:S('unguarded-halloween')}),403);
await status(cosmetics(buyer,{motionBackground:S('unguarded-halloween')}),403);
await status(cosmetics(visitor),200);
for(const item of ['copper-forge','silver-mist','gold-vault','amethyst-prism']){
 await status(cosmetics(owner,{cover:S(item)}),200);
 await status(cosmetics(owner,{motionBackground:S(item)}),200);
 await status(cosmetics(visitor,{motionBackground:S(item)}),403);
}
for(const item of ['night-deck','demonic-eyes']){
 await status(cosmetics(owner,{motionBackground:S(item)}),200);
 await status(cosmetics(visitor,{motionBackground:S(item)}),403);
 await status(cosmetics(buyer,{motionBackground:S(item)}),403);
}
await status(cosmetics(owner,{motionCard:S('gunko')}),200);
await status(cosmetics(visitor,{motionCard:S('gunko')}),403);
for(const effect of fx){
 await status(cosmetics(buyer,{cover:S(cover),effect:S(effect)}),200);
 await status(cosmetics(visitor,{effect:S(effect)}),403);
 await status(cosmetics(owner,{effect:S(effect)}),200);
}
for(const frame of frames){
 await status(cosmetics(buyer,{cover:S(cover),effect:S(fx.at(-1)),frame:S(frame)}),200);
 await status(cosmetics(visitor,{frame:S(frame)}),403);
 await status(cosmetics(owner,{frame:S(frame)}),200);
}
for(const removed of ['fx-gem-red-haki','fx-gem-blue-waves']) await status(cosmetics(buyer,{effect:S(removed)}),403);
await status(cosmetics(visitor,{effect:S('rain')}),200);
await status(cosmetics(visitor,{effect:S('fx-gem-impostor')}),403);
const saved=(await (await status(post(base+profile(buyer)),200)).json()).fields.style.mapValue.fields;
assert.equal(saved.cover.stringValue,cover);
assert.equal(saved.motionBackground,undefined);
assert.equal(saved.coverCharacterId.integerValue,'45');
assert.equal(saved.effect.stringValue,fx.at(-1));
assert.equal(saved.frame.stringValue,frames.at(-1));
console.log('PASS purchased static/animated public cosmetics gating, move/legacy material authorization, custom art unchanged, and signed-out rendering payload.');
