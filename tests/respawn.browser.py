"""Scoreboard simulations. Touch input, scroll steps and decision deadlines are scripted."""
import argparse
import json
from statistics import median
from time import perf_counter, sleep

from playwright.sync_api import sync_playwright

MS_PER_KEY = 80
ACTION_DELAY = .25
CASES = {
    'single enemy': (8, [('winston', 'win', None)]),
    'gradual lineup': (20, [('winston', 'win', None), ('genji', 'ge', None), ('kiriko', 'ki', None)]),
    'correct entry': (8, [('genji', 'ge', None), ('pharah', 'ph', 'genji')]),
}
DEVICES = {
    'desktop': dict(viewport={'width': 1280, 'height': 800}),
    'compact phone': dict(viewport={'width': 390, 'height': 700}, has_touch=True, is_mobile=True),
}


def show(page, locator):
    """A replayed scroll gesture moves at most 75% of one viewport per step."""
    gestures = 0
    while True:
        position = locator.evaluate("""el => {
            const {top, bottom} = el.getBoundingClientRect();
            return top < 0 ? -1 : bottom > innerHeight ? 1 : 0;
        }""")
        if not position:
            return gestures
        assert gestures < 8, 'Target could not be reached'
        sleep(ACTION_DELAY)
        page.evaluate('direction => scrollBy(0, direction * Math.floor(innerHeight * .75))', position)
        gestures += 1


def attempt(page, url, steps, budget, touch, practical):
    page.add_init_script("""(() => {
        localStorage.setItem('hs-settings', JSON.stringify({
          role:'damage',rank:'gold',map:'kings-row',queue:'5v5',platform:'pc',region:'americas',side:'defense'
        }));
        sessionStorage.setItem('hs-current', '{"damage":"cassidy"}');
        sessionStorage.setItem('hs-allies', '["ana"]');
    })()""")
    if practical:
        page.add_init_script("localStorage.setItem('hs-pool','[\"cassidy\",\"mei\",\"ashe\"]')")
    page.route('**/overfast-api.tekrop.fr/**', lambda route: route.abort())
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function("document.querySelector('#current-hero').value === 'cassidy'")
    page.evaluate('scrollTo(0, 0)')
    search = page.locator('#enemy-quick-search')
    entry = review = access = 0.0
    entry_scrolls = review_scrolls = errors = filter_uses = 0
    filter_time = 0.0
    expected = set()
    for enemy, prefix, wrong_enemy in steps:
        start = perf_counter()
        target = page.locator(f'.filled[aria-label*="{wrong_enemy.capitalize()}"]') if wrong_enemy else search
        if wrong_enemy or touch:
            entry_scrolls += show(page, target)
            sleep(ACTION_DELAY)
            (target.tap if touch else target.click)()
        elif not search.evaluate("el => el === document.activeElement"):
            sleep(ACTION_DELAY)
            page.keyboard.press('e')
        access += perf_counter() - start
        search.press_sequentially(prefix, delay=MS_PER_KEY)
        sleep(ACTION_DELAY)
        if touch:
            choice = page.locator(f'[data-quick-enemy="{enemy}"]')
            entry_scrolls += show(page, choice)
            choice.tap()
        else:
            search.press('Enter')
        entry += perf_counter() - start
        if wrong_enemy:
            expected.remove(wrong_enemy)
        expected.add(enemy)
        actual = set(page.evaluate("JSON.parse(sessionStorage.getItem('hs-enemies') || '[]').filter(Boolean)"))
        errors += len(expected.symmetric_difference(actual))
        start = perf_counter()
        verdict = page.locator('#current-fit .fit-hero strong').first
        reason = page.locator('#current-fit .fit-hero p').first
        review_scrolls += show(page, verdict)
        review_scrolls += show(page, reason)
        answer = verdict.inner_text().strip()
        if practical and answer.startswith('Consider ') and answer.removeprefix('Consider ') not in {'Mei','Ashe'}:
            filter_start = perf_counter()
            filter_uses += 1
            toggle = page.locator('#counter-only-pool').locator('..')
            review_scrolls += show(page, toggle)
            sleep(ACTION_DELAY)
            (toggle.tap if touch else toggle.click)()
            review_scrolls += show(page, verdict)
            review_scrolls += show(page, reason)
            filter_time += perf_counter() - filter_start
            answer = verdict.inner_text().strip()
        if practical:
            assert answer in {'Stay on Cassidy','Consider Mei','Consider Ashe'}, answer
        assert answer and reason.inner_text().strip()
        review += perf_counter() - start
    return dict(entry=entry, entry_access=access, find_verdict=review, total=entry + review,
                entry_scrolls=entry_scrolls, review_scrolls=review_scrolls, errors=errors,
                filter_time=filter_time, filter_uses=filter_uses,
                window=budget, missed_window=entry + review > budget)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('url')
    parser.add_argument('--practical', action='store_true', help='Require a named swap from a seeded practice pool.')
    parser.add_argument('--repeats', type=int, default=3)
    args = parser.parse_args()
    results = []
    with sync_playwright() as player:
        browser = player.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        for device, opts in DEVICES.items():
            for name, (budget, steps) in CASES.items():
                for _ in range(args.repeats):
                    page = browser.new_page(**opts)
                    results.append(dict(device=device, case=name, **attempt(page, args.url, steps, budget, opts.get('has_touch', False), args.practical)))
                    page.close()
        browser.close()
    print(json.dumps({'median_total': median(row['total'] for row in results),
                      'over_25': sum(row['total'] > 25 for row in results),
                      'missed_window': sum(row['missed_window'] for row in results),
                      'errors': sum(row['errors'] for row in results),
                      'trials': results}, indent=2))


if __name__ == '__main__':
    main()
