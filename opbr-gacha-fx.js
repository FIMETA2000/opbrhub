(()=>{
'use strict';
const palette={
 common:{rgb:[155,196,221],alt:[220,232,245],count:32,rings:1,power:.52},
 rare:{rgb:[54,172,255],alt:[159,243,255],count:60,rings:2,power:.7},
 epic:{rgb:[168,78,255],alt:[244,158,255],count:94,rings:3,power:.85},
 legendary:{rgb:[255,170,48],alt:[255,237,158],count:125,rings:4,power:1},
 arcane:{rgb:[55,232,226],alt:[250,82,126],count:160,rings:5,power:1.18}
};
const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},rgba=(c,a)=>'rgba('+c.join(',')+','+clamp(a)+')';
let audio=null,output=null,soundOn=true;const key='opbr.gacha.sound.v1';try{soundOn=localStorage.getItem(key)!=='off'}catch{}
function soundEnabled(){return soundOn}
function setSound(value){soundOn=!!value;try{localStorage.setItem(key,soundOn?'on':'off')}catch{}if(output&&audio)output.gain.setTargetAtTime(soundOn?.24:0,audio.currentTime,.04);return soundOn}
function unlock(){if(!soundOn)return;try{if(!audio){const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return;audio=new A();output=audio.createGain();output.gain.value=.24;const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-17;limiter.ratio.value=5;output.connect(limiter);limiter.connect(audio.destination)}if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
function tone(freq,start,len,level,type='sine',endFreq=freq){
 if(!audio||!output||!soundOn)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,start);o.frequency.exponentialRampToValueAtTime(Math.max(25,endFreq),start+len);g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(level,start+.02);g.gain.exponentialRampToValueAtTime(.0001,start+len);o.connect(g);g.connect(output);o.start(start);o.stop(start+len+.02);o.onended=()=>g.disconnect()
}
function noise(start,len,level,from,to){if(!audio||!output||!soundOn)return;const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*len),audio.sampleRate),x=buffer.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();n.buffer=buffer;filter.type='bandpass';filter.Q.value=.65;filter.frequency.setValueAtTime(from,start);filter.frequency.exponentialRampToValueAtTime(to,start+len);g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(level,start+len*.22);g.gain.exponentialRampToValueAtTime(.0001,start+len);n.connect(filter);filter.connect(g);g.connect(output);n.start(start);n.stop(start+len+.01)}
function playCharge(rarity,duration){if(!audio||!soundOn)return;try{const rank=['common','rare','epic','legendary','arcane'].indexOf(rarity),now=audio.currentTime+.02,sec=duration/1000,charge=Math.max(.25,sec*.72);noise(now,charge,.12+rank*.035,180,2200+rank*420);tone(76,now,charge,.13,'sine',160+rank*22);for(let i=0;i<Math.min(5,rank+1);i++)tone([196,293.66,392,587.33,784][i],now+.10+i*charge*.12,charge*.35,.035,'triangle',220+i*115)}catch{}}
function playReveal(rarity){if(!audio||!soundOn)return;try{const rank=['common','rare','epic','legendary','arcane'].indexOf(rarity),now=audio.currentTime+.01;tone(110,now,.36+rank*.065,.18+rank*.025,'sine',44);noise(now,.34+rank*.12,.08+rank*.035,2400,650);const notes=rank===4?[261.63,392,523.25,659.25,783.99,1046.5]:rank===3?[293.66,440,587.33,739.99,880]:rank===2?[261.63,392,622.25,783.99]:rank===1?[392,587.33,783.99]:[523.25,783.99];for(let i=0;i<notes.length;i++){tone(notes[i],now+.025+i*.055,.45+rank*.1,.10/(1+i*.15),'sine');tone(notes[i]*2,now+.03+i*.055,.23+rank*.07,.023,'triangle')}}catch{}}
function run(canvas,rarity,duration){
 const ctx=canvas?.getContext('2d',{alpha:true});if(!ctx)return ()=>{};const p=palette[rarity]||palette.common,rank=['common','rare','epic','legendary','arcane'].indexOf(rarity),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let active=true,raf=0;const now=performance.now(),seed=()=>Math.random();const particles=Array.from({length:p.count},(_,i)=>({a:seed()*TAU,r:.2+seed()*.88,s:.5+seed()*1.9,d:seed()*.48,spin:(seed()-.5)*1.4,len:8+seed()*35,c:i%4===0?p.alt:p.rgb,kind:seed()<.22?'shard':'spark'}));
 function glow(x,y,r,c,a){const g=ctx.createRadialGradient(x,y,0,x,y,Math.max(.1,r));g.addColorStop(0,rgba(c,a));g.addColorStop(.22,rgba(c,a*.52));g.addColorStop(.65,rgba(c,a*.11));g.addColorStop(1,rgba(c,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
 function ring(cx,cy,r,rotation,color,a,width,segments=1){ctx.save();ctx.translate(cx,cy);ctx.rotate(rotation);ctx.strokeStyle=rgba(color,a);ctx.lineWidth=width;ctx.shadowColor=rgba(color,.7);ctx.shadowBlur=width*3;for(let j=0;j<segments;j++){const angle=j/segments*TAU;ctx.beginPath();ctx.arc(0,0,r,angle+.05,angle+TAU/segments*.72);ctx.stroke()}ctx.restore()}
 function draw(t){
  const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;const dpr=Math.min(1.5,devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);const cx=w*.5,cy=h*.48,span=Math.min(w,h),u=clamp(t),charge=smooth(u/.66),release=smooth((u-.61)/.37),peak=Math.exp(-Math.pow((u-.78)*8,2)),r=span*.19*(.68+.42*charge);
  ctx.globalCompositeOperation='source-over';const bg=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.65);bg.addColorStop(0,rgba(p.rgb,.04+.1*charge));bg.addColorStop(.45,'rgba(14,24,43,.42)');bg.addColorStop(1,'rgba(3,7,15,.93)');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.globalCompositeOperation='lighter';glow(cx,cy,span*.52,p.rgb,.08+.21*charge+.15*peak);glow(cx,cy,r*.85,p.alt,.13*charge+.55*peak);
  for(let j=0;j<p.rings;j++){const rr=r*(1+j*.23)+release*span*.075;ring(cx,cy,rr,u*(j%2?1:-1)*(1.5+j*.3)+j*.4,j%2?p.alt:p.rgb,.11+.27*charge,.8+charge*1.4,6+j*2);}
  ring(cx,cy,r*.97,u*2,p.alt,.20+.45*charge,1.4+charge*1.2,1);
  // Seals have etched tickmarks and angled diamonds that gather light instead of a spinning solid image.
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-u*.66);for(let j=0;j<40;j++){const ang=j/40*TAU,r1=r*1.27,r2=r*(j%5===0?1.39:1.33);ctx.strokeStyle=rgba(j%5?p.rgb:p.alt,.10+charge*(j%5?.32:.72));ctx.lineWidth=j%5?1:2;ctx.beginPath();ctx.moveTo(Math.cos(ang)*r1,Math.sin(ang)*r1);ctx.lineTo(Math.cos(ang)*r2,Math.sin(ang)*r2);ctx.stroke()}ctx.restore();
  // A high-rarity reveal has animated energy trails, not only a different tint.
  if(rank>=2){
   ctx.save();ctx.translate(cx,cy);ctx.globalCompositeOperation='lighter';const n=rank===4?6:rank===3?5:3;
   for(let k=0;k<n;k++){
    const color=k%2?p.alt:p.rgb,base=k/n*TAU+u*1.4*(k%2?-1:1),amp=(.25+.35*charge)*p.power;
    for(let layer=0;layer<3;layer++){
     ctx.beginPath();
     for(let j=0;j<=42;j++){let f=j/42,a=base+f*(.95+charge*1.4),rr=r*(1.6-1.1*f)+Math.sin(f*Math.PI)*span*.045+release*span*.13,x=Math.cos(a)*rr,y=Math.sin(a)*rr*.78;if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}
     ctx.lineWidth=(layer===0?13:layer===1?5:1.5)*(amp+.28);ctx.strokeStyle=rgba(layer===2?[240,255,255]:color,(layer===0?.10:layer===1?.36:.64)*charge*(1-release*.55));ctx.shadowColor=rgba(color,.85);ctx.shadowBlur=layer===0?18:layer===1?11:5;ctx.stroke()
    }
   }
   ctx.restore();
  }
  if(rank>=3){
   // Bright but short single bloom and cross-shaped sparks, no repeated flash.
   glow(cx,cy,span*.26,p.rgb,.18*charge+.39*peak);
   glow(cx,cy,span*.13,[243,255,255],.04*charge+.58*peak);
   for(let k=0;k<18;k++){let a=k*2.399+u*.28,rr=r*(.7+(k%5)*.18+release*1.5),px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr*.8,z=(2+k%4)*(charge+.3),opacity=(.1+.8*peak)*(1-release*.7);ctx.save();ctx.translate(px,py);ctx.rotate(a+u);ctx.fillStyle=rgba(k%2?p.alt:p.rgb,opacity);ctx.shadowColor=rgba(k%2?p.alt:p.rgb,.9);ctx.shadowBlur=6;ctx.beginPath();ctx.moveTo(0,-z*2);ctx.lineTo(z*.27,-z*.27);ctx.lineTo(z*1.5,0);ctx.lineTo(z*.27,z*.27);ctx.lineTo(0,z*2);ctx.lineTo(-z*.27,z*.27);ctx.lineTo(-z*1.5,0);ctx.lineTo(-z*.27,-z*.27);ctx.closePath();ctx.fill();ctx.restore()}
  }
  if(rank>=2){
   ctx.save();ctx.translate(cx,cy);for(let j=0;j<(rank===4?12:8);j++){let a=j*TAU/(rank===4?12:8)+u*.23;ctx.fillStyle=rgba(j%2?p.alt:p.rgb,(charge*.04+peak*.06)*p.power);ctx.beginPath();ctx.moveTo(Math.cos(a-.035)*r*.6,Math.sin(a-.035)*r*.6);ctx.lineTo(Math.cos(a+.06)*span*.94,Math.sin(a+.06)*span*.94);ctx.lineTo(Math.cos(a-.08)*span*.84,Math.sin(a-.08)*span*.84);ctx.fill()}ctx.restore()
  }
  for(const x of particles){const f=clamp((u-x.d)*1.8),ang=x.a+x.spin*u,dist=span*(x.r*(1-.62*charge)+release*(.27+x.r*.55)),px=cx+Math.cos(ang)*dist,py=cy+Math.sin(ang)*dist*.76,a=(.18+.72*f)*(1-.55*release)*(rank===0?.62:1);
   const tail= x.len*(.4+charge*1.3+release*.8);ctx.strokeStyle=rgba(x.c,a*.45);ctx.lineWidth=x.s*.6;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(ang)*tail,py+Math.sin(ang)*tail*.76);ctx.stroke();
   if(x.kind==='shard'&&rank>=2){ctx.save();ctx.translate(px,py);ctx.rotate(ang+u);ctx.fillStyle=rgba(x.c,a*.72);ctx.beginPath();ctx.moveTo(0,-x.s*2.2);ctx.lineTo(x.s*.7,0);ctx.lineTo(0,x.s*1.5);ctx.lineTo(-x.s*.6,0);ctx.closePath();ctx.fill();ctx.restore()}else{ctx.fillStyle=rgba(x.c,a);ctx.beginPath();ctx.arc(px,py,x.s*(.5+charge*.43),0,TAU);ctx.fill()}
  }
  if(u>.61){const shock=span*(.18+release*.53);ring(cx,cy,shock,0,p.alt,(1-release)*.78,2.2+rank*.5,1);ring(cx,cy,shock*.85,-u,p.rgb,(1-release)*.44,1.2+rank*.3,5)}
  if(rank===4&&u>.40&&u<.92){const frame=Math.floor(u*20),count=7;for(let i=0;i<count;i++){let a=(frame*2.399+i*TAU/count)%TAU,x=cx+Math.cos(a)*r*.83,y=cy+Math.sin(a)*r*.83;ctx.strokeStyle=rgba(i%2?p.alt:p.rgb,.45*charge);ctx.lineWidth=1.8;ctx.shadowColor=rgba(i%2?p.alt:p.rgb,.95);ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(x,y);for(let j=1;j<7;j++){const rr=r*(.83+j*.23),aa=a+Math.sin((j+1)*(i+frame+1)*.83)*.13;ctx.lineTo(cx+Math.cos(aa)*rr,cy+Math.sin(aa)*rr)}ctx.stroke()}ctx.shadowBlur=0}
  ctx.restore();glow(cx,cy,span*.36,p.alt,peak*.16*p.power);
 }
 function loop(ts){if(!active)return;const f=clamp((ts-now)/duration);draw(reduced?1:f);if(f<1&&!reduced)raf=requestAnimationFrame(loop)}
 draw(reduced?1:0);if(!reduced)raf=requestAnimationFrame(loop);return ()=>{active=false;cancelAnimationFrame(raf)}
}
function runCard(canvas,rarity,{chargeMs=0,duration=1000,compact=false}={}){
 const ctx=canvas?.getContext('2d',{alpha:true});if(!ctx||matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
 const p=rarity==='arcane'?{rgb:[243,28,52],alt:[255,106,105]}:palette[rarity]||palette.common,rank=['common','rare','epic','legendary','arcane'].indexOf(rarity),now=performance.now();let active=true,raf=0;
 // A stable seeded texture per pulse, never a violent whole-screen flash.
 let seed=Math.floor(Math.random()*4294967295)>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const count=(compact?[8,13,22,35,44]:[12,20,38,61,78])[Math.max(rank,0)];
 const motes=Array.from({length:count},(_,i)=>({a:random()*TAU,s:.4+random()*1.35,v:.55+random()*.85,delay:random()*.35,spin:(random()-.5)*1.5,kind:i%5===0?'star':i%4===0?'diamond':'spark',alt:i%3===0,drift:random()-.5}));
 const arcs=Array.from({length:rank===4?(compact?7:13):0},(_,i)=>({a:TAU*i/(compact?7:13)+(random()-.5)*.55,phase:random()*TAU,jitter:Array.from({length:12},()=>random()*2-1),branch:Array.from({length:6},()=>random()*2-1),teal:false}));
 function stroke(points,color,width,blur=0){if(points.length<2)return;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=blur;ctx.stroke();ctx.shadowBlur=0;}
 function star(x,y,size,col,alpha,rotation){ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=alpha;ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=6;ctx.beginPath();ctx.moveTo(0,-size*1.9);ctx.lineTo(size*.21,-size*.24);ctx.lineTo(size*1.55,0);ctx.lineTo(size*.21,size*.24);ctx.lineTo(0,size*1.9);ctx.lineTo(-size*.21,size*.24);ctx.lineTo(-size*1.55,0);ctx.lineTo(-size*.21,-size*.24);ctx.closePath();ctx.fill();ctx.restore();}
 function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
 function draw(ts){
  const rect=canvas.getBoundingClientRect(),slot=canvas.parentElement?.getBoundingClientRect();if(!rect.width||!rect.height||!slot)return;
  const w=rect.width,h=rect.height,cw=slot.width,ch=slot.height,px=(w-cw)/2,py=(h-ch)/2,cx=w/2,cy=h/2,dpr=Math.min(1.6,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const ms=Math.max(0,ts-now),pre=chargeMs?Math.min(1,ms/chargeMs):1,post=ms<chargeMs?0:clamp((ms-chargeMs)/Math.max(1,duration-chargeMs)),q=smooth(pre),fade=1-smooth(post),impact=Math.exp(-Math.pow((post-.14)*5.6,2)),boost=ms<chargeMs?.22+.78*q:Math.max(.15,fade),pulse=.78+.22*Math.sin(ms*.018);
  const edge=(a,extra=0)=>{const sx=Math.cos(a),sy=Math.sin(a),dist=Math.min((cw/2-2)/Math.max(.001,Math.abs(sx)),(ch/2-2)/Math.max(.001,Math.abs(sy)));return [cx+sx*(dist+extra),cy+sy*(dist+extra)]};
  // Luminous perimeter, not a solid colored veil.
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.shadowBlur=rank>=3?15:9;ctx.shadowColor=rgba(p.rgb,.9);ctx.strokeStyle=rgba(p.rgb,(.22+.37*q+.16*impact)*fade);ctx.lineWidth=rank>=3?2.1:1.35;rounded(px+2,py+2,cw-4,ch-4,8);ctx.stroke();ctx.shadowBlur=0;
  if(rank>=2){const g=ctx.createLinearGradient(px,py,px+cw,py+ch);g.addColorStop(0,rgba(p.rgb,.7*boost));g.addColorStop(.35,rgba(p.alt,.03));g.addColorStop(.67,rgba(p.rgb,.04));g.addColorStop(1,rgba(p.alt,.67*boost));ctx.strokeStyle=g;ctx.lineWidth=2.1;rounded(px+.5,py+.5,cw-1,ch-1,8);ctx.stroke();}
  ctx.restore();
  // Epic: two thin violet ribbons orbit opposite corners, then dissolve into embers.
  if(rank===2){ctx.save();ctx.globalCompositeOperation='lighter';for(let k=0;k<4;k++){const a=ms*.003*(k%2?-1:1)+k*TAU/4,pts=[];for(let j=0;j<=24;j++){let f=j/24,ang=a+(f-.5)*1.05;const [ex,ey]=edge(ang,3+Math.sin(f*Math.PI)*6+post*9);pts.push([ex,ey]);}stroke(pts,rgba(k%2?p.alt:p.rgb,.58*boost*Math.max(.25,Math.sin(Math.PI*q))),k%2?1.1:2,7);}ctx.restore();}
  // Legendary: elegant traveling golden specular band, white starbursts and falling gold filaments.
  if(rank===3){ctx.save();rounded(px+2,py+2,cw-4,ch-4,8);ctx.clip();ctx.globalCompositeOperation='lighter';const x=px-cw*.7+cw*2.4*(ms<chargeMs?.15+.42*q:.57+.43*post);const grad=ctx.createLinearGradient(x-28,py+ch,x+28,py);grad.addColorStop(0,'rgba(255,214,110,0)');grad.addColorStop(.45,rgba([255,187,59],.12*boost));grad.addColorStop(.5,rgba([255,247,196],.28*boost));grad.addColorStop(.55,rgba([255,187,59],.10*boost));grad.addColorStop(1,'rgba(255,214,110,0)');ctx.fillStyle=grad;ctx.fillRect(px,py,cw,ch);ctx.restore();
   ctx.save();ctx.globalCompositeOperation='lighter';for(let k=0;k<14;k++){const a=k*TAU/14+ms*.0011,[x,y]=edge(a,2+11*impact),sz=(2.5+(k%4)*1.0)*(q+.45+impact);star(x,y,sz,k%3?'#fff3c4':'#ffc453',(.18+.72*Math.pow(.5+.5*Math.sin(ms*.009+k*1.7),2))*fade,a*.3);if(impact>.15){const [ex,ey]=edge(a,10+impact*(10+k%4*3));stroke([[x,y],[ex,ey]],rgba([255,207,105],impact*.7*fade),1.1,6);}}ctx.restore();}
  // Arcane: crimson-edged black Haki bolts branch over the card edge; no cyan glow.
  if(rank===4){const strike=ms<chargeMs?(.38+.62*q)*pulse:Math.max(.08,fade)*(.6+.4*impact);
   for(let k=0;k<arcs.length;k++){
    const b=arcs[k],ang=b.a+.07*Math.sin(ms*.007+b.phase),[sx,sy]=edge(ang,-Math.min(cw,ch)*(.32+.10*Math.sin(b.phase))),[ex,ey]=edge(ang,15+post*21),dx=ex-sx,dy=ey-sy,len=Math.max(1,Math.hypot(dx,dy)),nx=-dy/len,ny=dx/len,pts=[];
    for(let j=0;j<=9;j++){const f=j/9,seg=j===0||j===9?0:b.jitter[j],wobble=seg*(.63+.37*Math.sin(ms*.014+b.phase+j*.9)),off=wobble*(7+q*13)*Math.sin(f*Math.PI);pts.push([sx+dx*f+nx*off,sy+dy*f+ny*off]);}
    const col=[253,25,45],hot=[255,104,106];
    // A crimson halo makes the inner near-black cut unmistakable against dark cards.
    stroke(pts,rgba(col,.34*strike),11,12);stroke(pts,rgba(col,.88*strike),5.5,6);stroke(pts,rgba([5,5,10],.96*strike),2.9,0);stroke(pts,rgba(hot,.3*strike),.7,1);
    for(let branch=0;branch<2;branch++){const o=pts[branch?6:4],turn=(branch?-1:1)*(0.75+Math.abs(b.branch[branch])*.5),ba=ang+turn,tip=16+q*19+post*10,child=[o];for(let j=1;j<=4;j++){let f=j/4,jag=b.branch[(j+branch)%6]*(3+q*5)*Math.sin(f*Math.PI);child.push([o[0]+Math.cos(ba)*tip*f-Math.sin(ba)*jag,o[1]+Math.sin(ba)*tip*f+Math.cos(ba)*jag]);}stroke(child,rgba(col,.5*strike),2.5,5);stroke(child,rgba([8,4,10],.83*strike),1.1,0);}
   }
   ctx.save();ctx.globalCompositeOperation='lighter';for(let k=0;k<6;k++){const a=k*TAU/6+ms*.002,[x,y]=edge(a,3+impact*9);star(x,y,2.5+impact*1.8,k%3?'#ff655f':'#ffc1a4',(.25+.4*q)*fade,a);}ctx.restore();
  }
  // Local motes emerge from the perimeter, not the center of the dialog.
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let j=0;j<motes.length;j++){const m=motes[j],f=clamp((post-m.delay)*1.55),a=m.a+(ms<chargeMs?m.spin*q*.18:m.spin*post*.35),[x0,y0]=edge(a,ms<chargeMs?3+(1-q)*6:2+f*(8+13*m.v)),x=x0+m.drift*post*5,y=y0+(rank===3?post*post*9:0),alpha=(ms<chargeMs?(.12+.5*q)*(.6+.4*Math.sin(ms*.013+j)):Math.max(0,1-f)*(.5+.35*impact))*fade,col=m.alt?p.alt:p.rgb,size=m.s*(rank>=3?1.45:1);
   if(m.kind==='star'&&rank>=2)star(x,y,size*1.7,rgba(col,1),alpha,ms*.001+j);
   else if(m.kind==='diamond'&&rank>=2){ctx.save();ctx.translate(x,y);ctx.rotate(a+ms*.002);ctx.fillStyle=rgba(col,alpha);ctx.shadowColor=rgba(col,.8);ctx.shadowBlur=4;ctx.beginPath();ctx.moveTo(0,-size*2);ctx.lineTo(size*.65,0);ctx.lineTo(0,size*2);ctx.lineTo(-size*.65,0);ctx.closePath();ctx.fill();ctx.restore();}
   else{ctx.lineWidth=size*.75;ctx.strokeStyle=rgba(col,alpha);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(a)*(2+f*6),y-Math.sin(a)*(2+f*6));ctx.stroke();}
  }ctx.restore();
 }
 function loop(ts){if(!active)return;draw(ts);if(ts-now<duration)raf=requestAnimationFrame(loop);else cleanup();}
 function cleanup(){if(!active)return;active=false;cancelAnimationFrame(raf);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.restore();}
 draw(now);raf=requestAnimationFrame(loop);return cleanup;
}
globalThis.OPBRGachaFX=Object.freeze({run,runCard,unlock,soundEnabled,setSound,playCharge,playReveal});
})();
