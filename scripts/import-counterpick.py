import re,json,pathlib,urllib.request,concurrent.futures,datetime,time
out=pathlib.Path(__file__).resolve().parents[1]/'dist';roster=json.load(open(out/'catalog.json'))['enemyHeroes'];aliases={'freya':'freja'}
def parse(s):
 chunks=[]
 for m in re.finditer(r'self\.__next_f\.push\((\[.*?\])\)</script>',s):
  try:
   v=json.loads(m.group(1))
   if len(v)>1 and isinstance(v[1],str):chunks.append(v[1])
  except:pass
 s=''.join(chunks)
 p=s.index('"heroId":');a=s.rfind('{',0,p);x,_=json.JSONDecoder().raw_decode(s[a:]);return x

def fetch(h):
 k=h['key'];src='freya' if k=='freja' else k
 try:
  text=urllib.request.urlopen('https://counterpickgg.com/en/heroes/'+src+'?gamemode=competitive',timeout=30).read().decode();x=parse(text)
  assert aliases.get(x['heroId'],x['heroId'])==k
  rows={aliases.get(v['counterHeroId'],v['counterHeroId']):v['rating'] for v in x['countersFor'] if isinstance(v['rating'],(int,float)) and 1<=v['rating']<=9}
  return k,rows
 except Exception as e:return k,{'error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:results=dict(ex.map(fetch,roster))
errors={k:v for k,v in results.items() if 'error' in v};print('Fetched',len(results)-len(errors),'enemy tables; errors:',errors)
if set(errors)-{'hudson'}:raise SystemExit(1)
for key in errors: results.pop(key)
data={'source':'CounterPickGG','url':'https://counterpickgg.com/?gamemode=competitive','retrievedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'General editorial matchups; not rank-, map- or platform-specific. Competitive URL controls hero statistics, not matchup ratings.','orientation':'ratings[enemy][candidate]; larger values favor the candidate. 5 is neutral; missing is unknown.','ratings':results}
(out/'counterpick-data.mjs').write_text('export default '+json.dumps(data,separators=(',',':'))+';\n');print('Stored',sum(len(x) for x in results.values()),'numeric ratings; no source descriptions copied')
