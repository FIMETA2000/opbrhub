
const HEAD='OPBR Display';
const INK='#f8fbff';
const L=(ru,en)=>globalThis.OPBRLang?.english?en:ru;
export function tierPosterLayout(ranked){
 const occupied=Math.max(0,...ranked.map(g=>g.length));
 const columns=Math.max(7,Math.min(12,occupied));
 const pad=30,rankWidth=154,tile=86,gutter=9,lanePad=11, gap=9, header=154,footer=50;
 const width=pad*2+rankWidth+2*lanePad+columns*(tile+gutter)-gutter;
 const heights=ranked.map(g=>g.length?Math.ceil(g.length/columns)*(tile+gutter)-gutter+lanePad*2:62);
 const height=header+heights.reduce((a,b)=>a+b,0)+Math.max(0,ranked.length-1)*gap+footer;
 const scale=height>2700?1:1.5;
 return {columns,pad,rankWidth,tile,gutter,lanePad,gap,header,footer,width,heights,height,scale};
}
function tone(hex,other='#68e1d6'){return /^#[0-9a-f]{6}$/i.test(hex||'')?hex:other;}
function alpha(c,opacity){
 const hex=tone(c).slice(1);
 return 'rgba('+[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+opacity+')';
}
function fill(ctx,color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function poly(ctx,points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();}
function panel(ctx,x,y,w,h,cut=8){poly(ctx,[[x,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h],[x+cut,y+h],[x,y+h-cut]]);}
function font(size,display=false){return display?size+'px "'+HEAD+'", "Arial Black", system-ui, sans-serif':'700 '+size+'px system-ui, sans-serif';}
function text(ctx,value,x,y,{size=15,display=false,color=INK,align='left',max}={}){
 ctx.fillStyle=color;ctx.font=font(size,display);ctx.textAlign=align;ctx.textBaseline='middle';
 if(max)ctx.fillText(value,x,y,max);else ctx.fillText(value,x,y);
}
function drawContain(ctx,image,x,y,w,h){
 if(!image?.naturalWidth||!image.naturalHeight)return;
 const ratio=Math.min(w/image.naturalWidth,h/image.naturalHeight),ww=image.naturalWidth*ratio,hh=image.naturalHeight*ratio;
 ctx.drawImage(image,x+(w-ww)/2,y+(h-hh)/2,ww,hh);
}
function compass(ctx,x,y,r,color){
 ctx.save();ctx.translate(x,y);ctx.rotate(-Math.PI/12);
 ctx.strokeStyle=alpha(color,.34);ctx.lineWidth=1;
 for(const rr of [r*.56,r*.77,r]){
  ctx.beginPath();ctx.arc(0,0,rr,0,Math.PI*2);ctx.stroke();
 }
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a)*r*.82,Math.sin(a)*r*.82);
  ctx.lineTo(Math.cos(a)*r*.98,Math.sin(a)*r*.98);ctx.stroke();
 }
 ctx.fillStyle=alpha(color,.22);
 for(let i=0;i<4;i++){
  ctx.rotate(Math.PI/2);
  poly(ctx,[[0,-r*.92],[r*.12,-r*.14],[0,r*.03],[-r*.12,-r*.14]]);ctx.fill();
 }
 ctx.restore();
}
function background(ctx,w,h,theme,art){
 const bg=tone(theme.bg,'#0c1829'),accent=tone(theme.accent),light=tone(theme.secondary,'#8aaaff');
 const base=ctx.createLinearGradient(0,h, w,0);base.addColorStop(0,'#0a0e18');base.addColorStop(.56,bg);base.addColorStop(1,alpha(light,1));
 fill(ctx,base,0,0,w,h);fill(ctx,'rgba(7,10,18,.78)',0,0,w,h);
 const bloom=ctx.createRadialGradient(w*.78,100,15,w*.78,100,w*.64);
 bloom.addColorStop(0,alpha(accent,.27));bloom.addColorStop(.4,alpha(light,.14));bloom.addColorStop(1,alpha(light,0));fill(ctx,bloom,0,0,w,h);
 ctx.save();ctx.lineWidth=1;
 for(let i=-h;i<w+h;i+=114){ctx.strokeStyle=alpha(i%3?accent:light,.12);ctx.beginPath();ctx.moveTo(i,h);ctx.lineTo(i+h*.53,0);ctx.stroke();}
 for(let y=18;y<Math.min(h,620);y+=12)for(let x=Math.round(w*.55);x<w-12;x+=12){
  ctx.fillStyle=alpha(accent,(1-y/Math.min(h,620))*.18);
  ctx.beginPath();ctx.arc(x,y,1,0,Math.PI*2);ctx.fill();
 }
 compass(ctx,w*.81,158,151,accent);
 if(art){
  const aSize=Math.round(Math.min(700,w*.63)), x=w-aSize*.91, y=-aSize*.105;
  const layer=ctx.canvas.ownerDocument.createElement('canvas');
  layer.width=layer.height=aSize;
  const ink=layer.getContext('2d');
  drawContain(ink,art,0,0,aSize,aSize);
  ink.globalCompositeOperation='destination-in';
  const side=ink.createLinearGradient(0,0,aSize,0);
  side.addColorStop(0,'#0000');side.addColorStop(.36,'#000a');side.addColorStop(.62,'#000');
  fill(ink,side,0,0,aSize,aSize);
  const bottom=ink.createLinearGradient(0,0,0,aSize);
  bottom.addColorStop(0,'#000');bottom.addColorStop(.45,'#000');bottom.addColorStop(1,'#0000');
  fill(ink,bottom,0,0,aSize,aSize);
  ctx.save();ctx.globalAlpha=.26;ctx.drawImage(layer,x,y);ctx.restore();
 }
 ctx.restore();
 ctx.strokeStyle=alpha(accent,.33);ctx.lineWidth=1;
 ctx.strokeRect(11.5,11.5,w-23,h-23);
 fill(ctx,accent,12,12,70,3);fill(ctx,light,w-82,h-15,70,3);
}
function rankLabel(ctx,label,x,y,w,h,color,count){
 const rank=String(label||'');
 const n=Array.from(rank).length;
 const size=n<=3?37:n<=9?24:18;
 text(ctx,rank,x+15,y+h/2-(count?9:0),{size,display:true,color,max:w-24});
 if(count)text(ctx,String(count).padStart(2,'0')+L('  В РАНГЕ','  IN TIER'),x+16,y+h/2+23,{size:10,color:alpha(color,.79),max:w-24});
}
export function renderTierPoster(canvas,{plan,ranked,icons,featured,theme,role,display}){
 const g=tierPosterLayout(ranked), {width:w,height:h,scale,pad,rankWidth,tile,gutter,lanePad,gap,header,columns,heights}=g;
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas is unavailable.');
 ctx.scale(scale,scale);ctx.imageSmoothingQuality='high';
 const accent=tone(theme.accent),secondary=tone(theme.secondary,'#84aaff');
 background(ctx,w,h,theme,featured);
 text(ctx,'OPBRBASE  /  ONE PIECE BOUNTY RUSH',pad,39,{size:13,color:accent,max:w-80});
 text(ctx,L('Мой тир-лист','My tier list'),pad,83,{size:49,display:true,max:w*.64});
 const total=ranked.reduce((a,g)=>a+g.length,0);
 text(ctx,String(role||L('Все классы','All classes')).toUpperCase()+L('   /   В СПИСКЕ: ','   /   RANKED: ')+total,pad+2,124,{size:13,color:'#d2dbea'});
 const divider=ctx.createLinearGradient(pad,0,w-pad,0);divider.addColorStop(0,accent);divider.addColorStop(.44,alpha(secondary,.65));divider.addColorStop(1,alpha(accent,.11));
 fill(ctx,divider,pad,140,w-pad*2,2);
 let y=header;
 ranked.forEach((group,i)=>{
  const row=plan[i],color=tone(row.tone),laneH=heights[i],laneW=w-pad*2;
  panel(ctx,pad,y,laneW,laneH,9);
  ctx.fillStyle='rgba(12,18,29,.81)';ctx.fill();ctx.strokeStyle=alpha(color,.37);ctx.lineWidth=1;ctx.stroke();
  const left=ctx.createLinearGradient(pad,0,pad+rankWidth,0);
  left.addColorStop(0,alpha(color,.24));left.addColorStop(1,alpha(color,.065));
  ctx.save();ctx.clip();
  fill(ctx,left,pad,y,rankWidth,laneH);fill(ctx,color,pad,y,4,laneH);
  fill(ctx,alpha(color,.35),pad+rankWidth-1,y,1,laneH);
  fill(ctx,alpha(color,.62),pad+7,y,rankWidth-7,2);
  rankLabel(ctx,row.label,pad,y,rankWidth,laneH,color,group.length);
  if(!group.length)text(ctx,'—',pad+rankWidth+17,y+laneH/2,{size:18,color:'#8493ac'});
  group.forEach((c,j)=>{
   const x=pad+rankWidth+lanePad+(j%columns)*(tile+gutter),t=y+lanePad+Math.floor(j/columns)*(tile+gutter),img=icons.get(c.id);
   panel(ctx,x,t,tile,tile,6);
   const gradient=ctx.createLinearGradient(x,t+tile,x+tile,t);
   gradient.addColorStop(0,'#101927');gradient.addColorStop(1,alpha(color,.24));ctx.fillStyle=gradient;ctx.fill();
   ctx.save();ctx.clip();
   if(img)drawContain(ctx,img,x+2,t+2,tile-4,tile-4);
   else text(ctx,display(c),x+tile/2,t+tile/2,{size:11,align:'center',max:tile-12});
   ctx.restore();
   panel(ctx,x,t,tile,tile,6);ctx.strokeStyle=alpha(color,.67);ctx.lineWidth=1;ctx.stroke();
   fill(ctx,color,x+4,t+tile-3,17,2);
  });
  ctx.restore(); y+=laneH+gap;
 });
 fill(ctx,alpha(secondary,.32),pad,h-33,w-pad*2,1);
 text(ctx,'OPBRBASE',pad,h-20,{size:10,display:true,color:accent});
 text(ctx,'ONE PIECE BOUNTY RUSH',w-pad,h-20,{size:10,color:'#b7c4dc',align:'right'});
 return g;
}
