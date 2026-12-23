// Local OPBRBase interface glyphs; keep visible labels alongside decorative icons.
globalThis.OPBRIcons=(()=>{
 const glyphs={
  profile:'<circle cx="12" cy="8" r="3.2"/><path d="M5 21v-1.5a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5V21"/>',
  support:'<path d="M8 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8.5-5a2.5 2.5 0 1 1 0 5M2.5 19v-1a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v1m2-5h2a4 4 0 0 1 4 4v1"/>',
  shop:'<path d="M3 4h2l2.4 10.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.4-1l2-6.4H6"/><circle cx="9.5" cy="19" r="1"/><circle cx="17.5" cy="19" r="1"/>',
  achievements:'<path d="M8 3h8v6a4 4 0 0 1-8 0V3Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-5 3h10m-8-3h6v3"/>',
  minigames:'<path d="M7.4 7h9.2a4 4 0 0 1 3.9 3.4l1 5.1a2.3 2.3 0 0 1-4 2l-2.4-2.4H8.9l-2.4 2.4a2.3 2.3 0 0 1-4-2l1-5.1A4 4 0 0 1 7.4 7Z"/><path d="M6.5 11.5h4m-2-2v4m7.4-1.9h.1m2.7 1.7h.1"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12m0-12C9 9 6 7 6 5c0-2 4-2 6 3Zm0 0c3 1 6-1 6-3 0-2-4-2-6 3Z"/>',
  glossary:'<path d="M12 7c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1Zm0 0v13"/>',
 "pin":"<path d=\"m8 8 8-4 4 4-4 8-1 3-4-4-6 6-2-2 6-6-4-4 3-1Z\"/>",
 "up":"<path d=\"m5 15 7-7 7 7\"/>",
 "down":"<path d=\"m5 9 7 7 7-7\"/>",
 "home": "<path d=\"m3 11 9-8 9 8M6 10v10h12V10M10 20v-6h4v6\"/>",
 "catalog": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18m-12 0v11\"/>",
 "build": "<circle cx=\"12\" cy=\"15\" r=\"5\"/><path d=\"M8 11 4 3h5l3 6 3-6h5l-4 8\"/>",
 "tier": "<path d=\"M3 20h18M5 17v-5h3v5m2 0V8h3v9m2 0V4h4v13\"/>",
 "news": "<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2\"/><path d=\"M8 7h8m-8 4h8m-8 4h5\"/>",
 "updates": "<path d=\"M4 12a8 8 0 1 1 2 5m-2-5V6m0 6h6m2-4v5l3 2\"/>",
 "search": "<circle cx=\"10.5\" cy=\"10.5\" r=\"6\"/><path d=\"m15 15 5 5\"/>",
 "heart": "<path d=\"M20.5 5.8c-2.3-2.3-6-1.7-8.5 1-2.5-2.7-6.2-3.3-8.5-1-2.1 2.1-1.8 5.6.5 7.8l8 7.1 8-7.1c2.3-2.2 2.6-5.7.5-7.8Z\"/>",
 "filter": "<path d=\"M4 6h16M4 12h16M4 18h16\"/><path d=\"M8 4v4m8 2v4m-6 2v4\"/>",
 "skills": "<path d=\"m13 2-9 12h7l-1 8 10-12h-7l1-8Z\"/>",
 "traits": "<path d=\"m12 3 8 4v5c0 5-3 8-8 10-5-2-8-5-8-10V7l8-4Z\"/><path d=\"m8 12 3 3 5-6\"/>",
 "unit-media": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m10 9 5 3-5 3V9Z\"/>",
 "info": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6m0-10v1\"/>",
 "medals": "<circle cx=\"12\" cy=\"15\" r=\"5\"/><path d=\"M8 11 4 3h5l3 6 3-6h5l-4 8\"/>",
 "element": "<path d=\"m12 3 9 9-9 9-9-9 9-9Z\" fill=\"currentColor\" stroke=\"none\"/>",
 "save": "<path d=\"M5 3h12l4 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4l2-1Zm3 0v7h8V3M7 21v-6h10v6\"/>",
 "download": "<path d=\"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4\"/>",
 "link": "<path d=\"m10 8 3-3a4 4 0 0 1 6 6l-3 3m-2 2-3 3a4 4 0 0 1-6-6l3-3m0 6 8-8\"/>",
 "undo": "<path d=\"M4 11h10a5 5 0 0 1 0 10M4 11l5-5m-5 5 5 5\"/>",
 "trash": "<path d=\"M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13m-7 3v6m4-6v6\"/>",
 "external": "<path d=\"M13 4h7v7m0-7-9 9M10 5H5v14h14v-5\"/>",
 "calendar": "<rect x=\"4\" y=\"5\" width=\"16\" height=\"15\" rx=\"2\"/><path d=\"M8 3v4m8-4v4M4 10h16\"/>",
 "settings": "<path d=\"M4 7h16M4 12h16M4 17h16M8 5v4m7 1v4m-6 1v4\"/>",
 "chevron": "<path d=\"m8 5 7 7-7 7\"/>",
 "all": "<rect x=\"4\" y=\"4\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"14\" y=\"4\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"4\" y=\"14\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"6\" height=\"6\" rx=\"1\"/>"
};
 const roles=new Set(['Attacker','Defender','Runner']), elements=new Set(['Red','Blue','Green','Dark','Light']);
 const icon=key=>Object.hasOwn(glyphs,key)?'<svg class="site-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+glyphs[key]+'</svg>':'';
 const role=key=>roles.has(key)?'<img class="site-role-icon" src="assets/roles/'+key.toLowerCase()+'.webp" alt="" width="16" height="19">':'';
 const element=key=>elements.has(key)?'<span class="site-element-icon" data-element="'+key.toLowerCase()+'" aria-hidden="true">'+icon('element')+'</span>':'';
 const attributes=value=>{const bits=String(value||'').split('-').filter(k=>elements.has(k));return (bits[0]?' data-element="'+bits[0].toLowerCase()+'"':'')+(bits[1]?' data-element-alt="'+bits[1].toLowerCase()+'"':'');};
 return Object.freeze({icon,role,element,attributes});
})();
