/* Optional local, silent jump film. The only stream is the composited game
   canvas. No screen, camera, microphone, sharing or network APIs are used. */
window.makeRecorder=function makeRecorder(){
  'use strict';
  const link=document.getElementById('clip');
  let current=null, download='';
  const safe=fn=>{try{return fn()}catch{return undefined}};
  function clearLink(){
    if(link){
      link.hidden=true;
      link.removeAttribute('href');
      link.removeAttribute('download');
    }
    if(download)safe(()=>URL.revokeObjectURL(download));
    download='';
  }
  function release(session){
    clearTimeout(session.watchdog);
    if(session.recorder){
      const r=session.recorder;
      r.onerror=r.onstop=r.ondataavailable=null;
      if(r.state!=='inactive')safe(()=>r.stop());
    }
    if(session.stream)for(const track of session.stream.getTracks())safe(()=>track.stop());
    session.chunks.length=0;
    session.canvas.width=session.canvas.height=1;
    if(current===session)current=null;
  }
  function reset(){
    if(current)release(current);
    clearLink();
  }
  function publish(s){
    // A previous attempt can still dispatch a final chunk after a quick retry.
    if(current!==s)return;
    try{
      if(!s.finished||!s.chunks.length)return;
      const type=s.chunks[0].type||s.recorder.mimeType||s.mime;
      if(!/^video\/(mp4|webm)\b/i.test(type))return;
      const blob=new Blob(s.chunks,{type});
      if(!blob.size)return;
      const ext=/^video\/mp4/i.test(type)?'mp4':'webm';
      download=URL.createObjectURL(blob);
      link.href=download;
      link.download='Empire-Swing-'+s.city.replace(' ','-')+'-'+s.name+'-'+s.metres+'m.'+ext;
      link.hidden=false;
    }catch{clearLink()}
    finally{release(s)}
  }
  function finish(s){
    if(s.finished)return;
    s.finished=true;
    if(!s.recorder||s.recorder.state==='inactive'){release(s);return}
    try{s.recorder.stop()}catch{release(s)}
  }
  function start(source,map,person){
    reset();
    if(!link||!source?.width||!source?.height||!window.MediaRecorder||!window.URL?.createObjectURL)return;
    try{
      const canvas=document.createElement('canvas');
      if(typeof canvas.captureStream!=='function')return;
      const small=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
      const fps=small?18:24;
      const scale=Math.min(1,(small?960:1280)/Math.max(source.width,source.height),
        Math.sqrt((small?518400:921600)/(source.width*source.height)));
      // Many hardware H.264 encoders only accept even-sized video frames.
      const w=canvas.width=2*Math.floor(source.width*scale/2);
      const h=canvas.height=2*Math.floor(source.height*scale/2);
      if(Math.min(w,h)<2)return;
      const ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)return;
      const unit=Math.min(w,h)/600;
      const shade=ctx.createLinearGradient(0,h-178*unit,0,h);
      shade.addColorStop(0,'rgba(6,14,30,0)');
      shade.addColorStop(1,'rgba(6,14,30,.78)');
      current={source,canvas,ctx,w,h,shade,unit,fps,metres:'0',previous:-1,next:0,cost:0,
        city:map==='stockholm'?'Stockholm':map==='paris'?'Paris':'New York',name:person==='mila'?'Mila':'Leo',
        finished:false,chunks:[],recorder:null,stream:null,mime:''};
    }catch{reset()}
  }
  function begin(s){
    // Start from the first rendered drone frame, never a blank buffer or menu.
    const MR=window.MediaRecorder;
    const stream=s.stream=s.canvas.captureStream(s.fps);
    s.track=stream.getVideoTracks?.()[0];
    const rate=s.fps<=20?2300000:4200000;
    const formats=['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp8','video/webm',''];
    for(const mime of formats){
      if(mime&&MR.isTypeSupported&&!safe(()=>MR.isTypeSupported(mime)))continue;
      const r=safe(()=>new MR(stream,mime?{mimeType:mime,videoBitsPerSecond:rate}:{}));
      if(!r)continue;
      r.ondataavailable=e=>{if(current===s&&e.data?.size)s.chunks.push(e.data)};
      r.onstop=()=>publish(s);
      r.onerror=()=>{if(current===s)release(s)};
      s.recorder=r;s.mime=mime;
      try{
        r.start();
        // Bound memory use if rendering vanishes without a retry or pagehide.
        s.watchdog=setTimeout(()=>{if(current===s)release(s)},45000);
        return true;
      }catch{r.ondataavailable=r.onerror=r.onstop=null;s.recorder=null}
    }
    release(s);return false;
  }
  function composite(s,jump){
    const {ctx:c,source:src,w,h,unit:u}=s;
    const scale=Math.min(w/src.width,h/src.height);
    const dw=src.width*scale,dh=src.height*scale;
    // Keep the entire character in frame after rotation or a resolution change.
    if(dw<w-.5||dh<h-.5){c.fillStyle='#0c1527';c.fillRect(0,0,w,h)}
    c.drawImage(src,(w-dw)*.5,(h-dh)*.5,dw,dh);
    c.fillStyle=s.shade;c.fillRect(0,h-178*u,w,178*u);
    const distance=Math.max(0,Number(jump.distance)||0);
    s.metres=distance.toFixed(1).replace('.',',');
    c.textBaseline='alphabetic';c.textAlign='left';
    c.fillStyle='#ffcc34';c.fillRect(30*u,h-102*u,4*u,72*u);
    c.font='700 '+16*u+'px Inter, Arial, sans-serif';
    c.fillText('HOPPLÄNGD',46*u,h-87*u);
    c.fillStyle='#fff';
    c.font='italic 700 '+56*u+'px Barlow, Arial, sans-serif';
    c.fillText(s.metres+' m',45*u,h-30*u,w*.48);
    c.textAlign='right';
    c.font='700 '+16*u+'px Inter, Arial, sans-serif';
    c.fillStyle='#ffcc34';c.fillText(s.name.toUpperCase(),w-31*u,h-68*u);
    c.font='italic 700 '+33*u+'px Barlow, Arial, sans-serif';
    c.fillStyle='#fff';c.fillText(s.city.toUpperCase(),w-31*u,h-30*u,w*.36);
  }
  function frame(jump,frameMs=16){
    const s=current;
    if(!s||s.finished||!jump||!Number.isFinite(jump.elapsed)||document.hidden)return;
    const t=jump.elapsed;
    // A replay can rewind the very same JumpFlight object. Keep the first take.
    if(t<s.previous-.0001){finish(s);return}
    s.previous=t;
    const last=t>=jump.duration+10;
    if(t<s.next&&!last)return;
    // Never queue a recording backlog on hardware that is already busy.
    const rate=s.cost>7||frameMs>40?12:frameMs>26?Math.min(18,s.fps):s.fps;
    s.next=(Math.floor(t*rate)+1)/rate;
    try{
      if(!s.source.width||!s.source.height)return;
      // This synchronous copy is required before WebGL discards its buffer.
      const now=performance.now();
      composite(s,jump);
      s.cost+=.22*(performance.now()-now-s.cost);
      if(!s.recorder&&!begin(s))return;
      // Some engines throttle a detached canvas even when its pixels change.
      // Explicitly submit the freshly composited frame on supporting tracks.
      if(s.track?.requestFrame)safe(()=>s.track.requestFrame());
      if(last)finish(s);
    }catch{release(s)}
  }
  document.addEventListener('visibilitychange',()=>{
    const r=current?.recorder;
    if(!r||current.finished)return;
    if(document.hidden&&r.state==='recording')safe(()=>r.pause());
    else if(!document.hidden&&r.state==='paused')safe(()=>r.resume());
  });
  window.addEventListener('pagehide',reset);
  clearLink();
  return {start,frame,reset};
};
