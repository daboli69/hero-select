"""Stage a daily data release. Only install snapshots after validation and tests pass."""
import datetime as dt
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SEASON = 'U2Vhc29uOlMyNk0w'
FILES = ['owtics-data','banrate-data','ranked-five','ranked-six','counterpick-data','perk-data','pair-data']

def read(folder, name):
    return json.loads((folder/(name+'.mjs')).read_text().removeprefix('export default ').strip().rstrip(';'))

def require(condition, message):
    if not condition:
        raise ValueError(message)

def validate(folder, previous):
    catalog = json.loads((folder/'catalog.json').read_text())
    maps = {m['key'] for m in catalog['maps']}
    ranks = set(catalog['ranks'])
    heroes = {h['key'] for h in catalog['heroes']}
    ow = read(folder,'owtics-data')
    bans = read(folder,'banrate-data')
    prev = read(previous,'owtics-data')
    retained = 0
    for region in ['americas','europe','asia']:
        for rank in ranks:
            tier = 'GRANDMASTER_AND_CHAMPION' if rank=='grandmaster' else rank.upper()
            ban = bans['regions'][region][rank]
            require(ban['season']==SEASON and ban['tier']==tier and set(ban['rates'])==heroes and
                    all(0<=r<=100 for r in ban['rates'].values()),'Incomplete ban table')
            for key in maps|{'all'}:
                item = ow['regions'][region][rank][key]
                old = prev['regions'][region][rank][key]
                rows = item['rows']
                require(item['season']==SEASON and item['tier']==tier and len(rows)>=40 and
                        len({r[0] for r in rows})==len(rows) and
                        all(h in heroes and 0<=wr<=100 and 0<=pr<=100 for h,wr,pr in rows),
                        f'Bad slice {region}/{rank}/{key}')
                if item.get('retrievedAt'):
                    require(rows==old['rows'] and item['retrievedAt']==old.get('retrievedAt',prev['retrievedAt']),
                            'Retained table date or values changed')
                    retained+=1
    require(retained<=len(maps)*len(ranks)*3*.25,'More than 25% of map tables failed')
    for file,mode in [('ranked-five','5V5'),('ranked-six','6V6')]:
        d=read(folder,file)
        old=read(previous,file)
        require(d['statCategory']==mode and d['gameType']=='Ranked' and d['endsOn'] is None
                and d['season']['seasonNumber']==6 and d['season']['seasonYear']==2026 and
                d['startsOn']>=old['startsOn'] and d['generatedAt']>=old['generatedAt'],'Invalid ranked window')
        for rank in ranks:
            require(len(d['ranks'][rank])>=40 and all(0<=w<=n and n>0 for n,w in d['ranks'][rank].values()),'Invalid ranked sample')
    pairs=read(folder,'pair-data')
    require(pairs['season']==SEASON and set(pairs['heroes'])==heroes,'Missing pair tables')
    for field in ['opponents','teammates']:
        observations=[(key,n,wr) for h in pairs['heroes'].values() for key,(n,wr) in h[field].items()]
        require(len(observations)>=1000 and all(k in heroes and n>0 and 0<=wr<=100 for k,n,wr in observations),'Incomplete pair data')
    require(set(read(folder,'perk-data')['heroes'])==heroes,'Missing perks')
    guide=read(folder,'counterpick-data')['ratings']
    require(len(guide)>=len(heroes)-1 and sum(map(len,guide.values()))>=2400,'Incomplete guide')
    previous_guide=read(previous,'counterpick-data')['ratings']
    for enemy, row in guide.items():
        require(enemy in heroes and row and all(k in heroes and type(v) in (int,float) and 1<=v<=9
                                                for k,v in row.items()),f'Invalid counter guide row for {enemy}')
    for enemy, row in previous_guide.items():
        if enemy in heroes:
            require(len(set(guide.get(enemy,{})) & set(row))>=.8*len(row),
                    f'Lost over 20% of existing counters against {enemy}')
    for hero in heroes:
        before=sum(hero in row for row in previous_guide.values())
        after=sum(hero in row for row in guide.values())
        require(after>=.8*before,f'Lost over 20% of existing matchups for {hero}')
        if not after or hero not in guide:
            print(f'Guide coverage missing for {hero}')
    series=json.loads((folder/'owcs-series.json').read_text())['series']
    require(len(series)>=len(json.loads((previous/'owcs-series.json').read_text())['series']),'Lost series')
    print(f'Validated {len(maps)*3*len(ranks)} maps including {retained} retained tables')

def versions(folder,changed,version):
    pattern=re.compile(r"""((?:from\s+|\b(?:src|href)=|get\()['"](?:\./)?)([\w.-]+\.(?:mjs|js|css|json))(?:\?v=\d+)?(['"])""")
    sources={p:p.read_text() for p in folder.iterdir() if p.suffix in ('.js','.mjs','.html') and p.name not in changed}
    while True:
        parents={p.name for p,s in sources.items() if any(m[2] in changed for m in pattern.finditer(s))}
        if parents<=changed:
            break
        changed.update(parents)
    for p,s in sources.items():
        updated=pattern.sub(lambda m:m[1]+m[2]+'?v='+version+m[3] if m[2] in changed else m[0],s)
        if updated!=s:
            p.write_text(updated)

def main():
    with tempfile.TemporaryDirectory() as tmp:
        base=Path(tmp)
        folder=base/'dist'
        for name in ['scripts','tests','dist']:
            shutil.copytree(ROOT/name,base/name,ignore=shutil.ignore_patterns('__pycache__'))
        env=dict(os.environ,HERO_STATS_CACHE=str(base/'cache'),HERO_STATS_REPLAY='0')
        for job in ['import-blend-data','repair-maps','import-ban-rates','import-ranked-six',
                    'import-perks','import-counterpick','import-owcs']:
            args=['season-only'] if job=='import-blend-data' else []
            subprocess.run([sys.executable,'scripts/'+job+'.py',*args],check=True,cwd=base,env=env,timeout=900)
        validate(folder,ROOT/'dist')
        changed={k+'.mjs' for k in FILES}|{'owcs-series.json'}
        versions(folder,changed,dt.datetime.now(dt.timezone.utc).strftime('%Y%m%d%H%M%S'))
        subprocess.run(['node','--test',*sorted((base/'tests').glob('*.test.mjs'))],check=True,cwd=base)
        for name in changed:
            shutil.copyfile(folder/name,ROOT/'dist'/name)

if __name__=='__main__':
    main()
