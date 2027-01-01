/* Single-batch crossings. X runs across the deck, d along the fairway (-world Z).
 * The driving surface and all four edges are sampled directly from the course.
 */
(function () {
'use strict';
const {sin,cos,abs,min,max,sqrt,PI,floor}=Math;
function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function grain(T,wood) {
  // Periodic, layered value noise keeps distant seams clean at grazing angles.
  const canvas=document.createElement('canvas'),N=256;
  canvas.width=canvas.height=N;
  const c=canvas.getContext('2d'),img=c.createImageData(N,N),rng=random(1771);
  const noise=Float32Array.from({length:65536},()=>rng()-.5);
  const lerp=(a,b,t)=>a+(b-a)*t;
  function fb(x,y,n,m=n) {
    const ix=floor(x*=n),iy=floor(y*=m),a=ix&(n-1),b=(ix+1)&(n-1),p=(iy&(m-1))*256,q=((iy+1)&(m-1))*256;
    x-=ix;y-=iy;x*=x*(3-2*x);y*=y*(3-2*y);
    return lerp(lerp(noise[p+a],noise[p+b],x),lerp(noise[q+a],noise[q+b],x),y);
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const u=i/N,v=j/N,k=(j*N+i)*4;
    const a=fb(u,v,4),b=fb(u,v,16),d=fb(u,v,32),e=fb(u,v,128),f=noise[j*N+i];
    let value;
    if(wood) {
      const curve=v+.029*a+.007*b;
      const ring=sin(PI*66*curve+2.6*sin(PI*6*curve));
      value=210+26*a+57*fb(u,curve,4,64)+33*fb(u,curve,8,128)+13*f+9*ring-22*ring**8;
    } else {
      const vein=max(0,1-18*abs(b+d*.55+a*.34));
      value=208+49*a+39*b+29*d+38*e+24*f-15*vein-(f<-.471?28:0);
    }
    img.data[k]=value+2;img.data[k+1]=value;img.data[k+2]=value-4;img.data[k+3]=255;
  }
  c.putImageData(img,0,0);
  const t=new T.CanvasTexture(canvas);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
window.makeBridge=function makeBridge(root,h,assets){
  if(!h.bridges||!h.bridges.length)return;
  const T=THREE,rng=random(77*h.number),wood=h.number===15;
  const pos=[],uv=[],col=[],indices=[],V=(x,y,d)=>new T.Vector3(x,y,-d);
  const X=V(1,0,0),Y=V(0,1,0),D=V(0,0,1);
  const materialColor=(v,k=1)=>new T.Color(v).multiplyScalar(k);
  const water=h.ponds[0].level;
  let u0,v0;
  function shift(){u0=rng();v0=rng()}
  function face(p,axis,c,k=1,grainAxis) {
    const n=p.length;if(n<3)return;
    const a=p[1].clone().sub(p[0]),b=p[n-1].clone().sub(p[0]);
    const normal=a.cross(b);if(normal.lengthSq()<1e-14)return;
    const reverse=normal.dot(axis)<0;
    const start=pos.length/3,scale=wood?.48:.73;
    const dim=abs(normal.x)>abs(normal.y)&&abs(normal.x)>abs(normal.z)?0:abs(normal.y)>abs(normal.z)?1:2;
    for(const v of p){
      const U=dim===0?-v.z:v.x,W=dim===1?-v.z:v.y;
      const across=grainAxis==='d'&&dim===1||grainAxis==='v'&&dim!==1;
      uv.push((across?W:U)*scale+u0,(across?U:W)*scale+v0);
      pos.push(v.x,v.y,v.z);
      const wet=max(0,min(1,(water+.59-v.y)*1.6));
      const f=k*(1-.46*wet);
      col.push(c.r*f*(1-.1*wet),c.g*f,c.b*f*(1-.15*wet));
    }
    for(let i=1;i<n-1;i++)indices.push(start,start+(reverse?i+1:i),start+(reverse?i:i+1));
  }
  // Chamfer the exposed rim of each hewn stone. The rear bed is recessed into the mortar.
  function dressed(p,axis,c,amount,depth,grainAxis) {
    shift();
    const middle=V(0,0,0);
    p.forEach(v=>middle.add(v));middle.multiplyScalar(1/p.length);
    const inner=p.map((v,i)=>{
      const a=p[(i+1)%p.length].clone().sub(v),b=p[(i+p.length-1)%p.length].clone().sub(v);
      const w=amount*(wood?1:.7+rng()*.58);
      return v.clone().addScaledVector(a,min(.24,w/max(.0001,a.length()))).addScaledVector(b,min(.24,w/max(.0001,b.length())));
    });
    const rim=p.map(v=>v.clone().addScaledVector(axis,-amount*.8));
    const back=p.map(v=>v.clone().addScaledVector(axis,-depth));
    face(inner,axis,c,1,grainAxis);
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length;
      const normal=p[i].clone().lerp(p[j],.5).sub(middle);
      face([inner[i],inner[j],rim[j],rim[i]],axis,c,.93,grainAxis);
      if(depth>amount*.85)face([rim[i],rim[j],back[j],back[i]],normal,c,.66,grainAxis);
    }
  }
  function slab(x0,x1,d0,d1,bot,top,c,grainAxis,underside=true) {
    shift();
    const a=V(x0,top(d0),d0),b=V(x1,top(d0),d0),e=V(x1,top(d1),d1),f=V(x0,top(d1),d1);
    const A=V(x0,bot(d0),d0),B=V(x1,bot(d0),d0),E=V(x1,bot(d1),d1),F=V(x0,bot(d1),d1);
    face([a,b,e,f],Y,c,1,grainAxis);
    if(underside)face([A,B,E,F],V(0,-1,0),c,.46,grainAxis);
    face([a,f,F,A],V(-1,0,0),c,.83,grainAxis);
    face([b,e,E,B],X,c,.83,grainAxis);
    face([a,b,B,A],V(0,0,-1),c,.75,grainAxis);
    face([f,e,E,F],D,c,.75,grainAxis);
  }
  for(const b of h.bridges) {
    const {x,d:mid,start,end,top}=b,r=b.width*.5,length=end-start;
    const level=off=>d=>top(d)+off;
    const deck=(l,r,d0,d1,k=0)=>[V(l,top(d0)+k,d0),V(r,top(d0)+k,d0),V(r,top(d1)+k,d1),V(l,top(d1)+k,d1)];
    const section=(count,fn)=>{for(let i=0;i<count;i++)fn(start+length*i/count,start+length*(i+1)/count,i)};
    if(wood){
      const post=materialColor(0x94684a),rail=materialColor(0xbc9067),beam=materialColor(0x806044),bolt=materialColor(0x5d5547);
      const bays=Math.ceil(length/3.35),underlay=materialColor(0x443425);
      // Cross planking, chamfered curbs, through-bolts, longitudinal stringers and pairs of piles.
      section(Math.round(length/.214),(d0,d1,i)=>{
        const c=materialColor(i%4===0?0xc99c78:0xc19670,.77+rng()*.38);
        const da=d0===start?start:d0+.002,de=d1===end?end:d1-.002;
        dressed(deck(x-r,x+r,da,de),Y,c,.006,.087,'x');
        face(deck(x-r+.018,x+r-.018,d0,d1,-.013),Y,underlay);
        for(const s of [-1,1]){
          const xx=x+s*(r-.41),dd=(d0+d1)*.5;
          const hex=[];
          for(let j=0;j<6;j++){
            const t=j*PI/3,di=dd+.014*sin(t);
            hex.push(V(xx+.014*cos(t),top(di)+.002,di));
          }
          face(hex,Y,bolt);
        }
      });
      section(bays,(a,e,i)=>{
        for(const s of [-1,1]){
          for(const o of [.76,r-.22]){
            const xx=x+s*o;
            slab(xx-.093,xx+.093,a,e,level(-.354),level(-.08),beam,'d');
          }
          const xx=x+s*(r-.128);
          slab(xx-.103,xx+.103,a+.004,e-.004,level(.004),level(.112),post,'d');
          slab(xx-.067,xx+.067,a,e,level(.406),level(.495),rail,'d');
          for(const d of i===bays-1?[a+.073,(a+e)/2,e-.073]:[a+.073,(a+e)/2]){
            slab(xx-.063,xx+.063,d-.063,d+.063,level(.081),level(.408),post,'v');
          }
          if(i){
            const px=x+s*(r-.45);
            slab(px-.151,px+.151,a-.151,a+.151,()=>water-1.08,level(-.412),beam,'v');
          }
        }
        if(i)slab(x-r+.07,x+r-.07,a-.13,a+.13,level(-.545),level(-.337),post,'x');
      });
      continue;
    }
    const mortar=materialColor(0x837d6c),shade=materialColor(0x655f52);
    const stone=()=>materialColor([0xbeb9ac,0xbfb8a7,0xd3cabc,0xc0b29e,0xb3ada2,0xcec3ae][floor(6*rng())],.78+rng()*.33);
    // The soffit is an elliptical barrel vault. Equal arc-length sampling avoids skinny
    // stones at the springing. A wider, projecting keystone closes the centre of the arch.
    const span=(length-10.6)*.426,base=water-.16,rise=top(mid)-base-.55;
    const ring=.382;
    function ellipse(theta,extra=0) {
      return [mid+(span+extra)*sin(theta),base+(rise+extra)*cos(theta)];
    }
    const lower=d=>base+(rise+ring)*sqrt(max(0,1-((d-mid)/(span+ring))**2));
    const ticks=[0],at=[-PI/2];
    let prev=ellipse(-PI/2),total=0;
    for(let j=1;j<=256;j++){
      const t=PI*(j/256-.5),p=ellipse(t);
      total+=Math.hypot(p[0]-prev[0],p[1]-prev[1]);
      ticks.push(total);at.push(t);prev=p;
    }
    const courses=2*Math.floor(total/.81)+1;
    function arc(u){
      const target=max(0,min(1,u))*total;
      let j=1;while(j<256&&ticks[j]<target)j++;
      return at[j-1]+(at[j]-at[j-1])*(target-ticks[j-1])/(ticks[j]-ticks[j-1]);
    }
    const axisSide=s=>V(s,0,0);
    for(let i=0;i<courses;i++){
      const key=i===(courses-1)/2;
      const lo=i/courses,hi=(i+1)/courses;
      const a=arc(lo),e=arc(hi);
      const left=ellipse(a),right=ellipse(e);
      shift();
      face([V(x-r+.015,left[1],left[0]),V(x+r-.015,left[1],left[0]),V(x+r-.015,right[1],right[0]),V(x-r+.015,right[1],right[0])],V(0,-1,0),shade,.68);
      for(const s of [-1,1]){
        const exposed=x+s*(r-(key?0:.025));
        const facePoint=([d,y])=>V(exposed,y,d);
        const outer=ring+(key?.066:0);
        const inner=key?-.061:0,aa=arc(lo+.005/total),ee=arc(hi-.005/total);
        const border=[ellipse(aa,inner),ellipse(ee,inner),ellipse(ee,outer),ellipse(aa,outer)];
        const c=materialColor(key?0xe2d6be:0xd9cdb6,.87+.19*rng());
        dressed(border.map(facePoint),axisSide(s),c,.014,.095);
      }
    }
    // A continuous structural bed fills all the joints. No solid panel across the arch.
    section(Math.ceil(length/.135),(a,e)=>{
      const bottom=d=>abs(d-mid)>=span?water-.78:base+rise*sqrt(max(0,1-((d-mid)/span)**2))+.021;
      shift();
      for(const s of [-1,1]) {
        const xx=x+s*(r-.103);
        face([V(xx,bottom(a),a),V(xx,bottom(e),e),V(xx,top(e)-.051,e),V(xx,top(a)-.051,a)],axisSide(s),mortar);
      }
    });
    const bed=materialColor(0x998e7c);
    section(Math.ceil(length/.49),(a,e,row)=>{
      slab(x-r+.053,x+r-.053,a,e,level(-.105),level(-.008),bed,'d',false);
      // Running bond flags on the deck. Top edges coincide with b.top at every row.
      const count=7,step=(2*r-.43)/count;
      let l=x-r+.215;
      for(let j=0;j<count+1;j++){
        const endX=x+r-.215;
        const t=min(endX,l+step*(row%2&&j===0?.52:1));
        if(t-l>.02)dressed(deck(l+.004,t-.004,a+.003,e-.003),Y,materialColor(0xd3c7b1,.82+rng()*.25),.009,.008);
        if(t>=endX-.01)break;
        l=t;
      }
    });
    for(const s of [-1,1]){
      // Irregular quarried facing blocks trim to the arch instead of passing through it.
      for(let row=0;row<12;row++){
        const high=d=>top(d)-.035-row*.241;
        const low=d=>max(water-.245,high(d)-.23,lower(d)+.006);
        const clearance=d=>high(d)-low(d);
        let cursor=start;
        while(cursor<end-.03){
          const step=.37+rng()*.38;
          let l=cursor+.004,rgt=min(end,cursor+step)-.005;cursor+=step;
          if(rgt-l<.025||max(clearance(l),clearance(rgt))<.035)continue;
          if(clearance(l)<.023||clearance(rgt)<.023){
            const leftLow=clearance(l)<.023;
            let a=l,e=rgt;
            for(let k=0;k<8;k++){
              const m=(a+e)*.5;
              if((clearance(m)<.023)===leftLow)a=m;else e=m;
            }
            if(leftLow)l=e;else rgt=a;
          }
          if(rgt-l<.05)continue;
          const xx=x+s*(r-.063+rng()*.014);
          const p=[V(xx,low(l),l),V(xx,low(rgt),rgt),V(xx,high(rgt),rgt),V(xx,high(l),l)];
          dressed(p,axisSide(s),stone(),.015,.058);
        }
      }
      const xx=x+s*(r-.146);
      // The coping projects on both sides of the parapet. Keep the centre clear for the cart.
      section(Math.round(length/.527),(a,e,i)=>{
        slab(xx-.123,xx+.123,a,e,level(-.07),level(.227),mortar,'d');
        for(const side of [-1,1]){
          const px=xx+side*(.136+rng()*.007);
          dressed([V(px,top(a)+.002,a+.005),V(px,top(e)+.002,e-.005),V(px,top(e)+.226,e-.005),V(px,top(a)+.226,a+.005)],axisSide(side),stone(),.015,.024);
        }
      });
      section(Math.round(length/.707),(a,e,i)=>{
        const c=materialColor(0xdccfba,.86+.18*rng());
        dressed(deck(xx-.146,xx+.146,a+.004,e-.004,.316),Y,c,.015,.096,'d');
      });
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const map=grain(T,wood);
  const material=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:wood?.009:.016,roughness:.88,vertexColors:true});
  material.userData.dispose=()=>map.dispose();
  const bridge=new T.Mesh(geo,material);
  bridge.name=wood?'Timber crossing':'Stone arch';
  bridge.castShadow=true;bridge.receiveShadow=true;root.add(bridge);
  return bridge;
};
})();
