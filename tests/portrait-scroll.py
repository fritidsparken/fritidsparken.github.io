"""Run after node tools/category-pages/build.cjs. All requests stay local."""
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://fritidsparken.se'
TARGETS = {
    '/how-to-draw/': '#browse',
    '/origami/': '.gallery-heading',
    '/rastlekar/': '.game-list',
}
LOCATED = """selector => {
    const target = document.querySelector(selector);
    if (!target || !target.getClientRects().length) return false;
    const rect = target.getBoundingClientRect();
    const header = document.querySelector('.std-header, #top, .site-header');
    const fixed = header && ['fixed','sticky'].includes(getComputedStyle(header).position);
    const covered = fixed ? header.getBoundingClientRect().height : 0;
    const atEnd = document.documentElement.scrollHeight - scrollY <= innerHeight+2;
    return rect.top >= covered-2 && rect.top < innerHeight/2 && (rect.top <= covered+15 || atEnd);
}"""


def local(rt):
    rq = rt.request
    url = urlparse(rq.url)
    if 'activity-stats' in rq.url:
        rows = [dict(activity_id=k, opens=i+1, seconds=100+i)
                for i,k in enumerate(['nova','pingis','fjallglod','bingo','hemlyckan'])]
        return rt.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, json=rows)
    if url.hostname != 'fritidsparken.se' or rq.resource_type in ('image','font','media'):
        return rt.abort()
    f = (ROOT / url.path.lstrip('/')).resolve()
    if f.is_dir():
        f = f / 'index.html'
    if ROOT not in f.parents or not f.is_file():
        return rt.abort()
    return rt.fulfill(status=200, path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'text/plain')


def verify(page, path):
    page.wait_for_url(BASE+path)
    selector = TARGETS.get(path, '.std-results-heading')
    page.wait_for_function(LOCATED, arg=selector)
    # Wait for the last frames of native smooth scrolling before tapping Back
    # or intentionally changing the position to test browser restoration.
    page.evaluate("""() => new Promise(resolve => {
        let y=scrollY, still=0;
        function settled() {
            still = y===scrollY ? still+1 : 0;
            y = scrollY;
            if (still >= 3) resolve(); else requestAnimationFrame(settled);
        }
        requestAnimationFrame(settled);
    })""")
    if path == '/topplistan/':
        page.wait_for_function("""() => {
            const row = document.querySelector('#catalog #fp-board li a');
            return row && row.getBoundingClientRect().bottom < innerHeight;
        }""")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    for i,theme in enumerate(['standard','neon','standard-v2','christmas','halloween']):
        errors = []
        page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True,
                                reduced_motion='no-preference' if i == 0 else 'reduce')
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/*',local)
        page.add_init_script('sessionStorage.fpSeasonTheme="'+theme+'";sessionStorage.fpHalloweenThemeUnlocked="1";sessionStorage["fpChristmasThemeUnlocked-20261228"]="1";')
        page.set_default_timeout(5000)
        page.goto(BASE+'/', referer=BASE+'/spel/')
        assert page.evaluate('currentTheme()') == theme
        assert page.evaluate('scrollY') == 0
        paths = page.locator('.std-categories a').evaluate_all("aa => aa.map(a => a.pathname)")
        assert {'/topplistan/', '/dagens-utmaning/'} <= set(paths) and len(paths)==12
        for path in (paths if not i else ['/topplistan/', '/dagens-utmaning/', '/pyssel/']):
            tile = page.locator('.std-categories a[href="'+path+'"]')
            tile.tap()
            verify(page,path)
            if path == '/dagens-utmaning/':
                assert page.locator('#catalog .fp-daily-card').count()==3
                assert page.locator('#catalog .fp-daily-card').first.bounding_box()['y'] < 730
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert page.locator('#catalog .fp-daily-card').evaluate_all('cards=>cards.map(a=>a.pathname)')==[
                    '/games/grodhoppet/','/games/minigolf/','/games/strafflaggaren/']
                page.evaluate("for(const action of ['goal','hole','fly'])for(let n=0;n<8;n++)FPDaily.record(action)")
                assert page.locator('#catalog .fp-daily-card.is-done').count()==3
                page.reload()
                assert page.locator('#catalog .fp-daily-card.is-done').count()==3
            assert not errors, (theme,path,errors)
            print('PASS',theme,path,round(page.evaluate('scrollY')), flush=True)
            page.go_back()
            page.wait_for_url(BASE+'/')
        if not i:
            page.goto(BASE+'/farglagga/djur/', referer=page.url)
            verify(page,'/farglagga/djur/')
            page.evaluate("window.scrollTo({top:375,behavior:'instant'})")
            page.goto(BASE+'/pyssel/', referer=page.url)
            verify(page,'/pyssel/')
            page.go_back()
            page.wait_for_function('Math.abs(scrollY-375)<3')
            page.goto(BASE+'/how-to-draw/djur/?motiv=katt', referer=page.url)
            page.locator('#lesson').wait_for(state='visible')
            assert page.evaluate('scrollY') == 0
            page.set_viewport_size({'width':844,'height':390})
            page.goto(BASE+'/topplistan/', referer=page.url)
            page.wait_for_function('document.querySelector("#catalog #fp-board li a")')
            assert page.evaluate('scrollY') == 0
            page.set_viewport_size({'width':768,'height':1024})
            page.goto(BASE+'/spel/', referer=page.url)
            verify(page,'/spel/')
            assert not errors,errors
        page.close()
    browser.close()
