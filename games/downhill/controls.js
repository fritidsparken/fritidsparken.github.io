// The pitch is measured relative to the position in which the user holds the screen.
// Project gravity onto the top edge of the current screen in either landscape orientation.
const forestControl=(()=>{
  let neutral=null, latest=null, angle=null, active=false, value=0, lastSample=0;
  let padX=0,padY=0,lastKeys=0,timeout=0, session=0;
  const button=document.getElementById("tilt");
  const hint=document.getElementById("tiltHint");
  function reset(){
    neutral=latest=null; angle=null; value=0; lastSample=0;
  }
  function stop(){
    session++;
    active=false;
    reset();
    window.removeEventListener("deviceorientation",read);
    clearTimeout(timeout);
    button.setAttribute("aria-pressed","false");
    button.textContent="Lutning av";
  }
  function read(e){
    if(!active || !Number.isFinite(e.beta)||!Number.isFinite(e.gamma)) return;
    const deg=Math.PI/180, rotation=window.screen.orientation?.angle ?? window.orientation ?? 0;
    if(angle!==rotation){reset();angle=rotation}
    const b=e.beta*deg,g=e.gamma*deg,a=rotation*deg;
    const pitch=Math.atan2(Math.sin(b)*Math.cos(a)-Math.cos(b)*Math.sin(g)*Math.sin(a),Math.cos(b)*Math.cos(g))/deg;
    if(!Number.isFinite(pitch))return;
    if(neutral===null){
      neutral=pitch;
      clearTimeout(timeout);
      hint.textContent="Luta överkanten bort från dig för att öka farten.";
    }
    latest=pitch;
    lastSample=performance.now();
  }
  function fallback(){
    stop();
    hint.textContent="Lutning saknas eller nekades. För spaken uppåt för att trampa.";
  }
  button.onclick=async()=>{
    if(active){stop();hint.textContent="För spaken framåt för att öka farten.";return}
    const sensor=window.DeviceOrientationEvent, key=++session;
    if(!sensor)return fallback();
    try{
      const answer=typeof sensor.requestPermission==="function"?await sensor.requestPermission():"granted";
      if(key!==session)return;
      if(answer!=="granted")return fallback();
      active=true;button.setAttribute("aria-pressed","true");button.textContent="Lutning på";
      hint.textContent="Håll mobilen som när du spelar.";
      window.addEventListener("deviceorientation",read);
      timeout=setTimeout(()=>{if(latest===null)fallback()},3200);
    }catch{if(key===session)fallback()}
  };
  function zero(){neutral=latest;release()}
  function release(){
    value=padX=padY=0;lastKeys=0;
  }
  function poll(dt){
    const fresh=active && latest!==null && neutral!==null && performance.now()-lastSample<1600;
    const delta=fresh ? (neutral-latest+540)%360-180:0;
    value=mix(value,clamp((delta-3)/19,0,1),1-Math.exp(-11*dt));
    let pad;
    try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}catch{}
    const axis=u=>Math.sign(u)*clamp((Math.abs(u)-.1)/.9,0,1);
    padX=axis(pad?.axes[0]||0);
    padY=axis(-(pad?.axes[1]||0));
    const bits=(pad?.buttons[0]?.pressed?1:0)|(pad?.buttons[1]?.pressed?2:0);
    if((bits&1)&&!(lastKeys&1))jumpBuffer=.13;
    if((bits&2)&&!(lastKeys&2)){act("trick",true,"controller");act("trick",false,"controller")}
    lastKeys=bits;
  }
  return {poll,zero,release,stop, get enabled(){return active}, get x(){return padX},
    get y(){return padY<-.04?padY:Math.max(padY,value)}};
})();
