(()=>{
'use strict';
const G=globalThis;
const a=()=>G.OPBRAccountAPI;
const live=()=>G.OPBRGemShop?.live===true;
const tr=(ru,en)=>G.OPBRLang?.language==='en'?en:ru;
const uuid=/^[0-9a-f-]{36}$/;
const uidPattern=/^[\w-]{1,128}$/;
const project=()=>G.OPBRPlayerConfig?.projectId||'';
const db=()=> 'projects/'+project()+'/databases/(default)/documents';
const reports='/gem_bug_reports/';
const perPage=20,maxAmount=1000000,defaultAward=20;
const states=new Set(['pending','approved','declined']);
const read=(d,k)=>d?.fields?.[k]?.stringValue||'';
const time=(d,k)=>d?.fields?.[k]?.timestampValue||'';
const str=stringValue=>({stringValue}), int=n=>({integerValue:String(n)});
const current=()=>a()?.session?.()?.id;
const eligible=()=>Boolean(a()?.local&&uidPattern.test(current()||''));
const login=()=>a()?.local?'#player/login':(a()?.portal||G.OPBRPlayerConfig?.accountSite||'https://opbrbase.web.app').replace(/\/+$/,'')+'/#player/login';
function same(s){return eligible()&&s?.id===current();}
async function identity(){
 if(!eligible())throw Error('login');
 const s=await a().identity();
 if(!s?.token||!same(s))throw Error('login');
 return s;
}
async function request(path,s,body){
 if(!live()||!same(s))throw Error('login');
 if(!/^[a-z][a-z0-9-]{5,29}$/.test(project()))throw Error('config');
 const r=await fetch('https://firestore.googleapis.com/v1/'+db()+path,{method:body?'POST':'GET',
  headers:{Authorization:'Bearer '+s.token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),
  credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(11000)});
 if(!r.ok){const d=await r.json().catch(()=>null);throw Error(d?.error?.status||'net');}
 const out=await r.json();if(!same(s))throw Error('login');
 return out;
}
const filter=(fieldPath,stringValue)=>({fieldFilter:{field:{fieldPath},op:'EQUAL',value:{stringValue}}});
function decode(doc){
 const name=doc?.name||'',prefix=db()+reports,id=name.startsWith(prefix)?name.slice(prefix.length):'';
 const reporter=read(doc,'reporter'),status=read(doc,'status'),created=time(doc,'createdAt'),amount=Number(doc?.fields?.amount?.integerValue||0);
 if(!uuid.test(id)||!uidPattern.test(reporter)||!states.has(status)||!Number.isFinite(Date.parse(created)))return null;
 return {id,name,reporter,status,created,title:read(doc,'title'),text:read(doc,'text'),page:read(doc,'page'),nick:read(doc,'nick'),amount,decided:time(doc,'decidedAt'),updated:doc.updateTime};
}
async function list(owner,archive,after){
 const s=await identity();
 const structuredQuery={from:[{collectionId:'gem_bug_reports'}],limit:perPage,orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}]};
 if(!owner)structuredQuery.where=filter('reporter',s.id);
 else if(!archive)structuredQuery.where=filter('status','pending');
 if(after)structuredQuery.startAt={before:false,values:[{referenceValue:after}]};
 const out=await request(':runQuery',s,{structuredQuery});
 const docs=Array.isArray(out)?out.flatMap(x=>x.document?[x.document]:[]):[];
 const rows=docs.map(decode).filter(Boolean).sort((x,y)=>y.created.localeCompare(x.created));
 // Use this list's read timestamp, not a later query that could mark an unseen new report.
 const readTime=Array.isArray(out)?out.find(x=>Number.isFinite(Date.parse(x.readTime)))?.readTime:'';
 return {rows,readTime,next:docs.length===perPage?docs.at(-1)?.name||null:null};
}
const change=(path,fields,{clocks=[],updateTime,mask,exists}={})=>({update:{name:db()+path,fields},...(clocks.length?{updateTransforms:clocks.map(fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'}))}:{}),...(mask?{updateMask:{fieldPaths:mask}}:{}),
 ...(updateTime?{currentDocument:{updateTime}}:exists!==undefined?{currentDocument:{exists}}:{})});
function cleanInput(data){
 const [title,text,page]=['title','text','page'].map(key=>String(data?.[key]||'').trim());
 const ok=(v,min,max)=>Array.from(v).length>=min&&Array.from(v).length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(v);
 if(!ok(title,3,100)||/[\r\n]/.test(title)||!ok(text,8,2000)||!ok(page,0,250)||/[\r\n]/.test(page))throw Error('fields');
 return {title,text,page};
}
async function report(data){
 const form=cleanInput(data),s=await identity(),profile=await a()?.profile(),nick=String(profile?.name||'').trim();
 if(!nick)throw Error('profile');
 const id=crypto.randomUUID(),path=reports+id;
 const fields={reporter:str(s.id),nick:str(nick),title:str(form.title),text:str(form.text),page:str(form.page),status:str('pending')};
 await request(':commit',s,{writes:[
  change(path,fields,{clocks:['createdAt'],exists:false}),
  change('/gem_bug_report_rate/'+s.id,{reportId:str(id)},{clocks:['lastAt']})
 ]});
}
const validAmount=n=>Number.isSafeInteger(n)&&n>=1&&n<=maxAmount;
async function decide(row,award,amount=award?defaultAward:0){
 if(!row||!uuid.test(row.id)||!uidPattern.test(row.reporter)||row.status!=='pending'||!row.updated)throw Error('report');
 if(award&&!validAmount(amount))throw Error('amount');
 const s=await identity(), status=award?'approved':'declined', n=award?amount:0;
 const writes=[change(reports+row.id,{status:str(status),amount:int(n)},{clocks:['decidedAt'],updateTime:row.updated,mask:['status','amount']})];
 if(award)writes.push(change('/gem_accounts/'+row.reporter+'/rewards/'+row.id,{amount:int(n),reason:str('bug'),reportId:str(row.id)},{clocks:['createdAt'],exists:false}));
 await request(':commit',s,{writes});
}
const e=(tag,text='',cls='')=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;};
const b=(label)=>{const node=e('button',label,'chip');node.type='button';return node;};
const day=t=>new Date(t).toLocaleDateString(G.OPBRLang?.language==='en'?'en':'ru',{day:'numeric',month:'short',year:'numeric'});
const fmt=n=>new Intl.NumberFormat(G.OPBRLang?.language==='en'?'en':'ru').format(n);
const messages={
 fields:()=>tr('Проверь заголовок (3–100 символов), описание (8–2000) и страницу (до 250).','Check the title (3–100 characters), description (8–2000), and page (up to 250).'),
 login:()=>tr('Войди в профиль, чтобы продолжить.','Sign in to continue.'),
 profile:()=>tr('Сначала укажи ник в профиле.','Set a nickname in your profile first.'),
 amount:()=>tr('Укажи целое число самоцветов от 1 до 1 000 000.','Enter a whole number of gems from 1 to 1,000,000.'),
 FAILED_PRECONDITION:()=>tr('Заявка уже изменилась. Обнови список.','This report changed. Refresh the list.'),
 ALREADY_EXISTS:()=>tr('Награда уже начислена. Обнови список.','The reward has already been granted. Refresh the list.')
};
function err(ex,kind){
 if(messages[ex?.message])return messages[ex.message]();
 if(kind==='report'&&ex?.message==='PERMISSION_DENIED')return tr('Не удалось отправить. Проверь профиль или подожди 30 секунд после прошлой заявки.','Could not submit. Check your profile or wait 30 seconds after your last report.');
 if(kind==='decide')return tr('Не удалось сохранить решение. Обнови список и проверь доступ.','Could not save the decision. Refresh the list and check access.');
 return tr('Не удалось загрузить заявки. Попробуй ещё раз.','Could not load reports. Try again.');
}
const labels=()=>({pending:tr('На рассмотрении','Pending'),approved:tr('Одобрено','Approved'),declined:tr('Отклонено','Declined')});
function example(owner){
 return [
  {id:'example-1',reporter:'demo',status:'pending',nick:'DemoPlayer',title:tr('Перенос героя на телефоне','Moving a character on a phone'),text:tr('Когда переключаюсь между рангами, карточка не всегда попадает в нужный ряд.','When switching ranks, the card sometimes lands in the wrong row.'),page:'#tier',created:new Date().toISOString(),amount:0},
  {id:'example-2',reporter:'demo',status:'approved',nick:owner?'DemoGuest':'DemoPlayer',title:tr('Фильтр каталога','Catalogue filter'),text:tr('После сброса фильтр элемента оставался активным.','The element filter stayed active after resetting all filters.'),page:'#catalog',created:'2026-12-18T16:00:00.000Z',amount:40}
 ];
}
let demoReviewFixture;
function mount(root,{owner=false,demo=false,onSeen,onDemoAward}={}){
 root.opbrGemBugsDispose?.();
 const heading=owner?tr('Проверка баг-репортов','Review bug reports'):tr('Сообщить об ошибке','Report a bug');
 const section=e('section','','gem-bugs');section.dataset.noL10n='';root.replaceChildren(section);
 const intro=e('div','','gem-bugs-head');
 intro.append(e('h2',heading),e('p',owner?tr('Одобри полезный репорт и назначь награду в самоцветах.','Approve a useful report and choose a reward in gems.'):tr('Расскажи, где и как воспроизвести ошибку. Текст видишь только ты и администратор.','Tell us where the bug happened and how to reproduce it. Only you and the site admin can see your report.')));
 section.append(intro);
 if(demo)section.append(e('p',tr('Демонстрация: заявки и награды не отправляются на сайт.','Demo: reports and rewards are not sent to the live site.'),'gem-bugs-demo'));
 if(!demo&&!live()){section.append(e('p',tr('Баг-репорты пока недоступны.','Bug reports are not available yet.')));return;}
 if(!owner&&!demo)intro.append(e('p',tr('За подтверждённую ошибку ты получишь '+defaultAward+' гемов.','You’ll get '+defaultAward+' gems for a confirmed bug.'),'gem-bugs-award'));
 if(!demo&&!eligible()){const p=e('p',tr('Войди в профиль, чтобы отправить и отслеживать заявку. ','Sign in to submit and track a report. ')), link=e('a',tr('Войти','Sign in'));link.href=login();p.append(link);section.append(p);return;}
 const account=current(), still=()=>section.isConnected&&(demo||same({id:account}));
 if(!demo){
  const c=new AbortController();root.opbrGemBugsDispose=()=>c.abort();
  const release=()=>{if(!section.isConnected)c.abort();};
  G.addEventListener('hashchange',release,{signal:c.signal});
  G.addEventListener('opbr:community-auth',()=>{
   if(!section.isConnected){c.abort();return;}
   if(!same({id:account}))mount(root,{owner:false,demo:false});
  },{signal:c.signal});
 }
 const fixture=demo?(owner?(demoReviewFixture??=example(true)):example(false)):null;
 const notice=e('p','','gem-bugs-status');notice.setAttribute('role','status');
 const toolbar=e('div','','gem-bugs-toolbar'), caption=e('h3',owner?tr('Заявки','Reports'):tr('Мои заявки','My reports'));
 const refresh=b(tr('Обновить','Refresh')), filters=e('div','','gem-bugs-filters'),
 todo=b(tr('Ожидают','Pending')), all=b(tr('Все','All'));
 toolbar.append(caption,filters);
 if(owner)filters.append(todo,all);
 filters.append(refresh);
 const output=e('div','','gem-bugs-list'), more=b(tr('Показать ещё','Show more'));more.hidden=true;
 const status=e('p','','gem-bugs-status');status.setAttribute('role','status');
 let archive=false,pending=false,cursor=null,rev=0,seen=new Set(), changePending=false;
 if(!owner){
  const form=e('form','','gem-bugs-form');
  const field=(label,input)=>{const node=e('label',label);node.append(input);form.append(node);return input;};
  const t=e('input');t.required=true;t.minLength=3;t.maxLength=100;
  const text=e('textarea');text.required=true;text.minLength=8;text.maxLength=2000;text.rows=4;text.placeholder=tr('Что ты сделал, что ожидал и что произошло?','What did you do, what did you expect, and what happened?');
  const page=e('input');page.maxLength=250;page.placeholder=tr('Например: #tier','For example: #tier');
  field(tr('Короткое название','Short title'),t);field(tr('Что произошло','What happened'),text);field(tr('Раздел или ссылка (необязательно)','Page or link (optional)'),page);
  const submit=e('button',tr('Отправить репорт','Send report'),'btn');submit.type='submit';form.append(submit,notice);section.append(form);
  form.onsubmit=async event=>{
   event.preventDefault();if(submit.disabled)return;
   submit.disabled=true;notice.textContent=tr('Отправляем…','Sending…');
   try{
    const data=cleanInput({title:t.value,text:text.value,page:page.value});
    if(demo)fixture.unshift({id:crypto.randomUUID(),reporter:'demo',status:'pending',created:new Date().toISOString(),nick:'DemoPlayer',...data});
    else await report(data);
    if(!still())return;
    form.reset();
    notice.textContent=demo?tr('Пример добавлен только на этой странице.','Example added to this page only.'):tr('Заявка отправлена администратору.','Report sent to the admin.');
    await reload();
   }catch(ex){if(still())notice.textContent=err(ex,'report');}
   finally{if(still())submit.disabled=false;}
  };
 }else section.append(notice);
 section.append(toolbar,status,output,more);
 function paintFilters(){
  todo.setAttribute('aria-pressed',String(!archive));all.setAttribute('aria-pressed',String(archive));
 }
 function card(r){
  const box=e('article','','gem-bugs-card'), bar=e('header'), copy=e('div'), badge=e('span',labels()[r.status],'gem-bugs-badge');badge.dataset.state=r.status;
  const meta=e('p',[owner?r.nick:'',day(r.created),r.page].filter(Boolean).join(' · '),'gem-bugs-meta');
  copy.append(e('h4',r.title),meta);bar.append(copy,badge);
  const body=e('details'), summary=e('summary',tr('Подробности','Details'));body.append(summary,e('p',r.text,'gem-bugs-text'));box.append(bar,body);
  if(r.status==='approved'){
   box.append(e('p',tr('Начислено: ','Awarded: ')+fmt(r.amount)+tr(' самоцветов',' gems'),'gem-bugs-award'));
  }
  if(r.decided&&r.status!=='pending')box.append(e('p',tr('Рассмотрено: ','Reviewed: ')+day(r.decided),'gem-bugs-meta'));
  if(owner&&r.status==='pending'){
   const form=e('form','','gem-bugs-moderate'), label=e('label',tr('Самоцветы','Gems')), amount=e('input');
   amount.type='number';amount.min=1;amount.max=maxAmount;amount.step=1;amount.value=String(defaultAward);amount.required=true;amount.inputMode='numeric';label.append(amount);
   const approve=e('button',tr('Одобрить и начислить','Approve and award'),'btn');approve.type='submit';
   const reject=b(tr('Отклонить','Decline'));
   form.append(label,approve,reject);box.append(form);
   const settle=async award=>{
    if(changePending)return;
    const n=award?amount.valueAsNumber:0;
    if(award&&!validAmount(n)){notice.textContent=messages.amount();return;}
    if(!award&&!confirm(tr('Отклонить репорт без награды?','Decline the report without a reward?')))return;
    changePending=true;
    approve.disabled=reject.disabled=true;notice.textContent=tr('Сохраняем решение…','Saving the decision…');
    try{
     if(demo){r.status=award?'approved':'declined';r.amount=n;r.decided=new Date().toISOString();if(award)onDemoAward?.({id:r.id,title:r.title,amount:n});}
     else {await decide(r,award,n);if(award)G.dispatchEvent(new Event('opbr:gems-changed'));}
     if(!still())return;
     notice.textContent=award?(demo?tr('Демонстрационная награда: ','Demo reward: '):tr('Награда начислена: ','Reward granted: '))+fmt(n)+tr(' самоцветов.',' gems.'):tr('Заявка отклонена.','Report declined.');
     await reload();
    }catch(ex){if(still())notice.textContent=err(ex,'decide');}
    finally{changePending=false;if(still())approve.disabled=reject.disabled=false;}
   };
   form.onsubmit=event=>{event.preventDefault();void settle(true);};reject.onclick=()=>settle(false);
  }
  return box;
 }
 async function load(append=false){
  if(!still())return;
  const readRev=++rev;
  pending=true;more.hidden=true;status.textContent=tr('Загрузка…','Loading…');
  if(!append){output.replaceChildren();cursor=null;seen=new Set();}
  try{
   const result=demo?{rows:fixture.filter(x=>!owner||archive||x.status==='pending'),next:null}:await list(owner,archive,append?cursor:null);
   if(readRev!==rev||!still())return;
   for(const r of result.rows){if(seen.has(r.id))continue;seen.add(r.id);output.append(card(r));}
   cursor=result.next;more.hidden=!cursor;
   if(owner&&!demo&&!append&&result.readTime)onSeen?.(result.readTime);
   more.textContent=tr('Показать ещё','Show more');more.onclick=()=>{if(!pending&&cursor)void load(true);};
   status.textContent=seen.size?'':owner&&!archive?tr('Нет заявок на рассмотрении.','No reports pending.'):tr('Заявок пока нет.','No reports yet.');
  }catch(ex){
   if(readRev!==rev||!still())return;
   status.textContent=err(ex,'list');more.hidden=false;
   more.textContent=tr('Повторить','Try again');more.onclick=()=>{if(!pending)void load(append);};
  }finally{if(readRev===rev)pending=false;}
 }
 const reload=()=>load(false);
 refresh.onclick=()=>reload();todo.onclick=()=>{archive=false;paintFilters();void reload();};all.onclick=()=>{archive=true;paintFilters();void reload();};
 paintFilters();void reload();
}
G.OPBRGemBugs=Object.freeze({mount});
})();
