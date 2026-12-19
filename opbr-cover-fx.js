// Each layer is original, inert vector art; no external images, IDs, or timers.
(() => {
  'use strict';
  const pumpkin = '<path d="M22 13c-1-4 0-7 4-9l5 2-4 7" fill="#9ac96e" stroke="#382332" stroke-width="2"/><path d="M24 13C13 7 4 16 4 26c0 11 7 16 20 16s20-5 20-16C44 16 35 7 24 13Z" fill="#ed7626" stroke="#6b282f" stroke-width="2"/><path d="M15 14c-7 7-7 17 0 24m18-24c7 7 7 17 0 24" fill="none" stroke="#ffbb5b" stroke-width="2"/><path d="m12 24 8-5 1 9Zm24 0-8-5-1 9Zm-22 6 7 3 4-1 3 1 6-3c-1 10-17 10-20 0Z" fill="#452132"/>';
  const batWing = 'M24 25C19 12 9 13 3 9c2 5 4 10 1 17 5-2 8 0 9 3 4-2 8 1 10 4';
  const bat = '<path class="fx-wing fx-wing-a" d="'+batWing+'"/><path class="fx-wing fx-wing-b" transform="translate(48 0) scale(-1 1)" d="'+batWing+'"/><path d="m19 24 1-7 4 4 4-4 1 7c3 5 1 10-5 13-6-3-8-8-5-13Z"/><path d="m21 26 2 1m2 0 2-1" fill="none" stroke="#ead3fc" stroke-width="1.4"/>';
  const bauble = '<path d="M23 12V9a3 3 0 0 1 6 0v3" fill="none" stroke="#f9d58a" stroke-width="2"/><path d="M20 12h12v7H20z" fill="#f4cb76"/><circle cx="26" cy="30" r="13" stroke="var(--edge)" stroke-width="2" fill="var(--ink)"/><path d="M16 27a10 10 0 0 1 6-6m-5 10v1m-2 1c8 3 15 2 23-4" fill="none" stroke="#fff4dd" stroke-opacity=".7" stroke-width="1.8" stroke-linecap="round"/><path d="M30 40a12 12 0 0 0 8-10" fill="none" stroke="var(--edge)" stroke-width="2"/>';
  const sparkle = '<path d="M24 7c0 11 6 15 16 17-10 2-16 7-16 17-1-10-7-15-16-17C18 22 23 18 24 7Z" fill="#ffe2a1"/>';
  const svg = (inner, cls='', view='0 0 48 48', aspect='xMidYMid meet') => '<svg aria-hidden="true" class="'+cls+'" viewBox="'+view+'" preserveAspectRatio="'+aspect+'" xmlns="http://www.w3.org/2000/svg">'+inner+'</svg>';
  const sprite = (inner, cls, x, y, size, time, delay, color='') =>
    '<span class="fx-piece '+cls+'" style="--x:'+x+'%;--y:'+y+'%;--sz:'+size+';--dur:'+time+'s;--delay:-'+delay+'s;'+color+'">'+svg(inner)+'</span>';
  const set = (inner, cls, choices) => choices.map(choice => sprite(inner,cls,...choice)).join('');
  const layer = (kind, pos, inner) => '<div class="opbr-cover-fx fx-'+kind+' fx-'+pos+'" aria-hidden="true">'+inner+'</div>';
  const colors = ['--ink:#d95d69;--edge:#823c56','--ink:#69c7b9;--edge:#286772','--ink:#eba74f;--edge:#a45945','--ink:#a590e6;--edge:#665491'];

  const ornamentTop = '<path d="M23 12V9a3 3 0 0 1 6 0v3m-8 1h10v5H21z" fill="none" stroke="#ffe1a6" stroke-width="2"/>';
  const drop = ornamentTop+'<path d="M26 17c5 6 10 9 10 15 0 6-5 10-10 10S16 38 16 32c0-6 5-9 10-15Z" fill="var(--ink)" stroke="var(--edge)" stroke-width="2"/><path d="M26 20c-1 7-7 10-5 16m9-12c3 5 4 10 1 13" fill="none" stroke="#fff5e5" stroke-width="1.7" stroke-opacity=".65"/>';
  const bell = ornamentTop+'<path d="M21 17c-6 3-6 7-7 13l-4 4q16 7 32 0l-4-4c-1-6-1-10-7-13Z" fill="var(--ink)" stroke="var(--edge)" stroke-width="2"/><path d="M20 39q6 8 12 0m-16-7q10 4 20 0m-16-10-2 6" fill="none" stroke="#ffedb5" stroke-linecap="round" stroke-width="2.4"/>';
  const star = ornamentTop+'<path d="m26 17 4 8 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="var(--ink)" stroke="var(--edge)" stroke-width="2" stroke-linejoin="round"/><path d="m26 22 2 6 7 1-7 3-2 6-2-6-7-3 7-1Z" fill="#fff1ac" opacity=".68"/>';
  const candy = '<path d="M27 13V9a3 3 0 0 1 6 0v3" fill="none" stroke="#ffe1a6" stroke-width="2"/><path d="M36 23c0-13-18-13-18 0v17" fill="none" stroke="var(--edge)" stroke-width="9" stroke-linecap="round"/><path d="M36 23c0-13-18-13-18 0v17" fill="none" stroke="#fff4e8" stroke-width="6" stroke-linecap="round"/><path d="m33 17 3 1m-14-1 4 2m-10 6 5 3m-5 7 5 3" stroke="var(--ink)" stroke-width="2.7" stroke-linecap="round"/>';
  const hanging = (shape,x,h,size,color,i) => '<span class="fx-hanging'+(i%3===0?' fx-hanging-faint':'')+'" style="--x:'+x+'%;--hang:'+h+'%;--sz:'+size+';--dur:'+(4.5+(i%4)*.7)+'s;--delay:-'+(i*.57)+'s;'+colors[color]+'">'+svg(shape)+'</span>';
  const ornamentCanopy = [
    [bell,5,33,44,2],[star,13,18,38,2],[bauble,21,31,37,0],[drop,30,16,32,1],[candy,40,13,30,0],[bauble,49,9,27,3],
    [star,57,12,32,2],[drop,67,15,30,3],[bauble,75,21,39,1],[bell,85,15,35,2],[candy,91,27,38,0],[star,97,17,32,3]
  ].map((choice,i)=>hanging(...choice,i)).join('');
  const stars = set(sparkle,'fx-fall',[[6,14,20,11,2],[90,39,15,9,5],[72,68,13,13,1]]);
  const garland = svg('<path d="M-25 2c97 69 230 48 334-9M616-8C737 53 901 69 1025 7" fill="none" stroke="#93aa83" stroke-width="2"/>'+
    [[20,24],[64,37],[110,42],[164,38],[215,24],[730,33],[782,44],[835,47],[894,43],[950,31],[990,19]].map(([x,y],i) => '<g class="fx-light" style="--delay:-'+(i*.43)+'s" transform="translate('+x+' '+y+')"><path d="M-3 0h6v5h-6z" fill="#79877a"/><path d="M-3 5C-8 12-4 18 0 18s8-6 3-13Z" fill="'+['#f4b75f','#f4808b','#a5e5c7','#f1d885'][i%4]+'"/><path d="M-2 8v4" stroke="#ffffdb" stroke-width="1.3" stroke-linecap="round"/></g>').join(''),
    'fx-sky','0 0 1000 64','none');
  const hakiBack='<path class="fx-aura" d="M-20 115 92 67 65 106 210 71 190 98 311 61 287 95 430 65M1018 10 936 95 951 69 844 128 867 101 735 160M-12 243 105 214 60 247 234 209 207 232 313 192"/><path class="fx-crimson" d="M-20 115 92 67 65 106 210 71 190 98 311 61 287 95 430 65M1018 10 936 95 951 69 844 128 867 101 735 160M-12 243 105 214 60 247 234 209 207 232 313 192"/><path class="fx-branches" d="m164 82-20-26 63-17-25 3m95 59 36 12 47-13-11 14 48-14m452-4-58-8 12-16-49 17m-639 122 41-41 58-14"/>';
  const hakiFront='<g class="fx-charge"><path class="fx-shadow-bolt" d="m-9 258 102-25-24 26 104-22-20 26 125-22m728-28-109-22 25 28-118-16 21 22-93-4"/><path class="fx-peak" d="m-9 258 102-25-24 26 104-22-20 26 125-22m728-28-109-22 25 28-118-16 21 22-93-4"/></g><path class="fx-branches" d="m972 218-13 17-31 2 10 11-60 5m-718 4 8 12 53-5 18 11"/>';
  const waveBack='<path d="M-30 231c67-48 122-68 188-62 25 2 43 14 46 34-28-22-63-8-78 9 65-5 124 19 190 63H-30Zm721 34c94-25 114-81 179-130 53-39 111-39 164-32v172H691Z" fill="#146f9a"/><path d="M-25 228c50-33 119-66 176-57 27 4 43 15 50 28-39-21-59-6-76 8M831 182c58-69 119-85 190-79" fill="none" stroke="#6ad5ef" stroke-width="2.2"/>';
  const waveFront='<path d="M-30 224c70 21 119 26 219 35 57 5 113 11 177 27H-30Zm624 62c93-25 154-20 235-57 77-35 106-112 190-118v175Z" fill="#148cb4"/><path d="M-25 228c71 24 140 26 208 31 52 5 88 11 113 17m427-6c61-14 98-27 142-62 56-43 71-85 148-96" fill="none" stroke="#acedfc" stroke-width="3" stroke-linecap="round"/><path d="M-15 246c54 17 113 18 147 25m659-3c52-12 80-31 102-53 21-22 63-32 88-32m-144 73c20-7 32-15 49-27" fill="none" stroke="#79d7eb" stroke-width="1.6" stroke-linecap="round"/>';
  const shape=(inner,cls)=>svg(inner,cls,'0 0 1000 275','none');
  const effects=Object.freeze({
    'fx-halloween-pumpkins':['pumpkins',set(pumpkin,'fx-fall',[[8,19,39,12,2],[86,38,43,11,5],[25,73,28,13,9],[95,8,24,10,1]]),set(pumpkin,'fx-fall',[[5,63,54,10,4],[93,74,52,13,8]])],
    'fx-halloween-bats':['bats',set(bat,'fx-fly',[[9,19,42,14,1],[81,28,51,15,4],[96,46,33,12,4],[19,45,31,14,8]]),set(bat,'fx-fly',[[11,73,55,13,9],[89,70,61,12,8]])],
    'fx-new-year-garlands':['garlands',garland+stars,set(sparkle,'fx-fall',[[3,60,19,12,7],[97,72,19,14,3]])],
    'fx-new-year-ornaments':['ornaments',ornamentCanopy,sprite(bauble,'fx-fall',5,69,44,12,7,colors[0])+sprite(drop,'fx-fall',96,63,44,13,8,colors[1])],
    'fx-gem-red-haki':['haki',shape(hakiBack,'fx-storm'),shape(hakiFront,'fx-storm')],
    'fx-gem-blue-waves':['waves',shape(waveBack,'fx-surf'),shape(waveFront,'fx-surf')]
  });
  globalThis.OPBRCoverFX=Object.freeze({
    layers(id) {
      if (typeof id !== 'string' || !Object.hasOwn(effects,id)) return {back:'',front:''};
      const [kind,back,front]=effects[id];
      return {back:layer(kind,'back',back),front:layer(kind,'front',front)};
    }
  });
})();
