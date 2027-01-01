/* One shared board, independent of the local height and jump records. */
(()=>{
  'use strict';
  const endpoint='https://bglrvlswqsuahqyytvny.supabase.co/functions/v1/swing-scores';
  const apikey='sb_publishable_6IU6ykRQuyEQ6KuVUFd6pg_RCE-83Gw';
  const cities={stockholm:'Stockholm',paris:'Paris',ny:'New York'};
  const $=id=>document.getElementById('scores'+id);
  const dialog=$(''),form=$('Form'),input=$('Name'),list=$('List');
  const feedback=$('Feedback'),status=$('Status'),refresh=$('Refresh'),submit=$('Submit');
  const metres=dm=>(dm/10).toFixed(1).replace('.',',')+' m';
  let landing=null,view=null,readToken=0,poll=0,previous='';
  function uuid(){
    if(crypto.randomUUID)return crypto.randomUUID();
    const b=crypto.getRandomValues(new Uint8Array(16));
    b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
    return Array.from(b,(v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('');
  }
  async function request(body){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);
    try{
      const response=await fetch(endpoint,{
        method:body?'POST':'GET',credentials:'omit',cache:'no-store',signal:c.signal,
        headers:body?{apikey,'Content-Type':'application/json'}:{apikey},
        body:body?JSON.stringify(body):undefined
      });
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'unavailable');
      if(!Array.isArray(data.rows)||data.rows.length>5||!data.rows.every(row=>
        typeof row.name==='string'&&Object.hasOwn(cities,row.city)&&Number.isInteger(row.dm)
      ))throw Error('unavailable');
      return data;
    }finally{clearTimeout(timer)}
  }
  function text(tag,value,cls){
    const el=document.createElement(tag);el.textContent=value;
    if(cls)el.className=cls;
    return el;
  }
  function render(rows){
    status.textContent=rows.length?'':'Ingen har sparat ett hopp än. Blir du först?';
    const signature=JSON.stringify([rows,view?.savedName]);
    if(previous===signature)return;
    previous=signature;
    list.replaceChildren(...rows.map((row,i)=>{
      const li=document.createElement('li'),player=document.createElement('span');
      player.className='score-runner';
      player.append(text('strong',row.name),text('small',cities[row.city]));
      if(view?.savedName===row.name&&view.dm===row.dm&&view.city===row.city)li.className='mine';
      li.append(text('span',i+1,'score-rank'),player,text('b',metres(row.dm)));
      return li;
    }));
  }
  async function load(){
    if(!dialog.open||document.hidden||view?.busy||refresh.disabled)return;
    const token=++readToken;
    refresh.disabled=true;
    if(!list.childElementCount)status.textContent='Hämtar topplistan …';
    try{
      const {rows}=await request();
      if(token===readToken)render(rows);
    }catch{
      if(token===readToken)status.textContent=list.childElementCount?
        'Kunde inte uppdatera. Visar senaste listan.':'Kunde inte hämta listan. Tryck på uppdatera för att försöka igen.';
    }finally{if(token===readToken)refresh.disabled=false}
  }
  function updateForm(){
    form.hidden=!view||view.done||view.proof===null;
    feedback.textContent=view?.message||'';
    submit.disabled=input.disabled=!!view?.busy;
    submit.textContent=view?.busy?'Sparar …':'Spara';
    refresh.disabled=!!view?.busy;
    if(view){
      $('Jump').textContent=metres(view.dm);
      $('City').textContent=cities[view.city];
      $('SaveLabel').textContent=view.done||view.proof===null?'Visa topplistan':'Spara på topplistan';
    }
  }
  function open(jump){
    view=jump;previous='';list.replaceChildren();status.textContent='';
    input.value=jump?.draft||'';input.removeAttribute('aria-invalid');
    updateForm();dialog.showModal();dialog.scrollTop=0;
    load();clearInterval(poll);poll=setInterval(load,30000);
  }
  $('Menu').onclick=()=>open(null);
  $('Save').onclick=()=>open(landing);
  $('Close').onclick=()=>dialog.close();
  refresh.onclick=load;
  dialog.addEventListener('close',()=>{
    clearInterval(poll);readToken++;view=null;input.value='';
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
  window.addEventListener('online',load);
  input.addEventListener('input',()=>{
    if(view){view.draft=input.value;view.message=''}
    feedback.textContent='';input.removeAttribute('aria-invalid');
  });
  form.onsubmit=async e=>{
    e.preventDefault();
    const entry=view;
    if(!entry||entry.busy||entry.done||entry.proof===null)return;
    const name=input.value.trim().normalize('NFC');
    if(name.length>14||!/^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]{2,14}[0-9]{0,2}$/.test(name)){
      input.setAttribute('aria-invalid','true');input.focus();
      feedback.textContent='Skriv 2–14 tecken utan mellanslag. Börja med två bokstäver. Avsluta med högst två siffror.';
      return;
    }
    const {attempt,city,dm,proof}=entry;
    entry.draft=name;entry.busy=true;entry.message='Kontrollerar hoppet …';readToken++;
    updateForm();
    try{
      const {rows,result}=await request({attempt,city,dm,proof,name});
      if(!['saved','shorter','outside'].includes(result))throw Error('unavailable');
      entry.done=true;entry.proof=null;
      if(result==='saved'){
        entry.savedName=name;
        const place=rows.findIndex(row=>row.name===name&&row.dm===dm)+1;
        entry.message='Sparat! '+name+' hoppade '+metres(dm)+(place?' och tog plats '+place:'')+'.';
      }else if(result==='shorter'){
        entry.message='Det finns redan ett lika långt eller längre hopp med det smeknamnet.';
      }else{
        entry.message='Du hoppade '+metres(dm)+'. Hoppa längre än '+metres(rows[4].dm)+' för att nå topp 5!';
      }
      if(view===entry)render(rows);
    }catch(err){
      entry.message=({
        nickname:'Välj ett annat smeknamn och försök igen.',
        wait:'Många sparar just nu. Vänta en minut och försök igen.',
        jump:'Hoppet gick inte att bekräfta. Ladda om spelet och gör ett nytt hopp.',
        used:'Det här hoppet är redan sparat.'
      })[err.message]||'Kunde inte bekräfta att hoppet sparades. Kontrollera nätet och försök igen.';
      if(err.message==='used')entry.done=true;
      if(view===entry&&err.message==='nickname')input.setAttribute('aria-invalid','true');
    }finally{
      entry.busy=false;
      if(landing===entry&&entry.done)$('SaveLabel').textContent='Visa topplistan';
      if(view===entry){
        updateForm();
        if(entry.done){dialog.scrollTop=0;$('Close').focus({preventScroll:true})}
        if(!list.childElementCount)load();
      }
    }
  };
  window.SwingScores={landed(city,dm,proof){
    landing={city,dm,proof,attempt:uuid(),message:proof===null?
      'Omgången var för lång för att kunna kontrolleras. Prova ett kortare försök.':''};
    $('SaveLabel').textContent=proof===null?'Visa topplistan':'Spara på topplistan';
  }};
})();
