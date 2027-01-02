"""Run with Playwright for Python. No public traffic or production statistics."""
import os,mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
home='https://fritidsparken.se/'
url=home+'ritskolan/'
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
    # All stages for the 88 drawings and 12 interactive courses.
    data=page.evaluate("""async()=>{
      const rows=RitLektioner.library;
      if(rows.length!==88 || new Set(rows.map(g=>g[0].id)).size!==88 ||
        rows.some(g=>!RitLinjer.plans.has(g[0].id) || g[0].steps.length<(g[0].id==='snigel'?8:10) ||
          g[0].steps.at(-1).title!=='Färglägg bilden'))throw Error('Missing artwork or drawing steps');
      const snail=rows.find(([g])=>g.id==='snigel')[0].steps;
      const eyeSteps=snail.filter(s=>/öga|ögon/i.test(s.title+' '+s.text));
      if(eyeSteps.length!==1 || !/spröt/i.test(eyeSteps[0].text) ||
        !/öga|ögon/i.test(eyeSteps[0].text) || /mun|leende/i.test(eyeSteps[0].text))
        throw Error('Snigel needs one step for both eye stalks and eyes');
      const eyes=snail.indexOf(eyeSteps[0]);
      if(!/mun|leende/i.test(snail[eyes+1]?.text))throw Error('Snigel needs its own mouth instruction');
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
    assert data['modules']==276 and data['steps']>=1200

def check_linework(page):
    # Before colour starts the complete linework must be pixel-identical
    # to the drawing at the end of the last line step. Every step must
    # actually add visible details and never erase previous major contours.
    report=page.evaluate("""()=>{
      const c=document.createElement('canvas');c.width=c.height=320;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const pix=()=>ctx.getImageData(0,0,320,320).data;
      const dark=(p,i)=>p[i]+p[i+1]+p[i+2]<410;
      let total=0,min=Infinity,max=0,strokes=0;
      for(const [id,steps] of RitLinjer.plans){
        const paint=RitLinjer.prepare(id,'rita'),n=steps.length;
        const model=RitLinjer.compile(id);
        for(const a of model.items){
          const glint=!a.w && (a.fill==='#fff'||a.fill==='#ffffff');
          for(const p of a.parts){
            if(glint){
              if(p.ranges.length)throw Error(id+' white glint traced');
              continue;
            }
            if(!p.ranges.length)throw Error(id+' hidden stroke in '+steps[a.i].title);
            for(const r of p.ranges){
              if(!(r.start>=0 && r.end>r.start && r.end<=p.length+1e-6 &&
                r.on>=0 && r.off>r.on && r.off<=model.times[a.i]))
                throw Error(id+' invalid stroke in '+steps[a.i].title);
              strokes++;
            }
          }
        }
        let prev;
        for(let i=0;i<n;i++){
          paint(c,i,.65,[]);paint(c,i,1,[]);
          const after=pix();
          let plus=0,erased=0;
          for(let j=0;j<after.length;j+=4){
            if(dark(after,j)&&(!prev||!dark(prev,j)))plus++;
            if(prev&&dark(prev,j)&&!dark(after,j))erased++;
          }
          if(plus<30||erased>45)throw Error(id+' step '+i+' '+plus+' new, '+erased+' erased');
          if(id==='snigel'){
            // Both pupils must appear together. The smile starts on the next step.
            const eyes=steps.findIndex(s=>/öga|ögon/i.test(s.title));
            const hasInk=(x,y)=>dark(after,4*(320*y+x));
            if(hasInk(227,85)!==(i>=eyes) || hasInk(278,72)!==(i>=eyes) ||
              hasInk(257,195)!==(i>eyes)) throw Error('Snigel eyes or mouth at wrong step '+(i+1));
          }
          prev=after;
        }
        paint(c,n,0,[]);const zero=pix();
        if(prev.some((v,i)=>v!==zero[i]))throw Error(id+' linework changed at colour start');
        paint(c,n,1,[]);const final=pix();
        let colored=0;
        for(let j=0;j<final.length;j+=4){
          // Colour changes edge antialiasing slightly. Solid ink must still
          // be dark and no white paper may acquire a new ink contour.
          if(prev[j]===28 && prev[j+1]===52 && prev[j+2]===70 && !dark(final,j))
            throw Error(id+' colouring covered a solid ink pixel');
          if(prev[j]===255 && final[j]===28 && final[j+1]===52 && final[j+2]===70)
            throw Error(id+' new ink appeared during colouring');
          if(prev[j]===255 && final[j]+final[j+1]+final[j+2]<730)colored++;
        }
        if(colored<100)throw Error(id+' no visible colour at the end');
        total+=n+1;min=Math.min(min,n+1);max=Math.max(max,n+1);
      }
      return {total,min,max,strokes,count:RitLinjer.plans.size};
    }""")
    print(report,flush=True)
    assert report['count']==88 and report['min']>=8 and report['total']>950

def check_page(br,theme,w,h):
    p=br.new_page(viewport={'width':w,'height':h},has_touch=w<500,reduced_motion='reduce')
    p.set_default_timeout(6000)
    p.route('**/*',mock)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script('sessionStorage.fpSeasonTheme="'+theme+'";sessionStorage.fpHalloweenThemeUnlocked="1";sessionStorage["fpChristmasThemeUnlocked-20261228"]="1";')
    p.goto(url,referer=home)
    assert p.locator('#cards a').count()==100
    assert p.locator('#hero h1').inner_text()=='How to Draw.'
    assert p.locator('.new-mark').count()==25
    assert p.locator('html').get_attribute('data-tema')==theme
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    if w==390 and theme=='standard':
        check_art(p)
        check_linework(p)
        # Compare frames with and without the yellow pencil at an exact active
        # stroke endpoint; completed drawings must not include the pencil.
        assert p.evaluate("""()=>{
          const c=document.createElement('canvas');c.width=c.height=320;
          const ctx=c.getContext('2d',{willReadFrequently:true});
          const yellow=()=>{const d=ctx.getImageData(0,0,320,320).data;let n=0;
            for(let i=0;i<d.length;i+=4)if(d[i]>228&&d[i+1]>140&&d[i+1]<221&&d[i+2]<110)n++;
            return n;};
          for(const [id] of RitLinjer.plans){
            const draw=RitLinjer.prepare(id,'rita'),model=RitLinjer.compile(id);
            const part=model.items.filter(a=>a.i===0).flatMap(a=>a.parts)
              .flatMap(p=>p.ranges).find(r=>r.end-r.start>10);
            const f=(part.on+(part.off-part.on)*.55)/model.times[0];
            draw(c,0,f,[]);if(yellow()<20)throw Error(id+' has no pencil');
            draw(c,0,1,[]);if(yellow()>1)throw Error(id+' pencil remains after drawing');
          }
          return true
        }""")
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
    p.goto(url+'?motiv=katt',referer=p.url)
    p.wait_for_selector('#next')
    for i in [1,2,0]:
        p.locator('#tracks button').nth(i).click()
        p.wait_for_selector('#next')
        p.click('#next')
        assert 'Steg 2' in p.inner_text('#counter')
    # All themes can search and open new motifs; the last step has its own colour instruction.
    p.goto(url,referer=p.url);p.fill('#query','Grävmaskin')
    assert p.locator('#cards a').count()==1
    p.click('[data-id=gravmaskin]');p.wait_for_selector('#next')
    assert p.locator('#dots button').count()==16
    p.locator('#dots button').last.click()
    assert p.inner_text('#task')=='Färglägg bilden'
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
