"""Pass, restore, and reset a suggested hero without affecting either roster."""
import sys
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for queue in ['5v5', '6v6-role', '6v6-open']:
        page = browser.new_page(viewport={'width':1366,'height':768})
        page.set_default_timeout(7000)
        page.goto(sys.argv[1],wait_until='domcontentloaded')
        f=page.locator
        f('#queue').select_option(queue)
        f('#rank').select_option('platinum')
        f('#current-hero').select_option('torbjorn')
        f('[data-desk-hero=pharah]').click()
        top=f('#current-fit [data-pass-hero]')
        if not top.count():
            top=f('#fast-swaps [data-pass-hero]').first
        expect(top).to_be_visible()
        key=top.get_attribute('data-pass-hero')
        top.click()
        expect(f(f'#current-fit [data-play="{key}"], #fast-swaps [data-play="{key}"]')).to_have_count(0)
        expect(f('#current-hero')).to_have_value('torbjorn')
        expect(f(f'#current-hero option[value="{key}"]')).to_have_count(1)
        expect(f(f'[data-desk-hero="{key}"]')).to_be_enabled()
        expect(f('#enemy-slots .filled')).to_have_count(1)
        expect(f('#passed-recommendations')).to_contain_text('Passed')
        page.reload(wait_until='domcontentloaded')
        expect(f(f'#current-fit [data-play="{key}"], #fast-swaps [data-play="{key}"]')).to_have_count(0)
        f('#passed-recommendations [data-undo-pass]').click()
        expect(f(f'#current-fit [data-play="{key}"], #fast-swaps [data-play="{key}"]')).to_have_count(1)
        expect(f('#passed-recommendations')).to_be_hidden()
        f(f'#current-fit [data-pass-hero="{key}"], #fast-swaps [data-pass-hero="{key}"]').click()
        f('#clear-enemies').click()
        expect(f('#passed-recommendations')).to_be_hidden()
        expect(f('#current-hero')).to_have_value('')
        assert page.evaluate("JSON.parse(sessionStorage.getItem('hs-match-passes')).length")==0
        print(queue,'passed recommendation dismissal, reload, undo and reset')
        page.close()
    browser.close()
