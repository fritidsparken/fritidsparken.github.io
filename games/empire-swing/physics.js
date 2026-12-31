/* A driven pendulum, advanced in fixed substeps. Angular motion is measured
   in natural pendulum time. Only playback is accelerated, not the HUD units. */
class Swing {
  constructor() {
    this.a=0; this.w=0; this.pose=0; this.time=0; this.lastTurn=0;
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
      this.pose+=((control||this.stroke)-this.pose)*(1-Math.exp(-11*d));
      const a=this.a, w=this.w;
      const scale=1.30, ds=d*scale;
      // Lean provides a finite torque. Holding one direction balances gravity.
      const E=this.energy, ease=1-Math.min(1,Math.max(0,(E-1.68)/.99));
      const pumping=this.pose*(.158-.03*Math.min(1,E))*(.34+.66*ease);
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
        this.running=false;this.w=0;this.a=0;this.pose=0;this.direction=1;return;
      }
    }
  }
}
if(typeof module!=='undefined')module.exports=Swing;
