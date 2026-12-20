/* Private Worker modules only; Hosting excludes tools/**. */
import {isShopPrice} from './price-config.mjs';
export const GEM_SHOP_ITEMS=Object.freeze([
 Object.freeze({id:'gem-dressrosa-tyrant',price:50,currency:'gems'}),
 Object.freeze({id:'gem-soul-king',price:50,currency:'gems'}),
 Object.freeze({id:'pixel-beach',price:50,currency:'gems'}),
 Object.freeze({id:'site-winter-aurora',price:200,currency:'gems'}),
 Object.freeze({id:'site-winter-garden',price:200,currency:'gems'}),
 Object.freeze({id:'site-copper-forge',price:100,currency:'gems'}),
 Object.freeze({id:'site-silver-mist',price:300,currency:'gems'}),
 Object.freeze({id:'site-lavender-snow',price:300,currency:'gems'}),
 Object.freeze({id:'site-gold-vault',price:700,currency:'gems'}),
 Object.freeze({id:'site-amethyst-prism',price:1000,currency:'gems'}),
 Object.freeze({id:'avatar-copper-glow',price:150,currency:'gems'}),
 Object.freeze({id:'avatar-silver-glow',price:300,currency:'gems'}),
 Object.freeze({id:'avatar-gold-glow',price:700,currency:'gems'}),
 Object.freeze({id:'avatar-obsidian-glow',price:1000,currency:'gems'})
]);
export const DEFAULT_GEM_ITEM=GEM_SHOP_ITEMS[0];
const products=new Map(GEM_SHOP_ITEMS.map(item=>[item.id,item]));
const UID=/^[A-Za-z0-9_-]{1,128}$/, PROJECT=/^[a-z][a-z0-9-]{5,29}$/;
const ITEM=/^[a-z0-9][a-z0-9-]{0,63}$/;
const safe=n=>Number.isSafeInteger(n)&&n>=0;
const FIRESTORE='https://firestore.googleapis.com';

export function gemSpentOf(state){
 const n=state&&Object.hasOwn(state,'gemSpent')?state.gemSpent:0;
 if(!safe(n))throw Error('invalid gem spend counter');
 return n;
}
export function gemAvailable(gross,spent){
 if(!safe(gross)||!safe(spent))throw Error('invalid gem total');
 return Math.max(0,gross-spent);
}
function ownedOf(state){
 const owned=state?.owned??[];
 if(!Array.isArray(owned)||owned.some(x=>typeof x!=='string'||!ITEM.test(x))||new Set(owned).size!==owned.length)
  throw Error('invalid shop ownership state');
 return [...owned];
}
function totalFrom(rows){
 if(!Array.isArray(rows))throw Error('malformed gem aggregate');
 const data=rows.filter(row=>row?.result);
 // The empty aggregation can be represented by a read-time frame with no result.
 // Malformed or fractional balances never authorize a spend.
 if(!data.length&&rows.length&&rows.every(row=>typeof row?.readTime==='string'))return 0;
 if(data.length!==1)throw Error('malformed gem aggregate');
 const integer=data[0].result.aggregateFields?.gemTotal?.integerValue;
 if(typeof integer!=='string'||!/^(?:0|[1-9]\d{0,15})$/.test(integer)||!safe(Number(integer)))
  throw Error('gem sum out of range');
 return Number(integer);
}
export function createFirestoreGemSum({project,token,fetcher=fetch,firestoreBase=FIRESTORE}){
 if(typeof project!=='string'||!PROJECT.test(project)||typeof token!=='function'||typeof fetcher!=='function')throw Error('gem reader configuration');
 const api=firestoreBase+'/v1/projects/'+project+'/databases/(default)/documents/gem_accounts/';
 return async uid=>{
  if(typeof uid!=='string'||!UID.test(uid))throw Error('invalid account');
  const auth=await token();
  if(typeof auth!=='string'||!auth)throw Error('gem reward authorization unavailable');
  const r=await fetcher(api+uid+':runAggregationQuery',{
   method:'POST',headers:{Authorization:'Bearer '+auth,Accept:'application/json','Content-Type':'application/json'},redirect:'error',cache:'no-store',
   signal:AbortSignal.timeout(6500),
   body:JSON.stringify({structuredAggregationQuery:{
    structuredQuery:{from:[{collectionId:'rewards',allDescendants:false}]},
    aggregations:[{sum:{field:{fieldPath:'amount'}},alias:'gemTotal'}]
   }})
  });
  if(!r.ok)throw Error('gem reward sum unavailable');
  return totalFrom(await r.json());
 };
}
const purchaseReply=(item,status,s,owned,spent,available,walletOf)=>({
 ...(walletOf?walletOf(s):{}),status,itemId:item.id,balances:{...(s.balances||{})},owned,gemSpent:spent,
 ...(available===undefined?{}:{gemAvailable:available})
});
export function planGemPurchase(s,gross,walletOf,itemId=DEFAULT_GEM_ITEM.id,trustedPrice){
 const product=products.get(itemId);if(!product)throw Error('invalid gem purchase');
 const price=trustedPrice??product.price;
 if(!isShopPrice(price))throw Error('invalid trusted gem price');
 const item={...product,price};
 const owned=ownedOf(s), prior=gemSpentOf(s), available=gemAvailable(gross,prior);
 if(owned.includes(item.id))return {response:purchaseReply(item,'owned',s,owned,prior,available,walletOf)};
 if(available<item.price)return {response:purchaseReply(item,'insufficient',s,owned,prior,available,walletOf)};
 const nextSpent=prior+item.price;
 const nextOwned=[...owned,item.id], next={...s,owned:nextOwned,gemSpent:nextSpent};
 return {write:next,response:purchaseReply(item,'purchased',next,nextOwned,nextSpent,available-item.price,walletOf)};
}
export async function buyWithGems({uid,itemId,store,initialState,sumGemAwards,wallet,trustedPrice,validateQuote}){
 if(!products.has(itemId)||typeof uid!=='string'||!UID.test(uid))throw Error('invalid gem purchase');
 if(!store?.update||typeof initialState!=='function'||typeof sumGemAwards!=='function')throw Error('trusted gem dependencies required');
 // Receipts are append-only with nonnegative amounts. A strong sum read outside the
 // state CAS can be conservatively stale if an award is added, but never overcredits.
 // Re-evaluate spend/ownership on each CAS retry against the current private state.
 const gross=await sumGemAwards(uid);
 return store.update(uid,old=>{
  validateQuote?.();
  return planGemPurchase(old||initialState(),gross,wallet,itemId,trustedPrice);
 });
}
