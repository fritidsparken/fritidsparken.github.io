/* Dagens utmaning: framsteg lagras lokalt och uppdateras av spelens händelser. */
(() => {
  'use strict';
  const key = 'fp-daily-challenge-v1';
  const today = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Stockholm', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
  const read = () => { try { const data = JSON.parse(localStorage.getItem(key) || '{}'); return data && typeof data === 'object' ? data : {}; } catch (_) { return {}; } };
  const dayNumber = d => Math.floor(Date.parse(d + 'T00:00:00Z') / 86400000);
  function tasks(date) {
    const n = dayNumber(date);
    const goals = [1, 2, 3], flies = [3, 5, 7], holes = [1, 2, 3];
    const f=flies[n%3], g=goals[Math.floor(n/3)%3], h=holes[Math.floor(n/9)%3];
    return [
      {id:'frog', event:'fly', target:f, icon:'🐸', game:'Grodhoppet', title:`Samla ${f} flugor`, url:'/games/grodhoppet/'},
      {id:'golf', event:'hole', target:h, icon:'⛳', game:'Minigolf', title:`Klara ${h} hål`, url:'/games/minigolf/'},
      {id:'football', event:'goal', target:g, icon:'⚽', game:'Straffläggaren', title:`Gör ${g} mål`, url:'/games/strafflaggaren/'}
    ];
  }
  function record(event) {
    const date=today(), task=tasks(date).find(t=>t.event===event); if(!task)return;
    const data=read(); data[date] ||= {}; const prev=Number(data[date][task.id])||0;
    if(prev>=task.target)return;
    data[date][task.id]=Math.min(task.target,prev+1);
    try { localStorage.setItem(key,JSON.stringify(data)); } catch (_) { return; }
    if(data[date][task.id]===task.target){
      const note=document.createElement('div'); note.className='fp-daily-toast'; note.setAttribute('role','status'); note.textContent='⭐ Dagens uppdrag klart!'; document.body.append(note); setTimeout(()=>note.remove(),3500);
    }
    window.dispatchEvent(new Event('fp-daily-update'));
  }
  // The same module records events on standalone game pages and renders
  // the shareable daily challenge in the park's normal category view.
  const style=document.createElement('link');
  style.rel='stylesheet';style.href='/css/daily-challenge.css?v=dagens-20261231-2';
  document.head.append(style);
  let section,previous;
  function mount(catalog){
    if(!section){
      section=document.createElement('section');
      section.id='fp-daily-panel';
      section.className='fp-daily';
      section.setAttribute('aria-label','Dagens tre uppdrag');
      for(const event of ['pageshow','focus','storage','fp-daily-update'])window.addEventListener(event,render);
      setInterval(render,60000);
    }
    catalog.replaceChildren(section);
    render();
  }
  window.FPDaily={record,mount};
  function render(){
    if(!section?.isConnected)return;
    const date=today(), data=read(), current=data[date]||{}, list=tasks(date), done=list.filter(t=>(Number(current[t.id])||0)>=t.target).length;
    const totals=Object.keys(data).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).reduce((a,d)=>{ const all=tasks(d); const count=all.filter(t=>(Number((data[d]||{})[t.id])||0)>=t.target).length; a.stars+=count; if(count===3)a.trophies++; return a; },{stars:0,trophies:0});
    const pretty=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',weekday:'long',day:'numeric',month:'long'}).format(new Date());
    const signature=JSON.stringify([date,current,totals]);
    if(previous===signature)return;
    previous=signature;
    section.innerHTML=`<div class="fp-daily-head"><div><span class="fp-daily-kicker">🏆 ${pretty}</span><h2>Tre uppdrag</h2><p>Hur många klarar du i dag?</p></div><div class="fp-daily-progress" aria-label="${done} av 3 uppdrag klara"><strong>${done}<span> / 3</span></strong><small>uppdrag klara</small></div></div><div class="fp-daily-cards">${list.map(t=>{const count=Math.min(t.target,Number(current[t.id])||0), complete=count>=t.target; return `<a class="fp-daily-card ${complete?'is-done':''}" href="${t.url}"><span class="fp-daily-icon" aria-hidden="true">${t.icon}</span><span class="fp-daily-copy"><small>${t.game}</small><strong>${t.title}</strong><span>${complete?'⭐ Klart!':`${count} av ${t.target} · Spela →`}</span></span></a>`}).join('')}</div><p class="fp-daily-footer">${done===3?`🏆 Hurra! Alla uppdrag klara! Du har ${totals.stars} stjärnor och ${totals.trophies} pokaler.`:`⭐ ${totals.stars} stjärnor · 🏆 ${totals.trophies} pokaler · Nya uppdrag varje dag.`}</p>`;
  }
})();
