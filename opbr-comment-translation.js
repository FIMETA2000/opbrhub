(()=>{
 'use strict';
 const isEn=()=>globalThis.OPBRLang?.english===true;
 const originalLang=text=>{
  const c=(text.match(/[А-ЯЁа-яё]/g)||[]).length,l=(text.match(/[A-Za-z]/g)||[]).length;
  if(c+l<3)return '';
  return c>l*.75?'ru':'en';
 };
 const label=(a,b)=>isEn()?b:a;
 const translations=new Map(),models=new Map();
 const item=(tag,cls,value)=>{const el=document.createElement(tag);el.className=cls;if(value)el.textContent=value;return el;};
 async function translate(text,from,to,hint){
  const engine=globalThis.Translator,key=from+'-'+to,memo=key+'\\n'+text;
  if(translations.has(memo))return translations.get(memo);
  if(typeof engine?.create!=='function'||typeof engine.availability!=='function')throw Error('not supported');
  const options={sourceLanguage:from,targetLanguage:to};
  const available=await engine.availability(options);
  if(!['available','downloadable','downloading'].includes(available))throw Error('unavailable pair');
  if(!models.has(key)){
   const model=engine.create({...options,monitor(m){
    m.addEventListener('downloadprogress',e=>{if(e.total>0)hint.textContent=label('Загружаю переводчик…','Downloading the translation model…')});
   }});
   models.set(key,model);
   model.catch(()=>{if(models.get(key)===model)models.delete(key);});
  }
  const translator=await models.get(key);
  const result=(await translator.translate(text)).trim();
  if(!result)throw Error('empty result');
  translations.set(memo,result);if(translations.size>120)translations.delete(translations.keys().next().value);
  return result;
 }
 function control(source){
  const text=String(source||'').trim(),from=originalLang(text),to=isEn()?'en':'ru';
  if(!from||from===to)return null;
  const region=item('div','opbr-comment-translate');
  const button=item('button','opbr-review-vote',label('Перевести','Translate'));button.type='button';
  button.setAttribute('aria-expanded','false');
  const hint=item('p','opbr-review-note');hint.setAttribute('role','status');
  const result=item('p','opbr-review-text opbr-comment-translation');result.lang=to;
  result.setAttribute('data-opbr-original','');result.hidden=true;
  const fallback=item('a','opbr-review-vote',label('Открыть в Google Переводчике','Open in Google Translate'));
  fallback.hidden=true;fallback.target='_blank';fallback.rel='noopener noreferrer';
  let showing=false,converted=false,fallbackOnly=false;
  function toggle(next){
   showing=next;result.hidden=!next||!converted;fallback.hidden=!next||!fallbackOnly;
   hint.hidden=!next;
   button.textContent=next?label('Скрыть перевод','Hide translation'):label('Перевести','Translate');
   button.setAttribute('aria-expanded',String(next));
  }
  button.onclick=async()=>{
   if(showing||converted||fallbackOnly){toggle(!showing);return;}
   button.disabled=true;hint.hidden=false;hint.textContent=label('Перевожу…','Translating…');
   try{
    result.textContent=await translate(text,from,to,hint);converted=true;hint.textContent=label('Машинный перевод','Machine translation');
   }catch{
    const url=new URL('https://translate.google.com/');
    url.search=new URLSearchParams({sl:from,tl:to,text,op:'translate'});
    fallback.href=url.href;fallbackOnly=true;
    hint.textContent=label('Встроенный перевод недоступен в этом браузере.','In-page translation is unavailable in this browser.');
   }finally{button.disabled=false;toggle(true);}
  };
  region.append(button,hint,result,fallback);
  return region;
 }
 globalThis.OPBRCommentTranslation=Object.freeze({control});
})();
