(() => {
 'use strict';
 const tr=(ru,en)=>globalThis.OPBRLang?.english===true?en:ru;
 const criteria=Object.freeze([
  ['ease','Удобство','Ease of use'],
  ['usefulness','Полезность базы','Usefulness of the database'],
  ['design','Оформление','Visual design'],
  ['performance','Скорость и стабильность','Speed and stability']
 ].map(Object.freeze));
 const names=()=>criteria.map(([key,ru,en])=>[key,tr(ru,en)]);
 let demoScore=null;
 function element(tag,text,cls){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 }
 function mount(root,{demo=false}={}){
  const a=globalThis.OPBRAccountAPI,api=globalThis.OPBRMailAPI;
  const box=element('section','','player-auth opbr-site-rating');
  box.dataset.noL10n='';
  const title=element('h1',tr('Оценка сайта','Rate OPBRBase'));
  const copy=element('p',tr('Оцени четыре стороны OPBRBase. Оценку увидит только администратор. С одного аккаунта можно отправить её один раз.','Rate four aspects of OPBRBase. Only the site admin can see your rating. You can submit once per account.'));
  const back=element('a',tr('← На главную','← Home'),'opbr-mail-back');back.href='#home';
  const state=element('p','','opbr-site-rating-status');state.setAttribute('role','status');
  box.append(back,title,copy,state);
  if(demo)state.textContent=tr('Демо: оценка останется в этом окне и не отправится на сайт.','Demo: your rating stays in this window and is not sent.');
  root.replaceChildren(box);
  const uid=a?.session()?.id||'';
  if(!demo&&!api?.ratingLive()){
   state.textContent=tr('Оценка недоступна на этой версии сайта.','Ratings are not available on this version of the site.');
   return;
  }
  const form=element('form','','opbr-site-rating-form');
  const controls=[];
  for(const [key,label] of names()){
   const group=element('fieldset','','opbr-rating-row'),legend=element('legend',label);
   const stars=element('div','','opbr-rating-stars');
   for(let n=1;n<=5;n++){
    const item=element('label','','opbr-rating-star'),radio=element('input'),glyph=element('span','★');
    radio.type='radio';radio.name=key;radio.value=String(n);radio.required=true;
    radio.setAttribute('aria-label',tr(n+' из 5',n+' out of 5'));glyph.setAttribute('aria-hidden','true');
    item.append(radio,glyph);stars.append(item);controls.push(radio);
   }
   const update=()=>{
    const selected=Number(stars.querySelector('input:checked')?.value||0);
    for(const label of stars.children)label.classList.toggle('rated',Number(label.firstChild.value)<=selected);
   };
   stars.addEventListener('change',update);
   group.append(legend,stars);form.append(group);
  }
  const send=element('button',demo?tr('Проверить отправку','Try submitting'):tr('Отправить оценку','Submit rating'),'btn');
  send.type='submit';form.append(send);
  box.append(form);
  if(!demo&&!uid){
   const link=element('a',tr('Войти, чтобы отправить оценку','Sign in to submit a rating'),'btn alt');
   link.href='#player/login?next=rating';
   send.replaceWith(link);form.addEventListener('submit',e=>e.preventDefault());
   return;
  }
  const same=()=>box.isConnected&&(demo||Boolean(uid)&&a?.session()?.id===uid);
  function showSaved(ratings){
   if(!same())return;
   for(const radio of controls){radio.checked=Number(radio.value)===ratings[radio.name];radio.disabled=true;}
   for(const stars of form.querySelectorAll('.opbr-rating-stars'))stars.dispatchEvent(new Event('change'));
   send.hidden=true;
   state.textContent=demo?tr('Демо-оценка сохранена только в этом окне.','The example rating is saved in this window only.'):tr('Спасибо! Оценка уже отправлена администратору.','Thanks! Your rating has been sent to the admin.');
   if(demo&&!box.querySelector('[data-demo-rating-mail]')){const mail=element('a',tr('Посмотреть оценку в демо-почте','View the rating in demo mail'),'btn alt');mail.href='#player/mail?tab=rating';mail.dataset.demoRatingMail='';form.append(mail);}
  }
  const load=async()=>{
   if(demo){if(demoScore)showSaved(demoScore);return;}
   send.disabled=true;state.textContent=tr('Проверяем, есть ли твоя оценка:','Checking for your previous rating:');
   try{
    const item=await api.mineRating();
    if(!same())return;
    if(item){showSaved(item);return;}
    state.textContent='';send.disabled=false;
   }catch{
    if(!same())return;
    state.textContent=tr('Не удалось проверить оценку. Попробуй обновить страницу.','Could not check your rating. Try reloading.');
   }
  };
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(send.disabled||send.hidden||!same())return;
   const values=new FormData(form),ratings=Object.fromEntries(criteria.map(([key])=>[key,Number(values.get(key))]));
   if(Object.values(ratings).some(v=>!Number.isInteger(v)||v<1||v>5))return;
   if(demo){demoScore=ratings;showSaved(ratings);return;}
   send.disabled=true;state.textContent=tr('Отправляем:','Sending:');
   try{await api.sendRating(ratings);showSaved(ratings);}
   catch(err){
    if(!same())return;
    try{const prior=await api.mineRating();if(prior){showSaved(prior);return;}}catch{}
    if(!same())return;
    if(err.code==='PROFILE_REQUIRED'){
     state.replaceChildren(document.createTextNode(tr('Сначала добавь ник в профиле. ','Set a nickname in your profile first. ')));
     const profile=element('a',tr('Открыть профиль','Open profile'));profile.href='#player';state.append(profile);
    }else state.textContent=tr('Не удалось отправить оценку. Попробуй ещё раз.','Could not submit your rating. Try again.');
    send.disabled=false;
   }
  });
  void load();
 }
 globalThis.OPBRSiteRating=Object.freeze({mount,names,demoRating:()=>demoScore?{...demoScore}:null});
})();