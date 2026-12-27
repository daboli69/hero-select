"""Build numeric, dated source snapshots for instant local recommendations.
Uses public OWTICS route data and Counterwatch's published stats artifacts.
Does not store or reproduce either site's explanatory prose or artwork.
"""
import json, pathlib, re, subprocess, concurrent.futures, datetime, unicodedata, urllib.request, os
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'dist';CAT=json.load(open(OUT/'catalog.json'));CACHE=pathlib.Path(os.environ.get('HERO_STATS_CACHE','/tmp/hero-blend-import'));CACHE.mkdir(exist_ok=True)
def norm(s):return ''.join(c for c in unicodedata.normalize('NFKD',s).lower() if c.isalnum() and not unicodedata.combining(c))
HERO={norm(h['key']):h['key'] for h in CAT['enemyHeroes']};MAP={norm(m['name']):m['key'] for m in CAT['maps']}
def unflatten(a):
 memo={}
 def dec(i):
  if i<0 or i>=len(a):return None
  if i in memo:return memo[i]
  v=a[i]
  if isinstance(v,dict):
   out={};memo[i]=out
   for k,val in v.items():out[dec(int(k[1:])) if k.startswith('_') else k]=dec(val)
   return out
  if isinstance(v,list):
   if v and isinstance(v[0],str):return {'type':v[0],'value':[dec(x) if isinstance(x,int) and x>=0 else x for x in v[1:]]}
   out=[];memo[i]=out;out.extend(dec(x) for x in v);return out
  return v
 return dec(0)
def curl(url):
 r=subprocess.run(['curl','--fail','-sS','-L','--retry','2','--max-time','30','-A','Mozilla/5.0',url],capture_output=True)
 if r.returncode:raise RuntimeError('Public source request failed: '+url)
 return r.stdout.decode()
def query_data(route,name):
 if 'dehydratedState' in route:
  return next(q['state']['data'] for q in route['dehydratedState']['queries'] if q['queryKey'][0]==name)
 return route.get('data',route).get('statistics',route.get('data',route))

EXPECTED_SEASON='U2Vhc29uOlMyNk0w'  # Season 6 launch split
REGIONS={'americas':'AMER','europe':'EU','asia':'ASIA'}
def fetch_ow(job):
 region,rank,mapkey=job;tier='GRANDMASTER_AND_CHAMPION' if rank=='grandmaster' else rank.upper();path='map/'+mapkey if mapkey else 'hero';url='https://owtics.gg/en-US/'+path+'.data?region='+REGIONS[region]+'&tier='+tier
 cache=CACHE/(region+'-'+rank+'-'+(mapkey or 'all')+'.json')
 try:
  if os.environ.get("HERO_STATS_REPLAY")=="1" and cache.exists():d=json.load(open(cache))
  else:
   raw=curl(url);a=json.JSONDecoder().raw_decode(raw)[0];x=unflatten(a);route=x['app/routes/map.$slug' if mapkey else 'app/routes/hero']['data'];d=route;cache.write_text(json.dumps(d))
  data=query_data(d,'GetMapBySlug' if mapkey else 'GetHeroesStatistics')
  rates=data['mapBySlug']['heroRates'] if mapkey else data['heroesRatesOverview']
  f=rates['filter'];assert f['tier']==tier and f['region']==REGIONS[region],f
  measurements=rates['result'].get('measurements',[]);rows=[]
  if not mapkey:
   measurements=[{'hero':v['hero'],**t} for v in rates['result'].get('tierSpread',[]) for t in v['tiers'] if t['tier']==tier]
  for v in measurements:
   key=HERO.get(norm(v['hero']['slug']))
   if key and isinstance(v.get('winRate'),(int,float)) and isinstance(v.get('pickRate'),(int,float)):rows.append([key,v['winRate'],v['pickRate']])
  assert rows
  if f['season']['id']!=EXPECTED_SEASON:raise ValueError('Older season: '+f['season']['id'])
  return region,rank,mapkey or 'all',{'rows':rows,'tier':tier,'season':f['season']['id']}
 except Exception as e:return region,rank,mapkey or 'all',{'error':str(e)}
if __name__=='__main__':
 import sys
 if len(sys.argv)>1 and sys.argv[1]=='probe':
  print(fetch_ow(('americas','gold',None)));raise SystemExit
 jobs=[(region,rank,m['key']) for region in REGIONS for rank in CAT['ranks'] for m in CAT['maps']]
 result={r:{} for r in REGIONS};errors=[];n=0
 with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
  for region,rank,mapkey,rows in ex.map(fetch_ow,jobs):
   n+=1
   if 'error' in rows:errors.append((region,rank,mapkey,rows['error']))
   else:result[region].setdefault(rank,{})[mapkey]=rows
   if n%100==0:print('OWTICS',n,'/',len(jobs),flush=True)
 if errors:print('Unimported source slices:',len(errors),errors[:8],flush=True)
 out={'source':'OWTICS','url':'https://owtics.gg/en-US/map','retrievedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'family':'Blizzard official data; correlated with OverFast. No separate platform dimension published. Excluded for console.','regions':result}
 # The hero page publishes all tier spreads in one exact-region response.
 for region in REGIONS:
  a=json.JSONDecoder().raw_decode(curl('https://owtics.gg/en-US/hero.data?region='+REGIONS[region]+ '&tier=GOLD&mode=COMPETITIVE'))[0]
  d=query_data(unflatten(a)['app/routes/hero']['data'],'GetHeroesStatistics')['heroesRatesOverview']
  assert d['filter']['region']==REGIONS[region] and d['filter']['mode']=='COMPETITIVE'
  if d['filter']['season']['id']!=EXPECTED_SEASON:raise ValueError('Unexpected season')
  for rank in CAT['ranks']:
   tier='GRANDMASTER_AND_CHAMPION' if rank=='grandmaster' else rank.upper();rows=[]
   for v in d['result']['tierSpread']:
    key=HERO.get(norm(v['hero']['slug']));t=next((t for t in v['tiers'] if t['tier']==tier),None)
    if key and t:rows.append([key,t['winRate'],t['pickRate']])
   assert rows;result[region][rank]['all']={'rows':rows,'tier':tier,'season':d['filter']['season']['id']}
 # Keep the last valid season slice when upstream returns stale or missing data.
 target=OUT/'owtics-data.mjs'
 if errors and target.exists():
  old=json.loads(target.read_text().removeprefix('export default ').strip().rstrip(';'))
  for region,rank,key,_ in errors:
   record=old['regions'].get(region,{}).get(rank,{}).get(key)
   if record and record.get('season')==EXPECTED_SEASON and record.get('rows'):
    result[region][rank][key]={**record,'retrievedAt':record.get('retrievedAt',old['retrievedAt'])}
 if n==len(errors) or os.environ.get("HERO_STATS_REPLAY")=="1":
  raise ValueError('No fresh map import. Existing snapshot left intact.')
 (OUT/'owtics-data.mjs').write_text('export default '+json.dumps(out,separators=(',',':'))+';\n')
 print('OWTICS snapshot saved;',n-len(errors),'valid exact-filter slices',flush=True)
 if 'season-only' in sys.argv:raise SystemExit
 # Counterwatch public numeric artifacts, all candidates, not just top-three heroes.
 manifest_url='https://d1mq7b321rqlzy.cloudfront.net/a/b8200ceb531a2b9103f4f9b08bb96a96/manifest.v2.json'
 headers={'x-cw-client':'cw-stats-v1'}
 manifest=json.load(urllib.request.urlopen(urllib.request.Request(manifest_url,headers=headers),timeout=30))
 formats={'5V5':{},'6V6':{}}
 for sl in manifest['stats']['slices']:
  if sl['game']!='Overwatch' or sl['statCategory'] not in formats or sl['division'].lower() not in CAT['ranks']:continue
  req=urllib.request.Request('https://d1mq7b321rqlzy.cloudfront.net/'+sl['path'],headers=headers);x=json.load(urllib.request.urlopen(req,timeout=30));x['current']=[v for v in x['current'] if v['game_type']=='All'];ids={v['hero_id']:HERO.get(norm(v['hero_raw_name'])) for v in x['current']};maps={};globalRows={}
  for v in x['current']:
   key=ids.get(v['hero_id']);mk=MAP.get(norm(v['map_name']));n=v['total_matches'];wr=v['win_rate']
   if not key or not mk or not isinstance(wr,(int,float)) or not 0<=wr<=1:continue
   globalRows.setdefault(key,[0,0]);globalRows[key][0]+=wr*n;globalRows[key][1]+=n
   if n>=80:maps.setdefault(mk,{})[key]={'rate':round((wr*n+200)/(n+400)*100,3),'sample':round(n,1)}
  baseline={k:{'rate':round((w+200)/(n+400)*100,3),'sample':round(n,1)} for k,(w,n) in globalRows.items() if n>=80}
  pairs={}
  for v in x['counterScores']:
   key=ids.get(v['hero_id']);enemy=ids.get(v['opponent_hero_id']);score=v.get('counter_score');users=v.get('distinct_users',0)
   if key and enemy and users>=50 and isinstance(score,(int,float)):pairs.setdefault(enemy,{})[key]={'score':score,'users':users}
  synergies={}
  for v in x['synergies']:
   hero=ids.get(v['hero_id']);ally=ids.get(v['ally_hero_id']);n=v['total_matches'];rate=v['win_rate']
   if not hero or not ally or hero==ally or n<200 or not isinstance(rate,(int,float)) or not 0<=rate<=1:continue
   if hero not in baseline or ally not in baseline:continue
   # Adjust the difference from the pair's expected baseline toward zero for small samples.
   a=baseline[hero]['rate']/100;b=baseline[ally]['rate']/100
   expected=(a*b)/(a*b+(1-a)*(1-b))
   lift=round((rate-expected)*n/(n+400)*100,2)
   for k,j in [(hero,ally),(ally,hero)]:
    old=synergies.setdefault(k,{}).get(j)
    if old is None or n>old[1]:synergies[k][j]=[lift,round(n,1)]
  formats[sl['statCategory']][sl['division'].lower()]={'generatedAt':x['generatedAt'],'synergyDate':x.get('sourceStamps',{}).get('synergies'),'maps':maps,'baseline':baseline,'matchups':pairs,'synergies':synergies}
 for format_key,filename in [('5V5','community-full.mjs'),('6V6','community-6v6.mjs')]:
  ranks=formats[format_key]
  assert set(ranks)==set(CAT['ranks']), (format_key, list(ranks))
  out={'source':'Counterwatch','url':'https://www.counterwatch.gg/stats/overwatch/maps','scope':f'Community {format_key.lower()}; all game types; selected tier; no region or platform split.','retrievedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'ranks':ranks}
  (OUT/filename).write_text('export default '+json.dumps(out,separators=(',',':'))+';\n')
  print(format_key,'community map, rank and matchup snapshot saved',flush=True)
