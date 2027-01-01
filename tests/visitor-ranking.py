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
    expect(header.locator('#fpSiteLike')).to_be_visible()
    expect(header.locator('.fp-site-like-count')).to_have_text('17')
    expect(header.locator('#fpVisitorTime')).to_have_count(0)
    expect(header).not_to_contain_text('Tid tillsammans')


def check(browser, theme, width):
    calls = Counter()
    mobile = width < 600
    page = browser.new_page(viewport={'width': width, 'height': 844}, is_mobile=mobile,
                            has_touch=mobile, reduced_motion='reduce')
    page.clock.set_fixed_time(datetime(2027, 1, 15, tzinfo=timezone.utc))
    page.route('**/*', lambda route: local(route, calls))
    page.add_init_script(f"""localStorage.fpSeasonTheme = '{theme}';
        sessionStorage.fpHalloweenThemeUnlocked = '1';
        sessionStorage['fpChristmasThemeUnlocked-20261228'] = '1';""")
    page.goto(BASE + '/topplistan/')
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
    page.goto(BASE + '/')
    check_header(page)
    if theme in ('neon', 'standard-v2'):
        expect(page.locator('.park-tiles .link-cup')).to_have_attribute('href', '/topplistan/')
        expect(page.locator('.park-tiles .link-outdoor')).to_have_attribute('href', '/rastlekar/')
        expect(page.locator('.park-layout #fp-board #fpVisitorTime')).to_be_visible()
        expect(page.locator('.park-layout #fpVisitorTime')).to_contain_text(duration)
    page.close()
    print('PASS', theme, width, flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    for theme in ['standard', 'neon', 'standard-v2', 'christmas', 'halloween']:
        for width in [390, 1280]:
            check(browser, theme, width)
    browser.close()
