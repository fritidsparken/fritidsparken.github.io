/* Attach to the published Mega Dome page without rebuilding its bundled 3D assets. */
(() => {
  'use strict';
  const course = 'krossa-24';
  const menu = document.getElementById('menu');
  const finish = document.getElementById('finish');
  const tools = document.querySelector('header .row');
  if (!menu || !finish || !tools || document.getElementById('truck-records')) return;

  let room;
  const style = document.createElement('style');
  style.textContent = `
    #truckTogether {background:#6de5d3;color:#0b0f18;align-self:stretch}
    #truckTogether:hover {background:#a9fff1}
    .actions:has(#truckTogether) {gap:clamp(5px,1vw,12px)}
    .actions:has(#truckTogether) .cta {font-size:clamp(15px,1.42vw,24px);gap:.5em;padding-inline:.83em}
    @media(max-width:750px){
      .actions:has(#truckTogether) #play svg,.actions:has(#truckTogether) #help svg{display:none}
      .actions:has(#truckTogether) #help{padding:3px;font-size:12px}
      .actions:has(#truckTogether) .cta {font-size:clamp(13px,3.8vw,16px)!important;padding:4px .68em}
    }
    @media(max-width:385px){
      #truckTogether{white-space:normal;max-width:8.3em;line-height:1.13}
    }
    #truck-records {
      width:auto;aspect-ratio:auto;height:clamp(40px,3.8vw,60px);padding:0 .82em;
      gap:.42em;color:var(--acid);border-color:#e1ff358f;letter-spacing:.02em;
      font:400 clamp(14px,1.15vw,19px) Anton,Arial,sans-serif;
    }
    #truck-records:focus-visible {outline:3px solid white;outline-offset:2px}
    header:has(#truck-records:not([hidden])) {justify-content:flex-end}
    header:has(#truck-records:not([hidden])) #brand {display:none}
    @media (max-height:500px) {#truck-records {height:35px}}
    @media (max-width:380px) {#truck-records {padding:0 .58em}}
    @media (max-width:355px) {
      #truck-records svg {display:none}
      body #fp-game-menu-back {padding-inline:6px!important}
    }
  `;
  document.head.append(style);
  const button = document.createElement('button');
  button.id = 'truck-records';
  button.className = 'sq';
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.title = 'Topplista för Tidjakt';
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 4H2Q2 12 8 12M18 4H22Q22 12 16 12M6 2H18V6C18 18 6 18 6 6ZM12 15V21M7 21H17"/></svg>Topplista';
  button.onclick = () => window.FPRecords.open(course);
  tools.prepend(button);
  const showMenu = () => { button.hidden = menu.hidden || !window.FPRecords; };
  showMenu();
  new MutationObserver(showMenu).observe(menu, {attributes:true, attributeFilter:['hidden']});

  const byId = id => document.getElementById(id);
  const together = document.createElement('button');
  together.id='truckTogether';
  together.className='cta';
  together.setAttribute('aria-haspopup','dialog');
  together.textContent='Spela tillsammans';
  function mount(){
    // A direct invite can open before Mega Dome has finished initialising.
    // Wait for the engine to wire the play button before allowing a join.
    if(!byId('loading').hidden){
      const loaded=new MutationObserver(()=>{
        if(!byId('loading').hidden){loaded.disconnect();mount()}
      });
      loaded.observe(byId('loading'),{attributes:true,attributeFilter:['hidden']});
      return;
    }
    byId('play').after(together);
    const choices=[...byId('choices').children];
    window.FPTogether.register({
      game:'monster-truck-legends',button:together,
      tracks:[{id:course,label:'Mega Dome · Tidjakt'}],
      start(session){
        if(!byId('loading').hidden)throw Error('Mega Dome laddas');
        room={session,previous:choices.find(b=>b.getAttribute('aria-pressed')==='true')};
        choices[1].click();
      },
      go(){
        if(!room)return;
        byId('repair').hidden=true;
        byId('play').click();
      },
      stop(){
        if(!room)return;
        const {previous}=room;
        room=null;
        byId('repair').hidden=false;
        if(menu.hidden)byId('home').click();
        previous?.click();
      }
    });
    let count=-1;
    new MutationObserver(()=>{
      const now=parseInt(byId('count').textContent,10);
      if(room?.session.started() && Number.isInteger(now) && now!==count){
        room.session.send([Math.min(1,now/24)]);
        count=now;
      }
    }).observe(byId('count'),{childList:true});
    byId('home').addEventListener('click',e=>{
      if(!room)return;
      e.stopImmediatePropagation();
      room.session.leave();
    },true);
  }
  if(window.FPTogether)mount();
  else{
    const script=document.createElement('script');
    script.src='../shared/together.js?v=namn1';
    script.onload=mount;
    document.head.append(script);
  }

  // The result is filled synchronously after #finish becomes visible. Its
  // first line is this run, and its second line is the previous/best time.
  let visible = !finish.hidden;
  new MutationObserver(() => {
    if (visible === !finish.hidden) return;
    visible = !finish.hidden;
    if (!visible || !/^TIDJAKT\b/.test(document.getElementById('roundName').textContent)) return;
    const line = document.getElementById('detail').textContent.split('\n')[0].trim();
    const parts = /^24 av 24 bilar\s*·\s*(\d+):([0-5]\d),(\d{2})$/.exec(line);
    if (!parts) return;
    const ms = Number(parts[1])*60000 + Number(parts[2])*1000 + Number(parts[3])*10;
    if (!Number.isSafeInteger(ms) || ms<=0) return;
    if(room){
      finish.hidden=true;
      room.session.send([1]);
      room.session.finish(Math.max(ms,room.session.elapsed()));
    } else window.FPRecords?.finish({course, value:ms});
  }).observe(finish, {attributes:true, attributeFilter:['hidden']});
})();
