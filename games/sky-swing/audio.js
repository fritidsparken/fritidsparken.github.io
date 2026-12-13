let ctx,master,wind,rain,hum,rumble,beat=0,nextNote=0,nextBird=0;
function audioStart(){
 if(!settings.sound)return;
 if(ctx){ctx.resume().catch(()=>{});return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 ctx=new AC();master=ctx.createGain();master.gain.value=.46;master.connect(ctx.destination);
 let buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),a=buf.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 function noise(freq){
  let n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  n.buffer=buf;n.loop=true;f.type='bandpass';f.frequency.value=freq;g.gain.value=0;
  n.connect(f);f.connect(g);g.connect(master);n.start();return g.gain
 }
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
 wind.setTargetAtTime(playing?.36*h.v.length()/62:0,t,.16);rain.setTargetAtTime(settings.rain?.105:0,t,.2);
 hum.setTargetAtTime(playing&&h.rope?clamp(h.rope.force*.0013,0,.053):0,t,.06);
 rumble.setTargetAtTime(playing?.18*Math.exp(-h.p.y/45):.018,t,.28);
 if(playing&&t>nextBird){
  nextBird=t+8+Math.random()*12;
  if(!settings.rain&&settings.env!==3){note(1760,2860,.13,.025);note(2350,1770,.18,.019,'sine',.16)}
  if(h.p.y<36){note(321,318,.32,.052,'triangle');note(396,394,.32,.045,'triangle')}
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
