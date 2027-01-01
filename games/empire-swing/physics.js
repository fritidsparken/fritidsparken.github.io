/* A driven pendulum, advanced in fixed substeps. Angular motion is measured
   in natural pendulum time. Only playback is accelerated, not the HUD units. */
// A replay contains inputs, never a claimed speed, position or distance.
// One 24-bit word per update: 21 bits of elapsed time + 3 bits of controls.
// The browser and the score function run this same file, without a renderer.
// The common 30, 60, 90, 120, 144, 180 and 240 Hz intervals, as well as
// browser timestamps in hundredths of a millisecond, fit this clock exactly.
const swingTicks=900000, swingMaxFrames=100000, swingMaxTime=600*swingTicks;
class Swing {
  constructor(record=false) {
    this.frames=record?[]:null;this.ticks=0;
    this.a=0; this.w=0; this.pose=0; this.lean=0; this.time=0; this.lastTurn=0;
    this.peaks=0; this.flips=0; this.running=false;
    this.stroke=0;this.strokeEnd=0;this.over=0; this.distance=0; this.top=0; this.direction=1;
  }
  tap(direction){
    this.stroke=direction;this.strokeEnd=this.time+6.6;
  }
  proof(){
    if(!this.frames)return null;
    let bytes='';
    for(const word of this.frames)bytes+=String.fromCharCode(word>>>16,(word>>>8)&255,word&255);
    return btoa(bytes);
  }
  static replayDecimetres(proof){
    if(typeof proof!=='string'||proof.length>4*swingMaxFrames||proof.length%4)return null;
    let bytes;
    try{bytes=atob(proof)}catch{return null}
    if(bytes.length*4!==proof.length*3)return null;
    const swing=new Swing();
    let elapsed=0;
    for(let i=0;i<bytes.length;i+=3){
      const word=(bytes.charCodeAt(i)<<16)|(bytes.charCodeAt(i+1)<<8)|bytes.charCodeAt(i+2);
      const ticks=word>>>3,action=word&7;
      elapsed+=ticks;
      if(!ticks||ticks>2*swingTicks||elapsed>swingMaxTime||action>5)return null;
      // 0 releases a pending stroke, 1/2 hold, 3/4 tap, 5 lets the tap run.
      if(action===0)swing.stroke=0;
      if(action===3||action===4)swing.tap(action===3?1:-1);
      if(action===5&&!swing.stroke)return null;
      swing.step(ticks/swingTicks,action===1?1:action===2?-1:0);
    }
    return Math.round(JumpFlight.launch(swing)*10);
  }
  get height(){return 443*(1-Math.cos(this.a))}
  get speed(){return Math.abs(this.w)*Math.sqrt(9.81*443)}
  get energy(){return this.w*this.w*.5+1-Math.cos(this.a)}
  step(dt,control,emit=()=>{}){
    if(!this.running&&!control&&!this.stroke)return;
    if(this.frames){
      // Use exactly the time sent for verification. Keep the original substep
      // count even when rounding a frame at a 1/180 s boundary (e.g. 60 fps).
      let ticks=Math.max(1,Math.round(dt*swingTicks));
      ticks+=Math.ceil(dt*180)-Math.ceil(ticks/swingTicks*180);
      this.ticks+=ticks;
      if(this.frames.length>=swingMaxFrames||this.ticks>swingMaxTime||dt>2||!(dt>0)){
        // A very long session can continue playing and setting local records.
        this.frames=null;
      }else{
        const fresh=this.strokeEnd===this.time+6.6;
        const action=control?(control>0?1:2):!this.stroke?0:!fresh?5:this.stroke>0?3:4;
        this.frames.push((ticks<<3)|action);
        dt=ticks/swingTicks;
      }
    }
    this.running=true;
    const steps=Math.ceil(dt*180),d=dt/steps;
    for(let i=0;i<steps;i++){
      this.time+=d;
      if(this.time>this.strokeEnd||control)this.stroke=0;
      this.lean+=((control||this.stroke)-this.lean)*(1-Math.exp(-9*d));
      // Follow travel even when a button is held past the turning point.
      const leg=Math.tanh(12*this.w)*.92+.08*this.lean;
      this.pose+=(leg-this.pose)*(1-Math.exp(-(5.6+Math.min(5,Math.abs(this.w)*3))*d));
      const a=this.a, w=this.w;
      const ramp=Math.min(1,this.energy/1.82);
      const scale=.85+.58*Math.sqrt(ramp),ds=d*scale;
      // Lean provides a finite torque. Holding one direction balances gravity.
      const E=this.energy, ease=1-Math.min(1,Math.max(0,(E-1.68)/.99));
      const pumping=this.lean*(.115+.043*Math.min(1,this.time/7)-.03*Math.min(1,E))*(.34+.66*ease);
      const drive=pumping*(.82+.18*Math.cos(a));
      const drag=(.032+.014*Math.abs(w)+Math.max(0,E-2.22)*.16)*w;
      this.w+=(-Math.sin(a)+drive-drag)*ds;
      this.a+=this.w*ds;
      this.distance+=Math.abs(this.a-a)*443;
      this.top=Math.max(this.top,this.height);
      if(w*this.w<0&&this.time-this.lastTurn>.4){
        this.peaks++;this.lastTurn=this.time;
        if(this.stroke===Math.sign(w))this.stroke=0;
        emit('turn',this.height);
      }
      if(Math.floor((a+Math.PI)/(2*Math.PI))!==Math.floor((this.a+Math.PI)/(2*Math.PI))){
        this.over=Math.sign(this.w);
      }
      if(this.over!==0&&Math.floor(a/(2*Math.PI))!==Math.floor(this.a/(2*Math.PI))){
        if(this.over===Math.sign(this.w)){this.flips++;emit('loop',this.flips)}
        this.over=0;
      }
      if((Math.cos(a)<0)!==(Math.cos(this.a)<0)&&Math.cos(this.a)<0)emit('summit',this.height);
      if(Math.abs(this.w)>.0005)this.direction=Math.sign(this.w);
      if(!control&&!this.stroke&&this.energy<.00014){
        this.running=false;this.w=0;this.a=0;this.pose=0;this.lean=0;this.direction=1;return;
      }
    }
  }
}
if(typeof module!=='undefined')module.exports=Swing;

// Take-off follows the swing tangent. The leg drive adds a modest upward
// impulse, and the forward speed carries through to first ground contact.
// World scale is deliberately compressed for the 443 m pendulum. Bounded
// hang time avoids an unplayably long fall when releasing halfway round.
class JumpFlight {
  static launch(swing,out){
    const a=swing.a,cos=Math.cos(a),sin=Math.sin(a),v=swing.speed;
    const sign=Math.sign(swing.w)||swing.direction||1;
    const dir=sign*(cos<0?-1:1);
    const startZ=-443*sin,h=Math.max(0,443*(1-cos));
    const tangent=sign*v*sin;
    const rise=5.45+4.32*(-Math.expm1(-v/58))+2.32*Math.tanh(tangent/16);
    const height=.55+h;
    // Keep the entire descending limb gravity-shaped. The same normalised
    // parabola spans the extra vertical distance at extreme heights.
    const fall=.55+9*(-Math.expm1(-h/20));
    const arc=(rise+Math.sqrt(rise*rise+19.62*fall))/9.81;
    const horizontal=(1.87+v*2.31)*(.24+.76*Math.abs(cos));
    const travel=horizontal*arc;
    // Ease toward the end of the unobstructed landing avenue. Preserve
    // precision at ordinary speeds and a positive slope all the way up.
    const room=665+dir*startZ,threshold=room*.78,tail=room-threshold;
    const total=travel<=threshold?travel:threshold+tail*Math.tanh((travel-threshold)/tail);
    if(out){
      out.speed=v;out.dir=dir;out.pose=swing.pose;
      out.startZ=startZ;out.startY=height;
      out.landing=startZ-dir*total;
      out.total=total;
      out.duration=arc+.44*(-Math.expm1(-v/30))+2.46*(-Math.expm1(-h/240))+.0015*total;
      out.curve=rise*arc;
      // Enter gentle slow motion only over the very last part of the arc.
      // Fit the clock's derivative to the athlete's first recovery step,
      // limiting the vertical camera speed on very high releases.
      const step=1.65*Math.PI/1.72;
      out.tail=.16+.32*(-Math.expm1(-total/84))+.14*(-Math.expm1(-h/90));
      out.contactRate=Math.min(step/(.942*total),6.6/(2*height+out.curve),1/out.duration);
      out.rate=(1-.5*out.tail*out.contactRate)/(out.duration-.5*out.tail);
    }
    return total;
  }
  constructor(swing){
    JumpFlight.launch(swing,this);
    this.sample(0);
  }
  sample(elapsed){
    this.elapsed=Math.max(0,elapsed);
    this.progress=Math.min(1,this.elapsed/this.duration);
    const t=this.landTime=this.elapsed>=this.duration?this.elapsed-this.duration:-1;
    const u=Math.min(1,Math.max(0,1+(this.elapsed-this.duration)/this.tail));
    const delta=this.contactRate-this.rate;
    const tick=this.rate+delta*u*u*(3-2*u);
    // Integral of smoothstep. Time scaling never alters the path or score.
    const p=this.path=t>=0?1:Math.min(1,this.rate*this.elapsed+delta*this.tail*u*u*u*(1-.5*u));
    this.runOut=t<=0?0:1.65*Math.sin(Math.min(1,t/.86)*Math.PI*.5);
    // A little horizontal drag. Do not brake to a halt above the ground.
    const x=p*(1+.058*(1-p));
    this.distance=this.total*x;
    this.z=this.startZ-this.dir*(this.distance+this.runOut);
    this.y=(1-p)*(this.startY*(1+p)+this.curve*p);
    this.vy=t>=0?0:(this.curve*(1-2*p)-2*this.startY*p)*tick;
    this.velocity=t<0?this.total*tick*(1.058-.116*p):
      t>=.86?0:1.65*Math.PI/1.72*Math.cos(t*Math.PI/1.72);
    return this;
  }
}
if(typeof module!=='undefined')module.exports.JumpFlight=JumpFlight;
// Also expose the verifier when this classic browser script is imported by Deno.
globalThis.Swing=Swing;
