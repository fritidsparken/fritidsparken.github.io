/*
 * Procedural, local sound effects. Unlocked by a pointer/key event, no samples or network.
 * Units: power in 0..1, signed vehicle speed in m/s.
 */
(function () {
'use strict';
let ac, output, strikes, noise, motor, birdTimer, muted=false, active=false, stopTimer;
const clip=n=>Math.min(1,Math.max(0,Number(n)||0));
const rand=(a,b)=>a+(b-a)*Math.random();
const ready=()=>active&&!muted&&ac&&ac.state==='running';
function gain(parent,value) {
  const g=ac.createGain();g.gain.value=value;g.connect(parent);return g;
}
function target(param,value,duration) {
  param.cancelScheduledValues(ac.currentTime);
  param.setTargetAtTime(value,ac.currentTime,duration);
}
function pan(parent,value) {
  if(!ac.createStereoPanner || !value)return parent;
  const n=ac.createStereoPanner();n.pan.value=value;n.connect(parent);return n;
}
function filtered(parent,type,hz,q=.62) {
  const f=ac.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;
  if(parent)f.connect(parent);return f;
}
function oscillator(parent,hz,shape='sine') {
  const n=ac.createOscillator();n.type=shape;n.frequency.value=hz;n.connect(parent);return n;
}
function windNoise(parent) {
  const n=ac.createBufferSource();n.buffer=noise;n.loop=true;n.connect(parent);
  return n;
}
function modulate(param,rate,depth) {
  const o=oscillator(gain(param,depth),rate);o.start();
}
function envelope(parent,t,duration,attack,level) {
  const v=gain(parent,0);
  v.gain.setValueAtTime(0,t);
  v.gain.linearRampToValueAtTime(level,t+attack);
  v.gain.exponentialRampToValueAtTime(.00001,t+duration);
  return v;
}
// Short inharmonic modes provide the resonance of metal, turf and the cup.
function mode(t,freq,decay,level,end=freq,side=0,rise=.0012,bus=output) {
  const v=envelope(pan(bus,side),t,decay,rise,level);
  const o=oscillator(v,freq);
  o.frequency.setValueAtTime(freq,t);
  o.frequency.exponentialRampToValueAtTime(end,t+decay);
  o.start(t);o.stop(t+decay+.003);
}
function air(t,from,to,duration,attack,level,q=.7,side=0,kind='bandpass',bus=output) {
  const v=envelope(pan(bus,side),t,duration,attack,level);
  const f=filtered(v,kind,from,q);
  f.frequency.setValueAtTime(from,t);
  f.frequency.exponentialRampToValueAtTime(to,t+duration);
  const n=windNoise(f);n.start(t,rand(0,noise.duration));n.stop(t+duration+.003);
}
// Keep the direct impact centred. Mix a few filtered reflections of that
// exact impact off the ground and tree line. No feedback or long indoor tail.
function strikeMix() {
  const direct=gain(output,.84);
  const reflections=filtered(null,'lowpass',3850);
  for(const [seconds,level,side] of [[.007,.19,.15],[.043,.108,-.7],[.069,.079,.77],[.124,.043,-.27]]){
    const tap=ac.createDelay(.15);
    tap.delayTime.value=seconds;
    tap.connect(gain(pan(output,side),level));
    reflections.connect(tap);
  }
  const shaper=ac.createWaveShaper();
  shaper.curve=Float32Array.from({length:2049},(_,i)=>Math.tanh(1.7*(i/1024-1)));
  shaper.connect(direct);shaper.connect(reflections);
  return filtered(shaper,'highpass',94);
}
function nextBird(delay) {
  clearTimeout(birdTimer);
  birdTimer=setTimeout(()=>{
    if(!active)return;
    if(ready()&&!document.hidden) {
      const t=ac.currentTime+.012,side=rand(-.84,.84),base=rand(1850,3190);
      const n=Math.floor(rand(2,5));
      for(let i=0;i<n;i++) {
        const at=t+i*.164+rand(0,.026),duration=rand(.08,.14);
        const hz=base*rand(.83,1.1),vol=rand(.006,.011);
        const v=envelope(pan(output,side),at,duration,.026,vol);
        const o=oscillator(v,hz);
        o.frequency.setValueAtTime(hz,at);
        o.frequency.exponentialRampToValueAtTime(hz*rand(1.13,1.36),at+duration*.33);
        o.frequency.exponentialRampToValueAtTime(hz*rand(.74,.97),at+duration);
        o.start(at);o.stop(at+duration+.002);
        air(at,hz*1.6,hz*1.3,duration,.021,.005,3,side);
      }
    }
    nextBird(rand(8200,19500));
  },delay);
}
function build() {
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return false;
  ac=new Audio({latencyHint:'interactive'});
  output=gain(ac.destination,0);
  strikes=strikeMix();
  noise=ac.createBuffer(1,Math.floor(ac.sampleRate*5.73),ac.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  for(const s of [-1,1]) {
    const v=gain(pan(output,s*.73),.035);
    modulate(v.gain,rand(.062,.092),.012);
    modulate(v.gain,rand(.189,.29),.006);
    const f=filtered(v,'lowpass',690, .51);
    modulate(f.frequency,rand(.09,.15),183);
    const n=windNoise(filtered(f,'highpass',115));
    n.start(0,rand(0,5));
    const leaves=windNoise(filtered(gain(v,.24),'bandpass',2150,1.1));
    leaves.start(0,rand(0,5));
  }
  const v=gain(output,0), low=oscillator(gain(v,.27),80), coil=oscillator(gain(v,.08),227);
  const tire=filtered(v,'lowpass',470,.54);
  windNoise(filtered(tire,'highpass',71)).start(0,1.8);
  modulate(coil.frequency,4.1,2.4);
  low.start();coil.start();
  motor={v,low,coil,tire,speed:-1};
  return true;
}
function start() {
  clearTimeout(stopTimer);
  if(!ac) {
    try{if(!build())return;}catch(_){ac=null;return;}
  }
  if(ac.state!=='running')ac.resume().catch(()=>{});
  if(active)return;
  active=true;target(output.gain,muted?0:.76,.042);
  nextBird(rand(1700,4200));
}
function mute(value) {
  muted=!!value;
  if(ac&&active)target(output.gain,muted?0:.76,.025);
}
function drive(speed=0) {
  if(!ac||!active)return;
  const s=clip(Math.abs(speed)/11);
  if(Math.abs(s-motor.speed)<.005&&s!==0||s===motor.speed)return;
  motor.speed=s;
  target(motor.v.gain,.16*Math.sqrt(s),s?.08:.055);
  target(motor.low.frequency,66+76*s,.087);
  target(motor.coil.frequency,158+308*s,.097);
  target(motor.tire.frequency,388+694*s,.12);
}
function stop() {
  if(!ac||!active)return;
  drive(0);active=false;clearTimeout(birdTimer);
  target(output.gain,0,.02);
  stopTimer=setTimeout(()=>{if(!active)ac.suspend().catch(()=>{});},150);
}
function swing(type,power) {
  if(!ready()||type==='putter')return;
  // Peak just ahead of contact, 170 ms after the downswing cue.
  const t=ac.currentTime,p=Math.sqrt(clip(power)),k=(type==='wedge'?.57:type==='iron'?.82:1)*(.08+.92*p);
  const motion=pan(output,.36);
  if(motion.pan){
    motion.pan.setValueAtTime(.42,t);
    motion.pan.linearRampToValueAtTime(-.35,t+.19);
  }
  air(t,185,900+670*p,.267,.137,.29*k,.78,0,'bandpass',motion);
  air(t+.088,790,2150+2150*p,.115,.064,.108*k,1.09,0,'bandpass',motion);
}
function hit(type,power,lie='tee',error=0) {
  if(!ready())return;
  const t=ac.currentTime+.002,p=Math.sqrt(clip(power)),miss=clip(Math.abs(error));
  const sand=lie==='sand',rough=lie==='rough',putt=type==='putter';
  const j=rand(.982,1.018)*(1-.05*miss);
  const k=(.22+.78*p)*(1-.28*miss)*(sand?.71:rough?.89:1);
  // A glancing blow and a cushion of grass or sand take the edge off the click.
  const top=(sand?3500:rough?6100:putt?5300:12600)*(.6+.4*p)*(1-.46*miss);
  const bus=filtered(strikes,'lowpass',Math.min(ac.sampleRate*.45,top));
  const ring=(start,freq,duration,volume,end=freq,rise=.00065)=>
    mode(t+start,freq*j,duration,volume*k,end*j,0,rise,bus);
  const snap=(start,from,to,duration,attack,volume,q=.75)=>
    air(t+start,from*j,to,duration,attack,volume*k,q,0,'bandpass',bus);
  if(type==='putter') {
    ring(0,638,.094,.125,587);
    ring(.0004,2080,.135,.052,2050);
    snap(0,3540,1600,.056,.00035,.185);
    return;
  }
  const driver=type==='driver',wood=type==='wood',wedge=type==='wedge';
  const f=driver?3170:wood?2410:wedge?1830:2230;
  const sustain=(driver?.45:wood?.29:wedge?.115:.165)*(1-.56*miss)*(sand?.48:1);
  // Separate ball compression from face resonance. Avoid pitch sweeps
  // through the sustained partials, especially on the hollow heads.
  snap(0,driver?5700:wood?4200:4930,2300,.079,.00026,wedge?.56:.78,.63);
  snap(.0012,1220,390,.176,.0015,driver?.64:.52,.58);
  const body=driver?356:wood?301:wedge?538:463;
  ring(.0007,body,.117,driver?.245:wood?.272:.19,body*.72,.0016);
  ring(.0002,f*.382,.089,.109,f*.37);
  ring(.0006,f,sustain,driver?.101:wood?.076:.058,f*.998);
  ring(.0014,f*1.414,sustain*.68,.059,f*1.41);
  ring(.0004,f*2.18,.082,.049,f*2.16);
  if(sand||rough||(!driver&&!wood&&lie!=='tee')){
    snap(.007,sand?3350:1540,420,sand?.49:rough?.37:.25,sand?.018:.009,sand?.61:rough?.36:wedge?.29:.21,.61);
  }
}
function bounce(lie) {
  if(!ready())return;
  const t=ac.currentTime+.002;
  const sand=lie==='sand'||lie==='bunker',soft=lie==='rough'||sand;
  const f=rand(154,203)*(soft?.78:1);
  mode(t,f,.083,soft?.052:.084,f*.5);
  air(t,soft?1190:2150,340,soft?.121:.069,.002,soft?.087:.105);
  if(sand)air(t+.006,3510,1490,.21,.011,.078,1.3);
}
function splash() {
  if(!ready())return;
  const t=ac.currentTime;
  air(t,1240,274,.37,.017,.32,.78);
  air(t+.034,4690,1350,.49,.032,.136,.91);
  mode(t+.006,173,.15,.095,94);
  for(let i=0;i<14;i++){
    const f=rand(273,1250);
    mode(t+rand(.045,.382),f,rand(.042,.116),rand(.011,.028),f*rand(1.25,2.06),rand(-.3,.3));
  }
}
function cup() {
  if(!ready())return;
  const t=ac.currentTime;
  for(const [dt,k,f] of [[0,1,837],[.071,.81,1151],[.12,.52,962],[.155,.34,1235],[.18,.16,699]]) {
    mode(t+dt,f,.095,.089*k,f*.83);
    mode(t+dt,f*2.48,.088,.051*k,f*2.29);
    mode(t+dt,278,.101,.082*k,154);
    air(t+dt,3470,740,.061,.001,.158*k);
  }
}
window.GolfSound={start,mute,swing,hit,bounce,splash,cup,drive,stop};
})();
