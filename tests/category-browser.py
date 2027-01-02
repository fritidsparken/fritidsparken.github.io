"""Browser smoke test for stable share URLs and theme persistence. Uses local files."""
from pathlib import Path
from urllib.parse import urlparse
import json,mimetypes,os,subprocess
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
base='https://fritidsparken.se'
routes=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./js/category-routes").generated))'],cwd=ROOT))
def mock(rt):
    rq=rt.request
    url=urlparse(rq.url)
    if 'activity-stats' in rq.url:
        return rt.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json=[dict(activity_id='rita-steg-for-steg',opens=12,seconds=338)])
    if url.hostname!='fritidsparken.se' or (rq.resource_type in ['image','font','media'] and '/ritskolan/' not in rq.url):
        return rt.abort()
    f=(ROOT/url.path.lstrip('/')).resolve()
    if f.is_dir():f=f/'index.html'
    if ROOT not in f.parents or not f.is_file():return rt.abort()
    rt.fulfill(status=200,path=str(f),content_type=mimetypes.guess_type(str(f))[0] or 'text/plain')
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 for width,theme in [(390,'standard'),(1280,'neon'),(390,'standard-v2'),(1280,'halloween'),(390,'christmas')]:
    p=br.new_page(viewport={'width':width,'height':844},has_touch=width<500,reduced_motion='reduce')
    p.set_default_timeout(5000);p.route('**/*',mock)
    errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script('sessionStorage.fpSeasonTheme="'+theme+'";sessionStorage.fpHalloweenThemeUnlocked="1";sessionStorage["fpChristmasThemeUnlocked-20261228"]="1";')
    paths=routes if theme=='standard' else [r for r in routes if r['path'] in ['/spel/','/pyssel/','/topplistan/','/how-to-draw/djur/','/farglagga/djur/']]
    for r in paths:
      print("CHECK",theme,r["path"],flush=True)
      errors.clear();p.goto(base+r['path'],referer=base+'/',wait_until='load')
      assert p.url==base+r['path'],(r,p.url)
      assert p.locator('link[rel=canonical]').get_attribute('href')==p.url
      if r['key']=='Rita steg-för-steg':
        assert p.locator('html').get_attribute('data-tema')==theme
        n=p.locator('#cards a.tile').count()
        assert 0<n<100 if r.get('filter') else n==100,(r,n)
        if r.get('filter'):
            assert p.locator('#categories a[aria-pressed=true]').inner_text()==r['filter']
      else:
        assert p.evaluate('currentTheme()')==theme,(r['path'],theme,p.evaluate('currentTheme()'))
        assert r['title'] in p.locator('.std-results-heading h1').inner_text(),(r,p.locator('.std-results-heading').inner_text())
        assert len(p.locator('#catalog').inner_text())>10,r
        if r.get('filter'):
            assert p.locator('.mandala-type[data-mstyle][aria-current=page]').inner_text()==r['filter'],r
      assert not errors,(r,errors)
    p.goto(base+'/',referer=p.url);p.locator('.std-categories a[href="/spel/"]').click();p.wait_for_url(base+'/spel/')
    p.goto(base+'/farglagga/djur/',referer=p.url);p.locator('.mandala-type[href="/farglagga/bilar/"]').click();p.wait_for_url(base+'/farglagga/bilar/')
    p.goto(base+'/how-to-draw/',referer=p.url);p.locator('#categories a[href="/how-to-draw/djur/"]').click();p.wait_for_url(base+'/how-to-draw/djur/')
    n=p.locator('#cards a.tile').count();assert 0<n<100,n
    p.locator('#cards a.tile').first.click();p.wait_for_url(base+'/how-to-draw/djur/?motiv=*')
    p.wait_for_function('document.querySelector("#lesson").hidden===false && document.querySelector("#loading").hidden===true')
    assert p.locator('#retry').is_hidden()
    p.locator('#back').click();p.wait_for_url(base+'/how-to-draw/djur/')
    assert p.locator('#cards a.tile').count()==n
    p.reload();assert p.locator('#cards a.tile').count()==n
    print('PASS',width,theme,len(paths),'category URLs + navigation, share, reload',flush=True)
    p.close()
 br.close()
