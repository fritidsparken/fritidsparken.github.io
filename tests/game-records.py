"""Simulate the records API and a second browser. No external requests or writes."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
site='https://fritidsparken.se'
attempts=[]
errors=[]
game_rows={'london-time-assist':[{'name':name,'value':value} for name,value in
           zip(['Svala','Falk','Solsken','Kaninen','Vintergatan'],[64532,65132,66321,68790,71005])]}
week={'london-time-assist':game_rows['london-time-assist'][:2]}
offline=False

def route(rt):
    req=rt.request
    url=urlparse(req.url)
    if url.path=='/functions/v1/game-records':
        if offline:return rt.abort()
        h={'Access-Control-Allow-Origin':site}
        if 'game=downhill' not in url.query:
            return rt.fulfill(json={'week':{},'all':{}},headers=h)
        payload={'week':week,'all':game_rows}
        if req.method=='POST':
            data=req.post_data_json
            assert set(data)=={'name','course','value','attempt'}
            attempts.append(data)
            key=data['course']
            week[key].append({'name':data['name'],'value':data['value']})
            payload['result']='saved'
        return rt.fulfill(json=payload,headers=h)
    if url.path.endswith('/'):
        return rt.fulfill(content_type='text/html',body="""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script defer src="/js/rekord.js"></script><button data-fp-records>Rekordhallen</button>""")
    f=(ROOT/url.path.lstrip('/')).resolve()
    if url.hostname!='fritidsparken.se' or ROOT not in f.parents or not f.is_file():return rt.abort()
    return rt.fulfill(path=f)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    def visit(path,w=390,h=844):
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<1000)
        page.route('**/*',route)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(7000)
        page.goto(site+path)
        return page
    page=visit('/games/downhill/')
    def board(selector):return page.locator('#fp-records '+selector)
    page.evaluate("""() => {window.run={course:'london-time-assist',value:75000,next:id=>window.switched=id};
                 FPRecords.finish(run)}""")
    expect(board('#place')).to_have_text('Plats 3 av 5')
    expect(board('#score')).to_have_text('1:15,000')
    board('[data-period=all]').click()
    expect(board('#place')).to_have_text('Utanför topp 5')
    expect(board('#form')).to_be_visible()
    for bad in ['   ', '\u200d\ufe0f', '🏳️‍🌈'*21]:
        board('#nick').fill(bad)
        board('#save').click()
        expect(board('#nick')).to_have_attribute('aria-invalid','true')
    assert not attempts
    # A game's spacebar shortcut must not steal keyboard input. This name
    # contains exactly 20 grapheme clusters, including two interior spaces.
    page.evaluate("""() => window.addEventListener('keydown', e => {
        if(e.code === 'Space')e.preventDefault();
    })""")
    nick='Svala123456  <i>👩🏽‍🚀é猫!'
    board('#nick').fill('Svala123456')
    board('#nick').press('End')
    board('#nick').press('Space')
    board('#nick').press('Space')
    page.keyboard.insert_text('<i>👩🏽‍🚀e\u0301猫!')
    draft=board('#nick').input_value()
    assert draft.startswith('Svala123456  <i>')
    board('#next').click()
    expect(board('#result')).to_be_hidden()
    board('#prev').click()
    expect(board('#nick')).to_have_value(draft)
    board('#save').click()
    expect(board('#form')).to_be_hidden()
    expect(board('[data-period=week]')).to_have_attribute('aria-pressed','true')
    assert attempts[0]['name']==nick
    assert board('li.mine strong').text_content()==nick
    assert board('#note bdi').text_content()==nick
    assert board('li.mine strong i').count()==0
    board('#skip').click()
    page.evaluate('FPRecords.finish(run)')
    expect(board('li.mine')).to_be_visible()
    expect(board('#form')).to_be_hidden()
    assert len(attempts)==1
    board('#go').click()
    assert page.evaluate('switched')=='glacier-time-assist'
    page.close()
    page=visit('/topplistan/',1200,820)
    page.click('[data-fp-records]')
    expect(board('#cards button')).to_have_count(12)
    board('#cards button').filter(has_text='RIFT ATV').click()
    board('#group').select_option(label='Tidsträning · Trickpoäng')
    board('#track').select_option(label='Månskogen')
    expect(board('#play')).to_have_attribute('href','/games/rift-atv/?bana=blue&lage=solo')
    board('#group').select_option(label='Turnering · Tid')
    expect(board('#play')).to_have_attribute('href','/games/rift-atv/?lage=cup')
    board('#back').click()
    board('#cards button').filter(has_text='Downhill').click()
    board('#group').select_option(label='Tidtagning · med styrhjälp')
    expect(board('#rows')).to_contain_text(nick)
    expect(board('#result')).to_be_hidden()
    board('[data-period=all]').click()
    expect(board('#rows li')).to_have_count(5)
    expect(board('#play')).to_have_attribute('href','/games/downhill/?bana=london')
    board('#back').click()
    for i in range(12):
        board('#cards button').nth(i).click()
        expect(board('#track')).to_be_visible()
        expect(board('#play')).to_be_visible()
        board('#back').click()
    page.close()
    page=visit('/games/minigolf/',320,568)
    offline=True
    page.evaluate("FPRecords.finish({course:'round',value:51})")
    expect(board('#message')).to_contain_text('Ingen kontakt')
    expect(board('#form')).to_be_hidden()
    offline=False
    board('#refresh').click()
    expect(board('#place')).to_have_text('Plats 1 av 5')
    expect(board('#more')).to_be_hidden()
    page.keyboard.press('Escape')
    expect(page.locator('#fp-records')).to_be_hidden()
    assert len(attempts)==1 and not errors,errors
    browser.close()
    print('PASS all 12 games, weekly vs all-time, next, names, offline retry, second browser')
