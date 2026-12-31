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

// A distance jump. The same release speed always buys the same number
// of horizontal metres, including on the way back and during a full loop.
class JumpFlight {
  static distanceFor(speed){
    const v=Math.max(0,speed);
    // A continuous bonus for keeping the rhythm near terminal swing speed.
    // The top end is tuned to keep the touchdown clear of the tower's feet.
    const boost=Math.max(0,(v-108)/27);
    return 2.2+1.94*v+275*boost*boost*boost;
  }
  constructor(swing){
    this.startZ=-443*Math.sin(swing.a);
    this.startY=.63+swing.height;
    const axis=swing.w*Math.cos(swing.a);
    this.dir=Math.sign(axis)||swing.direction||1;
    this.speed=swing.speed;
    this.total=JumpFlight.distanceFor(this.speed);
    this.landing=this.startZ-this.dir*this.total;
    // Keep the arc shallow. Starting high increases descent time only.
    this.lift=.38+2.55*(1-Math.exp(-this.speed/60));
    this.duration=1.02+3.83*(1-Math.exp(-this.total/245))
                     +1.88*(1-Math.exp(-swing.height/170));
    this.sample(0);
  }
  sample(elapsed){
    this.elapsed=Math.max(0,elapsed);
    const p=this.progress=Math.min(1,this.elapsed/this.duration);
    const p2=p*p,p5=p2*p2*p;
    // Keep travelling all the way through the approach, then brake into
    // the two-foot landing. Both curves have analytic endpoints.
    const x=p+(.12*p+.88*p*p5)*(1-p);
    const h=(1-p2)*(1-p2);
    this.y=this.startY*h+4*this.lift*p*(1-p);
    this.distance=this.total*x;
    this.z=this.startZ-this.dir*this.distance;
    this.landTime=p===1?this.elapsed-this.duration:-1;
    this.velocity=p===1?0:this.speed*Math.max(0,1.12-.24*p+.88*p5*(6-7*p))/1.12;
    return this;
  }
}
if(typeof module!=='undefined')module.exports.JumpFlight=JumpFlight;
