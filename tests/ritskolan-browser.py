"""Run with Playwright for Python. No public traffic or production statistics."""
import os,mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
url='https://fritidsparken.se/ritskolan/'
def mock(route):
    req=route.request
    parsed=urlparse(req.url)
    if parsed.hostname!='fritidsparken.se':
        return route.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json=[])
    f=(ROOT/parsed.path.lstrip('/')).resolve()
    if f.is_dir(): f=f/'index.html'
    if ROOT not in f.parents or not f.is_file():return route.abort()
    route.fulfill(status=200,path=str(f),content_type=mimetypes.guess_type(str(f))[0] or 'text/plain')

def check_art(page):
    # All stages, all 63 preserved IDs, all 12 new subjects. Detect missing layers and invalid geometry.
    data=page.evaluate("""async()=>{
      const rows=RitLektioner.library;
      if(rows.length!==63 || new Set(rows.map(g=>g[0].id)).size!==63 ||
        rows.some(g=>!drawingLinePlans[g[0].id] || !RitBilder.includes(g[0].id)))throw Error('Missing artwork');
      const list=[...RitKurs,...rows.flat()];
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=192;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      const result={subjects:rows.length+RitKurs.length,modules:list.length,steps:0};
      for(const lesson of list){
        const draw=await RitLektioner.prepare(lesson);
        const picks=lesson.steps.map(()=>0);
        for(let i=0;i<lesson.steps.length;i++){
          const step=lesson.steps[i];
          if(!(typeof step.text==='function'?step.text(picks):step.text))throw Error(lesson.id+' missing instruction');
          draw(canvas,i,.63,picks);draw(canvas,i,1,picks);
          const pixels=ctx.getImageData(0,0,192,192).data;
          let n=0;
          for(let k=0;k<pixels.length;k+=4) if(pixels[k+3] && pixels[k]+pixels[k+1]+pixels[k+2]<710)n++;
          if(n<15)throw Error('Empty '+lesson.id+' '+lesson.track+' step '+i);
          result.steps++;
        }
      }
      return result
    }""")
    print(data,flush=True)
    assert data['modules']>=201 and data['steps']>=892

def check_page(br,theme,w,h):
    p=br.new_page(viewport={'width':w,'height':h},has_touch=w<500,reduced_motion='reduce')
    p.set_default_timeout(6000)
    p.route('**/*',mock)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script('localStorage.fpSeasonTheme="'+theme+'";sessionStorage.fpHalloweenThemeUnlocked="1";sessionStorage["fpChristmasThemeUnlocked-20261228"]="1";')
    p.goto(url)
    assert p.locator('#cards a').count()==75
    assert p.locator('html').get_attribute('data-tema')==theme
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    if w==390 and theme=='standard':check_art(p)
    p.fill('#query','Katt')
    assert p.locator('#cards a').count()==2
    p.click('[data-id=kurs-katt]')
    p.click('#next');p.click('#next')
    first=p.evaluate("document.getElementById('guide').toDataURL()")
    p.get_by_role('button',name='Sömnig').click()
    assert first!=p.evaluate("document.getElementById('guide').toDataURL()")
    p.click('.btn[data-mode=screen]')
    p.locator('.rs-pad').click()
    p.click('.rs-save')
    p.wait_for_function('document.querySelector("#toast").textContent.includes("Sparad i Mitt galleri")')
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    p.click('.btn[data-mode=class]')
    assert p.locator('#app').get_attribute('data-mode')=='class'
    p.click('.btn[data-mode=class]')
    p.click('#next');p.click('#next');p.click('#next')
    p.wait_for_selector('#reward[open]')
    p.click('#all')
    p.reload()
    assert p.locator('#stars span').inner_text()=='1'
    p.click('#gallery')
    p.wait_for_selector('.rs-thumb')
    p.keyboard.press('Escape')
    p.goto(url+'?motiv=katt')
    p.wait_for_selector('#next')
    for i in [1,2,0]:
        p.locator('#tracks button').nth(i).click()
        p.wait_for_selector('#next')
        p.click('#next')
        assert 'Steg 2' in p.inner_text('#counter')
    assert not errors,errors
    print(theme,w,'OK',flush=True)
    p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
        for width,height in [(390,844),(1280,800)]:
            for name in ['standard','standard-v2','neon','halloween','christmas']:
                check_page(browser,name,width,height)
        browser.close()
