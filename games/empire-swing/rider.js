/* Rider and rig. The eye is the origin. All lengths are in metres.
   The small first-person scene is rendered after clearing the world depth. */
window.makeRider = function makeRider(scene,fx,person,assets) {
  'use strict';
  // Optional arguments retain the original one- and two-argument entry points.
  person=person||'leo';assets=assets||{};
  const mila=person==='mila';
  scene.userData.character=person;
  const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const pi=Math.PI, tau=2*pi, {cos,sin,abs,pow,exp,max,min,sqrt}=Math;
  const lerp=(a,b,t)=>a+(b-a)*t, sat=x=>min(1,max(0,x)), smooth=x=>(x=sat(x), x*x*(3-2*x));
  // Sample small fabric swatches from the chosen portrait, once, in sRGB.
  // Never project the whole image onto the body. Stitches and fibre detail stay
  // attached to the actual mesh as the knees and sleeves move.
  const swatches=(()=>{
    try {
      const source=assets.portrait?.image??assets.portrait;
      if(!source?.width)return null;
      const canvas=document.createElement('canvas');
      canvas.width=256;canvas.height=384;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(source,0,0,256,384);
      const sample=(x,y,w,h)=>{
        const data=ctx.getImageData(x,y,w,h).data;
        const rgb=[0,0,0],count=w*h;
        for(let i=0;i<4*count;i+=4)for(let k=0;k<3;k++)rgb[k]+=data[i+k]/count;
        return {data,rgb,w,h};
      };
      return {jeans:sample(95,203,19,45),tee:sample(118,84,20,22),
        shell:sample(86,83,10,19),shoe:sample(85,351,14,7),
        skin:sample(74,139,8,19)};
    } catch {return null}
  })();
  function dyed(hex,key,weight=.45){
    if(!swatches)return hex;
    const c=new T.Color(hex),p=swatches[key].rgb;
    const ref=new T.Color().setRGB(p[0]/255,p[1]/255,p[2]/255,T.SRGBColorSpace);
    for(const k of ['r','g','b'])ref[k]=min(c[k]*1.45,max(c[k]*.56,ref[k]));
    return c.lerp(ref,weight);
  }
  let seed=873234;
  function rand(){ seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296 }
  const group=(parent,x=0,y=0,z=0)=>{
    let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  const mk=(o,geo,mat,x=0,y=0,z=0)=>{
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);o.add(m);return m;
  };
  const phong=(color,shine=15,spec=0x202020,params={})=>
    new T.MeshPhongMaterial({color,specular:spec,shininess:shine,...params});
  const ball=(o,mat,p,s,r=16)=>{
    let m=mk(o,new T.SphereGeometry(1,r,Math.max(7,r*.65|0)),mat,...p);
    m.scale.set(...s);return m;
  };
  const tube=(o,mat,pts,rad=.002,sides=7,n=12,loop=false)=>{
    const path=new T.CatmullRomCurve3(pts.map(p=>V(...p)),loop);
    return mk(o,new T.TubeGeometry(path,n,rad,sides,loop),mat);
  };
  function meshGrid(nu,nv,func) {
    // Surface coordinates must follow the outward normal. The seam duplicates the UV.
    let p=[],u=[],c=[],ix=[];
    for(let i=0;i<=nv;i++)for(let j=0;j<=nu;j++){
      const a=i*(nu+1)+j, b=a+nu+1;
      const [x,y,z,shade=1]=func(j/nu,i/nv,j,i);
      p.push(x,y,z);u.push(j/nu,i/nv);
      if(typeof shade==='number')c.push(shade,shade,shade);else c.push(...shade);
      if(j<nu && i<nv)ix.push(a,a+1,b,a+1,b+1,b);
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(ix);
    for(const [name,arr,k] of [['position',p,3],['uv',u,2],['color',c,3]])
      geo.setAttribute(name,new T.Float32BufferAttribute(arr,k));
    geo.computeVertexNormals();
    const N=geo.attributes.normal;
    for(let i=0;i<=nv;i++) {
      const a=i*(nu+1), b=a+nu;
      const m=V().fromBufferAttribute(N,a).add(V().fromBufferAttribute(N,b)).normalize();
      N.setXYZ(a,m.x,m.y,m.z);N.setXYZ(b,m.x,m.y,m.z);
    }
    return geo;
  }
  // Loft an elliptical surface along y, using a monotone sequence of horizontal slices.
  function loft(o,mat,rows,sides=24,shape=null) {
    return mk(o,meshGrid(sides,rows.length-1,(u,v,j,i)=>{
      const [y,rx,rz,z=0,x=0,shade=1]=rows[i], a=tau*u;
      return shape?shape(a,y,rx,rz,z,x,shade):[x+rx*sin(a),y,z+rz*cos(a),shade];
    }),mat);
  }
  function lookup(rows,t) {
    let i=1;
    while(i<rows.length-1 && rows[i][0]<t)i++;
    const a=rows[i-1],b=rows[i],s=sat((t-a[0])/(b[0]-a[0]));
    return a.slice(1).map((v,j)=>lerp(v,b[j+1],s));
  }
  // Combine all rigid parts that share a material, including the chain links.
  function bake(o) {
    o.updateMatrixWorld(true);
    const inverse=o.matrixWorld.clone().invert(), sets=new Map();
    o.traverse(m=>{
      if(!m.isMesh)return;
      // Small rigid details use a common finish and their own baked albedo.
      const source=m.material, mat=finishes.get(source)||source;
      const tint=mat===source?null:source.color;
      if(!sets.has(mat))sets.set(mat,{p:[],n:[],uv:[],c:[],ix:[]});
      const {p,n,uv,c,ix}=sets.get(mat), offset=p.length/3, geo=m.geometry;
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
      const a=geo.attributes;
      for(let i=0;i<a.position.count;i++) {
        p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
        n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
        uv.push(a.uv?.getX(i)||0,a.uv?.getY(i)||0);
        if(mat.vertexColors) {
          const red=a.color?.getX(i)??1,green=a.color?.getY(i)??1,blue=a.color?.getZ(i)??1;
          if(tint)c.push(red*tint.r,green*tint.g,blue*tint.b);
          else c.push(red,green,blue);
        }
      }
      if(geo.index)for(let k of geo.index.array)ix.push(k+offset);
      else for(let j=0;j<a.position.count;j++)ix.push(j+offset);
      geo.dispose();
    });
    o.clear();
    for(const [mat,data] of sets) {
      let geo=new T.BufferGeometry();geo.setIndex(data.ix);
      for(const [key,name,count] of [['p','position',3],['n','normal',3],['uv','uv',2],['c','color',3]]) {
        if(data[key].length)geo.setAttribute(name,new T.Float32BufferAttribute(data[key],count));
      }
      mk(o,geo,mat);
    }
  }
  function canvasTex(w,h,draw) {
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');draw(c,w,h);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.wrapS=map.wrapT=T.RepeatWrapping;
    return map;
  }
  // The metallic links reflect this analytic sky, silhouette and thin warm rim.
  function reflection() {
    const faces=[],v=V();
    const resolution=96;
    for(let i=0;i<6;i++) {
      const f=document.createElement('canvas');f.width=f.height=resolution;
      const ctx=f.getContext('2d'), pix=ctx.createImageData(resolution,resolution);
      for(let y=0;y<resolution;y++)for(let x=0;x<resolution;x++) {
        const a=2*x/resolution-1,b=2*y/resolution-1;
        if(i===0)v.set(1,-b,-a);else if(i===1)v.set(-1,-b,a);else if(i===2)v.set(a,1,b);else if(i===3)v.set(a,-1,-b);else if(i===4)v.set(a,-b,1);else v.set(-a,-b,-1);v.normalize();
        const az=Math.atan2(v.z,v.x), k=4*(y*resolution+x);
        let h=.15+.11*sin(13*az)+.07*sin(29*az)+.08*cos(4*az),rgb;
        if(v.y>h) {
          const t=pow(v.y,.65);
          rgb=[277-170*t,222-95*t,168+1*t];
        } else if(v.y>-.11) {
          let t=36+18*sin(164*az)+22*sin(29*az)+30*cos(11*az);
          rgb=[t+10,t+9,t+13];
        } else {
          const t=49+56*cos(v.y*14)+29*sin(v.y*21+az*3);
          rgb=[t+17,t+6,t+13];
        }
        let edge=pow(max(0, -.77*v.x+.58*v.y-.25*v.z),11)*220;
        const shine=pow(abs(cos(3*az+sin(v.y*2))),20)*185;
        for(let l=0;l<3;l++)pix.data[k+l]=rgb[l]+edge*(1-l*.22)+shine;
        pix.data[k+3]=255;
      }
      ctx.putImageData(pix,0,0);faces.push(f);
    }
    const tex=new T.CubeTexture(faces);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
    return tex;
  }
  // Tangent-space normal maps from finite differences of periodic height fields.
  // Non-colour packed data: R specular strength, G roughness, B cavity depth.
  function surface(kind,w,h,rx,ry) {
    const normal=new Uint8Array(4*w*h), finish=new Uint8Array(4*w*h), z=new Float32Array(w*h);
    let state=56497;
    const random=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x, k=i*4, u=x/w*tau,v=y/h*tau,n=random()-.5;
      let height,rough;
      if(kind==='denim') {
        // Indigo twill raised in a three-over-one diagonal pattern.
        const yarn=.5+.5*cos(u*16+v*32+.32*sin(u*4)+.47*sin(v*4));
        const lint=.5+.5*sin(u*31-v*48)*sin(3*v+u*5);
        height=.52*yarn+.18*lint+n*.21+.21*sin(v*6+.52*cos(u*2));
        rough=.92-.14*yarn+n*.09;
      } else if(kind==='alloy') {
        const brush=sin(u*23+.21*cos(v*3))*.22+cos(u*11+sin(v))* .31;
        const scratch=pow(max(0,cos(v*9+1.5*sin(u*2))),26)*pow(max(0,cos(u*3)),4);
        height=.32*brush+.12*n-.36*scratch;
        rough=.26+.10*brush+.12*n+.27*scratch;
      } else {
        const pore=n*n*2.7;
        height=.07*sin(8*u+.7*sin(v*3))+.09*sin(v*9+cos(u*5))-.31*pore;
        rough=.61+.17*pore;
      }
      z[i]=height;
      finish[k]=255*sat(1.09-.52*rough);
      finish[k+1]=255*sat(rough);
      finish[k+2]=255*sat(.89+.26*height);
      finish[k+3]=255;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x,k=i*4;
      const dx=z[y*w+(x+w-1)%w]-z[y*w+(x+1)%w];
      const dy=z[((y+h-1)%h)*w+x]-z[((y+1)%h)*w+x];
      const l=127.5/sqrt(1+dx*dx+dy*dy);
      normal[k]=128+dx*l;normal[k+1]=128+dy*l;normal[k+2]=128+l;normal[k+3]=255;
    }
    const texture=data=>{
      const tex=new T.DataTexture(data,w,h,T.RGBAFormat);
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.repeat.set(rx,ry);tex.generateMipmaps=true;
      tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
      tex.needsUpdate=true;
      return tex;
    };
    return {normal:texture(normal),finish:texture(finish)};
  }
  const sky=reflection(), alloy=surface('alloy',64,128,1,1);
  const weave=surface('denim',128,256,3,3),pores=surface('skin',64,64,3,3);
  const sunset=fx?.dusk??{value:.12}, grip={value:.664};
  // Roughness changes the exponent and strength of the reflected highlight.
  const chrome=phong(0x575258,88,0xffefd8,{
    envMap:sky,reflectivity:.92,combine:T.MixOperation,vertexColors:true,
    normalMap:alloy.normal,normalScale:new T.Vector2(.27,.27),specularMap:alloy.finish
  });
  chrome.onBeforeCompile=shader=>{
    shader.uniforms.uDusk=sunset;shader.uniforms.uGrip=grip;
    shader.vertexShader='varying float vHeight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vHeight = position.y;');
    shader.fragmentShader='varying float vHeight; uniform float uDusk, uGrip;\n'+shader.fragmentShader
      .replace('#include <lights_phong_fragment>',`
        #include <lights_phong_fragment>
        float r=max(.13,texelSpecular.g);
        material.specularShininess=clamp(2.0/(r*r*r*r)-2.0,12.0,240.0);
      `)
      .replace('#include <envmap_fragment>',`
        #include <envmap_fragment>
        float gripAO=smoothstep(.033,.092,abs(vHeight-uGrip));
        outgoingLight*=mix(.5,1.0,gripAO)*mix(vec3(1.),vec3(.86,.61,.52),uDusk);
        outgoingLight*=mix(vec3(.32),vec3(1.),vColor.rgb);
      `);
  };
  const steel=phong(0x46464a,60,0xe5e4d8,{envMap:sky,reflectivity:.46,combine:T.MixOperation});
  const bench=phong(0x27212a,23,0x535363);
  const skin=phong(dyed(mila?0xb56b4a:0xc5875f,'skin',.28),28,0x38231b,{vertexColors:true,
    normalMap:pores.normal,normalScale:new T.Vector2(.27,.27),specularMap:pores.finish});
  skin.onBeforeCompile=shader=>{
    shader.uniforms.uDusk=sunset;
    shader.fragmentShader='uniform float uDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Surface-attached pores and a warm, shallow scattering rim on fingertips.
      float edge=1.0-max(0.0,dot(normal,normalize(vViewPosition)));
      float back=max(0.0,dot(-normal,directionalLights[0].direction));
      vec3 scatter=vec3(.23,.092,.048)*pow(max(0.,dot(normal,normalize(vViewPosition))),2.);
      outgoingLight*=.865+.16*texelSpecular.b;
      outgoingLight+=scatter*diffuseColor.rgb*(.43+.4*back);
      outgoingLight+=diffuseColor.rgb*vec3(.37,.13,.07)*edge*edge*(.22+back)*(1.-.4*uDusk);
      #include <opaque_fragment>
    `);
  };
  const nail=phong(mila?0xd69482:0xd39073,35,0x583a33);
  const cuticle=phong(mila?0x8d493a:0xb56750,18,0x322429);
  const red=phong(dyed(mila?0xf9eed7:0xad1523,'shoe',.39),14,0x26121a,{vertexColors:true,
    normalMap:weave.normal,normalScale:new T.Vector2(.29,.29)});
  const darkRed=phong(mila?0xd4c4ae:0x7d1422,12,0x25111b);
  const rubber=phong(0xe4ddca,28,0x343233,{vertexColors:true});
  const cord=phong(0xfff1de,12,0x232327);
  const trim=phong(mila?0x0b585a:0x211c28,16);
  const slate=phong(0x121921,32,0x333e47);
  const brass=phong(0xc4bda8,68,0xe2ded0,{envMap:sky,reflectivity:.34,combine:T.MixOperation});
  const nylon=phong(dyed(0x23575e,'shell',.52),23,0x323d40,{vertexColors:true,normalMap:weave.normal,normalScale:new T.Vector2(.21,.21)});
  const ribbed=phong(0x103538,11,0x222e30,{vertexColors:true});
  const mint=phong(0x46b1a3,24,0x273337);
  const softDetail=phong(0xffffff,19,0x292831,{vertexColors:true});
  const polish=phong(0xffffff,65,0xe5e4d8,{vertexColors:true,envMap:sky,reflectivity:.41,combine:T.MixOperation});
  const finishes=new Map([[steel,polish],[brass,polish],
    ...[nail,cuticle,darkRed,rubber,cord,trim,slate,mint].map(m=>[m,softDetail])]);
  const rig=group(scene), torso=group(rig), seat=group(rig);
  const sun=new T.DirectionalLight(0xffc48a,3.8);
  const skyLight=new T.HemisphereLight(0xfff1de,0x897fb2,2.2);
  const cool=new T.DirectionalLight(0xb8cdef,1.3);
  cool.position.set(-2,.65,1.8);
  scene.add(sun,cool,skyLight);
  // Serial links made from a stadium-shaped wire cross section.
  function links(parent) {
    const linkR=.0118, straight=.0166, wire=.00355;
    const pitch=2*(linkR+straight)-wire*2.03;
    const linkCount=33;
    const g=meshGrid(7,18,(u,t)=>{
      const a=tau*u;
      let d=(tau*linkR+4*straight)*t,cx,cy,angle;
      if(d<pi*linkR){ angle=d/linkR;cx=cos(angle)*linkR;cy=straight+sin(angle)*linkR; }
      else if(d<pi*linkR+2*straight){ angle=pi;cx=-linkR;cy=straight-(d-pi*linkR); }
      else if(d<tau*linkR+2*straight){ angle=pi+(d-2*straight-pi*linkR)/linkR;cx=cos(angle)*linkR;cy=-straight+sin(angle)*linkR; }
      else { angle=tau;cx=linkR;cy=-straight+(d-2*straight-tau*linkR); }
      const crown=smooth((abs(cy)-straight)/linkR);
      const ao=1-.61*crown*pow(max(0,-cos(a)),2);
      const bead=wire*(1+.085*exp(-pow((t-.856)/.019,2)));
      return [cx+bead*cos(a)*cos(angle),cy+bead*cos(a)*sin(angle),-bead*sin(a),ao];
    });
    for(let i=0;i<linkCount;i++){
      const link=mk(parent,g.clone(),chrome,0,.033+i*pitch,0);
      link.rotation.y=-.065+sin(i*.22)*.105+(i%2)*pi/2;
    }
    g.dispose();
    const ring=mk(parent,new T.TorusGeometry(.012,.0048,9,20),steel,0,.004,0);
    ring.rotation.y=1.6;
    mk(parent,new T.CylinderGeometry(.019,.022,.008,20),steel,0,.001,0);
    bake(parent);
  }
  // Palm loft from wrist to knuckles, then continuous variable-radius finger sweeps.
  function hand(parent,side) {
    const rows=[
      [-.046,.006,.003,.036,.004,.45],[-.045,.019,.012,.036,.004,.58],
      [-.041,.029,.016,.034,.002,.68],[-.031,.035,.021,.036,0,.82],
      [-.015,.043,.023,.039,.001,.92],[.001,.042,.024,.041,.002,1],
      [.016,.041,.023,.039,.003,1],[.028,.036,.019,.036,.001,.97],
      [.037,.027,.014,.032,0,.91],[.042,.016,.009,.027,-.004,.86],
      [.044,.002,.002,.027,-.005,.84]
    ];
    loft(parent,skin,rows.map(([y,xr,zr,x,z,c])=>[y,xr,zr,z,x,c]),24,(a,y,rx,rz,z,x,c)=>{
      let px=x+rx*sin(a), pz=z+rz*cos(a);
      const ao=.38+.62*smooth((px-.006)/.046);
      const crease=exp(-pow((y-.009-.13*px)/.011,2));
      const pad=exp(-pow((px-.044)/.025,2)-pow((y+.012)/.023,2));
      const shade=c*ao*(1-.28*crease+.10*pad);
      return [px,y,pz+.003*pad*max(0,cos(a)),[shade,shade*(1-.075*pad),shade*(1-.10*pad)]];
    });
    const sweep=(pts,radii,flatten=1,fn=null,n=21)=>{
      const path=new T.CatmullRomCurve3(pts.map(p=>V(...p))),centres=path.getPoints(n);
      let axis=V(0,1,0), normals=[],binormals=[];
      for(let i=0;i<=n;i++) {
        let d=path.getTangent(i/n), b=V().crossVectors(d,axis).normalize();
        axis=V().crossVectors(b,d).normalize();
        normals.push(axis);binormals.push(b);
      }
      mk(parent,meshGrid(n>40?22:14,n,(u,t,j,i)=>{
        const a=u*tau,[r,col]=lookup(radii,t),p=centres[i].clone();
        p.addScaledVector(normals[i],r*cos(a)*flatten);
        p.addScaledVector(binormals[i],r*sin(a));
        const s=fn?fn(p,t,a,col):col;
        return [...p.toArray(),s];
      }),skin);
    };
    const arm=[[.042,0,0],[.086,-.013,.008],[.129,-.046,.044],[.173,-.092,.118],
      [.24,-.141,.249],[.288,-.212,.394],[.294,-.371,.665],[.32,-.51,1.1]];
    const armR=[[0,.017,.9],[.045,.033,.96],[.09,.03,.94],[.155,.034,.94],[.30,.046,.98],
      [.43,.051,1],[.56,.048,1],[.65,.057,.96],[.85,.059,.92],[1,.055,.9]];
    sweep(arm,armR,1.08,(p,t,a,s)=>{
      const volume=sin(t*pi),ridge=cos(a*3+1.35*sin(t*4.2)),flex=sin(t*8-.83);
      const tendon=pow(max(0,cos(a*3+.06*sin(t*34))),6)*exp(-pow((t-.162)/.124,2));
      const hollow=exp(-pow((t-.595)/.066,2));
      p.y+=.0019*tendon+.0044*ridge*volume*flex;
      p.z+=.0038*volume*cos(a*2+2*t)*flex;
      const light=s*(.87+.081*ridge+.09*cos(4*a+t*7)+.029*cos(a*8-t*13)+.069*tendon
        -.21*exp(-pow((t-.072)/.011,2))-.09*exp(-pow((t-.11)/.008,2))-.12*hollow
        -(side<0?.31*exp(-pow((t-.124)/.039,2)):0));
      return [light*(1+.051*hollow),light*(1+.018*tendon),light*(1+.044*tendon)];
    },56);
    const armPath=new T.CatmullRomCurve3(arm.map(p=>V(...p)));
    function basis(t){
      const X=armPath.getTangent(t),Z=V().crossVectors(X,V(0,1,0)).normalize();
      const Y=V().crossVectors(Z,X).normalize();
      return {p:armPath.getPoint(t),X,Y,Z};
    }
    function band(t0,t1,mat,steps,radius) {
      const axes=Array.from({length:steps+1},(_,i)=>basis(lerp(t0,t1,i/steps)));
      mk(parent,meshGrid(32,steps,(u,t,j,i)=>{
        const a=tau*u, {p,Y,Z}=axes[i], [r,c=1]=radius(t,a,lerp(t0,t1,t));
        const loc=p.clone().addScaledVector(Y,1.08*r*cos(a)).addScaledVector(Z,r*sin(a));
        return [...loc.toArray(),c];
      }),mat);
    }
    if(mila) {
      // Gathered bomber sleeves, open ribbed cuffs and a doubled hem.
      band(.26,.835,nylon,46,(t,a,s)=>{
        const wave=sin(51*t+sin(3*a+11*t)*1.6+sin(2*a)+1.4*sin(t*12));
        const v=sin(24*t+sin(4*a)),seam=exp(-pow(sin(a+.4+.6*t)*12,2));
        const r=lookup(armR,s)[0]+.01+.011*smooth(t*12)+.0038*wave+.0025*v+.0014*seam;
        return [r,.84+.142*wave+.066*v+.058*sin(8*a+t*6)-.164*seam-.119*max(0,-v)**4];
      });
      band(.201,.285,ribbed,14,(t,a,s)=>[lookup(armR,s)[0]+.004+.005*smooth(t)+.002*pow(sin(pi*t),2)
        +.0012*cos(16*a),.81+.11*cos(16*a)+.08*cos(4*pi*t)]);
      band(.199,.209,nylon,4,(t,a,s)=>[lookup(armR,s)[0]+.0058+.001*sin(t*pi),.89]);
      band(.252,.257,nylon,3,(t,a,s)=>[lookup(armR,s)[0]+.0105,.9]);
    }
    if(side<0) {
      const anchor=basis(.121),wrist=group(parent);
      wrist.position.copy(anchor.p);
      wrist.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(anchor.X,anchor.Y,anchor.Z));
      if(mila) {
        // Paired sterling bangle and twisted cable with a small polished charm.
        for(let i=0;i<2;i++){
          const loop=mk(wrist,new T.TorusGeometry(.0357,.00165,7,36),steel,-.002+i*.009,0,0);
          loop.rotation.y=pi/2;loop.scale.y=1.07;
        }
        for(const phase of [0,pi]){
          const p=[];
          for(let j=0;j<68;j++){
            const a=j*tau/68,r=.0369+.00095*cos(a*13+phase);
            p.push([-.009+.0013*sin(a*13+phase),r*1.07*cos(a),r*sin(a)]);
          }
          tube(wrist,brass,p,.00095,5,68,true);
        }
        ball(wrist,brass,[.001,.005,.038],[.005,.006,.003]);
        ball(wrist,mint,[.001,.005,.04],[.003,.0035,.0014]);
      } else {
        // Lapped silicone strap with an inset glass dial and polished steel markers.
        band(.092,.15,slate,6,(t,a,s)=>[lookup(armR,s)[0]+.0035+.001*sin(t*pi),1]);
        const dial=group(wrist,0,.005,.035);
        dial.rotation.x=-.19;
        const disc=(r,z,h,m)=>{
          const c=mk(dial,new T.CylinderGeometry(r,r,h,32),m,0,0,z);
          c.rotation.x=pi/2;return c;
        };
        disc(.0225,0,.008,slate);disc(.020,.0042,.002,steel);disc(.018,.0057,.0019,slate);
        mk(dial,new T.TorusGeometry(.0182,.0014,6,36),slate,0,0,.006);
        for(let i=0;i<12;i++){
          const a=i*pi/6;
          const tick=mk(dial,new T.BoxGeometry(.0011,i%3?.002:.0039,.0006),i===0?red:brass,.0143*sin(a),.0143*cos(a),.0072);
          tick.rotation.z=-a;
        }
        for(const [a,r,m] of [[-.94,.008,cord],[.86,.012,cord],[2.25,.014,red]]){
          const bar=mk(dial,new T.BoxGeometry(m===red?.00085:.0015,r,.0005),m,.5*r*sin(a),.5*r*cos(a),.0078);
          bar.rotation.z=-a;
        }
        ball(dial,steel,[0,0,.008],[.0016,.0016,.0007],8);
        const crown=mk(dial,new T.CylinderGeometry(.0034,.0034,.004,12),steel,.022,0,0);crown.rotation.z=pi/2;
      }
    }
    const digit=(i,y,size)=>{
      const y0=y+.003;
      const tipY=y+.004-i*.002;
      sweep([[.042,y*.61,-.003],[.022,y0*.92,-.012],[.002,y0,-.022],
        [-.015,y+.002,-.018],[-.025,y-.001,-.003],
        [-.022,y-.003,.014],[-.012,tipY,.020],[-.003,tipY+.002,.021],[.003,tipY+.003,.020]],
        [[0,.004,.82],[.15,.0116,.83],[.19,.012,.87],[.31,.010,.8],[.45,.0109,.89],[.49,.0102,.75],[.52,.0105,.86],
         [.62,.0096,.88],[.67,.0099,.91],[.72,.0103,.88],[.79,.0094,.86],[.89,.0092,.93],
         [.94,.0085,.97],[.98,.0059,.9],[1,.0002,.65]].map(([t,r,s])=>[t,r*size,s]),.92,
         (p,t,a,s)=>{
            const joint=exp(-pow((t-.52)/.063,2))+.7*exp(-pow((t-.727)/.046,2));
            const crease=exp(-pow((t-.62)/.022,2))+.48*exp(-pow((t-.805)/.022,2));
            const ao=(.63+.37*sat(abs(p.z)/.028))*(1-.20*crease);
            p.x-=joint*.00095;
            const c=ao*s*(.81+.22*cos(a))*(i===1?.62:1);
            return [c*(1+.16*joint),c*(1-.06*t-.069*joint),c*(1-.04*t-.08*joint)];
         });
      const tip=[-.006,tipY+.0015,.021+.009*size];
      const under=ball(parent,cuticle,[tip[0],tip[1],tip[2]-.0008],[.0076*size,.0058*size,.0018],12);
      const n=ball(parent,nail,tip,[.0071*size,.00535*size,.00125],12);
      n.rotation.z=under.rotation.z=.16-i*.12;
      n.rotation.y=under.rotation.y=.18;
    };
    digit(0,.035,1.02);digit(1,.012,1.06);digit(2,-.011,1.00);digit(3,-.032,.86);
    sweep([[.061,.004,.004],[.044,.012,.017],[.026,.018,.026],[.008,.016,.036],
      [-.009,.013,.037],[-.025,.010,.032],[-.033,.007,.024],[-.036,.005,.021]],
      [[0,.008,.87],[.18,.018,.94],[.32,.014,.98],[.46,.0124,.99],[.53,.0124,.94],
        [.6,.0114,.92],[.74,.0117,1],[.83,.0108,1],[.93,.0093,.99],[.98,.005,.9],[1,.0001,.82]],.92);
    const n=ball(parent,nail,[-.024,.014,.0429],[.008,.0061,.0013]);
    n.rotation.set(-.32,-.4,.15);
    bake(parent);
  }
  // Canvas high top. Curved foxing, rubber cap, fabric tongue, individual eyelets and bow.
  function shoe(parent) {
    // Rounded sole profile, the toe points along local +y.
    const sole=[[-.067,.002,-.071,.0],[-.064,.024,-.071,.001],[-.055,.035,-.071,.001],
      [-.042,.042,-.071,.001],[-.024,.045,-.071,.001],[.006,.044,-.071,.001],
      [.032,.042,-.071,.002],[.066,.042,-.071,.003],[.094,.045,-.070,.004],
      [.121,.048,-.068,.003],[.15,.049,-.065,.001],[.172,.047,-.060,-.001],
      [.184,.041,-.052,-.003],[.196,.03,-.047,-.006],[.202,.017,-.043,-.008],
      [.205,.002,-.041,-.009]];
    const round=(a,y,rx,rz,z,x,c)=>[
      x+rx*Math.sign(sin(a))*pow(abs(sin(a)),.52),y,
      z+rz*Math.sign(cos(a))*pow(abs(cos(a)),.62),c];
    loft(parent,rubber,sole.map(([y,w,z,x])=>[y,w,.012,z,x,.78]),22,round);
    loft(parent,trim,sole.map(([y,w,z,x])=>[y,w+.00065,.002,z-.003,x]),22,round);
    const canvas=[
      [-.06,.02,.032,-.029,.001,.63],[-.052,.034,.047,-.013,.002,.68],
      [-.03,.042,.055,-.007,.001,.77],[-.004,.043,.055,-.006,.001,.82],
      [.025,.042,.051,-.01,.003,.75],[.043,.041,.046,-.016,.002,.95],
      [.069,.041,.042,-.018,.003,.92],[.09,.044,.038,-.023,.004,.98],
      [.117,.046,.032,-.027,.003,1],[.14,.047,.03,-.03,.002,1],
      [.153,.047,.027,-.03,.001,1],[.163,.041,.026,-.031,0,.92]];
    loft(parent,red,canvas,28,round);
    loft(parent,rubber,[
      [.147,.048,.03,-.03,.002,.82],[.15,.0488,.031,-.03,.001,.98],
      [.154,.0487,.031,-.03,.001,1],[.167,.047,.029,-.03,-.0006,1],
      [.179,.045,.0265,-.03,-.002,1],[.192,.037,.023,-.03,-.004,.96],
      [.201,.025,.017,-.03,-.006,.88],[.206,.013,.011,-.031,-.008,.78],
      [.208,.0004,.001,-.034,-.009,.75]],24,round);
    const tongueZ=y=>lookup(canvas,y)[1]+lookup(canvas,y)[2];
    const tongue=[.014,.028,.052,.082,.107,.13,.138];
    loft(parent,darkRed,tongue.map(y=>[y,.023,.005,tongueZ(y)+.001,.002]),12);
    for(const s of [-1,1]) {
      // Separate overlays form the white sneaker's suede toe guards and
      // split teal side panels, or the high-top's piped canvas quarter.
      const uppers=group(parent);
      const panel=(start,end,angle,span,mat,rise=0)=>{
        mk(uppers,meshGrid(6,12,(u,t)=>{
          const y=lerp(start,end,t), [w,d,z,x]=lookup(canvas,y);
          const a=angle(t)+span(t)*(s===1?u:1-u);
          const px=x+s*(w+.0009+rise)*pow(sin(a),.52);
          const pz=z+(d+.0012+rise)*Math.sign(cos(a))*pow(abs(cos(a)),.62);
          return [px,y,pz,.9+.1*sin(t*pi)];
        }),mat);
      };
      if(mila) {
        panel(.020,.112,t=>.58+.45*t,t=>.72-.11*t,trim);
        panel(.064,.119,t=>.49+.44*t,t=>.23,red,.001);
        panel(.102,.15,t=>.10+.47*pow(t,1.35),t=>1.2-.22*t,trim,.001);
        panel(.067,.119,t=>.50+.33*t,t=>.13,trim,.002);
      } else {
        panel(.023,.126,t=>.89+.31*t,t=>.36,darkRed);
      }
      const row=[], seam=[],top=[];
      for(let j=0;j<6;j++) {
        const y=.025+j*.0205, x=s*(.023-j*.0006)+.002;
        const z=tongueZ(y)+.002;
        const rim=mk(parent,new T.TorusGeometry(.0037,.00106,5,11),steel,x,y,z);
        rim.rotation.y=s*.15;
        row.push([x,y,z]);seam.push([x+s*.008,y,z-.005]);
        top.push([x-s*.0063,y,z+.001]);
      }
      tube(parent,rubber,seam,.00085,5,12);tube(parent,red,top,.0017,6,12);
      for(let j=0;j<5;j++) {
        const a=row[j],b=row[j+1], y=(a[1]+b[1])*.5, z=(a[2]+b[2])*.5;
        tube(parent,cord,[[a[0],a[1],a[2]],[a[0]*.78,a[1]+.001,a[2]+.006],
          [.002,y,z+.008+.0024*s],[.004-b[0]*.78,b[1]-.001,b[2]+.006],[.004-b[0],b[1],b[2]]],.00265,6,8);
      }
      tube(parent,cord,[[row[0][0],.025,row[0][2]],[.015*s,.023,.051],[0,.028,.052],
        [.016*s,.040,.056],[.041*s,.046,.044],[.033*s,.03,.044],[.004*s,.028,.056]],.0022,5,14);
      tube(parent,cord,[[0,.028,.056],[.024*s,.026,.057],[.046*s,.016,.045],[.051*s,.034,.028],
        [.057*s,.046,.015]],.00195,6,13);
    }
    // Rolled edge of the vulcanised rubber cap and a fine perimeter seam.
    tube(parent,mila?rubber:trim,[[-.047,.149,-.033],[-.045,.149,-.013],[-.029,.149,-.001],
      [.001,.148,.002],[.032,.149,-.001],[.048,.149,-.014],[.049,.149,-.03]],.00155,6,16);
    tube(parent,rubber,[[-.046,.155,-.028],[-.041,.155,-.009],[.002,.154,.002],
      [.043,.155,-.009],[.048,.155,-.028]],.00155,6,14);
    tube(parent,cord,[[-.018,.127,.005],[.003,.128,.012],[.023,.127,.005]],.0025,7,9);
    // Moulded split toe guard. Perforations follow the curved outer cap.
    for(const s of [-1,1]) {
      for(let j=0;j<3;j++){
        const y=.162+j*.008;
        const x=s*(.012+j*.0015)-.001;
        ball(parent,trim,[x,y,-.00075-.0009*j],[.0014,.00145,.00069],7);
      }
      const border=[];
      for(let j=0;j<=8;j++){
        const y=.036+j*.011,[w,d,z,x]=lookup(canvas,y),a=.65+.23*j/8;
        border.push([x+s*(w+.0008)*pow(sin(a),.52),y,z+(d+.001)*pow(cos(a),.62)]);
      }
      tube(parent,mila?darkRed:cord,border,.00078,5,13);
    }
    ball(parent,cord,[.001,.028,.053],[.006,.006,.007]);
    loft(parent,cord,[[-.041,.037,.035,.038],[.011,.036,.032,.039],[.021,.031,.034,.035]],18);
    bake(parent);
  }
  // Procedural twill: warp, weft, indigo wash, abrasion and double top stitching.
  function textile(shirt=false) {
    const tex=canvasTex(shirt?192:384,768,(ctx,w,h)=>{
      const pix=ctx.createImageData(w,h), data=pix.data;
      // Split the periodic yarn fields into warp and weft phases. Each
      // trigonometric sample is calculated once per row or column.
      const fields=shirt?[]:[
        [a=>2*sin(a*4),(y,t)=>y*1.27+sin(y*.084)*2.5,5],
        [a=>21*a,(y,t)=>sin(y*.013),3],
        [a=>2*sin(7*a),y=>y*.184,3],
        [a=>a*8,(y,t)=>4*t,3],
        [a=>a*66,(y,t)=>9*t,3],
        [a=>sin(a)*7,y=>y*.94,6],
        ...(mila?[[a=>9*a,(y,t)=>sin(t*7),5],[a=>22*a,(y,t)=>7*t,2]]:[])
      ];
      const columns=new Float32Array(w*fields.length*2),phase=new Float32Array(fields.length*2);
      const fade=new Float32Array(w),wear=new Float32Array(w);
      for(let x=0;x<w;x++){
        const a=tau*x/w;
        fade[x]=.87*pow(max(0,cos(a)),3);
        fields.forEach(([fx,fy,amp],i)=>{
          const u=fx(a),k=(fields.length*x+i)*2;
          columns[k]=amp*sin(u);columns[k+1]=amp*cos(u);
        });
      }
      for(let y=0;y<h;y++){
        const t=1-y/h, knee=exp(-pow((t-.496)/.062,2)),wash=.45+.55*pow(sin(pi*t*1.72),2);
        fields.forEach(([fx,fy],i)=>{
          const v=fy(y,t),k=i*2,f=i===5?knee:1;
          phase[k]=cos(v)*f;phase[k+1]=sin(v)*f;
        });
        if(!shirt){
          let k=0;
          for(let x=0;x<w;x++){
            let v=0;
            for(let j=0;j<phase.length;j++)v+=columns[k++]*phase[j];
            wear[x]=v;
          }
        }
        for(let x=0;x<w;x++){
          const k=4*(y*w+x), twill=(x+2*y)%5;
          let light=(rand()+rand()-1)*(shirt?13:32)+(twill<2?1:-1)*(shirt?4:9);
          let r,g,b;
          if(!shirt) {
            const faded=fade[x]*wash;
            light+=wear[x];
            if(mila) {
              r=112+74*faded;g=143+50*faded;b=168+41*faded;
            } else {
              r=30+56*faded;g=44+59*faded;b=74+64*faded;
            }
            if(swatches){
              // Keep the cool daylight albedo, sampled dye variation and wear.
              const p=swatches.jeans, ix=(x%p.w), iy=y%(2*p.h);
              const j=((iy<p.h?iy:2*p.h-1-iy)*p.w+ix)*4;
              const variation=(p.data[j]+p.data[j+1]+p.data[j+2]-p.rgb[0]-p.rgb[1]-p.rgb[2])/3;
              r=.82*r+.18*p.rgb[0];g=.82*g+.18*p.rgb[1];b=.82*b+.18*p.rgb[2];
              light+=max(-11,min(11,variation*.42));
            }
            // Streaks in the warp and horizontal compression around the knee.
            const seams=min(abs(x-w*.25),abs(x-w*.75));
            if(seams<7)light+=seams<3?-23:14;
            if((abs(seams-6)<1||abs(seams-11)<1)&& y%8<5){r+=42;g+=27;b+=5}
            if(y<36){r+=14;g+=14;b+=12}
            if(y<7||y===35||y===37)light-=27;
            if((y===13||y===18||y===14)&&x%8<5){r+=42;g+=26;b+=2}
          } else {
            const row=(y+8)%56;
            r=235;g=221;b=196;
            if(!mila&&(row<9||row===11||y<16||y===19)){r=31;g=35;b=55}
            if(y<16 && (y===5||y===11)&&x%6<4){r=194;g=177;b=144}
          }
          data[k]=r+light;data[k+1]=g+light;data[k+2]=b+light;data[k+3]=255;
        }
      }
      ctx.putImageData(pix,0,0);
    });return tex;
  }
  const denim=new T.MeshStandardMaterial({map:textile(),vertexColors:true,
    metalness:0,roughness:1,roughnessMap:weave.finish,
    normalMap:weave.normal,normalScale:new T.Vector2(.36,.36)});
  const cotton=phong(dyed(0xffffff,'tee',.12),10,0x161414,{map:textile(true),vertexColors:true,
    normalMap:weave.normal,normalScale:new T.Vector2(.13,.13)});
  // Fuzzy fibre edge and contact shadow at the shoelaces. No screen-space
  // sampling is needed, so the first person pass remains crisp through motion.
  function fibres(mat,strength,foot=false){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uFuzz={value:strength};
      shader.uniforms.uShoe={value:+foot};
      shader.vertexShader='varying vec3 vThread;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n vThread = position;');
      shader.fragmentShader='varying vec3 vThread; uniform float uFuzz,uShoe;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          float rim=edge*edge*(.45+.55*edge);
          float warmth=.5+.5*dot(normal,directionalLights[0].direction);
          vec3 fibreTint=mix(vec3(.44,.55,.72),vec3(1.,.79,.58),warmth);
          outgoingLight+=fibreTint*sqrt(max(vec3(.006),diffuseColor.rgb))*rim*uFuzz;
          if(uShoe>.5){
            vec2 q=vec2(vThread.x-.002,vThread.y-.079);
            float area=(1.-smoothstep(.016,.038,abs(q.x)))*(1.-smoothstep(.05,.074,abs(q.y)));
            float lace=abs(fract(q.y/.0205+q.x*22.)-.5);
            outgoingLight*=1.-area*(.22+.24*(1.-smoothstep(0.,.32,lace)));
          }
          #include <opaque_fragment>
        `);
    };
  }
  fibres(denim,.32);fibres(nylon,.48);fibres(cotton,.16);fibres(red,.24,true);
  // The fabric is displaced along the surface, then baked as four morph targets.
  // Local -z is the leg axis. The ring plane follows the knee's flexion.
  function leg(parent,side) {
    const rows=[
      [0,.094,.092,.46],[.125,.09,.089,.78],[.22,.089,.089,.97],[.31,.084,.085,1],
      [.425,.072,.077,.98],[.484,.072,.075,1],[.527,.068,.071,.96],
      [.59,.062,.064,.91],[.67,.062,.063,.95],[.73,.060,.061,.98],
      [.84,.052,.054,.98],[.925,.046,.047,.98],[.96,.046,.047,.86],[.97,.048,.047,.87],
      [.994,.047,.046,.83],[1,.045,.043,.55]
    ];
    const folds=[];
    for(const [center,spread,count,amp] of [[.18,.08,6,.007],[.43,.10,9,.006],[.59,.055,4,.004],
      [.88,.084,7,.0048]]) {
      for(let i=0;i<count;i++)folds.push([center+(2*i/(count-1)-1)*spread, (.55+.45*rand())*amp,
        .004+.007*rand(),rand()*tau,rand()>.5?1:-1]);
    }
    const rings=108,segments=28,vals=[];
    for(let i=0;i<=rings;i++) {
      const t=i/rings, [rx,ry,shade]=lookup(rows,t);
      for(let j=0;j<=segments;j++) {
        const a=tau*j/segments;
        let d=0,s=1;
        for(const [center,amp,width,p,f] of folds){
          if(abs(t-center)>.085)continue;
          const dist=t-center+.016*sin(a+p)+.006*cos(2*a+p)+.008*f*sin(a);
          const k=dist/width, strength=.25+.75*pow(cos((a+p)/2),2);
          d+=amp*strength*(exp(-k*k)-.52*exp(-pow(k-1.6,2)));
          s+=strength*(.12*exp(-k*k)-.36*exp(-pow(k-1.1,2)));
        }
        let ao=.41+.59*smooth((sin(a)+1)*1.48+t*.69);
        ao*=.53+.47*smooth((t-.114)/.103);
        s=max(.24,s-.048*max(0,-d*145));
        const slack=mila?.002+.009*smooth((t-.28)/.46):0;
        const seam=exp(-pow(cos(a)/.118,2))*.00145;
        d+=slack+seam+(mila?.0019:.0007)*cos(7*a+9*t);
        // Tension lines radiate from the top of the shin with a raised
        // crease, narrow cavity and subtle compression near the ankle.
        const ridge=sin(111*t+3.1*sin(3*a+5*t)+cos(a*7));
        const knee=exp(-pow((t-.485)/.081,2)),ankle=exp(-pow((t-.89)/.091,2));
        const strength=.24+.84*knee+.91*ankle,groove=max(0,-ridge)**4;
        d+=.0023*ridge*strength-.0014*groove*strength;
        vals.push([sin(a)*(rx+d),cos(a)*(ry+d),s*shade*ao*(1+(.09*ridge-.148*groove)*strength)]);
      }
    }
    function anatomy(q) {
      // A hip, a fixed length thigh and an articulated shin. The knee bends
      // beneath the board on the return stroke and opens up on the forward arc.
      const bend=max(0,-q),reach=max(0,q),length=mila?.963:1;
      const hip=V(.107,-.542,-.652);
      const thighAngle=.30+.074*reach-.16*bend*bend;
      const shinAngle=.028+.265*reach-1.29*bend;
      const knee=hip.clone().add(V(.003+.011*q,.515*length*sin(thighAngle),-.515*length*cos(thighAngle)));
      const ankle=knee.clone().add(V(.025+.006*q,.45*length*sin(shinAngle),-.45*length*cos(shinAngle)));
      const thigh=knee.clone().sub(hip),shin=ankle.clone().sub(knee);
      function at(t) {
        const d=.079+.024*bend;
        if(t<=.5-d)return hip.clone().addScaledVector(thigh,2*t);
        if(t>=.5+d)return knee.clone().addScaledVector(shin,2*t-1);
        // Quadratic round-over keeps the cloth tangent continuous at the joint.
        const u=(t-.5+d)/(d*2);
        return knee.clone().addScaledVector(thigh,-2*d*(1-u)*(1-u)).addScaledVector(shin,2*d*u*u);
      }
      const axes=[];
      for(let i=0;i<=rings;i++){
        const t=i/rings,base=at(t);
        const dir=at(t+.009).sub(at(t-.009)).normalize();
        const Y=V().crossVectors(V(1,0,0),dir).normalize();
        const X=V().crossVectors(dir,Y).normalize();
        axes.push([base,X,Y]);
      }
      const geo=meshGrid(segments,rings,(u,t,j,i)=>{
        const [p,X,Y]=axes[i], [dx,dy,shade]=vals[i*(segments+1)+j];
        const patella=exp(-pow((t-.51)/.058,2))*pow(max(0,cos(u*tau)),3);
        const compression=bend*exp(-pow((t-.528)/.059,2))*(1-patella);
        const fold=1+compression*(.017+.054*sin(114*t+2.6*cos(u*tau)));
        const point=p.clone().addScaledVector(X,dx*fold).addScaledVector(Y,dy*fold+.012*bend*patella);
        return [...point.toArray(),shade];
      });
      return {geo,ankle,shinAngle};
    }
    const rest=anatomy(0), targets=[anatomy(-.5),anatomy(-1),anatomy(.5),anatomy(1)],geo=rest.geo;
    for(const name of ['position','normal'])geo.morphAttributes[name]=targets.map(p=>p.geo.attributes[name]);
    const pants=mk(parent,geo,denim);
    // Identical rigid geometry is mirrored by the parent. Copy transforms
    // and share GPU buffers, rather than rebuilding the lace and eyelet meshes.
    const boot=shoeMaster?shoeMaster.clone():group(parent);
    if(!shoeMaster){shoe(boot);shoeMaster=boot}else parent.add(boot);
    boot.scale.setScalar(mila?1.022:1.074);
    return function(q,tm,g) {
      const t=abs(q)*2, first=q<0?0:2, a=1-abs(t-1),b=max(0,t-1);
      const from=targets[first],to=targets[first+1];
      pants.morphTargetInfluences.fill(0);
      pants.morphTargetInfluences[first]=a;
      pants.morphTargetInfluences[first+1]=b;
      boot.position.copy(rest.ankle).multiplyScalar(1-a-b).addScaledVector(from.ankle,a).addScaledVector(to.ankle,b);
      const pitch=rest.shinAngle*(1-a-b)+from.shinAngle*a+to.shinAngle*b;
      boot.position.y+=.022*sin(pitch);
      boot.position.z-=.019*cos(pitch);
      const push=smooth((q+.28)*.78),flex=sin(3.1*tm+.84*side);
      boot.rotation.set(pitch-.06-.124*push+(.025+.021*g)*flex,
        .102+.042*sin(1.7*tm+side)+.042*push,-.052-.033*sin(2.1*tm+side)-.024*g*flex);
      parent.rotation.z=.014*sin(tm*1.88+side*.7)+.008*g*sin(tm*4.3+side*.8);
    };
  }
  mk(torso,meshGrid(44,56,(u,t)=>{
    const a=tau*u,hem=smooth((t-.964)/.025),fold=.0035*sin(a*8+sin(t*12)+.75)*pow(t,1.5)
      +.005*sin(a*5+sin(t*8))+.0015*sin(t*53+sin(a*6)*2);
    const radius=.202+.018*t+.007*sin(t*pi)+.004*hem+.72*fold;
    const seam=.004*sat((t-.987)/.013);
    return [Math.sign(sin(a))*pow(abs(sin(a)),.86)*radius,
      -.45-.061*t+(.133+.65*fold-.007*t+.003*hem-seam)*Math.sign(cos(a))*pow(abs(cos(a)),.83),
      -.256-.51*t+.004*cos(3*a), .69+.31*max(0,cos(a))-.27*hem];
  }),cotton);
  if(mila) {
    // Open front with two soft shells. Each folded placket has a zipper tape,
    // a line of metal teeth and a stitched rib-knit waistband.
    const shells=group(torso);
    for(const side of [-1,1]) {
      const panel=group(shells);
      panel.scale.x=side;
      const front=(u,t,lift=0)=>{
        const a=.31+.185*(1-t)+.025*sin(t*9+side)+u*1.66;
        const wave=sin(26*t+u*5+1.6*sin(3.2*u+t*4)+side*.37);
        const gusset=sin(26*u+sin(9*t)+1.2*side);
        const fold=.004*wave+.004*gusset+.003*cos(12*t-18*u);
        const hem=smooth((t-.855)/.019);
        const r=.221+.016*t+.008*sin(pi*t)+fold+lift-.003*hem;
        const amp=.159+fold+lift-.009*t-.006*hem;
        const x=pow(sin(a),.86)*r;
        const y=-.45-.061*t+amp*Math.sign(cos(a))*pow(abs(cos(a)),.79);
        const z=-.256-.51*t-.004*cos(3*a);
        return [x,y,z,.82+.075*wave+.07*gusset-.29*hem];
      };
      mk(panel,meshGrid(28,48,(u,t)=>front(u,t*.93)),nylon);
      mk(panel,meshGrid(44,8,(u,t)=>front(u,.843+t*.099,.003+.0012*cos(22*pi*u))),ribbed);
      mk(panel,meshGrid(5,48,(u,t)=>front(.041*u,.937*t,.0043+.0015*sin(pi*u))),ribbed);
      const edge=[];
      for(let j=0;j<=42;j++)edge.push(front(.007,j*.938/42,.0045).slice(0,3));
      tube(panel,steel,edge,.0014,5,42);
      for(let j=0;j<73;j++){
        const [x,y,z]=front(.008,.1+.01135*j,.0063);
        mk(panel,new T.BoxGeometry(.004,.0018,.0031),brass,x,y,z);
      }
      const [x,y,z]=front(.011,.916,.008);
      if(side===-1){
        const pull=mk(panel,new T.TorusGeometry(.0064,.00145,6,14),steel,x,y+.002,z+.01);
        pull.scale.set(.73,1.5,1);pull.rotation.x=pi/2;pull.rotation.y=-.12;
        mk(panel,new T.BoxGeometry(.01,.004,.009),brass,x,y,z);
      }
    }
    // Bake the mirrored halves separately so the normals face out on both sides.
    for(const child of shells.children)bake(child);
  }
  // Round-edged rubber plank, washers and fasteners.
  {
    const slab=new T.Shape();
    const x=.337,y=.183,r=.027;
    slab.moveTo(x-r,y);slab.lineTo(-x+r,y);slab.quadraticCurveTo(-x,y,-x,y-r);slab.lineTo(-x,-y+r);
    slab.quadraticCurveTo(-x,-y,-x+r,-y);slab.lineTo(x-r,-y);slab.quadraticCurveTo(x,-y,x,-y+r);
    slab.lineTo(x,y-r);slab.quadraticCurveTo(x,y,x-r,y);
    const slabGeo=new T.ExtrudeGeometry(slab,{depth:.026,bevelSegments:3,bevelSize:.006,bevelThickness:.004});
    const board=mk(seat,slabGeo,bench,0,-.644,-.849);board.rotation.x=-pi/2;
    for(const s of [-1,1])for(const z of [-.978,-.747]){
      mk(seat,new T.CylinderGeometry(.013,.014,.005,16),steel,s*.253,-.612,z);
      mk(seat,new T.CylinderGeometry(.009,.009,.007,6),chrome,s*.253,-.607,z);
    }
    bake(seat);
  }
  let shoeMaster=null,chainMaster=null;
  const sides=[-1,1].map(side=>{
    const mirror=group(rig);mirror.scale.x=side;
    const cable=group(mirror);
    const knuckles=group(cable,0,.664,0);
    if(chainMaster)cable.add(chainMaster.clone());
    else {chainMaster=group(cable);links(chainMaster)}
    hand(knuckles,side);
    if(mila)knuckles.scale.set(.93,.935,.96);
    const animateLeg=leg(group(mirror),side);
    return {side,knuckles,cable,animateLeg};
  });
  const sunDay=new T.Color(0xffcc92),sunLate=new T.Color(0xff8949);
  const skyDay=new T.Color(0xfff1de),skyLate=new T.Color(0xe4c0cf);
  const bounceDay=new T.Color(0x897fb2),bounceLate=new T.Color(0x675589);
  const blueDay=new T.Color(0xb8cdef),blueLate=new T.Color(0x859fdb);
  return function update(pose,time,speed,theta,aspect) {
    const energy=sat(speed/100), arc=sin(theta), q=min(1,max(-1,pose));
    const landscape=smooth((aspect-.5)/.9);
    const breath=.0024*sin(time*2.35);
    const narrow=min(1,aspect/.459);
    rig.scale.set(narrow,1,1);
    rig.position.y=-.012*landscape+.04*arc+.007*q+breath;
    rig.rotation.z=.004*sin(1.5*time)+.0022*energy*sin(7*time);
    torso.position.y=.017*q+breath;
    torso.rotation.z=.014*sin(2.2*time)+.009*energy*sin(7.5*time);
    for(const {side,cable,knuckles,animateLeg} of sides) {
      cable.position.set(.256+.041*landscape,-.611,-.999+.028*landscape);
      cable.rotation.z=.016-.003*side*sin(time*1.64)-.185*landscape+.011*arc;
      cable.rotation.x=.046+.049*arc+.033*q+.36*landscape;
      knuckles.position.y=.664+.025*q+.034*arc+.05*landscape+.003*side*sin(time*2);
      knuckles.rotation.y=-.22+.026*q;knuckles.rotation.z=.08;
      animateLeg(min(1,max(-1,q+.018*side*sin(time*1.65))),time,energy);
    }
    grip.value=.664+.025*q+.034*arc+.05*landscape;
    const dusk=sat(sunset.value),high=fx?.quality?.value??2;
    chrome.normalScale.setScalar(high<1?.09:high===1?.21:.27);
    denim.normalScale.setScalar(high<1?.18:high===1?.28:.36);
    skin.normalScale.setScalar(high<1?.10:high===1?.20:.27);
    const lift=sat(.75-.6*arc);
    const altitude=.56-.42*dusk;
    sun.position.set(.74,altitude*cos(theta)-.88*arc,-.88*cos(theta)-altitude*arc);
    sun.color.lerpColors(sunDay,sunLate,dusk);
    skyLight.color.lerpColors(skyDay,skyLate,dusk);
    skyLight.groundColor.lerpColors(bounceDay,bounceLate,dusk);
    cool.color.lerpColors(blueDay,blueLate,dusk);
    sun.intensity=(2.25+1.6*lift)*(1-.18*dusk);
    skyLight.intensity=(1.73+.24*lift)*(1-.13*dusk);
    cool.intensity=1.03+.23*lift+.2*dusk;
    cool.position.set(-1.72,.69-.4*arc,1.65+.54*arc);
  };
};
