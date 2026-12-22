"""Scripted phone scenarios with the site's bundled matchup data."""
import sys
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':375,'height':720},is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.route('**/overfast-api.tekrop.fr/**',lambda route:route.abort())
    page.goto(sys.argv[1])
    find=page.locator
    search=find('#enemy-quick-search')
    expect(search).to_be_in_viewport(ratio=1)
    search.fill('rein ana genji')
    find('[data-group]').tap()
    slots=find('#enemy-slots .filled')
    expect(slots).to_have_count(3)
    expect(find('#fast-swaps [data-play]').first).to_be_in_viewport()
    search.fill('mercy sigma')
    search.press('Enter')
    expect(find('#quick-enemy-status')).to_contain_text('No changes')
    expect(slots).to_have_count(3)
    find('#undo-enemy').tap()
    expect(slots).to_have_count(0)
    find('#current-hero').select_option('torbjorn')
    find('#match-focus-toggle').tap()
    find('#enemy-start').tap()
    find('#multi-add').check()
    for key in ['pharah','mercy']:
        find(f'[data-enemy-hero="{key}"]').tap()
        expect(find('#enemy-dialog')).to_be_visible()
    find('#multi-done').tap()
    expect(slots).to_have_count(2)
    cards=find('#fast-swaps [data-play]')
    assert 1<=cards.count()<=3
    expect(cards.first).to_be_in_viewport(ratio=1)
    expect(find('#fast-swaps')).to_contain_text('Pharah')
    key=cards.first.get_attribute('data-play')
    cards.first.tap()
    expect(find('#current-hero')).to_have_value(key)
    expect(slots).to_have_count(2)
    find('#match-focus-toggle').tap()
    for queue in ['6v6-role','6v6-open']:
        find('#queue').select_option(queue)
        search.fill('monkey jq soldier 76 cass zen kiri')
        search.press('Enter')
        expect(slots).to_have_count(6)
        expect(cards.first).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    find('[data-tab=counters]').tap()
    find('#lookup-search').fill('rein ana genji')
    find('#lookup-search').press('Enter')
    expect(find('#lookup-count')).to_contain_text('3 of 6')
    assert not errors, errors
    print('Verified group names, invalid lineups, undo, multi-portrait selection and counter picks.')
    browser.close()
