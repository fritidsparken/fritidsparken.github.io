"""Test both score dialogs with intercepted APIs only; no public records written."""
import os
import re
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://fritidsparken.se'
CONTACTS = ('a@b.invalid', '000-000-0000')
NICK = '李 小龍 🐉'

def check(browser, swing):
    course = 'london-time-assist'
    old = {'name': 'Svala 🌟', 'dm': 90, 'city': 'stockholm'} if swing else {
        'name': 'Svala 🌟', 'value': 80000}
    rows = [old]
    attempts = []
    errors = []

    def route(rt):
        req = rt.request
        url = urlparse(req.url)
        if url.path.startswith('/functions/v1/'):
            headers = {'Access-Control-Allow-Origin': SITE,
                       'Access-Control-Allow-Headers': 'apikey, content-type',
                       'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}
            if req.method == 'OPTIONS':
                return rt.fulfill(status=204, headers=headers)
            if req.method == 'POST':
                data = req.post_data_json
                attempts.append(data)
                if data['name'] in CONTACTS:
                    return rt.fulfill(status=400, json={'error': 'nickname', 'reason': 'contact'}, headers=headers)
                assert data['name'] == NICK
                row = ({'name': NICK, 'dm': data['dm'], 'city': data['city']} if swing else
                       {'name': NICK, 'value': data['value']})
                rows.insert(0, row)
            if swing:
                payload = {'boards': {'stockholm': rows, 'paris': [], 'ny': []}}
            else:
                payload = {'week': {course: rows}, 'all': {course: rows}}
            if req.method == 'POST':
                payload['result'] = 'saved'
            return rt.fulfill(json=payload, headers=headers)

        if url.hostname != 'fritidsparken.se':
            return rt.abort()
        if url.path == '/games/downhill/':
            return rt.fulfill(content_type='text/html', body='''<!doctype html>
                <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
                <script defer src="/js/rekord.js"></script>''')
        if url.path == '/games/empire-swing/':
            # Real game markup and score controller, without loading the 3D game.
            html = (ROOT / 'games/empire-swing/index.html').read_text()
            html = re.sub(r'<script\b[^>]*>.*?</script>', '', html, flags=re.S)
            html = html.replace('</body>', '<script src="scores.js"></script></body>')
            return rt.fulfill(content_type='text/html', body=html)

        file = (ROOT / url.path.lstrip('/')).resolve()
        if ROOT not in file.parents or not file.is_file():
            return rt.abort()
        return rt.fulfill(path=file)

    page = browser.new_page(viewport={'width': 390, 'height': 844},
                            has_touch=True, is_mobile=True)
    page.route('**/*', route)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(SITE + ('/games/empire-swing/' if swing else '/games/downhill/'))
    if swing:
        page.evaluate("SwingScores.landed('stockholm', 100, 'synthetic-proof')")
        nick = page.locator('#scoresName')
        save = page.locator('#scoresSubmit')
        feedback = page.locator('#scoresFeedback')
        hint = page.locator('#scoresHint')
        form = page.locator('#scoresForm')
        board = page.locator('#scoresList')
    else:
        page.evaluate("FPRecords.finish({course:'london-time-assist',value:75000,next:()=>{}})")
        nick = page.locator('#fp-records #nick')
        save = page.locator('#fp-records #save')
        feedback = page.locator('#fp-records #feedback')
        hint = page.locator('#fp-records #privacy')
        form = page.locator('#fp-records #form')
        board = page.locator('#fp-records #rows')
    expect(form).to_be_visible()
    expect(hint).to_contain_text('e-postadress eller telefonnummer')
    for bad in CONTACTS:
        nick.fill(bad)
        save.click()
        expect(feedback).to_contain_text('Använd ett smeknamn i stället för e-postadress eller telefonnummer')
        expect(nick).to_have_attribute('aria-invalid', 'true')
        expect(nick).to_be_enabled()
        expect(board).not_to_contain_text(bad)
        expect(board).to_contain_text(old['name'])
        assert rows == [old]
    nick.fill(NICK)
    expect(nick).not_to_have_attribute('aria-invalid', 'true')
    save.click()
    expect(board).to_contain_text(NICK)
    expect(board).to_contain_text(old['name'])
    expect(form).to_be_hidden()
    assert len(attempts) == 3 and len({a['attempt'] for a in attempts}) == 1
    assert not errors, errors
    page.close()
    print('PASS', 'Empire Swing' if swing else 'Rekordhallen')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                 args=['--no-sandbox', '--disable-gpu'])
    check(browser, False)
    check(browser, True)
    browser.close()
