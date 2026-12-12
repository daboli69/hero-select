"""Scripted scoreboard scenarios. Run with Python Playwright and Chromium."""
import argparse
import json
import statistics
from collections import defaultdict
from time import perf_counter, sleep
from playwright.sync_api import expect, sync_playwright

CASES = {
    'one enemy': [('winston', 'win', False)],
    'gradual lineup': [('winston', 'win', False), ('genji', 'ge', False), ('kiriko', 'ki', False)],
    'correct a pick': [('genji', 'ge', False), ('pharah', 'ph', True)],
}
DEVICE = {
    'desktop keyboard': dict(viewport={'width': 1280, 'height': 800}),
    'phone touch': dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True),
}

def trial(page, build, device, steps):
    desktop = device == 'desktop keyboard'
    page.add_init_script("""(() => {
        localStorage.setItem('hs-settings', JSON.stringify({
          role:'damage',rank:'gold',map:'kings-row',queue:'5v5',platform:'pc',region:'americas',side:'defense'
        }));
        sessionStorage.setItem('hs-current', '{"damage":"cassidy"}');
        sessionStorage.setItem('hs-allies', '["ana"]');
    })()""")
    page.route('**/overfast-api.tekrop.fr/**', lambda route: route.abort())
    page.goto(ARGS.url, wait_until='domcontentloaded')
    expect(page.locator('#current-hero')).to_have_value('cassidy')
    # Equal synthetic pacing for physical actions in both builds.
    def action(operation):
        sleep(.25)
        operation()

    phases = defaultdict(float)
    actions = 0
    input_errors = 0
    preexisting = set()
    start = perf_counter()
    for enemy, query, replace in steps:
        access = perf_counter()
        if replace:
            chosen = page.locator('#enemy-slots .filled').filter(has_text='Genji')
            action(chosen.click if desktop else chosen.tap)
            actions += 1
        elif desktop and (build == 'baseline' or not preexisting):
            action(lambda: page.keyboard.press('e'))
            actions += 1
        elif not desktop:
            control = page.locator('#enemy-start' if build == 'baseline' else '#enemy-quick-search')
            action(control.tap)
            actions += 1
        phases['get to search'] += perf_counter()-access

        search = page.locator('#enemy-search' if build == 'baseline' else '#enemy-quick-search')
        typed = perf_counter()
        search.press_sequentially(query, delay=80)
        phases['type search'] += perf_counter()-typed
        actions += len(query)
        commit = perf_counter()
        if desktop:
            action(lambda: search.press('Enter'))
        else:
            result = page.locator(f'[data-enemy-hero="{enemy}"]' if build == 'baseline' else f'[data-quick-enemy="{enemy}"]')
            action(result.tap)
        actions += 1
        phases['commit pick'] += perf_counter()-commit
        if replace:
            preexisting.discard('genji')
        preexisting.add(enemy)
        actual = set(page.evaluate("JSON.parse(sessionStorage.getItem('hs-enemies') || '[]').filter(Boolean)"))
        input_errors += len(preexisting.symmetric_difference(actual))
        inspect = perf_counter()
        expect(page.locator('#current-fit strong').first).to_be_visible()
        verdict = page.locator('#current-fit strong').first.inner_text()
        assert verdict.strip()
        reason = page.locator('#current-fit .fit-hero p').filter(has_text='enemies rated').first
        expect(reason).to_be_visible()
        assert reason.inner_text().strip()
        phases['verdict available'] += perf_counter()-inspect
    return {'seconds':round(perf_counter()-start, 3), 'inputs':actions, 'input_errors':input_errors,
            'phase_seconds':{k:round(v, 3) for k,v in phases.items()}}

def run():
    results = []
    with sync_playwright() as runtime:
        browser = runtime.chromium.launch(executable_path=ARGS.chromium, args=['--no-sandbox'])
        for device, options in DEVICE.items():
            for scenario, steps in CASES.items():
                for _ in range(ARGS.repeats):
                    page = browser.new_page(**options)
                    results.append({'device':device,'scenario':scenario,**trial(page, ARGS.build, device, steps)})
                    page.close()
        browser.close()
    print(json.dumps({
        'build':ARGS.build,
        'median_seconds':statistics.median(row['seconds'] for row in results),
        'over_25_seconds':sum(row['seconds']>25 for row in results),
        'input_errors':sum(row['input_errors'] for row in results),
        'trials':results,
    }, indent=2))

def verify():
    rosters = {
        '5v5': ['winston', 'genji', 'pharah', 'kiriko', 'mercy'],
        '6v6-role': ['winston', 'dva', 'genji', 'pharah', 'kiriko', 'mercy'],
        '6v6-open': ['winston', 'dva', 'genji', 'pharah', 'tracer', 'kiriko'],
    }

    with sync_playwright() as runtime:
        browser = runtime.chromium.launch(executable_path=ARGS.chromium, args=['--no-sandbox'])
        page = browser.new_page(**DEVICE['phone touch'])
        page.route('**/overfast-api.tekrop.fr/**', lambda route: route.abort())
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        pending_snapshot = []
        page.on("request", lambda req: pending_snapshot.append(req.url) if req.url.endswith("snapshot.json") else None)
        page.goto(ARGS.url, wait_until="domcontentloaded")
        expect(page.locator('#queue')).to_have_value('5v5')
        page.locator('#rank').select_option('platinum')
        page.locator('#map-open').click()
        expect(page.locator('#map-dialog')).to_be_visible()
        assert not pending_snapshot
        page.locator('#map-search').fill('blizzard world')
        page.locator('[data-map="blizzard-world"]').first.click()
        page.locator('#match-side').select_option('defense')
        search = page.locator('#enemy-quick-search')

        def enter(enemy):
            page.locator('#enemy-quick-search').fill(enemy)
            page.locator(f'[data-quick-enemy="{enemy}"]').tap()

        def actual_lineup(queue):
            key = 'hs-enemies' if queue == '5v5' else 'hs-enemies:'+queue
            return set(page.evaluate(
                "key => JSON.parse(sessionStorage.getItem(key) || '[]').filter(Boolean)", key))

        for queue, enemies in rosters.items():
            page.locator('#queue').select_option(queue)
            expect(page.locator('#map-label')).to_have_text('Blizzard World')
            expect(page.locator('#rank')).to_have_value('platinum')
            expect(page.locator('#match-side')).to_have_value('defense')
            page.locator('#current-hero').select_option('cassidy')
            page.evaluate('scrollTo(0, 0)')
            expect(page.locator('#live-match #enemy-quick-search')).to_be_in_viewport()
            team = page.locator('.match-team').filter(has=page.locator('#ally-start'))
            if team.get_attribute('open') is None:
                team.locator('summary').click()
            page.locator('#ally-start').click()
            page.locator('#enemy-search').fill('soldier')
            page.locator('[data-enemy-hero="soldier-76"]').click()
            expect(page.locator('#ally-chips')).to_contain_text('Soldier')
            search.fill('wi')
            search.press('Enter')
            expect(page.locator('#quick-enemy-status')).to_have_text('Choose a result or keep typing.')
            assert not actual_lineup(queue)
            enter('hudson')
            expect(page.locator('#current-fit')).to_contain_text('0 of 1 enemies rated for Cassidy')
            expect(page.locator('#current-fit strong').first).to_have_text('Stay on Cassidy')
            expect(page.locator('#current-fit p').first).to_contain_text('Hudson')
            expect(page.locator('#current-fit strong').first).to_be_in_viewport()
            page.locator('#enemy-slots .filled').filter(has_text='Hudson').tap()
            expect(page.locator('#enemy-quick-label')).to_have_text('Replace Hudson')
            enter(enemies[0])
            assert actual_lineup(queue) == {enemies[0]}
            expect(page.locator('#current-fit')).to_contain_text('1 of 1 enemies rated for Cassidy')
            verdict = page.locator('#current-fit strong').first.inner_text()
            if verdict.startswith('Consider '):
                assert verdict == 'Consider '+page.locator('#counter-results h3').first.inner_text()
                expect(page.locator('#current-fit p').first).to_contain_text('Winston')
            else:
                assert verdict == 'Stay on Cassidy'
            for enemy in enemies[1:]:
                enter(enemy)
            assert actual_lineup(queue) == set(enemies)
            expect(page.locator('#enemy-context')).to_have_text(f'{len(enemies)}/{len(enemies)} spotted')
            search.fill('sombra')
            expect(page.locator('#quick-enemy-status')).to_contain_text('No available hero matches')
            search.press('Escape')
            evidence = page.locator('#current-fit summary')
            evidence.tap()
            expect(page.locator('#current-fit details')).to_contain_text('soldier-76')
            expect(page.locator('#current-fit details')).to_contain_text('Counterwatch')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

            expected = page.evaluate("""async ({queue, enemies}) => {
                const {recommend}=await import('./recommend.mjs?v=30');
                const {getSidePlan}=await import('./counter-lookup.mjs?v=30');
                const catalog=await (await fetch('catalog.json')).json();
                const state={queue,role:'damage',rank:'platinum',platform:'pc',region:'americas',map:'blizzard-world'};
                const result=recommend({
                  state,heroes:catalog.heroes,comp:enemies,allies:['soldier-76'],
                  sidePlan:hero=>getSidePlan(hero,'defense','hybrid')
                });
                return result.picks.find(pick=>pick.hero.key!=='cassidy').hero.name;
            }""", {'queue':queue, 'enemies':enemies})
            expect(page.locator('#counter-results h3').first).to_have_text(expected)
            page.locator('#enemy-slots .filled').filter(has_text='Kiriko').tap()
            page.locator('#quick-remove').tap()
            assert actual_lineup(queue) == set(enemies)-{'kiriko'}
            page.locator('[data-repeat="kiriko"]').tap()
            assert actual_lineup(queue) == set(enemies)
            expect(page.locator('#train-hero')).to_have_attribute('href','trainer.html?hero=cassidy')

        page.locator('#counter-team').click()
        expect(page.locator('#lookup-side')).to_have_value('defense')
        expect(page.locator('#lookup-role')).to_have_value('damage')
        page.locator('[data-tab="pick"]').click()
        expect(page.locator('#perk-context')).to_have_text('Suggested perks · Cassidy')
        expect(page.locator('#perk-options .perk-tier strong')).to_have_text(['Bang Bang', 'Silver Bullet'])
        expect(page.locator('#perk-options small')).to_have_text(['Kit suggestion','Kit suggestion'])
        page.locator('#current-hero').select_option('hudson')
        expect(page.locator('#perk-context')).to_have_text('Suggested perks · Hudson')
        expect(page.locator('#perk-options .perk-tier strong')).to_have_text(['Storm Protection', 'Static Recharge'])
        expect(page.locator('#perk-options small')).to_have_text(['Kit suggestion', 'Kit suggestion'])
        page.locator('#current-hero').select_option('')
        expect(page.locator('#perk-panel')).to_be_hidden()
        page.locator('#clear-enemies').click()
        expect(page.locator("#top-picks [data-play]")).to_have_count(0)
        page.locator("#current-hero").select_option("cassidy")
        expect(page.locator('#live-match #enemy-quick-search')).to_be_in_viewport()
        expect(page.locator('#perk-panel')).to_be_visible()
        expect(page.locator('#perk-options .perk-tier strong')).to_have_count(2)
        assert not errors, errors

        familiar = browser.new_page(**DEVICE['phone touch'])
        familiar.route('**/overfast-api.tekrop.fr/**', lambda route: route.abort())
        familiar.add_init_script("""if (!localStorage.getItem('hs-pool')) {
            localStorage.setItem('hs-pool', '["mei","ashe","ana"]');
            localStorage.setItem('hs-settings', '{"rank":"gold","map":"kings-row","side":"defense"}');
        }""")
        familiar.goto(ARGS.url)
        for queue in rosters:
            familiar.locator('#queue').select_option(queue)
            familiar.locator('#current-hero').select_option('cassidy')
            search = familiar.locator('#enemy-quick-search')
            search.fill('winston')
            familiar.locator('[data-quick-enemy="winston"]').tap()
            fit = familiar.locator('#current-fit')
            expect(fit).to_contain_text('Practice pool')
            if queue == '5v5':
                expect(fit.locator('strong').first).to_have_text('Consider Mei')
                expect(familiar.locator('#counter-results h3').first).to_have_text('Torbjörn')
            else:
                assert fit.locator('strong').first.inner_text() in {'Consider Mei','Consider Ashe','Stay on Cassidy'}
            assert not familiar.locator('#counter-only-pool').is_checked()
            familiar.locator('#enemy-slots .filled').filter(has_text='Winston').tap()
            search.fill('hudson')
            familiar.locator('[data-quick-enemy="hudson"]').tap()
            familiar.reload()
            expect(familiar.locator('#queue')).to_have_value(queue)
            expect(familiar.locator('#rank')).to_have_value('gold')
            expect(familiar.locator('#map-label')).to_have_text('King’s Row')
            expect(familiar.locator('#match-side')).to_have_value('defense')
            expect(familiar.locator('#current-hero')).to_have_value('cassidy')
            expect(fit.locator('strong').first).to_have_text('Stay on Cassidy')
            expect(fit).to_contain_text('0 of 1 enemies rated for Cassidy')
        compact = browser.new_page(viewport={'width':390,'height':700}, is_mobile=True, has_touch=True)
        compact.route('**/overfast-api.tekrop.fr/**', lambda route: route.abort())
        compact.goto(ARGS.url)
        first_pick = compact.locator('#top-picks [data-play]').first
        expect(compact.locator('#map-open')).to_be_in_viewport(ratio=1)
        expect(first_pick).to_be_in_viewport(ratio=1)
        compact.locator('#enemy-shortcut').tap()
        expect(compact.locator('#enemy-quick-search')).to_be_focused()
        first_pick.tap()
        compact.evaluate('scrollTo(0,0)')
        expect(compact.locator('#live-match #current-hero')).to_be_in_viewport(ratio=1)
        compact.locator('#current-hero').select_option('cassidy')
        compact.locator('#enemy-quick-search').fill('winston')
        compact.locator('[data-quick-enemy="winston"]').tap()
        expect(compact.locator('#current-fit')).to_be_in_viewport(ratio=1)
        expect(compact.locator('#match-side')).to_be_in_viewport(ratio=1)
        expect(compact.locator('#perk-options')).to_be_in_viewport(ratio=1)
        compact.locator('#match-side').select_option('offense')
        compact.locator('#fight-map').tap()
        compact.locator('#map-search').fill('oasis')
        compact.locator('[data-map="oasis"]').first.tap()
        expect(compact.locator('#fight-map')).to_have_text('Oasis')
        expect(compact.locator('#enemy-slots .filled')).to_have_count(1)
        expect(compact.locator('#match-side')).to_have_value('offense')
        compact.locator('#live-match #clear-enemies').tap()
        expect(compact.locator('#setup-playing #current-hero')).to_have_value('')
        expect(compact.locator('#map-label')).to_have_text('Oasis')
        print('Verified first-screen setup, map picks and in-match controls on a compact phone.')
        print('Verified practical pool verdict and corrections after reload in all queues.')
        print('Verified all queues, map/rank/side and team fit, partial lineups, corrections, evidence, and perks.')
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('url')
    parser.add_argument('build',choices=['baseline','revised'])
    parser.add_argument('--repeats',type=int,default=3)
    parser.add_argument('--chromium',default='/usr/bin/chromium')
    parser.add_argument('--verify',action='store_true',help='Verify the revised match workflow.')
    ARGS = parser.parse_args()
    if ARGS.verify:
        verify()
    else:
        run()
