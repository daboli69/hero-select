"""Verify the 5v5 pairing board follows the confirmed tank and preserves the player."""
import sys
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1366,'height':768})
    page.goto(sys.argv[1], wait_until='domcontentloaded')
    page.click('#pair-open-setup')
    expect(page.locator('#pair-dialog .tank .plan-hero')).to_have_count(1)
    page.keyboard.press('Escape')
    page.select_option('#current-hero','torbjorn')
    page.click('#pair-open')
    board=page.locator('#pair-dialog')
    expect(board.locator('.tank .plan-hero')).to_have_count(1)
    for old,new,style,support in [
        ('reinhardt','winston','Dive','Ana'),
        ('winston','sigma','Poke','Baptiste'),
    ]:
        board.locator(f'.tank .edit-slot[data-edit-slot="{old}"]').click()
        page.click(f'[data-slot-pick="{new}"]')
        expect(board.locator('.plan-intro h3')).to_contain_text(style)
        expect(board.locator('.support')).to_contain_text(support)
        expect(board.locator('.damage .confirmed')).to_contain_text('Torbjörn')
        expect(board.locator('.tank .confirmed')).to_have_count(1)
    expect(board.locator('.fit-source')).to_contain_text('after you enter opponents')
    page.select_option('#pairing-side','offense')
    expect(board.locator('.plan-intro')).to_contain_text('Attack')
    attack=board.locator('.damage .plan-hero b').all_text_contents()
    page.select_option('#pairing-side','defense')
    expect(board.locator('.plan-intro')).to_contain_text('Defense')
    defense=board.locator('.damage .plan-hero b').all_text_contents()
    assert attack!=defense
    expect(board.locator('.tank .confirmed')).to_contain_text('Sigma')
    expect(board.locator('.damage .confirmed')).to_contain_text('Torbjörn')
    page.keyboard.press('Escape')
    expect(page.locator('#current-hero')).to_have_value('torbjorn')
    expect(page.locator('#match-side')).to_have_value('defense')
    print('Verified 5v5 pairing changes as the confirmed solo tank changes.')
    browser.close()
