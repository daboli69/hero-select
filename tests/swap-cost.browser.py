"""Manual selections simulated in isolated storage on a desktop."""
import sys
from playwright.sync_api import expect,sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for q in ['5v5','6v6-role','6v6-open']:
  t=b.new_page(viewport={'width':1366,'height':720})
  errors=[]
  t.on('pageerror',lambda error:errors.append(str(error)))
  t.set_default_timeout(8500)
  t.goto(sys.argv[1],wait_until='domcontentloaded')
  f=t.locator
  t.select_option('#queue',q)
  t.select_option('#current-hero','torbjorn')
  t.select_option('#match-side','defense')
  t.click('#respawn')
  t.click('[data-desk-hero=genji]')
  t.click('[data-tune=phase]:has-text("Streets")')
  expect(f('#live-plan')).to_contain_text('Fall back through streets')
  t.click('[data-tune=near]')
  expect(f('[data-tune=near]')).to_have_attribute('aria-pressed','true')
  t.click('[data-tune=ultimate]')
  expect(f('[data-tune=near]')).to_have_attribute('aria-pressed','false')
  t.click('[data-tune=phase]:has-text("Overtime")')
  expect(f('#live-plan')).to_contain_text('Deny access')
  expect(f('#break-tools')).to_be_in_viewport(ratio=1)
  t.click('#new-fight')
  expect(f('[data-tune=ultimate]')).to_have_attribute('aria-pressed','false')
  t.click('[data-tune=phase]:has-text("Overtime")')
  t.click('[data-tune=problem]:has-text("Losing supports")')
  expect(f('#live-plan')).to_contain_text('turret')
  t.click('[data-tune=near]')
  t.select_option('#current-hero','ashe')
  expect(f('[data-tune=near]')).to_have_attribute('aria-pressed','false')
  assert not errors,errors
  print(q,'verified charge states, checkpoints, overtime, peel and resets',flush=True)
  t.close()
