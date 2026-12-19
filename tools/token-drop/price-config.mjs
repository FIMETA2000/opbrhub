// Worker-only public checkout price reader. Client input never reaches this parser.
const SKU=/^[a-z0-9][a-z0-9-]{0,63}$/, PROJECT=/^[a-z][a-z0-9-]{5,29}$/;
const DB='https://firestore.googleapis.com';
export const isShopPrice=n=>Number.isSafeInteger(n)&&n>0&&n<=100000;
function fieldPrice(field){
 const val=field?.integerValue;
 if(typeof val!=='string'||!/^\d{1,6}$/.test(val)||!isShopPrice(Number(val)))throw Error('invalid price field');
 return Number(val);
}
export function decodeShopPrice(fields){
 if(!fields||typeof fields!=='object'||Array.isArray(fields)||
    Object.keys(fields).some(k=>k!=='basePrice'&&k!=='salePrice'))throw Error('invalid price configuration');
 const basePrice=fieldPrice(fields.basePrice);
 if(!Object.hasOwn(fields,'salePrice'))return {basePrice};
 const salePrice=fieldPrice(fields.salePrice);
 if(salePrice>=basePrice)throw Error('invalid sale price');
 return {basePrice,salePrice};
}
export function firestoreShopPrice({project,apiKey,fetcher=fetch,firestoreBase=DB}){
 if(typeof project!=='string'||!PROJECT.test(project))throw Error('invalid price project');
 const parent='projects/'+project+'/databases/(default)/documents/shop_price_config/';
 return async itemId=>{
  if(typeof itemId!=='string'||!SKU.test(itemId))throw Error('invalid price SKU');
  const name=parent+itemId, query=apiKey?'?key='+encodeURIComponent(apiKey):'';
  const response=await fetcher(firestoreBase+'/v1/'+name+query,{
   headers:{Accept:'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6500)
  });
  const body=await response.json();
  if(response.status===404&&body?.error?.status==='NOT_FOUND')return null;
  if(!response.ok||body?.name!==name)throw Error('checkout price configuration unavailable');
  return decodeShopPrice(body.fields);
 };
}
