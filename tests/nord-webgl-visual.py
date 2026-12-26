from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,os
from urllib.parse import urlparse
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
base='http://127.0.0.1:8765/games/strafflaggaren/'
html="""<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{display:block}</style><div id=world></div><script src="../../js/vendor/three.min.js"></script><script type=module>
import {createWorld} from './scene.mjs';import {keeperPose,launch,step} from './physics.mjs';
let w=createWorld(document.querySelector('#world'));window.w=w;
window.pose=(tx,ty,t,arena=0,close=true)=>{w.setArena(arena);const keeper={tx,ty,time:t};w.update({keeper,phase:'flight',ball:{x:0,y:.11,z:11,age:t,vx:0,vz:0},power:22},1/60,t);
if(close){const p=keeperPose(keeper);w.camera.position.set(p.x+1.6,1.65,5.6);w.camera.lookAt(p.x,.95,.48);w.camera.updateMatrixWorld();w.renderer.render(w.scene,w.camera);}
return {p:keeperPose(keeper),drawCalls:w.renderer.info?.render.calls,triangles:w.renderer.info?.render.triangles};};
window.contactTest=(x,y,speed)=>{
 const b=launch(x,y,speed,Math.sign(x)*.23),tx=x*(.64+.07*Math.min(1,Math.abs(x)/3));
 let keeper;
 for(let i=0;i<200&&!b.saved;i++){
  keeper={tx,ty:y,time:Math.max(0,b.age-.115)};
  step(b,1/240,keeperPose(keeper).parts);
 }
 w.setArena(0);w.update({keeper,phase:'flight',ball:b,power:speed},1/60,b.age);
 w.camera.position.set(b.x+1.3,1.65,b.z+3.1);w.camera.lookAt(b.x,b.y*.65+.36,b.z);w.camera.updateMatrixWorld();w.renderer.render(w.scene,w.camera);
 return {saved:b.saved,goal:b.goal,vz:b.vz};
};
window.ready=true;
</script>"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 errors=[];logs=[]
 page=browser.new_page(viewport={'width':960,'height':540},device_scale_factor=1)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m: logs.append([m.type,m.text]) if m.type in ('error','warning') else None)
 page.route('**/*',lambda r:r.continue_() if urlparse(r.request.url).hostname=='127.0.0.1' else r.abort())
 page.route('**/visual-test.html',lambda r:r.fulfill(status=200,content_type='text/html',body=html))
 page.goto(base+'visual-test.html');page.wait_for_function('window.ready===true',timeout=90000)
 renderer=page.evaluate('''()=>{let r=w.renderer,gl=r.getContext?.();let ext=gl?.getExtension("WEBGL_debug_renderer_info");return {software:!!r.isSoftware,webgl2:r.capabilities?.isWebGL2,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),version:gl?.getParameter(gl.VERSION),three:THREE.REVISION}}''')
 print('renderer',renderer,flush=True)
 assert renderer['webgl2'] and not renderer['software'],renderer
 page.wait_for_timeout(1000)
 for name,tx,ty,t,a in ([] if '--contacts-only' in sys.argv else [('idle',0,1,0,0),('high-right',2.4,1.9,.36,0),('low-left',-2.4,.4,.36,0),('landing',2.4,1.9,.8,0),('recovery',2.4,1.9,1.75,0),('night',0,1,0,3)]):
  data=page.evaluate('args=>pose(...args)',[tx,ty,t,a,True]);
  if name=='night':
   page.wait_for_timeout(1000);page.evaluate('args=>pose(...args)',[tx,ty,t,a,True])
  page.screenshot(path=str(out/(name+'.png')),timeout=90000); print(name,data['drawCalls'],data['triangles'],flush=True)
 for label,x,y,speed in [('contact-high',2.8,1.8,21.5),('contact-low',-3.15,.42,23)]:
  data=page.evaluate('args=>contactTest(...args)',[x,y,speed]);assert data['saved'] and not data['goal'] and data['vz']>2,data
  page.screenshot(path=str(out/(label+'.png')),timeout=90000);print(label,data,flush=True)
 page.close()
 if '--contacts-only' in sys.argv:
  assert not errors,errors;browser.close();sys.exit(0)
 for label,viewport,mobile in [('desktop',{'width':1280,'height':720},False),('mobile',{'width':390,'height':844},True),('landscape',{'width':844,'height':390},True)]:
  p=browser.new_page(viewport=viewport,device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
  p.route('**/*',lambda r:r.continue_() if urlparse(r.request.url).hostname=='127.0.0.1' else r.abort())
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:logs.append([m.type,m.text]) if m.type in ('error','warning') else None)
  p.goto(base);p.wait_for_selector('[data-play]',timeout=90000);p.wait_for_timeout(700)
  assert p.evaluate("!!document.querySelector('#world canvas').getContext('webgl2')"), 'Game must use WebGL 2, not the software fallback'
  p.screenshot(path=str(out/(label+'-menu.png')),timeout=90000)
  p.locator('[data-play="practice"]').click(timeout=15000)
  if p.locator('[data-action="tutorialDone"]').count():p.locator('[data-action="tutorialDone"]').first.click(timeout=15000)
  p.wait_for_timeout(900);p.screenshot(path=str(out/(label+'-play.png')),timeout=90000)
  print(label,p.locator('#hint').inner_text(),flush=True)
  layout=p.evaluate('''()=>{const r=s=>{const a=document.querySelector(s)?.getBoundingClientRect();return a&&{x:a.x,y:a.y,w:a.width,h:a.height}};return {back:r('#fp-game-menu-back'),score:r('.score'),pause:r('#pause')}}''')
  print(label,layout,flush=True)
  if label=='mobile':
   a,b=layout['back'],layout['score'];assert a['y']+a['h']<=b['y'] or a['x']+a['w']<=b['x'],layout
  if label=='desktop':
   p.mouse.move(740,300);p.mouse.down();p.wait_for_timeout(300);p.mouse.up()
   p.wait_for_function("document.querySelector('#next').hidden===false",timeout=90000)
   print('desktop shot',p.locator('#feedback').inner_text(),flush=True);p.screenshot(path=str(out/'desktop-result.png'),timeout=90000)
  if label=='mobile':
   c=p.context.new_cdp_session(p)
   # Aim from the projected ball to the right half of the goal.
   for kind,x,y in [('touchStart',206,550),('touchMove',230,490),('touchMove',255,425),('touchMove',260,392),('touchEnd',0,0)]:
    c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if kind=='touchEnd' else [{'x':x,'y':y}]});p.wait_for_timeout(45)
   p.wait_for_function("document.querySelector('#next').hidden===false",timeout=90000)
   print('mobile shot',p.locator('#feedback').inner_text(),flush=True);p.screenshot(path=str(out/'mobile-result.png'),timeout=90000)
  p.close()
 (out/'logs.json').write_text(json.dumps({'errors':errors,'console':logs},indent=2))
 print('errors',errors,'console',logs[:20],flush=True);browser.close()
 assert not errors,errors
