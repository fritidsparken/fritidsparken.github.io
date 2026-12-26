"""From the repository root, serve with python3 -m http.server 8111.
Run python3 games/downhill/tools/check.py using Playwright and Chromium.
"""
import os
from playwright.sync_api import sync_playwright
def check(page):
    page.route('https://**', lambda route: route.abort())
    page.goto(os.getenv("DOWNHILL_URL","http://127.0.0.1:8111/games/downhill/"))
    # Control physics time explicitly, with live DOM, loaders, terrain and rider.
    page.evaluate('window.requestAnimationFrame = ()=>0')
    page.click("#start")
    page.wait_for_function('state==="ride"',polling=250,timeout=60000)
    page.evaluate('''() => {
      renderer.render=()=>{};
      sound.tick=()=>{}; sound.land=()=>{};
      Element.prototype.animate=()=>{};
    }''')
    for track in range(10):
        results=page.evaluate('''async track=>{
          $("tracks").value=track;
          $("mode").selectedIndex=track%4;
          $("assist").value="yes";
          await start();
          const initial={...run}, results=[];
          for(let bike=0;bike<bikes.length;bike++){
            clearInput(); input.add("pedal");state="ride";
            footage=[]; run={...initial,b:bikes[bike]};
            for(let i=0;i<90*180 && state==="ride" && run.crashes<2;i++)step(FIXED_STEP);
            const time=run.t;
            const crossed=state==="rolling" && !$("panel").open;
            for(let i=0;i<250 && state==="rolling";i++)coast(FIXED_STEP);
            const ok=crossed && state==="finish" && run.t===time && $("panel").open &&
              $("results").children.length===6 && run.s>c.len && run.crashes===0;
            results.push([bike,ok,time.toFixed(2),run.crashes,Math.round(run.s)]);
            $("panel").close();
          }
          return results;
        }''',track)
        print(track,results,flush=True)
        assert all(r[1] for r in results), (track,results)
    tricks=page.evaluate('''async()=>{
      $("tracks").value=0;
      const results=[];
      for(let n=0;n<tricks.length;n++){
        $("bikes").value=n%bikes.length;
        await start();run.next=n;
        act("trick",true,"KeyT");act("trick",false,"KeyT");
        const name=run.trick.type;
        for(let i=0;i<100;i++){
          step(FIXED_STEP);
          if(i%5===0) renderRide(.04,true);
        }
        results.push([name,run.tricks,run.crashes,run.score]);
      }
      return results
    }''')
    print(tricks,flush=True)
    assert len(tricks)==9 and all(t[1]==1 and t[2]==0 and t[3]>0 for t in tricks)
    assert page.evaluate('''async()=>{
      $("tracks").value=2;$("mode").selectedIndex=2;await start();
      step(FIXED_STEP);return ghostData.length>10 && ghost?.children.length>0;
    }''')
if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
        page=browser.new_page(viewport={"width":960,"height":540})
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        check(page)
        assert not errors,errors
        print("PASS")
        browser.close()
