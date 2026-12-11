import sys
from datetime import date, timedelta
from playwright.sync_api import sync_playwright,expect
url=sys.argv[1].rstrip('/')+'/trainer.html'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=b.new_page()
    page.goto(url+'?hero=ana')
    expect(page.locator('#hero')).to_have_value('ana')
    page.locator('#mode').select_option('Scoped')
    expect(page.locator('#scope')).to_be_visible()
    expect(page.locator('#units')).to_contain_text('108.2 cm/360')
    page.locator('#hero').select_option('cassidy')
    expect(page.locator('#scope')).to_be_hidden()
    expect(page.locator('#units')).to_contain_text('43.3 cm/360')
    page.clock.install()
    page.locator('#go').click()
    expect(page.locator('#status')).to_contain_text('one sweep')
    page.evaluate("""document.dispatchEvent(new MouseEvent('mousemove',{movementX:3150}))""")
    page.evaluate("""document.querySelector('canvas').dispatchEvent(new MouseEvent('mousedown'))""")
    expect(page.locator('#units')).to_contain_text('315 browser counts/cm')
    for _ in range(10):
        page.locator('#go').click()
        page.clock.run_for(9100)
    expect(page.locator('#answer')).to_contain_text('Keep 4 sensitivity')
    expect(page.locator('#cassidy-range')).to_be_hidden()
    expect(page.locator('#confirm')).to_be_hidden()
    page.reload()
    page.locator('#hero').select_option('cassidy')
    expect(page.locator('#answer')).to_contain_text('Keep 4')
    page.locator('#hero').select_option('tracer')
    expect(page.locator('#answer')).to_be_empty()
    # A scripted finalist tests the form and decision logic, not human aim performance.
    page.evaluate("""localStorage.setItem('hs-training-v1:cassidy:unscoped',JSON.stringify({
        message:'Finalist 3.8 sensitivity.',baseline:4,setting:3.8,dpi:800,
    }))""")
    page.goto(url+'?hero=cassidy')
    expect(page.locator('#answer')).to_contain_text('Pending Practice Range check')
    expect(page.locator('#cassidy-range legend')).to_have_text([
        'Block 1 · Baseline 4','Block 2 · Finalist 3.8','Block 3 · Finalist 3.8','Block 4 · Baseline 4'])

    def enter_day(day, times):
        page.locator('#cassidy-range input[name="date"]').fill(day.isoformat())
        for i, ms in enumerate(times):
            page.locator(f'#cassidy-range input[name="times{i}"]').fill(' '.join([str(ms)]*6))
            page.locator(f'#cassidy-range input[name="hits{i}"]').fill('5')
        page.locator('#cassidy-range form button').click()

    yesterday=date.today()-timedelta(days=1)
    enter_day(yesterday,[700,625,630,710])
    expect(page.locator('#range-results')).to_contain_text('+77.5 ms')
    page.reload()
    expect(page.locator('#answer')).to_contain_text('Pending Practice Range check')
    expect(page.locator('#cassidy-range legend')).to_have_text([
        'Block 1 · Finalist 3.8','Block 2 · Baseline 4','Block 3 · Baseline 4','Block 4 · Finalist 3.8'])
    enter_day(yesterday,[670,750,745,675])
    expect(page.locator('#cassidy-range form [role=alert]')).to_have_text('Use a later date for Day 2.')
    enter_day(date.today(),[670,750,745,675])
    expect(page.locator('#range-results')).to_contain_text('Practice Range check passed. Try 3.8.')
    expect(page.locator('#range-results')).to_contain_text('4/4 pairs')
    page.reload()
    expect(page.locator('#range-results')).to_contain_text('+75 ms')
    expect(page.locator('#cassidy-range form')).to_have_count(0)
    page.locator('#hero').select_option('tracer')
    expect(page.locator('#cassidy-range')).to_be_hidden()
    print('Verified calibration, baseline retention, Cassidy block results, later-day gate, and saved outcome with scripted inputs')
