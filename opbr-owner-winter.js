
(() => {
 'use strict';
 const root=document.documentElement;
 const sources={
  alpine:{chimney:[[16.88,37.50],[80.42,30.63],[92.29,37.19]],light:[[25.62,58.13],[76.04,62.81],[91.04,70.62],[20.83,75.94],[6.46,68.12],[93.12,69.69],[8.96,62.19],[97.08,64.69]]},
  aurora:{chimney:[[22.92,39.38],[88.54,36.56]],light:[[18.12,64.38],[22.5,73.44],[80.21,60.94],[88.54,72.50],[6.46,68.12],[93.12,69.69],[8.96,62.19],[97.08,64.69]]},
  harbor:{chimney:[[17.50,35.00],[31.25,41.56]],light:[[67.92,73.44],[82.29,69.69],[93.96,71.88],[19.38,74.69],[6.46,68.12],[93.12,69.69],[8.96,62.19],[97.08,64.69]]},
  garden:{chimney:[[19.38,37.19],[38.75,41.25]],light:[[24.38,62.50],[71.88,63.12],[83.33,69.06],[93.75,72.81],[6.46,68.12],[93.12,69.69],[8.96,62.19],[97.08,64.69]]}
 };
 const group=document.querySelector('[data-theme-owner-group]');
 const make=(tag,name)=>Object.assign(document.createElement(tag),{className:name});
 const put=(el,obj)=>Object.entries(obj).forEach(([k,v])=>el.style.setProperty('--'+k,v));
 let scene=null, current='';
 const paused=()=>document.hidden||root.dataset.arcadePaused==='true';
 function snow(parent,count){
   for(let i=0;i<count;i++){
     const f=make('i','winter-flake'+(i%9===0?' is-crystal':''));
     put(f,{x:(i*37%101)+'%',size:(i%9===0?7:1.4+i*7%9/2.5)+'px',time:(11+i*7%17)+'s',delay:(-(i*5%24))+'s',opacity:(.36+(i*3%5)/10),sway:(i%2?1:-1)*(14+i%30)+'px',drift:(i%2?1:-1)*(25+i%47)+'px'});
     parent.append(f);
   }
 }
 function glimmers(k){
   const source=sources[k];
   return [...source.light.map(([x,y],i)=>{
     const d=make('i','winter-glow');
     put(d,{x:x+'%',y:y+'%',s:(i<4?4:2)+'px',time:(4+i%3*2)+'s',delay:-(i*1.37)+'s'});return d;
   }),...source.chimney.flatMap(([x,y],i)=>Array.from({length:4},(_,j)=>{
     const d=make('i','winter-smoke');
     put(d,{x:x+'%',y:y+'%',time:(6+i*.9)+'s',delay:-(j*1.67+i*.63)+'s'});return d;
   }))];
 }
 function createScene(id,compact=false){
   const layer=make('div','winter-scene');layer.setAttribute('aria-hidden','true');
   const lights=make('div','winter-lights'),flakes=make('div','winter-snow');
   lights.append(...glimmers(id));snow(flakes,compact?24:36);
   layer.append(make('div','winter-full'),lights,flakes);
   return layer;
 }
 function createHero(id){
   const fx=make('div','winter-hero-fx');fx.setAttribute('aria-hidden','true');fx.dataset.theme=id;
   const lights=make('div','winter-hero-light-map');lights.append(...glimmers(id));fx.append(lights);snow(fx,16);
   return fx;
 }
 function installClickSnow(){
   const doc=document.documentElement, bursts=new Set(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
   const clear=node=>{node.remove();bursts.delete(node);};
   document.addEventListener('click',event=>{
    if(!doc.hasAttribute('data-winter-theme')||doc.dataset.arcadePaused==='true'||document.hidden||reduced.matches||event.detail<1||event.button!==0)return;
    const target=event.target, dialog=target instanceof Element?target.closest('dialog[open]'):null;
    const burst=document.createElement('span');
    burst.className='winter-click-burst';burst.setAttribute('aria-hidden','true');
    burst.style.left=event.clientX+'px';burst.style.top=event.clientY+'px';
    while(bursts.size>=5)clear(bursts.values().next().value);
    for(let i=0;i<9;i++){
     const bit=document.createElement('i'), angle=(i/9)*Math.PI*2+Math.random()*.28, length=17+Math.random()*35;
     bit.className=i%3===0?'is-snow-cross':'';
     bit.style.setProperty('--dx',Math.cos(angle)*length+'px');
     bit.style.setProperty('--dy',Math.sin(angle)*length+'px');
     bit.style.setProperty('--drop',10+Math.random()*13+'px');
     bit.style.setProperty('--turn',(i%2?1:-1)*(26+Math.random()*70)+'deg');
     bit.style.setProperty('--snow-bit',(i%3===0?5:2+Math.floor(Math.random()*2))+'px');
     bit.style.setProperty('--snow-time',330+Math.floor(Math.random()*180)+'ms');
     burst.append(bit);
    }
    (dialog||document.body).append(burst);bursts.add(burst);
    setTimeout(()=>clear(burst),540);
   },{capture:true,passive:true});
 }
 installClickSnow();
 globalThis.OPBRWinterPreview=Object.freeze({
   clickScript:'('+installClickSnow.toString()+')();',
   markup(id,hero,hold=false){
    if(!Object.hasOwn(sources,id))return '';
    const layer=createScene(id,true),effects=createHero(id);
    layer.classList.toggle('paused',hold);effects.classList.toggle('paused',hold);
    hero?.append(effects);
    return layer.outerHTML;
   }
 });
 function mountHero(){
   const hero=document.querySelector('.hero.home-hero'), active=hero?.querySelector('.winter-hero-fx');
   if(!current){active?.remove();return;}
   if(!hero)return;
   if(active?.dataset.theme===current){active.classList.toggle('paused',paused());return;}
   active?.remove();
   const fx=createHero(current);fx.classList.toggle('paused',paused());hero.append(fx);
 }
 function sync(){
   const t=root.dataset.theme||'';
   const k=t.startsWith('winter-')?t.slice(7):'';
   const id=group&&!group.hidden&&Object.hasOwn(sources,k)?k:'';
   if(current!==id){
     current=id;
     scene?.remove();scene=null;
     if(id){
       root.dataset.winterTheme=id;
       scene=createScene(id);document.body.prepend(scene);
     }else delete root.dataset.winterTheme;
   }
   scene?.classList.toggle('paused',paused());mountHero();
 }
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-theme','data-arcade-paused']});
 if(group)new MutationObserver(sync).observe(group,{attributes:true,attributeFilter:['hidden']});
 const page=document.querySelector('#page');if(page)new MutationObserver(mountHero).observe(page,{childList:true});
 document.addEventListener('visibilitychange',sync);sync();
})();
