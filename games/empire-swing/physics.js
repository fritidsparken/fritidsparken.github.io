/* A driven pendulum, advanced in fixed substeps. Angular motion is measured
   in natural pendulum time. Only playback is accelerated, not the HUD units. */
class Swing {
  constructor() {
    this.a=0; this.w=0; this.pose=0; this.lean=0; this.time=0; this.lastTurn=0;
    this.peaks=0; this.flips=0; this.running=false;
    this.stroke=0;this.strokeEnd=0;this.over=0; this.distance=0; this.top=0; this.direction=1;
  }
  tap(direction){
    this.stroke=direction;this.strokeEnd=this.time+6.6;
  }
  get height(){return 443*(1-Math.cos(this.a))}
  get speed(){return Math.abs(this.w)*Math.sqrt(9.81*443)}
  get energy(){return this.w*this.w*.5+1-Math.cos(this.a)}
  step(dt,control,emit=()=>{}){
    if(!this.running&&!control&&!this.stroke)return;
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

// A ballistic release. Horizontal wind resistance limits travel on the
// narrow park axis. Vertical motion is analytic, including a small push-off.
// Only the time of playback is compressed, equally for every frame rate.
class JumpFlight {
  constructor(swing){
    const t=swing.a;
    this.startZ=-443*Math.sin(t);
    this.startY=.63+swing.height;
    const v=swing.w*Math.sqrt(443*9.81);
    const forward=v*Math.cos(t);
    this.dir=forward<-.01?-1:forward>.01?1:swing.direction;
    this.speed=Math.abs(forward)+3;
    this.vy=v*Math.sin(t)+4.65;
    this.drag=.285;
    this.end=(this.vy+Math.hypot(this.vy,Math.sqrt(19.62*this.startY)))/9.81;
    this.duration=Math.min(6.6,1.05+1.79*Math.log1p(this.end*.41));
    this.total=this.range(this.end);
    this.landing=this.startZ-this.dir*this.total;
    this.elapsed=0;this.sample(0);
  }
  range(t){return -this.speed/this.drag*Math.expm1(-this.drag*t)}
  sample(elapsed){
    this.elapsed=elapsed;
    this.progress=Math.min(1,elapsed/this.duration);
    const p=this.progress;
    // Ease into the landing without altering the physical trajectory.
    const u=p+p*p*(1-p)*(.45+.54*Math.min(1,this.end/5));
    const t=this.end*u;
    this.y=p===1?0:Math.max(0,this.startY+t*(this.vy-4.905*t));
    this.distance=p===1?this.total:this.range(t);
    this.z=this.startZ-this.dir*this.distance;
    this.landTime=p===1?Math.max(0,elapsed-this.duration):-1;
    this.velocity=p===1?0:Math.hypot(this.speed*Math.exp(-this.drag*t),this.vy-9.81*t);
    return this;
  }
}
if(typeof module!=='undefined')module.exports.JumpFlight=JumpFlight;
