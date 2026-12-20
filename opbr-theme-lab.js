
(() => {
  'use strict';
  const root=document.documentElement, key='style-demo';
  const themes={
    frost:{ru:'Ледяная вязь',en:'Frost Filigree',a:'#b5edff',b:'#3a739a',base:'#102b46'},
    pines:{ru:'Винтажная хвоя',en:'Vintage Pines',a:'#ffda98',b:'#66754c',base:'#283528'},
    night:{ru:'Синяя ночь',en:'Blue Night',a:'#d8eaff',b:'#4868b3',base:'#18294d'},
    lavender:{ru:'Лавандовый снег',en:'Lavender Snow',a:'#f9d5ff',b:'#8c67b0',base:'#49315d'}
  };
  const english=()=>root.lang==='en';
  const tr=(ru,en)=>english()?en:ru;
  const valid=k=>typeof k==='string'&&Object.hasOwn(themes,k);
  const launch=document.createElement('button');
  launch.type='button';launch.className='lab-launch';launch.dataset.noL10n='';
  const bar=document.createElement('section');bar.className='lab-bar';bar.hidden=true;bar.dataset.noL10n='';
  const label=document.createElement('strong');
  const choices=document.createElement('div');choices.className='lab-choices';choices.setAttribute('role','group');
  const exit=document.createElement('button');exit.type='button';exit.className='lab-exit';
  const scene=document.createElement('div');scene.className='lab-scene';scene.hidden=true;scene.setAttribute('aria-hidden','true');
  const header=document.querySelector('.review');
  if(!header)return;
  document.body.prepend(scene);
  header.after(launch,bar);bar.append(label,choices,exit);
  let current=null;
  const buttons=Object.fromEntries(Object.keys(themes).map(k=>{
    const el=document.createElement('button');el.type='button';el.addEventListener('click',()=>select(k,true));choices.append(el);return [k,el];
  }));
  const syncLanguage=()=>{
    label.textContent=tr('Тестовая витрина оформлений','Theme preview lab');
    launch.textContent=tr('4 анимированных оформления · предпросмотр','Preview 4 animated themes');
    exit.textContent=tr('Выйти из предпросмотра','Exit preview');
    choices.setAttribute('aria-label',tr('Выбрать оформление','Choose a theme'));
    for(const [k,btn] of Object.entries(buttons))btn.textContent=themes[k][english()?'en':'ru'];
  };
  function select(k,change,focus){
    if(!valid(k))k=null;
    if(change){
      const url=new URL(location.href);
      if(k)url.searchParams.set(key,k);else url.searchParams.delete(key);
      history.replaceState(history.state,'',url.pathname+url.search+url.hash);
    }
    if(current!==k){
      current=k;
      if(k){
        root.dataset.labTheme=k;
        scene.innerHTML=[0,1].map(i=>'<div class="lab-side">'+paint(k,i)+'</div>').join('');
      }else{
        delete root.dataset.labTheme;scene.replaceChildren();
      }
    }
    scene.hidden=!k;bar.hidden=!k;launch.hidden=!!k;
    for(const [id,button] of Object.entries(buttons))button.setAttribute('aria-pressed',String(id===k));
    if(focus)(k?buttons[k]:launch).focus();
  }
  launch.addEventListener('click',()=>select('frost',true,true));
  exit.addEventListener('click',()=>select(null,true,true));
  document.querySelector('.theme-menu')?.addEventListener('click',e=>{if(current&&e.target.closest('[data-theme-option]:not([disabled])'))select(null,true);});
  window.addEventListener('popstate',()=>select(new URLSearchParams(location.search).get(key),false));
  const pause=()=>{scene.classList.toggle('is-paused',document.hidden||root.dataset.arcadePaused==='true');};
  new MutationObserver(()=>{pause();syncLanguage();}).observe(root,{attributes:true,attributeFilter:['data-arcade-paused','lang']});
  document.addEventListener('visibilitychange',pause);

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
    if(k==='frost'){
      art='<g opacity=".63">'+seq(7,i=>{
        const x=8+i*31;return path('M'+x+' 0V850','none',i%2?a:'#e5f3ff',i%2?.85:3);
      })+'</g>'+seq(5,i=>{
        const y=63+i*166;
        return at(104,y,1,path('M0 -78Q41 -49 65 0Q40 52 0 78Q-39 50 -65 0Q-41 -48 0 -78Z',metal,'#adcde5',1)+path('M0 -63Q25 -44 52 0Q27 47 0 62Q-29 46 -52 0Q-26 -44 0 -63Z','#123353','#d2ecfa',.85)+snow(0,0,2.45,a)+seq(4,z=>star(z%2?31:-31,z<2?-11:11,.5,'#fff')));
      })+seq(8,i=>{
        const y=31+i*107;return at(209,y,.86,path('M0 -36 16 0 0 41 -16 0Z',metal,a,.7)+path('M0 -36V41M-16 0H16','none','#e6f8ff',.8));
      })+seq(13,i=>fx('shimmer',star(n(13,245),n(16,837),n(6,15)/10,'#ebfbff'),n(4,10),i));
    } else if(k==='pines'){
      const twig=(x,y,s,flip)=>at(x,y,s,'<g transform="scale('+flip+' 1)">'+path('M0 -12Q36 22 56 104','none','#c9a671',2)+seq(19,i=>{
        const px=4+i*2.8, py=i*i*.36-5, len=28-i*.6;
        return path('M'+(px-len)+' '+(py-16)+'Q'+(px-len/3)+' '+(py-5)+' '+px+' '+py+'Q'+(px+14)+' '+(py-2)+' '+(px+len*.8)+' '+(py-15),'none',i%3?'#91aa74':'#d0bb86',.85);
      })+'</g>');
      const cone=(x,y)=>at(x,y,.7,path('M0 -10C-25 0-26 30 0 62C25 42 24 1 0 -10Z','#4a3029','#c69c61',1.3)+seq(7,i=>path('M-15 '+(i*8)+'q14 12 30 0M-11 '+(i*8+2)+'q5 14 15 3','none',i%2?'#daba84':'#9d6d44',.9)));
      art=seq(5,i=>'<rect x="'+(5+i*50)+'" y="0" width="'+(i%2?22:11)+'" height="850" fill="'+(i%2?'#9d685b':'#c8ae72')+'" opacity=".28"/>')+seq(5,i=>{
        const y=45+i*183;
        return at(102,y,1,path('M0 -54C70 -36 78 35 0 82C-77 35-70-36 0-54Z','none','#ccad76',1)+path('M0 -44C57 -30 64 29 0 67C-63 29-56-30 0-44Z','none','#ad8c56',.85))+at(62,y-44,1,fx('sway',twig(0,0,1,1)+twig(86,4,.92,-1)+cone(48,35)+cone(66,46),10+i,3*i))+star(36,y+13,.65,a);
      })+seq(13,i=>fx('drift',circle(n(15,235),n(5,749),n(1,3),'#ffdc82'),n(14,25),i*3));
    } else if(k==='night'){
      art='<ellipse cx="106" cy="162" rx="118" ry="145" fill="'+soft+'"/>'+
        at(112,152,1,path('M26 -51C-10-77-62-51-61-7C-61 41-15 67 28 42C-8 45-36 14-31-15C-27-34-5-52 26-51Z',metal,'#e0ebff',1.25))+
        seq(19,i=>fx('shimmer',star(n(9,258),n(8,806),n(4,13)/10,i%3?a:'#fbe8c2'),n(4,13),i*2))+
        seq(7,i=>{const y=255+i*83;return path('M-25 '+y+'Q45 '+(y-100)+' 90 '+(y-22)+'T210 '+(y-53)+'T327 '+y+'V'+(y+102)+'H-25Z',i%2?'#101d3b':'#14274b','#436095',1.1);})+
        seq(5,i=>{const y=296+i*94;return fx('shimmer',path('M4 '+y+'Q60 '+(y-49)+' 99 '+(y-13)+'T196 '+(y-23),'none','#7faae0',1.8),n(7,13),i*2);});
    } else {
      const flower=(s,x,y)=>at(x,y,s,'<g>'+seq(5,i=>'<ellipse transform="rotate('+i*72+')" cx="0" cy="-8" rx="5.4" ry="8.3" fill="'+metal+'" stroke="#dfb1ea" stroke-width=".65"/>')+circle(0,0,2.15,'#f7d5b4')+'</g>');
      art=seq(8,i=>{const y=-12+i*120,flip=i%2;return at(flip?113:14,y,1,path('M0 -11C46 11 21 61 107 85Q131 108 195 125','none','#9f84bd',1.35)+seq(7,j=>{const x=9+j*24, py=8+j*15;return path('M'+x+' '+py+'q-18 -22 -30 -20q5 18 30 20Z','#9875af','#b18ec3',.55)+flower(n(6,13)/10,x+9,py-9);})+flower(1.35,71,62)+flower(1.12,120,92));})+
        seq(14,i=>fx('drift',i%3?snow(n(8,260),n(0,763),n(3,9)/10,'#fbe6ff'):at(n(8,260),n(0,720),.7,path('M-4 0Q3 -8 9 -5Q10 4 -4 0Z','#eac4f6')),n(12,23),i*2));
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 850" preserveAspectRatio="xMinYMid slice">'+defs+'<g mask="url(#'+p+'mask)"><rect width="300" height="850" fill="url(#'+p+'sky)"/>'+dust+art+'<rect width="300" height="850" fill="url(#'+p+'grain)"/></g></svg>';
  }
  syncLanguage();pause();select(new URLSearchParams(location.search).get(key),false);
})();
