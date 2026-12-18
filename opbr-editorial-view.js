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
    const photos=(Array.isArray(p.photos)?p.photos:[]).filter(u=>typeof u==='string'&&/^https:\/\/pbs\.twimg\.com\/media\/[\w-]+\.(?:jpg|jpeg|png|webp)$/i.test(u)).slice(0,4);
    if(photos.length){
     const shots=node('div','opbr-story-photos');
     for(const url of photos){
      const preview=node('a','');preview.href=link.href;preview.target='_blank';preview.rel='noopener noreferrer';
      const img=node('img','');img.src=url+'?name=small';img.loading='lazy';img.decoding='async';img.alt='Изображение из X: '+p.title;
      img.addEventListener('error',()=>preview.remove(),{once:true});preview.append(img);shots.append(preview);
     }
     card.append(shots);
    }
    if(['video','mixed'].includes(p.media)||(p.media==='photo'&&!photos.length)){
     const details=node('details','opbr-story-media');
     const label=p.media==='photo'?'Показать фото из X':p.media==='video'?'Показать видео из X':'Показать фото и видео из X';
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
