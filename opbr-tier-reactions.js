const en=()=>globalThis.OPBRLang?.language==='en';
const tr=(ru,eng)=>en()?eng:ru;
const api=()=>globalThis.OPBRAccountAPI;
const project=()=>globalThis.OPBRPlayerConfig?.projectId||'';
const db=()=> 'projects/'+project()+'/databases/(default)/documents';
const keyPattern=/^[0-9a-f-]{36}-(?:all|Attacker|Defender|Runner)$/;
const uuid=/^[0-9a-f-]{36}$/;
const uidPattern=/^[\w-]{1,128}$/;
const kinds=['like','dislike','none'];
const validTime=t=>typeof t==='string'&&Number.isFinite(Date.parse(t));
const str=stringValue=>({stringValue});
const int=n=>({integerValue:String(n)});
const timestamp=fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'});
const val=(d,k)=>d?.fields?.[k]?.stringValue||'';
const stamp=(d,k)=>d?.fields?.[k]?.timestampValue||'';
export const canParticipate=()=>Boolean(api()?.local&&uidPattern.test(api()?.session?.()?.id||''));
const eligible=id=>canParticipate()&&api().session?.()?.id===id;
const loginUrl=()=>api()?.local?'#player/login':(api()?.portal||globalThis.OPBRPlayerConfig?.accountSite||'https://opbrbase.web.app').replace(/\/+$/,'')+'/#player/login';
function pathInfo(post){
 const prefix=db()+'/community_tier_lists/', id=post?.name?.startsWith(prefix)?post.name.slice(prefix.length):'';
 const t=post?.created, match=String(t||'').match(/\.(\d{1,9})Z$/);
 if(!keyPattern.test(id)||!validTime(t))throw Error('post');
 const epoch=String(Date.parse(t))+'-'+(match?Number(match[1].padEnd(9,'0')):0), path='/community_tier_lists/'+id;
 return {id,epoch,path,base:path+'/activity/'+epoch};
}
const number=(d,k)=>{const x=Number(d?.fields?.[k]?.integerValue||0);return Number.isSafeInteger(x)&&x>=0?x:0;};
export const decodeCounts=d=>({like:number(d,'likes'),dislike:number(d,'dislikes')});
async function request(path,{body,token,missing=false}={}){
 if(!/^[a-z][a-z0-9-]{5,29}$/.test(project()))throw Error('config');
 const r=await fetch('https://firestore.googleapis.com/v1/'+db()+path,{method:body?'POST':'GET',headers:{
  ...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
  ...(body?{body:JSON.stringify(body)}:{}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(11000)});
 if(missing&&r.status===404)return null;
 if(!r.ok){const d=await r.json().catch(()=>null);throw Object.assign(Error(d?.error?.status||'request'),{http:r.status});}
 return r.json();
}
async function identity(){
 const a=api(), uid=a?.session?.()?.id;
 if(!canParticipate())throw Error('login');
 const s=await a.identity();
 if(!s?.token||s.id!==uid||!eligible(uid))throw Error('login');
 return s;
}
function voteOf(d){const v=val(d,'value');return kinds.includes(v)?v:'none';}
export async function playerVotes(posts){
 if(!posts.length||!canParticipate())return new Map();
 const id=api().session().id;
 const s=await identity(), documents=posts.map(p=>db()+pathInfo(p).base+'/votes/'+s.id);
 const found=await request(':batchGet',{token:s.token,body:{documents,mask:{fieldPaths:['value']}}});
 if(!eligible(id))return new Map();
 const entries=new Map((Array.isArray(found)?found:[]).flatMap(x=>x.found?[[x.found.name,voteOf(x.found)]]:[]));
 return new Map(posts.map((p,i)=>[p.name,entries.get(documents[i])||'none']));
}
const prior=d=>d?{updateTime:d.updateTime}:{exists:false};
const change=(path,fields,{clocks=[],old,mask,pre=true}={})=>({update:{name:db()+path,fields},...(clocks.length?{updateTransforms:clocks.map(timestamp)}:{}),
 ...(mask?{updateMask:{fieldPaths:mask}}:{}),...(pre?{currentDocument:prior(old)}:{})});
async function commit(s,writes){if(!eligible(s.id))throw Error('login');return request(':commit',{token:s.token,body:{writes}});}
export async function react(post,pick){
 if(!kinds.slice(0,2).includes(pick))throw Error('vote');
 const p=pathInfo(post), s=await identity(), votePath=p.base+'/votes/'+s.id;
 for(let i=0;i<3;i++){
  const [d,current]=await Promise.all([request(p.path,{missing:true}),request(votePath,{missing:true,token:s.token})]);
  if(!d||stamp(d,'createdAt')!==post.created)throw Error('post');
  const old=voteOf(current), own=old===pick?'none':pick, count=decodeCounts(d);
  if(current&&Date.now()-Date.parse(stamp(current,'updatedAt'))<2000)throw Error('voteCooldown');
  for(const v of kinds.slice(0,2))count[v]+=Number(v===own)-Number(v===old);
  try{
   await commit(s,[
    change(votePath,{value:str(own)},{old:current,clocks:['updatedAt']}),
    change(p.path,{likes:int(count.like),dislikes:int(count.dislike)},{old:d,mask:['likes','dislikes']})
   ]);
   return {own,count};
  }catch(e){if(i===2||!['ABORTED','FAILED_PRECONDITION','ALREADY_EXISTS'].includes(e.message))throw e;}
 }
}
export async function comments(post,after){
 const p=pathInfo(post), dir='DESCENDING', limit=20;
 const q={from:[{collectionId:'comments'}],orderBy:['createdAt','__name__'].map(fieldPath=>({field:{fieldPath},direction:dir})),limit};
 if(after)q.startAt={before:false,values:[{timestampValue:after.created},{referenceValue:after.name}]};
 const data=await request(p.base+':runQuery',{body:{structuredQuery:q}}), prefix=db()+p.base+'/comments/';
 const docs=Array.isArray(data)?data.flatMap(x=>x.document?[x.document]:[]):[];
 const rows=docs.flatMap(d=>{
  const id=d.name?.startsWith(prefix)?d.name.slice(prefix.length):'', author=val(d,'author'), nick=val(d,'nick'), text=val(d,'text'), created=stamp(d,'createdAt');
  return uuid.test(id)&&uuid.test(author)&&nick&&text&&validTime(created)?[{id,author,nick,text,created,name:d.name,updated:d.updateTime}]:[];
 });
 const last=docs.at(-1), created=stamp(last,'createdAt');
 return {rows,next:docs.length===limit&&created?{name:last.name,created}:null};
}
export async function addComment(post,text){
 text=String(text||'').trim();
 if(Array.from(text).length<3||Array.from(text).length>600||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(text))throw Error('text');
 const p=pathInfo(post), s=await identity(), card=await globalThis.OPBRPublicCard?.forChat();
 if(!uuid.test(card?.id||'')||!card?.nick)throw Error('profile');
 const id=crypto.randomUUID(), nick=card.nick;
 const writes=[
  change(p.base+'/comments/'+id,{author:str(card.id),nick:str(nick),text:str(text)},{clocks:['createdAt']}),
  change('/community_tier_comment_rate/'+s.id,{post:str(p.id),epoch:str(p.epoch),comment:str(id)},{clocks:['lastAt'],pre:false})
 ];
 const send=next=>commit(s,next);
 try{
  if(globalThis.OPBRGemActivity)await globalThis.OPBRGemActivity.commit(send,writes,db(),s.id,{source:'tier',scope:p.id,parent:p.epoch,item:id});
  else await send(writes);
 }catch(e){if(e.http===403)throw Object.assign(Error('commentCooldown'),{http:e.http});throw e;}
}
export async function deleteComment(post,row){
 const p=pathInfo(post), s=await identity();
 if(!uuid.test(row.id)||!row.updated)throw Error('comment');
 await commit(s,[{delete:db()+p.base+'/comments/'+row.id,currentDocument:{updateTime:row.updated}}]);
}
const el=(tag,text='',cls='')=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x;};
const b=(text)=>{const x=el('button',text,'chip');x.type='button';return x;};
const actionError=(e,loading=false)=>{
 if(e?.message==='text')return tr('Комментарий должен содержать от 3 до 600 символов.','A comment must contain 3–600 characters.');
 if(e?.message==='profile')return tr('Сначала сохрани ник в своём профиле.','Set a nickname in your profile first.');
 if(e?.message==='commentCooldown')return tr('Новый комментарий в разделе можно оставить раз в 10 минут. Проверь также ограничения аккаунта.','You can post a new comment in this section every 10 minutes. Also check any account restrictions.');
 if(e?.message==='voteCooldown')return tr('Подожди пару секунд перед сменой оценки.','Wait a couple of seconds before changing your vote.');
 return loading?tr('Не удалось загрузить комментарии.','Could not load comments.'):tr('Не удалось сохранить. Проверь вход или попробуй чуть позже.','Could not save. Check your session or try again shortly.');
};
function signIn(parent){
 parent.append(document.createTextNode(tr('Войди в профиль, чтобы оценить или написать комментарий. ','Sign in to vote or leave a comment. ')));
 const a=el('a',tr('Войти','Sign in'));a.href=loginUrl();parent.append(a);
}
const ic='M7 10 11 4q2-1 2 1v4h5q2 0 2 2l-1 7q-.2 2-2 2h-6q-2 0-4-1M3 9h4v11H3z';
function reactionIcon(down){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'), path=document.createElementNS('http://www.w3.org/2000/svg','path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('width','16');svg.setAttribute('height','16');
 path.setAttribute('d',ic);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-width','1.6');
 if(down)path.setAttribute('transform','translate(24 24) rotate(180)');svg.append(path);return svg;
}
export function mountTierReactions(item,post){
 if(!validTime(post.created))return ()=>{};
 const section=el('section','','tier-social');section.dataset.noL10n='';
 const bar=el('div','','tier-social-bar'), message=el('p','','tier-social-message');message.setAttribute('role','status');
 const label={like:[tr('Лайк','Like'),tr('Лайков','Likes')],dislike:[tr('Дизлайк','Dislike'),tr('Дизлайков','Dislikes')]};
 const control={};
 let own='none', count=post.count||{like:0,dislike:0}, changing=false,touched=false;
 for(const k of kinds.slice(0,2)){
  const action=b(), n=el('span',String(count[k]));action.dataset.tierVote=k;action.append(reactionIcon(k==='dislike'),n);control[k]={action,n};bar.append(action);
  action.onclick=async()=>{
   message.replaceChildren();
   if(!canParticipate()){signIn(message);return;}
   if(changing)return;
   changing=true;touched=true;paintVotes();
   try{const result=await react(post,k);count=result.count;own=result.own;}
   catch(e){if(e.message==='login')signIn(message);else message.textContent=actionError(e);}
   finally{changing=false;paintVotes();}
  };
 }
 function paintVotes(){for(const k of kinds.slice(0,2)){
  const {action,n}=control[k];action.disabled=changing;
  action.setAttribute('aria-pressed',String(own===k));
  action.setAttribute('aria-label',label[k][0]+' · '+label[k][1]+': '+count[k]);action.title=label[k][0];n.textContent=String(count[k]);
 }}
 paintVotes();
 const detail=el('details','','tier-social-comments'), summary=el('summary',tr('Комментарии','Comments'));
 const article=el('div','','tier-social-comment-box'), output=el('div','','tier-social-comment-list');
 const info=el('p','','tier-social-message');info.setAttribute('role','status');
 const more=b(tr('Ещё комментарии','More comments'));more.hidden=true;
 const form=el('form','','tier-social-form'), textLabel=el('label',tr('Написать комментарий','Write a comment'));
 const input=el('textarea');input.rows=2;input.required=true;input.minLength=3;input.maxLength=600;
 const formInfo=el('p','','tier-social-message');formInfo.setAttribute('role','status');
 textLabel.append(input);
 const send=el('button',tr('Отправить','Post comment'),'chip');send.type='submit';form.append(textLabel,send,formInfo);
 const guest=el('p','','tier-social-message');signIn(guest);
 article.append(form,guest,info,output,more);detail.append(summary,article);section.append(bar,message,detail);item.append(section);
 let pending=false, loaded=false, cursor=null;
 const participant=canParticipate();form.hidden=!participant;guest.hidden=participant;
 const currentCard=()=>globalThis.OPBRPublicCard?.peek?.()?.id;
 function render(c){
  const row=el('article','','tier-social-comment'), header=el('header'), user=el('a',c.nick), time=el('time',new Date(c.created).toLocaleDateString(en()?'en':'ru'));
  user.href='#player/card/'+c.author;time.dateTime=c.created;header.append(user,time);
  if(participant&&c.author===currentCard()){
   const del=b(tr('Удалить','Delete'));del.classList.add('tier-social-comment-delete');del.onclick=async()=>{
    if(!confirm(tr('Удалить свой комментарий?','Delete your comment?')))return;
    del.disabled=true;
    try{await deleteComment(post,c);row.remove();if(!output.children.length&&!cursor)info.textContent=tr('Пока нет комментариев.','No comments yet.');}
    catch(e){info.textContent=actionError(e);del.disabled=false;}
   };header.append(del);
  }
  row.append(header,el('p',c.text));return row;
 }
 async function load(append=false){
  if(pending||!item.isConnected)return;
  pending=true;more.hidden=true;info.textContent=tr('Загрузка…','Loading…');
  try{
   const result=await comments(post,append?cursor:null);
   if(!item.isConnected)return;
   if(!append)output.replaceChildren();
   output.append(...result.rows.map(render));cursor=result.next;loaded=true;more.hidden=!cursor;
   more.textContent=tr('Ещё комментарии','More comments');
   info.textContent=output.childElementCount?'':tr('Пока нет комментариев.','No comments yet.');
   more.onclick=()=>load(true);
  }catch(e){
   info.textContent=actionError(e,true);more.hidden=false;more.textContent=tr('Повторить','Try again');more.onclick=()=>load(append);
  }finally{pending=false;send.disabled=false;}
 }
 detail.addEventListener('toggle',()=>{if(detail.open&&!loaded)void load();});
 form.onsubmit=async e=>{
  e.preventDefault();if(send.disabled||pending)return;
  send.disabled=true;formInfo.textContent=tr('Отправляем…','Posting…');
  try{await addComment(post,input.value);input.value='';formInfo.textContent=tr('Комментарий добавлен.','Comment posted.');await load();}
  catch(e){if(e.message==='login'){formInfo.replaceChildren();signIn(formInfo);}else formInfo.textContent=actionError(e);}
  finally{send.disabled=false;}
 };
 return state=>{if(!touched&&!changing&&kinds.includes(state)){own=state;paintVotes();}};
}
