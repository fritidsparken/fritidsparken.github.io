/* A miniature yardage book. The terrain is shaded once per hole, then
 * composited with live ball, aim and cart positions in the same projection. */
(() => {
  'use strict';
  const W=118,H=245,R=3,w=W*R,h=H*R;
  const {min,max,abs,cos,sin,sqrt,PI}=Math;
  const clamp=(v,l,r)=>min(r,max(l,v));
  function smooth(a,b,n){
    const t=clamp((n-a)/(b-a),0,1);
    return t*t*(3-2*t);
  }

  function paint(course,ctx,X,Y,world,sx,sy){
    const L=course.length,n=course.number;
    let seed=n+24431;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const image=ctx.createImageData(w,h),p=image.data;
    const fringe=1.3/sx,phase=1.37*n;
    const step=5,cols=Math.ceil(w/step)+1,rows=Math.ceil(h/step)+1;
    const altitude=new Float32Array(cols*rows);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const {x,d}=world(i*step/R,j*step/R);
      altitude[i+cols*j]=course.height(x,d);
    }
    const trees=[];
    for(let j=0;j<h;j++){
      const d=world(0,j/R).d;
      const c=course.center(d);
      const yEnd=d<0?-d/22:d>L?(d-L)/48:0;
      const half=58+3.1*cos(d*.13+phase)+2.4*sin(d*.21);
      const jog=3*sin(d*.076+phase)+1.8*cos(d*.239+phase);
      const narrow=smooth(2,22,Math.min(j,h-j));
      if(yEnd>1.18) continue;
      const begin=max(0,Math.floor(X(c-80)*R)),end=min(w,Math.ceil(X(c+80)*R));
      for(let i=begin;i<end;i++){
        const x=world(i/R,0).x;
        const u=(x-c+jog)/half,fuzz=.025*cos(.42*d+.33*x)+.017*sin(.28*d-.7*x);
        const vignette=1-smooth(.71,1.14,sqrt(u*u+yEnd*yEnd)+fuzz);
        if(!vignette) continue;
        const v=narrow*vignette*smooth(0,15,min(i,w-i));
        const loc=(i+w*j)*4;
        const a=course.fairway(x,d),b=course.green(x,d);
        const sand=course.sand(x,d),water=course.water(x,d),tee=course.tee(x,d);
        const k=Math.floor(i/step)+Math.floor(j/step)*cols;
        const relief=clamp((altitude[k]-altitude[k+1+cols])*sx*R/step,-.27,.26);
        const grain=(random()-.5)*8,swale=5.5*sin(.16*d-.07*x+phase)+4*cos(.11*x+.12*d);
        let shade=grain+swale+relief*105;
        let red,green,blue;
        if(water<=0){
          const shallow=1-smooth(0,8,-water);
          shade=.24*grain+swale*.58+4*cos(j*.85+sin(i*.1)+i*.04);
          red=19+shallow*45;green=115+shallow*50;blue=140+shallow*31;
          if(water>-fringe*.45) shade+=24;
        }else if(sand<=0){
          shade=grain+relief*61-53*(1-smooth(0,fringe*.76,-sand));
          red=255;green=242;blue=204;
        }else if(b<=0){
          shade=.45*grain+2.5*sin(b*1.6)+relief*55;
          red=188;green=222;blue=110;
        }else if(b<fringe*1.55){
          red=77;green=140;blue=68;
        }else if(tee<=0){
          red=182;green=211;blue=103;
        }else if(a<=0){
          const stripe=sin(d*.32-x*.20)>0?7:-7;
          shade+=stripe+.4*(sin(d*.18+x*.29)>0?7:-7);
          red=128;green=185;blue=79;
        }else{
          const edge=smooth(0,14,a);
          red=96-50*edge;green=152-49*edge;blue=62-8*edge;
          if(a<fringe*.42) shade-=16;
        }
        if(min(water,sand)>0&&min(water,sand)<fringe*.63) shade-=36;
        p[loc]=red+shade;
        p[loc+1]=green+shade;
        p[loc+2]=blue+shade*.73;
        p[loc+3]=255*v;
        if(random()<.023&&a>6&&tee>5&&sand>3&&water>2&&b>4){
          const outer=a>12+3*sin(.18*d+x*.03)||d>L+25;
          if(!outer&&random()>.32) continue;
          if(course.bridges.some(q=>abs(q.x-x)<5&&d>q.start-6&&d<q.end+6)) continue;
          const pink=!outer&&random()<(n===13||n===12?.64:.23);
          const size=(.52+random()*.68)*(pink?2.45:outer?6.6:4.2);
          trees.push({i,j,r:size,t:random(),pink});
        }
      }
    }
    // Sunlit crowns are tinted separately from their cast shadows. Drawing
    // them from back to front keeps the tiny overlapping silhouettes legible.
    for(const shadow of [true,false]){
      for(const {i,j,r,t,pink} of trees){
        const radius=shadow?r*1.34:r,cx=i+(shadow?1.12*r:0),cy=j+(shadow?.88*r:0);
        const x0=max(0,Math.floor(cx-radius)),x1=min(w,Math.ceil(cx+radius));
        const y0=max(0,Math.floor(cy-radius)),y1=min(h,Math.ceil(cy+radius));
        for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++){
          const idx=4*(x+y*w);
          if(!p[idx+3]) continue;
          const dx=(x-cx)/radius,dy=(y-cy)/radius;
          const rr=dx*dx+dy*dy;
          if(rr>=1) continue;
          if(shadow){
            const f=.76+.24*rr;
            p[idx]*=f;p[idx+1]*=f;p[idx+2]*=f;
          }else{
            const rough=random();
            if(rr>.75+.25*rough) continue;
            const lit=clamp(.65-(dx+dy)*.37-rr*.19+(rough-.5)*.37,0,1);
            p[idx]=pink?147+95*lit:11+(34+58*t)*lit;
            p[idx+1]=pink?43+88*lit:49+92*lit+18*t;
            p[idx+2]=pink?81+67*lit:37+28*lit-12*t;
          }
        }
      }
    }
    ctx.putImageData(image,0,0);
    ctx.setTransform(R,0,0,R,0,0);
    for(const b of course.bridges){
      const x=X(b.x),y=Y(b.end),length=sy*(b.end-b.start),span=max(3.1,sx*b.width);
      ctx.fillStyle='#15392899';ctx.fillRect(x-span*.5+.7,y+.7,span,length);
      ctx.fillStyle='#d3b997';ctx.fillRect(x-span*.5,y,span,length);
      ctx.fillStyle='#f9efd6';
      for(const side of [-1,1]) ctx.fillRect(x+side*(span*.5-.34)-.32,y,.64,length);
    }
    for(const side of [-1,1]){
      ctx.fillStyle='#18402a';ctx.beginPath();ctx.arc(X(0)+side*4.4,Y(0),1.45,0,2*PI);ctx.fill();
      ctx.fillStyle='#fff9de';ctx.beginPath();ctx.arc(X(0)+side*4.4,Y(0),1.02,0,2*PI);ctx.fill();
    }
    const fx=X(course.pinX),fy=Y(course.length);
    ctx.lineJoin='round';
    ctx.fillStyle='#0d392f';ctx.beginPath();ctx.ellipse(fx,fy,2.4,1.6,0,0,PI*2);ctx.fill();
    ctx.strokeStyle='#153a2d';ctx.lineWidth=2.2;
    ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx,fy-13);ctx.stroke();
    ctx.strokeStyle='#fff9e0';ctx.lineWidth=.92;ctx.stroke();
    ctx.strokeStyle='#fff8e6';ctx.lineWidth=.82;
    ctx.fillStyle='#ef5038';
    ctx.beginPath();ctx.moveTo(fx,fy-13.2);ctx.lineTo(fx+9.5,fy-10.7);
    ctx.lineTo(fx,fy-7.5);ctx.closePath();ctx.fill();ctx.stroke();
  }

  globalThis.makeRadar=function(canvas,course){
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    const base=document.createElement('canvas');
    base.width=w;base.height=h;
    let left=0,right=0;
    for(let d=0;d<=course.length;d++){
      const x=course.center(d);left=min(left,x);right=max(right,x);
    }
    const mx=(left+right)*.5,md=(course.length+26)*.5;
    const fitX=(W-14)/(right-left+118),fitY=(H-14)/(course.length+62);
    const sx=min(fitX,fitY*1.58),sy=min(fitY,fitX*1.45);
    const X=x=>W*.5+(x-mx)*sx,Y=d=>H*.5-(d-md)*sy;
    const world=(i,j)=>({x:mx+(i-W*.5)/sx,d:md-(j-H*.5)/sy});
    paint(course,base.getContext('2d'),X,Y,world,sx,sy);
    const point=p=>[clamp(X(p.x),6,W-6),clamp(Y(p.d),6,H-6)];
    let last=null;
    function dot(x,y,r,fill,stroke,width=1){
      ctx.beginPath();ctx.arc(x,y,r,0,2*PI);
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
    }
    function route(pos,end,color,dots){
      const [x,y]=point(pos),[u,v]=point(end);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
      ctx.setLineDash(dots?[.22,3.8]:[3,3.4]);
      ctx.strokeStyle='#052e26ad';ctx.lineWidth=2.5;ctx.stroke();
      ctx.strokeStyle=color;ctx.lineWidth=dots?1.6:1.13;ctx.stroke();
      ctx.setLineDash([]);
      dot(u,v,4.2,'#30381e52','#263627ce',2.45);
      dot(u,v,4.2,null,'#ffdb71',1.45);
      if(!dots){
        ctx.beginPath();
        for(let i=0;i<4;i++){
          const angle=i*PI/2,c=cos(angle),s=sin(angle);
          ctx.moveTo(u+c*3,v+s*3);ctx.lineTo(u+c*6,v+s*6);
        }
        ctx.lineWidth=1.2;ctx.strokeStyle='#ffdc78';ctx.stroke();
      }
      dot(u,v,1.06,'#fff0bb');
    }
    function draw(ball,aim,cart,destination){
      const key=[ball?.x,ball?.d,aim?.x,aim?.d,cart?.x,cart?.d,cart?.angle,destination?.x,destination?.d].join(',');
      if(last===key) return;
      last=key;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,w,h);ctx.drawImage(base,0,0);
      ctx.setTransform(R,0,0,R,0,0);
      ctx.lineCap=ctx.lineJoin='round';
      if(ball&&aim) route(ball,aim,'#fffde7',false);
      if(cart&&destination) route(cart,destination,'#ffe29a',true);
      if(ball){
        const [x,y]=point(ball);
        dot(x,y+.75,4.35,'#0e291b6b');
        dot(x,y,3.55,'#fff','#173d30',1.15);
      }
      if(cart){
        const [x,y]=point(cart),a=cart.angle||0;
        ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(sx*sin(a),sy*cos(a)));
        ctx.beginPath();ctx.moveTo(0,-6.8);ctx.lineTo(4.5,4.6);ctx.lineTo(0,2.7);ctx.lineTo(-4.5,4.6);ctx.closePath();
        ctx.strokeStyle='#133839';ctx.lineWidth=3.1;ctx.stroke();
        ctx.fillStyle='#26c8cb';ctx.fill();ctx.lineWidth=1.25;ctx.strokeStyle='#fff';ctx.stroke();
        ctx.restore();
      }
    }
    function toWorld(clientX,clientY){
      const rect=canvas.getBoundingClientRect();
      return world((clientX-rect.left)*W/(rect.width||W),(clientY-rect.top)*H/(rect.height||H));
    }
    draw();
    return {draw,toWorld};
  };
})();
