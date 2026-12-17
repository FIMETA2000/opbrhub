export function rank(c){
 if(c.stars<4)return ['low','2–3★'];
 if(c.category==='Extreme')return ['ex','EX'];
 if(c.category.includes('Bounty Festival'))return ['bf','BF'];
 if(c.category.includes('Step Up'))return ['sp','SP'];
 return ['other',c.category==='Cola'?'Cola':c.category.includes('Free')?'Free':'4★'];
}
export function mainTag(c){
 return c.tags.find(t=>/Pirates|Navy$|Army|Family|Cipher Pol|Germa|Fleet|Giant Pirate Crew|Kozuki Clan|Celestial Dragons/.test(t))
 ||c.tags.find(t=>!t.endsWith('(s)')&&!['Power users','New World','East Blue','The Grand Line'].includes(t))
 ||c.tags.find(t=>!t.endsWith('(s)'))||'';
}
export const roleName=s=>s.split('-').map(k=>({Attacker:'Атакер',Defender:'Дефендер',Runner:'Раннер'})[k]||k).join(' / ');
