"""A teammate portrait must never take over the player's slot."""
import sys
from playwright.sync_api import sync_playwright,expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for queue in ('5v5','6v6-role','6v6-open'):
        t=browser.new_page(viewport=dict(width=1366,height=768))
        t.set_default_timeout(8000)
        errors=[]
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.goto(sys.argv[1],wait_until='domcontentloaded')
        t.select_option('#queue',queue)
        t.click('#map-open')
        t.click('#map-dialog [data-map=numbani]')
        t.select_option('#current-hero','torbjorn')
        if queue!='5v5':
            t.click('#match-focus-toggle')
            t.click('#pair-open')
        board=t.locator('#team-board' if queue=='5v5' else '#pair-dialog')
        def check(key):
            expect(t.locator('#current-hero')).to_have_value('torbjorn')
            expect(board.locator('.plan-hero[data-edit-slot=torbjorn]')).to_contain_text('You')
            expect(board.locator('.plan-hero[data-edit-slot="'+key+'"]')).to_contain_text('Teammate')
            expect(t.locator('#slot-dialog')).to_be_hidden()
        board.locator('.plan-hero[data-lock=winston] img').click()
        check('winston')
        dps=board.locator('.damage .plan-hero[data-lock]').first
        key=dps.get_attribute('data-lock')
        dps.locator('img').click()
        check(key)
        board.locator('.plan-hero[data-edit-slot=winston] img').click()
        t.click('[data-slot-pick=reinhardt]')
        check('reinhardt')
        board.locator('.support .edit-slot').first.click()
        t.click('[data-slot-pick=mercy]')
        check('mercy')
        assert not errors,errors
        print(queue,'Torbjörn retained through Winston, same-role ally, correction and support selection')
        t.close()
    browser.close()
