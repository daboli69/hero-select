"""Exercise the desktop portrait flow on a static preview or GitHub Pages."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport=dict(width=1366,height=768))
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(sys.argv[1],wait_until='domcontentloaded')
    f=page.locator
    f('#rank').select_option('platinum')
    board=f('#team-board')
    for queue in ('5v5','6v6-role','6v6-open'):
        f('#queue').select_option(queue)
        board.scroll_into_view_if_needed()
        expect(board).to_be_in_viewport(ratio=1)
        expect(board.locator('.plan-hero')).to_have_count(5 if queue=='5v5' else 6)
        expect(board).to_contain_text('Solo tank' if queue=='5v5' else 'Off tank')
        expect(f('#ban-preview img')).to_have_count(3)
        if queue!='5v5':
            expect(f('.six-card')).to_have_count(6)
            expect(f('#top-picks')).to_contain_text('pooled 6v6 WR')
            expect(f('#ban-list')).not_to_contain_text('%')
            f('#ban-section summary').click()
            protected=f('[data-protect]').first.get_attribute('data-protect')
            f('[data-protect]').first.click()
            expect(f(f'[data-ban="{protected}"]')).to_have_count(0)
            f('[data-unprotect]').first.click()
            banned=f('[data-ban]').first.get_attribute('data-ban')
            f('[data-ban]').first.click()
            expect(f(f'#pick-view [data-play="{banned}"]')).to_have_count(0)
            f('[data-unban]').first.click()
            f('#ban-section summary').click()
        board.locator('[data-variant]').click()
        expect(board).to_contain_text('Rush')
        if queue=='6v6-open':
            expect(board).to_contain_text('1–3–2')
        board.locator('[data-variant]').click()
    f('[data-tab=carry]').click()
    expect(f('#carry-context')).to_contain_text('Both 6v6 queues pooled')
    expect(f('#carry-list .carry-card').first).to_be_visible()
    f('[data-tab=pick]').click()
    before=f('#ban-preview').inner_text()
    f('#map-open').click()
    f('#map-dialog [data-map="watchpoint-gibraltar"]').first.click()
    expect(board).to_contain_text('Winston')
    expect(board).to_contain_text('D.Va')
    assert before!=f('#ban-preview').inner_text()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    board.locator('[data-play]').first.click()
    f('#match-focus-toggle').click()
    f('#pair-open').click()
    expect(f('#pair-dialog')).to_contain_text('Winston')
    f('#pair-dialog [data-variant]').click()
    expect(f('#pair-dialog')).to_contain_text('Poke')
    # A roster portrait adds an ally. Only a deliberate alternative changes your hero.
    f('#pair-dialog .tank .plan-hero').first.click()
    choice=f('#pair-dialog .fit-options [data-play]').first
    key=choice.get_attribute('data-play')
    choice.click()
    expect(f('#pair-dialog')).not_to_be_visible()
    expect(f('#current-hero')).to_have_value(key)
    assert not errors,errors
    print('Verified 3 queues, alternate plans, bans, teammate protection and one-click pairings in Match view')
    browser.close()
