"""Fetch dated, exact-region and exact-tier OWTICS official ban-rate snapshots."""
import json,datetime,importlib.util,pathlib,concurrent.futures
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('blend',ROOT/'scripts/import-blend-data.py');blend=importlib.util.module_from_spec(spec);spec.loader.exec_module(blend)
def fetch(region):
 raw=blend.curl('https://owtics.gg/en-US/hero.data?region='+blend.REGIONS[region]+'&tier=GOLD&mode=COMPETITIVE');a=json.JSONDecoder().raw_decode(raw)[0];d=blend.query_data(blend.unflatten(a)['app/routes/hero']['data'],'GetHeroesStatistics')['heroesRatesOverview'];f=d['filter'];assert f['region']==blend.REGIONS[region] and f['mode']=='COMPETITIVE'
 if f["season"]["id"]!=blend.EXPECTED_SEASON:raise ValueError("Unexpected ban season")
 result={}
 for rank in blend.CAT['ranks']:
  tier='GRANDMASTER_AND_CHAMPION' if rank=='grandmaster' else rank.upper();rows={}
  for v in d['result']['tierSpread']:
   key=blend.HERO.get(blend.norm(v['hero']['slug']));t=next((t for t in v['tiers'] if t['tier']==tier),None);rate=t.get('banRate') if t else None
   if key and isinstance(rate,(int,float)) and 0<=rate<=100:rows[key]=rate
  assert rows
  result[rank]={'tier':tier,'season':f['season']['id'],'rates':rows}
 return region,result
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:regions=dict(ex.map(fetch,blend.REGIONS))
data={'source':'OWTICS / official Overwatch','url':'https://owtics.gg/en-US/hero','retrievedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'Competitive, all maps, selected region and tier. No separate platform dimension published; excluded for console. Grandmaster includes Champion.','regions':regions}
(ROOT/'dist/banrate-data.mjs').write_text('export default '+json.dumps(data,separators=(',',':'))+';\n');print('Imported measured ban rates:',len(regions),'regions ×',len(blend.CAT['ranks']),'tiers ×',len(regions['americas']['gold']['rates']),'heroes')
print('Gold Americas examples:',{k:regions['americas']['gold']['rates'][k] for k in ['doomfist','ana','pharah']})
