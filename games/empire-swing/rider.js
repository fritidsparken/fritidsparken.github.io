/* Rider and rig. The eye is the origin. All lengths are in metres.
   The small first-person scene is rendered after clearing the world depth. */
window.makeRider = function makeRider(scene,fx) {
  'use strict';
  const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const pi=Math.PI, tau=2*pi, {cos,sin,abs,pow,exp,max,min,sqrt}=Math;
  const lerp=(a,b,t)=>a+(b-a)*t, sat=x=>min(1,max(0,x)), smooth=x=>(x=sat(x), x*x*(3-2*x));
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
      const mat=m.material;
      if(!sets.has(mat))sets.set(mat,{p:[],n:[],uv:[],c:[],ix:[]});
      const {p,n,uv,c,ix}=sets.get(mat), offset=p.length/3, geo=m.geometry;
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
      const a=geo.attributes;
      for(let i=0;i<a.position.count;i++) {
        p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
        n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
        uv.push(a.uv?.getX(i)||0,a.uv?.getY(i)||0);
        if(mat.vertexColors) {
          if(a.color)c.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i));
          else c.push(1,1,1);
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
    for(let i=0;i<6;i++) {
      const f=document.createElement('canvas');f.width=f.height=128;
      const ctx=f.getContext('2d'), pix=ctx.createImageData(128,128);
      for(let y=0;y<128;y++)for(let x=0;x<128;x++) {
        const a=x/64-1,b=y/64-1;
        if(i===0)v.set(1,-b,-a);else if(i===1)v.set(-1,-b,a);else if(i===2)v.set(a,1,b);else if(i===3)v.set(a,-1,-b);else if(i===4)v.set(a,-b,1);else v.set(-a,-b,-1);v.normalize();
        const az=Math.atan2(v.z,v.x), k=4*(y*128+x);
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
  const skin=phong(0xc28668,28,0x38231b,{vertexColors:true,
    normalMap:pores.normal,normalScale:new T.Vector2(.27,.27),specularMap:pores.finish});
  skin.onBeforeCompile=shader=>{
    shader.uniforms.uDusk=sunset;
    shader.fragmentShader='uniform float uDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Surface-attached pores and a warm, shallow scattering rim on fingertips.
      float edge=1.0-max(0.0,dot(normal,normalize(vViewPosition)));
      float back=max(0.0,dot(-normal,directionalLights[0].direction));
      outgoingLight*=.88+.14*texelSpecular.b;
      outgoingLight+=diffuseColor.rgb*vec3(.37,.13,.07)*edge*edge*(.22+back)*(1.-.4*uDusk);
      #include <opaque_fragment>
    `);
  };
  const nail=phong(0xd6987b,35,0x583a33);
  const cuticle=phong(0xb66752,18,0x322429);
  const red=phong(0xb01e2e,14,0x26121a,{vertexColors:true});
  const darkRed=phong(0x7d1422,12,0x25111b);
  const rubber=phong(0xf7eed8,28,0x343233,{vertexColors:true});
  const cord=phong(0xfff8e9,12,0x232327);
  const trim=phong(0x211c28,16);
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
  function hand(parent) {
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
    const sweep=(pts,radii,flatten=1,fn=null,n=18)=>{
      const path=new T.CatmullRomCurve3(pts.map(p=>V(...p))),centres=path.getPoints(n);
      let axis=V(0,1,0), normals=[],binormals=[];
      for(let i=0;i<=n;i++) {
        let d=path.getTangent(i/n), b=V().crossVectors(d,axis).normalize();
        axis=V().crossVectors(b,d).normalize();
        normals.push(axis);binormals.push(b);
      }
      mk(parent,meshGrid(11,n,(u,t,j,i)=>{
        const a=u*tau,[r,col]=lookup(radii,t),p=centres[i].clone();
        p.addScaledVector(normals[i],r*cos(a)*flatten);
        p.addScaledVector(binormals[i],r*sin(a));
        const s=fn?fn(p,t,a,col):col;
        return [...p.toArray(),s];
      }),skin);
    };
    sweep([[.042,0,0],[.086,-.013,.008],[.129,-.046,.044],[.173,-.092,.118],
      [.24,-.141,.249],[.288,-.212,.394],[.294,-.371,.665],[.32,-.51,1.1]],
      [[0,.017,.9],[.045,.033,.96],[.09,.03,.94],[.155,.034,.94],[.30,.046,.98],
        [.43,.051,1],[.56,.048,1],[.65,.057,.96],[.85,.059,.92],[1,.055,.9]],1.08,(p,t,a,s)=>s*(.83+.12*cos(4*a+t*7)+.029*cos(a*8-t*13)-.15*exp(-pow((t-.072)/.011,2))-.08*exp(-pow((t-.11)/.008,2))),32);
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
      const row=[], seam=[],top=[];
      for(let j=0;j<6;j++) {
        const y=.025+j*.0205, x=s*(.023-j*.0006)+.002;
        const z=tongueZ(y)+.002;
        const rim=mk(parent,new T.TorusGeometry(.0036,.0011,5,9),steel,x,y,z);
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
    tube(parent,cord,[[-.018,.127,.005],[.003,.128,.012],[.023,.127,.005]],.0025,7,9);
    ball(parent,cord,[.001,.028,.053],[.006,.006,.007]);
    loft(parent,cord,[[-.041,.037,.035,.038],[.011,.036,.032,.039],[.021,.031,.034,.035]],18);
    bake(parent);
  }
  // Procedural twill: warp, weft, indigo wash, abrasion and double top stitching.
  function textile(shirt=false) {
    const tex=canvasTex(384,768,(ctx,w,h)=>{
      const pix=ctx.createImageData(w,h), data=pix.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const k=4*(y*w+x), t=1-y/h, a=x*tau/w, twill=(x+2*y)%5;
        let light=(rand()+rand()-1)*(shirt?13:32)+(twill<2?1:-1)*(shirt?4:9);
        let r,g,b;
        if(!shirt) {
          const faded=.87*pow(max(0,cos(a)),3)*( .45+.55*pow(sin(pi*t*1.72),2));
          const grain=sin(y*1.27+sin(a*4)*2+sin(y*.084)*2.5);
          const wash=sin(21*a+sin(y*.013))*3+sin(y*.184+sin(7*a)*2)*3;
          light+=grain*5+wash+sin(a*8+t*4)*3;
          r=46+75*faded;g=76+69*faded;b=119+58*faded;
          const seams=min(abs(x-w*.25),abs(x-w*.75));
          if(seams<7)light+=seams<3?-23:14;
          if((abs(seams-6)<1||abs(seams-11)<1)&& y%8<5){r+=42;g+=27;b+=5}
          if(y<36){r+=14;g+=14;b+=12}
          if(y<7||y===35||y===37)light-=27;
          if((y===13||y===18||y===14)&&x%8<5){r+=42;g+=26;b+=2}
        } else {
          const row=(y+8)%56;
          r=235;g=221;b=196;
          if(row<10||row===12||y<16||y===19){r=31;g=35;b=55}
          if(y<16 && (y===5||y===11)&&x%6<4){r=194;g=177;b=144}
        }
        data[k]=r+light;data[k+1]=g+light;data[k+2]=b+light;data[k+3]=255;
      }
      ctx.putImageData(pix,0,0);
    });return tex;
  }
  const denim=new T.MeshStandardMaterial({map:textile(),vertexColors:true,
    metalness:0,roughness:1,roughnessMap:weave.finish,
    normalMap:weave.normal,normalScale:new T.Vector2(.36,.36)});
  const cotton=phong(0xffffff,10,0x161414,{map:textile(true),vertexColors:true});
  // The fabric is displaced along the surface, then baked as three morph targets.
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
    const rings=100,segments=26,vals=[];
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
        vals.push([sin(a)*(rx+d),cos(a)*(ry+d),s*shade*ao]);
      }
    }
    function anatomy(q) {
      const hip=V(.107,-.542,-.652), knee=V(.108+.014*q,-.388+.071*q,-1.151+.005*q),
        ankle=V(.138+.009*q,-.355+.102*q,-1.595-.052*q);
      knee.y+=.034*abs(q);
      ankle.z+=.061*abs(q);
      const thigh=knee.clone().sub(hip),shin=ankle.clone().sub(knee);
      function at(t) {
        const p=hip.clone().addScaledVector(thigh,2*t),b=knee.clone().addScaledVector(shin,2*t-1);
        return p.lerp(b,smooth((t-.36)/.28));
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
        const point=p.clone().addScaledVector(X,dx).addScaledVector(Y,dy);
        return [...point.toArray(),shade];
      });
      return {geo,ankle};
    }
    const rest=anatomy(0),bent=anatomy(-1),long=anatomy(1),geo=rest.geo;
    for(const name of ['position','normal'])geo.morphAttributes[name]=[bent.geo.attributes[name],long.geo.attributes[name]];
    const pants=mk(parent,geo,denim);
    const boot=group(parent);shoe(boot);
    return function(q,tm,g) {
      const a=max(0,-q),b=max(0,q);
      pants.morphTargetInfluences[0]=a;
      pants.morphTargetInfluences[1]=b;
      boot.position.copy(rest.ankle).lerp(q>0?long.ankle:bent.ankle,abs(q));
      boot.position.z-=.042;
      boot.rotation.set(-.04-.16*q+(.024+.017*g)*sin(3*tm+side),
        .065+.032*sin(1.7*tm+side),-.065-.035*sin(2.1*tm+side));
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
  const sides=[-1,1].map(side=>{
    const mirror=group(rig);mirror.scale.x=side;
    const cable=group(mirror);
    const knuckles=group(cable,0,.664,0);
    const strands=group(cable);links(strands);
    hand(knuckles);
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
      cable.position.set(.297,-.611,-.971);
      cable.rotation.z=-.03-.003*side*sin(time*1.64)-.139*landscape+.011*arc;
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
    skyLight.intensity=(1.89+.25*lift)*(1-.16*dusk);
    cool.intensity=.90+.26*lift+.23*dusk;
  };
};
