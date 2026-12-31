/* How to Draw. The guide, the child's strokes and optional local feedback are
   separate surfaces. Only a deliberate save writes anything to the gallery. */
(() => {
  'use strict';
  const swatches = [
    ['Svart','#222c39'],['Röd','#df334b'],['Orange','#f08523'],
    ['Gul','#ffcd37'],['Grön','#22965a'],['Blå','#2677d4'],['Lila','#8958cc']
  ];
  const paths = {
    undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
    redo:'m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
    clear:'M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7',
    layers:'m2 8 10-5 10 5-10 5L2 8Zm0 4 10 5 10-5M2 16l10 5 10-5',
    erase:'m3 13 10-10 8 8-10 10H8l-5-5a2 2 0 0 1 0-3Zm5-5 8 8m-6 5h11',
    save:'M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 0v6h8V3M8 21v-7h8v7',
    close:'M6 6l12 12M6 18 18 6',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    camera:'M3 7h4l2-3h6l2 3h4v13H3Zm13 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z'
  };
  const icon = key => '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
  function node(parent, tag, klass, text) {
    const el = document.createElement(tag);
    if (klass) el.className = 'rs-'+klass;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  function button(parent, label, action, glyph, compact=false) {
    const btn = node(parent,'button','btn');
    btn.type = 'button';
    if (glyph) btn.innerHTML = icon(glyph);
    if (!compact) btn.append(label);
    btn.title = label;
    btn.setAttribute('aria-label',label);
    btn.onclick = action;
    return btn;
  }
  function dialog(title) {
    const frame = node(document.fullscreenElement || document.body,'dialog','dialog');
    frame.setAttribute('aria-label',title);
    const bar = node(frame,'div','bar');
    node(bar,'h2','heading',title);
    const close = () => frame.close();
    button(bar,'Stäng',close,'close',true);
    const body = node(frame,'div','content');
    const resources = [];
    function release() { resources.splice(0).forEach(url=>URL.revokeObjectURL(url)); }
    function url(blob) { const result = URL.createObjectURL(blob); resources.push(result); return result; }
    frame.addEventListener('keydown',e=>e.stopPropagation());
    frame.addEventListener('close',()=>{ release(); frame.remove(); },{once:true});
    frame.showModal();
    return {frame,body,close,url,release};
  }
  function ask(message, yes, onYes) {
    const d = dialog(message);
    const row = node(d.body,'div','actions');
    button(row,'Avbryt',d.close).focus();
    button(row,yes,()=>{ d.close(); onYes(); }).classList.add('rs-danger');
  }
  function download(parent, href) {
    const a = node(parent,'a','btn');
    a.href = href;
    a.download = 'ritskolan.png';
    a.innerHTML = icon('download')+'Ladda ner';
  }
  // Resolve only after commit, including quota and private-browsing failures.
  function galleryDB(mode, work) {
    return new Promise((resolve,reject)=>{
      const open = indexedDB.open('fp-ritskolan',1);
      open.onupgradeneeded = () => open.result.createObjectStore('pictures',{autoIncrement:true});
      open.onblocked = open.onerror = () => reject(new Error('gallery unavailable'));
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction('pictures',mode);
          const data = work(tx.objectStore('pictures'));
          tx.oncomplete = () => { db.close(); resolve(data); };
          tx.onabort = () => { db.close(); reject(tx.error); };
        } catch (e) { db.close(); reject(e); }
      };
    });
  }
  function gallery() {
    const d = dialog('Mitt galleri');
    node(d.body,'p','info','Teckningarna finns bara i den här webbläsaren. Andra som använder den kan också se dem.');
    const contents = node(d.body,'div','contents');
    const pageSize = 9;
    let page = 0;
    async function list() {
      d.release();
      contents.replaceChildren();
      const status = node(contents,'p','info','Hämtar bilder …');
      const items = [];
      try {
        await galleryDB('readonly',store=>{
          let skipped = !page;
          const request = store.openCursor(null,'prev');
          request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            if (!skipped) { skipped = true; cursor.advance(page*pageSize); return; }
            items.push({key:cursor.primaryKey,...cursor.value});
            if (items.length <= pageSize) cursor.continue();
          };
        });
      } catch {
        status.textContent = 'Galleriet kunde inte öppnas. Kontrollera att webbläsaren får spara data.';
        return;
      }
      if (!d.frame.open) return;
      if (!items.length && page) { page--; return list(); }
      if (!items.length) { status.textContent = 'Rita på skärmen och tryck på Spara så dyker din teckning upp här.'; return; }
      status.remove();
      const grid = node(contents,'div','grid');
      items.slice(0,pageSize).forEach(item=>{
        const src = d.url(item.blob);
        const tile = button(grid,'Öppna '+item.title,()=>{
          const view = dialog(item.title);
          const full = node(view.body,'img','full');
          full.src = view.url(item.blob);
          full.alt = 'Min teckning – '+item.title;
          const row = node(view.body,'div','actions');
          download(row,full.src);
          button(row,'Ta bort',()=>ask('Ta bort teckningen?','Ta bort',async()=>{
            try {
              await galleryDB('readwrite',store=>store.delete(item.key));
              view.close();
              if (d.frame.open) list();
            } catch { node(view.body,'p','info','Kunde inte ta bort bilden. Försök igen.'); }
          }),'clear').classList.add('rs-danger');
        },null,true);
        const img = node(tile,'img','thumb');
        img.src = src;
        img.alt = '';
        node(tile,'span','name',item.title);
        node(tile,'time','date',new Date(item.date).toLocaleDateString('sv-SE'));
      });
      const nav = node(contents,'div','actions');
      if (page) button(nav,'Föregående',()=>{page--; list();});
      if (items.length > pageSize) button(nav,'Nästa sida',()=>{page++; list();});
      d.frame.scrollTop = 0;
    }
    list();
  }

  function mount(host,{id,title,notice=()=>{}}) {
    const size = 1024;
    const root = node(host,'div','studio');
    const bar = node(root,'div','tools');
    const board = node(root,'div','board');
    const guide = node(board,'canvas','guide');
    guide.setAttribute('aria-hidden','true');
    const pad = node(board,'canvas','pad');
    pad.setAttribute('aria-label','Rita här med fingret, musen eller en penna');
    pad.width = pad.height = guide.width = guide.height = size;
    const ctx = pad.getContext('2d');
    const under = guide.getContext('2d');
    const strokes = [], undone = [];
    const base = document.createElement('canvas');
    base.width = base.height = size;
    let counter=0, baseKey=0, saved=0, active=null, color=swatches[0][1], erased=false, pending=false, source=null;
    const state = () => strokes.at(-1)?.key ?? baseKey;
    const dirty = () => state() !== saved;
    const undo = button(bar,'Ångra',()=>{ if (strokes.length && !active) {undone.push(strokes.pop()); redraw();} },'undo',true);
    const redo = button(bar,'Gör om',()=>{ if (undone.length && !active) {strokes.push(undone.pop()); redraw();} },'redo',true);
    const clear = button(bar,'Rensa ritbladet',()=>ask('Rensa ritbladet?','Rensa',()=>{
      strokes.push({key:++counter,clear:true});
      undone.length=0;
      redraw();
    }),'clear',true);
    const layer = button(bar,'Mall',()=>{
      guide.hidden=!guide.hidden;
      layer.setAttribute('aria-pressed',String(!guide.hidden));
      if (!guide.hidden) setGuide(source);
    },'layers');
    layer.title = 'Visa eller dölj mallen';
    layer.setAttribute('aria-pressed','true');
    layer.disabled=true;
    function setGuide(canvas) {
      source=canvas;
      layer.disabled=!source;
      if (guide.hidden) return;
      under.clearRect(0,0,size,size);
      if (!canvas?.width || !canvas.height) return;
      const scale = size/Math.max(canvas.width,canvas.height);
      const w=canvas.width*scale, h=canvas.height*scale;
      under.drawImage(canvas,(size-w)/2,(size-h)/2,w,h);
    }
    const palette=node(root,'div','palette');
    palette.setAttribute('role','group');
    palette.setAttribute('aria-label','Välj färg');
    const choices=swatches.map(([name,value])=>{
      const choice=button(palette,name,()=>{color=value; erased=false; tools();},null,true);
      choice.style.setProperty('--swatch',value);
      return choice;
    });
    const custom=node(palette,'label','mix');
    const picker=node(custom,'input');
    picker.type='color';
    picker.value='#92522d';
    picker.title='Blanda en egen färg';
    picker.setAttribute('aria-label',picker.title);
    picker.oninput=picker.onchange=()=>{color=picker.value; erased=false; tools();};
    const row=node(root,'div','row');
    const eraser=button(row,'Sudd',()=>{erased=!erased; tools();},'erase');
    const thickness=node(row,'label','size');
    const preview=node(thickness,'span','width');
    const range=node(thickness,'input');
    range.type='range';
    range.min='2'; range.max='56'; range.value='8';
    range.setAttribute('aria-label','Tjocklek');
    range.oninput=tools;
    const saveBtn=button(row,'Spara',save,'save');
    saveBtn.classList.add('rs-save');
    function tools() {
      choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(!erased && swatches[i][1]===color)));
      const selected=!erased && !swatches.some(pair=>pair[1]===color);
      custom.classList.toggle('rs-picked',selected);
      custom.style.setProperty('--mixed',picker.value);
      eraser.setAttribute('aria-pressed',String(erased));
      preview.style.setProperty('--width',Math.min(22,+range.value*.36+2)+'px');
      preview.style.setProperty('--paint',erased?'var(--muted)':color);
      undo.disabled=!strokes.length;
      redo.disabled=!undone.length;
      clear.disabled=!state() || !!strokes.at(-1)?.clear;
      saveBtn.disabled=pending || clear.disabled;
    }
    // Replay the exact weighted segments. The history is bounded on tablets.
    function draw(c,s,from=0) {
      if (s.clear) { c.clearRect(0,0,size,size); return; }
      c.globalCompositeOperation=s.erase?'destination-out':'source-over';
      c.lineCap=c.lineJoin='round';
      c.strokeStyle=c.fillStyle=s.color;
      for(let i=from;i<s.pts.length;i++) {
        const p=s.pts[i],a=s.pts[i-1];
        c.beginPath();
        if (!a) { c.arc(p.x,p.y,p.w/2,0,Math.PI*2); c.fill(); }
        else {
          c.moveTo(a.x,a.y);
          c.lineTo(p.x,p.y);
          c.lineWidth=(p.w+a.w)/2;
          c.stroke();
        }
      }
      c.globalCompositeOperation='source-over';
    }
    function redraw() {
      ctx.clearRect(0,0,size,size);
      if (baseKey) ctx.drawImage(base,0,0);
      strokes.forEach(s=>draw(ctx,s));
      tools();
    }
    function move(e) {
      if (active?.pointer !== e.pointerId) return;
      const box=pad.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const start=active.pts.length;
      const series=e.getCoalescedEvents?.();
      for(const sample of series?.length ? series : [e]) {
        const x=(sample.clientX-box.left)*size/box.width;
        const y=(sample.clientY-box.top)*size/box.height;
        const prev=active.pts.at(-1);
        if (prev && x===prev.x && y===prev.y) continue;
        const w=active.width*(sample.pointerType==='pen' && sample.pressure ? .35+1.3*sample.pressure : 1);
        active.pts.push({x,y,w});
      }
      draw(ctx,active,start);
    }
    function end(e) {
      if (active?.pointer!==e.pointerId) return;
      if (e.type==='pointerup') move(e);
      active=null;
      if(strokes.length>128) {
        const old=strokes.shift();
        draw(base.getContext('2d'),old);
        baseKey=old.key;
      }
      tools();
    }
    pad.onpointerdown=e=>{
      if (active || (e.button!==0 && e.button!==5)) return;
      e.preventDefault();
      const erase=erased || e.button===5;
      if(erase && clear.disabled) return;
      pad.setPointerCapture(e.pointerId);
      active={pointer:e.pointerId,key:++counter,erase,color,width:erase?Math.max(28,+range.value*1.6):+range.value,pts:[]};
      strokes.push(active);
      undone.length=0;
      move(e);
    };
    pad.onpointermove=move;
    pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=end;
    pad.oncontextmenu=e=>e.preventDefault();
    function hasDrawing() {
      if(!state() || strokes.at(-1)?.clear) return false;
      const data=ctx.getImageData(0,0,size,size).data;
      for(let p=3;p<data.length;p+=4) if(data[p])return true;
      return false;
    }
    async function save() {
      if (pending || active) return false;
      if (!hasDrawing()) {notice('Rita något på bladet först.'); return false;}
      if (!dirty()) {notice('Din teckning finns redan i Mitt galleri.'); return true;}
      pending=true;
      tools();
      const key=state();
      const flat=document.createElement('canvas');
      flat.width=flat.height=size;
      const paint=flat.getContext('2d');
      paint.fillStyle='#fff';
      paint.fillRect(0,0,size,size);
      paint.drawImage(pad,0,0);
      const blob=await new Promise(resolve=>flat.toBlob(resolve,'image/png'));
      try {
        if (!blob) throw new Error('no data');
        await galleryDB('readwrite',store=>store.add({id,title,date:Date.now(),blob}));
        saved=key;
        notice('Sparad i Mitt galleri i den här webbläsaren.');
        return true;
      } catch {
        const d=dialog('Galleriet kunde inte spara bilden');
        node(d.body,'p','info','Ladda ner en kopia till din enhet så har du bilden kvar.');
        download(d.body,blob?d.url(blob):flat.toDataURL());
        return false;
      } finally {pending=false; tools();}
    }
    tools();
    return {setGuide,save,hasInk:()=>dirty() && hasDrawing(),isDirty:dirty,hasDrawing,destroy() {
      source=active=null;
      root.remove();
      for(const canvas of [base,guide,pad])canvas.width=canvas.height=0;
      strokes.length=undone.length=0;
    }};
  }
  // Only measure light, local line contrast and the space around the lines.
  // Box averages suppress gradual shadows across the page.
  function tips(ctx,w,h) {
    const data=ctx.getImageData(0,0,w,h).data;
    const light=new Uint8Array(w*h), sums=new Uint32Array((w+1)*(h+1));
    const stride=w+1;
    let bright=0;
    for(let y=0;y<h;y++) {
      let row=0;
      for(let x=0;x<w;x++){
        const i=y*w+x;
        light[i]=Math.round((data[i*4]*3+data[i*4+1]*6+data[i*4+2])/10);
        if (light[i]>146) bright++;
        row+=light[i];
        sums[(y+1)*stride+x+1]=sums[y*stride+x+1]+row;
      }
    }
    if (bright<w*h*.4) return 'Bilden ser ganska mörk ut. Prova att lägga pappret nära ett fönster och ta ett nytt foto utan skugga.';
    const r=Math.max(3,Math.floor(Math.min(w,h)/35));
    const cols=new Uint16Array(w), rows=new Uint16Array(h);
    let count=0, contrast=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const l=Math.max(0,x-r),t=Math.max(0,y-r),b=Math.min(h,y+r+1),f=Math.min(w,x+r+1);
      const local=(sums[b*stride+f]-sums[t*stride+f]-sums[b*stride+l]+sums[t*stride+l])/((f-l)*(b-t));
      const delta=local-light[y*w+x];
      if (delta>20) { count++; contrast+=delta; cols[x]++; rows[y]++; }
    }
    if (count<w*h*.0015) return 'Jag hittar bara några få tydliga streck. Fyll i en linje du gillar lite mörkare eller prova att ta bilden närmare.';
    if (contrast/count<39) return 'Strecken ser ljusa ut. Prova att fylla i några konturer lite mörkare och låt resten vara ljust.';
    function margin(bins) {
      let n=0;
      for(let i=0;i<bins.length;i++) if ((n+=bins[i])>count*.015) return i/bins.length;
      return 0;
    }
    const a=margin(cols), b=margin(cols.reverse()), c=margin(rows), d=margin(rows.reverse());
    if (Math.min(a,b,c,d)<.02) return 'Linjerna når nästan ut till kanten av fotot. Prova att lämna en ljus ram runt hela motivet nästa gång.';
    if (a+b>.5 && c+d>.5) return 'Du har gott om plats runt motivet. Vad skulle kunna finnas i bakgrunden? Prova att rita dit en liten detalj.';
    if (Math.abs(a-b)>.32 || Math.abs(c-d)>.32) {
      const area=Math.abs(a-b)>Math.abs(c-d) ? (a>b?'till vänster':'till höger') : (c>d?'upptill':'nedtill');
      return 'Du har extra plats '+area+' i bilden. Vad skulle du vilja lägga till där?';
    }
    return 'Strecken syns tydligt och det finns luft runt motivet. Prova att lägga en mjuk skugga på ena sidan för att få mer djup.';
  }
  function photo({title='Min teckning'}={}) {
    const d=dialog('Tips om din teckning');
    node(d.body,'p','info','Fota bara teckningen. Lämna namn och personer utanför bilden. Fotot stannar på enheten och sparas inte i How to Draw.');
    node(d.body,'p','info','Du får tips om ljus, streck och placering. Vi känner inte igen motivet.');
    const actions=node(d.body,'div','actions');
    const preview=node(d.body,'canvas','photo');
    preview.hidden=true;
    preview.setAttribute('aria-label','Ditt foto – '+title);
    const result=node(d.body,'p','tip');
    result.setAttribute('role','status');
    let revision=0;
    for(const camera of [true,false]){
      const input=node(d.body,'input');
      input.hidden=true;
      input.type='file';
      input.accept='image/*';
      if (camera) input.setAttribute('capture','environment');
      button(actions,camera?'Ta foto':'Välj bild',()=>input.click(),camera?'camera':null);
      input.onchange=async()=>{
        const file=input.files[0];
        input.value='';
        if(!file) return;
        const id=++revision;
        preview.hidden=true;
        result.textContent='Tittar på ljus och linjer …';
        const img=new Image();
        try {
          if (!/^image\/(jpeg|png|webp|heic|heif|avif|gif|bmp)$/i.test(file.type) || file.size>35*1024*1024) throw Error();
          img.src=d.url(file);
          await img.decode();
          if (!d.frame.open || revision!==id) return;
          const scale=Math.min(1,430/Math.max(img.naturalWidth,img.naturalHeight));
          const w=preview.width=Math.round(img.naturalWidth*scale), h=preview.height=Math.round(img.naturalHeight*scale);
          if(Math.min(w,h)<50) throw Error();
          const c=preview.getContext('2d',{willReadFrequently:true});
          c.fillStyle='#fff';
          c.fillRect(0,0,w,h);
          c.drawImage(img,0,0,w,h);
          result.textContent=tips(c,w,h);
          preview.hidden=false;
          d.frame.scrollTop=d.frame.scrollHeight;
        } catch {
          if(revision===id) result.textContent='Det gick inte att läsa fotot. Prova en annan bild i JPG eller PNG.';
        } finally {
          if (img.src) URL.revokeObjectURL(img.src);
          img.removeAttribute('src');
        }
      };
    }
    d.frame.addEventListener('close',()=>{revision++; preview.width=preview.height=0;},{once:true});
  }
  window.RitStudio={mount,gallery,photo};
})();
