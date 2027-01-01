let surf,rotors,hull,reverb,steelHum,boatPan,airPan;
let ctx,master,wind,rain,hum,rumble,beat=0,nextNote=0,nextBird=0;
function audioStart(){
 if(!settings.sound)return;
 if(ctx){ctx.resume().catch(()=>{});return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 ctx=new AC();master=ctx.createGain();master.gain.value=.46;master.connect(globalThis.FPGameAudio?.output(ctx) || ctx.destination);
 let buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 function noise(freq,pan){
  let n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  n.buffer=buf;n.loop=true;f.type='bandpass';f.frequency.value=freq;g.gain.value=0;
  n.connect(f);f.connect(g);g.connect(pan||master);n.start();return g.gain
 }
 function spatial(){
  if(!ctx.createStereoPanner)return null;
  let p=ctx.createStereoPanner();p.connect(master);return p
 }
 boatPan=spatial();airPan=spatial();
 const delay=ctx.createDelay(),echo=ctx.createGain(),filter=ctx.createBiquadFilter();
 delay.delayTime.value=.166;filter.frequency.value=1700;echo.gain.value=0;
 master.connect(delay);delay.connect(filter);filter.connect(echo);echo.connect(globalThis.FPGameAudio?.output(ctx) || ctx.destination);
 reverb=echo.gain;surf=noise(1290,boatPan);rotors=noise(85,airPan);hull=noise(67,boatPan);steelHum=noise(260);
 wind=noise(730);rain=noise(5000);rumble=noise(148);
 const osc=ctx.createOscillator(),g=ctx.createGain();osc.frequency.value=134;osc.connect(g);g.connect(master);g.gain.value=0;osc.start();hum=g.gain
}
function note(freq,end,len,gain,type='sine',delay=0){
 if(!ctx||!settings.sound)return;
 let t=ctx.currentTime+delay,osc=ctx.createOscillator(),g=ctx.createGain();
 osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 osc.connect(g);g.connect(master);osc.start(t);osc.stop(t+len+.02)
}
function sfx(k){
 let sound={web:[265,1640,.17,.19,'triangle'],snap:[795,170,.105,.1],jump:[130,335,.17,.17],step:[112,45,.069,.17],land:[139,29,.28,.37,'triangle'],trick:[340,990,.28,.15],click:[770,490,.1,.085],star:[740,1150,.24,.14],win:[523,523,.38,.21]}[k];
 if(sound)note(...sound);
 if(k==='star')note(1319,1319,.24,.12,'sine',.085);
 if(k==='win')[660,784,1047].forEach((n,i)=>note(n,n,.56,.18,'triangle',.12*(i+1)))
}
function soundscape(playing){
 if(!ctx)return;
 let t=ctx.currentTime;
 master.gain.setTargetAtTime(settings.sound&&!document.hidden?.46:0,t,.03);
 if(!settings.sound)return;
 const {x,y,z}=h.p,span=bridgeAt(x,z,7),under=span&&y<grade(span,x)-1;
 const shore=Math.abs(x)-882,water=playing?Math.exp(-Math.max(0,Math.abs(shore)-184)/55-y/40):0;
 const k=clamp(Math.round(x/1290),-1,1),a=time*.087+k,dx=k*1290+390*Math.sin(a)-x,dz=480*Math.cos(a)-z;
 const d=Math.hypot(dx,dz,225+k*33+12*Math.sin(a)-y);
 if(boatPan)boatPan.pan.setTargetAtTime(clamp(-Math.sign(x)*shore*Math.cos(yaw)/115,-1,1),t,.18);
 if(airPan)airPan.pan.setTargetAtTime((dx*Math.cos(yaw)-dz*Math.sin(yaw))/(1+d),t,.12);
 rotors.setTargetAtTime(playing?.31*Math.exp(-d/142)*(.63+.34*Math.sin(time*47)):0,t,.022);
 surf.setTargetAtTime(water*(.085+.026*Math.sin(time*2)),t,.15);
 hull.setTargetAtTime(water*(.13+.05*Math.sin(time*4)),t,.09);
 steelHum.setTargetAtTime(span&&playing?.08*Math.exp(-Math.abs(y-18)/20):0,t,.19);
 reverb.setTargetAtTime(playing?under?.34:span?.035:.14*Math.exp(-y/105):0,t,.22);
 wind.setTargetAtTime(playing?.36*h.v.length()/62+.12*smooth(90,650,y):0,t,.16);
 rain.setTargetAtTime(settings.rain?(under?.028:span?.16:h.ground?.129:.091):0,t,.2);
 hum.setTargetAtTime(playing&&h.rope?clamp(h.rope.force*.0013,0,.053):0,t,.06);
 rumble.setTargetAtTime(playing?.18*Math.exp(-h.p.y/45):.018,t,.28);
 if(playing&&t>nextBird){
  nextBird=t+8+Math.random()*12;
  if(!settings.rain&&settings.env!==3){note(1760,2860,.13,.025);note(2350,1770,.18,.019,'sine',.16)}
  if(water>.16){note(94,90,1.43,.14*water,'triangle');note(141,136,1.21,.085*water)}
  else if(h.p.y<36){note(321,318,.32,.052,'triangle');note(396,394,.32,.045,'triangle')}
 }
 if(!settings.music||t<nextNote)return;
 if(nextNote<t-.2)nextNote=t;
 const delay=Math.max(0,nextNote-t),bar=Math.floor(beat/16)%4,n=beat%16,root=[55,43.654,65.406,49][bar];
 if(n%4===0)note(135,36,.24,playing?.27:.14,'sine',delay);
 if([0,3,6,8,11,14].includes(n))note(root,root,.39,.166,'triangle',delay);
 if([4,12].includes(n))note(256,126,.13,.064,'triangle',delay);
 let pitch=root*[4,6,8,9,12,8,6,9][(beat>>1)%8];
 if(!(n%2))note(pitch,pitch,.48,.068,'triangle',delay);
 if(playing&&[0,6,10,13].includes(n)){
  let f=[659,784,880,988,880,784,659,523][Math.floor(beat/8)%8];note(f,f,.53,.051,'sine',delay)
 }
 nextNote+=60/126/4;beat++
}
