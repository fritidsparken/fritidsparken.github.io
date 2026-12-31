"""Trace every variant of the twelve interactive lessons in local Chromium.

CHROMIUM=/path/to/chromium python tests/kurs-audit.py
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text) if e.type == 'error' else None)
    page.add_script_tag(path=str(ROOT/'ritskolan/linjer.js'))
    page.add_script_tag(path=str(ROOT/'ritskolan/kurs.js'))
    results = page.evaluate("""() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 320;
      const ctx = canvas.getContext('2d',{willReadFrequently:true});
      const image = ()=>ctx.getImageData(0,0,320,320).data;
      const variants = steps=>steps.reduce((list,s)=>list.flatMap(old=>
        (s.choices||['']).map((v,i)=>[...old,i])),[[]]);
      const rows = [];
      let pen;
      const old = RitLinjer.pencil;
      RitLinjer.pencil = (ctx,x,y)=>{pen = {x,y}};
      for (const lesson of RitKurs) {
        const {id,steps,paint} = lesson;
        const row = {id,steps:steps.length,variants:0,checked:0};
        const choices = variants(steps);
        const outlines = new Map(), finishes = new Set();
        for (const picks of choices){
          row.variants++;
          const last = steps.length-1;
          const label = id+' '+picks.join('');
          let previous;
          for(let index=0;index<=last;index++){
            const item = steps[index], step = label+' '+item.title;
            const text = typeof item.text==='function'?item.text(picks):item.text;
            if(!text || !text.trim() || /undefined|NaN/.test(text))throw Error('Missing instruction: '+step);
            if(index===last){
              if(!/färg/i.test(item.title))throw Error('Wrong final instruction: '+step);
              paint(canvas,index,0,picks);
              if(image().some((v,i)=>v!==previous[i]))throw Error('Colour changed linework: '+step);
              const key=picks.slice(0,-1).join(',');
              const outline=canvas.toDataURL();
              if(outlines.has(key) && outlines.get(key)!==outline)throw Error('Palette changed outline: '+step);
              outlines.set(key,outline);
            }
            let samples=0;
            for(const f of [.06,.2,.39,.61,.8,.93]){
              pen=null;paint(canvas,index,f,picks);
              if(!pen)continue;
              if(index===last)throw Error('Pencil during colouring: '+step);
              if(!(pen.x>=0&&pen.x<=320&&pen.y>=0&&pen.y<=320))throw Error('Pencil outside canvas: '+step);
              const near=ctx.getImageData(Math.round(pen.x)-3,Math.round(pen.y)-3,7,7).data;
              if(!near.some((v,i)=>i%4<3&&v<230))throw Error('Detached pencil: '+step);
              samples++;
            }
            if(index<last && !samples)throw Error('Missing pencil: '+step);
            pen=null;paint(canvas,index,1,picks);
            if(pen)throw Error('Pencil left on preview: '+step);
            const pixels=image();
            let added=0;
            for(let i=0;i<pixels.length;i+=4){
              if(pixels[i]<195&&(!previous||previous[i]>=195))added++;
            }
            if(index<last && added<15)throw Error('No new linework: '+step);
            previous=pixels;
            row.checked++;
          }
          finishes.add(canvas.toDataURL());
        }
        if(finishes.size!==choices.length)throw Error('Identical variants: '+id);
        rows.push(row);
      }
      RitLinjer.pencil=old;
      return rows
    }""")
    assert len(results) == 12 and not errors, errors
    for row in results:
        print(row)
    print('PASS:', sum(r['variants'] for r in results),'variants,',sum(r['checked'] for r in results),'steps.')
    browser.close()
