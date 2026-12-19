import {mountTierReactions, playerVotes, decodeCounts, canParticipate} from './opbr-tier-reactions.js?v=2';
const modes=['all','Attacker','Defender','Runner'];
const idPattern=/^[0-9a-f-]{36}$/;
const ranks=['SS','S+','S','A','B','C','D'];
const pageSize=16;
const col='community_tier_lists';
const en=()=>globalThis.OPBRLang?.language==='en';
const tr=(ru,eng)=>en()?eng:ru;
const member=()=>globalThis.OPBRAccountAPI;
const str=stringValue=>({stringValue});
const read=(d,k)=>d?.fields?.[k]?.stringValue||'';
const trim=(v,n)=>Array.from(String(v||'').trim()).slice(0,n).join('');
const project=()=>globalThis.OPBRPlayerConfig?.projectId||'';
const db=()=> 'projects/'+project()+'/databases/(default)/documents';
const key=(id,mode)=>id+'-'+mode;
export function encodeRanking(entries){
 const seen=new Set(), out=[];
 for(const [raw,rank] of entries){
  const id=String(raw), index=ranks.indexOf(rank);
  if(!/^[1-9][0-9]{0,8}$/.test(id)||index<0||seen.has(id))continue;
  seen.add(id);out.push(id+':'+index);
  if(out.length===400)break;
 }
 return out.join(',');
}
export function decodeRanking(s){
 if(typeof s!=='string'||s.length>4800)return [];
 const seen=new Set(), out=[];
 for(const item of s.split(',').slice(0,400)){
  const m=/^([1-9][0-9]{0,8}):([0-6])$/.exec(item);
  if(!m||seen.has(m[1]))continue;
  seen.add(m[1]);out.push([Number(m[1]),ranks[Number(m[2])]]);
 }
 return out;
}
function row(d){
 const name=d?.name||'', card=read(d,'author'), mode=read(d,'mode'), title=read(d,'title'), stamp=d?.fields?.updatedAt?.timestampValue;
 if(!idPattern.test(card)||!modes.includes(mode)||!stamp||!title||name!==db()+'/'+col+'/'+key(card,mode))return null;
 const entries=decodeRanking(read(d,'ranking'));
 if(!entries.length)return null;
 const order=d.fields.order?.arrayValue?.values?.map(x=>x.stringValue)||[];
 const labels=Object.fromEntries(ranks.map(x=>[x,trim(d.fields.labels?.mapValue?.fields?.[x]?.stringValue,18)||x]));
 return {name,card,mode,title,stamp,created:d.fields.createdAt?.timestampValue||'',count:decodeCounts(d),nick:read(d,'nick'),entries,order:[...new Set([...order.filter(v=>ranks.includes(v)),...ranks])],labels};
}
async function req(suffix,{body,token,optional=false}={}){
 if(!/^[a-z][a-z0-9-]{5,29}$/.test(project()))throw new Error('config');
 const headers={...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})};
 const r=await fetch('https://firestore.googleapis.com/v1/'+db()+suffix,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(optional&&r.status===404)return null;
 if(!r.ok)throw new Error(String(r.status));
 return r.json();
}
async function list(after){
 const field=(fieldPath)=>({field:{fieldPath},direction:'DESCENDING'});
 const structuredQuery={from:[{collectionId:col}],orderBy:[field('updatedAt'),field('__name__')],limit:pageSize};
 if(after)structuredQuery.startAt={values:[{timestampValue:after.stamp},{referenceValue:after.name}],before:false};
 const data=await req(':runQuery',{body:{structuredQuery}});
 const docs=Array.isArray(data)?data.flatMap(x=>x.document?[x.document]:[]):[];
 const last=docs.at(-1),stamp=last?.fields?.updatedAt?.timestampValue;
 return {rows:docs.map(row).filter(Boolean),cursor:docs.length===pageSize&&stamp?{name:last.name,stamp}:null};
}
async function identity(){
 const api=member(), uid=api?.session?.()?.id;
 if(!api?.local||!uid)throw new Error('login');
 const [s,a]=await Promise.all([api.identity(),globalThis.OPBRPublicCard?.forChat?.()]);
 if(!s?.token||s.id!==uid||api.session?.()?.id!==uid)throw new Error('login');
 if(!idPattern.test(a?.id||'')||!a?.nick)throw new Error('profile');
 return {s,a,live:()=>api.session?.()?.id===uid};
}
function fields(snap,title,a,ranking){
 return {author:str(a.id),nick:str(a.nick),title:str(title),mode:str(snap.mode),ranking:str(ranking),
  order:{arrayValue:{values:snap.layout.order.map(str)}},
  labels:{mapValue:{fields:Object.fromEntries(ranks.map(v=>[v,str(trim(snap.layout.labels[v],18)||v)]))}}};
}
async function publish(snap,title){
 const ranking=encodeRanking(snap.entries);
 if(!ranking)throw new Error('empty');
 if(!modes.includes(snap.mode))throw new Error('format');
 title=trim(title,64);
 if(!title||/[\x00-\x1f\x7f]/.test(title))throw new Error('title');
 const {s,a,live}=await identity();
 const path='/'+col+'/'+key(a.id,snap.mode), prev=await req(path,{optional:true});
 if(prev&&Date.now()-Date.parse(prev.fields?.updatedAt?.timestampValue)<15000)throw new Error('cooldown');
 if(!live())throw new Error('login');
 const update={name:db()+path,fields:fields(snap,title,a,ranking)};
 const updateTransforms=[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}];
 const updateMask=prev?{fieldPaths:Object.keys(update.fields)}:null;
 if(!prev)updateTransforms.push({fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'});
 await req(':commit',{token:s.token,body:{writes:[{update,updateTransforms,...(updateMask?{updateMask}:{}),currentDocument:prev?{updateTime:prev.updateTime}:{exists:false}}]}});
}
async function remove(post){
 const {a,s,live}=await identity();
 if(a.id!==post.card||!live())throw new Error('login');
 const path='/'+col+'/'+key(a.id,post.mode),prev=await req(path,{optional:true});
 if(prev&&live())await req(':commit',{token:s.token,body:{writes:[{delete:db()+path,currentDocument:{updateTime:prev.updateTime}}]}});
}
const element=(tag,text,c)=>{
 const el=document.createElement(tag);if(text)el.textContent=text;if(c)el.className=c;return el;
};
const button=(text,c='chip')=>{const e=element('button',text,c);e.type='button';return e;};
const modeLabel=v=>({all:tr('Все классы','All classes'),Attacker:tr('Атакеры','Attackers'),Defender:tr('Защитники','Defenders'),Runner:tr('Раннеры','Runners')})[v];
function errorText(error,loading=false){
 const k=error?.message;
 if(k==='login')return tr('Войди в профиль, чтобы публиковать тир-листы.','Sign in to publish tier lists.');
 if(k==='profile')return tr('Сначала сохрани ник в своём профиле.','Set a nickname in your profile first.');
 if(k==='empty')return tr('Сначала добавь персонажей в тир-лист.','Rank some characters first.');
 if(k==='title')return tr('Укажи название в одну строку.','Enter a single-line title.');
 if(k==='cooldown')return tr('Подожди несколько секунд перед обновлением.','Wait a few seconds before updating.');
 return loading?tr('Не удалось загрузить. Попробуй ещё раз.','Could not load. Try again.'):tr('Не удалось сохранить изменение. Попробуй ещё раз.','Could not save the change. Try again.');
}
export function mountTierCommunity(root,{snapshot,characters,imageFor,display}){
 const nav=root.querySelector('[data-tier-community-nav]'), panel=root.querySelector('[data-tier-community-panel]');
 const blocks=[...root.querySelectorAll('.tier-board-area,.tier-library')], source=new Map(characters.map(c=>[c.id,c]));
 if(!nav||!panel)return;
 const edit=button(tr('Мой тир-лист','My tier list')), community=button(tr('Тир-листы сообщества','Community tier lists'));
 nav.setAttribute('aria-label',tr('Разделы тир-листа','Tier list sections'));
 nav.append(edit,community);const title=element('h2',community.textContent);
 const intro=element('p',tr('Смотри, как другие игроки расставляют персонажей по рангам.','See how other players rank the characters.'));
 const status=element('p','','tier-community-status');status.setAttribute('role','status');
 const listbox=element('div','','tier-community-list'), more=button(tr('Показать ещё','Show more')), retry=button(tr('Повторить','Try again'));
 panel.append(title,intro,status,listbox,more,retry);more.hidden=true;retry.hidden=true;
 const share=button(tr('Опубликовать','Publish'),'chip');root.querySelector('.tier-board-actions')?.prepend(share);
 const dialog=element('dialog','','tier-dialog tier-community-dialog');
 const form=element('form'), head=element('h3',tr('Опубликовать тир-лист','Publish tier list'));
 const label=element('label',tr('Название','Title'));const input=element('input');input.name='title';input.required=true;input.maxLength=64;label.append(input);
 const note=element('p',tr('Новый список заменит твою предыдущую публикацию для этого класса. Локальный список не изменится.','This replaces your previous post for this class. Your local list stays unchanged.'));
 const formStatus=element('p','','tier-community-status');formStatus.setAttribute('role','status');
 const actions=element('div','','tier-rank-choices');
 const cancel=button(tr('Отмена','Cancel')), submit=element('button',tr('Опубликовать','Publish'));submit.type='submit';actions.append(cancel,submit);
 form.append(head,label,note,formStatus,actions);dialog.append(form);root.append(dialog);
 let cursor=null,loaded=false,busy=false,active=false,snap=null,listVersion=0,seen=new Set();
 const select=which=>{
  active=which==='community';panel.hidden=!active;blocks.forEach(x=>{x.hidden=active;});
  edit.setAttribute('aria-pressed',String(!active));community.setAttribute('aria-pressed',String(active));
  if(active&&!loaded&&!busy)refresh();
 };
 function drawBoard(post){
  const board=element('div','','tier-community-board'), grouped=new Map(post.order.map(rank=>[rank,[]]));
  for(const [id,rank] of post.entries){const c=source.get(id);if(!c||post.mode!=='all'&&!String(c.role).split('-').includes(post.mode))continue;grouped.get(rank)?.push(c);}
  for(const [rank,units] of grouped){
   const line=element('div','','tier-community-rank');line.dataset.rank=rank;
   const badge=element('strong',post.labels[rank]);const icons=element('div','','tier-community-icons');
   for(const c of units){
    const name=display(c), img=imageFor(c);
    if(img){const i=element('img');i.src=img;i.alt=name;i.title=name;i.loading='lazy';i.decoding='async';icons.append(i);}
    else icons.append(element('span',name));
   }
   if(!units.length)icons.append(element('span','—'));
   line.append(badge,icons);board.append(line);
  }
  return board;
 }
 function card(post){
  const item=element('article','','tier-community-card'), detail=element('details'), summary=element('summary');
  const meta=element('span',[post.nick,modeLabel(post.mode),new Date(post.stamp).toLocaleDateString(en()?'en':'ru')].filter(Boolean).join(' · '));
  summary.append(element('strong',post.title),meta);detail.append(summary);
  detail.addEventListener('toggle',()=>{if(detail.open&&detail.children.length===1)detail.append(drawBoard(post));});
  item.append(detail);
  if(member()?.session?.()?.id&&globalThis.OPBRPublicCard?.peek?.()?.id===post.card){
   const del=button(tr('Удалить публикацию','Delete post'));
   del.onclick=async()=>{
    if(!confirm(tr('Удалить этот тир-лист из сообщества?','Remove this tier list from the community?')))return;
    del.disabled=true;
    try{await remove(post);await refresh();}catch(e){status.textContent=errorText(e);del.disabled=false;}
   };item.append(del);
  }
  const setVote=mountTierReactions(item,post);
  return {item,setVote};
 }
 async function fetchPage(append=false){
  const current=++listVersion;busy=true;more.disabled=true;retry.hidden=true;
  status.textContent=tr('Загрузка…','Loading…');
  try{
   const [page]=await Promise.all([list(append?cursor:null), member()?.local&&member()?.session?.()?.id&&!globalThis.OPBRPublicCard?.peek?.()?.id?Promise.resolve(globalThis.OPBRPublicCard?.forChat?.()).catch(()=>null):null]);
   if(current!==listVersion||!root.isConnected)return;
   if(!append){listbox.replaceChildren();seen=new Set();}
   const shown=[];
   for(const post of page.rows){if(!seen.has(post.name)){seen.add(post.name);const view=card(post);listbox.append(view.item);if(post.created)shown.push([post,view]);}}
   if(canParticipate()&&shown.length)void playerVotes(shown.map(([post])=>post)).then(votes=>{
    if(current!==listVersion||!root.isConnected)return;
    for(const [post,view] of shown)if(votes.has(post.name))view.setVote(votes.get(post.name));
   }).catch(()=>{});
   cursor=page.cursor;loaded=true;more.hidden=!cursor;
   status.textContent=seen.size?'':tr('Пока нет опубликованных тир-листов.','No tier lists have been published yet.');
  }catch(e){
   if(current===listVersion){status.textContent=errorText(e,true);retry.hidden=false;}
  }finally{if(current===listVersion){busy=false;more.disabled=false;}}
 }
 const refresh=()=>fetchPage(false);
 edit.onclick=()=>select('edit');community.onclick=()=>select('community');
 more.onclick=()=>{if(!busy&&cursor)fetchPage(true);};retry.onclick=()=>refresh();
 cancel.onclick=()=>dialog.close();
 share.onclick=()=>{
  snap=snapshot();
  if(!encodeRanking(snap.entries)){root.querySelector('#tier-status').textContent=errorText(new Error('empty'));return;}
  formStatus.replaceChildren();input.value=tr('Мой тир-лист','My tier list');
  if(!member()?.local||!member()?.session?.()?.id){
   const msg=element('span',tr('Войди в профиль, чтобы опубликовать список. ','Sign in to publish this tier list. '));
   const a=element('a',tr('Войти','Sign in'));a.href=member()?.local?'#player/login':(globalThis.OPBRPlayerConfig?.accountSite||'https://opbrbase.web.app').replace(/\/+$/,'')+'/#player/login';
   formStatus.append(msg,a);submit.disabled=true;
  }else submit.disabled=false;
  dialog.showModal();
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(submit.disabled||!snap)return;
  submit.disabled=true;cancel.disabled=true;formStatus.textContent=tr('Публикуем…','Publishing…');
  try{await publish(snap,input.value);dialog.close();loaded=true;select('community');await refresh();if(!status.textContent)status.textContent=tr('Тир-лист опубликован.','Tier list published.');}
  catch(error){formStatus.textContent=errorText(error);}
  finally{submit.disabled=false;cancel.disabled=false;}
 };
 const onCard=()=>{if(active&&root.isConnected)refresh();};
 const dispose=()=>{if(!root.isConnected||location.hash.split(/[/?]/)[0]!=='#tier'){window.removeEventListener('opbr:card-updated',onCard);window.removeEventListener('opbr:community-auth',onCard);window.removeEventListener('hashchange',dispose);}};
 window.addEventListener('opbr:card-updated',onCard);window.addEventListener('opbr:community-auth',onCard);window.addEventListener('hashchange',dispose);
 select('edit');
}
