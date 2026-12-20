
(() => {
 'use strict';
 const local=['localhost','127.0.0.1'].includes(location.hostname);
 const mirror=location.origin==='https://fimeta2000.github.io'&&location.pathname.startsWith('/opbrhub/');
 if(!local&&!mirror)return;
 const root=document.documentElement, en=()=>root.lang==='en', tr=(ru,enText)=>en()?enText:ru;
 const w=480,h=160;
 const data={
  'gift-square':['winter','Площадь подарков','Gift Square','Большая ёлка, гирлянда над площадью и дым над домиками.','A big tree, street garland and chimney smoke.'],
  'frozen-rink':['winter','Каток под звёздами','Starlit Rink','Два снеговика у катка, праздничные огни и снежные хлопья.','Two snowmen, festive lights and soft snowfall.'],
  'lantern-woods':['winter','Лес фонариков','Lantern Woods','Лесная избушка, тёплые фонари и заснеженные ёлки.','A wooded cabin, lanterns and frosted evergreens.'],
  'polar-express':['winter','Северный экспресс','Northern Express','Поезд с гирляндой, пар из трубы и снежная платформа.','A garland-lit train, steam and a snowy platform.'],
  'mansion-courtyard':['halloween','Особняк при луне','Moonlit Mansion','Свет в окнах и летучие мыши над крышей.','Lit windows and bats above the rooftop.'],
  'pumpkin-harvest':['halloween','Тыквенный урожай','Pumpkin Harvest','Тыквы с огоньками и светлячки над полем.','Glowing pumpkins and fireflies over the field.'],
  'ghost-galleon':['halloween','Корабль-призрак','Ghost Galleon','Холодные фонари и призрачный туман над водой.','Cold lanterns and ghostly mist above the sea.'],
  'witchwood-trail':['halloween','Ведьмин лес','Witchwood Trail','Мерцающие фонари и блуждающие огни среди деревьев.','Flickering lanterns and wandering lights among the trees.'],
  'beach':['beach','Пиратская бухта','Pirate Cove','Пенная кромка прибоя, блики на воде и парус вдали.','Breaking surf, water glints and a distant sail.']
 };
 const categories={winter:['Новый год','Christmas'],halloween:['Хэллоуин','Halloween'],beach:['Пляж','Beach']};
 const meta={"gift-square":{"light":[[15.729,50.625],[21.979,50.625],[28.854,53.125],[72.396,51.875],[77.188,51.875],[86.562,50.625],[94.479,50.625],[62.292,46.875],[69.792,50],[79.167,51.25],[86.667,50.625],[94.167,48.125],[64.722,54.688],[69.861,54.688],[63.194,71.562],[71.389,71.562],[67.292,21.875],[57.083,70.625],[80,67.5],[93.125,72.5]],"chimney":[[21.042,22.5],[32.083,25],[76.667,23.75],[93.125,22.5]]},"frozen-rink":{"light":[[23.646,50],[29.479,50],[87.396,48.75],[93.021,48.75],[93.958,39.375],[39.792,63.125],[47.292,65],[54.792,66.875],[66.042,66.875],[73.542,65.625],[82.917,64.375],[86.667,63.125],[36.875,71.25],[52.5,80.625],[88.125,69.375]],"chimney":[[28.75,21.875],[92.292,20.625]]},"lantern-woods":{"light":[[68.021,55],[76.771,55],[55.413,56.797],[59.747,67.766],[57.083,34.375],[80.969,60.438],[87.103,75.963],[83.333,30],[96.042,26.25],[58.333,51.875],[65.833,55.625],[73.333,58.125],[80.833,58.125],[88.333,55.625],[95.833,51.25],[41.25,75.625],[60.208,66.25],[82.708,68.75],[93.333,75.625]],"chimney":[[75,26.875]]},"polar-express":{"light":[[23.229,51.25],[28.646,51.25],[89.896,50],[95.729,50],[5.208,33.75],[97.5,45.625],[65.104,65.938],[69.896,65.938],[74.688,65.938],[79.479,65.938],[53.75,65.312],[60.208,69.375],[62.708,61.875],[68.333,63.75],[75.833,64.375],[83.333,61.875],[37.292,63.125],[86.25,68.75],[72.708,85]],"chimney":[[27.917,23.125],[95,21.875],[58.75,55.625]]},"mansion-courtyard":{"light":[[74.17,40],[83.54,53.75],[60.42,73.13],[84.79,83.75]]},"pumpkin-harvest":{"light":[[67.29,55.63],[66.88,86.88],[80.21,89.38],[91.46,84.38]]},"ghost-galleon":{"light":[[86.67,60],[57.92,61.25],[60.63,61.25],[49.38,47.5],[88.54,37.5],[92.71,68.13]]},"witchwood-trail":{"light":[[66.67,76.25],[83.96,80],[72.71,70.63],[76.46,57.5],[87.5,63.75],[64.38,55.63],[82.29,58.75]]}};
 const surf=[[0,100],[5,97],[12,99],[19,97],[27,95],[33,93],[38,88],[45,86],[51,85],[56,87],[61,86],[66,82],[71,79],[76,78],[81,76],[86,75],[91,78],[96,73],[100,69]];
 const valid=k=>Object.hasOwn(data,k);
 const asset=k=>'assets/pixel-profile/'+k+'.webp?v=1';
 const word=(v,i=0)=>v[i+(en()?1:0)];
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;};
 const button=(cls,label)=>{const b=el('button',cls,label);b.type='button';return b;};
 function template(){return '<section class="opbr-pixel-gallery" data-no-l10n></section>';}
 function mount(page,initial){
   const gallery=page.querySelector('.opbr-pixel-gallery');
   if(!gallery)return;
   const abort=new AbortController(), signal=abort.signal;
   const head=el('header','pixel-gallery-head');
   const header=el('h1'), caption=el('p');
   head.append(header,caption);
   const figure=el('figure','opbr-pixel-preview'), fc=el('figcaption','pixel-cover-preview-caption');
   const words=el('div','pixel-preview-metadata'), name=el('strong'), detail=el('small');
   const pause=button('chip pixel-cover-pause');
   words.append(name,detail);fc.append(words,pause);
   const holder=el('div','pixel-profile-card-host');
   globalThis.OPBRPlayer?.pixelExample?.(holder);
   const hero=holder.querySelector('.player-hero');
   if(!hero)return;
   const stage=el('div','pixel-cover-stage'), img=el('img'), canvas=el('canvas');
   img.alt='';img.fetchPriority='high';img.decoding='async';canvas.width=w;canvas.height=h;
   stage.setAttribute('aria-hidden','true');stage.append(img,canvas);hero.prepend(stage);
   figure.append(holder,fc);
   const tabs=el('div','pixel-cover-tabs'), list=el('div','pixel-cover-list');
   tabs.setAttribute('role','group');gallery.append(head,figure,tabs,list);
   let active=valid(initial)?initial:'gift-square', category=data[active][0], held=false, visible=true;
   let raf=0,last=-1,t=0,closed=false;
   const reduce=matchMedia('(prefers-reduced-motion: reduce)');
   const ctx=canvas.getContext('2d',{alpha:true});
   if(ctx)ctx.imageSmoothingEnabled=false;
   const noop=()=>{};
   const resize='ResizeObserver' in window?new ResizeObserver(entries=>{
     for(const e of entries){const width=e.target.offsetWidth,height=e.target.offsetHeight;if(width>0&&height>0)stage.style.width=Math.ceil(Math.max(width,height*3))+'px';}
   }):{observe:noop,disconnect:noop};
   resize.observe(hero);
   const observer='IntersectionObserver' in window?new IntersectionObserver(es=>{visible=!!es[0]?.isIntersecting;schedule();},{threshold:.03}):{observe:noop,disconnect:noop};
   observer.observe(hero);
   const all=Object.keys(data);
   const tabBtns=Object.fromEntries(Object.keys(categories).map(k=>{
     const b=button('chip');
     b.addEventListener('click',()=>{if(category!==k)pick(all.find(x=>data[x][0]===k),true,true);},{signal});
     tabs.append(b);return [k,b];
   }));
   const pauseLabel=()=>{
     pause.textContent=reduce.matches?tr('Анимация ограничена','Reduced motion'):held?tr('Запустить анимацию','Play animation'):tr('Пауза','Pause');
     pause.disabled=reduce.matches||!ctx;
     pause.setAttribute('aria-pressed',String(held||reduce.matches));
   };
   pause.addEventListener('click',()=>{held=!held;pauseLabel();schedule();},{signal});
   document.addEventListener('visibilitychange',schedule,{signal});
   reduce.addEventListener('change',()=>{pauseLabel();schedule();},{signal});
   const lang=new MutationObserver(labels);
   lang.observe(root,{attributes:true,attributeFilter:['lang']});
   function labels(){
     header.textContent=tr('Пиксельные обложки профиля','Pixel profile covers');
     caption.textContent=tr('Тестовая витрина. Обложки пока нельзя купить или применить к аккаунту.','Preview gallery only. These covers cannot be bought or equipped.');
     tabs.setAttribute('aria-label',tr('Подборка обложек','Cover collection'));
     Object.entries(tabBtns).forEach(([k,b])=>{b.textContent=word(categories[k]);b.setAttribute('aria-pressed',String(k===category));});
     name.textContent=word(data[active],1);detail.textContent=word(data[active],3);
     for(const b of list.querySelectorAll('button[data-pixel-cover]')){
       b.querySelector('span').textContent=word(data[b.dataset.pixelCover],1);
       b.setAttribute('aria-pressed',String(b.dataset.pixelCover===active));
     }
     pauseLabel();
   }
   function rebuild(){
     list.replaceChildren(...all.filter(k=>data[k][0]===category).map(k=>{
       const b=button('pixel-cover-card'), thumb=el('img'), label=el('span');
       b.dataset.pixelCover=k;thumb.src=asset(k);thumb.alt='';thumb.loading='lazy';thumb.decoding='async';thumb.width=480;thumb.height=160;
       b.append(thumb,label);b.addEventListener('click',()=>pick(k,true,false),{signal});return b;
     }));
   }
   function pick(k,update,focus){
     if(!valid(k))return;
     const previous=category;
     active=k;category=data[k][0];gallery.dataset.activeCover=k;
     if(img.getAttribute('src')!==asset(k)){
       img.src=asset(k);
       t=0;last=-1;
     }
     if(previous!==category||!list.childElementCount)rebuild();
     if(update){const url=new URL(location.href);url.hash='pixel-covers/'+k;history.replaceState(history.state,'',url.pathname+url.search+url.hash);}
     labels();draw(t);schedule();
     if(focus)list.querySelector('[data-pixel-cover="'+k+'"]')?.focus({preventScroll:true});
   }
   function rect(x,y,a,b,color,alpha=1){
     if(x< -15||x>w+15||y< -18||y>h+18)return;
     ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),a,b);
   }
   function sparkle(k,secs){
     const z=meta[k];
     const light=z?.light||[];
     for(let i=0;i<light.length;i++){
       const [u,v]=light[i],x=u*w/100,y=v*h/100;
       const a=(Math.sin(secs*(1.05+(i%3)*.12)+i*1.85)+1)/2;
       if(a>.46){rect(x-2,y-2,5,5,k==='ghost-galleon'?'#8debdb':'#ffce86',a*.23);rect(x,y,1+(i%5===0),1,'#fff5c9',a*.9);}
     }
     for(let i=0;i<(z?.chimney?.length||0);i++){
       const [u,v]=z.chimney[i];
       for(let j=0;j<4;j++){
         const f=((secs+i*.73+j*1.65)%6.6)/6.6;
         const x=u*w/100+f*20,y=v*h/100-f*30;
         const a=Math.sin(f*Math.PI)*.67;
         rect(x,y,2+Math.floor(f*4),3+Math.floor(f*2),'#becee1',a);
         rect(x+2,y-1,3,2,'#e5edf8',a*.8);
       }
     }
   }
   function winter(secs){
     for(let i=0;i<31;i++){
       const sp=5+(i*11%21),x=(i*131+Math.sin(i+secs*.65)*(5+i%7)+w)%w,y=(i*39+secs*sp)%(h+10)-5;
       const a=.35+(i%4)*.13, size=i%8===0?2:1;
       rect(x,y,size,size,'#fff6ed',a);
       if(i%11===0){rect(x-1,y+1,5,1,'#fff6ed',a);rect(x+1,y-1,1,5,'#fff6ed',a);}
     }
   }
   function spooky(k,secs){
     if(k==='mansion-courtyard'){
       for(let i=0;i<6;i++){
         const x=(w+33-(secs*(11+i%4*3)+i*78)%(w+67)),y=13+(i*7%37)+Math.sin(secs*1.18+i*.64)*5;
         const up=Math.floor(secs*5+i)%2===0,c='#181124';
         rect(x-1,y,3,2,c);rect(x-4,y+(up?-2:1),4,1,c);rect(x+2,y+(up?-2:1),4,1,c);
         rect(x-5,y+(up?-3:2),2,1,c);rect(x+5,y+(up?-3:2),2,1,c);
       }
     }else {
       for(let i=0;i<18;i++){
         const x=(i*97+(k==='ghost-galleon'?secs*7:Math.sin(secs*.55+i)*12))%w;
         const y=(i*17%45)+86+Math.sin(secs*.83+i*2)*6;
         const a=(Math.sin(secs*1.4+i*1.7)+1)*.43;
         const color=k==='pumpkin-harvest'?'#ffc872':'#c3ffe1';
         if(k==='ghost-galleon'){rect(x,y,6+i%8,2,color,a*.37);rect(x+2,y-1,5,1,color,a*.34);}
         else {rect(x,y,i%4===0?2:1,1,color,a);if(i%4===0)rect(x-2,y-1,5,3,color,a*.3);}
       }
     }
   }
   function water(secs){
      const motion=Math.round(Math.sin(secs*1.5)*2);
      for(let i=1;i<surf.length;i++){
        const [x0,y0]=surf[i-1],[x1,y1]=surf[i];
        for(let x=Math.floor(x0*w/100);x<=x1*w/100;x++){
          const u=(x-x0*w/100)/Math.max(1,(x1-x0)*w/100),y=(y0+(y1-y0)*u)*h/100+motion+Math.sin(secs*1.4+x*.12);
          if((x+i*3)%12<8)rect(x,y,1,i%3===0?2:1,'#e4ffec',.47+.25*Math.sin(secs*1.07+x*.05));
        }
      }
      for(let i=0;i<33;i++){
        const x=(i*61+Math.sin(secs*.72+i)*3+w)%w,y=(i*11%40)+87;
        if(x>410&&y>110)continue;
        const a=(Math.sin(secs*1.92+i*.99)+1)*.41;
        if(a>.43)rect(x,y,1+i%5,1,'#9ff2e1',a*.58);
      }
   }
   function draw(secs){
     if(!ctx)return;
     ctx.clearRect(0,0,w,h);
     if(category==='beach')water(secs);
     else {
       sparkle(active,secs);
       if(category==='winter')winter(secs);else spooky(active,secs);
     }
     ctx.globalAlpha=1;
   }
   function schedule(){
     if(raf){cancelAnimationFrame(raf);raf=0;}
     last=-1;
     if(closed||document.hidden||!visible||held||reduce.matches||!ctx){if(!closed&&reduce.matches)ctx?.clearRect(0,0,w,h);return;}
     raf=requestAnimationFrame(step);
   }
   function step(ts){
     if(last===-1||ts-last>=45){if(last!==-1)t+=Math.min((ts-last)/1000,.095);last=ts;draw(t);}
     raf=requestAnimationFrame(step);
   }
   page.opbrPixelCoverDispose=()=>{
     closed=true;cancelAnimationFrame(raf);observer.disconnect();resize.disconnect();lang.disconnect();abort.abort();delete page.opbrPixelCoverDispose;
   };
   pick(active,false,false);
 }
 globalThis.OPBRPixelCovers=Object.freeze({template,mount});
})();
