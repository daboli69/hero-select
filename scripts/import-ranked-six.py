"""Import Counterwatch's Season 6 ranked 6v6 segment only. No rolling slices."""
import json
import pathlib
import re
import urllib.request

root=pathlib.Path(__file__).resolve().parents[1]/'dist'
catalog=json.loads((root/'catalog.json').read_text())
def fetch(path):
    request=urllib.request.Request('https://d1mq7b321rqlzy.cloudfront.net/'+path,headers={'x-cw-client':'cw-stats-v1'})
    with urllib.request.urlopen(request,timeout=30) as response:
        return json.load(response)
def norm(name):
    return re.sub('[^a-z0-9]','',name.lower())
periods=fetch('a/b8200ceb531a2b9103f4f9b08bb96a96/manifest.v2.json')['stats']['periods']
ow=periods['index']['games']['Overwatch']
season=next(c for c in ow['cuts'] if c['kind']=='season' and c['seasonNumber']==6 and c['seasonYear']==2026)
segment=next(s for s in periods['segments'] if s['game']=='Overwatch' and s['statCategory']=='6V6' and s['segmentId']==season['startsOn'])
raw=fetch(segment['path'])
if raw['statCategory']!='6V6' or raw['game']!='Overwatch' or raw['startsOn']!='2026-12-09':
    raise ValueError('Wrong segment')
keys={norm(h['key']):h['key'] for h in catalog['heroes']}
ids={i:keys.get(norm(name)) for i,name,_ in ow['heroes']}
ranks={rank:{} for rank in catalog['ranks']}
for values in raw['rows']:
    row=dict(zip(raw['columns'],values))
    key=ids.get(row['heroId'])
    rank=row['division'].lower()
    if row['gameType']!='Ranked' or rank not in ranks or not key:
        continue
    n,w=row['matches'],row['wins']
    if n>0 and 0<=w<=n:
        ranks[rank][key]=[n,w]
if not all(len(rows)>=40 for rows in ranks.values()):
    raise ValueError('Incomplete ranked response')
out={k:raw[k] for k in ('startsOn','endsOn','generatedAt','statCategory','version')}
out.update(season=season,gameType='Ranked',source=segment['path'],ranks=ranks)
(root/'ranked-six.mjs').write_text('export default '+json.dumps(out,separators=(',',':'))+';\n')
print(out['generatedAt'], {r:len(rows) for r,rows in ranks.items()})
