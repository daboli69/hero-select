import sys
from playwright.sync_api import expect, sync_playwright

url = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = b.new_page(viewport={'width':390,'height':700}, has_touch=True, is_mobile=True)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.clock.install()
    page.add_init_script("""if(!sessionStorage.getItem('fixture')) {
      localStorage.setItem('hs-settings','{"rank":"platinum","side":"defense","queue":"5v5"}');
      sessionStorage.setItem('hs-current','{"damage":"torbjorn"}');
      sessionStorage.setItem('fixture','1');
    }""")
    calls=[]
    def stats(route):
        calls.append(route.request.url)
        if len(calls)<=2:
            route.fulfill(json=[{'hero':'torbjorn','winrate':50,'pickrate':8}])
        else:
            route.fulfill(status=503)
    page.route('**/overfast-api.tekrop.fr/**',stats)
    page.goto(url)
    expect(page.locator('.torb-turret')).to_be_in_viewport(ratio=1)
    expect(page.locator('.torb-turret summary')).to_contain_text('Move if')
    page.locator('.torb-turret summary').tap()
    expect(page.locator('.torb-turret')).to_contain_text('0 verified fights')
    page.locator('.torb-turret summary').tap()
    page.locator('#match-side').select_option('offense')
    expect(page.locator('.torb-turret')).to_have_count(0)
    page.locator('#match-side').select_option('defense')

    page.locator('#enemy-quick-search').fill('pharah')
    page.locator('[data-quick-enemy=pharah]').tap()
    expect(page.locator('#current-fit strong').first).to_have_text('Stay on Torbjörn')
    expect(page.locator('#current-fit')).to_contain_text('turret catch')
    page.locator('[data-tab=practice]').tap()
    expect(page.locator('#practice-backups article h3')).to_have_text(['Ashe · Contest flyers','Mei · Pressure Sigma’s choke'])
    page.locator('#practice-backups [data-save=ashe]').tap()
    page.locator('[data-tab=pick]').tap()
    expect(page.locator('#current-fit strong').first).to_have_text('Consider Ashe')

    assert len(calls)==2, calls
    page.clock.fast_forward(3600001)
    page.wait_for_function("""document.querySelector('#source-freshness').textContent.includes('Refresh failed')""")
    assert len(calls)==4, calls
    page.locator('#about').tap()
    page.locator('.source-freshness summary').tap()
    expect(page.locator('#source-freshness')).to_contain_text('Exact map · Saved')
    expect(page.locator('#source-freshness')).to_contain_text('All-map tier · Saved')
    expect(page.locator('#source-freshness')).to_contain_text('manual import')
    page.locator('[data-close=about-dialog]').tap()
    page.evaluate("""() => {for(const key of ['hs-stats-s6:pc:americas:platinum:kings-row','hs-tier-s6:pc:americas:platinum']) {
       if(JSON.parse(localStorage.getItem(key)).data[0].winrate!==50) throw Error('Lost cache');
    }}""")

    page.locator('[data-tab=climb]').tap()
    page.locator('#climb-target [name=tier]').select_option('diamond')
    page.locator('#climb-target [name=division]').select_option('4')
    page.locator('#climb-target button').tap()
    form=page.locator('#climb-form')
    expect(form.locator('[name=tier]')).to_have_value('platinum')
    expect(form.locator('[name=hero]')).to_have_value('torbjorn')
    form.locator('[name=result]').select_option('win')
    form.locator('[name=division]').select_option('2')
    form.locator('[name=progress]').fill('35')
    form.locator('[name=change]').fill('21')
    form.locator('[name=swap]').select_option('ashe')
    page.clock.fast_forward(3600001)
    page.wait_for_function("document.querySelector('#source-freshness').textContent.includes('Refresh failed')")
    expect(form.locator('[name=progress]')).to_have_value('35')
    expect(form.locator('[name=swap]')).to_have_value('ashe')
    form.locator('[type=submit]').tap()
    expect(page.locator('#climb-summary')).to_contain_text('Platinum 2 · 35%')
    expect(page.locator('#climb-summary')).to_contain_text('Diamond 4')
    expect(page.locator('#climb-games')).to_contain_text('Torbjörn → Ashe')
    page.reload()
    page.locator('[data-tab=climb]').tap()
    page.locator('[data-climb-edit]').tap()
    form.locator('[name=progress]').fill('37')
    form.locator('[name=change]').fill('23')
    form.locator('[type=submit]').tap()
    expect(page.locator('#climb-summary')).to_contain_text('Platinum 2 · 37%')
    expect(page.locator('#climb-games')).to_contain_text('+23 points')
    expect(page.locator('#climb-heroes')).to_contain_text('Ashe · 1W 0L 0D')
    assert not errors, errors
    print('Verified provisional turret scope, separate backups and swaps, hourly refresh fallback, climb entry, target, reload and correction.')
