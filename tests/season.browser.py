"""Verify actual published season metadata, displayed values and stale-cache isolation."""
import sys
from playwright.sync_api import expect,sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=1366,height=768))
    page.set_default_timeout(7000)
    page.add_init_script("""localStorage.setItem('hs-settings',JSON.stringify({rank:'platinum',role:'damage',map:'kings-row'}));
    for(const key of ['hs-stats-s6:pc:americas:platinum:kings-row','hs-tier-s6:pc:americas:platinum'])
      localStorage.setItem(key,JSON.stringify({fetchedAt:new Date().toISOString(),data:[{hero:'torbjorn',winrate:99.9,pickrate:98.7,banrate:99.8}]}));
    localStorage.setItem('hs-climb-v1',JSON.stringify({targets:{},entries:[{id:'old',role:'damage',at:'2026-11-30T12:00:00Z',rank:{tier:'gold',division:2,progress:20},result:'loss',hero:'torbjorn'}]}));""")
    requests=[]
    page.on('request',lambda r:requests.append(r.url))
    page.goto(sys.argv[1])
    f=page.locator
    expect(f('#data-status')).to_contain_text('Season 6')
    page.evaluate("""()=>{window.publishedModule=name=>{
      const url=performance.getEntriesByType('resource').find(r=>r.name.includes('/'+name+'.mjs?'))?.name;
      if(!url)throw Error('Missing live module '+name);
      return import(url);
    }}""")
    checks=page.evaluate("""async ()=>{
      const ow=(await publishedModule('owtics-data')).default;
      const bans=(await publishedModule('banrate-data')).default;
      const slices=Object.values(ow.regions).flatMap(r=>Object.values(r).flatMap(t=>Object.values(t)));
      const tiers=Object.values(bans.regions).flatMap(r=>Object.values(r));
      const region=ow.regions.americas.platinum;
      return [slices.length,tiers.length,[...new Set([...slices,...tiers].map(x=>x.season))],
       ...['kings-row','all'].map(k=>region[k].rows.find(r=>r[0]==='torbjorn')[1].toFixed(1)+'%')];
    }""")
    dates=page.evaluate("""async ()=>{
      const ow=(await publishedModule('owtics-data')).default;
      const six=(await publishedModule('ranked-six')).default;
      return [ow.retrievedAt.slice(0,10), six.generatedAt.slice(0,10),
        ow.regions.americas.bronze.colosseo.retrievedAt?.slice(0,10)];
    }""")
    assert dates[0]>='2026-12-27' and dates[1]>='2026-12-27',dates
    assert dates[2] is None or dates[2]<=dates[0],dates
    assert checks[:3]==[768,24,['U2Vhc29uOlMyNk0w']],checks
    row=f('#ranking tr').filter(has_text='Torbjörn')
    expect(row.locator('td:nth-child(3),td:nth-child(4)')).to_have_text(checks[3:])
    f('#current-hero').select_option('torbjorn')
    f('[data-desk-hero=pharah]').click()
    expect(f('#perk-options')).not_to_contain_text('OWCS')
    expect(f('#current-fit')).to_contain_text('General CounterPickGG advice')
    f('#queue').select_option('6v6-role')
    expect(f('#top-picks [data-play]')).to_have_count(6)
    expect(f('#top-picks')).to_contain_text('pooled 6v6 WR')
    expect(f('#ranking tr')).to_have_count(0)
    expect(f('#data-status')).to_contain_text('both queues')
    f('[data-tab=season]').click()
    f('#patch-search').fill('Torbjörn')
    expect(f('#patch-results')).to_contain_text('Deploy Turret · Damage 12 → 11')
    f('[data-tab=pick]').click()
    f('#queue').select_option('5v5')
    f('[data-tab=season]').click()
    f('#patch-search').fill('Junker Queen')
    expect(f('#patch-results')).to_contain_text('Carnage · Cooldown 7 → 9 seconds')
    f('[data-tab=climb]').click()
    expect(f('#climb-games')).to_contain_text('No matches logged')
    assert page.evaluate("JSON.parse(localStorage.getItem('hs-climb-v1')).entries.length")==1
    assert not any(any(x in url for x in ['community-full','community-6v6','overfast-api','snapshot.json']) for url in requests)
    print('Verified seasonal tables, Platinum Torbjörn, old caches, 6v6 and archived logs',checks)
    browser.close()
