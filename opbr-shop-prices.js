(() => {
 'use strict';
 const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
 const production='opbrbase', stage='opbrbase-stage-261220', collection='shop_price_config';
 const project=()=>globalThis.OPBRPlayerConfig?.projectId||'';
 const url=()=>[production,stage].includes(project())?'https://firestore.googleapis.com/v1/projects/'+project()+'/databases/(default)/documents/'+collection:'';
 const canWriteHost=()=>[production,stage].includes(project())&&location.origin==='https://'+project()+'.web.app';
 const account=()=>globalThis.OPBRAccountAPI;
 const uid=()=>account()?.session?.()?.id||'';
 const owner=async()=>{
  const who=uid();
  if(!canWriteHost()||!who||globalThis.OPBRVisitorView?.enabled())return false;
  try{return await globalThis.OPBRMailAPI?.owner()===true&&uid()===who&&!globalThis.OPBRVisitorView?.enabled();}catch{return false;}
 };
 const max=100000, validPrice=value=>Number.isSafeInteger(value)&&value>0&&value<=max;
 const validId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,95}$/.test(id);
 const toPrice=value=>/^[1-9]\d{0,5}$/.test(String(value??''))&&validPrice(Number(value))?Number(value):0;
 const info=(base,sale)=>Object.freeze({base,sale,effective:sale||base});
 let rows=new Map(), fetched=0, pending=null, available=false;
 const current=item=>rows.get(item.id)||info(item.price,0);
 function decode(doc){
  const fields=doc?.fields;
  if(!fields||Object.keys(fields).some(k=>!['basePrice','salePrice'].includes(k)))return null;
  const base=toPrice(fields.basePrice?.integerValue),sale=toPrice(fields.salePrice?.integerValue);
  if(!base||(Object.hasOwn(fields,'salePrice')&&(!sale||sale>=base)))return null;
  return info(base,sale);
 }
 async function list(){
  const target=url();if(!target)return true;
  const next=new Map();let page='';
  for(let i=0;i<8;i++){
   const r=await fetch(target+'?pageSize=100'+(page?'&pageToken='+encodeURIComponent(page):''),{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8500)});
   if(!r.ok)throw Error('PRICE_READ');
   const data=await r.json();
   for(const entry of data.documents||[]){
    const sku=entry.name?.split('/').at(-1),price=decode(entry);
    if(validId(sku)&&price)next.set(sku,price);
   }
   page=data.nextPageToken||'';
   if(!page){rows=next;fetched=Date.now();return true;}
  }
  throw Error('PRICE_LIST');
 }
 async function load(force=false){
  if(pending){const settled=await pending;if(!force)return settled;}
  if(!force&&fetched&&Date.now()-fetched<30000)return available;
  const job=list().catch(()=>false);pending=job;
  try{return available=await job;}finally{if(pending===job)pending=null;}
 }
 async function write(item,base,sale,reset){
  const who=uid(), target=url();
  if(!validId(item?.id)||(!reset&&(!validPrice(base)||(sale&&(!validPrice(sale)||sale>=base)))))throw Error('PRICE_VALUES');
  if(!target||!await owner()||uid()!==who)throw Error('OWNER');
  const s=await account()?.identity?.();
  if(s?.id!==who||uid()!==who||!s.token||globalThis.OPBRVisitorView?.enabled())throw Error('OWNER');
  const fields={basePrice:{integerValue:String(base)}};
  if(sale)fields.salePrice={integerValue:String(sale)};
  const r=await fetch(target+'/'+encodeURIComponent(item.id),{method:reset?'DELETE':'PATCH',headers:{Authorization:'Bearer '+s.token,
   ...(!reset?{'Content-Type':'application/json'}:{})},...(!reset?{body:JSON.stringify({fields})}:{}),
   credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok&&!(reset&&r.status===404))throw Error(r.status===403?'OWNER':'PRICE_WRITE');
  // An in-flight old list response cannot overwrite a confirmed edit.
  if(pending)await pending;
  if(reset)rows.delete(item.id);else rows.set(item.id,info(base,sale));
  fetched=Date.now();available=true;
 }
 const el=(name,cls,text)=>{const node=document.createElement(name);if(cls)node.className=cls;if(text)node.textContent=text;return node;};
 function editor(region,onChange){
  const dialog=el('dialog','opbr-market-dialog opbr-shop-price-dialog');
  region.append(dialog);
  let opener;
  dialog.addEventListener('close',()=>{if(dialog.open)return;dialog.replaceChildren();opener?.focus({preventScroll:true});opener=null;});
  return (item,trigger)=>{
   opener=trigger;
   const title=el('h3','',tr('Цена товара','Product pricing')+' · '+tr(item.ru,item.en));title.id='opbr-shop-price-title';dialog.setAttribute('aria-labelledby',title.id);
   const form=el('form','opbr-shop-price-form'), status=el('p','opbr-shop-price-status');status.setAttribute('role','status');
   const area=el('div','opbr-shop-price-fields'), actions=el('div','opbr-shop-price-actions');
   const price=current(item);
   const field=(text,value,required)=>{
    const label=el('label','',text),node=el('input');node.type='number';node.inputMode='numeric';node.min='1';node.max=String(max);node.step='1';node.required=required;node.value=value||'';label.append(node);area.append(label);return node;
   };
   const base=field(tr('Обычная цена','Regular price'),price.base,true);
   const sale=field(tr('Цена со скидкой (необязательно)','Sale price (optional)'),price.sale,false);
   const save=el('button','btn',tr('Сохранить','Save')), reset=el('button','chip',tr('По умолчанию','Restore default'));
   const close=el('button','chip',tr('Закрыть','Close'));close.type='button';close.onclick=()=>dialog.close();
   reset.type='button';save.type='submit';actions.append(save,reset,close);
   form.append(area,el('small','',tr('Оставь поле скидки пустым, чтобы её убрать. Цена по умолчанию: ','Leave sale blank to remove the discount. Default price: ')+item.price),status,actions);
   dialog.replaceChildren(title,form);dialog.showModal();base.focus();
   let busy=false;
   const apply=async restore=>{
    if(busy)return;
    const regular=toPrice(base.value), discounted=toPrice(sale.value);
    if(!restore&&(!regular||(sale.value!==''&&(!discounted||discounted>=regular)))){
     status.textContent=tr('Введи целые цены. Цена со скидкой должна быть меньше обычной.','Use whole prices. The sale price must be below the regular price.');return;
    }
    busy=true;for(const b of [save,reset,close])b.disabled=true;
    status.textContent=tr('Сохраняю…','Saving…');
    try{
     await write(item,regular,discounted,restore);onChange(item);if(dialog.open)dialog.close();
    }catch(e){
     status.textContent=e.message==='OWNER'?tr('Доступно только владельцу сайта.','Only the site owner can change prices.'):
      tr('Не удалось сохранить цены. Попробуй ещё раз.','Could not save prices. Try again.');
    }finally{
     busy=false;for(const b of [save,reset,close])b.disabled=false;
    }
   };
   dialog.oncancel=e=>{if(busy)e.preventDefault();};
   form.onsubmit=e=>{e.preventDefault();void apply(false);};reset.onclick=()=>void apply(true);
  };
 }
 globalThis.OPBRShopPrices=Object.freeze({current,load,owner,editor});
})();
