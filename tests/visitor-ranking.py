"""Run after node tools/category-pages/build.cjs. No requests reach the live site."""
from collections import Counter
from datetime import datetime, timezone
import os
from pathlib import Path
import re
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://fritidsparken.se'
RESPONSES = {
    'fp_tick': 49 * 3600,
    'fp_read_time': 49 * 3600,
    'fp_site_like': {'liked': False, 'total': 17},
    'activity-stats': [dict(activity_id='nova', seconds=900, opens=1),
                       dict(activity_id='pingis', seconds=120, opens=5)],
}


def local(route, calls):
    url = urlparse(route.request.url)
    name = url.path.split('/')[-1]
    if name in RESPONSES and route.request.method != 'OPTIONS':
        calls[name] += 1
        return route.fulfill(json=RESPONSES[name], headers={'Access-Control-Allow-Origin': '*'})
    if url.hostname != 'fritidsparken.se' or route.request.resource_type in ('image', 'media'):
        return route.abort()
    path = (ROOT / url.path.lstrip('/')).resolve()
    if path.is_dir():
        path /= 'index.html'
    if ROOT not in path.parents or not path.is_file():
        return route.abort()
    return route.fulfill(path=path)


def check_header(page):
    header = page.locator('.std-header')
    home = header.locator('.fp-brand')
    expect(home).to_have_count(1)
    expect(home).to_have_attribute('href', '/')
    expect(home).to_have_text('Fritidsparken')
    logo = home.locator('img')
    expect(logo).to_have_attribute('src', re.compile(r'^/assets/fritidsparken-logo\.jpg'))
    box = logo.bounding_box()
    assert box and box['width'] >= 26 and abs(box['width'] - box['height']) < 1
    assert home.evaluate("el => getComputedStyle(el).flexDirection === 'row'")
    plugg = header.get_by_role('button', name='Pluggparken.se')
    expect(header.get_by_role('button', name='Slumpa spel')).to_have_count(0)
    expect(page.locator('.park-random, .park-die, .park-suggestion')).to_have_count(0)
    expect(plugg).to_have_text('Pluggparken.se')
    metrics = header.locator('.fp-sites > *').evaluate_all("""links => links.map(el => {
        const s = getComputedStyle(el), image = el.querySelector('img').getBoundingClientRect();
        return [s.fontSize, s.fontWeight, s.fontFamily, s.lineHeight, s.letterSpacing,
                image.width, image.height];
    })""")
    assert len(metrics) == 2 and metrics[0] == metrics[1], metrics
    assert float(metrics[0][0].removesuffix('px')) >= 12
    prompt = page.get_by_role('dialog', name='Vill du lämna Fritidsparken?')
    start = page.url
    plugg.locator('img').click()
    expect(prompt).to_be_visible()
    stay = prompt.get_by_role('button', name='Stanna kvar')
    expect(stay).to_be_focused()
    expect(prompt.get_by_role('link', name='Gå till Pluggparken')).to_have_attribute('href', 'https://pluggparken.se/')
    stay.click()
    expect(prompt).to_be_hidden()
    expect(plugg).to_be_focused()
    plugg.press('Enter')
    expect(prompt).to_be_visible()
    page.keyboard.press('Escape')
    expect(prompt).to_be_hidden()
    expect(page).to_have_url(start)
    expect(header.locator('#fpSiteLike')).to_be_visible()
    expect(header.locator('.fp-site-like-count')).to_have_text('17')
    controls = [header.locator(s).bounding_box() for s in
                ('#seasonPicker', '.std-header-search', '#fpSiteLike')]
    assert all(controls), controls
    assert all(a['x'] + a['width'] <= b['x'] + 1 and abs(
        a['y'] + a['height']/2 - b['y'] - b['height']/2) < 3
        for a,b in zip(controls,controls[1:])), controls
    assert controls[-1]['x'] + controls[-1]['width'] <= page.viewport_size['width'] + 1
    assert header.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    if page.viewport_size['width'] >= 1024:
        expect(header.locator('.park-nav .link-game')).to_be_visible()
        expect(header.locator('.park-nav .link-cup')).to_be_visible()
    expect(header.locator('#fpVisitorTime')).to_have_count(0)
    expect(header).not_to_contain_text('Tid tillsammans')


def check(browser, theme, width, height):
    calls = Counter()
    mobile = min(width, height) < 600
    page = browser.new_page(viewport={'width': width, 'height': height}, is_mobile=mobile,
                            has_touch=mobile, reduced_motion='reduce')
    page.clock.set_fixed_time(datetime(2027, 1, 15, tzinfo=timezone.utc))
    page.route('**/*', lambda route: local(route, calls))
    page.add_init_script(f"""sessionStorage.fpSeasonTheme = '{theme}';
        sessionStorage.fpHalloweenThemeUnlocked = '1';
        sessionStorage['fpChristmasThemeUnlocked-20261228'] = '1';""")
    page.goto(BASE + '/topplistan/', referer=BASE + '/')
    assert page.evaluate('currentTheme()') == theme
    check_header(page)
    board = page.locator('#catalog #fp-board')
    timer = board.locator('#fpVisitorTime')
    expect(page.locator('#fpVisitorTime')).to_have_count(1)
    expect(timer).to_be_visible()
    assert board.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    expect(timer).to_contain_text('Tid tillsammans')
    duration = re.compile(r'\b2\s+dagar\b.*\b1\s+timme\b', re.S)
    expect(timer).to_contain_text(duration)
    first = board.locator('li a').first
    for metric, leader in [('opens', 'pingis'), ('seconds', 'nova')]:
        board.locator(f'[data-metric="{metric}"]').click()
        expect(first).to_have_attribute('data-activity', leader)
        expect(timer).to_be_visible()
        expect(timer).to_contain_text(duration)
    assert calls['fp_tick'] == 1 and calls['fp_read_time'] <= 1, calls
    assert calls['activity-stats'] == 1, calls
    page.goto(BASE + '/', referer=page.url)
    assert page.evaluate('currentTheme()') == theme
    check_header(page)
    if theme in ('neon', 'standard-v2'):
        expect(page.locator('.park-tiles .link-cup')).to_have_attribute('href', '/topplistan/')
        tiles = page.locator('.park-tiles')
        if theme == 'standard-v2':
            expect(tiles.locator('.link-drawing')).to_be_visible()
            expect(tiles.locator('.link-drawing')).to_have_attribute('href', '/how-to-draw/')
            expect(tiles.locator('.link-outdoor')).to_be_hidden()
            expect(tiles.locator('.park-link:visible')).to_have_count(6)
        else:
            expect(tiles.locator('.link-outdoor')).to_be_visible()
            expect(tiles.locator('.link-outdoor')).to_have_attribute('href', '/rastlekar/')
            expect(tiles.locator('.link-drawing')).to_be_hidden()
        expect(page.locator('.park-layout #fp-board #fpVisitorTime')).to_be_visible()
        expect(page.locator('.park-layout #fpVisitorTime')).to_contain_text(duration)
    page.close()
    print('PASS', theme, width, height, flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    for theme in ['standard', 'neon', 'standard-v2', 'christmas', 'halloween']:
        for size in [(320, 568), (390, 844), (844, 390), (768, 1024), (1024, 768), (1280, 844)]:
            check(browser, theme, *size)
    browser.close()
