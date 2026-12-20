import fs from 'node:fs/promises';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { makeCloudAnswer } from './tanap-ai.mjs';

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
const botAlias='(?:tanap(?:[ ._-]+bot)?|танап(?:и|пий)?(?:[ ._-]+бот)?|тана(?:[ ._-]+(?:пи|п))?(?:[ ._-]+бот)?)';
const botCall=new RegExp('(?<![\\p{L}\\p{N}_])@?'+botAlias+'(?![\\p{L}\\p{N}_])','giu');
const present='Я тут 🙂 О чём поговорим?';
const hints={
 help:'Могу объяснить термин, найти версию персонажа или подсказать, где на сайте нужный раздел. Примеры: «Что такое CRIT?» и «Кто наносит больше урона раннерам?».',
 support:'Открой «Собрать саппорт». Выбери до 10 персонажей и их уровни: увидишь подтверждённые пороги и эффекты общих тегов. Общий процент саппорта калькулятор не считает.',
 proposal:'Открой карточку нужного персонажа → «Предложить саппорт». Собери 10 персонажей и отправь. Другие игроки увидят состав только после одобрения.',
 medals:'В «Медалях» можно собрать три медали и сверить бонусы. Описания и теги переключаются между RU и EN независимо от общего языка сайта.',
 tier:'В «Тир-листе» расставь персонажей по рангам. Перед скачиванием PNG можно открыть предпросмотр. Опубликованные сборки игроков находятся в «Тир-листах сообщества».',
 glossary:'Открой «Словарь» в верхнем меню. Он ищет по оригинальному названию, русскому переводу и сокращениям.',
 gems:'Гемы на сайте начисляются за активность, ежедневный вход и подтверждённые сообщения об ошибках. В магазине открой «Как получить гемы». Это валюта OPBRBase, не алмазы игры.',
 tokens:'Ищи страницы персонажей со значком черепка. На них есть шанс найти токен; повторная попытка у того же персонажа доступна через три дня. Подробности в магазине: «Как получить токены».',
 news:'Проверенные анонсы ищи в разделе «Новости». У меня нет доступа к свежим утечкам, и даты будущих обновлений я не угадываю.'
};
const catalog=roster.map(x=>({x,fields:[x.name,x.ru,x.version].map(norm)}));
const names=c=>c.ru||c.name;
const roles={Runner:'раннер',Attacker:'атакер',Defender:'защитник'};
const colors={Red:'красный',Blue:'синий',Green:'зелёный',Light:'светлый',Dark:'тёмный'};
const separate=x=>String(x||'').split('-').filter(Boolean);
const enumText=(v,dict)=>separate(v).map(x=>dict[x]||x).join(' / ');
const hasWord=(text,word)=>(' '+text+' ').includes(' '+word+' ');
const aliases=new Map([['луччи',['лучи','луччи','lucci']],['луффи',['луффи','luffy']],['гунко',['гунко','gunko']],['долл',['долл','doll']],['нусдзюро',['нусджуро','нусдзюро','nusjuro']]]);
const canonical=w=>[...aliases].find(([,forms])=>forms.includes(w))?.[0]||w;
const colorQualifiers={темный:'Dark',темная:'Dark',черный:'Dark',черная:'Dark',dark:'Dark',black:'Dark',светлый:'Light',белый:'Light',light:'Light',white:'Light',красный:'Red',red:'Red',синий:'Blue',blue:'Blue',зеленый:'Green',green:'Green'};
function findCharacter(q){
 const words=q.split(' ').filter(Boolean);
 if(!words.length)return [];
 const exact=catalog.filter(r=>r.fields.includes(q));
 return exact.length?exact:catalog.filter(r=>words.every(v=>{
  const word=canonical(v), forms=aliases.get(word)||[word];
  if(Object.hasOwn(colorQualifiers,word))return separate(r.x.color).includes(colorQualifiers[word]);
  return r.fields.some(f=>forms.some(alias=>hasWord(f,alias)));
 }));
}
const nonmatch='Не нашёл точного ответа в базе. Уточни термин, персонажа или ситуацию в матче.';
const helpWords='помогите|помоги|подскажите|подскажи|объясните|объясни|підкажіть|підкажи|допоможи|допоможіть|поясни|кто знает|нужна помощь|help me|please help';
const starter=new RegExp('^(?:пожалуйста |будь ласка |пж )?(?:'+helpWords+')(?: |$)');
const bareHelp=/^(?:(?:мне|нам|мені|плиз|пж|пожалуйста|будь ласка|please|срочно)(?: |$))*$/;
const remaining=q=>q.replace(starter,'').replace(/^(?:(?:мне|нам|мені|плиз|пж|пожалуйста|будь ласка|please) )+/,'').trim();
const define=/^(?:что (?:такое|значит|означает)|що (?:таке|такое|значить|означає)|шо (?:такое|таке)|чо такое|значение|what (?:is|are|does)|define) /;
const followup=/^(?:(?:а|и|ну|а ну|так|то) )?(?:(?:где|де) (?:(?:же|там) )?(?:мой |мій )?ответ|де (?:моя )?відповідь|ответь|відповідай|what about (?:my question|that)|where is (?:my |the )?answer)(?: |$)/;
const termQuestion=/^(?:а )?(?:(?:это|он|она) )?(?:как долго (?:действует|длится)|сколько длится|(?:увеличивает|повышает) (?:свой )?урон|а урон|does it (?:increase|affect) damage|how long does it last)$/;
const followColor=/^(?:(?:а|и|і|а у него|а у нее|а в нього|а в неї|and|what is its) )?(?:какой элемент|какого цвета|какой цвет|какая роль|какой класс|якого кольору|what color|which role|color|role)(?: (?:у него|у нее|он|она|у них|у них в игре|в игре))?$/;
const addressingNoise=/^(?:(?:(?:ты|ти) )?(?:п[ие]д[оа]р(?:ок|ас)?|г[ао]ндон|дебил|тупой|тупишь|идиот|лох|дурак|урод|долбоеб|черт)|эй|слышь|слушай|ну|бля|блять|скажи|ответь|ответьте|подскажи|подскажите)(?: |$)/;
const unpack=text=>{
 const source=String(text??''), calls=[...source.matchAll(botCall)], invoked=calls.length>0;
 const clean=value=>norm(value.replace(botCall,' '));
 // Let the clause addressed to the bot win over earlier chatter. A name at
 // the end is also a valid address: “Что такое CRIT, Тана?”.
 const suffix=invoked?clean(source.slice(calls[0].index+calls[0][0].length)):'';
 const raw=suffix&&!/^(?:пожалуйста|пж|будь ласка)$/.test(suffix)?suffix:clean(source);
 let q=remaining(raw);
 if(invoked){
  let meaningful=q;
  for(let i=0;i<8;i++){
   const next=meaningful.replace(addressingNoise,'').trim();
   if(next===meaningful)break;
   meaningful=next;
  }
  // Pure taunts still get a neutral acknowledgement. A mixed message keeps
  // its actual question and never becomes the bare-name response.
  if(meaningful)q=remaining(meaningful);
 }
 return {raw,q,invoked};
};
const shortContinuation=/^(?:(?:а|и|і|ну|тогда|а тогда) )?(?:почему(?: (?:так|нет|да))?|чому(?: так)?|как именно|як саме|расскажи подробнее|поясни подробнее|а подробнее|детальніше|что дальше|що далі|и что это значит|на примере|например|можно пример|а как это работает|а про него|а про нее|про него|про нее|why(?: is that)?|tell me more|how so|for example)$/;
const confirms=/^(?:да(?: про ex)?|так|угу|ага|именно|yes|yep|точно|нет|ні|no)$/;
const continuesThought=/^(?:(?:и еще|ещ[её]|и кстати|а кстати|уточню|имею в виду|в смысле|я про|речь про|конкретно|добавлю|то есть|а именно|до речі|уточню|маю на увазі|i mean|also|to clarify|specifically)(?: |$)|(?:а|і|и) (?:как|почему|где|когда|сколько|зачем|як|чому|де|what|how|why|when|where)(?: |$))/;
const stripContinuation=q=>q.replace(/^(?:(?:и еще|еще|и кстати|а кстати|уточню|я про|речь про|конкретно|добавлю|то есть|а именно|до речі|also|to clarify|specifically) )/,'').replace(/^(?:а|і|и) (?=(?:как|почему|где|когда|сколько|зачем|як|чому|де|what|how|why|when|where)(?: |$))/,'');

const pleasantry=/^(?:спасибо|спс|дякую|ок|ага|ладно|понял|поняла|договорились|thanks|thank you|ok|okay)$/;
const language=q=>/^(?:what|how|who|which|where|is|does|can|define|should|help me|please help|and) /.test(q)?'en':/^(?:що|хто|як|де|якого|яка|чи|підкаж|допомож|поясни)/.test(q)?'uk':'ru';
const termAliases=new Map([['крит шанс','crit'],['шанс крита','crit'],['крит рейт','crit'],['critical rate','crit'],['critrate','crit'],['кріт','crit'],['crit rate','crit'],['пошатывание','stagger']]);
const exactTerm=x=>glossary.search(x).find(r=>r.fields.includes(x));
function oneEdit(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length===b.length){
  const misses=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])misses.push(i);
  return misses.length===1||(misses.length===2&&misses[1]===misses[0]+1&&a[misses[0]]===b[misses[1]]&&a[misses[1]]===b[misses[0]]);
 }
 if(a.length>b.length)[a,b]=[b,a];
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 return a.slice(i)===b.slice(i+1);
}
const termIndex=glossary.search('');
function termFor(q){
 const lookup=q.replace(define,'').replace(/ (?:в опбр|в игре|в грі|in opbr|in the game|mean)$/,'').trim();
 if(!lookup)return null;
 const exact=exactTerm(termAliases.get(lookup)||lookup);if(exact)return exact;
 if(!define.test(q)||lookup.length<5||lookup.length>26)return null;
 const near=termIndex.filter(r=>r.fields.some(f=>f.length>=5&&oneEdit(lookup,f)));
 return near.length===1?near[0]:null;
}
function paidLocation(q){
 if(/(?:гем|gems?)/.test(q)&&/(?:как|где|як|де|how|where|получ|начисл|дают|зароб)/.test(q))return hints.gems;
 if(/(?:токен|жетон|черепок|черепк|tokens?)/.test(q)&&/(?:как|где|як|де|how|where|получ|начисл|дают|найти|знайти)/.test(q))return hints.tokens;
 return '';
}
function characterQuestion(q){
 return q.replace(/^(?:(?:найди|покажи|знайди|show) )?(?:карточк[уа]|персонажа?|персонажка|character|кто такой|кто такая|хто такий|хто така|who is) /,'')
  .replace(/^(?:какой элемент у|какого цвета|какой цвет у|какая роль у|яка роль у|якого кольору|what color is|what role is|что за) /,'').trim();
}
function characterAnswer(who,{locale='ru',attribute=false}={}){
 const matches=findCharacter(who);
 if(matches.length===1){
  const x=matches[0].x,href='opbrbase.web.app/#profile/'+x.id;
  return locale==='en'?clips(x.name+' · '+x.version+'. Role: '+x.role+'. Element: '+x.color+'. Profile: '+href):
   clips(names(x)+' · '+x.version+'. Роль: '+enumText(x.role,roles)+'. Элемент: '+enumText(x.color,colors)+'. Карточка: '+href);
 }
 if(matches.length>1&&matches.length<=35&&who.length>2){
  if(attribute)return clips((locale==='en'?'Which version? ':'Уточни версию: ')+matches.slice(0,3).map(r=>names(r.x)+' · '+r.x.version+' ('+enumText(r.x.color,colors)+')').join('; ')+'.');
  return clips((locale==='en'?'Found multiple versions: ':'Нашёл несколько версий: ')+matches.slice(0,3).map(r=>names(r.x)+' · '+r.x.version).join('; ')+(locale==='en'?'. Which one?':'. Уточни версию, цвет или имя целиком.'));
 }
 return '';
}
function resolve(text,{context='',explicit=false}={}){
 const {raw,q:initialQ,invoked}=unpack(text), locale=language(raw), predecessor=unpack(context).q;
 const q=predecessor&&continuesThought.test(initialQ)?stripContinuation(initialQ):initialQ;
 const lang=(ru,uk,en)=>({ru,uk,en})[locale];
 if(invoked&&starter.test(raw)&&!q)return {text:hints.help,topic:''};
 if(invoked&&(!q||abuseOnly(q)||/^(?:эй|слушай|йо|привет|здрасте|алло|ты тут|ты здесь|ты жив|где ты|на связи|ти тут|ти тут є|де ти|are you there|hello|hey)$/.test(q)))
  return {text:lang(present,'Я тут 🙂 Про що поговоримо?','I’m here 🙂 What’s on your mind?'),topic:''};
 if((invoked||explicit)&&/^(?:(?:а|ну|привет|йо|слушай) )?(?:как дела(?: у тебя)?|як справи|how are you)$/.test(q))
  return {text:lang('На связи 🙂 А как у тебя? Сегодня играешь или просто заглянул в чат?','Я на зв’язку 🙂 А як у тебе? Сьогодні граєш чи просто зайшов у чат?','I’m here 🙂 How about you? Playing today or just stopping by?'),topic:''};
 if(invoked&&/^(?:кто такой|хто такий|who is|кто ты|хто ти|who are you)$/.test(q))return {text:hints.help,topic:''};
 if(invoked&&pleasantry.test(q)&&!confirms.test(q))return {text:lang('Пожалуйста 🙂','Будь ласка 🙂','You’re welcome 🙂'),topic:''};
 if(predecessor&&confirms.test(q)&&/(?:^| )(?:луччи|лучи|lucci)(?: |$)/.test(predecessor)&&/(?:сильне|быстр|сексуаль|stronger|fast|sexier)/.test(predecessor)){
  const positive=!/^(?:нет|ні|no)$/.test(q);
  const link=roster.find(x=>/lucci/i.test(x.name)&&/unexpected collaboration/i.test(x.version));
  const info=positive?(link?characterAnswer(link.name+' '+link.version,{locale}):''):'';
  return {text:positive?clips(info||'Тогда говорим про EX Луччи «Неожиданный союз». Что сравниваем: урон, мобильность или игру за флаг?'):'Понял, не про EX. Назови цвет или версию Луччи, чтобы сравнить нужного.',topic:'луччи'};
 }
 if(predecessor&&shortContinuation.test(q)){
  const pt=termFor(predecessor);
  if(pt?.term==='CRIT')return {text:lang('На примере: если шанс крита 20%, то в среднем примерно два из десяти ударов критические. Насколько сильнее сам крит, это другой показатель.','Наприклад, за шансу 20% у середньому близько двох із десяти ударів будуть критичними. Множник шкоди окремий.','For example, at a 20% crit chance, about two hits out of ten crit on average. The damage multiplier is separate.'),topic:'CRIT'};
  if(pt?.term==='Tremor')return {text:lang('Например: если навык наложил Tremor, персонаж на время эффекта не может нормально действовать. Если в его трейтах есть иммунитет к дрожи, этот контроль не сработает.','Якщо навичка накладає Tremor, ціль на час дії ефекту не може нормально діяти. Імунітет до тремтіння блокує цей контроль.','Tremor stops the target from acting normally while it lasts. Tremor immunity prevents that control effect.'),topic:'Tremor'};
  const who=characterQuestion(predecessor), prior=characterAnswer(who,{locale,attribute:true});
  if(prior)return {text:clips(prior+' Что уточнить: роль, элемент или версию?'),topic:who};
 }
 if(followup.test(q)){
  if(!predecessor||followup.test(predecessor))return {text:'Уточни, какой вопрос остался без ответа. Удобнее ответить на исходное сообщение.',topic:''};
  return resolve(context,{explicit:true});
 }
 if(termQuestion.test(q)&&predecessor){
  const previous=termFor(predecessor);
  if(previous?.term==='CRIT'&&/(?:урон|damage)/.test(q))
   return {text:lang('Нет. CRIT увеличивает шанс критического удара, не его множитель урона.','Ні. CRIT збільшує шанс критичного удару, а не його множник шкоди.','No. CRIT increases the chance of a critical hit, not its damage multiplier.'),topic:previous.term};
  if(previous?.term==='Tremor'&&/(?:долго|длится|long)/.test(q))
   return {text:lang('У Tremor нет одной длительности для всех персонажей: смотри время эффекта в описании конкретного навыка или трейта.','Tremor не має однакової тривалості для всіх персонажів: дивись опис конкретної навички.','Tremor has no single duration for every character. Check the relevant skill or trait.'),topic:previous.term};
 }
 if(followColor.test(q)&&predecessor){
  const who=characterQuestion(predecessor), reply=characterAnswer(who,{locale,attribute:true});
  if(reply)return {text:reply,topic:who};
 }
 if(!q||bareHelp.test(q)||/^(помощь|help|що вмієш|что умеешь|команды|commands|привет|бот)$/.test(q))return {text:hints.help,topic:''};
 if(/(?:утеч|следующ.{0,12}(?:обновлен|персонаж)|leak|next (?:release|banner|update))/.test(q)&&/(?:анонс|возьм|когда|новост|дата|персонаж|обновлен|leak|release|when)/.test(q))return {text:hints.news,topic:''};
 if(/(?:саппорт|сапорт|support)/.test(q)){
  if(/(?:предлож|заявк|сво[йю]|одобрен)/.test(q))return {text:hints.proposal,topic:''};
  if(/(?:собра|конструктор|процент|як |как |бонус|тег|build|level|tag)/.test(q)||q==='саппорт'||q==='support')return {text:hints.support,topic:''};
 }
 if(/(?:медал|medal)/.test(q)&&/(?:как |як |собра|конструктор|где|фильтр|перевод|build)/.test(q))return {text:hints.medals,topic:''};
 if(/тир ?лист|tier ?list/.test(q))return {text:hints.tier,topic:''};
 if(/словар|словник|glossary/.test(q))return {text:hints.glossary,topic:''};
 const where=paidLocation(q); if(where)return {text:where,topic:''};
 if(/^(?:что|що|шо|what) (?:такое|таке|is) (?:гомосексуал\w*|гомосексуальн\p{L}*|homosexuality)$/u.test(q)||/^(?:что|що|шо) (?:такое|таке) гомосексуальність$/u.test(q))
  return {text:lang('Гомосексуальность — романтическое или сексуальное влечение к людям своего пола. Это сексуальная ориентация, а не болезнь.','Гомосексуальність — романтичний або сексуальний потяг до людей своєї статі. Це сексуальна орієнтація, а не хвороба.','Homosexuality is romantic or sexual attraction to people of the same sex. It is a sexual orientation, not a disorder.'),topic:''};
 if(/(?:ван ?пис|ван ?піс|one piece)/.test(q)&&/(?:смотр|дивит|watch|начин|почин|читать|читати)/.test(q)&&/(?:стоит|чи |should|с чего|з чого|where|как начать)/.test(q))
  return {text:lang('Если любишь приключения, юмор и истории про команду, попробуй арку East Blue с первой серии. Если темп аниме не зайдёт, попробуй мангу. Не жди сотню серий: первые приключения уже хорошо показывают, твоё это или нет.','Якщо любиш пригоди, гумор та історії про команду, спробуй East Blue з першої серії. Якщо темп аніме не сподобається, спробуй манґу.','If you like adventures, humor and found-family stories, start with East Blue from episode one. If the pacing feels slow, try the manga.'),topic:''};
 if(/(?:ранн?ер|runner)/.test(q)&&/(?:урон|шкод|damage)/.test(q)&&/(?:кто|хто|who|контр|counter|больше|більше)/.test(q)){
  const x=roster.find(r=>/nusjuro/i.test(r.name));
  const link=x?' opbrbase.web.app/#profile/'+x.id:'';
  return {text:clips(lang('Пример — Нусдзюро: у его навыков есть +100% и +50% урона по раннерам соответственно. Это бонус к навыкам, не рейтинг общего урона: сравнение зависит от версии, цели и условий.','Приклад — Нусдзюро: його навички мають +100% і +50% шкоди по раннерах відповідно. Це бонус навичок, а не рейтинг загальної шкоди.','Example: Nusjuro’s skills get +100% and +50% damage against runners, respectively. That is a skill bonus, not a universal damage ranking.')+link),topic:'nusjuro'};
 }
 if(/(?:^| )(?:луччи|лучи|lucci)(?: |$)/.test(q)&&/(?:сильне|быстр|сексуаль|stronger|fast|sexier)/.test(q))
  return {text:lang('Луччи может победить в голосовании, но «сексуальнее» — дело вкуса 😄 А силу и скорость сравнивают по конкретным версиям и соперникам. Ты про EX «Неожиданный союз»?','«Сексуальніший» — справа смаку 😄 А силу й швидкість порівнюють за конкретними версіями й суперниками. Ти про EX Луччі?','Sexier is a matter of taste 😄 Strength and speed depend on the versions and opponents you compare. Do you mean EX Lucci?'),topic:'луччи'};
 const t=termFor(q);
 if(t)return {text:clips(locale==='en'?t.term+' — '+t.english:t.term+' — '+t.ru.toLowerCase()+'. '+t.detail),topic:t.term};
 const who=characterQuestion(q), info=characterAnswer(who,{locale,attribute:who!==q&&/(?:роль|элемент|цвет|кольор|color|role)/.test(q)});
 if(info&&(who!==q||explicit||invoked))return {text:info,topic:who};
 return {text:nonmatch,topic:''};
}
const questions=/^(?:что|що|шо|чо|кто|хто|как|як|где|де|стоит ли|чи|когда|коли|како[йяег]|яко[їг]|what|how|who|where|when|which|should|does|is|define|почему|чому)(?: |$)/;
const abuseOnly=q=>/^(?:(?:ты|ти|бот|черт|гандон|гондон|п[ие]д[оа]р(?:ок|ас)?|педик|дебил|долбоеб|тупой|тупишь|тупит|долбоебина|идиот|лох|пошел|нахуй|сука|блять|бля|урод|дурак)(?: |$)){1,8}$/.test(q)&&q!=='бот';
export function addressed(text,replyToBot=false,context=''){
 if(typeof text!=='string')return false;
 const {raw,q,invoked}=unpack(text);
 if(invoked)return true;
 if(abuseOnly(q))return false;
 if(pleasantry.test(q)&&!(confirms.test(q)&&context))return false;
 if(replyToBot)return true;
 if(continuesThought.test(q)&&context)return true;
 if((shortContinuation.test(q)||confirms.test(q))&&context)return resolve(text,{context}).text!==nonmatch;
 if(context&&(questions.test(q)||/[?？]$/.test(text.trim())))return true;
 if(followup.test(q))return !!context;
 if((followColor.test(q)||termQuestion.test(q))&&context)return resolve(text,{context}).text!==nonmatch;
 if(/^(?:бот|помощь|команды|help)$/.test(q))return true;
 if(starter.test(raw)&&bareHelp.test(q))return true;
 // Answer supported questions without requiring a mention, but never every line in the chat.
 const result=resolve(text,{context});
 return (questions.test(q)||starter.test(raw)||/[?？]$/.test(text.trim()))&&result.text!==nonmatch;
}
export function answer(text,context=''){return resolve(text,{context,explicit:true}).text;}
// Call only for an already addressed public-chat candidate, after duplicate checks.
export function needsModelFallback(text,context=''){
 const {q}=unpack(text);
 return q.length>=3&&!abuseOnly(q)&&resolve(text,{context,explicit:true}).text===nonmatch;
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
const carriesOnlyContext=q=>!q||abuseOnly(q)||pleasantry.test(q)||followup.test(q)||continuesThought.test(q)
 ||followColor.test(q)||termQuestion.test(q)||shortContinuation.test(q)||confirms.test(q);
export function contextFor(row, rows){
 const before=rows.filter(r=>r.id!==row.id&&Date.parse(r.at)<=Date.parse(row.at)&&Date.parse(row.at)-Date.parse(r.at)<=45*60000)
  .sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
 const byId=new Map(before.map(r=>[r.id,r]));
 const stable=r=>r&&r.author!==card&&!carriesOnlyContext(unpack(r.text).q);
 const ownTopic=(source)=>before.find(r=>r.id!==source.id&&r.author===source.author&&Date.parse(r.at)<=Date.parse(source.at)
  &&stable(r)&&addressed(r.text))||null;
 function anchor(source,depth=0){
  if(!source||source.author===card||depth>3)return null;
  if(stable(source))return source;
  const original=byId.get(source.reply);
  const earlier=original?.author===card?byId.get(original.reply):original;
  if(earlier&&earlier.author===source.author&&Date.parse(earlier.at)<=Date.parse(source.at)){
   const fromQuote=anchor(earlier,depth+1);
   if(fromQuote)return fromQuote;
  }
  return ownTopic(source);
 }
 const linked=byId.get(row.reply);
 const {q,invoked}=unpack(row.text);
 if(row.reply){
  if(linked?.author!==card&&!invoked)return null; // reply to another player, not the bot
  const source=linked?.author===card?byId.get(linked.reply):linked;
  return anchor(source);
 }
 if(!invoked&&/(?:^|\s)@[\p{L}\p{N}_]/u.test(row.text))return null;
 if(followup.test(q)||followColor.test(q)||termQuestion.test(q))return ownTopic(row);
 const explicitContinuation=shortContinuation.test(q)||continuesThought.test(q);
 const naturalQuestion=questions.test(q)||/[?？]$/.test(row.text.trim());
 if(!explicitContinuation&&!naturalQuestion&&!confirms.test(q)&&!invoked)return null;
 if(!confirms.test(q)&&(explicitContinuation||naturalQuestion)){
  // A clearly related addition can arrive before the worker answers. Keep a
  // short per-author window; an otherwise unrelated question gets a smaller window.
  const ttl=explicitContinuation?4*60000:90000;
  const open=before.find(r=>r.author===row.author&&stable(r)&&unpack(r.text).invoked
   &&Date.parse(row.at)-Date.parse(r.at)<=ttl);
  if(open)return open;
 }
 // An implicit continuation requires a recent bot reply to the same player.
 const priorReply=before.find(r=>r.author===card&&byId.get(r.reply)?.author===row.author
  &&Date.parse(row.at)-Date.parse(r.at)<=8*60000&&(!confirms.test(q)||/\?\s*$/.test(r.text)));
 return anchor(byId.get(priorReply?.reply));
}
export async function tick(db, {now=new Date(), tips=true, maxReplies=1, delay=16000, cloudAnswer=null}={}){
 await verify(db);
 const accepted=await friends(db);
 // Scheduled GitHub jobs may be delayed hours even with a ten-minute cron.
 const raw=await db.query('community_chat',{limit:100,orderBy:[{field:{fieldPath:'createdAt'},direction:'DESCENDING'}]});
 const rows=raw.map(decode).filter(Boolean), bots=rows.filter(r=>r.author===card&&r.nick===name), replies=new Set(bots.map(r=>r.reply));
 const today=kyivDay(now), daily=postId('tip:'+today), byId=new Map(rows.map(r=>[r.id,r]));
 const resolvedByFollowUp=new Set(bots.flatMap(b=>{
  const target=byId.get(b.reply);
  return target&&followup.test(unpack(target.text).q)?[contextFor(target,rows)?.id].filter(Boolean):[];
 }));
 const pending=rows.filter(row=>row.author&&row.author!==card&&Date.parse(row.at)<=now.getTime()+5000&&
  now.getTime()-Date.parse(row.at)<=12*60*60000&&!replies.has(row.id)&&!resolvedByFollowUp.has(row.id))
  .map(row=>({row,context:contextFor(row,rows),replyToBot:byId.get(row.reply)?.author===card}))
  .filter(({row,context,replyToBot})=>addressed(row.text,replyToBot,context?.text||''));
 // Prefer a user's follow-up when it refers to an unanswered original; do not answer both in one run.
 const repeated=new Set(pending.filter(({row,context})=>context&&followup.test(unpack(row.text).q)).map(({context})=>context.id));
 const candidates=pending.filter(({row})=>!repeated.has(row.id)).sort((a,b)=>Date.parse(a.row.at)-Date.parse(b.row.at)||a.row.id.localeCompare(b.row.id));
 let count=0;
 const responded=new Set(), cap=Math.max(1,Math.min(3,maxReplies));
 for(const {row,context} of candidates.slice(0,12)){
  if(count>=cap)break;
  if(responded.has(row.author))continue;
  const isFollowUp=followup.test(unpack(row.text).q);
  if(isFollowUp&&context&&replies.has(context.id))continue;
  // Old fast/worker replies may fall outside the bounded page of chat history.
  const linked=[row,...(isFollowUp&&context?[context]:[])];
  let already=false;
  for(const target of linked){
   const fastId=fast.replyId(target.id);
   const priorId=postId('reply:'+target.id);
   const [prior,immediate]=await Promise.all([db.get('/community_chat/'+priorId),fastId?db.get('/community_chat/'+fastId):null]);
   if([prior,immediate].some(doc=>field(doc,'replyTo')===target.id&&field(doc,'authorId')===card)){already=true;break;}
  }
  if(already)continue;
  if(count)await pause(delay);
  const related=context?.text||'';
  let replyText=answer(row.text,related);
  if(cloudAnswer&&needsModelFallback(row.text,related)){
   try{
    const generated=await cloudAnswer({question:row.text,at:row.at,context:related?[{text:related,at:context.at}]:[],nicks:[row.nick,context?.nick]});
    if(generated)replyText=generated;
   }catch{/* A provider failure must not prevent local replies. */}
  }
  if(await post(db,{id:postId('reply:'+row.id),text:replyText,reply:row.id})){count++;responded.add(row.author);}
 }
 if(count)return {accepted,posted:'reply'};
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
 const cloudAnswer=!process.env.FIRESTORE_EMULATOR_HOST&&!process.env.FIREBASE_AUTH_EMULATOR_HOST?makeCloudAnswer():null;
 console.log(JSON.stringify(await tick(db,{tips:!args.has('--no-tip'),maxReplies:3,cloudAnswer})));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
