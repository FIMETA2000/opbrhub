(()=>{
 'use strict';
 const english=globalThis.OPBRLang?.english===true;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const names={'character traits':'Общие трейты','character trait':'Общие трейты','трейты персонажа':'Общие трейты','character trait 2':'Общие трейты · часть 2','трейты персонажа 2':'Общие трейты · часть 2','trait 1':'Трейт 1','trait 2':'Трейт 2','boost trait':'Трейты усиления','boost traits':'Трейты усиления','трейт усиления':'Трейты усиления','defender traits':'Защитник','attacker traits':'Атакер','runner traits':'Раннер','snakeman traits':'Снейкмен','bounceman traits':'Баунсмен'};
 const classicScope={'defender traits':'defender','attacker traits':'attacker','runner traits':'runner','snakeman traits':'alternate','bounceman traits':'alternate'};
 const scopes=new Set(['normal','alternate','giant','defender','attacker','runner']);
 const items=x=>Array.isArray(x)?x.map(v=>String(v??'').trim()).filter(Boolean):[];
 function groups(rows){
  const list=Array.isArray(rows)?rows:[];
  return list.map((r,index)=>{
   const title=String(r?.title||''),k=title.toLowerCase().trim();
   const scope=scopes.has(r.scope)?r.scope:classicScope[k]||'shared';
   const boost=(names[k]||title)==='Трейты усиления';
   // Imported Boost Trait pairs are ordered Boost 1, then Boost 2.
   const final=lines=>boost&&lines.length===2?lines.slice(1):lines;
   return {index,title:names[k]||title,scope,ru:final(items(r.ru)),en:final(items(r.en)),boost};
  }).filter(g=>g.ru.length||g.en.length);
 }

 // The original Akainu data stores bilingual terms as inline HTML; newer cards use plain text.
 // Read the inert fragment as text, then escape it again before emitting any markup.
 const stripped=s=>{
  const source=s.replace(/<br\s*\/?>/gi,'\n');
  if(!/[<&]/.test(source))return source;
  const template=document.createElement('template');template.innerHTML=source;
  template.content.querySelectorAll('script,style,template,noscript').forEach(node=>node.remove());
  return template.content.textContent;
 };
 const formatTerms=(text,lang,refs)=> {
  const fallback=(value)=>globalThis.OPBRCombatTerms?.format(value,lang)??esc(value);
  return refs?globalThis.OPBRSkillReferences?.format(text,refs,lang,fallback)??fallback(text):fallback(text);
 };
 const normalized=s=>stripped(s).replace(/\.\s+and\s+/gi,'. ').replace(/\.\s+и\s+(?=[А-ЯЁ])/g,'. ');
 const list=(lines,lang,refs)=>'<ul class="opbr-trait-list">'+lines.map(s=>'<li>'+formatTerms(normalized(s),lang,refs)+'</li>').join('')+'</ul>';
 function render(traits,refs){
  const measured=groups(traits);
  if(!measured.length)return '';
  const styles=measured.filter(g=>g.scope!=='shared'),shared=measured.filter(g=>g.scope==='shared');
  const main=shared.filter(g=>g.title.startsWith('Общие трейты')),other=shared.filter(g=>!main.includes(g));
  const sorted=[...main,...styles,...other];
  const hasEnglish=sorted.some(g=>g.ru.length&&g.en.length);
  const controls=hasEnglish?'<div class="opbr-trait-tools"><button class="opbr-trait-language" type="button" aria-pressed="'+String(english)+'">'+(english?'Russian':'English')+'</button></div>':'';
  return '<div class="opbr-traits">'+controls+sorted.map(g=>{
   const mark=g.scope!=='shared'?'form':g.title==='Трейты усиления'?'boost':/^Трейт [12]$/.test(g.title)?'level':'common';
   return '<details class="opbr-trait-group" data-trait-group="'+g.index+'" data-scope="'+g.scope+'"><summary><h3><span class="opbr-trait-mark" data-mark="'+mark+'" aria-hidden="true"></span>'+esc(g.title)+'</h3>'+(g.boost?'<span class="opbr-boost-stage">Boost 2</span>':'')+'</summary><div class="opbr-trait-body">'+(g.ru.length?'<div'+(g.en.length?' data-trait-lang="ru"'+(english?' hidden':''):'')+'>'+list(g.ru,'ru',refs)+'</div>':'')+(g.en.length?'<div lang="en"'+(g.ru.length?' data-trait-lang="en"'+(english?'':' hidden'):'')+'>'+list(g.en,'en',refs)+'</div>':'')+'</div></details>';
  }).join('')+'</div>';
 }
 function mount(root=document){
  for(const panel of root.querySelectorAll('.opbr-traits')){
   if(panel.dataset.traitsReady)continue;
   panel.dataset.traitsReady='true';
   panel.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    if(button.matches('.opbr-trait-language')){
     const useEnglish=button.getAttribute('aria-pressed')!=='true';
     button.setAttribute('aria-pressed',String(useEnglish));
     button.textContent=useEnglish?(english?'Russian':'Русский'):'English';
     panel.querySelectorAll('[data-trait-lang]').forEach(x=>{x.hidden=x.dataset.traitLang!==(useEnglish?'en':'ru')});
    }
   });
  }
 }
 globalThis.OPBRTraits=Object.freeze({render,mount,groups});
})();
