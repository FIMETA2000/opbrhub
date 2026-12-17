"""Build static character payloads from the OPBRBase catalogue and editorial HTML."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import urljoin, urlparse
from lxml import html

source = Path('data')
repo = Path('.')
origin = 'https://fimeta2000.github.io/opbrhub/'
out = Path('data/profiles')
out.mkdir(parents=True, exist_ok=True)

def read(name, root=source):
    return json.loads((root / (name + '.json')).read_text())
def cls(name):
    return 'contains(concat(" ",normalize-space(@class)," ")," '+name+' ")'
def first(el, query):
    return next(iter(el.xpath(query)), None)
def text(el):
    return ' '.join(el.text_content().split()) if el is not None else ''
def texts(el, query):
    return [v for n in el.xpath(query) if (v:=text(n))]
def url(path, base=origin):
    u=urljoin(base,path)
    return u.removeprefix(origin) if path and urlparse(u).scheme=='https' else ''
def lines(s):
    return [i.strip() for i in re.split(r'\n+',s or '') if i.strip()]
def contains(nodes, key):
    return next((n for n in nodes if key.casefold() in text(first(n,'./h4')).casefold()),None)

roster_js=Path('real-data.js').read_text()
roster=json.loads(roster_js[roster_js.index('{'):].strip().rstrip(';'))['characters']
raw={str(c['id']):c for c in read('characters')['characters']}
raw.update({str(c['id']):c for c in read('edits')['characters']})
guides,art,tr=map(read,['guides','art','translations'])
mech=read('mechanics')
details=read('details')['details']
medal_imgs=read('medal-images',repo/'data')
medal_db=read('medals',repo/'data')
medals={str(m['id']):m for m in medal_db['items']}
written=0
for c in roster:
    id=str(c['id'])
    r,g,a,t=[db.get(id,{}) for db in [raw,guides,art,tr]]
    data=details.get(id,{})
    m=mech['profiles'].get(id,{})
    group_titles=['Трейты персонажа','Трейт 1','Трейт 2','Трейт усиления']
    skills=[]
    for i, sk in enumerate(data.get('skills',[])):
        translated=t.get('skills',[]); eng=m.get('skills',[]); titles=t.get('titles',[])
        power=sk.get('power',[])
        skills.append(dict(label=f'Навык {i+1}',name=sk['name'],title=titles[i] if len(titles)>i else '',
                           ru=lines(translated[i]) if len(translated)>i else [],en=lines(eng[i]) if len(eng)>i else [],
                           img=url(a.get('skill'+str(i+1),'')),stats=['Сила попадания · '+str(power[4])] if len(power)>4 and power[4] is not None else []))
    groups=m.get('groups',[])
    groups=groups[:3]+[sum(groups[3:],[])]
    translated=t.get('groups',[])
    traits=[dict(title=group_titles[i],en=[mech['traits'][k] for k in keys if k in mech['traits']],ru=translated[i] if i<len(translated) else []) for i,keys in enumerate(groups) if keys]
    factions=next((tag for tag in c['tags'] if re.search('Pirates|Navy$|Army|Family|Cipher Pol|Germa|Fleet|Giant Pirate Crew|Kozuki Clan|Celestial Dragons',tag)), '')
    raw_art=url(a.get('art','')) or c['img']
    set_ids=t.get('set') or ([310100061,310100082,310100148] if c['role'].startswith('Attacker') else [310100100,310200132,310200210])
    medal_set=dict(title=t.get('title','Вариант набора по классу'),notes=lines(t.get('reason')),
                   items=[dict(name=medals[str(n)]['name'].removesuffix(' Medal'),img=url(medal_imgs.get(str(n),'')),id=n) for n in set_ids if str(n) in medals])
    p=dict(art=raw_art,bio=t.get('bio',''),name=t.get('ru') or c['ru'] or c['name'],version=c['version'],faction=factions,
           tags=c['tags'],boost=data.get('boost',''),stats=r.get('stats',''),skills=skills,traits=traits,medalSet=medal_set,media=[])
    guide=g.get('guide')
    if guide:
        base=url(guide)
        doc=html.parse(str(repo / guide)).getroot()
        hero=first(doc,'.//section['+cls('hero')+']')
        p['art']=url(next(iter(hero.xpath('.//img/@src')),''),base) or raw_art
        p['bio']='\n'.join(texts(hero,'./div/p[not(@class)]')) or p['bio']
        p['version']=text(first(hero,'.//p['+cls('title-name')+']')) or p['version']
        editor_skills=[]
        for card in doc.xpath('.//section['+cls('skill-card')+']'):
            target=re.search(r"openModal\(['\"]([^'\"]+)",card.get('onclick',''))
            if not target: continue
            modal=next(iter(doc.xpath('.//*[@id=$id]',id=target[1])),None)
            if modal is None: continue
            title=text(first(modal,'.//h3'))
            sections=modal.xpath('.//*['+cls('modal-section')+']')
            translation,desc,stats=(contains(sections,key) for key in ('перевод','описание','характеристики'))
            matching=next((s for s in skills if s['name'].casefold()==title.casefold()),{})
            editor_skills.append(dict(label=text(first(modal,'.//h2')), name=title,
               title=text(first(translation,'.//p')) if translation is not None else matching.get('title',''),
               ru=texts(desc,'.//p | .//li') if desc is not None else matching.get('ru',[]),en=matching.get('en',[]),
               img=url(next(iter(card.xpath('.//img/@src')),''),base),
               stats=texts(stats,'.//*['+cls('stat-item')+'] | .//li') if stats is not None else matching.get('stats',[])))
        if editor_skills: p['skills']=editor_skills
        editor_traits=[]
        for card in doc.xpath('.//*[@id="about"]//section['+cls('trait-card')+']'):
            sides=card.xpath('.//div[./h4]')
            localised={text(first(side,'./h4')):texts(side,'.//p|.//li') for side in sides}
            ru=localised.get('Русский',[]); en=localised.get('English',[])
            if not (ru or en): continue
            tab=next(iter(card.xpath('preceding::h3[parent::*[@id="about"]][1]')),None)
            section=text(tab)
            group=text(first(card,'./h3'))
            editor_traits.append(dict(title=(section.replace('Трейты ','')+' · ' if section.startswith('Трейты ') else '')+group,ru=ru,en=en))
        if editor_traits:p['traits']=editor_traits
        mp=first(doc,'.//*[@id="medals"]')
        if mp is not None:
            items=[]
            for tile in mp.xpath('.//div['+cls('medal-item')+']'):
                name=text(first(tile,'.//p'))
                img=url(next(iter(tile.xpath('.//img/@src')),''),base)
                if not name: continue
                known=next((int(n) for n,md in medals.items() if md['name'].removesuffix(' Medal').casefold()==name.casefold()),None)
                items.append(dict(name=name,img=img,id=known))
            if items:p['medalSet']=dict(title=text(first(mp,'.//h3')),items=items,notes=texts(mp,'.//div['+cls('medal-info')+']//p'))
        for kind in ['trailer','gameplay']:
            media=first(doc,'.//*[@id="'+kind+'"]')
            if media is not None:p['media'].append(dict(label=text(first(media,'.//h2')) or 'Видео',url=base+'#'+kind))
    if id=='329':p['art']='assets/grades/luffy-gear5-light.png'
    (out/(id+'.json')).write_text(json.dumps(p,ensure_ascii=False,separators=(',',':'))+'\n')
    written+=1
print(f'Generated {written} profiles')
