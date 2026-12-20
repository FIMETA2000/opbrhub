(() => {
 'use strict';
 const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
 const live=location.origin==='https://opbrbase.web.app';
 const demo=location.origin==='https://fimeta2000.github.io'&&/^\/opbrhub\/(?:index\.html)?$/.test(location.pathname);
 const account=()=>globalThis.OPBRAccountAPI;
 const uid=()=>account()?.session()?.id||'';
 const badge=()=>'<img class="opbr-shop-gem" src="assets/shop/gem.png" alt="" width="28" height="23" decoding="async">';
 const numberFormatter=new Intl.NumberFormat(tr('ru','en'));
 const number=x=>numberFormatter.format(x);
 const routes=()=>[
  ['gems',tr('За гемы','For gems')],
  ['tokens',tr('За токены','For tokens')]
 ];
 const messages=()=>({
  chat:tr('Сообщение в чате','Chat message'),
  comment:tr('Комментарий','Comment'),
  daily:tr('Ежедневный вход','Daily visit'),
  welcome:tr('Приветственный подарок','Welcome gift'),
  bug:tr('Подтверждённая ошибка','Confirmed bug report')
 });
 const validID=id=>/^[\w-]{1,128}$/.test(id);
 async function query(action,body){
  const who=uid(),project=globalThis.OPBRPlayerConfig?.projectId;
  if(!live||!validID(who)||!/^[a-z][a-z0-9-]{5,29}$/.test(project||''))throw Error('AUTH_REQUIRED');
  const s=await account()?.identity();
  if(s?.id!==who||uid()!==who||!s.token)throw Error('AUTH_REQUIRED');
  const parent='projects/'+project+'/databases/(default)/documents/gem_accounts/'+encodeURIComponent(who);
  const r=await fetch('https://firestore.googleapis.com/v1/'+parent+':'+action,{method:'POST',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+s.token,'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok||uid()!==who)throw Error('REWARDS_UNAVAILABLE');
  return await r.json();
 }
 let cache=null,pending=null,walletGeneration=0;
 async function wallet(force=false){
  const who=uid();
  if(!live||!who)return null;
  if(pending?.who===who)return pending.promise;
  if(!force&&cache?.who===who&&Date.now()-cache.at<30000)return cache.value;
  const ticket=++walletGeneration;
  const state={who};
  state.promise=(async()=>{
   const [rows,spent]=await Promise.all([query('runAggregationQuery',{structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'rewards'}]},aggregations:[{sum:{field:{fieldPath:'amount'}},alias:'total'}]}}),globalThis.OPBRTokens?.gemSpent?.()??0]);
   const raw=rows.find(row=>row.result)?.result?.aggregateFields?.total;
   const gross=Number(raw?.integerValue??raw?.doubleValue??0);
   if(!Number.isSafeInteger(gross)||gross<0||!Number.isSafeInteger(spent)||spent<0)throw Error('INVALID_BALANCE');
   const count=Math.max(0,gross-spent);
   if(ticket===walletGeneration&&uid()===who){cache={who,value:count,at:Date.now()};paintBalance(count);}
   return count;
  })();
  pending=state;
  try{return await state.promise;}finally{if(pending===state)pending=null}
 }
 function paintBalance(count){
  for(const title of document.querySelectorAll('[data-gem-count]'))title.textContent=Number.isSafeInteger(count)?number(count):'—';
 }
 function template(){
  return '<section class="opbr-shop" data-no-l10n aria-labelledby="opbr-shop-title"><header class="opbr-shop-hero"><div><p class="eyebrow">OPBRBASE</p><h1 id="opbr-shop-title">'+tr('Магазин','Shop')+'</h1><p>'+tr('Гемы за активность. Токены за находки.','Gems for activity. Tokens for discoveries.')+'</p></div><div class="opbr-shop-wallet-tools"><div class="opbr-shop-balance">'+badge()+'<span>'+tr('Гемы','Gems')+'</span><strong data-gem-count>—</strong></div><div class="opbr-shop-help-tools"><button type="button" class="opbr-gem-help chip" data-gem-help aria-haspopup="dialog"><span aria-hidden="true">?</span>'+tr('Как получить гемы','How to earn gems')+'</button><button type="button" class="opbr-gem-help opbr-token-help chip" data-token-help aria-haspopup="dialog"><img src="assets/shop/tokens/shop.png" width="20" height="20" alt="">'+tr('Как получить токены','How to find tokens')+'</button></div></div></header>'+
   (demo?'<p class="opbr-shop-demo">'+tr('Зеркало: тестовый магазин. Баланс и письма здесь показаны для примера.','Mirror: demo shop. Balance and mail shown here are examples.')+'</p>':'')+
   '<div data-shop-arrivals></div><nav class="opbr-shop-tabs" aria-label="'+tr('Разделы магазина','Shop sections')+'"></nav><section class="opbr-shop-panel" data-shop-panel></section></section>';
 }
 function showInfo(node,header,body){
  const h=document.createElement('h2'),p=document.createElement('p');h.textContent=header;p.textContent=body;node.replaceChildren(h,p);
 }
 function earnList(){
  const list=document.createElement('ul');list.className='opbr-shop-earn';
  for(const [amount,reason] of [
   ['+1',tr('За сообщение в чате. Гем начисляется не чаще раза в 5 минут. Повтор текста подряд не засчитывается.','For a chat message. Earn at most one gem every 5 minutes. Identical messages in a row do not count.')],
   ['+1',tr('За новый комментарий. Награда начисляется не чаще раза в 10 минут в каждом разделе.','For a new comment. Earn the reward at most once every 10 minutes per section.')],
   ['+300',tr('Приветственный подарок. Начисляется один раз на аккаунт. Уведомление приходит в почту.','Welcome gift. Awarded once per account, with a notification in Mail.')],
   ['+10',tr('За первый вход за день. Награда приходит в почту.','For your first visit of the day. The reward appears in Mail.')],
   ['+20',tr('За подтверждённую ошибку. 20 гемов по умолчанию, администратор может изменить сумму.','For a confirmed bug. 20 gems by default; the administrator can change the amount.')],
   ['🎮',tr('В мини-играх. Награда будет зависеть от режима и результата, в том числе от победы.','In mini-games. Rewards will depend on the mode and result, including wins.')]
  ]){
   const item=document.createElement('li'),label=document.createElement('strong'),text=document.createElement('span');label.textContent=amount;text.textContent=reason;item.append(label,text);list.append(item);
  }
  return list;
 }

 function tokenGuide(){
  const fragment=document.createDocumentFragment(),list=document.createElement('ol');
  list.className='opbr-shop-earn opbr-token-guide';
  const steps=[
   [tr('Войди в аккаунт','Sign in'),tr('Токены сохраняются в твоём профиле.','Tokens are saved to your profile.')],
   [tr('Найди значок черепка','Look for a skull icon'),tr('На странице персонажа с таким значком есть шанс найти токен. Тип токена зависит от персонажа.','Characters with a skull icon can drop a token. The token type depends on the character.')],
   [tr('Загляни в разделы страницы','Explore the character page'),tr('Открывай навыки, трейты и другие разделы. Если токен выпадет, его картинка появится среди текста или таблиц.','Open skills, traits and other sections. If a token drops, its icon appears among the text or tables.')],
   [tr('Нажми на картинку токена','Click or tap the token'),tr('Токен добавится в твой баланс. Его можно потратить в соответствующем разделе магазина.','The token is added to your balance. Spend it in the matching shop section.')]
  ];
  steps.forEach(([title,copy],idx)=>{
   const row=document.createElement('li'),number=document.createElement('span'),text=document.createElement('div'),head=document.createElement('strong'),body=document.createElement('p');
   number.textContent=String(idx+1);number.className='opbr-token-guide-step';head.textContent=title;body.textContent=copy;text.append(head,body);row.append(number,text);list.append(row);
  });
  const note=document.createElement('p'),link=document.createElement('a');
  note.className='opbr-token-guide-note';
  note.textContent=tr('У каждого персонажа новая попытка доступна раз в три дня. Обновление страницы не даёт новой попытки, но возвращает выпавший токен, если ты ещё его не забрал.','Each character offers a new attempt every three days. Reloading does not give a new attempt, but restores a token you found and have not yet picked up.');
  link.className='btn';link.href='#catalog';link.textContent=tr('К персонажам','Browse characters');
  fragment.append(list,note,link);return fragment;
 }
 function mountHelp(root,kind,label,content){
  const trigger=root.querySelector('[data-'+kind+'-help]');if(!trigger)return;
  const dialog=document.createElement('dialog');dialog.className='opbr-gem-dialog';dialog.dataset.noL10n='';
  dialog.setAttribute('aria-labelledby','opbr-'+kind+'-help-title');
  const header=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');
  title.id='opbr-'+kind+'-help-title';title.textContent=label;dialog.dataset.shopGuide=kind;
  close.type='button';close.className='chip';close.textContent='×';close.setAttribute('aria-label',tr('Закрыть','Close'));
  close.onclick=()=>dialog.close();header.append(title,close);
  dialog.append(header,content());trigger.closest('.opbr-shop').append(dialog);
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  trigger.onclick=()=>{if(!dialog.open)dialog.showModal();};
 }
 function earnPanel(node,item){
  showInfo(node,tr('За гемы','For gems'),tr('Оформление для твоего профиля.','Cosmetics for your profile.'));
  node.classList.add('opbr-shop-gem-panel');
  const art=document.createElement('img');art.className='opbr-shop-gem-display';art.src='assets/shop/gem.png';art.alt='';art.width=112;art.height=112;node.prepend(art);
  if(!demo&&!uid()){
   const buttons=document.createElement('div'),a=document.createElement('a');
   buttons.className='opbr-shop-actions';a.className='chip';a.href='#player/login';a.textContent=tr('Войти в аккаунт','Sign in');buttons.append(a);node.append(buttons);
  }
  globalThis.OPBRTokens?.products?.(node,'gems',item);
 }
 function mount(root,selected,category,item){
  const bar=root.querySelector('.opbr-shop-tabs'),panel=root.querySelector('[data-shop-panel]');if(!bar||!panel)return;
  mountHelp(root,'gem',tr('Как получить гемы','How to earn gems'),earnList);
  mountHelp(root,'token',tr('Как получить токены','How to find tokens'),tokenGuide);
  if(selected==='gems'&&category==='help')root.querySelector('[data-gem-help]')?.click();
  const sections=routes(), key=selected==='bugs'||sections.some(([k])=>k===selected)?selected:'gems';
  for(const [id,text] of sections){
   const a=document.createElement('a');a.className='chip';a.href='#shop/'+id;if(id==='gems')a.innerHTML=badge();if(id==='tokens'&&globalThis.OPBRTokens)a.append(globalThis.OPBRTokens.icon());a.append(text);
   if(id===key)a.setAttribute('aria-current','page');
   bar.append(a);
  }
  if(demo){const count=root.querySelector('[data-gem-count]');if(count)count.textContent=number(globalThis.OPBRTokens?.demoGemBalance?.()??12);}
  else if(uid())void wallet().then(value=>{if(root.isConnected)paintBalance(value)}).catch(()=>{});
  const arrivals=root.querySelector('[data-shop-arrivals]');
  if(arrivals){
   if(key==='gems'&&!category&&!item)globalThis.OPBRTokens?.newArrivals?.(arrivals);
   if(!arrivals.childElementCount)arrivals.remove();
  }
  if(key==='gems')earnPanel(panel,selected==='gems'&&!category?item:'');
  else if(key==='tokens')globalThis.OPBRTokens?.panel(panel,category,item);
  else bugs(panel);
 }
 function minigames(view){
  const gacha=view==='gacha',title=gacha?tr('Гача','Gacha'):tr('Мини-игры','Mini-games');
  const copy=gacha?tr('Здесь позже появится витрина для открытия предметов.','An item showcase will open here later.'):tr('Мини-игры скоро появятся','Mini-games are coming soon');
  const icon=globalThis.OPBRIcons?.icon(gacha?'gift':'minigames')||'';
  return '<section class="opbr-shop" data-no-l10n><header class="opbr-shop-hero"><div><p class="eyebrow">OPBRBASE</p><h1>'+title+'</h1><span class="chip">'+tr('В разработке','In development')+'</span><p>'+copy+'</p></div><span class="opbr-minigames-mark" aria-hidden="true">'+icon+'</span></header></section>';
 }
 function bugs(node){
  if(!demo&&!uid()){
   showInfo(node,tr('Сообщить об ошибке','Report a bug'),tr('Войди в профиль, чтобы отправить ошибку на рассмотрение.','Sign in to submit a bug for review.'));
   const a=document.createElement('a');a.className='btn';a.href='#player/login';a.textContent=tr('Войти','Sign in');node.append(a);return;
  }
  if(!node.isConnected)return;
  if(globalThis.OPBRGemBugs)globalThis.OPBRGemBugs.mount(node,{owner:false,demo});
  else showInfo(node,tr('Сообщить об ошибке','Report a bug'),tr('Форма пока недоступна.','The form is not available yet.'));
 }
 const sample=()=>['daily','chat','comment'].map((reason,i)=>({reason,amount:i===0?10:1,at:new Date(Date.now()-i*840000),name:''}));
 async function rewards(cursor){
  const sorting=[{field:{fieldPath:'createdAt'},direction:'DESCENDING'},{field:{fieldPath:'__name__'},direction:'DESCENDING'}];
  const result=await query('runQuery',{structuredQuery:{from:[{collectionId:'rewards'}],orderBy:sorting,limit:31,...(cursor?{startAt:{before:false,values:[{timestampValue:cursor.stamp},{referenceValue:cursor.name}]}}:{})}});
  return result.filter(x=>x.document).map(({document:d})=>({reason:d.fields?.reason?.stringValue,amount:Number(d.fields?.amount?.integerValue),stamp:d.fields?.createdAt?.timestampValue,at:new Date(d.fields?.createdAt?.timestampValue),name:d.name})).filter(x=>Number.isSafeInteger(x.amount)&&x.amount>0&&Number.isFinite(x.at.getTime())&&Object.hasOwn(messages(),x.reason));
 }
 async function mail(root,{demo:sampleMode=false}={}){
  const box=document.createElement('section'),title=document.createElement('h2'),list=document.createElement('ol'),status=document.createElement('p'),more=document.createElement('button');
  box.className='opbr-gem-mail';box.dataset.noL10n='';title.textContent=tr('Награды','Rewards');
  status.setAttribute('role','status');list.className='opbr-gem-receipts';
  more.className='chip';more.type='button';more.textContent=tr('Показать ещё','Show more');more.hidden=true;
  box.append(title,status,list,more);root.replaceChildren(box);
  let cursor=null;
  async function load(){
   more.disabled=true;status.textContent=tr('Загрузка наград…','Loading rewards…');
   try{
    const rows=sampleMode?sample():await rewards(cursor);
    if(!box.isConnected)return;
    status.textContent=rows.length||cursor?'':tr('Наград пока нет.','No rewards yet.');
    const format=new Intl.DateTimeFormat(tr('ru','en'),{dateStyle:'medium',timeStyle:'short'}),names=messages();
    for(const row of rows.slice(0,30)){
     const item=document.createElement('li'),name=document.createElement('strong'),amount=document.createElement('b'),time=document.createElement('time');
     name.textContent=names[row.reason];amount.textContent='+'+number(row.amount);
     time.dateTime=row.at.toISOString();time.textContent=format.format(row.at);
     item.innerHTML=badge();item.append(name,time,amount);list.append(item);
    }
    cursor=rows[29]||null;more.hidden=rows.length<=30;more.textContent=tr('Показать ещё','Show more');
   }catch{
    if(!box.isConnected)return;
    status.textContent=tr('Не удалось загрузить награды.','Could not load rewards.');
    more.textContent=tr('Повторить','Retry');more.hidden=false;
   }finally{more.disabled=false}
  }
  more.onclick=()=>void load();
  await load();
 }
 let lastClaim=0;
 function syncHeader(){
  const holder=document.querySelector('[data-opbr-wallet]');
  if(holder)holder.hidden=!live||!uid();
  if(!live)return;
  if(!uid()){walletGeneration++;cache=null;paintBalance(null);return;}
  void wallet().catch(()=>{});
 }
 async function visit(refreshWallet=true){
  if(refreshWallet)syncHeader();
  if(!live||!uid()||document.hidden||Date.now()-lastClaim<60000)return;
  lastClaim=Date.now();
  try{if((await globalThis.OPBRGemDaily?.claim())?.status==='claimed')window.dispatchEvent(new Event('opbr:gems-changed'));}catch{}
 }
 globalThis.OPBRGemShop=Object.freeze({live,demo,template,mount,minigames,mail,wallet});
 let balanceTimer;
 window.addEventListener('opbr:gems-changed',()=>{if(demo){paintBalance(globalThis.OPBRTokens?.demoGemBalance?.()??12);return;}if(live&&uid()){cache=null;clearTimeout(balanceTimer);balanceTimer=setTimeout(()=>{const maybe=pending?.promise;void Promise.resolve(maybe).catch(()=>{}).then(()=>wallet(true)).catch(()=>{});},750);}});
 window.addEventListener('opbr:community-auth',()=>{lastClaim=0;visit();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)visit();});
 let midnightTimer;
 function scheduleMidnight(){
  if(!live)return;
  clearTimeout(midnightTimer);
  const next=new Date();next.setHours(24,0,0,0);
  midnightTimer=setTimeout(()=>{lastClaim=0;void visit(false);scheduleMidnight();},Math.max(1000,next.getTime()-Date.now()+250));
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleMidnight();});
 document.addEventListener('DOMContentLoaded',()=>{visit();if(live){setInterval(()=>{void visit(false);},60000);scheduleMidnight();}},{once:true});
})();