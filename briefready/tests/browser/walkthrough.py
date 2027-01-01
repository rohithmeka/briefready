"""Walks through the site in a real browser and writes docs/BROWSER_TESTS.md from what happened.
Setup once:  pip install playwright && playwright install chromium
Run:         python tests/browser/walkthrough.py
It starts the site twice by itself: with a stand-in for Gemini (port 3100) and with no AI key (port 3101)."""
import asyncio, os, pathlib, subprocess, sys, time, urllib.request
from datetime import datetime, timezone
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
GO = 'button:text-is("Continue")'
SITE, NOKEY, FAKE = 'http://localhost:3100/', 'http://localhost:3101/', 'http://localhost:4010/'
AI, BASIC = 'button:has-text("Review with AI")', 'button:has-text("Basic review")'
rows, errors, group = [], [], ''

def check(passed, did, expected):
    rows.append((group, did, expected, bool(passed))); print('PASS' if passed else 'FAIL', did, '->', expected)
def fake(path): return urllib.request.urlopen(FAKE + path).read().decode()

async def main():
  global group
  async with async_playwright() as p:
    b = await p.chromium.launch(); version = b.version
    cx = await b.new_context(viewport={'width': 1280, 'height': 860}, permissions=['clipboard-read', 'clipboard-write'])
    g = await cx.new_page(); g.on('pageerror', lambda e: errors.append(str(e))); g.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    state = lambda: g.inner_text('.state')
    async def sample(name, button):
      if await g.is_visible('#restart'): await g.click('#restart')
      await g.click('text=' + name); await g.click(GO); await g.click(button); await g.wait_for_selector('.state')
    async def answer(key, text): await g.fill(f'[id="a-{key}"]', text); await g.press(f'[id="a-{key}"]', 'Enter')
    async def reply():
      if not await g.is_visible('text=Use a sample reply'): await g.click('text=Paste the client’s whole reply')
      await g.click('text=Use a sample reply'); await g.click('text=Match to questions'); await g.click('text=Save these answers')

    group = 'Bad and unusual input'
    await g.goto(SITE); await g.click(GO)
    check('Paste the client' in await g.inner_text('.error'), 'Press Continue with an empty box', 'A message says what to paste')
    await g.fill('#text', 'asdf qwer zxcv'); await g.click(GO)
    check('does not look like' in await g.inner_text('.error'), 'Paste nonsense', 'A message says it is not a project request')
    await g.click('text=Review it anyway'); await g.click(BASIC)
    check('0 of 11' in await state(), 'Review the nonsense anyway', 'Nothing is settled, and the page does not break')
    for v in ['questions', 'sites', 'brief']: await g.click('#tab-' + v)
    check(not errors, 'Open every tab with no information', 'No blank page and no script error')
    await g.click('#restart'); await g.fill('#text', ('We need a website with a gallery, maybe later. ' * 270)[:12000]); await g.click(GO); await g.click(BASIC)
    for v in ['questions', 'sites', 'brief']: await g.click('#tab-' + v)
    check('Brief: draft' in await g.inner_text('#app'), 'Review 12,000 characters and open every tab', 'All tabs open')
    await g.click('#restart'); await g.fill('#text', 'Website for my shop <img src=x onerror="window.hacked=1">'); await g.click(GO); await g.click(BASIC)
    check(not await g.evaluate('window.hacked'), 'Paste HTML with a script inside', 'It is shown as text and does not run')

    group = 'Private details'
    await g.click('#restart'); await g.fill('#text', 'Website for my shop. Call 9876543210. password: abc123'); await g.click(GO)
    check(await g.locator(AI).is_disabled() and await g.locator(BASIC).is_disabled(), 'Paste a message with a password', 'Both reviews are blocked until it is removed')
    await g.click('text=Remove it from'); await g.fill('#hideword', 'shop'); await g.click('button:text-is("Hide")'); await g.click(AI); await g.wait_for_selector('.state')
    seen = fake('seen'); check('9876543210' not in seen and 'abc123' not in seen and 'shop' not in seen, 'Remove the password, hide the word “shop”, and review', 'The AI never receives the phone number, password or hidden word')

    group = 'Bakery example, from paste to Ready'
    fake('mode/ok'); await sample('Bakery website', AI); t = await state()
    check('3 confirmed' in t and '2 requested' in t and '3 unclear' in t and '7 missing' in t, 'Review the bakery message', '3 confirmed, 5 open (2 requested, 3 unclear), 7 missing, as in the Round 1 plan')
    check('payment gateway' not in await g.inner_text('#app'), 'The stand-in AI invents “secure payment gateway”', 'It appears nowhere')
    await g.click('#tab-questions'); await g.click('text=Copy these five questions'); c = await g.evaluate('navigator.clipboard.readText()')
    check('message you, pay on the website' in c and '5. ' in c and '6. ' not in c, 'Copy the questions', 'Five questions, most important first')
    await answer('deadline', 'soon'); check('not an exact date' in await g.inner_text('.question .error'), 'Answer the deadline with “soon”', 'Refused, with the reason')
    await answer('deadline', '31 February'); check('does not exist' in await g.inner_text('.question .error'), 'Answer with “31 February”', 'Refused: the date does not exist')
    await reply(); check('Core settled' in await state() and '5 of 11' in await state(), 'Paste the first client reply', 'Core settled, 5 of 11')
    await reply(); check('10 of 11' in await state() and 'Ready' not in await g.inner_text('.state strong'), 'Paste the second reply, which ends with “you decide”', '10 of 11, not ready')
    await g.fill('#c-care', 'No care after launch'); await g.click('text=Save my choice'); check('10 of 11' in await state(), 'Write the builder’s choice', 'Still not ready')
    await g.click('text=The client said OK'); check('Ready to build' in await state(), 'Record the client’s OK', 'Ready')
    await g.click('#tab-sites'); check('Both builders would now deliver the same job' in await g.inner_text('#app'), 'Open Two builders', 'Both drawings match')
    await g.click('#tab-brief'); await g.click('text=Copy the brief'); c = await g.evaluate('navigator.clipboard.readText()')
    check('PROJECT BRIEF (ready)' in c and 'Client, by WhatsApp' in c and 'To be confirmed' not in c, 'Copy the brief', 'Every line has its source')

    group = 'Editing'
    e = g.locator('textarea[data-edit]').first; await e.fill('Website with secure online payment'); await e.blur()
    check('Builder’s note' in await g.inner_text('.brief'), 'Reword a confirmed line', 'It becomes a builder’s note')
    await g.click('text=Put the client’s words back'); check('Put the client' not in await g.inner_text('.brief'), 'Put the client’s words back', 'The line is Confirmed again')
    e = g.locator('textarea[data-edit]').nth(1); await e.fill('Home and shop'); await e.blur()
    check('Ready' not in await g.inner_text('.state strong'), 'Reword the page list after Ready', 'The brief is no longer ready')

    group = 'When the AI has problems'
    for mode, falls in [('down', True), ('junk', True), ('old', False), ('slow', False)]:
      fake('mode/' + mode); await g.click('#restart'); await g.click('text=Bakery website'); await g.click(GO); await g.dblclick(AI); await g.wait_for_selector('.state')
      name = {'down': 'The AI is down', 'junk': 'The AI sends nonsense', 'old': 'The AI refuses the newer request format', 'slow': 'The AI takes 3 seconds'}[mode]
      check(('did not answer' in await g.inner_text('#app')) == falls, name + ', and the button is double-clicked', 'A basic review opens and says why' if falls else 'The full review opens')
    fake('mode/ok'); n = await cx.new_page(); n.on('pageerror', lambda e: errors.append(str(e))); await n.goto(NOKEY); await n.click('text=Bakery website'); await n.click(GO); await n.wait_for_selector('text=AI review is not available')
    check(await n.locator(AI).is_disabled(), 'Open a site with no AI key', 'AI review is off and the page says so')
    await n.click(BASIC); await n.click('.item button:has-text("Confirm")'); check('1 confirmed' in await n.inner_text('.state'), 'Use the basic review there and confirm a phrase', 'It works without any AI')

    group = 'One vague line'
    await sample('One vague line', BASIC); await g.click('#tab-questions')
    while await g.locator('.question button.opt').count(): await g.locator('.question button.opt').first.click()
    check('Ready' not in await g.inner_text('.state strong'), 'Only click the offered readings', 'Never reaches Ready')
    for k, v in {'features': 'Contact form and map', 'page_list': 'Home, about and contact', 'deadline': '15 January', 'approval': 'I approve, two rounds', 'budget': '₹9,000'}.items():
      if await g.locator(f'[id="a-{k}"]').count(): await answer(k, v)
    if await g.locator('text=Show the other').count(): await g.click('text=Show the other')
    while await g.locator('.question button.opt').count(): await g.locator('.question button.opt').first.click()
    check('Ready to build' in await state(), 'Give real answers', 'Reaches Ready')

    group = 'Suggestions to leave out'
    await sample('Bakery website', AI); await g.click('#tab-questions'); await g.click('text=Show the other')
    for k in ['care', 'approval', 'budget']: await g.locator(f'.question:has([id="a-{k}"]) >> text=Not needed for this job').click()
    await g.click('text=Copy the second message'); check('leave it out of this job' in await g.evaluate('navigator.clipboard.readText()'), 'Mark three decisions “Not needed” and copy', 'The client is asked to agree')
    check('0 of 11' in await state(), 'Before the client agrees', 'Nothing is settled')
    await g.click('text=OK to all 3'); check('3 of 11' in await state(), 'Record one OK for all three', '3 of 11')
    await answer('page_list', 'Those three and a gallery'); await g.click('#tab-sites'); check('Gallery' in await g.locator('.sites').inner_html(), 'Name an extra page in an answer', 'It appears in both drawings')

    group = 'Projects that are not websites'
    await sample('Gym logo', BASIC); check(await g.locator('#tab-sites').count() == 0 and 'of 5 decisions' in await state(), 'Review the gym logo', 'Five questions, no drawings')

    broke = len(errors); await g.route('**/api/review', lambda r: r.fulfill(json={'items': [{'quote': q, 'topic': t, 'stance': s} for q, t, s in [('logo for my gym', 'deliverable', 'wanted'), ('by 20 January', 'deadline', 'wanted'), ('Black and gold', 'look', 'wanted'), ('Something bold', 'look', 'unsure')]]}) if r.request.method == 'POST' else r.continue_())
    await sample('Gym logo', AI); await g.click('#tab-questions'); await g.click('#tab-brief'); await g.wait_for_timeout(200)
    check(len(errors) == broke and 'Something bold' in await g.inner_text('.brief') and await g.locator('#tab-brief[aria-current]').count() == 1, 'Review the gym logo with the AI and open every tab', 'Every tab opens, and “Something bold” is listed as open'); await g.unroute('**/api/review')

    group = 'Phone and keyboard'
    m = await b.new_page(viewport={'width': 375, 'height': 740}); await m.goto(SITE); await m.click('text=Bakery website'); await m.click(GO); await m.click(BASIC)
    for v, name in [('review', 'Review'), ('questions', 'Questions'), ('sites', 'Two builders'), ('brief', 'Brief')]:
      await m.click('#tab-' + v); check(await m.evaluate('document.documentElement.scrollWidth') <= 375, f'{name} on a 375-pixel screen', 'No sideways scrolling')
    k = await b.new_page(); await k.goto(SITE)
    async def tab_to(text):
      for _ in range(80):
        await k.keyboard.press('Tab')
        if text in await k.evaluate('document.activeElement.innerText || ""'): await k.keyboard.press('Enter'); return True
    done = [await tab_to(t) for t in ['Bakery website', 'Continue', 'Basic review', 'Confirm']]
    check(all(done) and '1 confirmed' in await k.inner_text('.state'), 'Paste to first Confirm with the keyboard only', 'Every step can be reached')
    group = 'Requests that pull against each other'
    await g.set_viewport_size({'width': 1280, 'height': 860}); await g.goto(SITE)
    await g.fill('#text', 'Website for my tiffin service. No login. Customers should see their past orders. Budget is Rs 20,000.'); await g.click(GO); await g.click(BASIC); await g.wait_for_selector('.state')
    seen = await g.inner_text('#app'); check('1 possible conflict' in await state() and 'No login, but personal pages' in seen and 'Customers should see their past orders' in await g.inner_text('.conflicts'), 'Ask for no login, and for past orders', 'A possible conflict shows both sentences and the reason')
    await g.click('#tab-questions'); await g.click('button:has-text("By a code or a private link, without an account")'); await g.click('#tab-brief')
    check('conflict' not in await state() and 'By a code or a private link, without an account' in await g.inner_text('.brief'), 'Record which side the client chose', 'The point is settled and both sentences stay in the brief with the answer')
    await g.click('#restart'); await g.fill('#text', subprocess.run(['node', '--input-type=module', '-e', "import { PARADOX } from './tests/long.js'; process.stdout.write(PARADOX)"], cwd=ROOT, capture_output=True, text=True).stdout)
    await g.click(GO); await g.click(BASIC); await g.wait_for_selector('.state'); fits = []
    await g.set_viewport_size({'width': 375, 'height': 800})
    for v in ['review', 'questions', 'sites', 'brief']: await g.click('#tab-' + v); fits.append(await g.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    check('8 possible conflicts' in await state() and '0 of 7' in await state() and all(fits), 'Review a 10,300-character request for a worldwide system on a phone', '8 possible conflicts, no questions about logo or pages, and nothing wider than the screen')

    group = 'Finding the way without help'
    fake('mode/ok'); await g.set_viewport_size({'width': 1280, 'height': 860}); await g.goto(SITE); await g.click(GO)
    check('Try an example' in await g.inner_text('#app') and await g.locator('.path [aria-current]').inner_text() == '1\nPaste the message', 'Open the site for the first time', 'Five numbered steps, and examples to try')
    await sample('Bakery website', AI); await g.click('#message mark:has-text("ASAP")'); check('What date do you need it live' in await g.inner_text('.item.hot'), 'Click the phrase “ASAP” in the message', 'Its point opens, with the question to ask')
    await g.click('.item.hot .ask button'); check('What date do you need it live' in await g.inner_text('.question.hot') and await g.locator('#tab-questions[aria-current]').count() == 1, 'Press Answer beside it', 'The same question opens, ready for the answer')
    await g.click('.chip.gm'); check('Nobody mentioned this' in await g.inner_text('.hot'), 'Click the count “7 missing”', 'The missing points open')
    for want in ['Ask the client', 'Get the brief']: await g.click('.guide button'); check(want in await g.inner_text('nav.tabs [aria-current]'), 'Press only the “What to do now” button', f'It leads to “{want}”')
    await g.click('#tab-questions'); await g.click('text=More pages…'); check('Write their names' in await g.inner_text('.question .error') and '0 of 11' in await state(), 'Click “More pages…”', 'It asks which pages, and settles nothing')
    await g.click('text=Show the other 6'); await g.click('text=Copy the second message'); c = await g.evaluate('navigator.clipboard.readText()')
    check('6. ' in c and 'text, photos and prices' in c and 'message you' not in c and await g.locator('.question').count() == 11, 'Copy the second message', 'Only the six smaller questions, for after the first reply')
    await g.click('text=You do, on an edit page'); await g.click('#tab-brief'); check('After launch: ' in await g.inner_text('.check >> nth=0'), 'Choose “You do, on an edit page”', 'The edit page joins the checklist, because it is extra work')
    await g.click('#tab-questions'); await g.locator('.item:has-text("edit page") >> text=Change').click(); await g.click('text=Hide them')
    link = await g.get_attribute('a.button', 'href'); check(link.startswith('https://wa.me/?text=Hi!') and 'message%20you' in link, 'Look at “Open in WhatsApp”', 'It holds the questions. The user picks the chat and sends them')
    await g.goto(SITE); await g.fill('#text', open(ROOT / 'tests/browser/expenses.txt', encoding='utf-8').read()); await g.click(GO); await g.click(BASIC); await g.wait_for_selector('.state'); n = await g.locator('#g-gy .item').count()
    check('0 confirmed' in await state() and n > 3, 'Basic review of a long list', 'Nothing is Confirmed yet'); await g.click('text=Confirm all'); check(f'{n} confirmed' in await state() and 'Ready' not in await g.inner_text('.state strong'), 'Read them all and press Confirm all', 'Only those points are Confirmed, and the open ones stay open')

    async def busy(route): await route.fulfill(status=429, json={'error': 'x'})
    await g.goto(SITE); await g.route('**/api/review', lambda r: busy(r) if r.request.method == 'POST' else r.continue_()); await sample('Bakery website', AI); await g.unroute('**/api/review')
    check('Too many AI reviews' in await g.inner_text('.note'), 'Use the AI too often in one minute', 'The page says why, and opens a basic review')

    group = 'Whole run'; check(not errors, 'Script errors on any page', 'None')
    await b.close(); return version

def start(*args, **env): return subprocess.Popen(['node', *args], cwd=ROOT, env={**os.environ, **env}, stdout=subprocess.DEVNULL)
if __name__ == '__main__':
    runs = [start('tests/browser/fake-gemini.js'), start('server.js', PORT='3100', GEMINI_API_KEY='test', GEMINI_URL=FAKE[:-1]), start('server.js', PORT='3101', GEMINI_API_KEY='')]
    try: time.sleep(1.5); version = asyncio.run(main())
    finally: [r.kill() for r in runs]
    good = sum(r[3] for r in rows); out = [f'# Browser tests: {good} of {len(rows)} passed', '', f'Written by `tests/browser/walkthrough.py` from a run on {datetime.now(timezone.utc):%d %B %Y, %H:%M} UTC, in Chromium {version}.', '',
      '**What this does not show:** a small program stood in for Gemini, so these results say nothing about how well the real AI marks phrases. No person took part. See `USER_TEST.md` for that.']
    last = ''
    for i, (grp, did, want, passed) in enumerate(rows, 1):
        if grp != last: out += ['', f'## {grp}', '', '| # | What was done | What should happen | Result |', '|---|---|---|---|']; last = grp
        out.append(f'| {i} | {did} | {want} | {"Pass" if passed else "**FAIL**"} |')
    (ROOT / 'docs/BROWSER_TESTS.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
    print(f'{good} of {len(rows)} passed'); sys.exit(good != len(rows))
