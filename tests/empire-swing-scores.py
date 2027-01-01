"""Run with Playwright for Python. No live leaderboard reads or writes."""
import os, mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
url='https://fritidsparken.se/games/empire-swing/'
rows=[]
attempts=[]
fail=False

def local(route):
    req=route.request
    parsed=urlparse(req.url)
    if parsed.path=='/functions/v1/swing-scores':
        if fail:
            return route.abort()
        h={'Access-Control-Allow-Origin':'https://fritidsparken.se'}
        if req.method=='POST':
            data=req.post_data_json
            assert set(data)=={'name','dm','city','proof','attempt'}
            assert data['name']=='TestSvala' and data['city']=='stockholm' and len(data['proof'])>0
            attempts.append(data['attempt'])
            rows.append({'name':data['name'],'dm':data['dm'],'city':data['city']})
            return route.fulfill(json={'result':'saved','rows':rows},headers=h)
        return route.fulfill(json={'rows':rows},headers=h)
    f=(ROOT/parsed.path.lstrip('/')).resolve()
    if f.is_dir(): f=f/'index.html'
    if parsed.hostname!='fritidsparken.se' or ROOT not in f.parents or not f.is_file():return route.abort()
    return route.fulfill(path=f,content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')

with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-webgl','--disable-gpu'])
    errors=[]
    def visit(w,h):
        p=br.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<1000)
        p.route('**/*',local)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(16000)
        p.goto(url)
        return p
    p=visit(390,844)
    p.click('#scoresMenu')
    p.get_by_text('Ingen har sparat',exact=False).wait_for()
    assert p.locator('#scoresForm').is_hidden()
    p.click('#scoresClose')
    p.click('#begin')
    p.wait_for_selector('body[data-mode=swing]')
    p.keyboard.down('ArrowUp')
    p.wait_for_function('Number(document.querySelector("#speed").textContent)>5')
    p.keyboard.up('ArrowUp')
    p.click('#hop')
    p.wait_for_selector('body[data-mode=land]')
    dist=p.locator('#distance').inner_text()+' m'
    p.click('#scoresSave')
    assert dist==p.locator('#scoresJump').inner_text()
    p.fill('#scoresName','a@b!123')
    p.click('#scoresSubmit')
    assert p.locator('#scoresName').get_attribute('aria-invalid')=='true' and not attempts
    p.fill('#scoresName','TestSvala')
    fail=True
    p.click('#scoresSubmit')
    p.get_by_text('Kunde inte bekräfta',exact=False).wait_for()
    assert p.locator('#scoresName').input_value()=='TestSvala'
    fail=False
    p.click('#scoresSubmit')
    p.wait_for_selector('#scoresList li.mine')
    p.click('#scoresClose')
    p.click('#rewind')
    p.wait_for_selector('body[data-mode=land]')
    p.click('#scoresSave')
    assert p.locator('#scoresForm').is_hidden() and len(attempts)==1
    other=visit(1280,800)
    other.click('#scoresMenu')
    other.wait_for_selector('#scoresList li')
    content=other.locator('#scoresList').inner_text()
    assert dist in content and 'TestSvala' in content and 'Stockholm' in content
    assert not errors,errors
    br.close()
    print('PASS menu, gameplay, landing, validation, retry, replay, independent reader')
