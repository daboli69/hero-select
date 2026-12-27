"""Run the PC match workflow and verify what New match keeps and clears."""
import sys
from playwright.sync_api import expect,sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height,queue in [(1366,768,'5v5'),(1920,1080,'6v6-role'),(1366,768,'6v6-open')]:
        page=browser.new_page(viewport=dict(width=width,height=height))
        page.set_default_timeout(8000)
        page.route('**/overfast-api.tekrop.fr/**',lambda route:route.abort())
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(sys.argv[1])
        f=page.locator
        f('#queue').select_option(queue)
        f('#rank').select_option('platinum')
        f('#current-hero').select_option('torbjorn')
        f('#match-side').select_option('defense')
        page.evaluate('scrollTo(0,0)')
        def portrait(hero):
            return f('[data-desk-hero="'+hero+'"]')
        for hero in ['pharah','mercy','winston']:
            expect(portrait(hero)).to_be_in_viewport(ratio=1)
            portrait(hero).click()
            expect(portrait(hero)).to_have_attribute('aria-pressed','true')
        expect(f('#enemy-slots .filled')).to_have_count(3)
        portrait('winston').click()
        expect(f('#enemy-slots .filled')).to_have_count(2)
        page.keyboard.press('e')
        expect(f('#enemy-quick-search')).to_be_focused()
        page.keyboard.type('rein ana')
        page.keyboard.press('Enter')
        expect(f('#enemy-slots .filled')).to_have_count(4)
        for selector in ['#clear-enemies','#current-fit .fit-hero','#fast-swaps .pick-actions:first-child [data-play]','#match-focus-toggle']:
            expect(f(selector)).to_be_in_viewport(ratio=1)
        assert f('#current-fit').bounding_box()['x'] > f('#desk-roster').bounding_box()['x']
        f('#match-focus-toggle').click()
        f('#clear-enemies').click()
        expect(f('#current-hero')).to_have_value('')
        expect(f('#enemy-slots .filled')).to_have_count(0)
        expect(f('#match-side')).to_have_value('any')
        expect(f('#rank')).to_have_value('platinum')
        expect(f('#queue')).to_have_value(queue)
        expect(f('#fast-swaps')).to_be_hidden()
        f('[data-tab=counters]').click()
        f('#lookup-search').fill('ana rein')
        f('#lookup-search').press('Enter')
        f('#counters-view [data-restart]').click()
        expect(f('#lookup-selection button')).to_have_count(0)
        expect(f('#map-open')).to_be_visible()
        f('[data-tab=climb]').click()
        f('#climb-target [type=submit]').click()
        history=page.evaluate("localStorage.getItem('hs-climb-v1')")
        assert history
        f('#climb-view [data-restart]').click()
        expect(f('#map-open')).to_be_visible()
        assert page.evaluate("localStorage.getItem('hs-climb-v1')")==history
        assert not errors,errors
        print(width, height,queue,'PC flow and reset verified',flush=True)
        page.close()
    browser.close()
