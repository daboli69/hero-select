"""Display observed Season 6 pairs alongside the actual player and swap options."""
import sys
from playwright.sync_api import expect,sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=browser.new_page(viewport={'width':1366,'height':720})
    t.set_default_timeout(6500)
    errors=[]
    t.on('pageerror',lambda e: errors.append(str(e)))
    f=t.locator
    t.goto(sys.argv[1],wait_until='domcontentloaded')
    f('#rank').select_option('platinum')
    f('#current-hero').select_option('torbjorn')
    expect(f('#pair-stats')).to_be_hidden()
    f('[data-desk-mode=ally]').click()
    f('[data-desk-hero=sigma]').click()
    f('[data-desk-mode=enemy]').click()
    f('[data-desk-hero=mauga]').click(button='right')
    expect(f('#pair-stats')).to_be_in_viewport(ratio=1)
    f('#pair-stats').click()
    expect(f('#pair-table thead')).to_contain_text('Torbjörn')
    expect(f('#pair-table tbody tr')).to_have_count(2)
    expect(f('#pair-table tbody tr').first).to_contain_text('Mauga')
    expect(f('#pair-table tbody tr').last).to_contain_text('Sigma')
    expect(f('#pair-table')).to_contain_text('queue are unspecified')
    assert f('#pair-table th[scope=col]').count()>1
    assert t.evaluate('document.querySelector("#pair-table").scrollWidth<=document.querySelector("#pair-table").clientWidth')
    t.keyboard.press('Escape')
    f('[data-desk-hero=winston]').click()
    f('#pair-stats').click()
    expect(f('#pair-table tbody')).not_to_contain_text('Mauga')
    t.keyboard.press('Escape')
    f('#clear-enemies').click()
    expect(f('#pair-stats')).to_be_hidden()
    assert not errors,errors
    print('Verified player, alternatives, ally, priority, correction and reset.')
