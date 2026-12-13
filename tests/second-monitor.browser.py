"""PC Match view interaction and layout regression tests. Pass a local or Pages URL."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(1366,720),(1920,1080),(960,900)]:
        page=browser.new_page(viewport=dict(width=w,height=h))
        page.set_default_timeout(5500)
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(sys.argv[1])
        f=page.locator
        f('#rank').select_option('platinum')
        f('#current-hero').select_option('torbjorn')
        f('#match-side').select_option('defense')
        f('#match-focus-toggle').click()
        def hero(key):
            return f(f'[data-desk-hero="{key}"]')
        def positions():
            return [(f(sel).bounding_box()['x'],f(sel).bounding_box()['y']) for sel in
                    ('#current-hero','#fight-map','#desk-roster','#clear-enemies')]
        original=positions()
        hero('ana').focus()
        page.keyboard.press('ArrowRight')
        assert not hero('ana').evaluate('b=>document.activeElement===b')
        page.keyboard.press('ArrowLeft')
        expect(hero('ana')).to_be_focused()
        page.keyboard.press('Enter')
        for key in ['mercy','winston','pharah','echo']:
            hero(key).click()
        assert positions()==original,(w,original,positions())
        expect(f('#enemy-slots .filled')).to_have_count(5)
        for selector in ['#current-fit .fit-hero','#fast-swaps','#desk-roster','#enemy-slots','#perk-options']:
            expect(f(selector)).to_be_in_viewport(ratio=1)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        hero('reinhardt').click()
        expect(hero('winston')).to_have_attribute('aria-pressed','false')
        expect(hero('reinhardt')).to_have_attribute('aria-pressed','true')
        f('#undo-enemy').click()
        expect(hero('winston')).to_have_attribute('aria-pressed','true')
        f('#enemy-slots .filled').filter(has_text='Echo').click()
        hero('genji').click()
        expect(f('#enemy-slots .filled')).to_have_count(5)
        assert positions()==original
        page.reload()
        expect(f('#match-focus-toggle')).to_have_text('Exit match view')
        expect(hero('genji')).to_have_attribute('aria-pressed','true')
        f('#clear-enemies').click()
        expect(f('#queue')).to_be_visible()
        f('#current-hero').select_option('cassidy')
        expect(f('#match-focus-toggle')).to_have_text('Exit match view')
        hero('pharah').click()
        f('#match-focus-toggle').click()
        expect(f('#counter-results [data-play]').first).to_be_visible()
        page.reload()
        expect(f('#match-focus-toggle')).to_have_text('Match view')
        assert not errors,errors
        print('Verified',w,h,flush=True)
        page.close()
    browser.close()
