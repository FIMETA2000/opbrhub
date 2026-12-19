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
 const zone='Europe/Kyiv', dayMs=86400000;
 const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const bits=epoch=>Object.fromEntries(dayFormat.formatToParts(epoch).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
 const wall=(epoch)=>{const b=bits(epoch);return Date.UTC(b.year,b.month-1,b.day,b.hour,b.minute,b.second);};
 const dateInput=epoch=>{const b=bits(epoch);return [String(b.year).padStart(4,'0'),String(b.month).padStart(2,'0'),String(b.day).padStart(2,'0')].join('-');};
 function endOfSale(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return 0;
  const source=Date.parse(value+'T00:00:00Z');
  if(!Number.isFinite(source)||new Date(source).toISOString().slice(0,10)!==value)return 0;
  const target=source+dayMs;let instant=target;
  for(let i=0;i<4;i++){const drift=target-wall(instant);if(!drift)return instant;instant+=drift;}
  return 0;
 }
 const info=(base,sale,ends=0)=>Object.freeze({base,sale,effective:sale||base,ends});
 let rows=new Map(), fetched=0, pending=null, available=false,tick=0;
 const current=item=>{
  const p=rows.get(item.id)||info(item.price,0);
  return p.ends&&Date.now()>=p.ends?info(p.base,0):p;
 };
 function armExpiry(){
  clearTimeout(tick);tick=0;
  const now=Date.now(),next=Math.min(...[...rows.values()].map(row=>row.sale&&row.ends>now?row.ends:Infinity));
  if(Number.isFinite(next))tick=setTimeout(didExpire,Math.max(1,Math.min(next-now,2147483647)));
 }
 function didExpire(){
  armExpiry();globalThis.dispatchEvent(new Event('opbr:shop-price-expiry'));
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)didExpire();});
 function decode(doc){
  const fields=doc?.fields;
  if(!fields||Object.keys(fields).some(k=>!['basePrice','salePrice','saleEndsAt'].includes(k)))return null;
  const base=toPrice(fields.basePrice?.integerValue),sale=toPrice(fields.salePrice?.integerValue);
  if(!base||(Object.hasOwn(fields,'salePrice')&&(!sale||sale>=base)))return null;
  const hasEnd=Object.hasOwn(fields,'saleEndsAt'),end=hasEnd?Date.parse(fields.saleEndsAt?.timestampValue):0;
  if(hasEnd&&(!sale||!Number.isFinite(end)||end<=0))return null;
  return info(base,sale,end);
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
   if(!page){rows=next;fetched=Date.now();armExpiry();return true;}
  }
  throw Error('PRICE_LIST');
 }
 async function load(force=false){
  if(pending){const settled=await pending;if(!force)return settled;}
  if(!force&&fetched&&Date.now()-fetched<30000)return available;
  const job=list().catch(()=>false);pending=job;
  try{return available=await job;}finally{if(pending===job)pending=null;}
 }
 async function write(item,base,sale,end,reset){
  const who=uid(), target=url();
  if(!validId(item?.id)||(!reset&&(!validPrice(base)||(sale&&(!validPrice(sale)||sale>=base||!Number.isFinite(end)||Date.now()>=end)))))throw Error('PRICE_VALUES');
  if(!target||!await owner()||uid()!==who)throw Error('OWNER');
  const s=await account()?.identity?.();
  if(s?.id!==who||uid()!==who||!s.token||globalThis.OPBRVisitorView?.enabled())throw Error('OWNER');
  const fields={basePrice:{integerValue:String(base)}};
  if(sale){fields.salePrice={integerValue:String(sale)};fields.saleEndsAt={timestampValue:new Date(end).toISOString()};}
  const r=await fetch(target+'/'+encodeURIComponent(item.id),{method:reset?'DELETE':'PATCH',headers:{Authorization:'Bearer '+s.token,
   ...(!reset?{'Content-Type':'application/json'}:{})},...(!reset?{body:JSON.stringify({fields})}:{}),
   credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok&&!(reset&&r.status===404))throw Error(r.status===403?'OWNER':'PRICE_WRITE');
  // An in-flight old list response cannot overwrite a confirmed edit.
  if(pending)await pending;
  if(reset)rows.delete(item.id);else rows.set(item.id,info(base,sale,end));
  fetched=Date.now();available=true;armExpiry();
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
   const endLabel=el('label','',tr('Последний день скидки (Киев)','Last day of sale (Kyiv)')),endDate=el('input');
   endDate.type='date';endDate.min=dateInput(Date.now());endDate.value=price.ends?dateInput(price.ends-1):'';
   endLabel.append(endDate);area.append(endLabel);
   const syncDate=()=>{endDate.disabled=!sale.value;endDate.required=Boolean(sale.value);};
   syncDate();sale.addEventListener('input',syncDate);
   const save=el('button','btn',tr('Сохранить','Save')), reset=el('button','chip',tr('По умолчанию','Restore default'));
   const close=el('button','chip',tr('Закрыть','Close'));close.type='button';close.onclick=()=>dialog.close();
   reset.type='button';save.type='submit';actions.append(save,reset,close);
   form.append(area,el('small','',tr('Оставь поле скидки пустым, чтобы её убрать. Цена по умолчанию: ','Leave sale blank to remove the discount. Default price: ')+item.price),status,actions);
   dialog.replaceChildren(title,form);dialog.showModal();base.focus();
   let busy=false;
   const apply=async restore=>{
    if(busy)return;
    const regular=toPrice(base.value), discounted=toPrice(sale.value), expires=discounted?endOfSale(endDate.value):0;
    if(!restore&&(!regular||(sale.value!==''&&(!discounted||discounted>=regular)))){
     status.textContent=tr('Введи целые цены. Цена со скидкой должна быть меньше обычной.','Use whole prices. The sale price must be below the regular price.');return;
    }
    if(!restore&&discounted&&(!expires||expires<=Date.now())){
     status.textContent=tr('Выбери последний день скидки, не раньше сегодняшнего по Киеву.','Choose a last day that has not passed in Kyiv.');return;
    }
    busy=true;for(const b of [save,reset,close])b.disabled=true;
    status.textContent=tr('Сохраняю…','Saving…');
    try{
     await write(item,regular,discounted,expires,restore);onChange(item);if(dialog.open)dialog.close();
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
