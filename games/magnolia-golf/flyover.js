/* A continuous camera rail in metres. Progress is time, so the exact same
   frame can be rendered when pausing, scrubbing or replaying a hole. */
(() => {
  'use strict';
  const {min,max,cos,sin,PI}=Math, rails=new WeakMap();
  function ease(t) {
    t=max(0,min(1,t));
    return t*t*t*(10+t*(6*t-15));
  }
  // Integrate a raised-cosine velocity profile. Hold a steady cruise across
  // the landing area, then spend the last part of the flight over the green.
  function station(t) {
    const ramp=.155, brake=.46, end=1-brake, area=1-(ramp+brake)*.5;
    if(t<ramp)return .5*(t-ramp/PI*sin(PI*t/ramp))/area;
    if(t<=end)return (t-ramp*.5)/area;
    const tail=1-t;
    return 1-.5*(tail-brake/PI*sin(PI*tail/brake))/area;
  }
  // Filter out grass swales, bunker lips and creek banks. A cubic B-spline
  // follows the large-scale elevation and bends without transferring bumps
  // in the ground to the camera or abruptly changing its pitch.
  function rail(h) {
    const step=h.length/22, x=[], y=[];
    for(let i=-1;i<=23;i++) {
      const d=max(0,min(22,i))*step, c=h.center(d);
      x.push(c);
      y.push(i<=0?0:i>=22?h.pinY:
        (h.height(c-4,d)+h.height(c,d)*2+h.height(c+4,d))*.25);
    }
    x[0]=x[2]; y[0]=y[2];
    function sample(values,d) {
      const u=max(0,min(22,d/step)),k=min(21,Math.floor(u)),r=u-k,v=1-r;
      return (v*v*v*values[k]+(4-6*r*r+3*r*r*r)*values[k+1]
        +(4-6*v*v+3*v*v*v)*values[k+2]+r*r*r*values[k+3])/6;
    }
    // Approach the creek from the bridge side. On dry holes drift gently
    // outwards on bends, then frame the flag from one side of the green.
    const side=h.bridges.length?Math.sign(h.bridges[0].x-h.pinX)
      :h.ponds.length?-1:h.pinX>6?-1:h.pinX< -6?1:h.number%2?1:-1;
    return {side,center:d=>sample(x,d),grade:d=>sample(y,d)};
  }
  window.golfFlight=function(h,progress) {
    if(!rails.has(h))rails.set(h,rail(h));
    const {side,center,grade}=rails.get(h);
    const t=max(0,min(1,progress)),u=station(t), L=h.length;
    const descent=.47+.165*min(1,L/530);
    const lift=ease(t/.36), settle=ease((t-descent)/(1-descent));
    const high=lift*(1-settle);
    const d=-5.8+(L-4)*u;
    const finish=ease((t-.71)/.29);
    const x=center(d)*(1-finish)+h.pinX*finish
      -.5+(.5-side*3.15)*ease(t/.34)+side*(8.7*ease((t-.34)/.47)+1.55*finish);
    const y=grade(d)*(1-finish)+h.pinY*finish
      +3.38+(18+L*.024)*high+2.52*settle;
    const ahead=27+(15+L*.032)*lift;
    // Soft minimum with distance remaining. The sightline takes the pin
    // as its fixed target well before the dolly reaches its stopping point.
    const remain=L-d,band=min(22,ahead*.43);
    const approach=max(0,band-Math.abs(ahead-remain));
    const target=d+min(ahead,remain)-approach*approach/(4*band);
    const pin=ease(1-(L-target)/24);
    const tx=center(target)*(1-pin)+h.pinX*pin;
    const ty=(grade(target)+1.15)*(1-pin)+(h.pinY+1.22)*pin;
    const portrait=max(0,min(1,(1.22-(window.innerWidth||16)/(window.innerHeight||9))/.72));
    const fov=50+5*high-10*settle+portrait*(9+5*high);
    return {eye:[x,y,-d],look:[tx,ty,-target],fov};
  };
})();
