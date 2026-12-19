import fs from 'node:fs/promises';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const load=async(name,context)=>vm.runInContext(await fs.readFile(new URL('../'+name,import.meta.url),'utf8'),context,{filename:name});
const c=vm.createContext({});
for(const file of ['opbr-bot-identity.js','opbr-bot-fast.js','real-data.js','opbr-glossary.js','opbr-player-config.js'])await load(file,c);
const {name,id:card,avatar}=c.OPBRBotIdentity, {projectId,apiKey}=c.OPBRPlayerConfig;
const roster=vm.runInContext('REAL_OPBR.characters',c);
const glossary=c.OPBRGlossary,fast=c.OPBRBotFast;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const uidRx=/^[a-zA-Z0-9_-]{1,128}$/;
const sv=stringValue=>({stringValue}), iv=n=>({integerValue:String(n)});
const field=(doc,k)=>doc?.fields?.[k]?.stringValue||'';
const clock=fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'});
const filter=(key,value)=>({fieldFilter:{field:{fieldPath:key},op:'EQUAL',value:sv(value)}});
const norm=x=>String(x??'').toLowerCase().replace(/ё/g,'е').normalize('NFKC').replace(/[^\p{L}\p{N}%]+/gu,' ').trim();
export const identity=Object.freeze({name,card,avatar});
export function postId(key){
 let h=crypto.createHash('sha256').update('opbrbase/tanap-bot/v1/'+key).digest('hex');
 if(h.startsWith('ffffffff'))h='fffffffe'+h.slice(8);
 return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20,32)].join('-');
}
export const kyivDay=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const clips=text=>{const cs=Array.from(text);return cs.length<=277?text:cs.slice(0,274).join('').trimEnd()+'…';};
const tips=[
 'Совет по саппорту: уровень общего тега складывается из уровней персонажей с этим тегом. Пороги можно проверить в «Собрать саппорт». Это отдельно от общего процента саппорта.',
 'Противник постоянно выбивает тебя с флага? Отбрасывание (Knockback) и падение (Down) — разные эффекты. Ищи точный вид сопротивления в трейтах, а не просто «иммунитет».',
 'Перед тем как сохранить тир-лист, открой предпросмотр PNG. Так видно, что попало на картинку и как читаются ранги.',
 'Поищи персонажа в каталоге по имени и версии: разные Луччи или Луффи могут иметь совершенно разные роли, навыки и трейты.',
 'В конструкторе медалей можно проверить общий эффект трёх медалей. Похожие названия не гарантируют одинаковые теги или условия срабатывания.',
 'Задумал хороший состав саппорта? На странице нужного персонажа можно предложить свою подборку. Она появится публично только после одобрения.',
 'CD — время восстановления навыка. Если в трейте сказано «сокращает CD навыка 1», это не ускоряет навык 2.'
];
export function tipFor(day){const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);return tips[((n%tips.length)+tips.length)%tips.length];}
const botMention=/(?:^|[\s(])@(?:tanap(?:[\s_-]*bot)?|танапи)(?=$|[\s,:!?;.)])/iu;
const hints={
 help:'Могу объяснить термин, найти версию персонажа или подсказать, где на сайте нужный раздел. Примеры: «Подскажите, что такое Knockback?» или «Как собрать саппорт?». Можно также ответить на моё сообщение.',
 support:'Открой «Собрать саппорт». Выбери до 10 персонажей и их уровни: увидишь подтверждённые пороги и эффекты общих тегов. Общий процент саппорта калькулятор не считает.',
 proposal:'Открой карточку нужного персонажа → «Предложить саппорт». Собери 10 персонажей и отправь. Другие игроки увидят состав только после одобрения.',
 medals:'В «Медалях» можно собрать три медали и сверить бонусы. Описания и теги переключаются между RU и EN независимо от общего языка сайта.',
 tier:'В «Тир-листе» расставь персонажей по рангам. Перед скачиванием PNG можно открыть предпросмотр. Опубликованные сборки игроков находятся в «Тир-листах сообщества».',
 glossary:'Открой «Словарь» в верхнем меню. Он ищет по оригинальному названию, русскому переводу и сокращениям. Можешь написать в чат: «Подскажите, что такое Stagger?»',
 news:'Проверенные анонсы ищи в разделе «Новости». У меня нет доступа к свежим утечкам, и даты будущих обновлений я не угадываю.'
};
const catalog=roster.map(x=>({x,fields:[x.name,x.ru,x.version].map(norm)}));
const names=c=>c.ru||c.name;
const roles={Runner:'раннер',Attacker:'атакер',Defender:'защитник'};
const colors={Red:'красный',Blue:'синий',Green:'зелёный',Light:'светлый',Dark:'тёмный'};
const separate=x=>String(x||'').split('-').filter(Boolean);
const enumText=(v,dict)=>separate(v).map(x=>dict[x]||x).join(' / ');
function findCharacter(q){
 const words=q.split(' '), exact=catalog.filter(r=>r.fields.includes(q));
 return exact.length?exact:catalog.filter(r=>words.every(w=>r.fields.some(x=>x.includes(w))));
}
const nonmatch='Не нашёл точного ответа в базе. Уточни термин или версию персонажа. Можешь написать «помогите» или «подскажите».';
const helpWords=/(?:^| )(?:помогите|помоги|подскажите|подскажи|объясните|объясни|кто знает|нужна помощь|help me|please help)(?: |$)/;
const starter=/^(?:пожалуйста |пж )?(?:помогите|помоги|подскажите|подскажи|объясните|объясни|кто знает|нужна помощь|help me|please help)(?: |$)/;
const directQuestion=/^(?:что (?:такое|значит)|как (?:собрать|предложить|добавить|найти|скачать)|где (?:найти|посмотреть|открыть)|what is|how to (?:build|find))(?: |$)/;
const bareHelp=/^(?:(?:мне|нам|плиз|пж|пожалуйста|please|срочно)(?: |$))*$/;
const remaining=q=>q.replace(starter,'').replace(/^(?:(?:мне|нам|плиз|пж|пожалуйста|please) )+/,'').trim();
export function addressed(text,replyToBot=false){
 if(typeof text!=='string')return false;
 if(replyToBot||botMention.test(text))return true;
 const q=norm(text), help=helpWords.test(q), plain=directQuestion.test(q);
 if(/^(?:бот|помощь|команды|help)$/.test(q))return true;
 if(/^(?:tanap(?: bot)?|танапи)(?: |$)/.test(q))return true;
 if(!help&&!plain)return false;
 if(help&&starter.test(q)&&bareHelp.test(remaining(q)))return true;
 return answer(text)!==nonmatch;
}
export function answer(text){
 const q=remaining(norm(String(text||'').replace(botMention,' ')).replace(/^(?:tanap(?: bot)?|танапи)(?: |$)/,''));
 if(!q||bareHelp.test(q)||/^(помощь|help|что умеешь|команды|привет|бот)$/.test(q))return hints.help;
 if(/(?:утеч|следующ.{0,12}(?:обновлен|персонаж)|официальн|анонс|новост)/.test(q))return hints.news;
 if(/(?:саппорт|сапорт|support)/.test(q)){
  if(/(?:предлож|заявк|сво[йю]|одобрен)/.test(q))return hints.proposal;
  if(/(?:собра|конструктор|процент|как |бонус|тег|build|level|tag)/.test(q)||q==='саппорт'||q==='support')return hints.support;
 }
 if(/(?:медал|medal)/.test(q)&&/(?:как |собра|конструктор|где|фильтр|перевод|build)/.test(q))return hints.medals;
 if(/тир ?лист|tier ?list/.test(q))return hints.tier;
 if(/словар|glossary/.test(q))return hints.glossary;
 const lookup=q.replace(/^(?:что (?:такое|значит)|объясни|значение|what (?:is|does)) /,'').replace(/ (?:в опбр|в игре|mean)$/,'');
 const terms=glossary.search(lookup);
 const t=terms.find(r=>r.fields.includes(lookup));
 if(t)return clips(t.term+' — '+t.ru.toLowerCase()+'. '+t.detail);
 const who=q.replace(/^(?:(?:найди|покажи) )?(?:карточк[уа]|персонажа?|character|кто такой|кто такая) /,'').replace(/^(?:какой элемент у|какого цвета|какая роль у) /,'');
 const matches=findCharacter(who);
 if(matches.length===1){
  const x=matches[0].x;
  return clips(names(x)+' · '+x.version+'. Роль: '+enumText(x.role,roles)+'. Элемент: '+enumText(x.color,colors)+'. Карточка: opbrbase.web.app/#profile/'+x.id);
 }
 if(matches.length>1&&matches.length<=35&&(who!==q||q.length>3)){
  return clips('Нашёл несколько версий: '+matches.slice(0,3).map(r=>names(r.x)+' · '+r.x.version).join('; ')+'. Уточни версию, цвет или имя целиком.');
 }
 return nonmatch;
}
const headers=(token)=>({'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})});
async function body(url,{method='POST',token,data}={}){
 const r=await fetch(url,{method,headers:headers(token),body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(15000),redirect:'error'});
 let out;try{out=await r.json();}catch{}
 if(!r.ok){const code=out?.error?.status||'HTTP_'+r.status;throw Object.assign(Error('Firebase request failed: '+code),{status:r.status,code});}
 return out;
}
function endpoint(project=projectId){
 const fake=process.env.FIRESTORE_EMULATOR_HOST;
 if(fake&&(!project.startsWith('demo-')||!/^127\.0\.0\.1:\d+$/.test(fake)))throw Error('Use a loopback Firestore emulator with demo project');
 return (fake?'http://'+fake:'https://firestore.googleapis.com')+'/v1/projects/'+project+'/databases/(default)/documents';
}
function identityBase(project=projectId){
 const fake=process.env.FIREBASE_AUTH_EMULATOR_HOST;
 if(fake&&(!project.startsWith('demo-')||!/^127\.0\.0\.1:\d+$/.test(fake)))throw Error('Use a loopback Auth emulator with demo project');
 return fake?'http://'+fake+'/identitytoolkit.googleapis.com/v1/accounts:':'https://identitytoolkit.googleapis.com/v1/accounts:';
}
export async function refresh(refreshToken){
 if(typeof refreshToken!=='string'||!refreshToken.trim())throw Error('Set private OPBR_BOT_REFRESH_TOKEN');
 const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(apiKey),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:refreshToken}),signal:AbortSignal.timeout(15000),redirect:'error'});
 if(!r.ok)throw Error('Bot authentication failed (HTTP '+r.status+')');
 const v=await r.json();
 if(!v.id_token||!uidRx.test(v.user_id))throw Error('Invalid bot authentication response');
 return {token:v.id_token,uid:v.user_id};
}
export function client(session,project=projectId){
 if(!uidRx.test(session?.uid)||!session?.token)throw Error('Bot authentication missing');
 const db='projects/'+project+'/databases/(default)/documents', url=endpoint(project), token=session.token;
 const req=(p,opt={})=>body(url+p,{...opt,token});
 const get=async path=>{try{return await req(path,{method:'GET'});}catch(e){if(e.status===404)return null;throw e;}};
 const commit=writes=>req(':commit',{data:{writes}});
 const write=(p,fields,trans,pre)=>({update:{name:db+p,fields},...(trans?{updateTransforms:[clock(trans)]}:{}),...(pre?{currentDocument:pre}:{})});
 const query=async (collection,extra)=>{const q=await req(':runQuery',{data:{structuredQuery:{from:[{collectionId:collection}],...extra}}});return (Array.isArray(q)?q:[]).flatMap(x=>x.document?[x.document]:[]);};
 return {get,commit,write,query,req,uid:session.uid};
}
export async function verify(db){
 const profile=await db.get('/player_profiles/'+db.uid), setup=await db.get('/community_card_settings/'+db.uid);
 if(field(profile,'nickname')!==name||Number(profile.fields.avatarId?.integerValue)!==avatar||field(setup,'cardId')!==card)throw Error('Bot token does not match its enrolled account');
 const publicCard=await db.get('/community_cards/'+card);
 if(field(publicCard,'nick')!==name)throw Error('Bot public card must be provisioned');
}
function decode(doc){
 const id=doc.name.split('/').at(-1), at=doc.fields?.createdAt?.timestampValue;
 if(!uuid.test(id)||!Number.isFinite(Date.parse(at)))return null;
 return {id,at,nick:field(doc,'nick'),author:field(doc,'authorId'),reply:field(doc,'replyTo'),text:field(doc,'text')};
}
async function post(db,{id,text,reply}){
 const fields={nick:sv(name),text:sv(clips(text)),avatarId:iv(avatar),authorId:sv(card)};
 if(reply)fields.replyTo=sv(reply);
 try{await db.commit([db.write('/community_chat/'+id,fields,'createdAt',{exists:false}),db.write('/community_chat_rate/'+db.uid,{messageId:sv(id)},'lastAt')]);return true;}
 catch(e){
  if(e.status===409||e.status===412||e.code==='ALREADY_EXISTS'||e.code==='FAILED_PRECONDITION')return false;
  throw e;
 }
}
async function friends(db){
 const q=await db.query('community_friend_requests',{where:{compositeFilter:{op:'AND',filters:[filter('toUid',db.uid),filter('status','pending')]}},limit:12});
 let accepted=0;
 for(const d of q){
  const id=d.name.split('/').at(-1), from=field(d,'fromUid');
  if(!uidRx.test(from)||field(d,'toUid')!==db.uid||field(d,'toCard')!==card||id!==from+'_'+db.uid||!d.updateTime)continue;
  try{
   await db.commit([{...db.write('/community_friend_requests/'+id,{status:sv('accepted')},null,{updateTime:d.updateTime}),updateMask:{fieldPaths:['status']}}]);
   accepted++;
  }catch(e){if(process.env.FIRESTORE_EMULATOR_HOST||![403,404,409,412].includes(e.status))throw e;}
 }
 return accepted;
}
export async function tick(db, {now=new Date(), tips=true}={}){
 await verify(db);
 const accepted=await friends(db);
 const raw=await db.query('community_chat',{limit:30,orderBy:[{field:{fieldPath:'createdAt'},direction:'DESCENDING'}]});
 const rows=raw.map(decode).filter(Boolean), bots=rows.filter(r=>r.author===card&&r.nick===name), replies=new Set(bots.map(r=>r.reply));
 const today=kyivDay(now), daily=postId('tip:'+today);
 const candidates=rows.filter(row=>row.author&&row.author!==card&&now.getTime()-Date.parse(row.at)<=65*60000&&!replies.has(row.id)&&addressed(row.text,bots.some(b=>b.id===row.reply)));
 let candidate;
 for(const row of candidates.slice(0,6)){
  const fastId=fast.answer(row.text)?fast.replyId(row.id):'';
  const prior=fastId?await db.get('/community_chat/'+fastId):null;
  if(field(prior,'replyTo')===row.id&&field(prior,'authorId')===card)continue;
  candidate=row;break;
 }
 if(candidate){
  const sent=await post(db,{id:postId('reply:'+candidate.id),text:answer(candidate.text),reply:candidate.id});
  return {accepted,posted:sent?'reply':'none'};
 }
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',hour:'numeric',hourCycle:'h23'}).format(now));
 if(tips&&hour>=11&&hour<22&&!bots.some(r=>r.id===daily)){
  const sent=await post(db,{id:daily,text:tipFor(today)});return {accepted,posted:sent?'tip':'none'};
 }
 return {accepted,posted:'none'};
}
function isLocalDemo(project){return typeof project==='string'&&project.startsWith('demo-')&&!!process.env.FIRESTORE_EMULATOR_HOST&&!!process.env.FIREBASE_AUTH_EMULATOR_HOST;}
export async function register({email,password,create=false,project=projectId}={}){
 if(typeof email!=='string'||typeof password!=='string'||password.length<20)throw Error('Supply a dedicated email and a unique strong password (20+ characters)');
 if(project!==projectId&&!isLocalDemo(project))throw Error('Unsupported project');
 const sub=create?'signUp':'signInWithPassword';
 const v=await body(identityBase(project)+sub+'?key='+encodeURIComponent(isLocalDemo(project)?'demo-key':apiKey),{data:{email,password,returnSecureToken:true}});
 if(!uidRx.test(v.localId)||!v.idToken||!v.refreshToken)throw Error('Invalid account authentication response');
 return {uid:v.localId,token:v.idToken,refreshToken:v.refreshToken};
}
export async function seed(db){
 const profilePath='/player_profiles/'+db.uid, setupPath='/community_card_settings/'+db.uid;
 const p=await db.get(profilePath);
 if(!p){
  const s={nickname:sv(name),avatarId:iv(avatar),payload:sv(JSON.stringify({name,avatarId:avatar,cover:'navy',frame:'gold',background:'portrait',effect:'shine',characters:[178,0,0],medals:[0,0,0]}))};
  await db.commit([db.write(profilePath,s,null,{exists:false}),db.write('/player_nicknames/tanap bot',{uid:sv(db.uid)},null,{exists:false}),db.write('/player_nickname_changes/'+db.uid,{nick:sv(name)},'lastAt',{exists:false})]);
 }else if(field(p,'nickname')!==name)throw Error('Refusing to change the nickname of an existing account');
 const setup=await db.get(setupPath);
 if(!setup){
  const visual={cover:sv('navy'),frame:sv('gold'),background:sv('portrait'),effect:sv('shine'),characters:{arrayValue:{values:[178,0,0].map(iv)}},medals:{arrayValue:{values:[0,0,0].map(iv)}}};
  await db.commit([db.write(setupPath,{cardId:sv(card)},null,{exists:false}),db.write('/community_card_owners/'+card,{uid:sv(db.uid)},null,{exists:false}),db.write('/community_cards/'+card,{nick:sv(name),avatarId:iv(avatar),style:{mapValue:{fields:visual}}},null,{exists:false})]);
 }
 await verify(db);
}
async function main(){
 const args=new Set(process.argv.slice(2));
 if(args.has('--enroll')||args.has('--seed')){
  const file=process.env.OPBR_BOT_TOKEN_FILE;
  if(!file)throw Error('Set OPBR_BOT_TOKEN_FILE outside the repository; file must not exist');
  const s=await register({email:process.env.OPBR_BOT_EMAIL,password:process.env.OPBR_BOT_PASSWORD,create:args.has('--enroll')});
  await seed(client(s));
  await fs.writeFile(file,s.refreshToken,{encoding:'utf8',flag:'wx',mode:0o600});
  console.log('Bot profile verified; refresh token stored in the private file (not printed).');
  return;
 }
 const key=process.env.OPBR_BOT_REFRESH_TOKEN||(process.env.OPBR_BOT_TOKEN_FILE?await fs.readFile(process.env.OPBR_BOT_TOKEN_FILE,'utf8'):'');
 const s=await refresh(key.trim()), db=client(s);
 if(args.has('--verify')){await verify(db);console.log('TanaP BOT account verified; no writes.');return;}
 console.log(JSON.stringify(await tick(db,{tips:!args.has('--no-tip')})));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
