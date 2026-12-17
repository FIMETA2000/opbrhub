(() => {
 const mark = '<svg class="opbr-mark" viewBox="0 0 96 96" aria-hidden="true"><path d="M12 85 28 12" fill="none" stroke="var(--logo-secondary)" stroke-width="9" stroke-linecap="round"/><path d="M30 13c21-13 38 8 61 1l-9 38c-22 8-39-11-61 2Z" fill="var(--logo-primary)"/><path d="M24 58c21-10 39 9 60 1l-2 8c-21 8-39-11-60-1z" fill="var(--logo-secondary)"/><path d="M43 20h15c8 0 12 4 11 10 0 3-2 5-5 7 3 1 4 4 3 7-1 5-5 7-12 6l-18-3zm5 6-1 6 9 2c4 1 6-3 5-4-1-2-5-3-13-4zm-2 12-1 5 10 2c4 1 5-3 3-4-2-1-8-2-12-3z" fill="var(--logo-dark)"/></svg>';
 function applyBrand(){
  const brand=document.querySelector('.brand');
  const old=brand?.querySelector('b');
  if(old)old.outerHTML=mark.replace('opbr-mark','opbr-mark brand-mark');
  const art=document.querySelector('main>.hero .art');
  if(art)art.outerHTML='<div class="hero-logo" aria-label="Логотип OPBRBase"><div class="hero-logo-symbol">'+mark+'</div><div class="hero-logo-word">OPBR<span>Base</span></div></div>';
 }
 const baseRender=render;
 render=function(){baseRender();applyBrand();};
 applyBrand();
})();
