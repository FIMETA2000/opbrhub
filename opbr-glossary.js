(()=>{
 'use strict';
 const en=()=>globalThis.OPBRLang?.english===true;
 const t=(ru,eng)=>en()?eng:ru;
 const labels={stats:['Характеристики','Stats'],combat:['Бой и навыки','Combat and skills'],status:['Статусы и контроль','Statuses and control'],match:['Флаги и режимы','Treasure and modes'],build:['Саппорт и прокачка','Support and progression']};
 const entries=[
 [
  "stats",
  "HP",
  "Здоровье",
  "Сколько урона персонаж может выдержать. При 0 HP персонаж выбывает.",
  "How much damage a character can survive. At zero HP, they are knocked out.",
  "Hit Points, Health, ХП"
 ],
 [
  "stats",
  "Max HP",
  "Максимум здоровья",
  "Верхняя граница запаса здоровья. Если максимум снизили, обычное лечение не поднимет HP выше новой границы.",
  "Your health cap. Normal healing cannot raise HP above a reduced cap.",
  "Maximum HP, максимальное HP"
 ],
 [
  "stats",
  "ATK",
  "Атака",
  "Характеристика, от которой обычно зависит урон. Некоторые навыки считают урон от DEF или по отдельной формуле.",
  "The stat most attacks scale from. Some skills instead use DEF or another formula.",
  "Attack, атака, АТК"
 ],
 [
  "stats",
  "DEF",
  "Защита",
  "Характеристика, снижающая обычный входящий урон. Не то же самое, что процентное снижение урона.",
  "The stat that reduces ordinary incoming damage. It is separate from percentage damage reduction.",
  "Defense, Defence, деф"
 ],
 [
  "stats",
  "SPD",
  "Скорость передвижения",
  "Определяет, как быстро персонаж перемещается. Не означает скорость захвата флага.",
  "How quickly a character moves. Not the same as treasure capture speed.",
  "Speed, спд"
 ],
 [
  "stats",
  "CRIT",
  "Шанс критического удара",
  "Характеристика, влияющая на вероятность крита, а не на то, насколько сильно он ударит.",
  "Affects the likelihood of landing a critical hit, not its damage multiplier.",
  "Critical Rate, крит"
 ],
 [
  "stats",
  "Critical Hit",
  "Критический удар",
  "Удар с повышенным уроном. Трейты могут дополнительно срабатывать при крите; фиксированный урон сам от него не растёт.",
  "A higher-damage hit. Traits can trigger on a crit; fixed damage itself is not increased by crits.",
  "Critical, критический"
 ],
 [
  "stats",
  "CD",
  "Перезарядка, откат",
  "Время до повторного применения навыка или уклонения. Skill 1 CD и Skill 2 CD относятся к разным кнопкам.",
  "Time until a skill or dodge is ready again. Skill 1 and Skill 2 have separate cooldowns.",
  "Cooldown, Skill 1 CD, Skill 2 CD, КД"
 ],
 [
  "stats",
  "Cooldown Reduction",
  "Сокращение отката",
  "Сокращает время ожидания навыка. Разовый сброс части таймера и постоянное ускорение его хода — разные эффекты.",
  "Shortens the wait for a skill. An instant timer cut and increased cooldown speed are different effects.",
  "Cooldown Speed, cooldown reduction speed, КДР"
 ],
 [
  "stats",
  "HP Recovery",
  "Восстановление здоровья",
  "Лечение от навыка, трейта или медали. Если действует Recovery Blocked, лечение блокируется.",
  "Healing from a skill, trait, or medal. Recovery Blocked prevents it.",
  "Heal, Healing, отхил, хил"
 ],
 [
  "stats",
  "Max HP Reduction",
  "Снижение максимума здоровья",
  "Уменьшает не только текущий запас, а потолок здоровья. Обычный отхил сам этот потолок не вернёт.",
  "Reduces the health cap, not merely current HP. Ordinary healing does not restore that cap.",
  "Reduce Max HP, урезание ХП"
 ],
 [
  "stats",
  "Damage Increase",
  "Повышение наносимого урона",
  "Эффект усиливает твои подходящие удары. Обычно действует при условии, например против определённого класса.",
  "Increases eligible outgoing damage, often with a condition such as the enemy's class.",
  "Increase damage dealt, DMG"
 ],
 [
  "stats",
  "Damage Reduction",
  "Снижение получаемого урона",
  "Отдельная от DEF защита от входящего урона. У некоторых ударов прописано, что они её игнорируют.",
  "A separate form of protection from incoming damage. Some attacks explicitly ignore it.",
  "Reduce damage received, damage received reduction, редукшн"
 ],
 [
  "stats",
  "Ignore DEF",
  "Игнорирование защиты",
  "Удар не учитывает характеристику DEF цели. Процентное снижение урона от этого не отключается само по себе.",
  "The hit bypasses the target's DEF. It does not automatically bypass damage reduction.",
  "Disregard enemy DEF, игнор дефа"
 ],
 [
  "stats",
  "Ignore Damage Reduction",
  "Игнорирование снижения урона",
  "Удар обходит процентное снижение урона цели, но не обязательно игнорирует её DEF.",
  "The hit bypasses damage reduction, but does not necessarily bypass DEF.",
  "Disregard damage reduction"
 ],
 [
  "stats",
  "Fixed Damage",
  "Фиксированный урон",
  "Урон задан числом или рассчитывается по особому правилу. Он не становится больше от крита; подробности смотри в описании навыка.",
  "Damage set to a number or computed by a special rule. It is not increased by a crit; check the specific skill.",
  "True Damage, фикс урон"
 ],
 [
  "stats",
  "Percentage Damage",
  "Процентный урон",
  "Урон считается от указанного запаса HP. Важно, от какого именно: текущего или максимального.",
  "Damage is calculated from the specified HP pool. Check whether it uses current or maximum HP.",
  "Fixed percentage damage, %HP damage"
 ],
 [
  "stats",
  "DEF Scaling",
  "Урон от защиты",
  "В расчёте урона навыка используется твоя DEF вместо ATK, если это прямо указано.",
  "The skill uses your DEF instead of ATK when its description says so.",
  "Damage based on DEF, урон от DEF"
 ],
 [
  "stats",
  "Buff",
  "Усиление",
  "Временный или условный плюс: например, рост ATK, DEF или SPD.",
  "A temporary or conditional bonus, such as increased ATK, DEF, or SPD.",
  "Boosted, баф"
 ],
 [
  "stats",
  "Debuff",
  "Ослабление",
  "Минус к характеристике, например снижение ATK, DEF или SPD. Это не обязательно то же самое, что контроль вроде оглушения.",
  "A stat penalty such as reduced ATK, DEF, or SPD. It is not necessarily a disabling status like Stun.",
  "Attack Debuff, DEF Debuff, SPD Debuff, дебаф"
 ],
 [
  "stats",
  "Stack",
  "Накопление эффекта",
  "Повторное срабатывание может усилить эффект до указанного лимита. Cannot Stack означает, что сила не складывается.",
  "Repeat triggers may increase the effect up to its cap. Cannot Stack means the strength does not add up.",
  "Cannot Stack, stacks up to, стак"
 ],
 [
  "combat",
  "Normal Attack",
  "Обычная атака",
  "Базовая кнопка удара. Первый, второй и третий удары серии могут иметь разные эффекты.",
  "The basic attack button. Individual hits in the sequence can have distinct effects.",
  "AA, Basic Attack, автоатака"
 ],
 [
  "combat",
  "Skill Power",
  "Сила навыка",
  "Число в карточке навыка, используемое для расчёта. Это не обещание, что на экране вылетит ровно такой урон.",
  "The number used in the skill's damage calculation. It is not the exact on-screen damage.",
  "Skill Attack, Skill Damage"
 ],
 [
  "combat",
  "Hit / Multi-Hit",
  "Попадание / серия ударов",
  "Multi-Hit означает несколько отдельных попаданий. Трейт может срабатывать только на конкретном ударе серии.",
  "Multi-Hit means several separate hits. A trait can trigger only on a specific hit.",
  "Multiple Hit, мультихит"
 ],
 [
  "combat",
  "Area of Effect (AoE)",
  "Действие по области",
  "Удар или эффект может задеть сразу несколько целей в зоне, а не только выбранного врага.",
  "The effect can hit multiple targets in its area rather than only one selected opponent.",
  "Area Attack, АоЕ, АОЕ"
 ],
 [
  "combat",
  "Close / Mid / Long Range",
  "Ближняя / средняя / дальняя дистанция",
  "Описывает, насколько далеко достаёт атака. Дальность не равна площади поражения.",
  "Describes how far an attack reaches. Range is not the same as area size.",
  "Short Range, Extra Long Range, дальность"
 ],
 [
  "combat",
  "Charge / Hold Skill",
  "Зарядка / удержание навыка",
  "Удерживай кнопку, если это сказано в описании. Раннее и полное отпускание могут дать разные варианты атаки.",
  "Hold the button when the skill calls for it. Early release and full charge can produce different attacks.",
  "Charged, Double Charged, чардж"
 ],
 [
  "combat",
  "Counter",
  "Контратака",
  "Навык ждёт попадания по тебе в коротком окне. При успешной и проваленной контре результат может различаться.",
  "The skill waits for an incoming hit in a short window. Success and failure can produce different attacks.",
  "Counter succeeds, Counter fails, контра"
 ],
 [
  "combat",
  "Dodge",
  "Уклонение",
  "Уход от атаки по отдельной кнопке. Повторно нажать можно, когда кнопка восстановится.",
  "An evasive move on a separate button. It becomes available again after its cooldown.",
  "Evade, додж"
 ],
 [
  "combat",
  "Perfect Dodge",
  "Идеальное уклонение",
  "Уклонение перед самым попаданием. Даёт короткое защитное окно и может запустить отдельные трейты.",
  "A dodge just before impact. It gives a brief protection window and can trigger specific traits.",
  "PD, перфект додж, идеальный додж"
 ],
 [
  "combat",
  "Perfect Guard",
  "Идеальный блок",
  "Защита с точным таймингом, если у этого персонажа есть механика блока. Это не Perfect Dodge.",
  "A correctly timed guard on a character with that mechanic. It is not a Perfect Dodge.",
  "Guard, перфект гард"
 ],
 [
  "combat",
  "Invincibility",
  "Неуязвимость",
  "Короткое окно, пока атаки не наносят тебе урон. Длительность и момент начала зависят от навыка.",
  "A short window in which attacks do not damage you. Timing and duration depend on the skill.",
  "Invincible, I-frames, айфреймы"
 ],
 [
  "combat",
  "Shield",
  "Щит",
  "В зависимости от навыка поглощает урон или создаёт преграду. У защитного щита может быть отдельная прочность.",
  "Can absorb damage or create a barrier depending on the skill. A defensive shield can have separate durability.",
  "Defensive Shield, Barrier, Durability, шилд"
 ],
 [
  "combat",
  "KO",
  "Нокаут, выбивание",
  "Персонаж выбывает. «After KOing an enemy» означает, что врага выбил ты; «when KO'd» — что выбили тебя.",
  "The character is knocked out. “After KOing an enemy” means you did it; “when KO’d” means it happened to you.",
  "Knockout, КО"
 ],
 [
  "combat",
  "Survive a KO Hit",
  "Пережить смертельный удар",
  "Трейт предотвращает конкретное выбивание, например оставляет или восстанавливает HP. Смотри лимит и условия.",
  "A trait prevents an otherwise lethal hit, for example by leaving or restoring HP. Check the use limit and conditions.",
  "1 HP, Second Life, дополнительная жизнь"
 ],
 [
  "combat",
  "Respawn",
  "Возрождение",
  "Возврат в матч после нокаута, обычно из зоны возрождения.",
  "Returning to the match after a KO, usually from your respawn area.",
  "Respawn Area, Spawn, респ"
 ],
 [
  "combat",
  "Trait",
  "Особенность, пассивный эффект",
  "Правило персонажа или медали, которое не нужно жать отдельной кнопкой. Может срабатывать только при условии.",
  "A character or medal rule that does not need its own button. It can have a trigger condition.",
  "Character Trait, Trait 1, Trait 2, трейт, пассивка"
 ],
 [
  "combat",
  "Transformation / Form",
  "Трансформация / форма",
  "Персонаж меняет состояние; вместе с ним могут измениться класс, атаки, навыки или трейты.",
  "The character changes state, potentially changing class, attacks, skills, or traits.",
  "Form Change, State"
 ],
 [
  "combat",
  "Combo Skill",
  "Комбо-навык",
  "Продолжение другого приёма: на время меняет кнопку или открывает новый навык по прописанному условию.",
  "A follow-up move that temporarily replaces a button or unlocks another skill under its specific condition.",
  "Follow-up Skill"
 ],
 [
  "combat",
  "Power Gauge",
  "Личная шкала силы",
  "Ресурс конкретного персонажа. Как набирать и тратить деления, написано в его трейтах. Не путай со шкалой флага.",
  "A character-specific resource. Its traits say how to fill and spend it. It is not the Treasure Gauge.",
  "Gauge, шкала силы"
 ],
 [
  "combat",
  "Hold Treasure Under Attack",
  "Продолжать захват под ударом",
  "Отдельные трейты не дают некоторым попаданиям прервать захват. Они не гарантируют защиту от любого контроля.",
  "Some traits keep certain hits from interrupting capture. This does not guarantee protection from every control effect.",
  "Resist being downed while capturing"
 ],
 [
  "status",
  "Knockback",
  "Отбрасывание",
  "Удар сдвигает персонажа с места, например выбивает из зоны флага. Защита от Stagger не обязательно защищает от Knockback.",
  "The hit pushes a character away, such as out of a Treasure Area. Stagger protection does not necessarily stop it.",
  "KB, откид, нокбэк"
 ],
 [
  "status",
  "Stagger",
  "Пошатывание",
  "Короткая реакция на попадание, которая может сбить текущее действие. Это не полноценное оглушение и не отбрасывание.",
  "Brief hit flinch that can interrupt an action. It is not a full stun or knockback.",
  "Flinch, шатание, стаггер"
 ],
 [
  "status",
  "Down",
  "Падение, сбивание с ног",
  "Персонаж падает и не может сразу продолжить движение. Это не KO: персонаж остаётся в матче.",
  "The character falls and cannot immediately move again. This is not a KO; they remain in play.",
  "Downed, Knockdown, сбить с ног, нокдаун"
 ],
 [
  "status",
  "Resist / Nullify",
  "Сопротивление / иммунитет",
  "Resist означает сопротивление указанному эффекту на условиях трейта; Nullify предотвращает его. Читай, к какому эффекту это относится.",
  "Resist describes conditional resistance; Nullify prevents the named effect. Check which effect the trait refers to.",
  "Resist Stagger, Nullify Knockback, иммун"
 ],
 [
  "status",
  "Remove Status Effects",
  "Снятие статусов",
  "Убирает уже наложенные эффекты, если они подпадают под условие. Это не обязательно защита от повторного наложения.",
  "Clears qualifying statuses that are already applied. It does not necessarily prevent them from returning.",
  "Cleanse, Status Removal, клинс, очищение"
 ],
 [
  "status",
  "Status Effect",
  "Статусный эффект",
  "Особое состояние с прописанным действием: может мешать двигаться, наносить урон, запрещать лечение или захват.",
  "A named condition that may restrict movement, cause damage, or prevent healing or capture.",
  "Status Duration, Inflict"
 ],
 [
  "status",
  "Stun",
  "Оглушение",
  "На время лишает возможности нормально действовать. Не то же, что короткое пошатывание от удара.",
  "Temporarily prevents normal actions. It is different from momentary hit flinch.",
  "стан"
 ],
 [
  "status",
  "Tremor",
  "Дрожь",
  "Контроль от некоторых навыков: цель замирает и не может продолжать обычные действия, пока эффект действует.",
  "Control from certain skills that prevents the target from carrying out normal actions for its duration.",
  "тремор, сотрясение"
 ],
 [
  "status",
  "Freeze",
  "Заморозка",
  "Обездвиживает цель льдом. Frostbite и Ice Ball в описаниях считаются отдельными эффектами.",
  "Immobilizes the target in ice. Frostbite and Ice Ball are separate effects.",
  "фриз"
 ],
 [
  "status",
  "Frostbite",
  "Обморожение",
  "Холодный статус, отдельный от Freeze. У некоторых навыков повторное наложение повышает его уровень.",
  "A cold status distinct from Freeze. Certain skills upgrade its level when reapplied.",
  "фростбайт"
 ],
 [
  "status",
  "Ice Ball",
  "Ледяной шар",
  "Особое ледяное обездвиживание. Трейт, который называет только Freeze, не следует считать защитой и от Ice Ball.",
  "A separate ice-based restraint. A trait naming only Freeze does not necessarily cover Ice Ball.",
  "ледяная сфера"
 ],
 [
  "status",
  "Shock",
  "Шок",
  "Отдельный электрический статус, который мешает действовать. Иммунитет только к Stun не равен иммунитету к Shock.",
  "An electric status that disrupts actions. Immunity to Stun alone is not immunity to Shock.",
  "Electric Shock"
 ],
 [
  "status",
  "Aflame",
  "Поджог",
  "Цель горит и получает периодический урон. Не путай с отдельным эффектом Incinerate.",
  "The target burns and takes periodic damage. It is distinct from Incinerate.",
  "Burn, Burning, горение"
 ],
 [
  "status",
  "Incinerate",
  "Испепеление",
  "Отдельный огненный статус с уроном. Трейты защиты от поджога не всегда защищают от испепеления.",
  "A separate damaging fire status. Protection against Aflame does not always cover it.",
  "Incineration"
 ],
 [
  "status",
  "Poison",
  "Отравление",
  "Яд наносит урон в течение действия эффекта. Venom в трейтах фигурирует как отдельный статус.",
  "Poison damages the target over its duration. Venom is named separately in traits.",
  "отрава"
 ],
 [
  "status",
  "Venom",
  "Особый яд",
  "Статус яда, который накладывают, например, атаки Магеллана и его ядовитый демон. Смотри отдельный иммунитет к Venom.",
  "A named poison status inflicted by attacks such as Magellan's Venom Demon. Check for specific Venom immunity.",
  "Venom Demon"
 ],
 [
  "status",
  "Confuse",
  "Замешательство",
  "Нарушает управление движением, из-за чего сложнее пойти в нужную сторону.",
  "Interferes with movement controls, making it harder to go where you intend.",
  "Confusion, конфуз"
 ],
 [
  "status",
  "Entrance",
  "Окаменение",
  "Статус способностей Хэнкок и S-Snake, который лишает цель возможности действовать. В игре называется Entrance.",
  "A Hancock and S-Snake status that prevents the target from acting. The in-game label is Entrance.",
  "Petrify, Petrification, очарование"
 ],
 [
  "status",
  "Negative",
  "Негатив",
  "Контроль от призраков Пероны. Не обозначает любой отрицательный эффект: это отдельное игровое состояние.",
  "A specific control status from Perona's ghosts, not a generic word for debuffs.",
  "негатив"
 ],
 [
  "status",
  "Gravity",
  "Гравитация",
  "Именной статус от гравитационных атак. Не путай со снижением SPD: один навык может накладывать оба эффекта.",
  "A named status from gravity attacks. It is distinct from SPD reduction; one skill can apply both.",
  "гравити"
 ],
 [
  "status",
  "Candyman",
  "Превращение в конфету",
  "Контроль Перосперо: цель превращается в конфету и временно теряет возможность действовать.",
  "Perospero's control turns the target into candy and temporarily prevents actions.",
  "Candy, кэнди"
 ],
 [
  "status",
  "Sing-Sing / Sleep",
  "Пение Уты / сон",
  "Sing-Sing — именной контроль Уты. Sleep — отдельное название статуса сна: проверяй, что именно указано в трейте.",
  "Sing-Sing is Uta's named control. Sleep is a separate named effect; check the trait wording.",
  "Sing Sing, Dream"
 ],
 [
  "status",
  "Bind / Spiderweb",
  "Связывание / паутина",
  "Ограничивают действия цели. Bind и Spiderweb названы отдельно, поэтому защита может срабатывать только на один из них.",
  "These restrict the target's actions. Bind and Spiderweb are listed separately, so protection may cover only one.",
  "Bind, Spiderweb, Web"
 ],
 [
  "status",
  "Toy",
  "Превращение в игрушку",
  "Статус Шугар: временно превращает цель в игрушку и мешает ей нормально действовать.",
  "Sugar's status temporarily turns the target into a toy and disrupts its actions.",
  "Toy Transformation"
 ],
 [
  "status",
  "Slow-Slow",
  "Замедление Фокси",
  "Именной статус Фокси. Это не простой дебафф SPD; отдельные приёмы дают дополнительный эффект по цели в Slow-Slow.",
  "Foxy's named status, distinct from an SPD debuff. Some moves gain extra effects against it.",
  "Slow Slow"
 ],
 [
  "status",
  "Clear-Clear",
  "Невидимость",
  "Особое состояние, например у Ширью. Срабатывает при условиях его трейтов и может закончиться при применении приёма.",
  "A named state, for example on Shiryu. Its traits set the trigger and a move may end it.",
  "Stealth, Invisible"
 ],
 [
  "status",
  "Marked / Clawed",
  "Метка / отметина когтей",
  "Отдельные статусы для взаимодействий с трейтами. Например, удар по помеченному врагу может ускорить откат или восстановить HP.",
  "Separate marks that interact with traits. For example, hitting a marked enemy can shorten cooldown or restore HP.",
  "Mark, Claw, метка"
 ],
 [
  "status",
  "Shadowless",
  "Лишение тени",
  "Статус Мории: цель начинает получать урон, начав захватывать флаг. Снимается после победы над наложившим его Морией.",
  "Moria's status causes damage when the target starts capturing treasure. Defeating the Moria who applied it removes it.",
  "Shadow, тень"
 ],
 [
  "status",
  "Calm / Intimidate / Stolen Heart",
  "Безмолвие / устрашение / похищенное сердце",
  "Три отдельных именных статуса. Могут активировать бонусы атакующего; точные ограничения указаны у персонажа, который их накладывает.",
  "Three separate named statuses. They can trigger the attacker's traits; check the character for precise restrictions.",
  "Calm, Intimidate, Stolen Heart"
 ],
 [
  "status",
  "Recovery Blocked",
  "Блокировка лечения",
  "Пока статус действует, персонаж не может восстанавливать HP обычным лечением. Не равна снижению максимума здоровья.",
  "Prevents normal HP recovery for its duration. It is not max HP reduction.",
  "Recovery Block, Heal Block, Anti-heal, антихил"
 ],
 [
  "status",
  "Capture Block",
  "Блокировка захвата",
  "Не даёт цели начать захват флага, пока действует статус.",
  "Stops the target from starting a treasure capture while it lasts.",
  "Capture Blocked, запрет захвата"
 ],
 [
  "match",
  "Treasure / Flag",
  "Сокровище / флаг",
  "Точка, за которую борются команды. В стандартном матче побеждает команда, у которой к финалу больше точек.",
  "The objective both teams fight over. In a standard match, the team with more flags at the end wins.",
  "Flag, Treasure, флаг"
 ],
 [
  "match",
  "Treasure Area",
  "Зона сокровища",
  "Область вокруг флага. Многие трейты проверяют, стоишь ли ты в своей или вражеской зоне.",
  "The area around a flag. Many traits check whether you are in an allied or enemy area.",
  "Treasure Zone, зона флага"
 ],
 [
  "match",
  "Treasure Gauge",
  "Шкала флага",
  "Показывает, насколько заряжена точка. Чем больше шкала, тем дольше противнику обычно захватывать флаг.",
  "Shows how charged a flag is. A fuller gauge generally takes longer for an opponent to capture.",
  "Gauge Recovery, заряд флага"
 ],
 [
  "match",
  "Capture Speed",
  "Скорость захвата",
  "Как быстро персонаж уменьшает шкалу чужого флага при захвате. Не зависит напрямую от SPD.",
  "How fast the character drains an enemy flag while capturing it. It is not the same as SPD.",
  "Treasure Capture Speed, кап"
 ],
 [
  "match",
  "Capture Ignore",
  "Захват при врагах в зоне",
  "Особый трейт позволяет начать или вести захват даже когда враг находится рядом с флагом. Урон и контроль всё ещё могут его прервать по правилам навыка.",
  "A trait lets you begin or continue capture with an enemy present. Damage and control still follow the skill's rules.",
  "Ignore enemy, Ignore enemies, кап под врагами"
 ],
 [
  "match",
  "Treasure Gauge Recovery",
  "Восстановление шкалы флага",
  "Заполнение шкалы своей точки. У отдельных защитников есть возможность заряжать её выше обычного максимума или при врагах рядом.",
  "Refills the gauge of an allied flag. Some Defenders can overfill it or charge while enemies are present.",
  "Fill Gauge, Overfill, 150%, зарядка флага"
 ],
 [
  "match",
  "SP Capture",
  "Особый захват",
  "Специальная кнопка отдельных персонажей, например Гунко. Может отличаться от обычного захвата правилами и требуемым ресурсом.",
  "A special capture button for certain characters, such as Gunko. Its rules and required resource can differ from normal capture.",
  "Special Capture, СП захват"
 ],
 [
  "match",
  "Treasure Area Transformation",
  "Изменение зоны флага",
  "Навык на время задаёт зоне особые правила. Например, зона Sew-Sew замедляет захват и не даёт врагам осушить шкалу до нуля.",
  "A skill temporarily gives a flag area special rules. A Sew-Sew area, for example, slows capture and prevents its gauge reaching zero.",
  "Sew-Sew Treasure Area, Glorp-Glorp, Arrow-Arrow Treasure Area"
 ],
 [
  "match",
  "Attacker",
  "Атакующий",
  "Класс, который специализируется на уроне и выбивании соперников.",
  "The class specializing in damage and knocking out opponents.",
  "AT, атакер, атак"
 ],
 [
  "match",
  "Defender",
  "Защитник",
  "Класс для удержания флагов и восстановления их шкалы.",
  "The class built around holding flags and refilling their gauges.",
  "DEFENDER, дефер, дефендер"
 ],
 [
  "match",
  "Runner",
  "Бегун, захватчик",
  "Быстрый класс, который специализируется на захвате флагов.",
  "The fast class specializing in capturing treasure.",
  "Getter, ранер, раннер"
 ],
 [
  "match",
  "Element",
  "Элемент, цвет",
  "Красный, синий, зелёный, светлый (белый) или тёмный (чёрный). Преимущество по элементу влияет на урон.",
  "Red, Blue, Green, White, or Black. The matchup affects the damage dealt.",
  "Color, Light, Dark, Red, Blue, Green, White, Black, стихия"
 ],
 [
  "match",
  "Strong / Weak Element",
  "Преимущество / слабость по цвету",
  "Удачный матчап цветов усиливает урон, неудачный ослабляет. Некоторые трейты отдельно срабатывают против сильного или слабого цвета.",
  "A favorable element matchup increases damage, and an unfavorable one reduces it. Traits may check it separately.",
  "Element Advantage, Color Advantage"
 ],
 [
  "match",
  "Team Boost",
  "Командное усиление",
  "Временный бонус команды, связанный с общей шкалой матча. Описание персонажа показывает тип его Team Boost.",
  "A temporary team bonus tied to the shared match gauge. Characters list their Team Boost type.",
  "Team Boost Gauge, тимбуст"
 ],
 [
  "match",
  "Solo Boost",
  "Личное усиление",
  "У некоторых персонажей есть собственная шкала. При её заполнении включается особое состояние на ограниченное время.",
  "Some characters have a personal gauge that triggers a temporary special state when full.",
  "Solo Boost Gauge, солобуст"
 ],
 [
  "match",
  "League Battle",
  "Бой лиги",
  "Основной рейтинговый режим 4 на 4. Результаты меняют очки лиги, а награды зависят от ранга сезона.",
  "The main ranked 4v4 mode. Results change your score, while the season rank determines rewards.",
  "League Score, SS League, ранг, рейтинг"
 ],
 [
  "match",
  "Challenge Battle",
  "Испытание",
  "Временный режим с особыми правилами и наградами за участие.",
  "A limited-time mode with special rules and participation rewards.",
  "CB, челлендж"
 ],
 [
  "match",
  "Private Battle / Room Match",
  "Приватный бой",
  "Матч в комнате с приглашёнными игроками, а не обычный рейтинговый подбор.",
  "A match in a room with invited players rather than standard ranked matchmaking.",
  "Private Room, комната, приватка"
 ],
 [
  "match",
  "Alliance",
  "Альянс",
  "Сообщество игроков внутри игры. Не то же самое, что временная команда в конкретном матче.",
  "An in-game player group. It is not the temporary team in a single match.",
  "Guild, гильдия"
 ],
 [
  "build",
  "Support Characters",
  "Персонажи поддержки",
  "Персонажи в слотах саппорта не выходят вместо боевой пары. Они дают процент поддержки и помогают активировать теги.",
  "Units in support slots do not replace your battle pair. They provide support percentage and help activate tags.",
  "Support, саппорт, поддержка"
 ],
 [
  "build",
  "Support Percentage",
  "Процент поддержки",
  "Бонус к характеристикам боевых персонажей от саппорта. На него влияют подбор по цвету и развитие персонажей поддержки.",
  "A stat bonus for battle characters from the support team. Elements and unit progression affect it.",
  "Support %, Support Bonus, процент саппорта"
 ],
 [
  "build",
  "Character Type Effect",
  "Тег саппорта",
  "Эффект группы персонажей. Подбирая саппорт с общими тегами, можно открыть соответствующие бонусы.",
  "A group effect from character tags. Matching tags on support units can unlock the associated bonuses.",
  "Support Tag, Character Type, Character Tag, тэг"
 ],
 [
  "build",
  "Battle Characters",
  "Боевые персонажи",
  "Персонажи, которыми ты играешь в матче. Не путай с персонажами в слотах саппорта.",
  "The characters you actually play in a match, as distinct from support units.",
  "Main Unit, мейн"
 ],
 [
  "build",
  "Medal",
  "Медаль",
  "Экипировка персонажа с эффектом, тегами и дополнительными характеристиками после улучшения.",
  "Character equipment with an effect, tags, and additional stats gained by upgrading.",
  "медалька"
 ],
 [
  "build",
  "Medal Set / Tags",
  "Набор медалей / теги",
  "Медали с общим тегом дают бонус пары или тройки. Смотри совпадение именно тегов, а не просто имён персонажей.",
  "Medals sharing a tag give a pair or trio bonus. Match tags, not just character names.",
  "Pair, Trio, Set Bonus, сет медалей, тэги"
 ],
 [
  "build",
  "Unique Trait",
  "Уникальный эффект медали",
  "Собственное свойство медали, отдельно от бонусов за общие теги и случайных усилений качества.",
  "The medal's own effect, separate from shared tag bonuses or enhancement stats.",
  "Medal Trait, эффект медали"
 ],
 [
  "build",
  "Additional Trait / Transfer Trait",
  "Дополнительный эффект / перенос",
  "Дополнительная характеристика медали появляется после улучшения. Подходящей Transfer Medal её можно перенести по правилам игры.",
  "An extra medal stat gained during upgrading. A suitable Transfer Medal can transfer stats under the game's rules.",
  "Transfer Medal, Medal Enhancement, медаль переноса"
 ],
 [
  "build",
  "Event Medal",
  "Ивентовая медаль",
  "Медаль, связанную с событием, обычно получают или крафтят в ограниченный период. Способ получения зависит от события.",
  "A medal tied to an event, usually obtainable or craftable for a limited time. The method varies by event.",
  "ивентовая"
 ],
 [
  "build",
  "Medal Fragments",
  "Фрагменты медали",
  "Материал для изготовления конкретной медали. Не путай с фрагментами для прокачки персонажа.",
  "Material for crafting a particular medal. These are not character fragments.",
  "Craft Medal, осколки медали"
 ],
 [
  "build",
  "Character Fragments",
  "Фрагменты персонажа",
  "Материал для повышения звёздности персонажа. В игре также встречаются универсальные фрагменты по редкости.",
  "Material used to raise a character's star grade. Universal fragments also exist by rarity.",
  "Fragments, Frags, фраги, фрагменты"
 ],
 [
  "build",
  "Character Boost / Boost 2",
  "Усиление персонажа / второй буст",
  "Постоянная прокачка вне боя. Boost 2 может менять характеристики или финальную версию Boost Trait; к Team Boost это не относится.",
  "Permanent progression outside a battle. Boost 2 can change stats or the final Boost Trait; it is unrelated to Team Boost.",
  "Boost 1, Boost Trait, Boost 2, буст"
 ],
 [
  "build",
  "Hyper Boost",
  "Гипербуст",
  "Следующая ступень прокачки после основных усилений. Это постоянная система, а не временный баф в матче.",
  "An advanced progression stage after the regular boosts. It is permanent, not a temporary match buff.",
  "HB, гипер буст"
 ],
 [
  "build",
  "Grade / Stars",
  "Звёздность",
  "Ступень развития персонажа, которая повышается за фрагменты и влияет на доступный уровень и развитие.",
  "The character's progression grade, raised with fragments, which affects the available level and development.",
  "Level Cap, 5 Star, 6 Star, звезды"
 ],
 [
  "build",
  "EX / Extreme",
  "Экстрим",
  "Обозначение Extreme Legendary, особой категории персонажей. Сам по себе значок не гарантирует, что юнит лучше любого BF.",
  "Extreme Legendary, a special character category. The label does not make a unit automatically better than every BF.",
  "Extreme Legendary, EX Bounty Festival, экс, ех"
 ],
 [
  "build",
  "BF / Bounty Festival",
  "Баунти Фестиваль",
  "Категория фестивальных персонажей и название соответствующего типа баннеров.",
  "A category of festival characters and the name of the associated scout type.",
  "Bounty Fest, БФ"
 ],
 [
  "build",
  "SP / Step-Up",
  "Степ-ап",
  "Обозначение категории в каталоге OPBRBase. Step-Up Scout в игре — баннер со ступенями; слово Step-Up на баннере само по себе не означает категорию юнита.",
  "A category label in the OPBRBase catalog. A Step-Up Scout is a step-based banner, not proof of a unit's category.",
  "Step Up Scout, Step-Up, СП"
 ],
 [
  "build",
  "Scout / Banner",
  "Баннер, призыв",
  "Розыгрыш с указанными персонажами и шансами. У разных баннеров разные условия, поэтому смотри детали конкретного Scout.",
  "A draw with a listed lineup and rates. Draw conditions vary, so check the specific Scout details.",
  "Pull, Summon, крутки"
 ],
 [
  "build",
  "Guaranteed Pull / Pity",
  "Гарант / порог получения",
  "Шаг или накопленный порог, который даёт указанную награду, только если конкретный баннер обещает её.",
  "A step or accumulated threshold that awards the listed reward only if the specific banner promises it.",
  "Guarantee, гарант"
 ],
 [
  "build",
  "Rainbow Diamonds",
  "Радужные алмазы",
  "Валюта игры, которой в том числе оплачиваются крутки. Не то же самое, что фрагменты или билеты.",
  "In-game currency used for things such as Scout pulls. It is not the same as fragments or tickets.",
  "RD, гемы, алмы"
 ],
 [
  "build",
  "Tier List",
  "Тир-лист",
  "Рейтинг персонажей по оценке автора. SS или S+ в списке не являются официальной редкостью юнита.",
  "A ranking of characters based on an author's assessment. SS or S+ is not an official unit rarity.",
  "Tier, тирлист"
 ],
 [
  "build",
  "Meta / Counterpick",
  "Мета / контрпик",
  "Мета — востребованные в текущей игре персонажи и стратегии. Контрпик — удачный ответ на конкретного соперника.",
  "Meta means the units and strategies prominent right now. A counterpick is a good answer to a specific opponent.",
  "Meta Pick, Counter Matchup, метовый"
 ],
 [
  "build",
  "Balance Adjustment",
  "Правки баланса",
  "Официальное изменение навыков, трейтов или чисел. Бафф усиливает, нерф ослабляет; это не временный боевой баф.",
  "An official change to skill, trait, or stat balance. A buff strengthens and a nerf weakens; this is not an in-match buff.",
  "Buff, Nerf, Rebalance, баффы, нерф"
 ],
 [
  "combat",
  "Dash / Charge Attack",
  "Рывок с атакой",
  "Персонаж движется вперёд или к цели во время атаки. Такая формулировка сама по себе не означает, что кнопку нужно удерживать.",
  "The character rushes forward or toward a target while attacking. The wording alone does not mean you need to hold the button.",
  "Dash, Rush Attack, рывок"
 ],
 [
  "status",
  "Damage over Time (DoT)",
  "Периодический урон",
  "Урон отдельными порциями, пока действует эффект, например поджог или отравление.",
  "Damage dealt in ticks while an effect such as burning or poison is active.",
  "DoT, Tick Damage, дот"
 ]
];
 const normalize=s=>String(s).toLowerCase().replace(/ё/g,'е').normalize('NFKC').replace(/[^\p{L}\p{N}%]+/gu,' ').trim();
 const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
 const quick=['Knockback','Stagger','ATK','DEF','HP','CD','Perfect Dodge','Capture Block'];
 const rows=entries.map(([category,term,ru,detail,english,alias])=>({category,term,ru,detail,english,alias,fields:[term,ru,...alias.split(',')].map(normalize),index:normalize([term,ru,detail,english,alias].join(' '))}));
 const collator=new Intl.Collator('en',{sensitivity:'base'});
 const keys=['all',...Object.keys(labels)];
 const cat=k=>k==='all'?t('Все','All'):t(...labels[k]);
 function search(input,category='all'){
  const q=normalize(input), words=q.split(' ').filter(Boolean);
  const rank=row=>row.fields.includes(q)?0:row.fields.some(v=>v.startsWith(q))?1:row.fields.some(v=>v.includes(q))?2:3;
  return rows.filter(row=>(category==='all'||row.category===category)&&words.every(w=>row.index.includes(w))).sort((a,b)=>(q?(rank(a)-rank(b)):0)||collator.compare(a.term,b.term));
 }
 const termCard=r=>'<article class="og-entry"><p class="og-category">'+esc(cat(r.category))+'</p><h2 lang="en">'+esc(r.term)+'</h2><p class="og-translation" lang="ru">'+esc(r.ru)+'</p><p class="og-explanation">'+esc(t(r.detail,r.english))+'</p></article>';
 function template(){
  return '<section class="opbr-glossary" data-no-l10n aria-labelledby="og-title"><header class="og-head"><p class="eyebrow">ONE PIECE BOUNTY RUSH</p><h1 id="og-title">'+t('Словарь','Glossary')+'</h1><p class="sub">'+t('Термины из навыков, трейтов, медалей и матчей. Найди слово из игры и сразу пойми, что оно значит.', 'Look up terms from skills, traits, medals, and matches. Find the original label, its Russian translation, and a plain explanation.')+'</p></header>'+
   '<div class="og-controls"><label for="og-query">'+t('Поиск по словарю','Search the glossary')+'</label><div class="og-search">'+(globalThis.OPBRIcons?.icon('search')||'')+'<input id="og-query" type="search" placeholder="'+t('Knockback, отбрасывание, КД…','Knockback, dodge, CD…')+'" autocomplete="off" spellcheck="false"><button class="chip" type="button" data-og-clear hidden>'+t('Очистить','Clear')+'</button></div>'+
   '<div class="og-shortcuts" role="group" aria-label="'+t('Популярные термины','Popular terms')+'">'+quick.map(term=>'<button type="button" data-og-term="'+esc(term)+'">'+esc(term)+'</button>').join('')+'</div></div>'+
   '<div class="og-filter" role="group" aria-label="'+t('Категории словаря','Glossary categories')+'">'+keys.map(k=>'<button type="button" data-og-category="'+k+'" aria-pressed="'+(k==='all')+'">'+esc(cat(k))+'</button>').join('')+'</div>'+
   '<p class="meta og-count" role="status" aria-live="polite"></p><div class="og-grid"></div>'+
   '<p class="meta og-source">'+t('Словарь объясняет общие правила. Если эффект зависит от персонажа, точные условия смотри в его навыках и трейтах.','This glossary explains general rules. If the effect is character-specific, check the skill and trait wording for its exact conditions.')+' <a href="https://opbr-en.bn-ent.net/howto/" target="_blank" rel="noopener noreferrer">'+t('Официальные правила игры','Official game rules')+' ↗</a></p></section>';
 }
 function mount(root){
  const host=root.querySelector('.opbr-glossary');if(!host)return;
  const query=host.querySelector('input'), clear=host.querySelector('[data-og-clear]'), list=host.querySelector('.og-grid'), status=host.querySelector('.og-count');
  let category='all';
  function paint(){
   const results=search(query.value,category);
   clear.hidden=!query.value;
   status.textContent=t('Найдено терминов: ','Terms found: ')+results.length+' / '+rows.length;
   list.innerHTML=results.length?results.map(termCard).join(''):'<p class="og-empty">'+t('Ничего не найдено. Попробуй английское название, русский перевод или сокращение.','No results. Try the English term, its Russian translation, or an abbreviation.')+'</p>';
  }
  function select(next){category=next;host.querySelectorAll('[data-og-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ogCategory===next)));}
  query.addEventListener('input',paint);
  clear.addEventListener('click',()=>{query.value='';query.focus();paint();});
  host.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.ogCategory){select(b.dataset.ogCategory);paint();}
   if(b.dataset.ogTerm){query.value=b.dataset.ogTerm;select('all');paint();}
  });
  paint();
 }
 globalThis.OPBRGlossary=Object.freeze({template,mount,search});
})();