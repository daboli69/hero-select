"""Check that players can choose any role, with separate real and legacy ladders."""
import sys
from playwright.sync_api import expect, sync_playwright

url = sys.argv[1]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390,'height':700},is_mobile=True,has_touch=True)
    page.route('**/overfast-api.tekrop.fr/**',lambda route:route.abort())
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))

    def tab(view):
        page.locator(f'[data-tab={view}]').tap()

    def log(result, progress):
        form=page.locator('#climb-form')
        form.locator('[name=result]').select_option(result)
        form.locator('[name=progress]').fill(str(progress))
        form.locator('[name=change]').fill('20' if result=='win' else '-20')
        form.locator('[type=submit]').tap()
        expect(page.locator('#climb-message')).to_have_text('Match saved.')

    page.goto(url)
    page.locator('#tank').tap()
    page.locator('#rank').select_option('silver')
    expect(page.locator('#top-picks [data-play]').first).to_be_visible()
    page.locator('#current-hero').select_option('reinhardt')
    expect(page.locator('#live-match #match-focus-toggle')).to_be_visible()
    page.locator('#enemy-quick-search').fill('pharah')
    page.locator('[data-quick-enemy=pharah]').tap()
    expect(page.locator('#current-fit')).to_contain_text('Reinhardt')
    tab('practice')
    expect(page.locator('#practice-main')).to_have_value('reinhardt')
    expect(page.locator('#practice-backups h2')).to_have_text('Reinhardt backups to practice')
    expect(page.locator('#practice-backups article').first).to_be_visible()
    page.locator('#practice-main').select_option('winston')

    tab('climb')
    expect(page.locator('#climb-track')).to_contain_text('5v5 Role Queue · Tank')
    expect(page.locator('#climb-form [name=hero]')).to_have_value('reinhardt')
    log('win',34)
    expect(page.locator('#climb-games')).to_contain_text('Reinhardt')

    page.locator('#support').tap()
    page.locator('#rank').select_option('platinum')
    expect(page.locator('#climb-track')).to_contain_text('5v5 Role Queue · Support')
    expect(page.locator('#climb-games')).to_contain_text('No matches logged')
    page.locator('#climb-form [name=hero]').select_option('ana')
    log('loss',22)
    expect(page.locator('#climb-games')).to_contain_text('Ana')
    expect(page.locator('#climb-games')).not_to_contain_text('Reinhardt')
    tab('practice')
    page.locator('#practice-main').select_option('ana')
    expect(page.locator('#practice-backups h2')).to_have_text('Ana backups to practice')

    page.locator('#tank').tap()
    expect(page.locator('#rank')).to_have_value('silver')
    expect(page.locator('#practice-main')).to_have_value('winston')

    tab('climb')
    page.locator('#queue').select_option('6v6-open')
    expect(page.locator('#climb-track')).to_contain_text('Open Queue')
    expect(page.locator('#climb-games')).to_contain_text('No matches logged')
    page.locator('#climb-form [name=hero]').select_option('sigma')
    page.locator('#climb-form [name=swap]').select_option('ana')
    log('win',51)
    page.locator('#support').tap()
    expect(page.locator('#climb-games')).to_contain_text('Sigma → Ana')
    page.locator('#queue').select_option('6v6-role')
    expect(page.locator('#climb-track')).to_contain_text('6v6 Role Queue')
    expect(page.locator('#climb-games')).to_contain_text('No matches logged')
    page.locator('#climb-form [name=hero]').select_option('kiriko')
    log('win',13)
    page.reload()
    tab('climb')
    expect(page.locator('#climb-games')).to_contain_text('Kiriko')
    page.locator('#queue').select_option('5v5')
    expect(page.locator('#climb-games')).to_contain_text('Ana')
    expect(page.locator('#climb-games')).not_to_contain_text('Kiriko')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors

    friend=browser.new_page()
    friend.route('**/overfast-api.tekrop.fr/**',lambda route:route.abort())
    friend.add_init_script("""if(!localStorage.getItem('hs-climb-v1'))localStorage.setItem('hs-climb-v1', JSON.stringify({
        entries:[{id:'old',role:'damage',map:'kings-row',hero:'cassidy',result:'win',
          rank:{tier:'gold',division:3,progress:45},change:21,at:'2026-12-10T09:00:00Z'}],
        targets:{damage:{tier:'platinum',division:3,progress:0}}
    }))""")
    friend.goto(url)
    friend.locator('[data-tab=climb]').click()
    expect(friend.locator('#climb-summary')).to_contain_text('Platinum 3')
    expect(friend.locator('#climb-games')).to_contain_text('Cassidy')
    expect(friend.locator('#climb-games')).not_to_contain_text('Ana')
    friend.locator('#queue').select_option('6v6-role')
    expect(friend.locator('#climb-games')).to_contain_text('No matches logged')
    browser.close()
print('Verified playable tanks, independent role preferences, general practice backups, all Climb ladders, and legacy data.')
