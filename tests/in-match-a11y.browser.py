"""Run with: python tests/in-match-a11y.browser.py <site URL>."""
import argparse
import re

from playwright.sync_api import expect, sync_playwright


def prepare(page, url):
    page.set_default_timeout(8000)
    page.add_init_script("""
        localStorage.setItem('hs-settings', JSON.stringify({
            queue: '5v5', rank: 'platinum', role: 'damage',
            map: 'kings-row', side: 'defense'
        }));
        sessionStorage.setItem('hs-current', '{"damage":"torbjorn"}');
    """)
    page.route('**/overfast-api.tekrop.fr/**', lambda route: route.abort())
    page.goto(url, wait_until='domcontentloaded')
    expect(page.locator('#current-hero')).to_have_value('torbjorn')


def keyboard(browser, url):
    page = browser.new_page()
    prepare(page, url)
    page.keyboard.press('e')
    search = page.locator('#enemy-quick-search')
    expect(search).to_be_focused()
    expect(search).to_have_attribute('role', 'combobox')
    expect(search).to_have_attribute('aria-expanded', 'false')

    search.fill('a')
    choices = page.locator('#quick-enemy-options')
    expect(choices).to_have_attribute('role', 'listbox')
    expect(search).to_have_attribute('aria-expanded', 'true')
    assert choices.get_by_role('option').count() > 1
    search.press('Enter')
    expect(page.locator('#enemy-slots .filled')).to_have_count(0)
    search.press('ArrowDown')
    first = search.get_attribute('aria-activedescendant')
    assert first
    expect(page.locator(f'[id="{first}"]')).to_have_attribute('aria-selected', 'true')
    search.press('ArrowDown')
    second = search.get_attribute('aria-activedescendant')
    assert second and second != first
    search.press('ArrowUp')
    expect(search).to_have_attribute('aria-activedescendant', first)
    search.press('Enter')
    expect(page.locator('#enemy-slots .filled')).to_have_count(1)
    expect(search).to_be_focused()
    expect(search).to_have_attribute('aria-expanded', 'false')
    assert search.get_attribute('aria-activedescendant') is None

    slot = page.locator('#enemy-slots .filled').first
    slot.focus()
    slot.press('Enter')
    expect(search).to_be_focused()
    expect(page.locator('#enemy-quick-label')).to_contain_text('Replace')
    search.fill('tracer')
    search.press('Escape')
    expect(search).to_have_value('')
    expect(search).to_have_attribute('aria-expanded', 'false')
    expect(page.locator('#enemy-quick-label')).to_have_text('Add spotted enemy')
    expect(page.locator('#enemy-slots .filled')).to_have_count(1)

    browse = page.locator('#enemy-start')
    browse.focus()
    browse.press('Enter')
    expect(page.locator('#enemy-dialog')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#enemy-dialog')).to_be_hidden()
    expect(browse).to_be_focused()
    page.locator('#settings').click()
    page.locator('#match-shortcuts').uncheck()
    page.locator('#save-settings').click()
    page.locator('[data-tab=pick]').focus()
    page.keyboard.press('e')
    expect(search).not_to_be_focused()
    assert search.get_attribute('aria-keyshortcuts') is None
    search.focus()
    search.fill('winston')
    search.press('Enter')
    expect(page.locator('#enemy-slots .filled').filter(has_text='Winston')).to_have_count(1)
    page.close()


def compact(browser, url):
    page = browser.new_page(viewport={'width': 320, 'height': 680},
                            is_mobile=True, has_touch=True)
    prepare(page, url)
    search = page.locator('#enemy-quick-search')
    expect(search).to_be_in_viewport()
    search.fill('pharah')
    page.locator('[data-quick-enemy="pharah"]').tap()
    expect(page.locator('#current-fit')).to_be_in_viewport()
    expect(page.locator('#enemy-slots .filled')).to_contain_text('Pharah')
    assert page.evaluate('document.documentElement.scrollWidth <= visualViewport.width + 1')

    expect(page.locator('#current-fit .fit-hero')).to_be_in_viewport(ratio=1)
    page.locator('#undo-enemy').tap()
    expect(page.locator('#enemy-slots .filled')).to_have_count(0)
    page.locator('[data-repeat=pharah]').tap()
    match_view = page.locator('#match-focus-toggle')
    match_view.tap()
    expect(page.locator('body')).to_have_class(re.compile(r'\bmatch-focused\b'))
    expect(search).to_be_in_viewport()
    verdict = page.locator('#match-verdict')
    expect(verdict).to_have_attribute('role', 'status')
    expect(verdict).to_contain_text('Torbjörn')
    expect(page.locator('#enemy-slots .filled')).to_contain_text('Pharah')
    page.locator('#enemy-slots .filled').tap()
    expect(search).not_to_be_focused()
    page.locator('#enemy-start').tap()
    expect(page.get_by_role('dialog', name='Replace Pharah')).to_be_visible()
    expect(page.locator('#enemy-search')).not_to_be_focused()
    page.locator('#enemy-role-filter').select_option('tank')
    expect(page.locator('[data-enemy-hero=tracer]')).to_have_count(0)
    page.locator('[data-enemy-hero=winston]').tap()
    expect(page.locator('#enemy-slots .filled')).to_have_count(1)
    expect(page.locator('#enemy-slots .filled')).to_contain_text('Winston')
    expect(verdict).to_contain_text('Winston')
    page.locator('#undo-enemy').tap()
    expect(page.locator('#enemy-slots .filled')).to_contain_text('Pharah')
    expect(verdict).to_contain_text('Pharah')
    page.locator('#enemy-slots .filled').tap()
    page.locator('#quick-remove').tap()
    page.locator('#undo-enemy').tap()
    expect(page.locator('#enemy-slots .filled')).to_contain_text('Pharah')
    page.locator('#enemy-slots .filled').tap()
    search.fill('winston')
    search.press('Enter')
    match_view.tap()
    expect(page.locator('body')).not_to_have_class(re.compile(r'\bmatch-focused\b'))
    expect(page.locator('#enemy-slots .filled')).to_contain_text('Winston')
    page.close()


def confirm_swap(browser, url):
    page = browser.new_page(viewport={'width':375, 'height':720},is_mobile=True,has_touch=True)
    page.route('**/overfast-api.tekrop.fr/**', lambda route: route.abort())
    page.goto(url)
    page.select_option('#current-hero','torbjorn')
    page.fill('#enemy-quick-search','pharah')
    page.press('#enemy-quick-search','Enter')
    swap=page.locator('#current-fit .accept-swap')
    expect(swap).to_be_in_viewport(ratio=1)
    key=swap.get_attribute('data-play')
    portrait=page.locator('.fit-hero img').get_attribute('src')
    swap.tap()
    expect(page.locator('#current-hero')).to_have_value(key)
    expect(page.locator('#enemy-slots .filled')).to_contain_text('Pharah')
    expect(page.locator('.fit-hero img')).to_have_attribute('src',portrait)
    page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('url')
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, args=['--no-sandbox'])
        keyboard(browser, args.url)
        compact(browser, args.url)
        confirm_swap(browser, args.url)
        browser.close()
    print('Verified keyboard suggestions, cancellation and focus, 320 px touch layout, Browse replacement, and Match view.')
