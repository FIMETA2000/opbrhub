import {mountEditorial,localNewsTime} from './opbr-editorial-view.js?v=3';
export const developerProfile='https://x.com/OPBR_global';
export const gameSite='https://opbr-en.bn-ent.net/';
export function safePostRefs(data){
 if(data?.account!=='OPBR_global'||!Array.isArray(data.posts))return [];
 const seen=new Set();
 return data.posts.filter(p=>{
  if(!/^\d{15,22}$/.test(p?.id||'')||seen.has(p.id)||typeof p.created_at!=='string'||!Number.isFinite(Date.parse(p.created_at)))return false;
  seen.add(p.id);return true;
 }).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
}
export async function mountGameNews(root){
 const glyph=k=>globalThis.OPBRIcons?.icon(k)||'';
 root.innerHTML=`<div class="official-news">
  <section class="news-source-card" aria-labelledby="official-news-source">
   <div><p class="eyebrow">BANDAI NAMCO</p><h2 id="official-news-source">@OPBR_global</h2><p class="meta">Публикации официального аккаунта ONE PIECE Bounty Rush в X. Журнал изменений OPBRBase теперь отдельно.</p></div>
   <div class="news-source-links"><a class="btn" href="${developerProfile}" target="_blank" rel="noopener noreferrer">${glyph('external')}Открыть X ↗</a><a class="btn alt" href="${gameSite}" target="_blank" rel="noopener noreferrer">${glyph('external')}Сайт игры ↗</a><a class="btn alt" href="#updates">${glyph('updates')}Обновления сайта</a></div>
  </section>
  <section class="opbr-editorial" aria-labelledby="editorial-title"><h2 id="editorial-title">&#1053;&#1086;&#1074;&#1086;&#1089;&#1090;&#1080; &#1080;&#1075;&#1088;&#1099;</h2><p class="meta">Даты и время показаны в часовом поясе вашего устройства.</p><div class="opbr-editorial-grid"></div><button type="button" class="chip" hidden>&#1045;&#1097;&#1105; &#1085;&#1086;&#1074;&#1086;&#1089;&#1090;&#1080;</button></section>
  <section class="news-sync-posts" hidden aria-labelledby="news-archive-heading"><h2 id="news-archive-heading">Публикации из X</h2><div class="news-synced-grid"></div><button type="button" class="chip" hidden>Показать ещё</button></section>
 </div>`;
 void mountEditorial(root.querySelector('.opbr-editorial'));
 // Optional API-backed archive. Editorial news does not require it.
 try{
  const url='https://raw.githubusercontent.com/FIMETA2000/opbrhub/opbr-x-feed/opbr-posts.json';
  const response=await fetch(url,{signal:AbortSignal.timeout(4500)});
  if(!root.isConnected||!response.ok)return;
  const data=safePostRefs(await response.json());
  if(!root.isConnected||!data.length)return;
  const section=root.querySelector('.news-sync-posts'),grid=section.querySelector('.news-synced-grid'),more=section.querySelector('button');
  const fmt=localNewsTime();
  let from=0;
  function add(){
   for(const p of data.slice(from,from+8)){
    const article=document.createElement('article');article.className='news-synced-item';
    const when=document.createElement('time');when.dateTime=p.created_at;when.textContent=fmt.format(new Date(p.created_at));
    const link=document.createElement('a');link.href=developerProfile+'/status/'+p.id;link.target='_blank';link.rel='noopener noreferrer';link.className='crumb';link.textContent='Публикация в X ↗';
    article.append(when,link);grid.append(article);
   }
   from+=8;more.hidden=from>=data.length;
  }
  section.hidden=false;add();more.onclick=add;
 }catch{/* The official link remains useful without a configured sync. */}
}
