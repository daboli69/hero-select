"""Desktop click-only counter flow with a scripted ten-second respawn window."""
import json
import sys
from statistics import median
from time import perf_counter, sleep

from playwright.sync_api import sync_playwright, expect

results = []
with sync_playwright() as play:
    browser = play.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width, height, queue in [(1366,720,'5v5'),(960,900,'6v6-role'),(1920,1080,'6v6-open')]:
        page = browser.new_page(viewport={'width':width,'height':height})
        page.set_default_timeout(7000)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(sys.argv[1],wait_until='domcontentloaded')
        f=page.locator
        f('#queue').select_option(queue)
        portrait=lambda key:f(f'[data-desk-hero="{key}"]')
        expect(portrait('pharah')).to_be_in_viewport(ratio=1)
        expect(portrait('pharah')).to_have_text('Pharah')
        portrait('pharah').click()
        expect(f('#fast-swaps button').first).to_be_in_viewport()
        assert f('#current-hero').input_value()==''
        f('#clear-enemies').click()
        f('#current-hero').select_option('torbjorn')
        f('[data-desk-mode=ally]').click()
        portrait('reinhardt').click()
        expect(f('#desk-team-line')).to_contain_text('Reinhardt')
        expect(f('#fast-swaps')).to_contain_text('Team switches')
        f('[data-tab=meta]').click()
        start=perf_counter()
        sleep(.25)
        f('[data-tab=pick]').click()
        expect(f('[data-desk-mode=enemy]')).to_have_attribute('aria-pressed','true')
        expect(portrait('pharah')).to_be_in_viewport(ratio=1)
        sleep(.25)
        portrait('pharah').click()
        entry=perf_counter()-start
        cutoff=perf_counter()
        expect(f('#current-fit .fit-hero')).to_be_in_viewport(ratio=1)
        expect(f('#fast-swaps button').first).to_be_in_viewport(ratio=1)
        expect(f('#desk-team-line')).to_contain_text('Reinhardt')
        expect(f('#fast-swaps')).to_contain_text('Pharah')
        verdict=f('#current-fit .fit-hero strong').inner_text()
        review=perf_counter()-cutoff
        results.append({'queue':queue,'entry':round(entry,3),'verdict':round(review,3),'total':round(entry+review,3),'under_10s':entry+review<10})
        assert verdict.startswith(('Stay on ', 'Consider '))
        expect(f('#enemy-slots .filled')).to_have_count(1)
        portrait('pharah').click()
        expect(f('#fast-swaps')).to_contain_text('Team switches')
        expect(f('#current-hero')).to_have_value('torbjorn')
        assert not errors,errors
        page.close()
    browser.close()
print(json.dumps({'scripted':True,'median_seconds':median(row['total'] for row in results),'trials':results},indent=2))
