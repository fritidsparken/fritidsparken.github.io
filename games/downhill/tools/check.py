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
    assert page.locator('#routes button').count()==3
    controls=page.evaluate('''async()=>{
      const initial={...run};
      function speed(brake=false){
        run={...initial}; if(brake)input.add("brake");
        for(let i=0;i<180;i++)step(FIXED_STEP);
        input.clear();return run.v;
      }
      const coast=speed();
      Object.defineProperty(window,"DeviceOrientationEvent",{value:class {static async requestPermission(){return "granted"}},configurable:true});
      await $("tilt").onclick();
      function read(beta,gamma){
        window.dispatchEvent(Object.assign(new Event("deviceorientation"),{beta,gamma}));
        for(let i=0;i<10;i++)forestControl.poll(.1);
        return forestControl.y;
      }
      const measurements=[];
      for(let angle of [0,90,270]){
        Object.defineProperty(screen.orientation,"angle",{value:angle,configurable:true});
        const tilt=deg=>read(angle?0:deg,angle===90?-deg:angle===270?deg:0);
        const neutral=tilt(55),half=tilt(43),full=tilt(30);
        measurements.push([neutral,half,full,speed(),speed(true)]);
        forestControl.zero();
        if(Math.abs(tilt(30))>.01)throw Error('recalibration');
      }
      forestControl.stop();
      Object.defineProperty(navigator,"getGamepads",{value:()=>[{connected:true,axes:[.4,-1],buttons:[]}],configurable:true});
      forestControl.poll(.2);
      const pad=[forestControl.x,forestControl.y];
      Object.defineProperty(navigator,"getGamepads",{value:()=>[{connected:true,axes:[0,-1],buttons:[]}],configurable:true});
      forestControl.poll(.2); pad.push(speed());
      delete navigator.getGamepads;
      DeviceOrientationEvent.requestPermission=async()=>"denied";
      await $("tilt").onclick();
      return {coast,measurements,pad,denied:!forestControl.enabled};
    }''')
    print(controls,flush=True)
    assert controls['denied'] and controls['pad'][0]>.25 and controls["pad"][1]==1 and controls["pad"][2]>controls["coast"]+4
    assert all(n<.01 and .3<h<.7 and f>.98 and v>controls['coast']+4 and b<1 for n,h,f,v,b in controls["measurements"])
    for route in ["london","glacier","forest"]:
        page.evaluate("id=>chooseRoute(id)",route)
        assert page.evaluate('c.theme') == route
        for mode in range(4):
            results=page.evaluate('''async mode=>{
              $("mode").selectedIndex=mode;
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
                  $("results").children.length===6 && run.s>c.len && run.crashes===0 && run.landed===c.events.filter(e=>e.type==="j").length;
                results.push([bike,ok,time.toFixed(2),run.crashes,Math.round(run.s)]);
                $("panel").close();
              }
              return results;
            }''',mode)
            print(route,mode,results,flush=True)
            assert all(r[1] for r in results), (mode,results)
        tricks=page.evaluate('''async()=>{
          const results=[];
          $("mode").selectedIndex=0;
          await start();
          const initial={...run};
          for(let n=0;n<tricks.length;n++){
            clearInput();run={...initial,trickCounts:{},next:n};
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
          $("mode").selectedIndex=2;await start();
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
