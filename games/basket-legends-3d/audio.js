'use strict';
let ac,out,room,ambient,noise,wet;
function audioInit(){
 if(!sound||!(window.AudioContext||window.webkitAudioContext))return;
 if(ac){ac.resume().catch(()=>{});return}
 ac=new (window.AudioContext||window.webkitAudioContext)();
 out=ac.createGain();out.gain.value=.62;out.connect(globalThis.FPGameAudio?.output(ac) || ac.destination);
 noise=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate);
 let data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 room=ac.createConvolver();room.buffer=ac.createBuffer(2,ac.sampleRate*1.35,ac.sampleRate);
 for(let c=0;c<2;c++){
 let a=room.buffer.getChannelData(c);for(let i=500;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**3
 }
 wet=ac.createGain();room.connect(wet);wet.connect(out);ambience()
}
function ambience(){
 if(!ac)return;
 if(ambient)ambient.disconnect();
 ambient=ac.createGain();ambient.connect(out);wet.gain.value=arena<4?.32:.044;
 let layers=[
 [[260,.058],[690,.026],[1770,.008]],[[380,.055],[900,.016]],[[195,.083],[850,.032]],[[320,.064],[1270,.027]],
 [[142,.06],[650,.012],[3100,.004]],[[195,.066],[1220,.021],[4200,.011]],[[105,.059],[400,.024],[2500,.005]],[[245,.068],[1400,.018],[3500,.009]]
 ][arena];
 for(let [f,vol] of layers){
 let s=ac.createBufferSource(),filter=ac.createBiquadFilter(),v=ac.createGain(),lfo=ac.createOscillator(),amp=ac.createGain();
 s.buffer=noise;s.loop=true;filter.type='bandpass';filter.frequency.value=f;v.gain.value=vol;
 lfo.frequency.value=.11+f*.00006; amp.gain.value=vol*(arena>=4?.74:.18);lfo.connect(amp);amp.connect(v.gain);lfo.start();
 s.connect(filter);filter.connect(v);v.connect(ambient);s.start(0,Math.random()*4);
 let owner=ambient;
 let id=setInterval(()=>{if(owner!==ambient){s.stop();lfo.stop();clearInterval(id)}},1500)
 }
}
function fx(name,power=1){
 if(!ac||!sound||ac.state!=='running')return;
 function play(freq,end,duration,volume,type='sine',delay=0,attack=.005,q=1){
 const n=type==='noise',s=n?ac.createBufferSource():ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime+delay;
 let source=s;
 if(n){s.buffer=noise;source=ac.createBiquadFilter();source.type='bandpass';source.Q.value=q;s.connect(source)}
 else s.type=type;
 source.frequency.setValueAtTime(freq,t);source.frequency.exponentialRampToValueAtTime(end,t+duration);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume*power+.00001,t+attack);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 source.connect(gain);gain.connect(out);gain.connect(room);s.start(t);s.stop(t+duration+.01)
 }
 switch(name){
 case 'bounce':play(155,57,.22,.59);play(525,179,.135,.41,'noise');play(2350,800,.062,.28,'noise');break;
 case 'rim':for(let f of [427,753,1168,1860])play(f,f*.98,.48,69/f);play(2000,431,.11,.44,'noise');break;
 case 'board':play(239,93,.19,.54);play(885,302,.14,.42,'noise');break;
 case 'step':play(930,1700,.097,.088,'triangle');play(1640,950,.124,.086,'noise',.04,.01,8);play(127,66,.105,.17);break;
 case 'swish':play(1470,6900,.23,.55,'noise',0,.052);play(6200,1600,.26,.34,'noise',.071,.034);break;
 case 'cheer':if(arena===6)break;for(let i=0;i<5;i++)play(380+i*180,550+i*177,1.52,.23,'noise',i*.018,.21,4);
 for(let i=0;i<24;i++)play(1000+i%6*310,650,.087,.13,'noise',.13+i*.034);break;
 case 'perfect':play(783,784,.25,.13);play(1174,1175,.38,.12,'sine',.085);break;
 case 'throw':play(640,3180,.18,.13,'noise',0,.05);break;
 case 'finish':for(let i=0;i<4;i++){let f=[392,494,587,784][i];play(f,f,.47,.18,'triangle',.11*i)}break;
 default:play(545,815,.084,.085,'triangle')
 }
}
