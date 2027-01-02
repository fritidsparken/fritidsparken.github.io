// One name per open room dialog. No storage, URL parameters or tracking.
// The room worker uses the same validation without mounting any UI.
(() => {
  'use strict';
  function clean(value, maxLength = 16) {
    if (typeof value !== 'string' || value.length > 80) return '';
    const name = value.normalize('NFKC').trim().replace(/ +/g,' ');
    if (!name || name.length > maxLength || !/^[\p{L}\p{M}0-9 -]+$/u.test(name)
      || !/\p{L}/u.test(name) || (name.match(/[0-9]/g) || []).length > 3) return '';
    return name;
  }
  const names = ['Räven','Blixten','Luna','Kometen','Fenix','Pandan','Mango','Nova','Pärlan',
    'Solen','Zigge','Flamman','Kiwi','Tigern','Månen','Blixt','Stella','Smulan','Vargen',
    'Draken','Bävern','Delfin','Vågen','Uttern','Snöboll','Ninja','Zorro','Ugglan','Bubblan','Lodjur'];
  function mount(container, {maxLength=16, label='Ditt spelarnamn', initial='', light=false}={}) {
    const host=document.createElement('div');
    host.style.cssText='display:block;width:100%;min-width:0;max-width:100%;margin:0;padding:0';
    const root=host.attachShadow({mode:'open'});
    root.innerHTML=`
      <style>
        *{box-sizing:border-box}
        section{--bg:#101c38;--text:#f7fbff;--soft:#cbd9ed;--edge:#8498c188;--accent:#61f6dd;
          --fill:#324260;--active:#092b31;--warn:#ffd397;color-scheme:dark;
          text-align:left;text-transform:none;text-shadow:none;letter-spacing:normal;color:var(--text);
          font:700 14px/1.3 ui-rounded,'Avenir Next','Segoe UI',system-ui,sans-serif;
          background:var(--bg);border:1px solid var(--edge);border-radius:16px;padding:11px;min-width:0}
        section.light{--bg:#fffdf6;--text:#17364a;--soft:#405567;--edge:#91abae;--accent:#11676a;
          --fill:#e3f2ef;--active:white;--warn:#98380c;color-scheme:light}
        label{display:block;font-weight:850;font-size:14px}
        .line,.options{display:grid;align-items:stretch;gap:6px;margin-top:7px;grid-template-columns:minmax(0,1fr) auto}
        .options{grid-template-columns:repeat(3,minmax(0,1fr))}
        input,button{font:inherit;border:1px solid var(--edge);min-width:0;min-height:40px;color:inherit;
          border-radius:11px;appearance:none;touch-action:manipulation}
        input{width:100%;font-size:16px;background:var(--bg);padding:7px 10px;user-select:text;-webkit-user-select:text;
          -webkit-text-fill-color:currentColor;caret-color:var(--accent)}
        input:focus,button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
        button{display:flex;align-items:center;justify-content:center;gap:5px;font-weight:800;
          font-size:clamp(12px,3.8vw,14px);background:var(--fill);padding:5px 3px;cursor:pointer}
        button:hover{border-color:var(--accent)}
        button:active{transform:translateY(1px)}
        button[aria-pressed=true]{color:var(--active);background:var(--accent);border-color:var(--accent)}
        #more{padding:5px 9px;color:var(--accent);background:transparent}
        svg{flex:none;width:17px;height:17px}
        small{display:block;margin-top:6px;color:var(--soft);font-size:12px;font-weight:600;line-height:1.35}
        small.invalid{color:var(--warn)}
        @media(max-width:365px),(max-height:490px){section{padding:8px}.options,.line{gap:4px;margin-top:5px}button{font-size:12px}#more{padding-inline:6px}}
      </style>
      <section>
        <label for="nickname"></label>
        <div class="line">
          <input id="nickname" type="text" autocomplete="off" autocapitalize="words" autocorrect="off"
            spellcheck="false" aria-describedby="hint" placeholder="Skriv ett smeknamn">
          <button type="button" id="more" aria-label="Visa fler namn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 11a9 9 0 0 1 15-6l3 3m0-6v6h-6M21 13a9 9 0 0 1-15 6l-3-3m0 6v-6h6"/>
            </svg>Fler namn
          </button>
        </div>
        <div class="options" role="group" aria-label="Välj ett namn" aria-live="polite">
          <button type="button"></button><button type="button"></button><button type="button"></button>
        </div>
        <small id="hint" role="status"></small>
      </section>`;
    if(light)root.querySelector('section').classList.add('light');
    root.querySelector('label').textContent=label;
    const input=root.querySelector('input'),hint=root.querySelector('small');
    input.maxLength=maxLength;
    const choices=[...root.querySelectorAll('.options button')];
    const pool=names.filter(s=>s.length<=maxLength);
    let fallback='',custom=false;
    function refresh(){
      const typed=clean(input.value,maxLength);
      const invalid=input.value.trim()!==''&&!typed;
      hint.classList.toggle('invalid',invalid);
      input.setAttribute('aria-invalid',String(invalid));
      hint.textContent=invalid?'Använd bokstäver och högst tre siffror. Annars blir du '+fallback+'.':
        !typed?'Utan eget namn blir du '+fallback+'.':'Skriv ett smeknamn eller välj ett förslag.';
      for(const b of choices)b.setAttribute('aria-pressed',String(b.textContent===(typed||fallback)));
    }
    function choose(name){
      fallback=input.value=name;custom=false;refresh();
    }
    function suggest(){
      const skip=choices.map(b=>b.textContent);
      const available=pool.filter(n=>!skip.includes(n));
      for(const b of choices)b.textContent=available.splice(Math.floor(Math.random()*available.length),1)[0];
      if(!custom)choose(choices[0].textContent);
      else refresh();
    }
    for(const b of choices)b.addEventListener('click',()=>choose(b.textContent));
    root.querySelector('#more').addEventListener('click',suggest);
    input.addEventListener('focus',()=>{if(!custom)input.select()});
    input.addEventListener('input',()=>{custom=!!input.value.trim();refresh()});
    for(const event of ['keydown','keyup','keypress']){
      input.addEventListener(event,e=>{if(e.key!=='Escape')e.stopPropagation()});
    }
    suggest();
    if(clean(initial,maxLength)){
      input.value=clean(initial,maxLength);
      custom=!pool.includes(input.value);
      if(!custom){
        if(!choices.some(b=>b.textContent===input.value))choices[0].textContent=input.value;
        fallback=input.value;
      }
      refresh();
    }
    container.replaceChildren(host);
    return {value:()=>clean(input.value,maxLength)||fallback,focus:()=>input.focus()};
  }
  globalThis.FPPlayerName=Object.freeze({clean,mount});
})();
