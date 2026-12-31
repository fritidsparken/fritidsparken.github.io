"""Run after generating categories. Tests stay local, including all audio."""
import os,runpy
from pathlib import Path
from playwright.sync_api import sync_playwright
mock=runpy.run_path(str(Path(__file__).with_name('ritskolan-browser.py')))['mock']
base='https://fritidsparken.se/how-to-draw/'
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    p=br.new_page(viewport={'width':390,'height':844})
    p.route('**/*',mock)
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script("""window.readings=[];
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>[{lang:'sv-SE',name:'Svenska'}],
        speak:u=>readings.push([u.lang,u.text]),cancel(){} }});
      window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};""")
    p.goto(base+'djur/?motiv=snigel')
    p.wait_for_selector('#dots button')
    # Decode the shipped MP3s and match every recording to real, resolved lesson text.
    print(p.evaluate("""async()=>{
      const ctx=new AudioContext(),texts=new Set();
      let lines=0,recorded=0;
      for(const l of [...RitKurs,...RitLektioner.library.flat()]){
        let variants=[[]];
        for(const s of l.steps)variants=variants.flatMap(v=>(s.choices||['']).map((_,i)=>v.concat(i)));
        const unique=new Set();
        for(const picks of variants)for(const step of l.steps){
          const text=typeof step.text==='function'?step.text(picks):step.text;
          if(!text||/undefined|NaN/.test(text))throw Error(l.id);
          if(unique.has(text))continue;
          unique.add(text);texts.add(text);lines++;
          if(RitRost.choose(text))recorded++;
          else if(['snigel','sagofe'].includes(l.id)||['ljus','farg'].includes(l.track))
            throw Error('Missing narration: '+text);
          if(RitRost.choose(text+' extra'))throw Error('Partial text match');
        }
      }
      for(const [text,clip] of RitRost.entries){
        if(!texts.has(text))throw Error('Orphan: '+text);
        const res=await fetch(clip.file);
        const buf=await ctx.decodeAudioData(await res.arrayBuffer());
        if(!res.ok||Math.abs(buf.duration-clip.duration)>.15||
          !buf.getChannelData(0).some(x=>Math.abs(x)>.05))throw Error(clip.file);
      }
      await ctx.close();
      return {files:RitRost.entries.size,lines,recorded};
    }"""),flush=True)
    # Delay the first request while pressing Next and verify stale audio never starts.
    p.evaluate("""()=>{
      const orig=AudioBufferSourceNode.prototype.start;
      window.started=[];
      AudioBufferSourceNode.prototype.start=function(...args){
        started.push(this.buffer.duration);return orig.apply(this,args)};
      const get=window.fetch;
      window.fetch=(url,...args)=>String(url).endsWith('steg-13.mp3')?
        new Promise(resolve=>window.releaseFirst=()=>resolve(get(url,...args))):get(url,...args)
    }""")
    p.click('#voice')
    p.wait_for_function('!!window.releaseFirst')
    p.click('#next')
    p.wait_for_function('started.length===1')
    p.evaluate('releaseFirst()')
    p.wait_for_timeout(250)
    assert p.evaluate("started.length===1 && Math.abs(started[0]-RitRost.choose(document.querySelector('#tip').textContent).duration)<.15")
    for n in range(3,9):
        p.click('#next')
        p.wait_for_function('n=>started.length===n-1',arg=n)
        assert p.evaluate("Math.abs(started.at(-1)-RitRost.choose(document.querySelector('#tip').textContent).duration)<.15")
    assert not p.evaluate('readings.length')
    p.click('#read-all')
    p.wait_for_function('started.length===8')
    p.goto(base+'djur/?motiv=katt')
    p.click('#voice')
    assert p.evaluate("readings.at(-1)[0]==='sv-SE' && readings.at(-1)[1]===document.querySelector('#tip').textContent")
    p.click('#next')
    assert p.evaluate("readings.length===2 && readings.at(-1)[1]===document.querySelector('#tip').textContent")
    p.goto(base+'figurer/?motiv=sagofe')
    p.evaluate("()=>{window.fetch=()=>Promise.reject(Error('offline'))}")
    p.locator('#dots button').nth(1).click()
    p.click('#voice')
    p.wait_for_function('readings.length===1')
    assert 'håret' in p.evaluate('readings[0][1]') and 'päls' not in p.evaluate('readings[0][1]')
    p.locator('#dots button').nth(12).click()
    p.wait_for_function('readings.length===2')
    assert all(w in p.evaluate('readings[1][1]') for w in ['ögon','mun'])
    assert not errors,errors
    br.close()
    print('PASS recordings, complete text, rapid navigation, replay and fallback')
