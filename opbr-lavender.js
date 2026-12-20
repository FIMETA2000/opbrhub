(() => {
 'use strict';
 const themes={lavender:{a:'#f9d5ff',b:'#8c67b0',base:'#49315d'}};
  function paint(k,side){
    const {a,b,base}=themes[k], p='tl'+side;
    let seed=16537+side*1111+k.length*61;
    const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const n=(lo,hi)=>Math.round(lo+r()*(hi-lo));
    const seq=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
    const circle=(x,y,r,fill,op=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" opacity="'+op+'"/>';
    const path=(d,fill,stroke='none',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
    const at=(x,y,s,v)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+v+'</g>';
    const fx=(c,v,t,d)=>'<g class="'+c+'" style="--t:'+t+'s;--d:-'+d+'s">'+v+'</g>';
    const snow=(x,y,s,col)=>at(x,y,s,'<g stroke="'+col+'" fill="none" stroke-width="1.35">'+seq(6,i=>'<path transform="rotate('+i*60+')" d="M0 0V-13M-4-8L0-4 4-8M-3-12L0-9 3-12"/>')+'</g>');
    const star=(x,y,s,c)=>at(x,y,s,path('M0 -9Q1 -1 9 0Q1 1 0 9Q-1 1 -9 0Q-1 -1 0 -9Z',c));
    const soft='url(#'+p+'soft)', metal='url(#'+p+'metal)';
    const defs='<defs><linearGradient id="'+p+'sky" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="'+base+'"/><stop offset=".66" stop-color="'+b+'"/><stop offset="1" stop-color="'+base+'"/></linearGradient><linearGradient id="'+p+'metal" x2="1" y2="1"><stop stop-color="'+a+'"/><stop offset=".58" stop-color="'+b+'"/><stop offset="1" stop-color="'+base+'"/></linearGradient><radialGradient id="'+p+'soft"><stop stop-color="'+a+'" stop-opacity=".62"/><stop offset="1" stop-color="'+a+'" stop-opacity="0"/></radialGradient><linearGradient id="'+p+'fade" x2="1" y2="0"><stop offset=".65" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient><mask id="'+p+'mask"><rect width="300" height="850" fill="url(#'+p+'fade)"/></mask><pattern id="'+p+'grain" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 1h1m3 3h1M2 6h1" stroke="'+a+'" opacity=".14" stroke-width=".55"/></pattern></defs>';
    const dust=seq(22,()=>{const x=n(7,267),y=n(0,795),s=n(1,3);return circle(x,y,s/2,a,.32);});
    let art='';

      const flower=(s,x,y)=>at(x,y,s,'<g>'+seq(5,i=>'<ellipse transform="rotate('+i*72+')" cx="0" cy="-8" rx="5.4" ry="8.3" fill="'+metal+'" stroke="#dfb1ea" stroke-width=".65"/>')+circle(0,0,2.15,'#f7d5b4')+'</g>');
      art=seq(8,i=>{const y=-12+i*120,flip=i%2;return at(flip?113:14,y,1,path('M0 -11C46 11 21 61 107 85Q131 108 195 125','none','#9f84bd',1.35)+seq(7,j=>{const x=9+j*24, py=8+j*15;return path('M'+x+' '+py+'q-18 -22 -30 -20q5 18 30 20Z','#9875af','#b18ec3',.55)+flower(n(6,13)/10,x+9,py-9);})+flower(1.35,71,62)+flower(1.12,120,92));})+
        seq(14,i=>fx('drift',i%3?snow(n(8,260),n(0,763),n(3,9)/10,'#fbe6ff'):at(n(8,260),n(0,720),.7,path('M-4 0Q3 -8 9 -5Q10 4 -4 0Z','#eac4f6')),n(12,23),i*2));
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 850" preserveAspectRatio="xMinYMid slice">'+defs+'<g mask="url(#'+p+'mask)"><rect width="300" height="850" fill="url(#'+p+'sky)"/>'+dust+art+'<rect width="300" height="850" fill="url(#'+p+'grain)"/></g></svg>';
  }
function mount(){
 const root=document.documentElement;
 function art(){
  return '<div class="lab-scene" aria-hidden="true">'+[0,1].map(i=>'<div class="lab-side">'+paint('lavender',i)+'</div>').join('')+'</div>';
 }
 globalThis.OPBRLavender=Object.freeze({art});
 let scene=null;
 const sync=()=>{
  if(root.dataset.theme!=='lavender-snow'){scene?.remove();scene=null;return;}
  if(!scene){const template=document.createElement('template');template.innerHTML=art();scene=template.content.firstElementChild;document.body.prepend(scene);}
  scene.classList.toggle('is-paused',document.hidden||root.dataset.arcadePaused==='true');
 };
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-theme','data-arcade-paused']});
 document.addEventListener('visibilitychange',sync);
 sync();
}
mount();
})();
