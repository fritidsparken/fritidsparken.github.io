"""Run with Playwright for Python. No live requests or test names on public boards."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
site='https://fritidsparken.se/games/rift-atv/'
posts,errors,rows=[],[],{}

def local(route):
    req=route.request
    url=urlparse(req.url)
    if url.path=='/functions/v1/game-records':
        assert url.query=='game=rift-atv'
        headers={'Access-Control-Allow-Origin':'https://fritidsparken.se',
                 'Access-Control-Allow-Methods':'GET,POST,OPTIONS',
                 'Access-Control-Allow-Headers':'apikey,content-type'}
        if req.method=='OPTIONS':
            return route.fulfill(status=204,headers=headers)
        payload={'all':rows,'week':rows}
        if req.method=='POST':
            data=req.post_data_json
            posts.append(data)
            rows[data['course']]=[{'name':data['name'],'value':data['value']}]
            payload['result']='saved'
        return route.fulfill(json=payload,headers=headers)
    f=(root/url.path.lstrip('/')).resolve()
    if url.hostname!='fritidsparken.se' or root not in f.parents:
        return route.abort()
    if f.is_dir():f=f/'index.html'
    return route.fulfill(path=f) if f.is_file() else route.abort()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':568,'height':320},has_touch=True,is_mobile=True)
    page.set_default_timeout(45000)
    page.route('**/*',local)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(site+'?bana=blue&lage=solo',wait_until='domcontentloaded',timeout=90000)
    page.wait_for_selector('#boot',state='hidden')
    # Garage boots with WebGL. Skip rendering further frames on software GPUs.
    page.evaluate('renderer.render=()=>{}')
    def board(sel):return page.locator('#fp-records '+sel)
    def finish(tricks):
        page.wait_for_selector('#hud',state='visible',timeout=90000)
        page.evaluate("""tricks=>{
            count=0;
            for(let i=0;i<20000&&!me.finishTime;i++){
                if(tricks&&i%15===0)tapTrick(me);
                runStep(field,{gas:true,steer:0,brake:false,trick:tricks},track);
                reel.record(field);
            }
            if(!me.finishTime)throw Error('Missing finish');
            finish();
        }""",tricks)
        if page.locator('#highlight #skip').is_visible():page.click('#highlight #skip')
        expect(board('#place')).to_have_text('Plats 1 av 5')
        assert board('#score').inner_text() in page.locator('#summary').inner_text()
    for w,h in [(390,844),(320,568),(1194,834),(568,320)]:
        page.set_viewport_size({'width':w,'height':h})
        for mode in ('race','cup','solo'):
            page.click('#'+mode)
            assert page.evaluate("""()=>['go','atvBoard'].every(id=>{
                const b=document.getElementById(id),r=b.getBoundingClientRect();
                return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
                  b.scrollWidth<=b.clientWidth+1 && b.scrollHeight<=b.clientHeight+1;
            })"""),(w,h,mode)
    page.click('#atvBoard')
    expect(board('#track')).to_have_value('blue-solo-time')
    expect(board('#group')).to_have_value('Tidsträning · Tid')
    board('#close').click()
    page.click('#startRow #go')
    finish(True)
    board('#nick').fill('Uggla')
    board('#save').click()
    expect(board('li.mine')).to_be_visible()
    board('#alternate').click()
    expect(board('#track')).to_have_value('blue-solo-trick')
    expect(board('#nick')).to_have_value('Uggla')
    board('#save').click()
    expect(board('li.mine')).to_be_visible()
    assert [p['value'] for p in posts]==page.evaluate('[Math.floor(me.finishTime*100)*10,me.points]')
    assert [p['course'] for p in posts]==['blue-solo-time','blue-solo-trick']
    assert posts[0]['attempt']!=posts[1]['attempt']
    board('#close').click()
    page.click('#again')
    page.click('#highlight #skip')
    expect(page.locator('#fp-records')).to_be_hidden()
    page.click('#atvResult')
    expect(board('li.mine')).to_be_visible()
    expect(board('#form')).to_be_hidden()
    board('#go').click()
    page.wait_for_selector('#hud',state='visible',timeout=90000)
    assert page.evaluate("state==='play'&&track.id==='coast'&&solo")
    page.click('#pause')
    expect(page.locator('#atvResult')).to_be_hidden()
    page.click('#rift-menu')
    page.click('#cup')
    page.click('#startRow #go')
    finish(False)
    expect(board('#track')).to_have_value('mud-cup-time')
    expect(board('#alternate')).to_be_hidden()
    expect(board('#target option')).to_have_count(1)
    expect(board('#target')).to_have_value('ridge-cup-time')
    board('#go').click()
    page.wait_for_selector('#hud',state='visible',timeout=90000)
    assert page.evaluate("state==='play'&&track.id==='ridge'&&round===1&&tournament")
    assert len(posts)==2 and not errors,errors
    browser.close()
    print('PASS RIFT modes, layouts, two independent scores, replay, next track and cup order')
