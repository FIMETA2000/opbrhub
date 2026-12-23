(() => {
'use strict';
const KEY='opbr.gacha.mirror.v3.gunko',V2='opbr.gacha.mirror.v2',V1='opbr.gacha.mirror.v1',START=1500,LIMIT=160,PITY=100;
const freeze=xs=>Object.freeze(xs.map(x=>Object.freeze(x)));
const items=freeze([
 {id:'shards2',kind:'shard',rarity:'common',bp:4500,qty:2},
 {id:'shards5',kind:'shard',rarity:'common',bp:3000,qty:5},
 {id:'shards10',kind:'shard',rarity:'rare',bp:1200,qty:10},
 {id:'shards25',kind:'shard',rarity:'legendary',bp:300,qty:25},
 {id:'gem10',kind:'gem',rarity:'rare',bp:500,qty:10},
 {id:'gem20',kind:'gem',rarity:'epic',bp:200,qty:20},
 {id:'pirate-token',kind:'universal-token',rarity:'epic',bp:200,qty:1,ru:'Пиратский токен',en:'Pirate token'},
 {id:'gunko',kind:'cosmetic',rarity:'arcane',bp:100,qty:1,dupe:25,ru:'Гунко · живой фон',en:'Gunko · animated background'}
]);
const exchanges=freeze([
 {id:'gunko-avatar',kind:'cosmetic',rarity:'arcane',price:250,item:'gunko-avatar',qty:1,limit:1,ru:'Анимированный аватар Гунко',en:'Gunko animated avatar'},
 {id:'gunko-frame',kind:'cosmetic',rarity:'arcane',price:250,item:'gunko-frame',qty:1,limit:1,ru:'Анимированная рамка Гунко',en:'Gunko animated frame'},
 {id:'holy-knight',kind:'cosmetic',rarity:'arcane',price:250,item:'holy-knight',qty:1,limit:1,ru:'Святой рыцарь',en:'Holy Knight'},
 {id:'demonic-eyes',kind:'cosmetic',rarity:'arcane',price:250,item:'demonic-eyes',qty:1,limit:1,ru:'Демонические глаза',en:'Demonic Eyes'},
 {id:'gem50',kind:'gem',rarity:'rare',price:10,qty:50,limit:3,ru:'50 гемов',en:'50 gems'}
]);
const tokenGroups=Object.freeze([
 ['halloween','Хэллоуин','Halloween'],['pirates','Пираты','Pirates'],['roger','Роджер','Roger'],['whitebeard','Белоус','Whitebeard'],
 ['egghead','Эггхед','Egghead'],['strawhat','Мугивары','Straw Hat'],['uta','Film RED','Film RED'],['redhair','Рыжеволосые','Red Hair'],
 ['marine','Дозор','Marine'],['blackbeard','Чёрная Борода','Blackbeard'],['cooks','Коки','Cooks'],['new-year','Новый год','New Year']
].map(Object.freeze));
const tokens=Object.freeze(['pirates','roger','whitebeard','strawhat','redhair','blackbeard']),allTokens=tokenGroups.map(t=>t[0]);
const itemMap=new Map(items.map(i=>[i.id,i])),exchangeMap=new Map(exchanges.map(i=>[i.id,i]));
const oldCosmetics=['night-deck','copper-forge','silver-mist','gold-vault','gunko'];
const ownedIds=new Set([...oldCosmetics,...exchanges.filter(e=>e.item).map(e=>e.item)]);
const oldRarity={'night-deck':'common','copper-forge':'rare','silver-mist':'epic','gold-vault':'legendary',gunko:'arcane'};
const integer=n=>Number.isSafeInteger(n)&&n>=0, timestamp=n=>integer(n)&&n<=8640000000000000;
const copy=x=>structuredClone(x);
function fresh(gems=START){return {version:3,banner:'gunko',gems,shards:0,legacyShards:0,universalPirateTokens:0,pity:0,draws:0,gunkoWins:0,owned:[],tokens:Object.fromEntries(allTokens.map(x=>[x,0])),history:[],lastBatch:[],gemExchanges:0,reveal:null};}
const safeAdd=(a,b)=>{const x=a+b;if(!integer(x))throw Error('BALANCE_OVERFLOW');return x;};
function validResult(r){
 if(!r||typeof r!=='object'||typeof r.id!=='string'||!integer(r.no)||r.no<1||!timestamp(r.ts)||typeof r.duplicate!=='boolean'||!integer(r.shardGain)||!integer(r.qty)||!['gem','shard','token','universal-token','cosmetic'].includes(r.kind)||!['common','rare','epic','legendary','arcane'].includes(r.rarity))return false;
 if(r.token!==undefined&&(!allTokens.includes(r.token)||r.kind!=='token'))return false;
 if(r.kind==='token'&&!r.token)return false;
 if(r.legacy===true)return /^((gem|shards|token)\d+|night-deck|copper-forge|silver-mist|gold-vault|gunko)$/.test(r.id);
 const i=itemMap.get(r.id);return !!i&&r.qty===i.qty&&r.kind===i.kind&&r.rarity===i.rarity&&(r.token===undefined||tokens.includes(r.token))&&typeof r.guaranteed==='boolean'&&(!r.guaranteed||i.id==='gunko')&&r.shardGain===(i.kind==='shard'?i.qty:r.duplicate&&i.id==='gunko'?i.dupe:0)&&(!r.duplicate||i.id==='gunko');
}
function inferPity(s){if(!integer(s?.draws)||!Array.isArray(s?.history))return 0;let expected=s.draws,misses=0;for(const r of s.history){if(r?.no!==expected||expected<=0||r.id==='gunko')break;misses++;expected--;if(misses>=PITY-1)break;}return misses;}
const pendingReveal=s=>!!s.reveal&&s.reveal.opened.length<s.lastBatch.length;
function validReveal(s){const r=s.reveal;return r===null||!!r&&typeof r==='object'&&integer(r.batch)&&[1,10].includes(s.lastBatch.length)&&r.batch===s.lastBatch[0]?.no&&Array.isArray(r.opened)&&r.opened.length<=s.lastBatch.length&&new Set(r.opened).size===r.opened.length&&r.opened.every(n=>Number.isInteger(n)&&n>=0&&n<s.lastBatch.length);}
function validate(s){
 if(!s||s.version!==3||s.banner!=='gunko'||!['gems','shards','legacyShards','universalPirateTokens','pity','draws','gunkoWins','gemExchanges'].every(k=>integer(s[k]))||s.gemExchanges>3||s.pity>=PITY||s.pity>s.draws||s.gunkoWins>s.draws||!Array.isArray(s.owned)||new Set(s.owned).size!==s.owned.length||s.owned.some(id=>!ownedIds.has(id))||!s.tokens||!allTokens.every(t=>integer(s.tokens[t]))||Object.keys(s.tokens).some(t=>!allTokens.includes(t))||!Array.isArray(s.history)||s.history.length>LIMIT||!s.history.every(validResult)||!Array.isArray(s.lastBatch)||s.lastBatch.length>10||!s.lastBatch.every(validResult)||!validReveal(s))throw Error('INVALID_STATE');
 return s;
}
function upgradeV3(s){
 if(s?.version===3&&s.universalPirateTokens===undefined){s=copy(s);s.universalPirateTokens=0;const legacy=r=>r.kind==='token'?{...r,legacy:true}:r;s.history=s.history.map(legacy);s.lastBatch=s.lastBatch.map(legacy);}
 if(s?.version===3&&s.reveal===undefined){s=copy(s);s.reveal=null;}
 if(s?.version===3&&s.pity===undefined){s=copy(s);s.pity=inferPity(s);}
 return validate(s);
}
function migrateRecord(r){
 if(!r||typeof r.id!=='string')throw Error('INVALID_LEGACY');
 const m=r.id.match(/^(gem|shards|token)(\d+)$/);
 const kind=m?({gem:'gem',shards:'shard',token:'token'})[m[1]]:'cosmetic';
 const qty=m?Number(m[2]):1;
 const rarity=oldRarity[r.id]||(kind==='token'?'rare':kind==='shard'&&qty>=15?'epic':kind==='shard'&&qty>=8?'rare':kind==='gem'&&qty>=10?'rare':'common');
 return {...r,kind,qty,rarity,legacy:true};
}
function migrate(old){
 if(!old||!['gems','shards','draws','gunkoWins'].every(k=>integer(old[k]))||!Array.isArray(old.owned)||old.owned.some(x=>!oldCosmetics.includes(x))||!Array.isArray(old.history)||!Array.isArray(old.lastBatch)||!old.tokens||!allTokens.every(t=>integer(old.tokens[t])))throw Error('INVALID_LEGACY');
 const s=fresh(old.gems);s.legacyShards=old.shards;s.draws=old.draws;s.gunkoWins=old.gunkoWins;s.owned=copy(old.owned);s.tokens=Object.fromEntries(allTokens.map(t=>[t,old.tokens[t]]));s.history=old.history.map(migrateRecord).slice(0,LIMIT);s.lastBatch=old.lastBatch.map(migrateRecord).slice(0,10);s.pity=inferPity(s);return validate(s);
}
function secureRand(n){
 if(!Number.isSafeInteger(n)||n<1||n>4294967296)throw Error('INVALID_RANDOM_RANGE');
 const x=new Uint32Array(1),bound=Math.floor(4294967296/n)*n;
 do{globalThis.crypto.getRandomValues(x);}while(x[0]>=bound);return x[0]%n;
}
function sample(roll){if(!Number.isInteger(roll)||roll<0||roll>=10000)throw Error('INVALID_RANDOM');let n=0;for(const i of items){n+=i.bp;if(roll<n)return i;}throw Error('INVALID_ODDS');}
function purePull(s,count,rand=secureRand,now=Date.now()){
 validate(s);if(count!==1&&count!==10)return {state:s,error:'INVALID_COUNT'};
 if(pendingReveal(s))return {state:s,error:'REVEAL_PENDING'};
 const cost=count===1?50:450;if(s.gems<cost)return {state:s,error:'INSUFFICIENT_GEMS'};
 if(!timestamp(now))throw Error('INVALID_TIME');
 const d=copy(s),results=[];d.gems-=cost;
 for(let n=0;n<count;n++){
  const guaranteed=d.pity===PITY-1,i=guaranteed?itemMap.get('gunko'):sample(rand(10000));d.draws=safeAdd(d.draws,1);d.pity=i.id==='gunko'?0:d.pity+1;
  const r={id:i.id,kind:i.kind,rarity:i.rarity,qty:i.qty,no:d.draws,ts:now,duplicate:false,guaranteed,shardGain:0};
  if(i.kind==='shard'){d.shards=safeAdd(d.shards,i.qty);r.shardGain=i.qty;}
  else if(i.kind==='gem')d.gems=safeAdd(d.gems,i.qty);
  else if(i.kind==='universal-token'){d.universalPirateTokens=safeAdd(d.universalPirateTokens,i.qty);}
  else if(i.id==='gunko'){d.gunkoWins=safeAdd(d.gunkoWins,1);if(d.owned.includes(i.id)){r.duplicate=true;r.shardGain=i.dupe;d.shards=safeAdd(d.shards,i.dupe);}else d.owned.push(i.id);}
  results.push(r);
 }
 d.lastBatch=results;d.reveal={batch:results[0].no,opened:[]};d.history=[...results.slice().reverse(),...d.history].slice(0,LIMIT);validate(d);return {state:d,results,cost};
}
function pureExchange(s,id){
 validate(s);const e=exchangeMap.get(id);if(!e)return {state:s,error:'INVALID_EXCHANGE'};
 if(e.item&&s.owned.includes(e.item))return {state:s,error:'OWNED'};
 if(e.kind==='gem'&&s.gemExchanges>=e.limit)return {state:s,error:'EXCHANGE_LIMIT'};
 if(s.shards<e.price)return {state:s,error:'INSUFFICIENT_SHARDS'};
 const d=copy(s);d.shards-=e.price;
 if(e.kind==='gem'){d.gemExchanges++;d.gems=safeAdd(d.gems,e.qty);}else d.owned.push(e.item);
 validate(d);return {state:d,exchange:e,cost:e.price};
}
function pureTokenExchange(s,id){
 validate(s);if(typeof id!=='string'||!allTokens.includes(id))return {state:s,error:'INVALID_TOKEN'};
 if(s.universalPirateTokens<1)return {state:s,error:'INSUFFICIENT_PIRATE_TOKENS'};
 const d=copy(s);d.universalPirateTokens--;d.tokens[id]=safeAdd(d.tokens[id],1);validate(d);return {state:d,token:id,cost:1};
}
function pureReveal(s,request){
 validate(s);const {batch,index}=request||{};const r=s.reveal;if(!r||batch!==r.batch)return {state:s,error:'STALE_REVEAL'};
 if(index!=='all'&&(!Number.isInteger(index)||index<0||index>=s.lastBatch.length))return {state:s,error:'INVALID_REVEAL'};
 const d=copy(s),targets=index==='all'?d.lastBatch.map((_,n)=>n):[index],newlyOpened=targets.filter(n=>!d.reveal.opened.includes(n));d.reveal.opened.push(...newlyOpened);validate(d);return {state:d,newlyOpened};
}
function pureRefill(s){validate(s);const d=copy(s);d.gems=safeAdd(d.gems,10000);validate(d);return {state:d,refilled:10000};}
function create({storage,locks,allowed,rand=secureRand,clock=Date.now}){
 const guard=()=>{if(!allowed())throw Error('MIRROR_ONLY');};
 function read(){guard();const v=storage.getItem(KEY);if(v!==null)return upgradeV3(JSON.parse(v));const old=storage.getItem(V2)??storage.getItem(V1);return old===null?fresh():migrate(JSON.parse(old));}
 async function transact(action,arg){
  guard();if(!locks?.request)throw Error('LOCKS_UNAVAILABLE');
  return locks.request(KEY,()=>{
   guard();const current=read();
   const out=action==='pull'?purePull(current,arg,rand,clock()):action==='exchange'?pureExchange(current,arg):action==='tokenExchange'?pureTokenExchange(current,arg):action==='reveal'?pureReveal(current,arg):action==='refill'?pureRefill(current):action==='reset'&&arg==='RESET_DEMO'?{state:fresh()}:{state:current,error:'INVALID_ACTION'};
   if(!out.error)storage.setItem(KEY,JSON.stringify(out.state));return out;
  });
 }
 return Object.freeze({key:KEY,items,exchanges,tokens,tokenGroups,pityMax:PITY,read,get state(){return read();},pull:count=>transact('pull',count),exchange:id=>transact('exchange',id),exchangeToken:id=>transact('tokenExchange',id),reveal:(batch,index)=>transact('reveal',{batch,index}),refill:()=>transact('refill'),reset:confirmation=>transact('reset',confirmation)});
}
const allowed=()=>globalThis.location?.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
const storage={getItem:key=>globalThis.localStorage.getItem(key),setItem:(key,value)=>globalThis.localStorage.setItem(key,value)};
globalThis.OPBRGachaV3Core=create({storage,locks:globalThis.navigator?.locks,allowed});
if(typeof module==='object'&&module?.exports)module.exports={items,exchanges,tokens,tokenGroups,create,purePull,pureExchange,pureTokenExchange,pureReveal,pureRefill,pendingReveal,inferPity,upgradeV3,sample,fresh,migrate,validate,secureRand,KEY,V2,V1};
})();
