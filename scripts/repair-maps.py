"""Recover stale slices from same-season hero pages. Never mix dates within a map."""
import concurrent.futures
import json
import pathlib
import runpy

root = pathlib.Path(__file__).resolve().parents[1]
blend = runpy.run_path(str(root/'scripts/import-blend-data.py'))
perks = runpy.run_path(str(root/'scripts/import-perks.py'))
path = root/'dist/owtics-data.mjs'
snapshot = json.loads(path.read_text().removeprefix('export default ').strip().rstrip(';'))
slugs = perks['source_slugs']()
keys = [h['key'] for h in blend['CAT']['heroes']]
jobs = {}
for region, tiers in snapshot['regions'].items():
    for rank, slices in tiers.items():
        missing = [m['key'] for m in blend['CAT']['maps'] if m['key'] not in slices or slices[m['key']].get('retrievedAt')]
        if missing:
            jobs[region, rank] = missing

def fetch(job):
    region, rank, key = job
    tier = snapshot['regions'][region][rank]['all']['tier']
    code = blend['REGIONS'][region]
    slug = slugs[blend['norm'](key)]
    try:
        raw = blend['curl'](f'https://owtics.gg/en-US/hero/{slug}.data?region={code}&tier={tier}')
        d = blend['unflatten'](json.JSONDecoder().raw_decode(raw)[0])
        h = blend['query_data'](d['app/routes/hero.$slug']['data'],'GetHeroBySlug')['heroBySlug']
        stats = h['mapStats']
        f = stats['filter']
        if h['slug']!=slug or f['tier']!=tier or f['season']['id']!=blend['EXPECTED_SEASON'] or f['region']!=code:
            return {}
        return {v['map']['slug']:[key,v['winRate'],v['pickRate']] for v in stats['result']['measurements']
                if v['region']==code and 0<=v['winRate']<=100 and 0<=v['pickRate']<=100}
    except (KeyError,TypeError,RuntimeError,ValueError):
        return {}

count=0
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
    for (region,rank),maps in jobs.items():
        slices = snapshot['regions'][region][rank]
        data = list(executor.map(fetch, [(region,rank,k) for k in keys]))
        for m in maps:
            rows = [d[m] for d in data if m in d]
            previous = {r[0] for r in slices.get(m,{}).get('rows',[])}
            if len(rows)>=40 and previous.issubset({r[0] for r in rows}):
                slices[m] = dict(rows=rows,season=blend['EXPECTED_SEASON'],tier=slices['all']['tier'],via='hero')
                count+=1
        print(region, rank, 'recovered',sum(slices.get(m,{}).get('via')=='hero' and not slices[m].get('retrievedAt') for m in maps),'of',len(maps),flush=True)
print('Recovered',count,'complete map tables')
path.write_text('export default '+json.dumps(snapshot,separators=(',',':'))+';\n')
