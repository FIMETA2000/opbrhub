(() => {
 'use strict';
 const names=Object.freeze({common:'Common',rare:'Rare',epic:'Epic',legendary:'Legendary',arcane:'Arcane'});
 const overrides={
  frame:Object.freeze({'copper-glow':'rare','silver-glow':'epic','gold-glow':'legendary','obsidian-glow':'arcane'}),
  cover:Object.freeze({'copper-forge':'rare','silver-mist':'epic','gold-vault':'legendary','amethyst-prism':'arcane'}),
  motion:Object.freeze({gunko:'arcane'}),
  backdrop:Object.freeze({'night-deck':'common','demonic-eyes':'arcane'})
 };
 const english=()=>globalThis.OPBRLang?.english===true;
 const msg=(ru,en)=>english()?en:ru;
 const knownKinds=new Set(['avatar','frame','cover','effect','motion','backdrop']);
 const rarity=(kind,id)=>!knownKinds.has(kind)||kind==='backdrop'&&id==='off'||kind==='avatar'&&Number(id)===0?'':(Object.hasOwn(overrides,kind)&&Object.hasOwn(overrides[kind],id)?overrides[kind][id]:'common');
 function attr(kind,id){return knownKinds.has(kind)?' data-rarity-item="'+(rarity(kind,id)||'neutral')+'"':''}
 function badge(kind,id){
  const key=rarity(kind,id);
  return key?'<span class="profile-rarity-badge" data-rarity-color="'+key+'">'+names[key]+'</span>':'';
 }
 function toolbar(kind){
  if(!knownKinds.has(kind))return '';
  const choices=[['all',msg('Все','All')],...Object.entries(names)];
  return '<div class="profile-rarity-filter" data-rarity-filter="'+kind+'" data-rarity-current="all" data-no-l10n role="group" aria-label="'+msg('Фильтр по редкости','Filter by rarity')+'">'+choices.map(([key,label])=>'<button type="button" class="profile-rarity-button" data-rarity-choice="'+key+'" data-rarity-color="'+key+'" aria-pressed="'+(key==='all')+'">'+label+'</button>').join('')+'</div>'+(kind==='avatar'?'':'<p class="profile-rarity-empty" data-rarity-empty data-no-l10n role="status" hidden>'+msg('В этой категории пока ничего нет.','No items of this rarity yet.')+'</p>');
 }
 function bind(form,onAvatar,onHidden){
  form.addEventListener('click',e=>{
   const button=e.target.closest('[data-rarity-choice]');
   const bar=button?.closest('[data-rarity-filter]'),panel=bar?.closest('[data-editor-panel]');
   if(!panel||!form.contains(bar))return;
   const key=button.dataset.rarityChoice;
   bar.dataset.rarityCurrent=key;
   for(const other of bar.querySelectorAll('[data-rarity-choice]'))other.setAttribute('aria-pressed',String(button===other));
   if(bar.dataset.rarityFilter==='avatar'){onAvatar();return;}
   let visible=0;
   for(const item of panel.querySelectorAll('[data-rarity-item]')){
    item.hidden=key!=='all'&&item.dataset.rarityItem!==key;
    if(!item.hidden)visible++;
   }
   const empty=panel.querySelector('[data-rarity-empty]');
   if(empty)empty.hidden=visible!==0;
   onHidden();
  });
 }
 globalThis.OPBRProfileRarity=Object.freeze({rarity,attr,badge,toolbar,bind});
})();