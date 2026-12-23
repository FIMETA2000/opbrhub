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
globalThis.OPBRGachaFX=Object.freeze({run,unlock,soundEnabled,setSound,playCharge,playReveal});
})();
