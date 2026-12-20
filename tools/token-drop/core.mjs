/* Worker-side only. Never ship this module in the Firebase Hosting public root. */
import {GEM_SHOP_ITEMS as GEM_CATALOGUE} from './gem-purchase.mjs';
import {isShopPrice} from './price-config.mjs';
export const POLICY=Object.freeze({attemptMs:90000,characterMs:259200000,challengeMs:259200000,attemptsPerDay:30,claimedHistory:24});
const TOKEN_SHOP_PRICES=Object.freeze(Object.fromEntries([
 ...['pumpkin-plaza','shadow-castle','moonlit-village','midnight-ball','pumpkin-courtyard','clocktower']
  .map(name=>['halloween-'+name,Object.freeze({currency:'halloween',price:1})]),
 ...['sunflower-field','drum-island','coral-reef','bubble-grove','colosseum']
  .map(name=>['pirates-'+name,Object.freeze({currency:'pirates',price:1})]),
 ['pixel-gift-square',Object.freeze({currency:'new-year',price:20})],
 ['pixel-frozen-rink',Object.freeze({currency:'new-year',price:20})],
 ['pixel-lantern-woods',Object.freeze({currency:'new-year',price:20})],
 ['pixel-polar-express',Object.freeze({currency:'new-year',price:20})],
 ['pixel-mansion-courtyard',Object.freeze({currency:'halloween',price:20})],
 ['pixel-pumpkin-harvest',Object.freeze({currency:'halloween',price:20})],
 ['pixel-ghost-galleon',Object.freeze({currency:'halloween',price:20})],
 ['pixel-witchwood-trail',Object.freeze({currency:'halloween',price:20})],
 ['site-winter-alpine',Object.freeze({currency:'new-year',price:20})],
 ['site-winter-harbor',Object.freeze({currency:'new-year',price:20})],
 ['new-year-festive-castle',Object.freeze({currency:'new-year',price:5})],
 ['new-year-snowbound-castle',Object.freeze({currency:'new-year',price:1})],
 ['strawhat-going-merry',Object.freeze({currency:'strawhat',price:1})],
 ['blackbeard-hachinosu',Object.freeze({currency:'blackbeard',price:2})],
 ['egghead-future-island',Object.freeze({currency:'egghead',price:1})],
 ['fx-halloween-pumpkins',Object.freeze({currency:'halloween',price:3})],
 ['fx-halloween-bats',Object.freeze({currency:'halloween',price:3})],
 ['fx-new-year-garlands',Object.freeze({currency:'new-year',price:3})],
 ['fx-new-year-ornaments',Object.freeze({currency:'new-year',price:3})]
]));
export const TOKEN_SHOP_ITEMS=Object.freeze(Object.keys(TOKEN_SHOP_PRICES));
export const GEM_SHOP_ITEMS=Object.freeze(GEM_CATALOGUE.map(item=>item.id));
const SHOP_ITEMS=Object.freeze([...TOKEN_SHOP_ITEMS,...GEM_SHOP_ITEMS]);
export const PLACEMENTS=Object.freeze(['skills','traits','support','medals','reviews','overview']);
const UID=/^[A-Za-z0-9_-]{1,128}$/, ID=/^[1-9]\d{0,8}$/, SLUG=/^[a-z0-9](?:[a-z0-9-]{0,31})$/, NONCE=/^[a-f0-9]{64}$/;
export class RequestError extends Error {
 constructor(status, code, payload=null){super(code);this.status=status;this.code=code;this.payload=payload;}
}
function randomInt(n) {
 if(!Number.isSafeInteger(n)||n<1||n>1024)throw Error('invalid range');
 const values=new Uint32Array(1), limit=4294967296-(4294967296%n);
 do { crypto.getRandomValues(values); } while(values[0]>=limit);
 return values[0]%n;
}
function nonce() {
 return Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
}
export function compileRoster(data) {
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('invalid token roster');
 const out=new Map();
 for(const [k,v] of Object.entries(data)){
  if(!ID.test(k)||!Array.isArray(v)||v.length<1||v.length>32||v.some(t=>typeof t!=='string'||!SLUG.test(t)))throw Error('invalid eligible token mapping');
  out.set(k,Object.freeze([...new Set(v)]));
 }
 if(!out.size)throw Error('empty token roster');
 return out;
}
function account(uid){if(typeof uid!=='string'||!UID.test(uid))throw new RequestError(401,'AUTH_REQUIRED');return uid;}
function charId(value){
 if(typeof value!=='string'&&typeof value!=='number')throw new RequestError(400,'INVALID_CHARACTER');
 const id=String(value);if(!ID.test(id))throw new RequestError(400,'INVALID_CHARACTER');return id;
}
export const stateDefault=()=>({day:'',tries:[],attempts:{},lastAttempt:0,pending:{},claims:[],balances:{},owned:[]});
const iso=t=>new Date(t).toISOString();
const dayOf=t=>iso(t).slice(0,10);
const nextDay=t=>Date.parse(dayOf(t)+'T00:00:00.000Z')+86400000;
const tokenFound=p=>({status:'found',characterId:p.characterId,challenge:p.challenge,expiresAt:iso(p.expiresAt),placement:p.placement,token:p.token});
const limit=(reason,t)=>({status:'used',reason,retryAt:iso(t)});
// Accept the previous singleton state without resetting any already spent attempts.
// Old states lack per-try timestamps: lastAttempt is the conservative bound.
function pendingFor(s,id){return s.pending?.characterId===id?s.pending:s.pending?.[id];}
function pendingMap(s){return s.pending?.characterId?{[s.pending.characterId]:s.pending}:(s.pending||{});}
function attemptMap(s){return s.attempts??Object.fromEntries(s.tries.map(id=>[id,s.lastAttempt]));}
function retain(obj,keep){return Object.fromEntries(Object.entries(obj).filter(([,v])=>keep(v)));}

function outBalance(s){return {...(s?.balances||{})};}
export function shopOwned(s){
 const owned=s?.owned??[];
 if(!Array.isArray(owned)||owned.length>SHOP_ITEMS.length||new Set(owned).size!==owned.length||
    owned.some(id=>!SHOP_ITEMS.includes(id)))throw Error('invalid shop ownership');
 return [...owned];
}
export function wallet(s){const owned=shopOwned(s);return {balances:outBalance(s),owned,shopOwned:[...owned]};}
export function createTokenService({store,roster,clock=Date.now,roll=randomInt,challenge=nonce,policy=POLICY,buyGem=null,readPrice=null}){
 if(!store?.read||!store?.update||!(roster instanceof Map))throw Error('trusted dependencies required');
 async function start(uid,{characterId}={}){
  account(uid);const id=charId(characterId), choices=roster.get(id);
  if(!choices)throw new RequestError(404,'CHARACTER_NOT_ELIGIBLE');
  const now=clock(), today=dayOf(now);
  // Hold one sampled transition per server request even if the storage CAS must retry.
  // Concurrent losers read the winning transition (never replace it).
  let draw;
  return store.update(uid,old=>{
   const s=old||stateDefault();
   const active=pendingFor(s,id);
   if(active?.expiresAt>now)return {response:tokenFound(active)};
   const tries=s.day===today?s.tries:[];
   const attempts=attemptMap(s), last=attempts[id];
   if(last!==undefined&&last+policy.characterMs>now)return {response:limit('character_daily',last+policy.characterMs)};
   if(tries.length>=policy.attemptsPerDay)return {response:limit('account_daily',nextDay(now))};
   if(s.lastAttempt&&s.lastAttempt+policy.attemptMs>now)return {response:{status:'cooldown',retryAt:iso(s.lastAttempt+policy.attemptMs)}};
   if(draw===undefined){
    // Exactly one 1-in-20 check for the entire eligible set, regardless of its size.
    if(roll(20)===0){
     const value=challenge();
     if(typeof value!=='string'||!NONCE.test(value))throw Error('invalid trusted nonce');
     draw={characterId:id,token:choices[roll(choices.length)],placement:PLACEMENTS[roll(PLACEMENTS.length)],challenge:value,expiresAt:now+policy.challengeMs};
    }else draw=null;
   }
   const pending=retain(pendingMap(s),v=>v.expiresAt>now);
   if(draw)pending[id]=draw;
   return {write:{...s,day:today,tries:[...tries,id],attempts:{...retain(attempts,v=>v+policy.characterMs>now),[id]:now},lastAttempt:now,pending},response:draw?tokenFound(draw):{status:'miss'}};
  });
 }
 async function claim(uid,input={}){
  account(uid);const id=charId(input.characterId), {challenge:code,placement}=input;
  if(typeof code!=='string'||!NONCE.test(code)||!PLACEMENTS.includes(placement))throw new RequestError(400,'INVALID_CLAIM');
  const now=clock();
  return store.update(uid,old=>{
   const s=old||stateDefault();
   const before=s.claims.find(c=>c.challenge===code);
   if(before&&before.characterId===id&&before.placement===placement)
    return {response:{status:'claimed',token:before.token,balances:outBalance(s)}};
   const p=pendingFor(s,id);
   if(!p||p.challenge!==code||p.characterId!==id||p.placement!==placement)return {response:{status:'invalid_claim'}};
   if(p.expiresAt<=now)return {response:{status:'expired'}};
   const oldCount=Object.hasOwn(s.balances,p.token)?s.balances[p.token]:0;
   if(!Number.isSafeInteger(oldCount)||oldCount<0)throw Error('invalid token balance');
   const next={...outBalance(s),[p.token]:oldCount+1};
   const retained=[...s.claims.slice(-(policy.claimedHistory-1)),{...p,claimedAt:now}];
   const pending=retain(pendingMap(s), v=>v.expiresAt>now&&v.characterId!==id);
   return {write:{...s,pending,claims:retained,balances:next},response:{status:'claimed',token:p.token,balances:next}};
  });
 }
 async function buy(uid,{itemId,expectedPrice}={},context){
  account(uid);
  const gem=GEM_CATALOGUE.find(item=>item.id===itemId);
  if(!gem&&!TOKEN_SHOP_ITEMS.includes(itemId))throw new RequestError(400,'INVALID_SHOP_ITEM');
  if(expectedPrice!==undefined&&!isShopPrice(expectedPrice))throw new RequestError(400,'INVALID_EXPECTED_PRICE');
  const defaults=gem||TOKEN_SHOP_PRICES[itemId], {currency}=defaults;
  const override=readPrice?await readPrice(itemId):null;
  const basePrice=override?.basePrice??defaults.price;
  const currentPrice=()=>override?.salePrice!==undefined&&(override.saleEndsAt===undefined||clock()<override.saleEndsAt)?override.salePrice:basePrice;
  const price=currentPrice();
  if(!isShopPrice(price))throw Error('invalid shop price');
  // Capture exactly the price confirmed by the customer. Race retries never substitute a price.
  if((override&&expectedPrice===undefined)||(expectedPrice!==undefined&&expectedPrice!==price))
   throw new RequestError(409,'PRICE_CHANGED',{status:'price_changed',itemId,price,currency});
  function validateQuote(){
   const latest=currentPrice();
   if(latest!==price)throw new RequestError(409,'PRICE_CHANGED',{status:'price_changed',itemId,price:latest,currency});
  }
  if(gem){
   if(typeof buyGem!=='function')throw new RequestError(503,'GEM_SHOP_UNAVAILABLE');
   return buyGem(uid,itemId,{...context,trustedPrice:price,validateQuote});
  }
  return store.update(uid,old=>{
   validateQuote();
   const s=old||stateDefault(), {balances,owned}=wallet(s);
   const reply=status=>({status,itemId,balances,owned,shopOwned:[...owned]});
   if(owned.includes(itemId))return {response:reply('owned')};
   const count=balances[currency]??0;
   if(!Number.isSafeInteger(count)||count<0)throw Error('invalid shop token balance');
   if(count<price)return {response:reply('insufficient')};
   if(count===price)delete balances[currency];
   else balances[currency]=count-price;
   owned.push(itemId);
   return {write:{...s,balances,owned},response:reply('purchased')};
  });
 }
 const balance=async uid=>{
  const state=await store.read(account(uid));
  const gemSpent=state?.gemSpent??0;
  if(!Number.isSafeInteger(gemSpent)||gemSpent<0)throw Error('invalid gem spend');
  return {...wallet(state),gemSpent};
 };
 async function restore(uid,{characterId}={}){
  account(uid);const id=charId(characterId);
  if(!roster.has(id))throw new RequestError(404,'CHARACTER_NOT_ELIGIBLE');
  const state=await store.read(uid), p=state&&pendingFor(state,id);
  return p?.expiresAt>clock()?tokenFound(p):{status:'none'};
 }
 return Object.freeze({start,claim,balance,restore,buy});
}

async function smallJson(request) {
 if((request.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='application/json')throw new RequestError(415,'JSON_REQUIRED');
 if(Number(request.headers.get('content-length')||0)>1024||!request.body)throw new RequestError(413,'REQUEST_SIZE');
 const reader=request.body.getReader(), buf=new Uint8Array(1024);
 let len=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;
   if(len+value.byteLength>buf.length){await reader.cancel();throw new RequestError(413,'REQUEST_SIZE');}
   buf.set(value,len);len+=value.byteLength;
  }
 }finally{reader.releaseLock();}
 let obj;
 try{obj=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,len)));}catch{throw new RequestError(400,'INVALID_JSON');}
 if(!obj||typeof obj!=='object'||Array.isArray(obj))throw new RequestError(400,'INVALID_JSON');
 return obj;
}
export function createHttpHandler({service,authenticate,origins,gate=null,allowOverride=null,paths={start:'/start',claim:'/claim',balance:'/balance',restore:'/restore',buy:'/buy'}}){
 return async request=>{
  const origin=request.headers.get('origin')||'';
  const allowed=origins.includes(origin);
  const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8',Vary:'Origin','X-Content-Type-Options':'nosniff',
   ...(allowed?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'}:{})};
  const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers});
  if(!allowed)return reply({error:'ORIGIN_NOT_ALLOWED'},403);
  const url=new URL(request.url), path=url.pathname;
  const operation=Object.keys(paths).find(k=>paths[k]===path);
  if(!operation)return reply({error:'NOT_FOUND'},404);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!==((operation==='balance'||operation==='restore')?'GET':'POST'))return reply({error:'METHOD'},405);
  try{
   if(gate&&!(await gate(request)))throw new RequestError(429,'RATE_LIMITED');
   const auth=/^Bearer ([A-Za-z0-9._-]{20,6144})$/i.exec(request.headers.get('authorization')||'');
   if(!auth)throw new RequestError(401,'AUTH_REQUIRED');
   const uid=account(await authenticate(auth[1]));
   if(allowOverride&&!(await allowOverride(uid,request)))throw new RequestError(429,'RATE_LIMITED');
   const data=operation==='balance'?undefined:operation==='restore'?{characterId:url.searchParams.get('characterId')}:await smallJson(request);
   return reply(await service[operation](uid,data,operation==='buy'?{playerToken:auth[1]}:undefined));
  }catch(e){
   if(e instanceof RequestError)return reply(e.payload||{error:e.code},e.status);
   return reply({error:'TEMPORARILY_UNAVAILABLE'},503);
  }
 };
}
