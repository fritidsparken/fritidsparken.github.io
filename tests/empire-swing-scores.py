"""Playwright for Python. All assets and leaderboard requests stay local."""
import mimetypes
import os
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
url = 'https://fritidsparken.se/games/empire-swing/'
cities = {'stockholm': 'Stockholm', 'paris': 'Paris', 'ny': 'New York'}
boards = {
    'stockholm': [],
    'paris': [{'city': 'paris', 'name': 'Falk', 'dm': 11080}],
    'ny': [{'city': 'ny', 'name': 'Uggla', 'dm': 11070}],
}
nickname = '<b>🚀  星 🧑🏽‍🚀@!'
weekly = None
attempts = []
fail = False


def local(route):
    req = route.request
    parsed = urlparse(req.url)
    if parsed.path == '/functions/v1/swing-scores':
        headers = {'Access-Control-Allow-Origin': 'https://fritidsparken.se'}
        response = {'boards': boards, 'rows': []}
        if weekly is not None:
            response['weekly'] = weekly
        if req.method == 'POST':
            data = req.post_data_json
            assert set(data) == {'name', 'dm', 'city', 'proof', 'attempt'}
            assert data['name'] == nickname and data['city'] == 'stockholm' and data['proof']
            attempts.append(data['attempt'])
            if fail:
                return route.abort()
            row = {k: data[k] for k in ('city', 'name', 'dm')}
            for scores in [boards, weekly]:
                if scores is None:
                    continue
                rows = scores['stockholm']
                if len(rows) < 5 or rows[-1]['dm'] < row['dm']:
                    rows.append(row)
                    rows.sort(key=lambda r: -r['dm'])
                    del rows[5:]
            response['result'] = 'saved'
        return route.fulfill(json=response, headers=headers)
    f = (ROOT / parsed.path.lstrip('/')).resolve()
    if f.is_dir():
        f = f / 'index.html'
    if parsed.hostname != 'fritidsparken.se' or ROOT not in f.parents or not f.is_file():
        return route.abort()
    return route.fulfill(path=f, content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')


def selected(page, city):
    expect(page.locator('#scoresTabs [aria-pressed=true]')).to_have_attribute('data-city', city)
    assert page.locator('#scores').evaluate('el => el.scrollWidth <= el.clientWidth + 1')


def browse(page, city, name):
    page.click(f'#scoresTabs [data-city={city}]')
    selected(page, city)
    expect(page.locator('#scoresList li')).to_have_count(1)
    expect(page.locator('#scoresVacant [data-rank]')).to_have_count(2)
    expect(page.locator('#scoresList [data-rank="1"]')).to_be_visible()
    expect(page.locator('#scoresList')).to_contain_text(name)
    expect(page.locator('#scoresResult')).to_be_hidden()


def destinations(page, origin):
    choices = page.locator('#scoresNext button[data-play-city]:visible')
    expect(choices).to_have_count(2)
    assert {button.get_attribute('data-play-city') for button in choices.all()} == set(cities) - {origin}


def switch_city(page, origin, target, rider='Mila'):
    destinations(page, origin)
    count = len(attempts)
    page.click(f'#scoresNext button[data-play-city={target}]')
    page.wait_for_selector('body[data-mode=swing]')
    expect(page.locator('#scores')).to_be_hidden()
    expect(page.locator('#game')).to_have_attribute('aria-label', f'Gunga i {cities[target]} med {rider}')
    expect(page.locator('#hop')).to_be_visible()
    assert parse_qs(urlparse(page.url).query) == {'bana': [target]}
    assert len(attempts) == count


def jump(page, city, rank):
    page.click('#begin')
    page.wait_for_selector('body[data-mode=swing]')
    page.keyboard.down('ArrowUp')
    page.wait_for_function('Number(document.querySelector("#speed").textContent)>5')
    page.keyboard.up('ArrowUp')
    page.click('#hop')
    page.wait_for_selector('body[data-mode=land]')
    expect(page.locator('#scoresPlace')).to_contain_text(f'Plats {rank}')
    expect(page.locator('#scoresName')).to_be_visible()
    selected(page, city)
    destinations(page, city)
    distance = page.locator('#distance').inner_text() + ' m'
    expect(page.locator('#scoresJump')).to_have_text(distance)
    return distance


with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-webgl', '--disable-gpu'])
    errors = []

    def visit(w, h):
        page = br.new_page(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=w < 1000)
        page.route('**/*', local)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(16000)
        page.goto(url)
        return page

    p = visit(390, 844)
    p.click('#scoresMenu')
    selected(p, 'stockholm')
    expect(p.locator('#scoresList li')).to_have_count(0)
    expect(p.locator('#scoresVacant [data-rank]')).to_have_count(3)
    expect(p.locator('#scoresPeriods')).to_be_hidden()
    expect(p.locator('#scoresForm')).to_be_hidden()
    expect(p.locator('#scoresNext')).to_be_hidden()
    browse(p, 'paris', 'Falk')
    browse(p, 'ny', 'Uggla')
    p.locator('#scoresTabs [data-city=ny]').press('ArrowLeft')
    selected(p, 'paris')
    rect = p.locator('.scores-stage').bounding_box()
    session = p.context.new_cdp_session(p)
    for event, x in [('touchStart', 0.8), ('touchMove', 0.25), ('touchEnd', None)]:
        points = [] if x is None else [{'x': rect['x'] + x*rect['width'], 'y': rect['y'] + 20}]
        session.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': points})
    selected(p, 'ny')
    p.click('#scoresClose')
    dist = jump(p, 'stockholm', 1)
    p.click('#scoresSkip')
    expect(p.locator('#scores')).to_be_hidden()
    p.click('#scoresSave')
    expect(p.locator('#scoresPlace')).to_contain_text('Plats 1')
    for invalid in ['   ', '\u200b', '🚀'*21]:
        p.fill('#scoresName', invalid)
        p.click('#scoresSubmit')
        expect(p.locator('#scoresName')).to_have_attribute('aria-invalid', 'true')
    p.fill('#scoresName', '<b>🚀')
    p.locator('#scoresName').press('Space')
    p.locator('#scoresName').press('Space')
    p.keyboard.insert_text('星 🧑🏽‍🚀@!')
    expect(p.locator('#scoresName')).to_have_value(nickname)
    browse(p, 'paris', 'Falk')
    destinations(p, 'stockholm')
    p.click('#scoresTabs [data-city=stockholm]')
    expect(p.locator('#scoresName')).to_have_value(nickname)
    assert not attempts

    # A retry must reuse the same jump ID. Replay cannot create a new score.
    fail = True
    p.click('#scoresSubmit')
    expect(p.locator('#scoresFeedback')).to_contain_text('Kunde inte')
    expect(p.locator('#scoresName')).to_have_value(nickname)
    fail = False
    p.click('#scoresSubmit')
    expect(p.locator('#scoresList li.mine')).to_contain_text(nickname)
    runner = p.locator('#scoresList li.mine .score-runner')
    assert runner.text_content() == nickname
    expect(runner.locator('b')).to_have_count(0)
    destinations(p, 'stockholm')
    assert len(attempts) == 2 and attempts[0] == attempts[1]
    p.click('#scoresClose')
    p.click('#rewind')
    p.wait_for_selector('body[data-mode=land]')
    expect(p.locator('#scores')).to_be_hidden()
    p.click('#scoresSave')
    expect(p.locator('#scoresList li.mine')).to_be_visible()
    expect(p.locator('#scoresForm')).to_be_hidden()
    switch_city(p, 'stockholm', 'paris')
    # The direct start is consumed once. Menu still works on the new course.
    p.get_by_role('button', name='Byt bana eller spelare').click()
    p.wait_for_selector('body[data-mode=menu]')
    expect(p.locator('[data-map=paris]')).to_have_attribute('aria-pressed', 'true')
    p.click('#scoresMenu')
    selected(p, 'paris')
    expect(p.locator('#scoresNext')).to_be_hidden()
    p.close()

    # Each fresh browser context sees the same server scores. The game map
    # determines the default tab, even after browsing another city's board.
    for city, viewport in [('paris', (1280, 800)), ('ny', (844, 390))]:
        other = visit(*viewport)
        other.click(f'[data-map={city}]')
        other.click('[data-person=leo]')
        other.click('#scoresMenu')
        selected(other, city)
        browse(other, 'stockholm', nickname)
        expect(other.locator('#scoresList')).to_contain_text(dist)
        other.click('#scoresClose')
        jump(other, city, 2)
        # No name is entered or saved. Changing tabs does not change the
        # two playable destinations or the rider who made the jump.
        browse(other, 'stockholm', nickname)
        switch_city(other, city, 'ny' if city == 'paris' else 'stockholm', 'Leo')
        other.close()

    # A later equal distance loses the tiebreaker. As other players improve
    # the fifth-place cutoff, the draft must no longer be eligible to save.
    boards['ny'] = [{'city': 'ny', 'name': 'Fisk' + str(i), 'dm': dm}
                    for i, dm in enumerate([950, 900, 850, 800, 1])]
    small = visit(320, 568)
    small.click('[data-map=ny]')
    small.click('#begin')
    small.wait_for_selector('body[data-mode=swing]')
    small.click('#hop')
    small.wait_for_selector('body[data-mode=land]')
    expect(small.locator('#scoresPlace')).to_contain_text('Plats 5')
    selected(small, 'ny')
    expect(small.locator('#scoresList li')).to_have_count(5)
    expect(small.locator('#scoresVacant [data-rank]')).to_have_count(0)
    expect(small.locator('#scoresList li .score-rank')).to_have_text(['1', '2', '3', '4', '5'])
    expect(small.locator('#scoresName')).to_be_visible()
    boards['ny'][-1]['dm'] = round(float(small.locator('#distance').inner_text().replace(',', '.')) * 10)
    small.click('#scoresRefresh')
    expect(small.locator('#scoresPlace')).to_contain_text('Utanför topp 5')
    expect(small.locator('#scoresForm')).to_be_hidden()
    switch_city(small, 'ny', 'paris')
    assert len(attempts) == 2 and not errors, errors
    small.close()

    # A weekly-only jump still qualifies for submission while viewing all-time.
    # A single submission can also make both boards, independently of the city tabs.
    for both, viewport in [(False, (844, 390)), (True, (390, 844))]:
        boards['stockholm'] = [] if both else [
            {'city': 'stockholm', 'name': 'Räv' + str(i), 'dm': 11080-i} for i in range(5)]
        weekly = {city: [] for city in cities}
        weekly['paris'] = [{'city': 'paris', 'name': 'Apa', 'dm': 1}]
        mobile = visit(*viewport)
        mobile.click('#scoresMenu')
        mobile.click('[data-period=weekly]')
        browse(mobile, 'paris', 'Apa')
        mobile.click('[data-period=all]')
        expect(mobile.locator('#scoresList')).to_contain_text('Falk')
        mobile.click('#scoresClose')
        jump(mobile, 'stockholm', 1)
        period = mobile.locator('#scoresPeriods [aria-pressed=true]')
        expect(period).to_have_attribute('data-period', 'all' if both else 'weekly')
        expect(mobile.locator('#scoresName')).to_have_accessible_name('Offentligt smeknamn')
        mobile.fill('#scoresName', nickname)
        mobile.click('[data-period=all]')
        if not both:
            expect(mobile.locator('#scoresPlace')).to_contain_text('Utanför topp 5')
            expect(mobile.locator('#scoresNote')).to_contain_text('Plats 1 den här veckan')
        expect(mobile.locator('#scoresName')).to_have_value(nickname)
        mobile.click('#scoresSubmit')
        expect(mobile.locator('#scoresList li.mine')).to_contain_text(nickname)
        expect(period).to_have_attribute('data-period', 'all' if both else 'weekly')
        if both:
            expect(mobile.locator('#scoresNote')).to_contain_text('på båda listorna')
        mobile.click('[data-period=weekly]')
        expect(mobile.locator('#scoresList li.mine')).to_contain_text(nickname)
        mobile.click('[data-period=all]')
        expect(mobile.locator('#scoresList li.mine')).to_have_count(int(both))
        expect(mobile.locator('#scoresForm')).to_be_hidden()
        mobile.click('#scoresClose')
        mobile.click('#scoresSave')
        expect(mobile.locator('#scoresList li.mine')).to_contain_text(nickname)
        expect(mobile.locator('#scoresForm')).to_be_hidden()
        switch_city(mobile, 'stockholm', 'paris')
        mobile.close()
    assert len(attempts) == 4 and len(set(attempts)) == 3 and not errors, errors
    br.close()
    print('PASS weekly, all-time, legacy, ranks, skip, retry, replay, independent readers, fifth-place tie, direct city switches')
