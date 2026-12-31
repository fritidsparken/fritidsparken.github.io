/* Manhattan • metres. Instanced traffic, shared road material and synchronised crossings. */
window.makeStreets = function makeStreets(scene,relief,fx) {
  'use strict';
  fx=fx||{};
  const T=THREE, TAU=2*Math.PI;
  let seed=505251;
  function rand(){ seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296 }
  const between=(a,b)=>a+(b-a)*rand();
  const pick=a=>a[Math.floor(rand()*a.length)];
  const root=new T.Group();
  root.name="Avenyer och trafik";
  scene.add(root);
  // One 124 x 92 metre tile. The UVs are shifted only on the park's closed curbs.
  function streetTexture() {
    const canvas=document.createElement("canvas"), k=12;
    canvas.width=k*124; canvas.height=k*92;
    const c=canvas.getContext("2d", {alpha:false,willReadFrequently:true});
    c.scale(k,k); c.translate(62,46);
    function rect(x,y,w,h,fill) {c.fillStyle=fill;c.fillRect(x,y,w,h)}
    function line(x,y,x1,y1,w,col) {
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();
    }
    function disk(x,y,r,col){ c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill() }
    function grad(x,y,w,h,vertical,a,b) {
      const g=c.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
      g.addColorStop(0,a);g.addColorStop(1,b); rect(x,y,w,h,g)
    }
    rect(-62,-46,124,92,'#46424a');
    for(let i=0;i<1000;i++) {
      const hor=rand()>.5;
      const x=hor?between(-62,62):between(-10,10),y=hor?between(-6.5,6.5):between(-46,46);
      rect(x,y,hor?between(.5,11):between(.05,1),hor?between(.05,1):between(.5,11),pick(['#998a840e','#1a13200f','#36323b11']));
    }
    const white='#d0c8b9', gold='#cca04c',dark='#292830';
    // Curb stones, cold shadows at the bases of buildings, paving slabs.
    for(const i of [-1,1]) for(const j of [-1,1]) {
      c.save();c.scale(i,j);
      c.fillStyle='#625e60';c.beginPath();c.moveTo(12,6.5);
      c.lineTo(63,6.5);c.lineTo(63,47);c.lineTo(10,47);c.lineTo(10,8.5);
      c.quadraticCurveTo(10,6.5,12,6.5);c.fill();
      c.strokeStyle='#a99e91';c.lineWidth=.25;c.stroke();
      for(let y=6.75;y<46;y+=1.8) for(let x=10.22;x<62;x+=1.89) {
        const val=Math.floor(between(131,155));
        if(x>15 && y>11) break;
        rect(x,y,1.84,1.75,'rgb('+val+','+(val-7)+','+(val-8)+')')
      }
      rect(14,10,49,36,'#625f62');
      grad(11.25,10,2.95,37,false,'#22203000','#171623ab');
      grad(14,7.35,49,2.8,true,'#22203000','#171623aa');
      grad(8.9,10,1.0,37,false,'#13131d00','#151523a3');
      grad(12,5.55,51,.9,true,'#13131d00','#151523a3');
      for(const y of [14,32]) {
        rect(9.27,y,.54,1.05,'#252531');for(let p=0;p<8;p++) rect(9.3,y+p*.13,.47,.045,'#676166');
        rect(y,5.72,1.05,.54,'#262531');for(let p=0;p<8;p++) rect(y+p*.13,5.75,.045,.47,'#646061');
      }
      rect(10.24,8,.39,2.2,'#ac8154');rect(12.1,6.73,2.5,.4,'#af8253');
      c.restore()
    }
    // Tyre wear, patched asphalt and lane furniture.
    for(let i=0;i<2;i++) {
      c.save();if(i) c.rotate(Math.PI);
      for(const x of [1.01,2.72,4.76,6.48]) {
        grad(x-.4,-46,.4,92,false,'#14131d00','#14131d2b');
        grad(x,-46,.4,92,false,'#14131d2b','#14131d00');
      }
      for(const y of [1.35,3.0]) {
        grad(-62,y-.35,124,.35,true,'#17162100','#14131d30');
        grad(-62,y,124,.35,true,'#14131d30','#16151f00');
      }
      for(let n=0;n<12;n++) {
        const x=between(.4,7.5), y=between(14,42);
        rect(x,y,between(.3,1.3),between(.8,2.9),pick(['#1513203e','#9188871b']))
      }
      for(let y of [14.2,36.1]) {
        const x=between(1,7);disk(x,y,.44,dark);disk(x,y,.36,'#615d61');
        for(let l=-2;l<3;l++) line(x-.22,y+l*.09,x+.22,y+l*.09,.045,dark);
      }
      disk(39,2,.4,dark);disk(39,2,.33,'#6a6260');
      for(let l=-2;l<3;l++) line(38.76,2+l*.09,39.24,2+l*.09,.05,dark);
      c.restore()
    }
    for(let i=0;i<2;i++) {
      c.save();if(i)c.rotate(Math.PI);
      // Painted pedestrian crossings and limit lines.
      for(let x=-9.5;x<9.5;x+=1.00) rect(x,7.6,.53,3.12,white);
      for(let y=-6.1;y<6.2;y+=1.0) rect(11.1,y,3.08,.54,white);
      rect(.25,11.82,7.5,.43,white);
      rect(15.35,-5.7,.43,5.46,white);
      for(const off of [-.22,.08]) {
        rect(off,11.8,.14,35,gold);rect(15.35,off,47.5,.14,gold);
      }
      rect(7.51,13.3,.12,33,'#a49d95');
      rect(17,-4.55,46,.13,'#ada39a');
      rect(3.76,12,.14,7.6,white);
      for(let y=22;y<45;y+=7.8)rect(3.76,y,.14,2.9,'#bdb5ac');
      for(let y=15;y<45;y+=6.4) {
        rect(7.57,y,.5,.08,'#b6aea4');rect(9.38,y,.38,.08,'#c7bbb2');
      }
      for(let x=18;x<62;x+=6.4)rect(x,-5.05,.09,.5,'#ada499');
      // Stop-line arrows.
      function arrow(x,y) {
        rect(x-.135,y,.27,2.6,white);c.beginPath();c.moveTo(x,y-1.6);c.lineTo(x-.67,y+.36);c.lineTo(x,y);c.lineTo(x+.67,y+.36);c.closePath();c.fill();
      }
      arrow(1.95,17.4);arrow(5.65,17.4);
      c.rotate(-Math.PI/2);arrow(2.2,22.5);
      c.restore()
    }
    // Broken paint, loose aggregate, fine seams.
    for(let i=0;i<4000;i++) {
      let x=between(-62,62), y=between(-46,46);
      if(Math.abs(x)<10||Math.abs(y)<6.45) rect(x,y,between(.03,.16),between(.02,.25),'#392f3566');
    }
    c.resetTransform();
    const tex=c.getImageData(0,0,canvas.width,canvas.height), p=tex.data;
    let n=76638;
    for(let i=0;i<p.length;i+=4) {
      n=Math.imul(1664525,n)+1013904223>>>0;
      const v=((n>>>24)-127.5)*.11;
      p[i]+=v;p[i+1]+=v;p[i+2]+=v;
    }
    c.putImageData(tex,0,0);
    const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
    return t;
  }
  {
    const g=new T.BufferGeometry(), p=[], uv=[];
    function patch(x,z,X,Z,dx=0,dz=0){
      for(const [a,b] of [[x,z],[x,Z],[X,Z],[X,Z],[X,z],[x,z]]) {
        p.push(a,-.048,b);uv.push(.5+(a+dx)/124,.5-(b+dz)/92);
      }
    }
    // Subdivide close to the camera. A single 6.4 km triangle loses
    // enough precision to obscure the landing ring at oblique angles.
    const side=[-3200,-850,-248,-124,-24,24,124,248,850,3200];
    const avenue=[177.5,210,270,330,390,450,510,570,630,690,850,1500,3200];
    for(let i=1;i<side.length;i++)for(let j=1;j<avenue.length;j++){
      patch(side[i-1],avenue[j-1],side[i],avenue[j]);
      patch(side[i-1],-avenue[j],side[i],-avenue[j-1]);
    }
    patch(-3200,-177.5,-114,177.5);patch(114,-177.5,3200,177.5);
    for(const z of [-177.5,174]) {
      patch(-114,z,-13,z+3.5);patch(-13,z,13,z+3.5,32);patch(13,z,114,z+3.5);
    }
    for(const x of [-114,110]) {
      let cursor=-174;
      for(const z of [-92,0,92]) {
        patch(x,cursor,x+4,z-10);
        patch(x,z-10,x+4,z+10,0,31);
        cursor=z+10;
      }
      patch(x,cursor,x+4,174);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const surface=new T.MeshBasicMaterial({map:streetTexture()});
    // Optional height field shared with the city's sun-shadow pass.
    if(relief && relief.isTexture)surface.onBeforeCompile=shader=>{
      shader.uniforms.streetSun={value:relief};shader.uniforms.roadDusk=fx.dusk||{value:.15};
      shader.vertexShader='varying vec2 streetXZ;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nstreetXZ=position.xz;');
      shader.fragmentShader='varying vec2 streetXZ; uniform sampler2D streetSun;uniform float roadDusk;\n'+shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\nfloat sh = smoothstep(0.,5.,texture2D(streetSun,streetXZ/3072.+.5).r*510.);\n'+
        'sh = mix(sh,1.,smoothstep(1390.,1536.,max(abs(streetXZ.x),abs(streetXZ.y))));\n'+
        'diffuseColor.rgb *= mix(vec3(1.95,1.52,1.1),vec3(.86,.87,.96),sh)*mix(vec3(1.),vec3(.52,.54,.79),roadDusk);');
    };
    const road=new T.Mesh(g,surface);
    road.name="Asfalt, trottoarer och övergångsställen";
    root.add(road);
  }
  const {Model,enamel,black,car,distantCar}=makeStreetModels(fx);
  const bodies=[
    [0xffb019,'taxi'],[0xe4e1dd,'sedan'],[0x393747,'suv'],[0x8c979d,'sedan'],
    [0x1d2c49,'sedan'],[0xa2362b,'sedan'],[0xe9ebea,'bus']
  ].map(([paint,type])=>({geometry:car(paint,type),farGeometry:distantCar(paint,type),fixed:[],moving:[]}));
  function style(major,bus=false) {
    const p=rand();
    return bus&&p>.938?6:p<(major?.32:.19)?0:p<.46?1:p<.69?2:p<.81?3:p<.93?4:5;
  }
  const streetFurniture=new Model();
  const metal=0x606574,iron=0x383c46;
  function pole(x,z,sign,light=false) {
    const g=streetFurniture, h=light?6.0:7.7;
    g.box(x,h*.5,z,.158,h,.158,metal);
    g.box(x,.45,z,.325,.9,.325,iron);
    g.box(x+sign*(light?2.96:1.45),h,z,light?6.1:3.1,.145,.154,metal);
    if(light) {
      for(const d of [3.25,5.92]) {
        const X=x+d*sign;
        g.box(X,h-.598,z,.465,1.24,.38,0xe29b2c);
        g.quad([X-.185,h-1.11,z+.2],[X+.185,h-1.11,z+.2],[X+.185,h-.09,z+.2],[X-.185,h-.09,z+.2],black);
        g.quad([X-.119,h-.437,z+.22],[X+.119,h-.437,z+.22],[X+.119,h-.237,z+.22],[X-.119,h-.237,z+.22],0xf58a41);
      }
      g.box(x,3.55,z,.51,.7,.51,0xe4a44b);
      g.box(x+sign*.61,4.49,z,1.68,.422,.126,0x23705b);
    } else {
      g.box(x+sign*3.13,h-.055,z,1.01,.22,.452,0xbab9b8);
    }
    g.quad([x-.135,.013,z],[x-.125-h*.98,.013,z+h*1.31],[x+.125-h*.98,.013,z+h*1.31],[x+.135,.013,z],0x35323a)
  }
  function park(x,z,along) {
    const rot=(along?0:Math.PI*.5)+(rand()<.5?0:Math.PI);
    bodies[style(false)].fixed.push([x,z,rot]);
  }
  for(let col=-2;col<=2;col++)for(let row=-7;row<=7;row++) {
    const X=col*124,Z=row*92;
    if(!col&&Math.abs(row)<2) continue;
    const central=col===0||Math.abs(col)===1&&Math.abs(row)<=4;
    for(const s of [-1,1]) {
      if(central) pole(X+10.98*s,Z-8.1*s,-s,true);
      if(!col&&Math.abs(row)===2&&s*row<0)continue;
      if(central) pole(X+10.87*s,Z+31*s,-s);
      for(let j=0;j<4;j++)if(rand()<(central?.78:.4)) {
        const z=Z+s*(17+j*7.0+between(-.5,.5));
        park(X+s*8.74,z,true);
      }
      if(Math.abs(row)<=2&&Math.abs(col)<=1&&col*s<0)continue;
      if(Math.abs(row)===2) continue;
      for(let j=0;j<5;j++)if(rand()<(central?.6:.29)) {
        park(X+s*(19+j*8.3+between(-.5,.5)),Z+5.46*s,false);
      }
    }
  }
  const fixtures=new T.Mesh(streetFurniture.geometry(),enamel);
  fixtures.name='Lyktstolpar och signaler';
  root.add(fixtures);
  // Vehicles move in small platoons, with a green wave down the avenues and
  // a half-cycle offset on cross streets. The four disconnected approaches
  // turn at the park instead of travelling through the pedestrian promenade.
  
  function route(kind,origin,dir,lane,range,occupancy,count=2) {
    const path={kind,origin,dir,lane,range}, jitter=between(-.032,.032);
    if(kind===2) {
      path.lateral=lane>4?4.61:1.55;
      path.radius=12.5-path.lateral;
      path.arcStart=-12.5/92;
      const arc=path.radius*Math.PI*.5;
      path.depart=lane+path.radius;
      let v=51,dt;
      for(let k=0;k<6;k++) {
        dt=2*arc/(92+v);
        v=2*(124-path.depart)/(1.5-path.arcStart-dt)-124;
      }
      path.arcEnd=path.arcStart+dt;
      path.exitSpeed=v;
    }
    for(let i=0;i<range*2;i++) for(let h=0;h<count;h++) if(rand()<occupancy) {
      const lag=(h-(count-1)*.5)*.216+between(-.025,.025)+jitter;
      const body=style(kind===2,kind===0||kind===1&&Math.abs(origin)>185);
      bodies[body].moving.push({path,phase:i+lag+(kind===1?.5:0),scale:between(.963,1.05)})
    }
  }
  for(const s of [-1,1]) {
    for(const dir of [-1,1]) {
      for(const lane of [1.87,5.63]) {
        route(2,s,dir,lane,12,.87);
        route(0,s*124,dir,lane,13,.63);
        route(0,s*248,dir,lane,11,.38);
      }
      for(let i=3;i<=7;i++)route(1,s*92*i,dir,2.14,8,.64);
    }
    route(1,s*184,-s,2.14,8,.87);
  }
  const matrix=new T.Matrix4(),scale=new T.Vector3(),clip=new T.Frustum();
  const bounds=new T.Sphere(new T.Vector3(),6);
  let view=null;
  function setPose(b,x,z,ang,k) {
    if(fx.jumping&&Math.abs(x)<8&&(Math.abs(z-fx.landing)<12||Math.abs(z-fx.jumpZ)<12))return;
    const center=bounds.center.set(x,1,z);
    if(view&&!clip.intersectsSphere(bounds))return;
    const distance=view?view.distanceToSquared(center):x*x+z*z;
    const limit=[105,158,206][fx.quality?.value??2];
    const m=distance<limit*limit?b.mesh:b.far;
    matrix.makeRotationY(ang);
    if(k!==1)matrix.scale(scale.set(k,k,k));
    matrix.setPosition(x,0,z);
    m.setMatrixAt(m.count++,matrix);
  }
  for(const b of bodies) {
    for(const key of ['mesh','far']){
      const m=b[key]=new T.InstancedMesh(key==='mesh'?b.geometry:b.farGeometry,enamel,b.fixed.length+b.moving.length);
      m.name='Trafik';
      m.frustumCulled=false;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(m);
    }
  }
  const pi=Math.PI;
  function animate(seconds,camera) {
    const cycle=seconds/12.6;
    if(camera&&camera.isCamera){
      camera.updateWorldMatrix(true,false);
      view=camera.position;
      clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    }else view=null;
    for(const b of bodies) {
      b.mesh.count=b.far.count=0;
      for(const fixed of b.fixed)setPose(b,fixed[0],fixed[1],fixed[2],1);
      for(const vehicle of b.moving) {
        const {path:p,phase,scale:k}=vehicle;
        const {kind,dir,range,origin:s,lane}=p;
        const u=((cycle+phase+range*2)%(range*2)-range)*dir;
        let x,z,ang;
        if(!kind) {
          x=s-dir*lane;z=u*92;ang=dir>0?0:pi;
        } else if(kind===1) {
          z=s+dir*lane;x=u*124;ang=dir*pi*.5;
        } else {
          let offsetZ,offsetX,turn;
          if(u<p.arcStart) {
            offsetZ=-u*92;offsetX=lane;turn=0;
          } else if(u<p.arcEnd) {
            const dt=u-p.arcStart;
            turn=dt*(92+.5*(p.exitSpeed-92)*dt/(p.arcEnd-p.arcStart))/p.radius;
            offsetX=lane+(1-Math.cos(turn))*p.radius;
            offsetZ=p.lateral+(1-Math.sin(turn))*p.radius;
          } else {
            const dt=u-p.arcEnd;
            offsetX=u>=1.5?(u-.5)*124:p.depart+dt*(p.exitSpeed+.5*(124-p.exitSpeed)*dt/(1.5-p.arcEnd));
            offsetZ=p.lateral;turn=pi*.5;
          }
          x=s*dir*offsetX;z=s*(184+offsetZ);
          ang=(s<0?pi:0)+(dir>0?pi-turn:turn);
        }
        setPose(b,x,z,ang,k);
      }
      for(const mesh of [b.mesh,b.far]) {
        mesh.visible=mesh.count>0;
        if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
      }
    }
  }
  animate(0);
  return animate;
};

// Both cities use the same car silhouette, window, tyre and lighting meshes.
window.makeStreetModels=function(fx){
  const T=THREE;
  // Small low-poly meshes share one material. All dimensions in metres.
  class Model {
    constructor(){ this.p=[];this.c=[];this.ink=new T.Color() }
    tri(a,b,c,col) {
      this.p.push(...a,...b,...c);
      const {r,g,b:blue}=this.ink.set(col);
      this.c.push(r,g,blue,r,g,blue,r,g,blue);
    }
    quad(a,b,c,d,col) {this.tri(a,b,d,col);this.tri(b,c,d,col)}
    box(x,y,z,w,h,d,col) {
      const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,n=z-d*.5,f=z+d*.5;
      this.quad([l,t,n],[l,t,f],[r,t,f],[r,t,n],col);
      this.quad([l,b,f],[r,b,f],[r,t,f],[l,t,f],col);
      this.quad([r,b,n],[l,b,n],[l,t,n],[r,t,n],col);
      this.quad([l,b,n],[l,b,f],[l,t,f],[l,t,n],col);
      this.quad([r,b,f],[r,b,n],[r,t,n],[r,t,f],col);
    }
    loft(y,w,n,f,b,col,cap) {
      const ring=[[-w,y,n+b],[-w,y,f-b],[b-w,y,f],[w-b,y,f],[w,y,f-b],[w,y,n+b],[w-b,y,n],[b-w,y,n]];
      if(this.last && col) for(let j=0;j<8;j++){
        const k=(j+1)%8;
        this.quad(this.last[j],this.last[k],ring[k],ring[j],Array.isArray(col)?col[j]:col);
      }
      if(cap)for(let j=1;j<7;j++)this.tri(ring[0],ring[j],ring[j+1],cap);
      this.last=ring;
    }
    geometry(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
      g.computeVertexNormals();return g;
    }
  }
  const enamel=new T.MeshPhongMaterial({vertexColors:true,shininess:29,specular:0x372c29});
  enamel.onBeforeCompile=shader=>{
    shader.uniforms.streetDusk=fx.dusk||{value:.14};
    shader.fragmentShader='uniform float streetDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float whiteLamp=step(.995,vColor.r)*step(.81,vColor.g)*step(.5,vColor.b);
      float tailLamp=step(.82,vColor.r)*(1.-step(.05,vColor.g));
      outgoingLight+=(whiteLamp*vec3(1.,.64,.3)+tailLamp*vec3(1.,.044,.01))*(.2+streetDusk*2.7);
      #include <opaque_fragment>
    `);
  };
  const black=0x20202a, glass=0x273345, wind=0x4d637a;
  function band(g,x0,x1,y0,y1,z,c) {
    const s=z<0?-1:1;
    g.quad([s*x0,y0,z],[s*x1,y0,z],[s*x1,y1,z],[s*x0,y1,z],c)
  }
  function car(paint,type) {
    const g=new Model(), van=type==='bus', tall=type==='suv'||type==='taxi', cab=type==='taxi';
    const w=van?1.18:.93, d=van?4.5:2.31;
    g.loft(.005,w+.27,-d-.22,d+.22,.47,null,0x211d29);
    g.last=null;
    if(van) {
      g.box(0,1.63,0,2.38,2.82,9,paint);
      for(const s of [-1,1]) {
        const x=s*1.193;
        g.quad([x,.92,4.45*s],[x,.92,-4.45*s],[x,1.2,-4.45*s],[x,1.2,4.45*s],0x246296);
        for(let l=-4.25;l<4;l+=1.46)g.quad([x,1.38,(l+1.37)*s],[x,1.38,l*s],[x,2.7,l*s],[x,2.7,(l+1.37)*s],glass);
        band(g,-1.12,1.12,1.12,2.83,s*4.51,s===1?wind:glass);
      }
      g.box(0,3.16,-.98,1.82,.3,4.1,0xc0c0b9);
      g.box(0,3.32,-1.34,1.56,.04,1.52,0x565960);
      g.box(0,3.11,2.81,1.12,.14,.95,0xb5b3b0);
    } else {
      const h=tall?1.64:1.41, back=tall?-2.13:-1.73;
      g.loft(.14,.87,-2.16,2.22,.19);
      g.loft(.38,.947,-2.29,2.32,.19,black);
      g.loft(.85,.94,-2.24,2.24,.25,paint,paint);
      g.last=null;
      g.loft(.845,.93,back,1.29,.17);
      g.loft(h,.748,tall?-1.81:-1.1,tall?.49:.38,.18,[glass,wind,wind,wind,glass,glass,0x344354,glass]);
      g.loft(h+.065,.698,tall?-1.74:-1.01,tall?.44:.3,.13,paint,paint);
      for(const s of [-1,1]) {
        g.quad([s*.937,.85,-.21*s],[s*.937,.85,-.39*s],[s*.752,h,-.39*s],[s*.752,h,-.21*s],black);
        // Wheel arch, tyre, alloy rim and centre cap in the same car mesh.
        for(const z of [-1.47,1.42]){
          const radial=(r,x,i)=>[s*x,.305+Math.sin(i*s*Math.PI/6)*r,z+Math.cos(i*s*Math.PI/6)*r];
          for(let i=0;i<12;i++){
            const a=radial(.316,.956,i),b=radial(.316,.956,i+1);
            const c=radial(.19,.971,i),d=radial(.19,.971,i+1);
            g.quad(b,a,c,d,0x15151b);
            g.tri(d,c,[s*.98,.305,z],i%2?0xa9a8a6:0x555559);
          }
        }
        g.box(s*.965,1.025,.795,.195,.114,.26,paint);
        g.box(s*.946,.77,.14,.016,.046,.195,0xbcc4cd);
        g.box(s*.946,.77,-.986,.016,.046,.195,0xbcc4cd);
      }
      if(cab) {
        g.box(0,h+.25,-.64,.56,.39,1.01,0x27303a);
        g.box(0,h+.315,-.64,.588,.29,.95,0xffefc6);
        for(const s of [-1,1])g.quad([s*.944,.416,.7*s],[s*.944,.416,-.75*s],[s*.944,.628,-.75*s],[s*.944,.628,.7*s],black)
      }
      band(g,-.43,.43,.43,.72,2.317,black);
    }
    for(const s of [-1,1]) {
      const e=s*w;
      band(g,e*.51-w*.14,e*.51+w*.14,.55,.72,d+.014,0xfff0cf);
      band(g,e*.53-w*.15,e*.53+w*.15,.54,.79,-d-.014,0xf33321);
    }
    return g.geometry();
  }
  // Distant models keep roofs, windshields and kerb shadows without fine facets.
  function distantCar(paint,type) {
    const g=new Model(), van=type==='bus', tall=type==='suv'||type==='taxi';
    const w=van?1.18:.93, d=van?4.5:2.31;
    const ring=(y,x,z0,z1)=>[[-x,y,z0],[-x,y,z1],[x,y,z1],[x,y,z0]];
    const sides=(a,b,c)=>{for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(a[i],a[j],b[j],b[i],c)}};
    g.quad(...ring(.005,w+.19,-d-.22,d+.22),0x241d29);
    const mid=ring(van?1.15:.82,w,-d,d);
    sides(ring(.13,w,-d,d),mid,paint);
    g.quad(...mid,paint);
    const roof=van?ring(2.98,1.15,-4.45,4.45):ring(tall?1.62:1.43,.74,tall?-1.77:-1.06,.39);
    sides(van?mid:ring(.82,.92,tall?-2.17:-1.7,1.28),roof,0x354153);
    g.quad(...roof,paint);
    if(type==='taxi')g.quad(...ring(1.86,.28,-1.13,-.17),0xffedc6);
    return g.geometry();
  }
  return {Model,enamel,black,car,distantCar};
};
