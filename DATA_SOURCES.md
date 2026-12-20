# Источники
- [Google Sheets](https://docs.google.com/spreadsheets/d/1kVZgROomdPGJnmApJBTCzBKDuwW1hlyruldRkuZXe5o/edit#gid=655531409) — просмотрены восемь вкладок. Импорт из Characters Database, колонка M для релизов, 364 версии. Старт игры не преобразуется в календарную дату.
- [PickMeUp](https://www.pickmeup.pro/database/characters) — нормализованные названия, теги, командные бонусы, два основных навыка и доступные значения upperAttackHit. Это не полный урон. 342 прямых совпадения и 22 проверенные пары с отличиями в написании. Отдельные варианты цвета Kumacy не считаются новыми релизами.
- [Медали](https://www.pickmeup.pro/database/medals) — 1184 ID объединены в 712 групп по названию, трейту и набору тегов. Сохранены идентификаторы вариантов. Дата импорта в поле updated каждого набора данных.
- Изображения и гайды взяты из исходного репозитория. Сторонние изображения не импортировались.
Изображения персонажей и навыков получены из публичного манифеста https://www.pickmeup.pro/opbr/manifest.json по имени файла версии и двум идентификаторам иконок. Локальные WebP в images/db. Права на игровые материалы принадлежат их владельцам. Лицензия на переиздание отдельно не подтверждена.
Иконки 686 дополнительных медалей сопоставлены по medal_id из публичного манифеста PickMeUp. В интерфейсе убраны служебные пояснения об импорте. Отдельное разрешение на перепубликацию графики не подтверждено.
- Расширенные фильтры медалей: поведение групп сверено с [Ace Kyle Medal Set Builder](https://ace-kyle.github.io/OPBR-medal-set-builder/), реализация OPBRBase фильтрует свою базу. Условия и эффекты классифицируются из текста уникального трейта; варианты внутри группы альтернативны, группы совмещаются, для тегов требуются все выбранные.
- Цветные иконки для 366 обычных медалей сопоставлены по уже сохранённым ID цветных вариантов `31011…` из того же публичного [манифеста](https://www.pickmeup.pro/opbr/manifest.json). Розовые ивентовые изображения сохраняют исходную палитру. Исключение в сопоставлении: у FILM GOLD медалей Санжи (310200152) и Усоппа (310200153) иконки в исходном манифесте переставлены местами. Сайт исправляет только ссылки на изображения; названия, свойства и сохранённые ID не меняются.

### Supplemental character guide

`data/character-guides.json` is a supplemental dataset keyed by the local variant ID, never the character name alone. Internal records in the hidden source manifest retain attribution. The public dataset keeps the editor's dated meta grade separate from official combat data. An empty matchup or medal list means no exact verified entry, not an unfavorable matchup. Don't copy editorial prose or illustrations; use factual numbers, source links, and short original bilingual tactical summaries.

`skills` keys are zero-based indices into the exact variant's `data/profiles/<id>.json`. Extra stats fill gaps, not existing game values. `powerStages` means the named attack stage or hit from the Japanese article, not the skill level; never treat a percentage effect or the total across several hits as a power value. Only record a cooldown when the source distinguishes it from effect duration and initial lockout. Run `node tools/check-character-guides.mjs` after changing the dataset.

### Profile medal search

`data/medal-owners.json` stores factual character/medal ID links checked against the public Ace Kyle medal builder, with locally curated aliases and directly identified variants. An unlinked medal still remains searchable by its title or ID; matching related tags is not proof of who owns a medal.

### Form-specific skills

`skillForms` on a profile can reference a zero-based existing skill or contain a separately verified, localized skill. Named alternative skills use their actual in-game slot. Full forms, partner sets, EV stages, and conditional replacements are separate; visual transformations, charging phases, changed classes or normal attacks alone do not imply another skill set. Current balance tables take priority over older catalogue data.

Alternate-skill icons match the original in-game skill IDs in the public game asset manifest, or the exact labeled skill card when the manifest is older than the unit. The same icon is reused only when the game keeps the same skill icon (for example, Bonney’s Solo Boost finisher). Temporary replacements are explicitly marked in the profile data.
