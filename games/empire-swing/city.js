/* A street block can be very long and narrow. Culling only by its bounding
   sphere draws whole streets behind the camera. Also reserve the space seen
   in the planar reflections, whose lens is five degrees wider. */
window.makeDistrictCuller=function(){
  const T=THREE,parts=[],clip=new T.Frustum(),vp=new T.Matrix4();
  function add(mesh){
    const geo=mesh.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    const bounds=geo.boundingBox.clone().translate(mesh.position);
    const reflection=bounds.clone();
    reflection.min.y=.05-bounds.max.y;
    reflection.max.y=.05-bounds.min.y;
    parts.push({mesh,bounds,reflection});
    return mesh;
  }
  function update(camera){
    if(!camera?.isCamera)return;
    vp.copy(camera.projectionMatrix);
    vp.elements[0]*=.884;vp.elements[5]*=.884;
    clip.setFromProjectionMatrix(vp.multiply(camera.matrixWorldInverse));
    for(const part of parts){
      part.mesh.visible=clip.intersectsBox(part.bounds)||
        (camera.position.y<810&&clip.intersectsBox(part.reflection));
    }
  }
  return {add,update};
};
/* Sample the same sunset panorama as the sky shader for nearby glazing. */
window.districtGlass=`
  uniform vec3 sunset;
  uniform sampler2D clouds;
  vec3 reflectedSky(vec3 ray,float dim){
    float a=atan(ray.x,-ray.z)-atan(sunset.x,-sunset.z);
    vec2 uv=vec2(fract(.593+.15915494*a),.5265+.31831*(asin(clamp(ray.y,-.999,.999))-asin(sunset.y)));
    vec3 sky=textureLod(clouds,uv,2.4).rgb;
    vec3 street=mix(vec3(.115,.13,.175),vec3(.69,.48,.35),smoothstep(-.4,.09,ray.y));
    return mix(street,sky,smoothstep(.02,.23,ray.y))*(1.-vec3(.41,.44,.28)*dim);
  }
`;
/* Midtown, looking south. Geometry is in metres. One interleaved layout is
   shared by the Blender landmark, the district batches and roof details. */
window.makeCity = function(scene,assets,fx) {
  'use strict';
  const linearOutput=!!fx;
  fx=fx||{};
  const T=THREE;
  const culler=makeDistrictCuller();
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
  const row=new Float32Array(N);
  let slope=0,step=0;
  function shadowField(start=0,end=N){
    const source=shell.image.data;
    if(!start){
      const light=sunDir.value, span=Math.max(.15,-light.z);
      slope=light.y/span;step=Math.max(0,Math.min(1,light.x/span));
      row.fill(0);
    }
    for(let i=start;i<end;i++){
      const shift=Math.round((i+1)*step)-Math.round(i*step);
      for(let j=0;j<N-1;j++){
        const k=i*N+j;
        const h=row[j]=Math.max(source[k],row[j+shift]-slope);
        skyline[k]=Math.round(h);
      }
    }
    if(end===N)relief.needsUpdate=true;
  }
  const mat=new T.ShaderMaterial({
    defines:linearOutput?{CITY_LINEAR:1}:{},
    uniforms:{walls:{value:assets.walls},roofs:{value:assets.roofs},sunMap:{value:relief},
      wallDetail:{value:materialAtlas(assets.walls,true)},roofDetail:{value:materialAtlas(assets.roofs,false)},
      buildings:{value:shell},sunDir,dusk:fx.dusk||{value:.18},quality,
      clouds:{value:assets.sky},sunset:fx.lightDir||sunDir,clock:fx.time||{value:0}},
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
    ${districtGlass}
    uniform float dusk,quality,clock;
    uniform vec3 sunDir;
    varying vec3 vP,vN;
    varying vec2 vUV;
    varying vec4 vTint;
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
      vec3 n=normalize(vN),sun=normalize(sunDir),flare=sunset;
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
      if(quality>.5&&dist<880.){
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
        vec3 reflection=reflect(V,normalize(mix(faceN,n,.16)));
        float glint=pow(max(0.,dot(reflection,flare)),18.);
        float fres=pow(clamp(1.+dot(faceN,V),0.,1.),3.);
        vec3 skyglass=mix(vec3(.53,.32,.24),vec3(.21,.45,.72),smoothstep(.05,.46,reflection.y));
        if(quality>.5&&dist<620.&&glass>.04){
          float pane=roomHash(floor(vUV*vec2(8.,7.))+floor(faceN.xz*vP.xz));
          reflection.x+=.028*(pane-.5);
          vec3 scene=reflectedSky(reflection,dusk);
          skyglass=mix(scene,skyglass,smoothstep(380.,620.,dist));
        }
        rgb+=glass*(skyglass*(.125+.41*fres+.14*sky)+glint*vec3(1.,.72,.38)*.73);
        // A fixed hash per room avoids flickering as the camera moves.
        vec2 grid=id<.5?vec2(6.,7.):id<1.5?vec2(8.,7.):id<2.5?vec2(6.,5.):vec2(8.,6.);
        float wall=floor(dot(faceN,vP)+.5);
        float room=roomHash(floor(vUV*grid)+vec2(wall,wall*.73));
        float glow=smoothstep(.88-.54*dusk,1.-.54*dusk,room);
        // The tall buildings' structural fins retain a shaded reveal.
        float paneX=fract(vUV.x*grid.x);
        float nearPane=1.-smoothstep(.07,.38,fwidth(vUV.x*grid.x));
        float recess=1.-smoothstep(.05,.21,min(paneX,1.-paneX));
        if(id<1.5)rgb*=1.-nearPane*recess*.24;
        float lamp=data.a*(.46+.85*dusk)+glass*glow*dusk*.41*(1.-smoothstep(450.,1050.,dist));
        rgb+=vec3(1.,.616,.268)*lamp;
      }
      if(id==9.)rgb=vTint.rgb*(1.15+.66*dusk);
      if(id==10.){
        // A warm shop interior sits behind the dark window. Light strips
        // stay in building space while the reflected street moves.
        vec3 ray=reflect(V,faceN);
        float rake=1.-abs(dot(V,faceN));
        float strip=1.-smoothstep(.06,.17,abs(y-3.07));
        float panel=fract(vP.z*.465);
        float frame=1.-smoothstep(.013,.06,min(panel,1.-panel));
        vec3 base=vec3(.09,.125,.17)+vec3(1.,.68,.37)*(.05+.22*dusk+strip*.48);
        rgb=mix(base,reflectedSky(ray,dusk),.28+.5*rake*rake)*(1.-.72*frame);
      }
      if(abs(vP.x-62.)<50.&&abs(vP.z+874.)<37.){
        float crown=smoothstep(248.,327.,y);
        rgb+=vec3(1.,.64,.3)*crown*(.1+.36*dusk);
        if(y>441.)rgb+=vec3(1.,.14,.055)*(.28+.26*cos(clock*2.35));
      }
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
  culler.add(esb);
  obstacle(62,330,-874,53,44);
  let verts=[],inds=[];
  // Switch only the roof installations and architectural trim. The common
  // facade stays in place, so the skyline cannot jump during a fast swing.
  const swaps=[];
  let high=[],highI=[],low=[],lowI=[];
  function finishDetail(){
    if(!high.length)return;
    const near=culler.add(addMesh(new Float32Array(high),highI,'Takdetaljer'));
    const far=culler.add(addMesh(new Float32Array(low),lowI,'Tak på avstånd'));
    far.visible=false;
    swaps.push({near,far,box:near.geometry.boundingBox,close:false});
    high=[];highI=[];low=[];lowI=[];
  }
  function flush(){
    if(!verts.length)return;
    culler.add(addMesh(new Float32Array(verts),inds,'Kvarter'));
    verts=[];inds=[];
  }
  function face(x,y,z,dx,dz,h,nx,nz,u,v,tile,tint){
    // Both the swing and drone stay over the avenue. Drop façades facing
    // away from every possible camera position, including the mirror pass.
    if(x*nx+z*nz>abs(nx)*14+abs(nz)*710)return;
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
    drum(x,y+2.6,z,2.75,2.75,5.1,[.49,.34,.23],14);
    for(let j=0;j<3;j++)drum(x,y+3+j*2,z,2.82,2.82,.16,dark,14);
    drum(x,y+7.7,z,3,.02,1.65,steel,14);
  }
  function storefront(x,z,sign,d,tint){
    const r=d*.5;
    box(x+sign*.2,.04,z,.53,.44,d,8,dark);
    face(x+sign*.23,.47,z+sign*r,0,-sign*d,3.06,sign,0,1,1,10,dark);
    const bays=Math.ceil(d/5.4);
    for(let j=0;j<=bays;j++)box(x+sign*.21,0,z-r+d*j/bays,.57,3.54,.41,8,tint);
    box(x+sign*.3,3.48,z,.76,.61,d+.24,8,tint);
    box(x+sign*.47,4.08,z,1.07,.15,d+.31,8,dark);
    box(x+sign*1.1,3.35,z,2.41,.2,6.17,8,steel);
    box(x+sign*2.28,3.28,z,.15,.12,6.15,9,[.89,.61,.29]);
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
      if(Math.abs(px)-w*.5<19&&Math.abs(pz)<720){
        const sign=-Math.sign(px);
        storefront(px+sign*w*.5,pz,sign,d,id===2?dark:sand);
      }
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
  // Illuminated vertical fins on the observation deck taper into its mast.
  for(const s of [-1,1]){
    for(let i=-4;i<=4;i++){
      const step=1-Math.abs(i)*.19;
      box(62+i*4.25,313,-874+15.79*s,.64,7.65,.72,8,sand);
      box(62+i*4.25,315,-874+16.2*s,.29,5.62,.21,9,[.84,.49,.20]);
      box(62+i*1.9,325,-874+9.84*s,.42,8+step*4,.51,8,steel);
    }
    for(let i=-2;i<=2;i++){
      box(62+21.29*s,313,-874+i*4.82,.68,7.67,.67,8,sand);
    }
  }
  flush();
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
  let previous=-5,nextRow=N;
  function update(time,camera){
    if(camera){
      culler.update(camera);
      const limit=[155,300,465][quality.value]||300;
      for(const pair of swaps){
        const close=pair.close=pair.box.distanceToPoint(camera.position)<limit+(pair.close?46:0);
        if(close)pair.far.visible=false;else pair.near.visible=false;
      }
    }
    if(time-previous>4&&lastSun.distanceToSquared(sunDir.value)>.0016){
      lastSun.copy(sunDir.value);previous=time;
      nextRow=0;
    }
    // Amortize shadow projection over 24 frames, upload only a full field.
    if(nextRow<N){
      shadowField(nextRow,nextRow+64);
      nextRow+=64;
    }
  }
  return {city,relief,update};
};
