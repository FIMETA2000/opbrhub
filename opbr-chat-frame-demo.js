/* OPBRBase — Roger's Treasure locked, local preview only.
 * Artwork: approved chat-bubbles-premium-v3 gold renderer.
 * No network, storage, profile writes, entitlement or live-chat styling.
 * Global API: OPBRChatFrameDemo.mount(root); mount result has destroy(), setSample(), id.
 */
(function(global) {
'use strict';
const ID='roger-treasure', instances=new WeakMap();
const EN=global.OPBRLang?.english===true, NAME=EN?"Roger's Treasure":'Сокровище Роджера';
const SAMPLES=Object.freeze(EN?{short:'Finally reached SS! Thanks for the advice.',medium:'Anyone up for league today? I made a new medal set and want to test it.',long:'I tried a few different characters today.\nWho already pulled the new unit? Tell me which medal set you liked most.'}:{
 short:'Наконец-то взял SS. Спасибо за советы!',
 medium:'Кто сегодня в лигу? Собрал новый сет медалей, хочу его протестировать.',
 long:'Сегодня попробовал несколько разных персонажей.\nКто уже выбил новинку? Напишите, какой сет медалей вам больше всего понравился.'
});
function mount(root) {
 if(typeof root==='string')root=document.querySelector(root);
 if(!root || !root.appendChild)throw new TypeError('OPBRChatFrameDemo.mount: нужен DOM-элемент');
 const former=instances.get(root);if(former)former.destroy();
 const doc=root.ownerDocument, win=doc.defaultView||global;
 const box=doc.createElement('section');box.className='opbr-rcf';box.dataset.chatFrameDemo=ID;
 box.setAttribute('aria-label',EN?"Roger's Treasure — locked chat frame preview":'Сокровище Роджера — предпросмотр закрытой рамки чата');
 box.innerHTML='<header class="opbr-rcf__head"><div><h3>Сокровище Роджера</h3><span class="opbr-rcf__rarity">◆ Legendary</span></div><span class="opbr-rcf__locked" aria-label="Закрыто">🔒 Закрыто</span></header><p class="opbr-rcf__intro">Только предпросмотр. Рамка пока недоступна для установки.</p><div class="opbr-rcf__stage"><div class="opbr-rcf__meta"><span class="opbr-rcf__name">Вы</span><time>12:41</time></div><canvas class="opbr-rcf__canvas" role="img" aria-label="Предпросмотр сообщения"></canvas><p class="opbr-rcf__fallback" hidden></p></div><div class="opbr-rcf__samples" role="group" aria-label="Длина сообщения"><button type="button" data-sample="short" aria-pressed="true">Короткое</button><button type="button" data-sample="medium" aria-pressed="false">Среднее</button><button type="button" data-sample="long" aria-pressed="false">Длинное</button></div><label class="opbr-rcf__label">Свой текст<textarea rows="2" maxlength="240" placeholder="Напишите пример сообщения"></textarea></label><small class="opbr-rcf__hint">Изменения относятся только к этому предпросмотру.</small>';
 root.appendChild(box);
 if(EN){const labels=[['Сокровище Роджера',NAME],['Закрыто','Locked'],['Только предпросмотр. Рамка пока недоступна для установки.','Preview only. This frame is not available to equip yet.'],['>Вы<','>You<'],['Предпросмотр сообщения','Message preview'],['Длина сообщения','Message length'],['Короткое','Short'],['Среднее','Medium'],['Длинное','Long'],['Свой текст','Custom text'],['Напишите пример сообщения','Write a sample message'],['Изменения относятся только к этому предпросмотру.','Changes affect this preview only.']];for(const [ru,en] of labels)box.innerHTML=box.innerHTML.split(ru).join(en);}
 const canvas=box.querySelector('canvas'),stage=box.querySelector('.opbr-rcf__stage'),fallback=box.querySelector('.opbr-rcf__fallback'),textarea=box.querySelector('textarea'),buttons=[...box.querySelectorAll('[data-sample]')];
 let ctx=null;try{ctx=canvas.getContext('2d',{alpha:true})}catch(_){} const T=Math.PI*2;
function path(pts,close=false){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath()}
function line(pts,c,w=1,blur=0){ctx.save();ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor=c;ctx.shadowBlur=blur;path(pts);ctx.stroke();ctx.restore()}
function poly(pts,fill,stroke,w=1){ctx.save();path(pts,true);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}ctx.restore()}
function circle(x,y,r,fill,stroke,w=1){ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,T);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}ctx.restore()}
function grad(x,y,X,Y,stops){let g=ctx.createLinearGradient(x,y,X,Y);stops.forEach(([v,c])=>g.addColorStop(v,c));return g}
function star(x,y,r,c,alpha=1){ctx.save();ctx.globalAlpha=alpha;poly([[x-r,y],[x-r*.18,y-r*.18],[x,y-r],[x+r*.18,y-r*.18],[x+r,y],[x+r*.18,y+r*.18],[x,y+r],[x-r*.18,y+r*.18]],c);ctx.restore()}
function wrap(s,maxWidth,size){ctx.font='500 '+size+'px Arial';let lines=[];for(let para of s.split('\n')){let row='';for(let word of para.split(' ')){let q=row?row+' '+word:word;if(ctx.measureText(q).width>maxWidth&&row){lines.push(row);row=word}else row=q}lines.push(row)}return lines}
function glow(x,y,r,c,opacity=.4){ctx.save();ctx.globalAlpha=opacity;let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()}
function bevel(x,y,w,h,cut){return [[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h-cut],[x+w-cut,y+h],[x+cut,y+h],[x,y+h-cut],[x,y+cut]]}
function corners(x,y,w,h,sz,fn){for(let [xx,yy,sx,sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){ctx.save();ctx.translate(xx,yy);ctx.scale(sx,sy);fn(sz);ctx.restore()}}
function compass(cx,cy,r,t){circle(cx,cy,r,'#52351e','#d29b4e',2.6);circle(cx,cy,r-3,'#291f19','#f2d28c',1.4);circle(cx,cy,r-5,'#4d321d','#a8773d',.8);for(let k=0;k<12;k++){let a=k*T/12;line([[cx+Math.cos(a)*(r-6),cy+Math.sin(a)*(r-6)],[cx+Math.cos(a)*(r-8),cy+Math.sin(a)*(r-8)]],'#cfac65',.8)}
 ctx.save();ctx.translate(cx,cy);ctx.rotate(t+.65);poly([[0,-r+7],[4,0],[0,r-7],[-4,0]],'#e9bb59','#3d2719',.9);poly([[0,-r+7],[4,0],[0,0]],'#fff0ba');circle(0,0,2,'#4a2d1a','#f4d18f',1);ctx.restore()}
function gold(x,y,w,h,t){
 // Forged brass plaque, shadowed recess, filigree on actual metal; no floating adornment.
 const out=bevel(x-1,y-1,w+2,h+2,15);ctx.save();ctx.shadowColor='#c08d43';ctx.shadowBlur=8;poly(out,grad(x,y,x+w,y+h,[[0,'#f9dd94'],[.07,'#936438'],[.18,'#edc986'],[.42,'#89602d'],[.65,'#d6aa65'],[.83,'#876032'],[1,'#f5d38c']]),'#e5bb77',1.3);ctx.restore();
 poly(bevel(x+4,y+4,w-8,h-8,12),'#56391f','#8f6535',1.4);
 poly(bevel(x+8,y+8,w-16,h-16,9),grad(x,y,x+w,y+h,[[0,'#3b2d1c'],[.5,'#2d241b'],[1,'#211b17']]),'#1a130f',1.25);
 corners(x,y,w,h,30,sz=>{
  poly([[0,28],[0,15],[15,0],[42,0],[34,7],[19,7],[7,19],[7,36]],grad(0,0,34,33,[[0,'#f9df9b'],[.4,'#9c6938'],[.7,'#edbf73'],[1,'#7e522c']]),'#f0cc84',1.2);
  ctx.save();ctx.lineCap='round';ctx.strokeStyle='#744621';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(7,25);ctx.bezierCurveTo(19,20,12,6,30,6);ctx.bezierCurveTo(26,13,17,10,15,17);ctx.stroke();ctx.strokeStyle='#eec580';ctx.lineWidth=.7;ctx.translate(0,-.7);ctx.stroke();ctx.restore();circle(6,14,1.8,'#f8d78a','#795127',.7)
 });
 for(let i=0;i<Math.floor((w-100)/14);i++){let xx=x+50+i*14;poly([[xx,y+1.2],[xx+3.4,y+1.2],[xx+1.7,y+4.2],[xx-1.6,y+4.2]],'#8d5b2d','#f0c97e',.35);poly([[xx,y+h-4.2],[xx+3.4,y+h-4.2],[xx+1.7,y+h-1.2],[xx-1.6,y+h-1.2]],'#8d5b2d','#f0c97e',.35)}
 // Compass has a physical mounting collar on the upper-right corner.
 poly([[x+w-31,y],[x+w-19,y-9],[x+w-3,y-7],[x+w+6,y+7],[x+w-4,y+21],[x+w-17,y+17],[x+w-22,y+6]],'#8b5e30','#d6b06d',1);
 compass(x+w-9,y+3,15,t);
 // A foil-like gilded sheen, sweeping across the engraved metal, not a running dot.
 const inset=bevel(x+8,y+8,w-16,h-16,9);
 ctx.save();ctx.beginPath();out.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();inset.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.clip('evenodd');
 let cx=x+w*(.5+.62*Math.sin(t)),sw=95;
 let sheen=ctx.createLinearGradient(cx-sw,y-35,cx+sw,y+45);
 sheen.addColorStop(0,'rgba(255,194,80,0)');sheen.addColorStop(.30,'rgba(255,204,101,.13)');sheen.addColorStop(.44,'rgba(255,232,161,.60)');sheen.addColorStop(.50,'rgba(255,249,218,.94)');sheen.addColorStop(.57,'rgba(255,219,127,.57)');sheen.addColorStop(.74,'rgba(255,202,95,.10)');sheen.addColorStop(1,'rgba(255,190,75,0)');
 ctx.fillStyle=sheen;ctx.fillRect(x-5,y-10,w+10,h+30);
 let metalGlint=.22+.16*Math.sin(t*2);ctx.globalAlpha=metalGlint;ctx.fillStyle='#f2c873';ctx.fillRect(x,y,w,h);ctx.restore();
 // True six-point specular glints centered on the metal. Smoothly flare and decay in place.
 let anchors=[[x+20,y+2],[x+w*.28,y+2],[x+w*.68,y+h-2],[x+w-30,y+h-2],[x+w-12,y+2]];
 anchors.forEach(([px,py],k)=>{let q=Math.pow(.5+.5*Math.sin(t*2+k*1.7),6);if(q<.025)return;glow(px,py,13+6*q,'#ffe09d',.42*q);star(px,py,3+5*q,'#fff5cf',q);ctx.save();ctx.globalAlpha=q*.7;line([[px-2,py-2],[px+2,py+2]],'#fff4d8',.9);ctx.restore()});

}

 const reduced=win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
 
 let message=SAMPLES.short,selected='short',destroyed=false,visible=typeof win.IntersectionObserver==='undefined',started=0,raf=0,lastDraw=-Infinity,elapsed=1200,layout=null,io=null,ro=null;
 function drawOne(ms) {
  if(destroyed||!ctx||!layout)return;
  const l=layout;ctx.setTransform(l.dpr*l.scale,0,0,l.dpr*l.scale,0,0);ctx.clearRect(0,0,l.logicalW,l.logicalH);
  gold(l.x,l.y,l.bw,l.bh,(ms%6000)/6000*T);
  ctx.fillStyle='#f4f4f6';ctx.font='500 22px Arial, sans-serif';ctx.textBaseline='top';ctx.textAlign='left';
  l.lines.forEach((s,j)=>ctx.fillText(s,l.x+26,l.y+18+j*30));
 }
 // Wrap words and arbitrarily long strings without clipping the example or touching real messages.
 function wrapSafe(input,maxWidth) {
  ctx.font='500 22px Arial, sans-serif';let lines=[];
  input.split('\n').forEach(para=>{
   let row='';
   para.split(/\s+/).filter(Boolean).forEach(word=>{
    let p=row?row+' '+word:word;
    if(ctx.measureText(p).width<=maxWidth){row=p;return}
    if(row){lines.push(row);row=''}
    for(const ch of [...word]){let next=row+ch;if(row&&ctx.measureText(next).width>maxWidth){lines.push(row);row=ch}else row=next}
   });
   if(row||!para)lines.push(row);
  });
  return lines.length?lines:['…'];
 }
 function recalc() {
  if(destroyed)return;
  canvas.setAttribute('aria-label',NAME+'. '+message);
  fallback.textContent=message;
  if(!ctx){canvas.hidden=true;fallback.hidden=false;return}
  const cssW=Math.floor(stage.clientWidth);if(cssW<120){layout=null;stop();return}
  // Same renderer dimensions as the approved mockup, scaled to a normal chat font (16–18 px).
  const scale=cssW<420?.73:.82,dpr=Math.max(1,Math.min(win.devicePixelRatio||1,2));
  const logicalW=cssW/scale, margin=35, available=Math.max(100,logicalW-margin*2);
  let lines=wrapSafe(message,Math.max(55,available-58));
  ctx.font='500 22px Arial, sans-serif';
  let bw=Math.min(available,Math.max(122,...lines.map(s=>ctx.measureText(s).width+58))),bh=lines.length*30+38,logicalH=bh+58;
  layout={scale,dpr,logicalW,logicalH,lines,bw,bh,x:margin,y:27};
  const cssH=Math.ceil(logicalH*scale),w=Math.ceil(cssW*dpr),h=Math.ceil(cssH*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  canvas.style.height=cssH+'px';canvas.style.width='100%';
  drawOne(reduced.matches?1200:elapsed);sync();
 }
 function tick(now){
  raf=0;if(destroyed||!visible||doc.hidden||reduced.matches)return;
  if(!started)started=now;let dt=Math.min(100,Math.max(0,now-started));started=now;elapsed=(elapsed+dt)%6000;
  // Max 60 fps on high-refresh monitors; normal 60 Hz displays update each RAF.
  if(now-lastDraw>=15.4){drawOne(elapsed);lastDraw=now}
  raf=win.requestAnimationFrame(tick)
 }
 function stop(){if(raf)win.cancelAnimationFrame(raf);raf=0;started=0;lastDraw=-Infinity}
 function sync() {
  const canRun=!destroyed&&!!ctx&&!!layout&&visible&&!doc.hidden&&!reduced.matches;
  if(canRun&&!raf){started=0;raf=win.requestAnimationFrame(tick)}
  else if(!canRun){stop();if(!destroyed&&reduced.matches)drawOne(1200)}
 }
 function setSample(key){if(!Object.prototype.hasOwnProperty.call(SAMPLES,key))return false;selected=key;message=SAMPLES[key];textarea.value='';buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sample===key)));recalc();return true}
 function onInput(){selected='';message=textarea.value.trim()||SAMPLES.short;buttons.forEach(b=>b.setAttribute('aria-pressed','false'));recalc()}
 const listeners=[];
 for(const b of buttons){const cb=()=>setSample(b.dataset.sample);b.addEventListener('click',cb);listeners.push([b,'click',cb])}
 textarea.addEventListener('input',onInput);listeners.push([textarea,'input',onInput]);
 doc.addEventListener('visibilitychange',sync);listeners.push([doc,'visibilitychange',sync]);
 if(reduced.addEventListener)reduced.addEventListener('change',sync);else if(reduced.addListener)reduced.addListener(sync);
 if(win.ResizeObserver){ro=new win.ResizeObserver(recalc);ro.observe(stage)}else{win.addEventListener('resize',recalc);listeners.push([win,'resize',recalc])}
 if(win.IntersectionObserver){io=new win.IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync()},{threshold:0});io.observe(box)}
 function destroy(){
  if(destroyed)return;destroyed=true;stop();if(io)io.disconnect();if(ro)ro.disconnect();
  for(const [e,n,f] of listeners)e.removeEventListener(n,f);
  if(reduced.removeEventListener)reduced.removeEventListener('change',sync);else if(reduced.removeListener)reduced.removeListener(sync);
  if(box.parentNode===root)root.removeChild(box);
  if(instances.get(root)===api)instances.delete(root)
 }
 const api=Object.freeze({id:ID,locked:true,rarity:'Legendary',name:NAME,element:box,setSample,destroy});
 instances.set(root,api);recalc();return api;
}
global.OPBRChatFrameDemo=Object.freeze({id:ID,mount});
})(window);
