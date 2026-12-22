"""Check switch options before an opponent has been entered."""
import sys
from playwright.sync_api import sync_playwright,expect

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for queue in ('5v5','6v6-role','6v6-open'):
        t=b.new_page(viewport={'width':1366,'height':768})
        t.set_default_timeout(10000)
        errors=[]
        t.on('pageerror',lambda e:errors.append(str(e)))
        f=t.locator
        t.goto(sys.argv[1],wait_until='domcontentloaded')
        t.select_option('#queue',queue)
        t.select_option('#rank','platinum')
        t.click('#map-open')
        t.click('#map-dialog [data-map=numbani]')
        t.select_option('#current-hero','torbjorn')
        t.select_option('#match-side','offense')
        t.click('#match-focus-toggle')
        t.click('#pair-open')
        t.click('#pair-dialog [data-lock=winston]')
        choices=f('#pair-dialog .fit-options [data-play]').evaluate_all('bs=>bs.map(b=>b.dataset.play)')
        t.keyboard.press('Escape')
        strip=f('#fast-swaps')
        def keys():
            return strip.locator('[data-play]').evaluate_all('bs=>bs.map(b=>b.dataset.play)')
        expect(strip).to_be_in_viewport(ratio=1)
        expect(strip).to_contain_text('Team switches')
        expect(strip).to_contain_text('Attack')
        expect(strip).to_contain_text('map WR' if queue=='5v5' else 'pooled 6v6 WR')
        assert choices==keys() and len(choices)==3 and 'torbjorn' not in choices
        t.select_option('#match-side','defense')
        expect(strip).to_contain_text('Defense')
        # Side can change the scores without moving any hero into or out of the top three.
        assert len(keys())==3
        t.click('[data-desk-hero=pharah]')
        expect(strip).to_contain_text('Counter picks')
        t.click('[data-desk-hero=pharah]')
        expect(strip).to_contain_text('Team switches')
        expect(f('#current-hero')).to_have_value('torbjorn')
        swap=keys()[0]
        strip.locator('[data-play]').first.click()
        expect(f('#current-hero')).to_have_value(swap)
        assert swap not in keys()
        t.click('#clear-enemies')
        expect(strip).to_be_hidden()
        assert not errors,errors
        print(queue,'passed team recommendations, side, enemy, correction, explicit switch and reset')
        t.close()
    b.close()
