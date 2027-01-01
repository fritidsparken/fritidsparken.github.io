// No downloaded audio. Short collisions and continuous tyre/rail sounds are excited by the simulation.
export function makeSound(){
 let ctx,bus,buffer,road,air,metal,muted=true;
 function out(freq,type,Q,level){
   const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=Q;
   const amp=ctx.createGain();amp.gain.value=level;f.connect(amp);amp.connect(bus);
   const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(f);
   src.start(0,Math.random());return {amp:amp.gain,hz:f.frequency,rate:src.playbackRate};
 }
 function unlock(){
   if(!ctx){
     const Interface=window.AudioContext||window.webkitAudioContext;if(!Interface)return;
     ctx=new Interface();bus=ctx.createGain();bus.gain.value=0;bus.connect(globalThis.FPGameAudio?.output(ctx) || ctx.destination);
     buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
     const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
     road=out(415,'bandpass',1.7,0);air=out(880,'lowpass',.4,0);metal=out(2400,'bandpass',3.3,0);
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
 }
 function mute(yes){muted=yes;if(ctx)bus.gain.setTargetAtTime(yes?0:.7,ctx.currentTime,.018)}
 function pulse(hz,end,vol,duration,delay=0,noise=false){
   const t=ctx.currentTime+delay,amp=ctx.createGain();
   let source;
   if(noise){
     source=ctx.createBufferSource();source.buffer=buffer;
     const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=hz;f.Q.value=1.5;source.connect(f);f.connect(amp)
   }else{
     source=ctx.createOscillator();source.frequency.setValueAtTime(hz,t);source.frequency.exponentialRampToValueAtTime(end,t+duration);source.connect(amp);
   }
   amp.connect(bus);amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(vol,t+.003);
   amp.gain.exponentialRampToValueAtTime(.0001,t+duration);if(noise)source.start(t,Math.random()*.95);else source.start(t);
   source.stop(t+duration+.01);
 }
 return {unlock,mute,event(e,v){
   if(!ctx||muted)return;
   if(e==='pop'){pulse(310,142,.31,.136);pulse(1384,0,.49,.123,.002,true);pulse(424,202,.13,.063,.029);if(v)pulse(1150,0,.14,.82,.16,true)}
   if(e==='rail'){pulse(731,412,.18,.22);pulse(1902,0,.4,.24,0,true)}
   if(e==='land'||e==='hit'){
     for(const d of [0,.054]){pulse(160,63,.32,.28,d);pulse(801,0,.57,.17,d,true)}
     if(e==='hit')pulse(292,0,.59,.78,.08,true);
   }
   if(e==='cone')pulse(490,90,.16,.13);
   if(e==='horn')for(const hz of [328,412]){pulse(hz,hz*.966,.089,.37);pulse(hz*2,hz*1.935,.035,.28)}
   if(e==='bell')for(const d of [0,.278])for(const [f,v] of [[807,.11],[1570,.06],[2138,.028]])pulse(f,f*.996,v,.77,d);
   if(e==='chain'){pulse(490,300,.08,.096);pulse(2800,0,.12,.19,.015,true)}
   if(e==='line'){
     pulse(110,52,.35,.44);pulse(3200,0,.4,.7,.02,true);
     for(let i=0;i<42;i++)pulse(900+Math.random()*1800,0,.18,.1+.08*Math.random(),.16+i*.061+Math.random()*.07,true);
   }
 },update(p){
   if(!ctx||muted)return;
   const t=ctx.currentTime,f=Math.min(1.7,Math.abs(p.v)/20),w=.8+.15*Math.sin(p.ride*17)+.08*Math.sin(p.ride*4);
   road.hz.setTargetAtTime(220+260*f,t,.08);road.rate.setTargetAtTime(.45+f*.48,t,.09);
   road.amp.setTargetAtTime(p.air||p.rail?0:.22*f*w,t,.026);
   air.amp.setTargetAtTime(.144*f*f+(p.air?.065:0),t,.18);air.hz.setTargetAtTime(330+612*f,t,.1);
   metal.amp.setTargetAtTime(p.rail?.134*w:0,t,.033);
   metal.hz.setTargetAtTime(1650 + 860*f + 180*w,t,.043);
 }}
}
