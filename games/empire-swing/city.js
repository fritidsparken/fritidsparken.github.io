/* Midtown, looking south. Geometry is in metres. One interleaved layout is
   shared by the Blender landmark, the district batches and roof details. */
window.makeCity = function(scene,assets,fx) {
  'use strict';
  const linearOutput=!!fx;
  fx=fx||{};
  const T=THREE;
  let seed=7620866;
  function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const range=(a,b)=>a+r()*(b-a),pick=a=>a[Math.floor(r()*a.length)],abs=Math.abs;
  const N=1536, S=2, skyline=new Uint8Array(N*N);
  const relief=new T.DataTexture(skyline,N,N,T.RedFormat,T.UnsignedByteType);
  relief.minFilter=relief.magFilter=T.LinearFilter;
  const shell=new T.DataTexture(new Uint8Array(N*N),N,N,T.RedFormat,T.UnsignedByteType);
  shell.minFilter=shell.magFilter=T.LinearFilter;
  const sunDir=fx.sun||{value:new T.Vector3(.74,.45,-1).normalize()};
  const quality=fx.quality||{value:1};
  // Extract a tangent normal (RG), roughness (B) and emission mask (A)
  // from the original photographic texture atlases. These remain linear.
  function materialAtlas(tex,wall) {
    const side=quality.value===0?512:1024;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=side;
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    let pixels;
    try {
      ctx.drawImage(tex.image,0,0,side,side);
      pixels=ctx.getImageData(0,0,side,side).data;
    } catch(e) {
      const neutral=new T.DataTexture(new Uint8Array([128,128,168,0]),1,1);
      neutral.needsUpdate=true;
      return neutral;
    }
    const height=new Uint8Array(side*side);
    for(let i=0,k=0;i<height.length;i++,k+=4) {
      const red=pixels[k],green=pixels[k+1],blue=pixels[k+2];
      const lum=(red*3+green*4+blue)/8;
      const amber=wall?Math.min(1,Math.max(0,Math.min((green-blue-31)/46,(red-green-16)/38,(red-113)/76))):0;
      const glass=wall?Math.max(amber,Math.min(1,Math.max(0,(109-lum)/50))*(red>green*1.35?.16:1)):0;
      height[i]=wall?Math.max(0,lum*.52+92*(1-glass)):lum;
      pixels[k+2]=wall?194-glass*156:152+lum*.29;
      pixels[k+3]=amber*255;
    }
    for(let y=0,k=0;y<side;y++)for(let x=0;x<side;x++,k++){
      const dx=x>0&&x<side-1?height[k-1]-height[k+1]:0;
      const dy=y>0&&y<side-1?height[k+side]-height[k-side]:0;
      pixels[k*4]=128+dx*.53;pixels[k*4+1]=128+dy*.53;
    }
    const t=new T.DataTexture(new Uint8Array(pixels.buffer),side,side);
    t.flipY=tex.flipY;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;
    t.magFilter=T.LinearFilter;t.needsUpdate=true;
    canvas.width=canvas.height=1;
    return t;
  }
  function obstacle(x,y,z,w,d){
    const l=Math.max(0,Math.round((x-w/2)/S+N/2)),r=Math.min(N,Math.round((x+w/2)/S+N/2)),
      b=Math.max(0,Math.round((z-d/2)/S+N/2)),t=Math.min(N,Math.round((z+d/2)/S+N/2));
    if(l>=r||b>=t)return;
    const h=Math.min(255,Math.round(y*.5));
    for(let i=b;i<t;i++)for(let j=i*N+l;j<i*N+r;j++)if(h>skyline[j])skyline[j]=h;
  }
  // Rasterize the height of the light/shadow boundary along sun rays.
  function shadowField(){
    const source=shell.image.data;
    const light=sunDir.value, span=Math.max(.15,-light.z);
    const slope=light.y/span,step=Math.max(0,Math.min(1,light.x/span));
    const row=new Float32Array(N);
    for(let i=0;i<N;i++){
      const shift=Math.round((i+1)*step)-Math.round(i*step);
      for(let j=0;j<N-1;j++){
        const k=i*N+j;
        const h=row[j]=Math.max(source[k],row[j+shift]-slope);
        skyline[k]=Math.round(h);
      }
    }
    relief.needsUpdate=true;
  }
  const mat=new T.ShaderMaterial({
    defines:linearOutput?{CITY_LINEAR:1}:{},
    uniforms:{walls:{value:assets.walls},roofs:{value:assets.roofs},sunMap:{value:relief},
      wallDetail:{value:materialAtlas(assets.walls,true)},roofDetail:{value:materialAtlas(assets.roofs,false)},
      buildings:{value:shell},sunDir,dusk:fx.dusk||{value:.18},quality},
    vertexShader:`
    attribute vec4 surface;
    varying vec3 vP,vN;
    varying vec2 vUV;
    varying vec4 vTint;
    void main(){
      vP=(modelMatrix*vec4(position,1.)).xyz;
      vN=normal;
      vUV=uv;
      vTint=surface;
      gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
    }`,
    fragmentShader:`
    precision highp float;
    uniform sampler2D walls,roofs,sunMap,wallDetail,roofDetail,buildings;
    uniform float dusk,quality;
    uniform vec3 sunDir;
    varying vec3 vP,vN;
    varying vec2 vUV;
    varying vec4 vTint;
    const vec3 flare=vec3(.237,.261,-.936);
    float blocker(vec2 p,float h){
      return smoothstep(1.,5.,texture2D(sunMap,p).r*510.-h);
    }
    float occluder(vec2 p,float h){
      return smoothstep(.5,14.,texture2D(buildings,p).r*510.-h);
    }
    float roomHash(vec2 x){
      vec3 p=fract(vec3(x.xyx)*vec3(.1031,.1030,.0973));
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    void main(){
      vec3 eye=vP-cameraPosition;
      float dist=length(eye);
      vec3 V=eye/dist;
      vec3 n=normalize(vN),sun=normalize(sunDir);
      vec3 faceN=n;
      float id=floor(vTint.w+.5);
      float y=vP.y;
      vec2 uv=fract(vUV)*.493+.0035;
      vec3 albedo=vec3(1.);
      vec4 data=vec4(.5,.5,.75,0.);
      if(id<7.5) {
        float tile=mod(id,4.);
        uv+=vec2(.5*mod(tile,2.),.5-.5*floor(tile*.5));
        vec2 dx=dFdx(vUV)*.493,dy=dFdy(vUV)*.493;
        #if __VERSION__ >= 300
          if(id<3.5)albedo=textureGrad(walls,uv,dx,dy).rgb;
          else albedo=textureGrad(roofs,uv,dx,dy).rgb;
          if(quality>.5||dist<400.){
            if(id<3.5)data=textureGrad(wallDetail,uv,dx,dy);
            else data=textureGrad(roofDetail,uv,dx,dy);
          }
        #else
          if(id<3.5)albedo=texture2D(walls,uv).rgb;
          else albedo=texture2D(roofs,uv).rgb;
        #endif
      }
      vec2 bump=(data.rg-.502)*(.91-.55*smoothstep(180.,700.,dist));
      vec3 t=abs(n.y)>.9?vec3(1.,0.,0.):normalize(vec3(n.z,0.,-n.x));
      n=normalize(n+t*bump.x+cross(n,t)*bump.y);
      vec2 suv=(vP.xz+faceN.xz*2.15)/3072.+.5;
      float shadow=blocker(suv,y);
      float inside=1.-smoothstep(.46,.50,max(abs(suv.x-.5),abs(suv.y-.5)));
      float vicinity=0.;
      if(quality>.5&&dist<1200.){
        vec2 o=vec2(1.48,.67)/3072.,r=vec2(-o.y,o.x);
        shadow=shadow*.36+.16*(blocker(suv+o,y)+blocker(suv-o,y)+blocker(suv+r,y)+blocker(suv-r,y));
        vec2 a=vec2(6.6,0.)/3072.;
        vec2 q=suv+faceN.xz*7./3072.;
        vicinity=.25*(occluder(q+a,y)+occluder(q-a,y)+occluder(q+a.yx,y)+occluder(q-a.yx,y));
      }
      shadow*=inside;
      float light=max(0.,dot(n,sun))*(1.-shadow*.89);
      float sky=smoothstep(-5.,125.,y);
      float ao=(.52+.48*smoothstep(0.,28.,y))*(1.-inside*vicinity*.44);
      vec3 bounced=mix(vec3(.48,.45,.52),vec3(.71,.71,.81),sky);
      vec3 lit=bounced+vec3(1.02,.71,.34)*pow(light,.70);
      if(faceN.y>.9)lit=mix(vec3(1.08,.99,.96),vec3(.57,.57,.72),shadow);
      lit*=mix(vec3(1.),vec3(.50,.54,.73),dusk);
      vec3 rgb=albedo*vTint.rgb*lit*ao;
      float spec=pow(max(0.,dot(reflect(V,n),sun)),mix(112.,16.,data.b));
      rgb+=spec*(1.-data.b)*vec3(.82,.56,.27)*(1.-shadow)*(.86-.33*dusk);
      if(id<3.5){
        float glass=max(1.-smoothstep(.19,.42,albedo.r),1.-smoothstep(.16,.58,data.b));
        vec3 reflection=reflect(V,n);
        float glint=pow(max(0.,dot(reflection,flare)),18.);
        float fres=pow(max(0.,1.+dot(n,V)),3.);
        vec3 skyglass=mix(vec3(.53,.32,.24),vec3(.21,.45,.72),smoothstep(.05,.46,reflection.y));
        rgb+=glass*(skyglass*(.055+.42*fres+.12*sky)+glint*vec3(1.,.72,.38)*.7);
        // A fixed hash per room avoids flickering as the camera moves.
        vec2 grid=id<.5?vec2(6.,7.):id<1.5?vec2(8.,7.):id<2.5?vec2(8.,5.):vec2(8.,6.);
        float wall=floor(dot(faceN,vP)+.5);
        float room=roomHash(floor(vUV*grid)+vec2(wall,wall*.73));
        float glow=smoothstep(.88-.54*dusk,1.-.54*dusk,room);
        float lamp=data.a*(.46+.85*dusk)+glass*glow*dusk*.41*(1.-smoothstep(450.,1050.,dist));
        rgb+=vec3(1.,.616,.268)*lamp;
      }
      if(id>8.5)rgb=vTint.rgb*(1.15+.66*dusk);
      float intoSun=max(0.,dot(flare,V));
      float halo=pow(intoSun,14.);
      float haze=1.-exp(-dist*.00029-pow(dist*.00043,2.));
      vec3 air=mix(vec3(.775,.702,.718),vec3(1.,.77,.57),halo);
      air=mix(air,vec3(.965,.725,.60),smoothstep(1000.,3000.,dist));
      air*=mix(vec3(1.),vec3(.71,.64,.78),dusk);
      rgb=mix(rgb,air,mix(haze,1.,smoothstep(2220.,2850.,dist)));
      rgb+=vec3(.30,.154,.057)*pow(intoSun,57.)*smoothstep(10.,600.,dist);
      #ifdef CITY_LINEAR
        gl_FragColor=vec4(pow(max(rgb,vec3(0.)),vec3(2.2)),1.);
      #else
        gl_FragColor=vec4(rgb,1.);
      #endif
    }`
  });
  const city=new T.Group();city.name='Midtown';scene.add(city);
  function addMesh(data,indices,name){
    const g=new T.BufferGeometry(),a=new T.InterleavedBuffer(data,12);
    for(const [key,n,off] of [['position',3,0],['normal',3,3],['uv',2,6],['surface',4,8]])
      g.setAttribute(key,new T.InterleavedBufferAttribute(a,n,off));
    if(indices)g.setIndex(indices);
    const m=new T.Mesh(g,mat);m.name=name;city.add(m);return m;
  }
  const esb=addMesh(new Float32Array(assets.empire),null,'Empire State Building');
  esb.position.set(62,0,-874);
  obstacle(62,330,-874,53,44);
  let verts=[],inds=[];
  // Switch only the roof installations and architectural trim. The common
  // facade stays in place, so the skyline cannot jump during a fast swing.
  const swaps=[];
  let high=[],highI=[],low=[],lowI=[];
  function finishDetail(){
    if(!high.length)return;
    const near=addMesh(new Float32Array(high),highI,'Takdetaljer');
    const far=addMesh(new Float32Array(low),lowI,'Tak på avstånd');
    near.geometry.computeBoundingBox();
    far.visible=false;
    swaps.push({near,far,box:near.geometry.boundingBox});
    high=[];highI=[];low=[];lowI=[];
  }
  function flush(){
    if(!verts.length)return;
    addMesh(new Float32Array(verts),inds,'Kvarter');
    verts=[];inds=[];
  }
  function face(x,y,z,dx,dz,h,nx,nz,u,v,tile,tint){
    const b=verts.length/12;
    const [a,c,d]=tint;
    verts.push(x,y,z,nx,0,nz,0,0,a,c,d,tile,
               x+dx,y,z+dz,nx,0,nz,u,0,a,c,d,tile,
               x+dx,y+h,z+dz,nx,0,nz,u,v,a,c,d,tile,
               x,y+h,z,nx,0,nz,0,v,a,c,d,tile);
    inds.push(b,b+1,b+2,b,b+2,b+3);
  }
  function top(x,y,z,w,d,tile,tint){
    const b=verts.length/12,[a,c,k]=tint;
    verts.push(x,y,z,0,1,0,0,0,a,c,k,tile,x+w,y,z,0,1,0,1,0,a,c,k,tile,
      x+w,y,z-d,0,1,0,1,1,a,c,k,tile,x,y,z-d,0,1,0,0,1,a,c,k,tile);
    inds.push(b,b+1,b+2,b,b+2,b+3);
  }
  function box(x,y,z,w,h,d,id,tint,roof=8,rt=tint){
    const l=x-w*.5,b=z+d*.5;
    const span=[20,23,23,18][id]||25,rows=[7,7,5,6][id]||1;
    const u=Math.max(1,Math.round(w/span)),s=Math.max(1,Math.round(d/span));
    const v=Math.max(1,Math.round(h/(id===1?3.77:3.37)))/rows;
    face(l,y,b,w,0,h,0,1,u,v,id,tint);
    face(l+w,y,b,0,-d,h,1,0,s,v,id,tint);
    face(l+w,y,b-d,-w,0,h,0,-1,u,v,id,tint);
    face(l,y,b-d,0,d,h,-1,0,s,v,id,tint);
    top(l,y+h,b,w,d,roof,rt);
  }
  const steel=[.43,.44,.47],sand=[.8,.72,.64],dark=[.24,.23,.26];
  const colors=[[1.06,1.05,1.02],[.82,.88,.98],[1.06,.94,.87],[.78,.74,.72],[.87,.88,.9],[.67,.68,.74],[1.13,1.13,1.15]];
  const roofColor=[[.94,.97,.99],[.82,.88,.96],[1.07,1,.91],[1,1,1]];
  // A tapered cylinder or a crown made from flat steel panels.
  function drum(x,y,z,r0,r1,h,col,steps=10,id=8){
    const b=verts.length/12;
    for(let j=0;j<steps;j++){
      const a=j*6.2831853/steps,a2=(j+1)*6.2831853/steps,n=(a+a2)*.5;
      let s=Math.sin(n),c=Math.cos(n),slope=(r0-r1)/h;
      const k=b+4*j;
      for(const [t,r,v] of [[a,r0,0],[a2,r0,0],[a2,r1,h],[a,r1,h]]){
        verts.push(x+r*Math.sin(t),y+v,z+r*Math.cos(t),s,slope,c,0,0,...col,id);
      }
      inds.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  function tank(x,y,z){
    for(let j=0;j<4;j++)box(x+(j%2?1.6:-1.6),y,z+(j>1?1.6:-1.6),.2,3,.2,8,dark);
    drum(x,y+2.6,z,2.75,2.75,5.1,[.49,.34,.23]);
    for(let j=0;j<3;j++)drum(x,y+3+j*2,z,2.82,2.82,.16,dark);
    drum(x,y+7.7,z,3,.02,1.65,steel);
  }
  function chrysler(x,z){
    let h=0;
    for(const [width,t] of [[85,48],[66,96],[53,178],[45,219],[37,239]]){
      box(x,h,z,width,t-h,width*.81,0,[.93,1.02,1.16],4,sand);h=t;
      box(x,h-2,z,width+1,2.1,width*.81+1,8,sand);
    }
    for(let i=0;i<7;i++){
      const rad=20-i*2.35;
      drum(x,h,z,rad,rad-3.5,8,[.81,.83,.9],16);
      drum(x,h+.1,z,rad+.1,rad-.8,1.5,[1,.74,.47],16,9);
      drum(x,h+6.6,z,rad-2.7,rad-2.85,1.63,dark,16);
      h+=7;
    }
    drum(x,h,z,2,.22,31,steel);
    obstacle(x,240,z,51,45);
  }
  function block(i,j){
    const x=(i+.5)*124,z=(j+.5)*92;
    if(abs(x)<110&&abs(z)<174||x===62&&z===-874)return;
    if(x===-186&&z===-782){chrysler(x,z);return}
    const distance=Math.hypot(x,z*.78), near=distance<610, mid=distance<1250;
    const isTower=r()<.17&&distance>310&&distance<1750&&abs(x)>110;
    const cols=near||mid?(isTower?1:pick([2,3,3,4])):2;
    const rows=mid&&!isTower?2:1;
    const cw=96/cols,cd=72/rows;
    const variation=range(.68,1.16);
    for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){
      let px=x-48+(a+.5)*cw,pz=z-36+(b+.5)*cd,
          w=cw-range(.35,2.5),d=cd-range(.4,4);
      let h=range(22,86)*variation;
      if(r()<.14)h*=range(1.35,2.15);
      if(isTower)h=range(138,294);
      if(abs(x)<110&&abs(z)<865){
        // Keep the avenue open to the spire and the setting sun.
        h=Math.min(h,abs(pz)*range(.112,.182));
        if(px>0&&pz<0)h=Math.min(h,-pz*range(.105,.155));
      }
      if(pz<0&&px>0&&abs(px+pz*.25)<110)h=Math.min(h,abs(pz)*.145);
      if(pz<0&&abs(px+pz*.07)<65)h=Math.min(h,abs(pz)*.155);
      if(px<0&&abs(pz)<270&&abs(px)>140)h=Math.min(h,range(40,98));
      h=Math.max(14,Math.round(h/3.3)*3.3);
      const id=h<57?pick([2,2,2,0,3,3,1]):pick([0,0,1,1,3]);
      const color=pick(colors),roof=pick([4,4,5,5,6,7]),rc=pick(roofColor);
      let base=0;
      if((isTower||r()<.21&&mid)&&h>39){
        base=Math.min(h*.4,range(15,35));
        box(px,0,pz,w,base,d,id,color,roof,rc);
        obstacle(px,base,pz,w,d);
        w*=range(.65,.94);d*=range(.65,.93);
      }
      const up=isTower||mid&&h>66&&r()<.42, cap=up?h*.84:h;
      box(px,base,pz,w,cap-base,d,id,color,roof,rc);
      if(up){
        obstacle(px,cap,pz,w,d);
        w*=.84;d*=.84;
        box(px,cap,pz,w,h-cap,d,id,color,roof,rc);
      }
      obstacle(px,h,pz,w,d);
      if(isTower){
        const rib=pick([steel,sand,dark]);
        for(let side of [-1,1]) for(let l of [-1,1])
          box(px+side*(w*.5-.4),cap,pz+l*(d*.5-.4),1.4,h-cap+3,1.4,8,rib);
        box(px,h,pz,w*.55,6,d*.48,8,steel,4,rc);
        if(r()<.4)drum(px,h+6,pz,.9,.13,range(9,37),steel,6);
      }
      if(!near)continue;
      if(r()<.7)box(px,h-.93,pz,w+.51,1.03,d+.51,8,pick([sand,steel,dark]),roof,rc);
      const hvac=r()<.59,hh=hvac?range(1.5,4.2):0,skin=hvac?pick([steel,sand,dark]):steel;
      const water=r()<.21,stack=!water&&r()<.22,sh=stack?range(2,7):0;
      const u=px+w*.21,v=pz-d*.23,wx=px-w*.24,wz=pz+d*.21;
      const main=verts,mainI=inds;
      verts=low;inds=lowI;
      if(hvac)box(u,h+.03,v,w*.22,hh,d*.2,8,skin,8,sand);
      if(water)box(wx,h+1.85,wz,4.65,6,4.65,8,[.44,.32,.24],8,steel);
      else if(stack)box(px-w*.31,h,pz+d*.2,1.55,sh,1.4,8,dark);
      verts=high;inds=highI;
      if(hvac){
        box(u,h+.03,v,w*.22,hh,d*.2,8,skin,8,sand);
        box(u,h+hh+.02,v,w*.215,.19,d*.19,8,steel);
        for(const zOff of [-.045,.045]){
          const radius=Math.min(.91,w*.083,d*.036);
          drum(u,h+hh+.18,v+d*zOff,radius,radius,.16,dark,8);
          drum(u,h+hh+.34,v+d*zOff,radius,.04,.05,[.13,.14,.16],8);
        }
        box(u-w*.17,h+.14,v,w*.18,.67,.95,8,steel);
        obstacle(u,h+hh,v,w*.22,d*.2);
      }
      if(water)tank(wx,h,wz);
      else if(stack)box(px-w*.31,h,pz+d*.2,1.55,sh,1.4,8,dark);
      if((a+b+i+j)%3===0){
        const trim=id===2?dark:steel;
        for(const sign of [-1,1]){
          box(px,h+.06,pz+sign*(d*.5-.19),w,.64,.39,8,trim);
          box(px+sign*(w*.5-.19),h+.06,pz,.39,.64,d-.78,8,trim);
        }
        if(id===2&&h>17){
          const sign=b===0?-1:1;
          for(let level=4;level<h-2;level+=6.7){
            box(px,level,pz+sign*(d*.5+.43),3.12,.19,.91,8,dark);
            box(px,level+.94,pz+sign*(d*.5+.84),3.14,.11,.12,8,dark);
            for(const q of [-1,1])box(px+q*1.48,level,pz+sign*(d*.5+.84),.11,.96,.11,8,dark);
          }
        }
      }
      verts=main;inds=mainI;
    }
  }
  for(let i=-22;i<22;i+=4)for(let j=-32;j<32;j+=8){
    for(let l=i;l<i+4;l++)for(let m=j;m<j+8;m++){
      if(Math.hypot((l+.5)*124,(m+.5)*92)<2880)block(l,m);
      if(m%4===3||m%4===-1)finishDetail();
    }
    flush();
  }
  shell.image.data.set(skyline);
  shell.needsUpdate=true;
  shadowField();
  const lastSun=sunDir.value.clone();
  let previous=-5;
  function update(time,camera){
    if(camera){
      const limit=[155,300,495][quality.value]||300;
      for(const pair of swaps){
        const close=pair.box.distanceToPoint(camera.position)<limit+(pair.near.visible?46:0);
        pair.near.visible=close;pair.far.visible=!close;
      }
    }
    if(time-previous>4&&lastSun.distanceToSquared(sunDir.value)>.0016){
      lastSun.copy(sunDir.value);previous=time;
      shadowField();
    }
  }
  return {city,relief,update};
};
