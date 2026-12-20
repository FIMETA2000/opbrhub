const $=s=>document.querySelector(s), glyph=k=>globalThis.OPBRIcons?.icon(k)||'';
const tabs=[['home','Главная'],['catalog','Персонажи'],['medals','Медали'],['tier','Тир-лист'],['buffs','Баффы'],['news','Новости'],['glossary',globalThis.OPBRLang?.english?'Glossary':'Словарь'],['updates','Обновления сайта'],['support',globalThis.OPBRLang?.english?'Support':'Саппорт'],['shop',globalThis.OPBRLang?.english?'Shop':'Магазин'],['minigames',globalThis.OPBRLang?.english?'Mini-games':'Мини-игры'],['gacha',globalThis.OPBRLang?.english?'Gacha':'Гача']];
const freeThemes=new Set(['ocean','violet','red','orange','green']);
const img=(n,cls='')=>'<img class="'+cls+'" src="assets/'+n+'.webp" alt="">';
const button=(to,label,alt=false)=>'<a class="btn'+(alt?' alt':'')+'" href="#'+to+'">'+glyph(to==='catalog'?'search':to)+label+'</a>';
const intro=(label,title,desc)=>'<p class="eyebrow">'+label+'</p><h1>'+title+'</h1><p class="sub">'+desc+'</p>';
async function showLatestUpdate(root){
 if(!root)return;
 const api=globalThis.OPBRUpdatesAPI;
 try{
  const item=await api?.latest?.();
  if(!root.isConnected)return;
  if(!item){root.querySelector('[data-home-release-title]').textContent='Все обновления сайта';return;}
  const title=root.querySelector('[data-home-release-title]'),time=root.querySelector('time'),text=root.querySelector('[data-home-release-text]'),link=root.querySelector('a');
  title.textContent=item.title;time.dateTime=item.date;time.textContent=item.date.split('-').reverse().join('.');
  time.hidden=false;link.href='#updates/'+encodeURIComponent(item.id);
  const lines=String(item.body||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const bullets=lines.filter(s=>/^[•-]\s/.test(s)).map(s=>s.replace(/^[•-]\s+/, ''));
  const summary=bullets.length?bullets.slice(0,2).join(' · '):lines.filter(s=>!/^(Что нового|Исправлено|Удалено)$/i.test(s)).slice(0,1).join('');
  text.textContent=Array.from(summary).length>145?Array.from(summary).slice(0,142).join('').trimEnd()+'…':summary;
 }catch{if(root.isConnected)root.querySelector('[data-home-release-title]').textContent='Все обновления сайта';}
}
function render(){
 const fragment=location.hash.slice(1)||'home';
 const shopQuery=fragment.startsWith('shop/')?fragment.indexOf('?'):-1;
 const routePath=shopQuery<0?fragment:fragment.slice(0,shopQuery);
 const [route,id,...pathParts]=routePath.split('/');
 const itemParams=shopQuery<0?[]:new URLSearchParams(fragment.slice(shopQuery+1)).getAll('item');
 const shopItem=itemParams.length===1&&/^[a-z0-9][a-z0-9-]{0,95}$/.test(itemParams[0])?itemParams[0]:'';
 if(route==='shop'&&(id==='minigames'||id==='gacha')){location.replace('#'+id);return;}
 if(route==='shop'&&['rewards','bug-demo'].includes(id)){location.replace('#player/mail?tab='+(id==='rewards'?'rewards':'bugs'));return;}
 const view=route==='logos'?'home':route;
 const active=['akainu','profile','catalog'].includes(view)?'catalog':view;
 $('.shell>header nav').innerHTML=tabs.map(([route,label])=>'<a '+(route===active?'aria-current="page" ':'')+'href="#'+route+'">'+glyph(route==='buffs'?'up':route==='gacha'?'gift':route)+label+'</a>').join('');
 let markup='';
 if(view==='shop'){
 markup=globalThis.OPBRGemShop.template();
 }else if(view==='minigames'||view==='gacha'){
 markup=globalThis.OPBRGemShop.minigames(view);
 }else if(view==='support'){
 markup=globalThis.OPBRSupportBuilder.template();
 }else if(view==='home'){
 markup=globalThis.OPBRHomeView.markup(glyph);
 }else if(view==='catalog'){
 markup=OPBRPreview.catalog(id);
 }else if(view==='akainu'||(view==='profile'&&id==='178')){
 markup=OPBRPreview.profile();
 }else if(view==='profile'){
 markup=OPBRPreview.profileView(id);
 }else if(['medals','tier','news','updates'].includes(view)){
 markup=LiveTabs.page(view);
 }else if(view==='glossary'){markup=globalThis.OPBRGlossary.template();}else if(view==='buffs'){markup=OPBRBuffs.template();}else if(view==='player'){markup='';}else { location.hash='home';return; }
 window.OPBRExperience?.route(view);
 globalThis.OPBRTokens?.clearFind();
 $('#page').opbrMailDispose?.();
 $('#page').querySelector('[data-shop-panel]')?.opbrGemBugsDispose?.();
 $('#page').querySelector('[data-character-reviews]')?.opbrReviewDispose?.();
 $('#page').querySelector('[data-player-medal-sets]')?.opbrMedalSetsDispose?.();
 $('#page').querySelector('[data-community-support], .cs-moderation')?.opbrSupportDispose?.();
 $('#page').innerHTML=markup;
 globalThis.OPBRBackdrop?.update(view);
 if(view==='glossary')globalThis.OPBRGlossary.mount($('#page'));
 if(view==='buffs')OPBRBuffs.mount($('#page'));
 if(view==='player')globalThis.OPBRPlayer?.mount($('#page'),[id||'',...pathParts].join('/'));
 if(view==='catalog')OPBRPreview.bootCatalog(id);
 if(view==='akainu'||(view==='profile'&&id==='178')){OPBRPreview.bootProfile();OPBRPreview.mountLegacyGuide();globalThis.OPBRTokens?.mountProfile($('#page'),178);}
 if(view==='profile'&&id!=='178')OPBRPreview.mountProfile(id);
 if(view==='support')globalThis.OPBRSupportBuilder.mount($('#page'),id);
 if(view==='shop')globalThis.OPBRGemShop.mount($('#page'),id,pathParts[0],pathParts.length<2?shopItem:'');
 if(view==='home')void showLatestUpdate($('[data-home-release]'));
 if(['medals','tier','news','updates'].includes(view))LiveTabs.boot(view,id);
 document.title=(view==='support'?(globalThis.OPBRLang?.language==='en'?'Support Builder':'Собрать саппорт'):view==='akainu'?'Акаину · Fleet Admiral':tabs.find(x=>x[0]===active)?.[1]||(view==='player'?'Мой профиль':'Превью'))+' · OPBRBase';
}
const ownerThemes=[...document.querySelectorAll('[data-owner-theme]')];
const themeAccount=()=>globalThis.OPBRAccountAPI?.session()?.id||'';
const shopThemes=Object.freeze({'site-copper-forge':'copper','site-silver-mist':'silver','site-gold-vault':'gold','site-amethyst-prism':'diamond','site-lavender-snow':'lavender-snow','site-winter-alpine':'winter-alpine','site-winter-aurora':'winter-aurora','site-winter-harbor':'winter-harbor','site-winter-garden':'winter-garden'});
 const themeProduct=palette=>Object.keys(shopThemes).find(id=>shopThemes[id]===palette)||'';
 const themeBuyer=()=>globalThis.OPBRTokens?.demo===true?'mirror-demo':themeAccount();
 const themeChoiceKey=()=>themeBuyer()?'opbr.theme.purchased.'+themeBuyer():'';
 let boughtPalettes=new Set(),purchaseAccount='';
 let roleCheck=null,ownerAccount='';
 const verifiedThemeOwner=()=>Boolean(ownerAccount&&ownerAccount===themeAccount());
 const winterTheme=t=>ownerThemes.some(b=>b.dataset.themeOption===t&&b.hasAttribute('data-theme-winter'));
 const entitledPalette=t=>verifiedThemeOwner()||Boolean(purchaseAccount&&purchaseAccount===themeBuyer()&&boughtPalettes.has(t));
function canUseOwnerStyle(){
 const id=themeAccount();
 if(!id)return Promise.resolve(false);
 if(roleCheck?.id===id)return roleCheck.job;
 const entry={id,job:null};roleCheck=entry;
 entry.job=Promise.resolve().then(()=>globalThis.OPBRMailAPI?.owner()).then(ok=>roleCheck===entry&&themeAccount()===id&&ok===true).catch(error=>{if(roleCheck===entry)roleCheck=null;throw error});
 return entry.job;
}
globalThis.OPBROwnerStyle=Object.freeze({allowed:canUseOwnerStyle});

const onThemePreviewPage=()=>!location.hash||location.hash==='#home';
let previewPalette='',previewReturn='';
const previewBanner=document.querySelector('[data-theme-preview-banner]');
function paintTheme(t){
 document.documentElement.dataset.theme=t;
 document.querySelectorAll('[data-theme-option]').forEach(b=>{const on=b.dataset.themeOption===t;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on)});
}
function stopThemePreview(){
 if(!previewPalette)return;
 const previous=previewReturn;
 previewPalette='';previewReturn='';
 if(previewBanner)previewBanner.hidden=true;
 paintTheme(freeThemes.has(previous)||entitledPalette(previous)?previous:fallbackTheme());
}
function showThemePreview(b){
 const t=b.dataset.themeOption;
 const winter=winterTheme(t);
 if((!winter&&!onThemePreviewPage())||!ownerThemes.includes(b)||entitledPalette(t))return;
 if(!previewPalette)previewReturn=document.documentElement.dataset.theme;
 previewPalette=t;paintTheme(t);
 if(previewBanner){
  const en=globalThis.OPBRLang?.english===true,name=b.querySelector('span')?.textContent||'';
  previewBanner.querySelector('[data-theme-preview-label]').textContent=(en?'Preview: ':'Предпросмотр: ')+name;
  previewBanner.querySelector('[data-theme-preview-note]').textContent=winter?(en?'Preview only. Get this design in the shop.':'Предпросмотр. Купить оформление можно в магазине.') : en?'Home page only. Not saved.':'Только на главной. Тема не сохраняется.';
  previewBanner.querySelector('button').textContent=en?'Close preview':'Закрыть предпросмотр';
  const shop=previewBanner.querySelector('[data-theme-preview-shop]'),sku=themeProduct(t);
  if(shop){const currency=globalThis.OPBRTokenCosmetics?.items?.find(item=>item.id===sku)?.currency;shop.hidden=!sku;shop.href=(currency==='new-year'?'#shop/tokens/new-year':'#shop/gems')+'?item='+encodeURIComponent(sku);shop.textContent=en?'Go to shop':'Перейти в магазин';}
  previewBanner.hidden=false;
 }
}
function theme(t,remember=false){
 const exclusive=ownerThemes.some(b=>b.dataset.themeOption===t);
 if(!freeThemes.has(t)&&!(exclusive&&entitledPalette(t)))return false;
 stopThemePreview();paintTheme(t);
 if(remember&&!globalThis.OPBRVisitorView?.enabled())try{
  const key=themeChoiceKey();
  if(exclusive){if(key)localStorage.setItem(key,t);}
  else {if(key)localStorage.removeItem(key);localStorage.setItem('opbr.theme.palette',t);localStorage.setItem('opbr.theme.fallback',t);}
 }catch{}
 return true;
}
const rememberedTheme=key=>{try{return localStorage.getItem(key)}catch{return null}};
const fallbackTheme=()=>{const old=rememberedTheme('opbr.theme.palette'),fallback=rememberedTheme('opbr.theme.fallback');return freeThemes.has(old)?old:freeThemes.has(fallback)?fallback:'ocean'};
function lockThemes(){
 for(const b of ownerThemes){
  const allowed=entitledPalette(b.dataset.themeOption),preview=!allowed&&(winterTheme(b.dataset.themeOption)||onThemePreviewPage());
  const label=b.querySelector('span');
  const english=globalThis.OPBRLang?.english===true;
  if(english||b.dataset.ru)label.textContent=english?b.dataset.en:b.dataset.ru;
  b.disabled=!allowed&&!preview;b.setAttribute('aria-disabled',String(b.disabled));
  b.dataset.themeLocked=String(!allowed);
  const status=preview?(english?'Preview only, locked':'Только предпросмотр, закрыто'):(english?'Locked. Preview on the home page.':'Закрыто. Предпросмотр на главной.');
  b.setAttribute('aria-label',label.textContent+(allowed?'':' · '+status));
  if(allowed)b.removeAttribute('title');else b.title=status;
 }
}
let themeRevision=0;
async function syncThemes(reset=false){
 const revision=++themeRevision;
 if(reset){
  stopThemePreview();roleCheck=null;ownerAccount='';purchaseAccount='';boughtPalettes=new Set();lockThemes();theme(fallbackTheme());
 }
 const id=themeAccount(),buyer=themeBuyer(),tokens=globalThis.OPBRTokens;
 const [owner,owned]=await Promise.all([
  canUseOwnerStyle().catch(()=>false),
  buyer&&typeof tokens?.owned==='function'?tokens.owned().catch(()=>null):null
 ]);
 if(revision!==themeRevision||themeAccount()!==id||themeBuyer()!==buyer)return;
 ownerAccount=owner?id:'';
 if(Array.isArray(owned)){
  purchaseAccount=buyer;boughtPalettes=new Set(owned.filter(sku=>Object.hasOwn(shopThemes,sku)).map(sku=>shopThemes[sku]));
 }
 lockThemes();
 if(previewPalette&&!entitledPalette(previewPalette)&&(winterTheme(previewPalette)||onThemePreviewPage()))return;
 const local=themeChoiceKey(),saved=(local?rememberedTheme(local):null)||(owner?rememberedTheme('opbr.theme.palette'):null);
 if(saved&&theme(saved))return;
 theme(fallbackTheme());
}
theme(fallbackTheme());lockThemes();
const themeMenu=document.querySelector('.theme-menu');
const refreshThemeFamilies=()=>{
 const en=document.documentElement.lang==='en';
 themeMenu?.querySelectorAll('[data-theme-family-label]').forEach(s=>{s.textContent=en?s.dataset.labelEn:s.dataset.labelRu});
 themeMenu?.querySelector('.theme-folds')?.setAttribute('aria-label',en?'Site designs':'Оформление сайта');
};
refreshThemeFamilies();
new MutationObserver(()=>{refreshThemeFamilies();lockThemes()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
document.querySelectorAll('[data-theme-option]').forEach(b=>b.onclick=()=>{
 if(b.disabled)return;
 if(b.dataset.themeLocked==='true')showThemePreview(b);else if(!theme(b.dataset.themeOption,true))return;
 if(themeMenu){themeMenu.open=false;themeMenu.querySelector('summary')?.focus();}
});
previewBanner?.querySelector('button')?.addEventListener('click',stopThemePreview);
themeMenu?.addEventListener('toggle',e=>{
 if(e.target!==themeMenu)return;
 if(!themeMenu.open)themeMenu.querySelectorAll('.theme-family[open]').forEach(d=>{d.open=false});
 else if(!verifiedThemeOwner())void syncThemes();
});
for(const section of themeMenu?.querySelectorAll('.theme-family')||[])section.addEventListener('toggle',()=>{
 if(section.open)themeMenu.querySelectorAll('.theme-family[open]').forEach(other=>{if(other!==section)other.open=false});
});
themeMenu?.addEventListener('keydown',event=>{if(event.key==='Escape'&&themeMenu.open){event.preventDefault();themeMenu.open=false;themeMenu.querySelector('summary')?.focus();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopThemePreview();});
addEventListener('opbr:community-auth',()=>void syncThemes(true));
addEventListener('opbr:tokens-changed',()=>void syncThemes());
document.addEventListener('click',async event=>{
 const trigger=event.target instanceof Element&&event.target.closest('button[data-shop-site-theme]');
 const sku=trigger?.dataset.shopSiteTheme;
 if(!Object.hasOwn(shopThemes,sku))return;
 const buyer=themeBuyer();
 if(!entitledPalette(shopThemes[sku]))await syncThemes();
 if(!trigger.isConnected||themeBuyer()!==buyer||!theme(shopThemes[sku],true))return;
 const en=globalThis.OPBRLang?.english===true;
 const status=trigger.closest('.opbr-market-grid')?.parentElement?.querySelector('.opbr-market-status')||document.querySelector('.opbr-market-status');
 if(status)status.textContent=en?'Site design applied.':'Оформление сайта применено.';
});
void syncThemes();
addEventListener('hashchange',()=>{
 if(winterTheme(previewPalette)||!onThemePreviewPage())stopThemePreview();
 lockThemes();
 render();if(location.hash!=='#logos')scrollTo(0,0);
});render();

globalThis.OPBRPlayer?.init();
