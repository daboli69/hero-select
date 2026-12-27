"""Verify the live data view and a simulated observation with known totals."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as play:
    browser = play.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1366, 'height': 768})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(sys.argv[1], wait_until='domcontentloaded')
    page.select_option('#rank', 'platinum')
    page.click('[data-tab=meta]')
    expect(page.locator('#meta-scope')).to_contain_text('Platinum')
    expect(page.locator('#meta-coverage')).to_contain_text('completed OWCS series')
    page.select_option('#meta-map', 'numbani')
    page.select_option('#meta-hero', 'torbjorn')
    expect(page.locator('#meta-picks')).to_contain_text('map WR')
    expect(page.locator('#meta-picks')).to_contain_text('pp vs all maps')
    expect(page.locator('#meta-picks')).to_contain_text('ranked 5v5 since 2026-12-19')
    expect(page.locator('#meta-pro-rate')).to_contain_text('No verified pro pick rate')
    expect(page.locator('#meta-perks')).to_contain_text('Kit guidance')
    expect(page.locator('#meta-perks progress')).to_have_count(0)
    page.click('.meta-series summary')
    page.check('#meta-archive')
    expect(page.locator('#meta-series li').first).to_contain_text('T1 vs ZETA DIVISION')
    page.select_option('#queue', '6v6-role')
    expect(page.locator('#meta-pick-scope')).to_contain_text('pool all maps')
    expect(page.locator('#meta-picks')).to_contain_text('pooled rank WR')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('Verified real ranked map data, pooled 6v6 evidence, missing perk coverage and historical OWCS scores.')

    sample = browser.new_page()
    sample.route('**/owcs-series.json*', lambda route: route.fulfill(json={
        'retrievedAt': '2026-12-20T12:00:00Z',
        'series': [{'id':'example', 'season6':True, 'date':'2026-12-20T12:00:00Z',
                    'score':[1,0], 'teams':['Example A','Example B'], 'event':'Fixture'}],
    }))
    sample.route('**/owcs-observations.json*', lambda route: route.fulfill(json={'maps':[
        {'series':'example','map':'kings-row','complete':True,'teams':[
            {'heroes':['torbjorn'],'perks':[{'hero':'torbjorn','tier':2,'name':'Perk A'}]},
            {'heroes':['torbjorn'],'perks':[{'hero':'torbjorn','tier':2,'name':'Perk B'}]}]},
        {'series':'example','map':'kings-row','complete':True,'teams':[
            {'heroes':['torbjorn'],'perks':[{'hero':'torbjorn','tier':2,'name':'Perk A'}]},
            {'heroes':['mei']}]},
    ]}))
    sample.goto(sys.argv[1])
    sample.click('[data-tab=meta]')
    sample.select_option('#meta-hero','torbjorn')
    expect(sample.locator('#meta-pro-rate')).to_contain_text('75.0%')
    expect(sample.locator('#meta-perks')).to_contain_text('66.7% · 2/3')
    expect(sample.locator('#meta-perks')).to_contain_text('33.3% · 1/3')
    expect(sample.locator('#meta-perks progress')).to_have_count(2)
    assert sample.locator('#meta-perks progress').first.evaluate('(p)=>[p.value,p.max]')==[2,3]
    print('Verified the pro appearance and perk denominators with a simulated match feed.')
    browser.close()
