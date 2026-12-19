
(() => {
 'use strict';
 const root=document.documentElement, rest=matchMedia('(prefers-reduced-motion: reduce)');
 const themes=new Set(['copper','silver','gold','diamond']), bursts=[];
 const clear=()=>{for(const node of bursts.splice(0))node.remove()};
 rest.addEventListener('change',clear);
 new MutationObserver(clear).observe(root,{attributes:true,attributeFilter:['data-theme']});
 function spark(x,y,theme){
  if(!themes.has(theme)||rest.matches)return;
  while(bursts.length>=4)bursts.shift().remove();
  const node=document.createElement('span');
  node.className='material-burst';node.dataset.finish=theme;node.setAttribute('aria-hidden','true');
  node.style.left=x+'px';node.style.top=y+'px';
  const count=theme==='diamond'?9:theme==='gold'?8:6, phase=Math.random()*Math.PI;
  for(let i=0;i<count;i++){
   const part=document.createElement('i'), angle=phase+i*2*Math.PI/count, radius=13+(i*11%25)+(theme==='diamond'?5:0);
   part.style.setProperty('--spark-x',Math.cos(angle)*radius+'px');
   part.style.setProperty('--spark-y',Math.sin(angle)*radius+'px');
   part.style.setProperty('--spark-size',5+i*3%9+'px');
   part.style.setProperty('--spark-time',380+i*41%190+'ms');
   node.append(part);
  }
  bursts.push(node);document.body.append(node);
  setTimeout(()=>{const n=bursts.indexOf(node);if(n!==-1)bursts.splice(n,1);node.remove()},600);
 }
 document.addEventListener('click',event=>{
  if(rest.matches||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.defaultPrevented)return;
  const control=event.target instanceof Element&&event.target.closest('button,a[href],summary,[role="button"],input[type=button],input[type=submit],input[type=checkbox],input[type=radio]');
  if(event.detail===0&&!control)return;
  if(control?.closest(':disabled,[aria-disabled="true"],[inert]'))return;
  const next=control?.dataset.themeOption, theme=root.dataset.theme;
  if(!themes.has(next||theme))return;
  const box=event.detail===0?control.getBoundingClientRect():null;
  if(box&&(!box.width||!box.height))return;
  const x=box?box.left+box.width/2:event.clientX,y=box?box.top+box.height/2:event.clientY;
  if(next&&next!==theme)requestAnimationFrame(()=>{if(root.dataset.theme===next)spark(x,y,next)});
  else spark(x,y,theme);
 },{passive:true,capture:true});
})();
