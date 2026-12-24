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
export function mountOfficialTimeline(section){
 const en=document.documentElement.lang==='en';
 const slot=section.querySelector('.x-frame-slot'),status=section.querySelector('[role="status"]');
 const start=()=>{
  if(!slot.isConnected||slot.dataset.requested)return;
  slot.dataset.requested='1';
  const frame=document.createElement('iframe');
  frame.className='x-news-frame';
  slot.style.position='relative';
  frame.style.position='absolute';
  frame.style.visibility='hidden';
  frame.title=en?'Original posts by @OPBR_global':'Оригинальные посты @OPBR_global';
  frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
  frame.referrerPolicy='no-referrer';
  const failed=()=>{
   clearTimeout(timer);
   window.removeEventListener('message',receive);
   frame.remove();
   status.textContent=en?'X did not load the feed. You can still open the profile directly.':'X не загрузил ленту. Можно открыть профиль напрямую.';
  };
  const receive=event=>{
   if(event.source!==frame.contentWindow||event.origin!=='null')return;
   if(event.data==='opbr-x-feed-unavailable'){failed();return;}
   if(event.data!=='opbr-x-feed-ready')return;
   clearTimeout(timer);
   window.removeEventListener('message',receive);
   if(!slot.isConnected)return;
   frame.style.removeProperty('position');
   frame.style.removeProperty('visibility');
   status.hidden=true;
  };
  const timer=setTimeout(failed,12000);
  window.addEventListener('message',receive);
  status.textContent=en?'Loading original posts…':'Загружаем оригинальные посты…';
  // The official widget runs only in an opaque-origin frame, never in the site's account context.
  frame.srcdoc=`<!doctype html><html lang="${en?'en':'ru'}"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://platform.twitter.com https://cdn.syndication.twimg.com https://syndication.twitter.com; connect-src https://platform.twitter.com https://syndication.twitter.com; frame-src https://platform.twitter.com https://syndication.twitter.com; style-src 'unsafe-inline'; img-src https: data:; base-uri 'none'; form-action 'none'">
  <style>html,body{margin:0;background:#15202b}iframe{max-width:100%}</style>
  <div id="timeline"></div><script>
  const report=result=>parent.postMessage('opbr-x-feed-'+result,'*');
  const script=document.createElement('script');
  script.src='https://platform.twitter.com/widgets.js';
  script.onerror=()=>report('unavailable');
  script.onload=()=>{
   if(!window.twttr?.ready){report('unavailable');return;}
   window.twttr.ready(async api=>{
    try{
     const timeline=await api.widgets.createTimeline({sourceType:'profile',screenName:'OPBR_global'},document.getElementById('timeline'),{theme:'dark',dnt:true,lang:document.documentElement.lang,height:570});
     report(timeline?'ready':'unavailable');
    }catch{report('unavailable');}
   });
  };
  document.head.append(script);
  </script></html>`;
  slot.append(frame);
 };
 if(!('IntersectionObserver' in window)){start();return;}
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.isIntersecting))return;
  observer.disconnect();start();
 },{rootMargin:'160px 0px'});
 observer.observe(section);
}

export async function mountGameNews(root){
 const en=document.documentElement.lang==='en';
 const glyph=k=>globalThis.OPBRIcons?.icon(k)||'';
 root.innerHTML=`<div class="official-news">
  <section class="news-source-card" aria-labelledby="official-news-source">
   <div><p class="eyebrow">BANDAI NAMCO</p><h2 id="official-news-source">@OPBR_global</h2><p class="meta">Публикации официального аккаунта ONE PIECE Bounty Rush в X. Журнал изменений OPBRBase теперь отдельно.</p></div>
   <div class="news-source-links"><a class="btn" href="${developerProfile}" target="_blank" rel="noopener noreferrer">${glyph('external')}Открыть X ↗</a><a class="btn alt" href="${gameSite}" target="_blank" rel="noopener noreferrer">${glyph('external')}Сайт игры ↗</a><a class="btn alt" href="#updates">${glyph('updates')}Обновления сайта</a></div>
  </section>
  <section class="opbr-editorial" aria-labelledby="editorial-title"><h2 id="editorial-title">&#1053;&#1086;&#1074;&#1086;&#1089;&#1090;&#1080; &#1080;&#1075;&#1088;&#1099;</h2><p class="meta">Даты и время показаны в часовом поясе вашего устройства.</p><div class="opbr-editorial-grid"></div><button type="button" class="chip" hidden>&#1045;&#1097;&#1105; &#1085;&#1086;&#1074;&#1086;&#1089;&#1090;&#1080;</button></section>
  <section class="x-embed-card" data-no-l10n aria-labelledby="x-feed-title">
   <p class="eyebrow">@OPBR_global</p>
   <h2 id="x-feed-title">${en?'Original posts on X':'Оригинальные посты в X'}</h2>
   <p class="meta">${en?'This feed shows original posts from the developers. OPBRBase news summaries are separate.':'Здесь оригиналы от разработчиков. Новости OPBRBase на русском выходят отдельно.'}</p>
   <a class="btn alt" href="${developerProfile}" target="_blank" rel="noopener noreferrer">${glyph('external')}${en?'Open X':'Открыть X'}</a>
   <div class="x-frame-slot"></div><p class="meta" role="status"></p>
  </section>
  <section class="news-sync-posts" hidden aria-labelledby="news-archive-heading"><h2 id="news-archive-heading">Публикации из X</h2><div class="news-synced-grid"></div><button type="button" class="chip" hidden>Показать ещё</button></section>
 </div>`;
 void mountEditorial(root.querySelector('.opbr-editorial'));
 mountOfficialTimeline(root.querySelector('.x-embed-card'));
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
