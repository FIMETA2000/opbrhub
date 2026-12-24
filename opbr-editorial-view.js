const profile='https://x.com/OPBR_global';
export const localNewsTime=()=>new Intl.DateTimeFormat('ru',{dateStyle:'medium',timeStyle:'short',hourCycle:'h23'});
const utcStamp=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)&&Number.isFinite(Date.parse(value));
export function editorialPosts(data){
 const seen=new Set();
 if(data?.account!=='OPBR_global'||!Array.isArray(data.posts))return [];
 return data.posts.filter(p=>{
  if(!/^\d{15,22}$/.test(p?.id||'')||seen.has(p.id)||!Number.isFinite(Date.parse(p.created_at))||
   !['title','summary','category'].every(k=>typeof p[k]==='string'&&p[k].trim().length))return false;
  seen.add(p.id);return true;
 }).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
}
export async function mountEditorial(root){
 const heading=root.querySelector('h2'),grid=root.querySelector('.opbr-editorial-grid'),more=root.querySelector('button');
 const node=(tag,className,text)=>{const n=document.createElement(tag);n.className=className;if(text)n.textContent=text;return n};
 try{
  const response=await fetch('opbr-editorial-posts.json',{cache:'no-cache',signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Error('News feed unavailable');
  const posts=editorialPosts(await response.json());
  if(!root.isConnected)return;
  if(!posts.length){heading.textContent='Пока нет новостей';return}
  const fmt=localNewsTime();
  let shown=0;
  function add(){
   for(const p of posts.slice(shown,shown+12)){
    const card=node('article','opbr-story');card.id='opbr-news-'+p.id;
    const meta=node('div','opbr-story-meta');
    const time=node('time','',fmt.format(new Date(p.created_at)));time.dateTime=p.created_at;
    meta.append(node('span','opbr-story-tag',p.category),time);
    const link=node('a','btn alt','Оригинал в X ↗');link.href=profile+'/status/'+p.id;link.target='_blank';link.rel='noopener noreferrer';
    const actions=node('div','opbr-story-actions');actions.append(link);
    const en=Boolean(globalThis.OPBRLang?.english)||document.documentElement.lang==='en';
    for(const id of (Array.isArray(p.relatedPostIds)?p.relatedPostIds:[]).filter(id=>typeof id==='string'&&/^\d{15,22}$/.test(id)&&id!==p.id).slice(0,4)){
     const related=node('a','btn alt',en?'Related X post':'Связанный пост в X');related.href=profile+'/status/'+id;related.target='_blank';related.rel='noopener noreferrer';actions.append(related);
    }
    const localize=globalThis.OPBRLang?.t||((text)=>text);
    card.append(meta,node('h3','',localize(p.title)),node('p','opbr-story-summary',localize(p.summary)),actions);
    if(globalThis.OPBRLang?.english&&/[А-Яа-яЁё]/u.test(localize(p.title)+' '+localize(p.summary))){
     const translate=globalThis.OPBRCommentTranslation?.control(p.title+'\n\n'+p.summary);
     if(translate)card.append(translate);
    }
    if(utcStamp(p.event?.start)){
     const start=new Date(p.event.start), end=utcStamp(p.event.end)?new Date(p.event.end):null;
     const label=typeof p.event.label==='string'&&p.event.label.trim()?p.event.label:'Время события';
     const line=node('p','opbr-story-event');line.append(document.createTextNode(label+': '));
     const date=node('time','',end&&end>start?fmt.formatRange(start,end):fmt.format(start));date.dateTime=p.event.start;
     line.append(date);actions.before(line);
    }
    const photos=(Array.isArray(p.photos)?p.photos:[]).filter(u=>typeof u==='string'&&/^assets\/news\/[a-z0-9][a-z0-9_-]{0,95}\.(?:jpg|jpeg|png|webp)$/i.test(u)).slice(0,4);
    if(photos.length){
     const shots=node('div','opbr-story-photos');
     const source=p.photoSource;
     const publisher=source?.kind==='official-notice'&&typeof source.url==='string'&&/^https:\/\/web-bounty-rush\.com\/en\/webview\/webinfo\/detail\/[a-z0-9]+\.html$/i.test(source.url);
     const referenced=source?.kind==='x-referenced'&&typeof source.url==='string'&&/^https:\/\/x\.com\/OPBR_global\/status\/\d{15,22}$/.test(source.url);
     const sourceURL=publisher||referenced?source.url:link.href;
     for(const url of photos){
      const preview=node('a','');preview.href=sourceURL;preview.target='_blank';preview.rel='noopener noreferrer';
      const img=node('img','');img.src=url;img.loading='lazy';img.decoding='async';img.alt=(en?'News image: ':'Иллюстрация к новости: ')+p.title;
      img.addEventListener('error',()=>preview.remove(),{once:true});preview.append(img);shots.append(preview);
     }
     card.append(shots);
     if(publisher||referenced){
      const text=publisher?(en?'Image from the official game notice':'Из официальной новости игры'):(en?'Image from the original campaign announcement on X':'Из первоначального объявления кампании в X');
      const caption=node('a','opbr-story-photo-source',text);caption.href=sourceURL;caption.target='_blank';caption.rel='noopener noreferrer';card.append(caption);
     }
    }
    if(['video','mixed'].includes(p.media)){
     const details=node('details','opbr-story-media');
     const label=en?'Watch video on X':'Смотреть видео из X';
     details.append(node('summary','',label));
     details.addEventListener('toggle',()=>{
      if(!details.open||details.querySelector('iframe'))return;
      const media=node('iframe','opbr-story-embed');
      media.src='opbr-post-embed.html?id='+p.id;
      media.title='Оригинальная публикация: '+p.title;
      media.loading='lazy';media.allow='fullscreen';media.allowFullscreen=true;
      media.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
      details.append(media);
     });
     card.append(details);
    }
    grid.append(card);
   }
   shown+=12;more.hidden=shown>=posts.length;
  }
  more.onclick=add;add();
 }catch{if(root.isConnected)heading.textContent='Новости не загрузились. Официальный X доступен по ссылке выше.'}
}
