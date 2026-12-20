(()=>{
 'use strict';
 const root=document.documentElement;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const active=new Set();
 const isSeason=t=>t==='winter-fest'||t==='halloween-night';
 function remove(b){if(!active.delete(b))return;clearTimeout(b.timer);b.remove();}
 function clear(){for(const b of active)remove(b);}
 let depthFrame=0,px=0,py=0;
 const desk=matchMedia('(pointer: fine)');
 function resetDepth(){
  if(depthFrame){cancelAnimationFrame(depthFrame);depthFrame=0;}
  root.style.removeProperty('--season-x');root.style.removeProperty('--season-y');
 }
 function canDepth(){
  return root.dataset.theme==='halloween-night'&&desk.matches&&!motion.matches&&!document.hidden&&root.dataset.arcadePaused!=='true';
 }
 document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||!canDepth())return;
  px=((event.clientX/Math.max(innerWidth,1))-.5)*24;
  py=((event.clientY/Math.max(innerHeight,1))-.5)*17;
  if(depthFrame)return;
  depthFrame=requestAnimationFrame(()=>{
   depthFrame=0;
   if(!canDepth())return;
   root.style.setProperty('--season-x',px.toFixed(1)+'px');
   root.style.setProperty('--season-y',py.toFixed(1)+'px');
  });
 },{passive:true});
 root.addEventListener('pointerleave',resetDepth,{passive:true});
 desk.addEventListener?.('change',resetDepth);
 const observer=new MutationObserver(()=>{clear();resetDepth();});
 observer.observe(root,{attributes:true,attributeFilter:['data-theme','data-arcade-paused']});
 motion.addEventListener?.('change',()=>{clear();resetDepth();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();resetDepth();}});
 document.addEventListener('click',event=>{
  const theme=root.dataset.theme;
  if(!isSeason(theme)||motion.matches||root.dataset.arcadePaused==='true'||event.detail===0||event.button!==0)return;
  if(active.size>=4)remove(active.values().next().value);
  const burst=document.createElement('span');
  burst.className='season-click';burst.dataset.kind=theme;burst.setAttribute('aria-hidden','true');
  burst.style.left=event.clientX+'px';burst.style.top=event.clientY+'px';
  const count=theme==='winter-fest'?7:6, offset=Math.random();
  for(let i=0;i<count;i++){
   const item=document.createElement('i'), angle=(i/count+offset)*Math.PI*2, range=30+Math.random()*47;
   item.style.setProperty('--dx',Math.round(Math.cos(angle)*range)+'px');
   item.style.setProperty('--dy',Math.round(Math.sin(angle)*range+7)+'px');
   item.style.setProperty('--spin',Math.round((Math.random()-.5)*240)+'deg');
   item.style.setProperty('--size',Math.round((theme==='winter-fest'?9:17)+Math.random()*12)+'px');
   item.style.setProperty('--time',Math.round(360+Math.random()*240)+'ms');
   burst.append(item);
  }
  active.add(burst);document.body.append(burst);
  burst.timer=setTimeout(()=>remove(burst),650);
 },{passive:true});
})();
