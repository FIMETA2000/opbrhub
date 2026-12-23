/* OPBRBase / Approved Gacha FX, portable browser-only renderer.
 * Epic + Legendary exact approved original; Arcane exact approved v2.
 * No assets, network, persistent state, site changes, entitlement, or reward decisions.
 * API: OPBRGachaPremiumFX.draw(canvas,{rarity,rect,time,stage,clear,pixelRatio,foil})
 * rect={x,y,width,height} in canvas CSS pixels (current transformed card bounds).
 * time seconds. stage idle|opening|revealed. opening uses 0–6s approved timeline;
 * revealed uses elapsed-after-reveal, added to 2.05s. No card replacement.
 * One overlay canvas per card or clear:false in shared overlay.
 */
(function(global){
'use strict';
let ctx=null,blurScale=1;
const T=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const themes=[{accent:'#a77cf2',light:'#e3cdff',rgb:'171,96,249'},{accent:'#f4bf58',light:'#fff0b8',rgb:'255,194,78'},{accent:'#ff4662',light:'#ffb2b9',rgb:'255,45,75'}];
const rarityMap={epic:0,legendary:1,arcane:2};
function grad(x,y,X,Y,a){let g=ctx.createLinearGradient(x,y,X,Y);a.forEach(([k,c])=>g.addColorStop(k,c));return g}
function path(p,close=false){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath()}
function poly(p,c,s,w=1){ctx.save();path(p,true);if(c){ctx.fillStyle=c;ctx.fill()}if(s){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke()}ctx.restore()}
function line(p,c,w,blur=0){ctx.save();ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowBlur=(blur)*blurScale;ctx.shadowColor=c;path(p);ctx.stroke();ctx.restore()}
function circle(x,y,r,c,s,w=1){ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,T);if(c){ctx.fillStyle=c;ctx.fill()}if(s){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke()}ctx.restore()}
function glow(x,y,r,col,alpha=1){ctx.save();ctx.globalAlpha=alpha;let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()}
function star(x,y,r,c,a=1){ctx.save();ctx.globalAlpha=clamp(a);poly([[x-r,y],[x-r*.15,y-r*.15],[x,y-r],[x+r*.15,y-r*.15],[x+r,y],[x+r*.15,y+r*.15],[x,y+r],[x-r*.15,y+r*.15]],c);ctx.restore()}
function bevel(x,y,w,h,c){c=Math.max(0,Math.min(c,w*.48,h*.48));return [[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]]}
function rng(seed){let z=seed>>>0;return()=>{z=(z*1664525+1013904223)>>>0;return z/4294967296}}
function fxRect(x,y,w,h,c,alpha,width=2,blur=12){ctx.save();ctx.globalAlpha=alpha;ctx.shadowColor=c;ctx.shadowBlur=(blur)*blurScale;path(bevel(x,y,w,h,15),true);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();ctx.restore()}
function perimeter(x,y,w,h,q){q=((q%1)+1)%1;let L=2*(w+h),d=q*L;if(d<w)return[x+d,y,0,-1];d-=w;if(d<h)return[x+w,y+d,1,0];d-=h;if(d<w)return[x+w-d,y+h,0,1];d-=w;return[x,y+h-d,-1,0]}
function taper(pts,ws,extra=0){
 let L=[],R=[];for(let i=0;i<pts.length;i++){let a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,u=Math.max(.3,ws[i]/2+extra),nx=-dy/d*u,ny=dx/d*u;L.push([pts[i][0]+nx,pts[i][1]+ny]);R.push([pts[i][0]-nx,pts[i][1]-ny])}return L.concat(R.reverse())
}
function fracture(start,end,depth,R,rough=.35){
 // Fractal midpoint displacement: a jagged conductive trajectory, held fixed for each discharge.
 let result=[start,end];
 for(let d=0;d<depth;d++){
  let next=[result[0]];for(let i=0;i<result.length-1;i++){let a=result[i],b=result[i+1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
   let f=.31+R()*.4,off=(R()*2-1)*len*(rough+.05*d),mx=a[0]+f*dx-dy/len*off,my=a[1]+f*dy+dx/len*off;
   next.push([mx,my],b)}result=next
 }return result
}
const events=(()=>{
 let R=rng(718245),rows=[];
 // Initial burst is broad and brief; later aftershocks grow sparse, never rubbery geometry.
 for(let i=0;i<34;i++){
  let start=i<12?1.99+R()*.135:i<24?2.15+R()*.35:2.43+R()*.58;
  let life=.037+R()*.072,q=R(),len=(i<12?55:28)+R()*(i<12?68:56),seed=Math.floor(R()*1e8),power=i<12?.85+R()*.15:i<24?.6+R()*.22:.25+R()*.28;
  rows.push({start,life,q,len,seed,power})
 }return rows
})();
function paintStrike(pts,baseWidth,amount,glowOnly){
 let ws=pts.map((p,i)=>Math.max(.15,baseWidth*Math.pow(1-i/(pts.length-1),.8)*(.7+.3*Math.cos(i*2.15))));
 ctx.save();ctx.globalAlpha=amount;
 ctx.shadowColor='#ff2439';ctx.shadowBlur=(glowOnly?11:9)*blurScale;poly(taper(pts,ws,glowOnly?3.7:1.8),glowOnly?'#c90928':'#ff2942');
 if(!glowOnly){ctx.shadowBlur=(0)*blurScale;poly(taper(pts,ws,.65),'#fb5360');poly(taper(pts,ws),'#08040a')}
 ctx.restore();
}
function lightning(x,y,w,h,time){
 for(let e of events){let dt=time-e.start;if(dt<0||dt>e.life+.07)continue;let lingering=dt>e.life,amp=e.power*(lingering?(1-(dt-e.life)/.07)*.32:1-smooth(e.life*.54,e.life,dt)*.28);
  let R=rng(e.seed),p=perimeter(x,y,w,h,e.q),nx=p[2],ny=p[3],tx=-ny,ty=nx,len=e.len;
  if(ny>0)len*=.57;if(ny<0)len*=.72;
  let side=(R()-.5)*1.16,end=[p[0]+nx*len+tx*len*side,p[1]+ny*len+ty*len*side];
  let points=fracture([p[0]-nx,p[1]-ny],end,3,R,.37);paintStrike(points,3.4+R()*2.8,amp,lingering);
  // natural irregular fork from a shared intermediate vertex, no disconnected slashes.
  let n=2+Math.floor(R()*4);let base=points[n],dir=R()>.5?1:-1,dist=len*(.32+R()*.30),branchEnd=[base[0]+nx*dist+tx*dir*dist*.8,base[1]+ny*dist+ty*dir*dist*.8];
  let branch=fracture(base,branchEnd,2,R,.44);paintStrike(branch,1.5+R()*1.1,amp*.95,lingering);
  if(R()>.42){let j=points[4],d2=dist*.55;paintStrike(fracture(j,[j[0]+nx*d2-tx*dir*d2*.55,j[1]+ny*d2-ty*dir*d2*.55],2,R,.35),1.4,amp*.77,lingering)}
 }
}
function redSparks(x,y,w,h,time){
 // Sparks are born on the revealed card and fly outward with drag/ballistic curvature.
 for(let i=0;i<126;i++){
  let R=rng(88271+i*7153),born=1.99+R()*.23,dt=time-born;if(dt<0)continue;let life=.35+R()*.69;if(dt>life)continue;
  let p=perimeter(x,y,w,h,R()),side=(R()-.5)*.95,v=95+R()*200,nx=p[2],ny=p[3],tx=-ny,ty=nx,dx=nx*v+tx*side*v,dy=ny*v+ty*side*v;
  if(ny>0)dy*=.45;
  let decay=1-Math.pow(dt/life,1.4),travel=(1-Math.exp(-2.15*dt))/2.15,px=p[0]+dx*travel,py=p[1]+dy*travel+28*dt*dt,tail=.012+R()*.018;
  ctx.save();ctx.globalAlpha=decay*(.55+R()*.45);line([[px-dx*tail,py-dy*tail],[px,py]],'#ff3948',1.1+R()*2.0,8);circle(px,py,.7+R()*.85,'#ff9b89');ctx.restore();
 }
}
function approvedEpicLegendary(k,x,y,w,h,time,level,impact){
 const a=themes[k],cx=x+w/2,cy=y+h/2;if(level<=.002)return;
 if(k===2){
  fxRect(x-1,y-1,w+2,h+2,'#fc2944',level*.88,5,22);fxRect(x,y,w,h,'#10050c',level*.94,2.8,0);
  lightning(x,y,w,h,time,level,impact);
 }else if(k===1){
  fxRect(x,y,w,h,'#f9c75b',level*.93,4,20);
  if(impact>.015){for(let j=0;j<25;j++){let R=rng(55893+j*233),p=perimeter(x,y,w,h,j/25),len=(20+R()*48)*impact;ctx.save();ctx.globalAlpha=impact*.6;poly([[p[0]-p[3]*2,p[1]+p[2]*2],[p[0]+p[2]*len,p[1]+p[3]*len],[p[0]+p[3]*2,p[1]-p[2]*2]],'#ffdf8f');ctx.restore()}}
  // genuine metal shine follows engraved frame, multiple glints light up in place
  for(let i=0;i<12;i++){let p=perimeter(x,y,w,h,i/12+.025),q=Math.pow(.5+.5*Math.sin(time*4.3+i*2.17),4)*level;glow(p[0],p[1],21+12*q,'#ffe5a6',q*.55);star(p[0],p[1],4+8*q,'#fff3c3',q)}
 }else{
  fxRect(x,y,w,h,'#9c65ed',level*.8,3,16);
  // continuous silver-violet electroplasma sheath; traveling brightness around one joined shape
  const pts=[];for(let i=0;i<=140;i++){let q=i/140,p=perimeter(x,y,w,h,q),v=5+3.2*Math.sin(q*T*7-time*5)+2*Math.cos(q*T*11+time*4);pts.push([p[0]+p[2]*v,p[1]+p[3]*v])}
  ctx.save();ctx.globalAlpha=level*.72;line(pts,'#9565ed',4.5,12);line(pts,'#d8bdff',1.4,5);ctx.restore();
  for(let j=0;j<4;j++){let p=perimeter(x,y,w,h,time*.29+j*.25),q=.6+.4*Math.sin(time*6+j);glow(p[0],p[1],18,'#bf91ff',q*level*.6)}

 }
 // Local outward energy particles; deterministic ballistic drift from around card, not a global screen flash.
 let N=k===2?48:k===1?46:28;
 for(let i=0;i<N;i++){let R=rng(98723+i*18239+k*37),p=perimeter(x,y,w,h,R()),v=12+R()*46,s=1+R()*2.8,phase=(time*(.82+R()*.5)+R())%1;
  let alpha=Math.pow(Math.sin(phase*Math.PI),2)*level*.75,dx=p[2]*v*phase,dy=p[3]*v*phase-8*phase*phase;
  if(impact>0){dx*=1+impact*.75;dy*=1+impact*.75;alpha=Math.min(1,alpha+impact*.28)}
  let px=p[0]+dx,py=p[1]+dy;
  if(k===1){star(px,py,s+impact*1.5,'#ffe0a0',alpha)}else{ctx.save();ctx.globalAlpha=alpha;poly([[px,py-s],[px+s*.8,py],[px,py+s],[px-s*.8,py]],a.light);ctx.restore();}
 }
}
function approvedArcane(k,x,y,w,h,time,level,impact){
 const a=themes[k],cx=x+w/2,cy=y+h/2;if(level<=.002&&k!==2)return;
 if(k===2){
  // Saturated red aura on unopened card from the first frame, hugs the card through its flip.
  const closed=1-smooth(1.84,2.03,time),cool=1-smooth(2.32,4.7,time),hot=.78*closed+.18*(1-closed)+.66*cool*(1-closed);
  let f=.87+.13*Math.sin(time*6);
  fxRect(x-1,y-1,w+2,h+2,'#d1052b',hot*.93,15,34);
  fxRect(x-2,y-2,w+4,h+4,'#ff193b',hot*.94,8,23);
  fxRect(x-1,y-1,w+2,h+2,'#ff4b61',hot*f,2.8,12);
  if(time>=1.99){lightning(x,y,w,h,time);redSparks(x,y,w,h,time)}
  return;
 }else if(k===1){
  fxRect(x,y,w,h,'#f9c75b',level*.93,4,20);
  if(impact>.015){for(let j=0;j<25;j++){let R=rng(55893+j*233),p=perimeter(x,y,w,h,j/25),len=(20+R()*48)*impact;ctx.save();ctx.globalAlpha=impact*.6;poly([[p[0]-p[3]*2,p[1]+p[2]*2],[p[0]+p[2]*len,p[1]+p[3]*len],[p[0]+p[3]*2,p[1]-p[2]*2]],'#ffdf8f');ctx.restore()}}
  // genuine metal shine follows engraved frame, multiple glints light up in place
  for(let i=0;i<12;i++){let p=perimeter(x,y,w,h,i/12+.025),q=Math.pow(.5+.5*Math.sin(time*4.3+i*2.17),4)*level;glow(p[0],p[1],21+12*q,'#ffe5a6',q*.55);star(p[0],p[1],4+8*q,'#fff3c3',q)}
 }else{
  fxRect(x,y,w,h,'#9c65ed',level*.8,3,16);
  // continuous silver-violet electroplasma sheath; traveling brightness around one joined shape
  const pts=[];for(let i=0;i<=140;i++){let q=i/140,p=perimeter(x,y,w,h,q),v=5+3.2*Math.sin(q*T*7-time*5)+2*Math.cos(q*T*11+time*4);pts.push([p[0]+p[2]*v,p[1]+p[3]*v])}
  ctx.save();ctx.globalAlpha=level*.72;line(pts,'#9565ed',4.5,12);line(pts,'#d8bdff',1.4,5);ctx.restore();
  for(let j=0;j<4;j++){let p=perimeter(x,y,w,h,time*.29+j*.25),q=.6+.4*Math.sin(time*6+j);glow(p[0],p[1],18,'#bf91ff',q*level*.6)}

 }
 // Local outward energy particles; deterministic ballistic drift from around card, not a global screen flash.
 let N=k===2?48:k===1?46:28;
 for(let i=0;i<N;i++){let R=rng(98723+i*18239+k*37),p=perimeter(x,y,w,h,R()),v=12+R()*46,s=1+R()*2.8,phase=(time*(.82+R()*.5)+R())%1;
  let alpha=Math.pow(Math.sin(phase*Math.PI),2)*level*.75,dx=p[2]*v*phase,dy=p[3]*v*phase-8*phase*phase;
  if(impact>0){dx*=1+impact*.75;dy*=1+impact*.75;alpha=Math.min(1,alpha+impact*.28)}
  let px=p[0]+dx,py=p[1]+dy;
  if(k===1){star(px,py,s+impact*1.5,'#ffe0a0',alpha)}else{ctx.save();ctx.globalAlpha=alpha;poly([[px,py-s],[px+s*.8,py],[px,py+s],[px-s*.8,py]],a.light);ctx.restore();}
 }
}

function getRarity(rarity){return rarityMap[String(rarity||'').toLowerCase()]}
function timeline(time,stage='opening'){
 let t=Number.isFinite(Number(time))?Math.max(0,Number(time)):0;
 if(stage==='idle')return 0;
 if(stage==='revealed')return Math.min(6,2.05+t);
 return Math.min(6,t);
}
function state(rarity,time,stage='opening'){
 let kind=getRarity(rarity);const t=timeline(time,stage);
 let pre=smooth(.13,1.25,t),flip=smooth(1.25,2.05,t),post=smooth(2.05,2.22,t)*(1-smooth(2.45,4.65,t)),charge=pre*(1-smooth(1.9,2.15,t)),impact=smooth(1.97,2.08,t)*(1-smooth(2.13,2.58,t));
 let level=clamp(charge*.89+post*(kind===2?.83:kind===1?.77:.61)+impact*.8+(t>=1.65?.11:0));
 return {t,flip,faceUp:t>=1.65,charge,impact,post,level,scale:1+.038*charge+.045*impact-.02*Math.sin(flip*Math.PI),scaleX:Math.max(.035,Math.abs(Math.cos(flip*Math.PI))),shakeX:kind===2?8*Math.sin(t*81)*impact+2.1*Math.sin(t*57)*charge:0,shakeY:kind===2?4*Math.sin(t*103)*impact:0};
}
function clear(canvas){
 const c=canvas.getContext('2d');if(!c)return;c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);c.restore();
}
function normalizeRect(rect){
 if(!rect)return null;
 let x=Number(rect.x??rect.left??0),y=Number(rect.y??rect.top??0),w=Number(rect.width??rect.w),h=Number(rect.height??rect.h);
 if(![x,y,w,h].every(Number.isFinite)||h<1||w<.2)return null;
 return {x,y,w,h};
}
function metallicFoil(x,y,w,h,t,post){
 // Approved Legendary gold light passes over face, clipped to exact card shape.
 const p=(t-2.06)/2.4,dx=x-w*.35+p*w*1.9,gl=smooth(2.06,2.24,t)*(1-smooth(3.8,4.65,t));
 if(gl<=0)return;
 ctx.save();path(bevel(x,y,w,h,15),true);ctx.clip();
 let shine=ctx.createLinearGradient(dx-80,y,dx+90,y+h);
 shine.addColorStop(0,'rgba(255,210,116,0)');shine.addColorStop(.42,'rgba(255,239,174,.04)');shine.addColorStop(.5,'rgba(255,245,201,'+(.28*gl)+')');shine.addColorStop(.59,'rgba(255,206,95,.05)');shine.addColorStop(1,'rgba(255,200,90,0)');
 ctx.fillStyle=shine;ctx.fillRect(x,y,w,h);ctx.restore();
}
function draw(canvas,opts={}){
 if(!canvas||typeof canvas.getContext!=='function')return false;
 const kind=getRarity(opts.rarity),stage=opts.stage||'opening',s=state(opts.rarity,opts.time,stage),rect=normalizeRect(opts.rect);
 if(opts.clear!==false)clear(canvas);
 if(kind===undefined||!rect||stage==='idle'&&kind!==2)return false;
 ctx=canvas.getContext('2d');if(!ctx)return false;
 const cssW=canvas.clientWidth||canvas.width,cssH=canvas.clientHeight||canvas.height;
 const px=Number(opts.pixelRatio)||canvas.width/Math.max(1,cssW),py=Number(opts.pixelRatio)||canvas.height/Math.max(1,cssH);
 // Uniform geometry scale based on card height preserves exact approved 334×482 effects under flip.
 const z=rect.h/482,x=rect.x/z,y=rect.y/z,w=rect.w/z,h=482;
 if(![px,py,z].every(v=>Number.isFinite(v)&&v>0))return false;
 blurScale=Math.min(px,py)*z;
 ctx.save();
 try{
  ctx.setTransform(px*z,0,0,py*z,0,0);
  // Restrict all outside FX to frame exterior. This replicates preview painting before card face,
  // without modifying underlying DOM art or covering the card's title/reward.
  ctx.save();
  ctx.beginPath();ctx.rect(-2,-2,canvas.width/(px*z)+4,canvas.height/(py*z)+4);
  const inset=Math.min(1.2,w*.18,h*.18),inside=bevel(x+inset,y+inset,Math.max(.01,w-2*inset),h-2*inset,Math.min(14,w/3));
  inside.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.clip('evenodd');
  glow(x+w/2,y+h/2,Math.min(350,h*.68),themes[kind].accent,kind===2?(.12+s.level*.13):s.level*.16);
  if(kind===2)approvedArcane(kind,x,y,w,h,s.t,s.level,s.impact);
  else approvedEpicLegendary(kind,x,y,w,h,s.t,s.level,s.impact);
  // Legendary anchored glints remain after reveal as in approved demo.
  if(kind===1&&s.faceUp){let q=s.post;for(let i=0;i<5;i++){let p=perimeter(x,y,w,h,i*.21+.07);star(p[0],p[1],6+7*q,'#fff0c2',q*Math.pow(.5+.5*Math.sin(s.t*4+i*2),3))}}
  ctx.restore();
  if(kind===1&&s.faceUp&&opts.foil!==false)metallicFoil(x,y,w,h,s.t,s.post);
 }finally{ctx.restore();ctx=null;blurScale=1}
 return true;
}
global.OPBRGachaPremiumFX=Object.freeze({version:'approved-arcane-v2',duration:6,flipStart:1.25,flipEnd:2.05,burstStart:1.99,draw,clear,state,timeline});
})(globalThis);
