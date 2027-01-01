/*
 * Georgia in spring. Hand-authored golf terrain, not a survey.
 * Tournament card: 2026 Masters Media Guide, pp. 17–24.
 * www.pgatour.com/article/news/latest/2026/04/02/the-masters-2026-augusta-national-hole-by-hole-look-golf-course
 * Coordinates are metres, x right of the player and d forward (Three.js -Z).
 * The surfaces for rendering, the scorecard map and the ball all come from
 * the same fields. Negative distance = inside a surface.
 */
(() => {
  'use strict';
  const {min,max,sin,cos,sqrt,abs,floor,PI}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  function smooth(a,b,t) {
    if(t<=a) return 0;
    if(t>=b) return 1;
    t=(t-a)/(b-a);
    return t*t*(3-2*t);
  }
  // Smooth through a series of authored cross sections. Cache the most
  // recent cross section for terrain generation and top-down raster maps.
  function profile(points,L){
    let last=NaN,value=0;
    const end=points.length-1,scale=end/L;
    return function(d) {
      if(d===last) return value;
      last=d;
      if(d<=0) return value=points[0];
      if(d>=L) return value=points[end];
      const f=d*scale,i=min(floor(f),end-1),t=f-i;
      const a=points[i],b=points[i+1];
      const p=i ? (b-points[i-1])*.5 : 0;
      const q=i+1<end ? (points[i+2]-a)*.5 : 0;
      return value=a+t*(p+t*(3*(b-a)-2*p-q+t*(2*(a-b)+p+q)));
    };
  }
  // A local, rotated patch. Curves and sheltering lobes are part of the
  // shape, so the rolled edge and the playable boundary remain aligned.
  function patch(x,d,rx,rd,degrees=0,kind=0,phase=0){
    const angle=degrees*PI/180, ca=cos(angle),sa=sin(angle);
    const short=min(rx,rd),long=max(rx,rd), irx=1/rx,ird=1/rd;
    const seed=phase*1.713;
    function distance(px,pd){
      const dx=px-x,dd=pd-d;
      let u=(ca*dx+sa*dd)*irx, v=(ca*dd-sa*dx)*ird;
      if(kind===2 && long>short*3){
        const t=rx>rd?u:v;
        const bend=.2*sin(5.2*t+seed)+.09*sin(11*t);
        const scale=1+.07*cos(9*t+seed);
        if(rx>rd) v=(v-bend)/scale;
        else u=(u-bend)/scale;
      }
      const q2=u*u+v*v;
      if(q2<.000001) return -short;
      const radius=sqrt(q2);
      let offset=0;
      if(radius<2.2){
        // Taper the displacement away from the shore.
        const fade=smooth(.08,.70,radius)*(1-smooth(1.3,2.2,radius));
        if(kind===1){ // scalloped sand
          offset=fade*(.135*sin(4.5*u+seed)*cos(3.7*v-seed)+.078*sin(5.1*v-1.6*u+seed)+.038*sin(8*u-3*v));
        }else if(kind===2){ // lake or winding creek
          if(long<=short*3) offset=fade*(.045*sin(3*u+seed)*cos(4*v-seed)+.035*sin(6*v+2*u));
        }else{ // green shoulder
          offset=fade*(.066*sin(3.8*u+seed)*cos(3*v-seed)+.049*sin(4*v-u+seed));
        }
      }
      // Convert local distance into metres along the edge normal.
      if(kind===2){
        // Cap the gradient near the end of narrow creeks, where a radial
        // projection alone would amplify the cross slope.
        const vEdge=1+offset;
        return max(short*(radius-vEdge),rx*(abs(u)-vEdge),rd*(abs(v)-vEdge));
      }
      const gu=u*irx,gv=v*ird;
      const r=radius/sqrt(gu*gu+gv*gv);
      const s=(radius-1-offset)*r;
      return s<0 ? mix(-short,s,smooth(0,.64,radius)) : s;
    }
    return {x,d,rx,rd,angle,distance,bound:long*1.32};
  }
  function nearest(list,x,d){
    let result=1e5;
    for(let i=0;i<list.length;i++){
      const p=list[i];
      if(result>0 && max(abs(x-p.x),abs(d-p.d))-p.bound>result) continue;
      result=min(result,p.distance(x,d));
    }
    return result;
  }

  // At quarter-length intervals: centre line, elevation, fairway half-width.
  // Patch notation: [lateral offset, station, radii across/along, degrees].
  // Stations < 100 are offsets from the pin, including the lateral offset.
  // Stations ≥ 100 are measured from the tee, x from that station's centre.
  // Pairs in 'tilt' are millimetres rise per metre across and along the green.
  const layouts=[
    {
      name:'Tea Olive',par:4,yards:445,wind:[.7,1.1],
      tip:'Håll vänster om den djupa bunkern i svängen. Inspelet går uppför.',
      line:[0,-2,-4,6,26],grade:[0,-5,-3,2,5.5],span:[7,15,21,19,12],
      putting:[1,1,14,16,-24],tilt:[5,9],
      sand:[[17,273,8,16,-13],[-18,-11,5.5,10,26]]
    },
    {
      name:'Pink Dogwood',par:5,yards:585,wind:[-.9,1.8],
      tip:'Följ svängen åt vänster. Spara längd så att du når över sanden.',
      line:[0,7,9,-14,-44],grade:[0,-3,-9,-21,-25.5],span:[9,17,21,25,15],
      putting:[-3,1,20,12,-14],tilt:[-7,7],
      sand:[[16,263,7.8,14,16],[-17.5,-17.5,10,5.8,27],[13.5,-18.5,11,6.6,42]]
    },
    {
      name:'Flowering Peach',par:4,yards:350,wind:[1.1,-.8],
      tip:'Fyra bunkrar ligger till vänster. Sikta strax höger om mitten.',
      line:[0,1,-2,2,9],grade:[0,-1.7,-.5,1.5,4.6],span:[7,15,21,17,11],
      putting:[-3,2,13,9,10],wing:[6,-4,7,10,-8],tilt:[15,4],
      sand:[[-16,186,6,5,-12],[-9,198,5.5,7,31],[-21,207,6.5,8,14],[-13,221,5,6.5,41],[-11.5,-14.5,8,4.6,6]]
    },
    {
      name:'Flowering Crab Apple',par:3,yards:240,wind:[-1.9,-1.3],
      tip:'Ett långt par 3. Landa mitt på greenen mellan de båda bunkrarna.',
      line:[0,-1,-5,-7,-5],grade:[0,-1.8,-6,-8,-6.8],span:[8,11,14,14,12],
      putting:[0,1,15,16,-28],tilt:[6,13],
      sand:[[-23,-2,5.6,10,-11],[17,-16,9.5,7,43]]
    },
    {
      name:'Magnolia',par:4,yards:495,wind:[1.8,.4],
      tip:'Spela till höger om bunkrarna. En för lång boll kan hamna i sand bakom greenen.',
      line:[0,6,10,-5,-30],grade:[0,-4,-1.2,2,4.6],span:[8,16,25,20,13],
      putting:[-1,1,16,17,-22],tilt:[1,16],
      sand:[[-18,254,9,11,17],[-16,277,8,10,-9],[2.5,25,5,3.8,12]]
    },
    {
      name:'Juniper',par:3,yards:180,wind:[1.2,2.4],
      tip:'Från höjden flyger bollen längre. Greenen har tre nivåer.',
      line:[0,1,4,4,3],grade:[0,-3.3,-9.6,-10,-7.2],span:[7,12,13,14,13],
      putting:[-1,1,15.5,15,26],tilt:[6,7],
      sand:[[-10,-21.5,11,5.8,-24]]
    },
    {
      name:'Pampas',par:4,yards:450,wind:[-.7,-1.5],
      tip:'Håll dig mitt i den smala öppningen. Fem bunkrar omger greenen.',
      line:[0,-2,-4,-3,3],grade:[0,-2.5,-1.6,.6,4.5],span:[7,12,16,14,11],
      putting:[0,1,16,9,5],tilt:[-4,10],
      sand:[[-18,-11,6,4,30],[-3.5,-15.5,6.8,4.2,-4],[13,-12,6.5,5,25],[-10,15,7,4.5,-6],[9.5,15.5,6.7,4,13]]
    },
    {
      name:'Yellow Jasmine',par:5,yards:570,wind:[1.3,1.6],
      tip:'Undvik högerbunkern. Ta höjd för den långa uppförsbacken.',
      line:[0,-1,8,7,-24],grade:[0,-1.6,6.5,14,19],span:[8,18,23,21,12],
      putting:[0,-1,11,19,15],tilt:[4,9],
      sand:[[17,264,9,18,-15]]
    },
    {
      name:'Carolina Cherry',par:4,yards:460,wind:[-.8,.6],
      tip:'Från höger sida blir vägen fri. Ett kort inspel kan rulla nerför backen.',
      line:[0,9,16,4,-21],grade:[0,-6,-13,-13.8,-6.7],span:[7,18,20,18,12],
      putting:[0,1,13,16,-4],tilt:[-3,17],
      sand:[[-18,-13,6,8,27],[-21.5,6,6,10,1]]
    },
    {
      name:'Camellia',par:4,yards:495,wind:[.7,1.7],
      tip:'Fairway faller brant. Låt bollen rulla längs vänster sida förbi den stora bunkern.',
      line:[0,6,7,-10,-39],grade:[0,-5,-13,-27,-30],span:[7,17,23,27,13],
      putting:[0,0,11.5,16,26],tilt:[12,5],
      sand:[[8,356,11.6,24,-14],[22,-6,5.8,11,22]]
    },
    {
      name:'White Dogwood',par:4,yards:520,wind:[-2.1,-.5],
      tip:'Här börjar Amen Corner. Håll till höger för att undvika dammen vid greenen.',
      line:[0,-6,-7,7,22],grade:[0,1,-5,-14.5,-18],span:[7,14,21,22,12],
      putting:[1,2,13,17,16],tilt:[8,7],
      sand:[[19.5,17,7,5.4,35]],
      water:[[-39,-9,23,34,-10]],level:-19.45
    },
    {
      name:'Golden Bell',par:3,yards:155,wind:[2.4,-1.1],
      tip:'Läs sidvinden. Sikta över Rae’s Creek och bunkern framför flaggan.',
      line:[0,0,-1,-3,0],grade:[0,-.8,-2.4,-3.1,-2.5],span:[8,12,16,16,13],
      putting:[-1,0,19,7.5,18],tilt:[2,6],
      sand:[[-1,-12,7,3.4,7],[-13.5,9,7.7,3.8,15],[7,16,7.2,4,22]],
      water:[[0,-28,53,8.5,11]],level:-3.86,bridgeX:-30
    },
    {
      name:'Azalea',par:5,yards:545,wind:[-1.5,2.1],
      tip:'Följ vänstersvängen. Stanna före bäcken om du inte når hela vägen över.',
      line:[0,13,17,-9,-46],grade:[0,-1.4,-1.6,-.6,1.1],span:[8,17,23,22,14],
      putting:[1,1,17,13,19],tilt:[-4,13],
      sand:[[-21.5,8.5,5,6,30],[-10.5,18.5,6,4.5,13],[2.5,22,6,5,17],[22.5,14.5,5,7,-28]],
      water:[[-6,-26,45,5.8,-8],[-29,409,4.6,64,16]],level:-2.45,bridgeX:29
    },
    {
      name:'Chinese Fir',par:4,yards:440,wind:[1.7,-2.2],
      tip:'Här finns ingen bunker. Ta sikte lite åt vänster när greenen lutar åt höger.',
      line:[0,2,10,-5,-20],grade:[0,1,4,7,9.4],span:[7,17,21,19,15],
      putting:[-1,1,18,17,-5],tilt:[-14,6],
      sand:[]
    },
    {
      name:'Firethorn',par:5,yards:550,wind:[.6,2.8],
      tip:'Sikta mitt på greenen över dammen eller lägg upp med 90 meter kvar.',
      line:[0,-5,-1,7,12],grade:[0,2.6,5,1.8,-4],span:[7,19,23,22,14],
      putting:[0,1,17,11,8],tilt:[4,11],
      sand:[[23.5,-6,5,9,21]],
      water:[[-3,-40,48,21,7]],level:-5.5,bridgeX:-40
    },
    {
      name:'Redbud',par:3,yards:170,wind:[-1.7,.3],
      tip:'Slå över vattnet mot högra halvan. Lutningen tar bollen åt vänster.',
      line:[0,4,6,4,-3],grade:[0,-.6,-.5,-.35,.8],span:[8,14,17,15,13],
      putting:[2,-2,15,18,30],tilt:[15,6],
      sand:[[24.5,-11,5,9,18],[22.5,11,5.8,8,32],[-14,18,7,4,20]],
      water:[[-7,-81,27,57,-10]],level:-1.22
    },
    {
      name:'Nandina',par:4,yards:450,wind:[1.1,-.4],
      tip:'Sikta mot krönet. Därifrån ser du öppningen mellan bunkrarna.',
      line:[0,-4,-6,0,6],grade:[0,2.4,6.7,9.8,9.1],span:[7,16,18,17,13],
      putting:[0,0,16,14,1],tilt:[-5,6],
      sand:[[-20.5,-14,7,5,-31],[16,-15.5,8,5,29]]
    },
    {
      name:'Holly',par:4,yards:465,wind:[-1.2,-1.4],
      tip:'Följ högersvängen förbi de två bunkrarna. Sista inspelet går brant uppför.',
      line:[0,-3,-4,8,38],grade:[0,-2,2.5,10.5,18],span:[7,13,17,17,11],
      putting:[0,0,12,16,-19],tilt:[2,12],
      sand:[[-15,253,7,11,7],[-16,279,7.5,12,12],[-15.5,-19.5,7,6,-29],[20,-5,6,10,-4]]
    }
  ];

  function build(plan,index){
    const number=index+1,{name,par,yards,tip,wind}=plan;
    const length=Math.round(yards*.9144);
    const center=profile(plan.line,length),altitude=profile(plan.grade,length);
    const span=profile(plan.span,length);
    const pinX=center(length),pinY=altitude(length),phase=number*1.72;
    const place=kind=>([x,d,rx,rd,angle],i)=>{
      const near=d<100;
      return patch((near?pinX:center(d))+x,(near?length:0)+d,rx,rd,angle,kind,number+i*.81);
    };
    const putting=place(0)(plan.putting,0),wing=plan.wing&&place(0)(plan.wing,1);
    const bunkers=plan.sand.map(place(1)),ponds=(plan.water||[]).map(place(2));
    const level=plan.level;
    for(const pond of ponds) pond.level=level;

    function tee(x,d){
      // Rounded tee box. The player and ball share a level platform.
      const a=abs(x)-5.9,b=abs(d+.7)-5.4;
      return sqrt(max(0,a)**2+max(0,b)**2)+min(0,max(a,b))-1.4;
    }
    function width(d){
      const scallop=1.6*sin(.047*d+phase)+1.2*sin(.081*d-phase)+.42*cos(.169*d+phase);
      return max(6,span(d)+scallop);
    }
    function green(x,d){
      const a=putting.distance(x,d);
      if(!wing) return a;
      const b=wing.distance(x,d),t=max(0,1-abs(a-b)/4);
      return min(a,b)-t*t;
    }
    function fairway(x,d){
      // A subtle stagger keeps opposite edges from mirroring each other.
      const q=abs(x-center(d)+1.4*sin(.068*d+phase))-width(d);
      const ends=max((par===3?19:31)-d,d-length+1);
      const rounded=sqrt(max(0,q+6)**2+max(0,ends+6)**2)+min(0,max(q+6,ends+6))-6;
      return min(rounded,green(x,d)-2.4);
    }
    function sand(x,d){return nearest(bunkers,x,d)}
    function water(x,d){return nearest(ponds,x,d)}

    function lie(x,d){
      if(d< -18 || d>length+44 || abs(x-center(d))>59) return 'out';
      if(tee(x,d)<=0) return 'tee';
      if(water(x,d)<=0) return 'water';
      if(sand(x,d)<=0) return 'sand';
      if(green(x,d)<=0) return 'green';
      return fairway(x,d)<=0 ? 'fairway' : 'rough';
    }

    const [riseX,riseD]=plan.tilt;
    function puttHeight(a,b){
      let y=pinY+.001*(riseX*a+riseD*b);
      y+=.024*sin(.20*a)*sin(.16*b+phase)+.013*sin(.22*b);
      if(number===6){
        const along=.65*a+.76*b;
        y+=.10*(smooth(-11,-3,along)+smooth(3,11,along)-1);
      }
      if(number===14) y+=.065*sin(.24*b)*sin(.18*a);
      if(number===16) y+=.10*smooth(2,10,a+.19*b);
      if(number===18) y+=.12*smooth(1,10,b+.11*a);
      return y;
    }
    function terrain(x,d){
      const start=tee(x,d);
      if(start<=0) return 0;
      const lateral=x-center(d),a=x-pinX,b=d-length;
      const fringe=green(x,d);
      const side=smooth(7,48,abs(lateral));
      // Large shoulders lead into smaller grass swales. Near the flag,
      // transition to a smooth putting surface with hand-shaped breaks.
      let y=altitude(d);
      y+=(.22+.77*side)*sin(.064*d+.085*x+phase)
        +(.17+.51*side)*cos(.049*x-.085*d-phase)
        +(.11+.33*side)*sin(.122*x+.077*d)*cos(.063*d+phase)
        +side*(1.3+1.24*sin(.027*d+phase)*cos(.049*x));
      if(number===8 && fringe<25){
        y+=smooth(1,8,fringe)*(1-smooth(8,21,fringe))*(1.45+.53*sin(.47*a)+.55*cos(.41*b));
      }
      if(number===1) y-=1.4*smooth(5,16,b)*smooth(1,15,fringe);
      if(fringe<16) y=mix(puttHeight(a,b),y,smooth(.7,16,fringe));
      const trap=sand(x,d);
      if(trap<4.2){
        const lip=.13*(1-smooth(0,3.8,abs(trap-.4)));
        const depth=.77*(1-smooth(-4.4,.7,trap));
        y+=(lip-depth)*smooth(0,2.4,fringe);
      }
      if(ponds.length){
        // A shared water table, with a continuous bank at exactly y=level.
        // Taper the slope at the bottom, not the waterline.
        const w=water(x,d);
        const shore=level+.178*max(-5,min(5,w));
        y=mix(shore,max(level+.23,y),smooth(.5,min(11+8*side,max(2,w+fringe-.3)),w));
      }
      return y*smooth(0,9,start);
    }
    // A playable deck is distinct from the bed: the ball can enter the
    // creek below a bridge while a cart follows the arch above it.
    const bridges=[];
    if(plan.bridgeX!==undefined){
      const x=pinX+plan.bridgeX,pond=ponds[0];
      let start=pond.d-55,end=pond.d+55;
      while(start<end && water(x,start)>0) start+=.125;
      while(end>start && water(x,end)>0) end-=.125;
      if(start<end){
        start-=5.5;
        end+=5.5;
        const d=(start+end)*.5,width=5.5;
        const y0=terrain(x,start)+.045,y1=terrain(x,end)+.045;
        const arch=number===15?.42:.89;
        function top(pos){
          const t=(pos-start)/(end-start);
          return mix(y0,y1,t)+4*t*(1-t)*arch;
        }
        bridges.push({x,d,start,end,width,y0,y1,arch,top});
      }
    }
    function height(x,d){
      const base=terrain(x,d);
      if(!bridges.length) return base;
      const bridge=bridges[0],margin=abs(x-bridge.x)-bridge.width/2;
      if(margin>4) return base;
      const along=min(d-bridge.start,bridge.end-d);
      if(along< -8||along>6) return base;
      // Grade a short ramp across the full width of each abutment.
      const underside=bridge.top(d)-.035;
      const target=mix(underside,min(base,underside),smooth(0,2.5,along));
      const blend=(1-smooth(0,4,margin))*smooth(-8,0,along)*smooth(.1,2,water(x,d));
      return mix(base,target,blend);
    }
    function deck(x,d){
      for(const b of bridges){
        if(abs(x-b.x)<=b.width*.5 && d>=b.start && d<=b.end) return b.top(d);
      }
      return null;
    }
    return {number,name,par,yards,length,tip,center,width,height,lie,green,sand,water,tee,fairway,
      bunkers,ponds,wind,bridges,deck,pinX,pinY};
  }
  globalThis.holes=layouts.map(build);
})();
