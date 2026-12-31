/* Madison Gardens. Metric, Y up. The swing travels the whole promenade. */
(function(){
'use strict';
window.makePark = function(scene,fx={}) {
  const dusk=fx.dusk||{value:.14}, quality=fx.quality||{value:2};
  const lights=[],seats=[],wind={value:0};
  const T=THREE, park=new T.Group();
  park.name="Madison Gardens"; scene.add(park);
  const paris=fx.paris;
  if(paris)park.name='Champ de Mars';
  let seed=paris?34077:78115;
  function rnd() {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const range=(a,b)=>a+(b-a)*rnd(), tau=2*Math.PI, {sin,cos}=Math;
  const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  
  function texture(c,n=4) {
    const m=new T.CanvasTexture(c); m.colorSpace=T.SRGBColorSpace;
    m.anisotropy=n;return m;
  }
  const W=220,D=348,U=6, floor=canvas(W*U,D*U), f=floor.getContext('2d'),
    shade=canvas(W*U,D*U), s=shade.getContext('2d');
  f.setTransform(U,0,0,U,110*U,174*U);s.setTransform(U,0,0,U,110*U,174*U);
  function radial(ctx,x,y,r,w,color,edge) {
    ctx.save();ctx.translate(x,y);ctx.scale(r,w);
    const g=ctx.createRadialGradient(0,0,.03,0,0,1);g.addColorStop(0,color);g.addColorStop(1,edge||'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function disk(ctx,x,z,r,col) {
    ctx.beginPath();ctx.arc(x,z,r,0,tau);ctx.fillStyle=col;ctx.fill();
  }
  function path(ctx,p,w,col){
    ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke(p);
  }
  function line(ctx,x0,z0,x1,z1,w,col) {
    ctx.beginPath();ctx.moveTo(x0,z0);ctx.lineTo(x1,z1);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke();
  }
  function cast(x,z,h,w,top=0){
    line(s,x-1.278*top,z+2.778*top,x-1.278*h,z+2.778*h,w,'#000');
  }
  // Tompkins-style lawns, gravel perimeter and meandering paths.
  f.fillStyle='#b59576';f.fillRect(-110,-174,W,D);
  f.fillStyle='#71634a';f.fillRect(-106,-169,212,338);
  f.fillStyle='#818038';f.fillRect(-105.6,-168.6,211.2,337.2);
  f.save();f.beginPath();f.rect(-105.6,-168.6,211.2,337.2);f.clip();
  const grass=['#7b803e','#636e36','#9f993f','#99973a','#ac9b40','#516027','#917f39'];
  for(let i=0;i<460;i++) {
    const x=range(-110,110),z=range(-174,174);
    f.globalAlpha=.6;
    radial(f,x,z,range(5,28),range(5,25),grass[i%grass.length], 'rgba(107,121,55,0)');
  }
  f.globalAlpha=.38;f.rotate(.24);
  for(let i=-170;i<200;i+=7) {
    f.fillStyle='rgba(236,215,156,.11)';f.fillRect(i,-220,3.55,440)
  }
  f.restore();
  const walks=[];
  function walk(spec,width=3) {
    const p=new Path2D(spec);walks.push([p,width]);
    path(f,p,width+.55,'#62573b');path(f,p,width+.36,'#d7b78a');path(f,p,width,'#b79874');
  }
  walk('M-108 -119 C-81 -134 -39 -88 -6 -96 S71 -146 107 -99',4);
  walk('M-108 116 C-58 154 -45 97 -6 99 S58 136 107 102',4);
  walk('M-107 -9 C-76 -28 -52 -27 -41 -13 S-18 2 0 2 S30 -2 43 -12 S81 -16 107 -3',3.3);
  walk('M-89 170 C-64 143 -86 104 -79 64 S-78 3 -91 -23 S-58 -64 -62 -104 S-86 -148 -56 -170',3.5);
  walk('M49 -170 C25 -138 87 -121 74 -81 S36 -29 84 1 S64 85 61 108 S51 154 94 170',3.5);
  walk('M-9 -161 C-36 -158 -52 -135 -38 -106 S-10 -66 -29 -34 S-31 16 -41 34 S-56 77 -35 105 S-50 150 -40 170',2.45);
  walk('M38 -170 C-9 -128 53 -118 39 -71 S28 -25 36 -11 S51 37 31 66 S38 128 25 170',2.45);
  walk('M-107 -68 C-71 -60 -59 -38 -28 -52 S63 -73 107 -65',2.25);
  walk('M-107 65 C-40 90 -55 48 -10 49 S81 77 103 58',2.25);
  const exclusion=canvas(W*2,D*2),ex=exclusion.getContext('2d',{willReadFrequently:true});
  ex.setTransform(2,0,0,2,W,D);
  for(const [p] of walks)path(ex,p,5.1,'#000');
  const exclude=ex.getImageData(0,0,2*W,2*D).data;
  function inPath(x,z){
    return exclude[(Math.floor(x*2+W)+Math.floor(z*2+D)*W*2)*4+3]>127;
  }
  // Irregular pool with an inset waterfront and stone quay.
  const pools=[];
  function pond(x,z,a,b,ang) {
    let p=new Path2D();
    for(let i=0;i<=100;i++){
      const d=tau*i/100,r=1+.09*sin(3*d)+.13*sin(4*d)+.04*cos(9*d+.5);
      const u=a*cos(d)*r,v=b*sin(d)*r;
      p[i?'lineTo':'moveTo'](x+cos(ang)*u-sin(ang)*v,z+sin(ang)*u+cos(ang)*v);
    }
    p.closePath();pools.push(p);
    path(f,p,5,'#51592f');path(f,p,4.2,'#b09a77');path(f,p,1,'#615343');
    f.save();f.clip(p);
    const water=f.createLinearGradient(x-a,z-b,x+a,z+b);
    water.addColorStop(0,'#1f3633');water.addColorStop(.4,'#405f5e');water.addColorStop(.6,'#7c8b7b');water.addColorStop(1,'#e1ba7b');
    f.fillStyle=water;f.fill(p);
    for(let i=0;i<2400;i++){
      const u=x+range(-a*1.35,a*1.35),v=z+range(-b*1.35,b*1.35);
      line(f,u,v,u+range(.4,2),v,.12,rnd()>.45?'#ffdb8d49':'#1c30332e');
    }
    path(f,p,3,'#212f31a5');
    f.restore();
  }
  pond(66,28,16,24,-.2);pond(-54,-78,16,13,.4);
  function inPool(x,z){return pools.some(p=>f.isPointInPath(p,(x+110)*U,(z+174)*U))}
  for(const [x,z,r] of [[-34,103,7],[73,-84,8],[-82,64,7],[33,-15,6],[-42,-13,6]]) {
    disk(f,x,z,r+.8,'#685234');disk(f,x,z,r+.6,'#ceb28b');disk(f,x,z,r,'#ae906d');
    disk(f,x,z,r*.62,'#837258');disk(f,x,z,r*.58,'#bdaa84');disk(f,x,z,r*.5,'#495f56');
    disk(f,x,z,r*.41,'#8e9984');disk(f,x,z,r*.3,'#abc3ab');disk(f,x,z,r*.12,'#665b42');
  }
  // Warm, porous promenade. The fine gravel layer repeats every four metres.
  f.fillStyle='#867053';f.fillRect(-7.3,-174,14.6,D);
  f.fillStyle='#ddbd94';f.fillRect(-7.15,-174,14.3,D);
  const road=f.createLinearGradient(-7,0,7,0);
  const shades=paris?['#a17a53','#c4a378','#cfb088','#d8b88b','#c79e72','#976f4d']:
    ['#796755','#948571','#a19481','#ada08c','#9a8874','#766453'];
  [0,.05,.29,.6,.9,1].forEach((stop,i)=>road.addColorStop(stop,shades[i]));
  f.fillStyle=road;f.fillRect(-6.9,-174,13.8,D);
  for(let i=0;i<500;i++){
    const x=range(-6.1,6.1);radial(f,x,range(-174,174),range(.18,.95),range(.5,6),i%2?'#69463010':'#fcddad1a');
  }
  for(const side of [-1,1]) {
    for(let i=-174;i<174;i+=1.3)line(f,side*6.92,i,side*7.2,i,.056,'#725239');
    for(let i=0;i<4300;i++){
      const x=side*(6.85-4*rnd()**8);f.fillStyle=i%2?'#925a3090':'#eec77690';
      f.fillRect(x,range(-174,174),range(.04,.18),range(.04,.17));
    }
    for(const z of [-46,46]){
      // The four gold supports in the scene share a single, soft contact shadow mask.
      s.lineCap='round';
      const poleShadow=s.createLinearGradient(side*19,z,side*19-105,z+228);
      poleShadow.addColorStop(0,'#000000d8');poleShadow.addColorStop(.29,'#000000ac');poleShadow.addColorStop(1,'#00000033');
      line(s,side*19,z,side*19-105,z+228,4.4,poleShadow);
      s.lineCap='butt';
      disk(f,side*19,z,4.6,'#695539');disk(f,side*19,z,4.2,'#c6ad85');disk(f,side*19,z,3.3,'#776855');
      radial(f,side*19,z,4,4,'#211818');
    }
  }
  if(paris){
    for(const s of [-1,1]){
      f.fillStyle='#748448';f.fillRect(7.5*s,-174,7.8*s,348);
      for(let z=-173;z<174;z+=2.2){
        line(f,7.08*s,z,7.41*s,z,.045,'#634629');
        for(let i=0;i<18;i++)disk(f,s*range(7.55,15),range(z,z+2),range(.03,.13),'#bdc27661');
      }
    }
  }
  const trees=[];
  const poleFree=(x,z)=>Math.abs(Math.abs(x)-19)>5||Math.abs(Math.abs(z)-46)>5;
  function tree(x,z,h,kind){
    const w=h*range(.82,1.05); const type=kind??Math.floor(rnd()*4);
    trees.push({x,z,w,h,type,mirror:rnd()<.5?-1:1,rot:range(-.37,.37),tint:range(.77,1.1)});
    radial(f,x,z,w*.68,w*.61,'rgba(32,34,11,.65)');
    radial(f,x,z,w*.28,w*.25,'rgba(35,21,13,.78)');
    disk(f,x,z,.13*w,'#463620');
  }
  for(const side of [-1,1]) {
    for(let i=-12;i<=12;i++) {
      let x=side*(paris?17.5:range(12.1,14.1)), z=i*13.4-5+range(-1.5,1.5);
      if(side===1&&i===-1) z-=5;
      if(poleFree(x,z)&&!inPath(x,z))tree(x,z,paris?range(8.3,10.4):range(8.7,12.8),((i+12)*(side===1?3:1)+(side+1))%4);
    }
    for(let i=-12;i<=12;i++) {
      const z=13*i+range(-2,2);
      if(!inPath(side*101,z))tree(side*101,z,range(9,15));
    }
  }
  for(let i=0;i<1700&&trees.length<375;i++){
    const x=range(22,99)*(rnd()<.5?-1:1),z=range(-161,161);
    if(!poleFree(x,z)||inPath(x,z)||inPool(x,z))continue;
    const h=range(7,17.4);
    if(trees.every(t=>(t.x-x)**2+(t.z-z)**2>((t.h+h)*.37)**2))tree(x,z,h);
  }
  // Single baked mesh for all promenade furniture and ornamental planting.
  const pos=[],rgb=[];
  const colorCache={};
  function color(col,light) {
    const c=colorCache[col]||(colorCache[col]=new T.Color(col));
    rgb.push(c.r*light,c.g*light,c.b*light);
  }
  function tri(a,b,c,col,light=.8) {
    pos.push(...a,...b,...c);color(col,light);color(col,light);color(col,light);
  }
  function quad(a,b,c,d,col,light){
    tri(a,b,c,col,light);tri(a,c,d,col,light);
  }
  function cube(x,y,z,w,h,d,c) {
    const l=x-w*.5,r=x+w*.5,n=z-d*.5,q=z+d*.5,t=y+h*.5,b=y-h*.5;
    const A=[l,t,n],B=[r,t,n],C=[r,t,q],E=[l,t,q],F=[l,b,n],G=[r,b,n],H=[r,b,q],J=[l,b,q];
    quad(A,B,C,E,c,1.47);quad(E,C,H,J,c,.57);quad(A,E,J,F,c,.49);
    quad(A,F,G,B,c,1.08);quad(B,G,H,C,c,1.12);
  }
  function ring(x,z,y,r1,h,r2,c,n=8){
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n,l=.52+.92*Math.max(0,cos((a+b)*.5+.95));
      quad([x+r1*cos(a),y,z+r1*sin(a)],[x+r1*cos(b),y,z+r1*sin(b)],
        [x+r2*cos(b),y+h,z+r2*sin(b)],[x+r2*cos(a),y+h,z+r2*sin(a)],c,l)
    }
  }
  if(paris) for(const side of [-1,1]){
    for(let i=-6;i<=6;i++){
      const z=24*i+6;
      // Narrow flower borders. Each rosette is a cupped corolla nestled
      // in its own green mound rather than a tube suspended above a box.
      for(let j=0;j<44;j++){
        const a=z+j*.405,x=side*range(11.04,11.44);
        if(inPath(x,a))continue;
        const h=range(.26,.46),w=range(.21,.32);
        const c=['#638035','#44592b','#637034','#455b2e'][j%4];
        ring(x,a,0,w,h,.10,c,5);
        ring(x,a,h-.042,.044,.094,.132,pickFlower(),4);
        tri([x-.12,h+.06,a-.1],[x+.12,h+.06,a-.1],[x,h+.07,a+.10],'#eec262',1.22);
        radial(f,x,a,.45,.48,'#29260eee');
        cast(x,a,h,.37);
      }
    }
    function pickFlower(){return ['#da494a','#f38685','#f8dfaa','#c16e94'][Math.floor(rnd()*4)]}
  }
  const iron='#26302b', bronze='#635543';

  function lamp(x,z) {
    lights.push([x,z]);
    const levels=[
      [0,.24,iron],[.12,.24,iron],[.2,.17,iron],[.74,.12,iron],[.76,.14,bronze],[.82,.14,iron],
      [.95,.089,iron],[3.46,.06,iron],[3.53,.1,bronze],[3.59,.1,iron],[3.68,.17,iron],
      [3.74,.135,'#edc688'],[4.13,.205,'#efca8a'],[4.14,.255,iron],[4.18,.255,iron],[4.34,.065,bronze],
      [4.51,0,bronze]];
    for(let i=1;i<levels.length;i++){
      const [y,r,c]=levels[i-1],[y2,r2]=levels[i];if(i===11)continue;ring(x,z,y,r,y2-y,r2,c,6)
    }
    for(let i=0;i<6;i++) {
      const a=i*tau/6,dx=cos(a),dz=sin(a);
      const strip=(r,y,w)=>[x+r*dx+w*dz,y,z+r*dz-w*dx];
      quad(strip(.15,3.73,.014),strip(.15,3.73,-.014),strip(.219,4.14,-.014),strip(.219,4.14,.014),iron,.7)
    }

    radial(f,x,z,.7,.7,'#210f0ee6');
    cast(x,z,3.72,.155);cast(x,z,.92,.29);cast(x,z,4.3,.46,3.68);
  }
  function bench(side,z){
    const x=side*9.78;seats.push([x,z]);
    const slats=paris?['#354936','#34412e','#465939']:['#754c34','#94684b','#825939'];
    for(let i=0;i<6;i++)cube(x+side*(i*.087-.22),.49,z,.078,.049,2.13,slats[i%3]);
    for(let i=0;i<5;i++)cube(x+side*(.28+i*.026),.595+i*.106,z,.05,.093,2.13,slats[i%3]);
    for(const dz of [-.87,.87]){
      cube(x,.427,z+dz,.62,.08,.065,iron);
      for(const dx of [-.2,.2])cube(x+dx,.215,z+dz,.065,.43,.075,iron);
      cube(x+side*.37,.702,z+dz,.073,.68,.069,iron);
      cube(x,.726,z+dz,.74,.05,.062,iron);
      cube(x-side*.23,.607,z+dz,.061,.24,.055,iron);
    }
    cube(x+.284*side,.812,z,.035,.086,.32,'#c49b58');
    f.fillStyle='#ad8865';f.fillRect(x-.79,z-1.4,1.58,2.8);
    radial(f,x,z,.82,1.64,'#362419bc');
    for(let i=-1;i<=1.01;i+=.17) cast(x,z+i,.58,.21,.38);
    for(let i=0;i<5;i++){
      const h=.595+i*.106;
      line(s,x+.29*side-h*1.278,z-1+h*2.778,x+.29*side-h*1.278,z+1+h*2.778,.13,'#000');
    }
  }
  for(const side of [-1,1]) {
    for(let i=-9;i<=9;i++){
      const z=i*17.6-4.4;
      if(!inPath(side*9.69,z))lamp(side*9.69,z);
      if(!inPath(side*9.78,z-5.3))bench(side,z-5.3);
    }
    const x=side*9.18;
    let nextPost=-999;
    for(let z=-165;z<165;z+=2.2) {
      if(inPath(x,z+1.1)||Math.abs((((z+1.1+9.7)+176)%17.6+8.8)%17.6-8.8)<2.45)continue;
      if(Math.abs(z-nextPost)>.01)cube(x,.22,z,.047,.44,.047,iron);
      nextPost=z+2.2;cube(x,.22,nextPost,.047,.44,.047,iron);
      cube(x,.37,z+1.1,.035,.035,2.21,iron);
      cube(x,.12,z+1.1,.024,.024,2.21,iron);
      cast(x,z,.44,.081);
      line(s,x-.47,z+1.025,x-.47,z+3.225,.08,'#000');
    }
    // Grass silhouettes along the edging, with yellow leaves among the stems.
    for(let i=0;i<2500;i++){
      const x=side*range(7.26,9.1),z=range(-171,171);
      if(inPath(x,z)||Math.abs((((z+9.7)+176)%17.6+8.8)%17.6-8.8)<1.5)continue;
      const c=['#b5a052','#65691e','#686629','#9e9338','#444a1b'][i%5];
      const h=range(.035,.14),d=range(.009,.025);
      tri([x-d,.01,z],[x+d,.01,z+.06],[x+range(-.09,.09),h,z-.09],c,range(.62,1.08));
    }
  }
  // Fine, neutral grain blends through the full albedo map and its shadows.
  // A seamless packed tile carries the gravel normal in RG, roughness in B,
  // and albedo variation in A. The wet surfaces use separate reflector meshes.
  const heightField=new Float32Array(65536), packed=new Uint8Array(262144);
  const gravel=new Float32Array(65536);
  for(let i=0;i<65536;i++)gravel[i]=heightField[i]=rnd();
  // Rounded and chipped aggregate with colour and a matching height profile.
  // Tile the stamps through the edges. This runs once, never during a swing.
  for(let i=0;i<2280;i++){
    const x=range(0,256),y=range(0,256),r=range(.7,3.8),ratio=range(1,2.7);
    const turn=tau*rnd(),c=cos(turn),s=sin(turn),tone=range(-.49,.43);
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let k=Math.floor(x-r);k<=x+r;k++){
      const u=((k-x)*c+(j-y)*s)/r,v=(-(k-x)*s+(j-y)*c)*ratio/r;
      const t=1-u*u-v*v;
      if(t<=0)continue;
      const n=(k&255)+((j&255)<<8);
      heightField[n]=.38*heightField[n]+.64*Math.sqrt(t);
      gravel[n]=.26*gravel[n]+.37+tone-.12*(1-t);
    }
  }
  const field=(i,j)=>heightField[(i&255)+((j&255)<<8)];
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const k=4*(i+j*256),h=field(i,j);
    const dx=field(i+1,j)-field(i-1,j),dy=field(i,j+1)-field(i,j-1);
    packed[k]=Math.round(128+118*dx);packed[k+1]=Math.round(128+118*dy);
    packed[k+2]=Math.round(106+80*h+60*field(i>>1,j>>1));
    packed[k+3]=Math.min(255,Math.round(121+133*gravel[i+j*256]+18*h));
  }
  const detail=new T.DataTexture(packed,256,256);
  detail.minFilter=T.LinearMipmapLinearFilter;detail.magFilter=T.LinearFilter;
  detail.generateMipmaps=true;detail.anisotropy=4;detail.wrapS=detail.wrapT=T.RepeatWrapping;
  detail.needsUpdate=true;
  const floorTex=texture(floor,quality.value>1?6:3);
  const groundMaterial=new T.MeshStandardMaterial({map:floorTex,roughness:.79,metalness:0});
  if(!paris)groundMaterial.defines.STONE_WALK=1;
  groundMaterial.onBeforeCompile=shader=>{
    shader.uniforms.uGrain={value:detail};
    shader.uniforms.uParkQuality=quality;shader.uniforms.uParkDusk=dusk;
    shader.uniforms.uPathClock=wind;
    // Keep the strongest occlusion, so real-time shadows never multiply the bake.
    const lightChunk=T.ShaderChunk.lights_fragment_begin.replace(
      /directLight.color \*= (.*getShadow\( directionalShadowMap.*);/,
      'parkLit = $1; directLight.color *= parkLit;');
    shader.fragmentShader='uniform sampler2D uGrain; uniform float uParkQuality,uParkDusk,uPathClock;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        float parkBaked=clamp(2.*(1.-diffuseColor.a),0.,1.);
        diffuseColor.a=1.;
        float parkLit=1.;
        vec2 metres=(vMapUv-.5)*vec2(220.,348.);
        vec2 st=metres*.25;
        vec4 grit=texture2D(uGrain,st);
        vec4 blot=texture2D(uGrain,mat2(.191,.096,-.096,.191)*st+vec2(.31,.44));
        float patchiness=smoothstep(5.3,8.2,abs(metres.x));
        float chips=(grit.a-.774)*1.23+(blot.a-.774)*.72;
        diffuseColor.rgb*=max(.34,1.+chips*(.8+.46*patchiness));
        vec2 lip=vec2(0.);
        #ifdef STONE_WALK
          vec2 uvSlab=metres*vec2(1.11,1.76);
          vec2 pixelSize=max(fwidth(uvSlab),vec2(.002));
          uvSlab.x+=.5*mod(floor(uvSlab.y),2.);
          uvSlab+=(grit.rg-.5)*.009;
          vec2 cell=floor(uvSlab);
          float tone=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))))-.5;
          vec2 corner=fract(uvSlab)-.5;
          vec2 bevel=1.-smoothstep(vec2(.003),vec2(.016)+pixelSize, .5-abs(corner));
          float closeUp=(1.-smoothstep(.07,.38,max(pixelSize.x,pixelSize.y)))*
                        (1.-smoothstep(6.78,6.9,abs(metres.x)));
          lip=bevel*sign(corner)*closeUp;
          diffuseColor.rgb*=1.+closeUp*(.135*tone-.43*max(bevel.x,bevel.y));
        #endif
        // Soften the edges of leaf shadows as the wind moves through a crown.
        if(uParkQuality>.5){
          float penumbra=parkBaked*(1.-parkBaked);
          float sway=sin(dot(metres,vec2(.82,.93))+uPathClock*1.6);
          parkBaked+=penumbra*sway*(blot.g-.5)*1.3;
        }
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(.24+grit.b*.52+blot.b*.14+patchiness*.17,.46,.98);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 slope=(grit.xy-.5)*(.23+.045*uParkQuality)+(blot.xy-.5)*.16+lip*.21;
        normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,-slope.y));
      `).replace('#include <lights_fragment_begin>',lightChunk)
      .replace('#include <opaque_fragment>',`
        float occlusion=max(1.-parkLit,parkBaked);
        vec3 sunlit=mix(diffuseColor.rgb*(1.-uParkDusk*.36),outgoingLight*1.32,.56);
        outgoingLight=sunlit*mix(vec3(1.),vec3(.205,.225,.33),occlusion)
                    +vec3(.01,.012,.02)*occlusion;
        #include <opaque_fragment>
      `);
  };
  const plane=new T.Mesh(new T.PlaneGeometry(W,D,10,16).rotateX(-Math.PI/2),groundMaterial);
  plane.name='Promenade';plane.receiveShadow=true;park.add(plane);
  // Cylindrical bark and a full set of independent canopies, joined by local branch cards.
  const treePos=[],treeUV=[],treeRGB=[],treeIndex=[],capOffset=[];
  function crown({x,z,w,h,type,mirror,rot,tint}) {
    const near=Math.abs(x)<20;
    const trunk=h*[.038,.029,.045,.032][type];

    const add=(a,b,c,u,v,light,cap=false)=>{
      capOffset.push(cap?a*w:0,cap?c*w:0);
      treePos.push(x+a*w,h*b,z+c*w);
      treeUV.push((type+.004+u*.992)/4,.003+.994*v);
      let k=tint*light;
      treeRGB.push(k*1.12,k*.84,k*.72);
    };
    function face(){
      const i=treePos.length/3;treeIndex.push(i-4,i-3,i-2,i-2,i-3,i-1);
    }
    if(near){
      const frac=[.042,.026,.046,.032][type];
      for(let i=0;i<8;i++){
        for(const [alt,rad] of [[0,1.3],[.045,1]]){
          const alt2=alt===0?.045:.24,rad2=alt===0?1:.8;
          for(const [v,r] of [[alt,rad],[alt2,rad2]])for(const step of [i,i+1]){
            const a=tau*step/8,q=trunk*r/w;
            const barkLight=.49+.95*Math.max(0,cos(a+1.15));
            add(q*cos(a),v,q*sin(a),.5+frac*sin(a*2),.019+v*.78,barkLight);
          }
          face();
        }
      }
    }
    const count=near?4:2;
    for(let i=0;i<count;i++){
      const a=rot+i*Math.PI/count,d=cos(a),e=sin(a), scale=i===0?1:range(.84,1.04),height=i===0?1:range(.87,1.03);
      const shift=i===0?0:range(-.096,.096);
      const min=i===0||!near?0:.141;
      const tiers=near?[min,.31,.52,.78,1]:[min,1];
      for(let j=0;j<tiers.length-1;j++){
        const lo=tiers[j],hi=tiers[j+1];
        for(const v of [lo,hi]) for(const u of [0,1]){
          const side=(u-.5)*scale*mirror,
            offset=shift*Math.max(0,1-Math.abs(v-.56)*1.95),
            light=(.41+.66*v)*(1+.52*(side*d-offset*e)-.24*(side*e+offset*d))*(type===1?.8:1);
          add(side*d-offset*e,v*height,side*e+offset*d,u,v,light);
        }
        face();
      }
    }
    // A pitched pair of crowns keeps mass and dappled colour from the sky.
    const d=cos(rot),e=sin(rot);
    for(const dir of [-1,1])for(const half of [-1,1]){
      for(const row of [0,1]) for(const side of [0,.5*half]){
        const v=dir*row*.44;
        add((side*d-v*e)*.9,.80-row*.175-side*side*.755,v*d+side*e,side*dir+.5,
          .626+.374*row,.84+side*.37-row*.18,true);
      }
      face();
    }
  }
  for(const t of trees)crown(t);
  // Low planting around the allee, separate from the tall trees.
  for(const side of [-1,1]) for(let i=-9;i<10;i++) {
    const z0=i*17.6-2.1, x0=side*(paris?13.5:11.54);
    if(inPath(x0,z0)||rnd()<.17)continue;
    const type=rnd()<.6?0:2;
    for(let n=0;n<6;n++) {
      const x=x0+range(-.34,.34), z=z0+n*.97;
      if(inPath(x,z))continue;
      const h=range(.65,1.08),w=h*range(1.7,2.4);
      radial(f,x,z,1.72,1.67,'#1c1e0fce');
      disk(s,x-.69,z+1,.89,'#000');
      for(const dt of [-1,1]){
        const a=range(.72,1.11)*dt;
        for(const v of [0,1]) for(const u of [0,1]){
          const r=(u-.5)*w,l=.085+.46*v;
          treePos.push(x+r*cos(a),v*h,z+r*sin(a));capOffset.push(0,0);
          treeUV.push((type+.036+u*.928)/4,.454+.544*v);treeRGB.push(l,l*.96,l*.76);
        }
        const idx=treePos.length/3;treeIndex.push(idx-4,idx-3,idx-2,idx-2,idx-3,idx-1);
      }
    }
  }
  // Each tree on the promenade has a distinct crown supporting structure.
  // The limbs are tapered, locally oriented, then packed with the close props.
  const up=new T.Vector3(0,1,0);
  function limb(a,b,r0,r1,hue,n) {
    const axis=b.clone().sub(a).normalize(),side=axis.clone().cross(up).normalize();
    const across=axis.clone().cross(side);
    let v0,v1;
    for(let i=0;i<=n;i++){
      const d=tau*i/n,off=side.clone().multiplyScalar(cos(d)).addScaledVector(across,sin(d));
      const q0=a.clone().addScaledVector(off,r0).toArray(),q1=b.clone().addScaledVector(off,r1).toArray();
      if(i)quad(v0,v1,q1,q0,hue,.45+.6*Math.max(0,off.x*.48+off.y*.36-off.z));
      v0=q0;v1=q1;
    }
  }
  for(const {x,z,w,h,type,rot} of trees)if(Math.abs(x)<20){
    const col=['#563928','#71503a','#412f24','#624336'][type];
    const point=(d,l,y)=>new T.Vector3(x+cos(d)*l*w,y*h,z+sin(d)*l*w);
    const arms=3+Math.floor(rnd()*3);
    for(let i=0;i<arms;i++){
      const d=rot+i*tau/arms+range(-.34,.34),e=d+range(-.61,.61);
      const start=range(.166,.25),rise=range(.085,.16);
      const base=point(d,0,start);
      const joint=point(d,range(.08,.15),start+rise),end=point(e,range(.165,.23),start+rise+.12);
      limb(base,joint,.021*h,.012*h,col,5);
      limb(joint,end,.0125*h,.003*h,col,4);
      limb(joint,point(e+.84,.165,start+rise+.15),.009*h,.002*h,col,4);
      limb(point(d,.026,.057),point(d+.08,.113,-.004),.027*h,.005*h,col,4);
    }
  }
  // Arrange triangles in contiguous 12 m stretches. Changing the visible
  // band never rebuilds geometry or transfers new buffers to the GPU.
  const sector=z=>Math.max(0,Math.min(28,Math.floor((z+174)/12)));
  function packedProps() {
    const bins=Array.from({length:29},()=>[]),start=[0],packed=new T.BufferGeometry();
    for(let i=0;i<pos.length;i+=9)bins[sector((pos[i+2]+pos[i+5]+pos[i+8])/3)].push(i);
    const points=new Float32Array(pos.length),colours=new Uint8Array(rgb.length);
    let k=0;
    for(const entries of bins){
      for(const i of entries)for(let j=i;j<i+9;j++){
        points[k]=pos[j];colours[k++]=Math.min(255,Math.round(255*rgb[j]));
      }
      start.push(k/3);
    }
    packed.setAttribute('position',new T.BufferAttribute(points,3));
    packed.setAttribute('color',new T.BufferAttribute(colours,3,true));
    packed.userData.starts=start;
    pos.length=rgb.length=0;
    return packed;
  }
  const props=packedProps(),propMat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  const furniture=new T.Mesh(props,propMat);
  furniture.name='Lamps and benches';park.add(furniture);
  furniture.castShadow=true;
  // Frosted fluted glass, a warm core, and a soft halo just ahead of the glass.
  const glass=canvas(128,64),gc=glass.getContext('2d');
  const g=gc.createLinearGradient(0,0,0,64);
  for(const [k,v] of [[0,'#a95721'],[.21,'#ffd582'],[.43,'#fffcef'],[.63,'#fff2ab'],[1,'#c06418']])g.addColorStop(k,v);
  gc.fillStyle=g;gc.fillRect(0,0,128,64);
  for(let x=0;x<128;x+=4) {gc.fillStyle='#ffae5063';gc.fillRect(x,0,1,64)}
  const emitMap=texture(glass,1);
  const lanternMat=new T.MeshStandardMaterial({color:0xb4a38a,metalness:.1,roughness:.3,
    emissive:0xffe6bc,emissiveMap:emitMap,emissiveIntensity:0});
  const lanterns=new T.InstancedMesh(new T.CylinderGeometry(.205,.135,.39,6,1,true,Math.PI/2),
    lanternMat,lights.length);
  const glowTile=canvas(96,96),tc=glowTile.getContext('2d');
  const glowGrad=tc.createRadialGradient(48,48,1,48,48,47);
  for(const [k,v] of [[0,1],[.12,.8],[.23,.37],[.5,.09],[1,0]])glowGrad.addColorStop(k,'rgba(255,255,255,'+v+')');
  tc.fillStyle=glowGrad;tc.fillRect(0,0,96,96);
  const bloomTex=texture(glowTile,1), glowPoints=[];
  const haloMat=new T.PointsMaterial({color:0xffaa48,size:2.55,transparent:true,
    map:bloomTex,depthWrite:false,blending:T.AdditiveBlending});
  haloMat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n mvPosition.z+=.31;gl_Position=projectionMatrix*mvPosition;');
  };
  const spillMat=new T.MeshBasicMaterial({map:bloomTex,color:0xffac56,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,blending:T.AdditiveBlending});
  const spill=new T.InstancedMesh(new T.PlaneGeometry(10.3,11.8).rotateX(-Math.PI/2),spillMat,lights.length);
  const mat4=new T.Matrix4();
  lights.forEach(([x,z],i)=>{
    glowPoints.push(x,3.935,z);
    lanterns.setMatrixAt(i,mat4.makeTranslation(x,3.935,z));
    spill.setMatrixAt(i,mat4.makeTranslation(x,.027,z));
  });
  const bulbs=new T.BufferGeometry();
  bulbs.setAttribute('position',new T.Float32BufferAttribute(glowPoints,3));
  const halos=new T.Points(bulbs,haloMat);
  park.add(lanterns,halos,spill);
  // A compact silhouette replaces individual slats, balusters and leaves at height.
  for(const [x,z] of lights){
    cube(x,1.87,z,.16,3.74,.16,iron);
    cube(x,4.21,z,.45,.16,.45,iron);
  }
  for(const [x,z] of seats){
    cube(x,.41,z,.53,.2,2.13,'#34412e');
    cube(x+Math.sign(x)*.28,.76,z,.092,.52,2.13,'#35442b');
  }
  const lowProps=packedProps(),other=new T.BufferGeometry();
  other.setAttribute('position',lowProps.attributes.position);
  other.setAttribute('color',lowProps.attributes.color);
  const distantA=new T.Mesh(lowProps,propMat),distantB=new T.Mesh(other,propMat);
  park.add(distantA,distantB);
  // Seven birds fly two looping paths clear of the launch corridor.
  // Fold each wing at two joints, bank into each turn and glide between beats.
  const flockPos=[],flockData=[];
  function bird(i){
    const point=(x,y,z)=>{flockPos.push(x,y,z);flockData.push(i,i<4?1:-1)};
    for(const s of [-1,1]){
      const wing=[[0,.021,-.11],[.286*s,.079,-.096],[.25*s,.045,.112],
        [0,.013,.082],[.586*s,.047,.098],[.43*s,.027,.123]];
      for(const k of [0,1,2,2,3,0,1,4,5,1,5,2])point(...wing[k]);
      point(0,.01,-.262);point(.063*s,.01,-.034);point(0,-.076,.13);
      point(0,-.076,.13);point(.04*s,0,.056);point(.104*s,-.035,.243);
    }
  }
  for(let i=0;i<7;i++)bird(i);
  const birdGeo=new T.BufferGeometry();
  birdGeo.setAttribute('position',new T.Float32BufferAttribute(flockPos,3));
  birdGeo.setAttribute('birdInfo',new T.Float32BufferAttribute(flockData,2));
  birdGeo.boundingSphere=new T.Sphere(new T.Vector3(0,22,-54),85);
  const birdMat=new T.MeshBasicMaterial({color:0x49332b,side:T.DoubleSide});
  birdMat.onBeforeCompile=shader=>{
    shader.uniforms.uFlockTime=wind;
    shader.vertexShader='attribute vec2 birdInfo; uniform float uFlockTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float i=birdInfo.x,s=birdInfo.y,t=uFlockTime;
      float phase=t*.29+s*1.12+i*.11;
      float beat=t*(20.+sin(i*7.))+i*3.;
      float glide=smoothstep(.04,.44,cos(t*1.85+i*.42));
      float b=abs(position.x);
      transformed.y+=glide*(min(.28,b)*.77*sin(beat)+max(0.,b-.28)*.96*sin(beat-.76))+.21*position.x;
      transformed.x*=1.-glide*.22*abs(sin(beat));
      float radius=21.+i*1.47;
      vec2 heading=normalize(vec2(-radius*sin(phase),34.*cos(phase)));
      transformed.xz=mat2(-heading.y,heading.x,-heading.x,-heading.y)*transformed.xz;
      transformed+=vec3(43.*s+radius*cos(phase),21.+i*.94+1.67*sin(t*.71+i*1.83),-56.+34.*sin(phase)+s*6.);
    `);
  };
  const flock=new T.Mesh(birdGeo,birdMat);flock.name='Birds';park.add(flock);
  function renderTrees(atlas) {
    const geo=new T.BufferGeometry();
    geo.setIndex(treeIndex);
    geo.setAttribute('position',new T.Float32BufferAttribute(treePos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(treeRGB,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(treeUV,2));
    geo.setAttribute('capOffset',new T.Float32BufferAttribute(capOffset,2));
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,map:texture(atlas,2),alphaTest:.45,vertexColors:true});
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uParkTime=wind;shader.uniforms.uLeafDusk=dusk;
      shader.fragmentShader='uniform float uLeafDusk; varying float vRim;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float amber=vRim*(.25+.75*(1.-diffuseColor.a))*(1.-uLeafDusk*.57);
        outgoingLight*=mix(vec3(1.),vec3(.59,.53,.70),uLeafDusk);
        outgoingLight+=amber*vec3(.66,.36,.069)*(outgoingLight.g+.097);
        #include <opaque_fragment>
      `);
      shader.vertexShader='attribute vec2 capOffset; varying float vRim; uniform float uParkTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.xz -= capOffset*(1.-smoothstep(28.,67.,cameraPosition.y));
        float sway=smoothstep(.19,.89,uv.y)*smoothstep(.20,1.8,position.y);
        float gust=.79+.52*sin(position.z*.11+uParkTime*.87);
        float breeze=sin(uParkTime*1.53+position.z*.53+position.x*.36);
        float rustle=sin(uParkTime*4.12+position.y*1.7+position.z*.46);
        transformed.x+=sway*gust*(.136*breeze+.036*rustle);
        transformed.z+=.072*sway*sin(uParkTime*.88+position.z*.15+position.y*.25);
        transformed.y+=sway*.029*rustle;
        float backlight=max(0.,dot(normalize(position-cameraPosition),vec3(.221,.266,-.938)));
        vRim=sway*backlight*backlight*(1.+.13*gust*rustle);
      `);
    };
    const foliage=new T.Mesh(geo,mat);foliage.name='Maples and beeches';park.add(foliage);
    const sw=atlas.width/4;
    for(const {x,z,w,h,type,mirror} of trees){
      s.save();
      s.transform(.908*mirror,.418*mirror,1.278,-2.778,x,z);
      s.drawImage(atlas,type*sw,0,sw,atlas.height,-w*.5,-h,w,h);s.restore();
    }
    s.globalCompositeOperation='source-in';s.fillStyle='#16142a';s.fillRect(-110,-174,W,D);
    f.save();f.globalCompositeOperation='destination-out';f.globalAlpha=.5;f.drawImage(shade,-110,-174,W,D);f.restore();
    shade.width=shade.height=1;
    floorTex.needsUpdate=true;
    treePos.length=treeIndex.length=treeUV.length=treeRGB.length=capOffset.length=0;
  }
  function loadFoliage(img) {
    const atlas=canvas(2048,684),ctx=atlas.getContext('2d',{willReadFrequently:true});
    // Trim lens margins, align the four roots, remove the white studio backdrop.
    for(const [type,center,width] of [[0,270,563],[1,820,522],[2,1355,538],[3,1910,540]]){
      ctx.drawImage(img,center-width/2,4,width,695,type*512,0,512,684);
    }
    const data=ctx.getImageData(0,0,atlas.width,atlas.height),p=data.data;
    for(let i=0;i<p.length;i+=4) {
      const key=Math.min(p[i],p[i+1],p[i+2]),alpha=Math.max(0,Math.min(1,(220-key)/112));
      if(alpha<1){
        p[i+3]*=alpha;
        if(alpha>0)for(let k=0;k<3;k++)p[i+k]=Math.max(14,(p[i+k]-251*(1-alpha))/alpha);
      }
    }
    ctx.putImageData(data,0,0);
    renderTrees(atlas);
  }
  function fallback() {
    const atlas=canvas(1024,320),ctx=atlas.getContext('2d');
    for(let i=0;i<4;i++) {
      const x=256*i+128;
      line(ctx,x,320,x,93,15,'#332114');
      for(let j=0;j<800;j++){
        const a=tau*rnd(),r=120*Math.sqrt(rnd());
        const l=Math.round(25+8*cos(a)+range(-5,5));
        disk(ctx,x+cos(a)*r*.9,135+sin(a)*r,range(2,13),'hsl(72,40%,'+l+'%)');
      }
    }
    renderTrees(atlas);
  }
  function tick(time,camera) {
    wind.value=time;
    // Keep details on the ground, skip these draws entirely beyond the park.
    if(camera&&camera.position){
      const {z,y}=camera.position;
      park.visible=fx.paris||fx.jumping||!(z< -182&&y<420);
      const q=quality.value,h=Math.max(0,Math.abs(z)-174),dist=Math.hypot(y,h);
      const show=dist<155+q*36,nearby=dist<34+q*31;
      const radius=37+q*22;
      const first=nearby?sector(z-radius):0,last=nearby?sector(z+radius)+1:0;
      const high=props.userData.starts,low=lowProps.userData.starts;
      furniture.visible=nearby;
      props.setDrawRange(high[first],high[last]-high[first]);
      distantA.visible=show&&first>0;distantB.visible=show&&last<29;
      lowProps.setDrawRange(0,low[first]);other.setDrawRange(low[last],low[29]-low[last]);
      flock.visible=dist<215;
      const power=T.MathUtils.smoothstep(dusk.value,.10,.77);
      lanternMat.emissiveIntensity=.33+power*3.1;
      haloMat.opacity=.075+power*.77;spillMat.opacity=.012+power*.26;
      lanterns.visible=show;halos.visible=dist<135+q*54;
      spill.visible=power>.025&&dist<105+q*26;
    }
  }
  tick.ready=new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{try{loadFoliage(img)}catch(err){console.warn('Tree texture',err);fallback()}resolve()};
    img.onerror=()=>{fallback();resolve()};
    img.src=window.PARK_TREE_IMAGE||'trees.webp';
  });
  return tick;
};
})();
