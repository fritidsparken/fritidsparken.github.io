/* Third-person character rig. Coordinates in metres, front at local -Z.
   Individually shaped pieces are batched once per moving joint. */
window.makeAthlete=function makeAthlete(scene,fx,person='leo',assets={}){
  const T=THREE,F=person==='mila',V=(...x)=>new T.Vector3(...x),C=x=>new T.Color(x);
  const {sin,cos,sqrt,PI,abs,min,max}=Math,TAU=2*PI;
  const mix=(a,b,q)=>a+(b-a)*q,clamp=x=>max(0,min(1,x)),S=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
  let seed=F?4126:656;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const vary=(a,b)=>mix(a,b,rnd());
  const joints=[];
  function joint(parent,name,x=0,y=0,z=0){
    const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);joints.push(g);return g;
  }
  const root=joint(scene,F?'Mila':'Leo'),hips=joint(root,'Bäcken'),chest=joint(hips,'Bröstkorg',0,.064,0);
  const head=joint(chest,'Huvud',0,.516,-.012),tail=joint(head,'Hår',0,.193,.085);
  // A single physically lit mesh per rigid link. Small details share the same draw.
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.015});
  // Pixel-filtered crossed yarn and fabric flecks stay stable as the drone pulls out.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vStitch;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vStitch=position;');
    shader.fragmentShader='varying vec3 vStitch;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=vStitch*870.;
      float texel=max(length(dFdx(p)),length(dFdy(p)));
      float woven=sin(p.x+p.z+.4*sin(p.y))*sin(p.y*1.21);
      float wash=sin(0.152*p.y+sin(.032*p.x))*cos(.085*(p.x+p.z));
      float blue=smoothstep(.01,.08,diffuseColor.b-diffuseColor.r);
      diffuseColor.rgb*=1.+(.05+.065*blue)*woven*(1.-smoothstep(.85,3.8,texel))
                           +.067*blue*wash*(1.-smoothstep(8.,20.,texel));
    `);
  };
  // Backlit fibres and warm bounce give the clothing a soft edge without
  // a second shell pass. Geometric creases retain their original occlusion.
  const dye=mat.onBeforeCompile;
  mat.onBeforeCompile=shader=>{
    dye(shader);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float grain=smoothstep(.01,.08,diffuseColor.b-diffuseColor.r);
        roughnessFactor=clamp(.65+.2*grain+.043*wash,.52,.94);
      `)
      .replace('#include <opaque_fragment>',`
        vec3 eyeDir=normalize(vViewPosition);
        float edge=1.-clamp(dot(eyeDir,normal),0.,1.);
        float key=clamp(dot(normal,directionalLights[0].direction)*.5+.5,0.,1.);
        float grazing=edge*edge*(.5+.5*edge)*(.3+1.25*key);
        outgoingLight+=sqrt(max(diffuseColor.rgb,vec3(.008)))*grazing*vec3(.29,.215,.168);
        #include <opaque_fragment>
      `);
  };
  const shade=(lit,k)=>C(lit).multiplyScalar(k);
  function push(g,geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const b=g.userData.build||(g.userData.build={p:[],n:[],c:[],ix:[]});
    const p=geo.attributes.position,n=geo.attributes.normal,color=geo.attributes.color;
    const base=b.p.length/3,rot=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
    const a=V(),l=C(col);
    for(let i=0;i<p.count;i++){
      a.fromBufferAttribute(p,i).applyQuaternion(rot);b.p.push(a.x+x,a.y+y,a.z+z);
      a.fromBufferAttribute(n,i).applyQuaternion(rot);b.n.push(a.x,a.y,a.z);
      const v=color?color.getX(i):1;
      b.c.push(v*l.r,v*l.g,v*l.b);
    }
    if(geo.index)for(const i of geo.index.array)b.ix.push(i+base);
    else for(let j=0;j<p.count;j++)b.ix.push(j+base);
    geo.dispose();
  }
  function oval(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,n=12){
    push(g,new T.SphereGeometry(1,n,Math.max(5,n*.62|0)).scale(w,h,d),c,x,y,z,rx,ry,rz);
  }
  function cord(g,c,r,pts,s=6,n=0){
    const p=new T.CatmullRomCurve3(pts.map(k=>V(...k)),false,'centripetal');
    push(g,new T.TubeGeometry(p,n||Math.max(4,pts.length*2),r,s,false),c);
  }
  // Loft profiles rise from soles to waist, and neckline to crown.
  function loft(g,c,rows,count=24,warp=null,open=0){
    const pos=[],rgb=[],idx=[];
    for(let i=0;i<rows.length;i++){
      const [y,rx,rz,z=0,x=0,light=1]=rows[i];
      for(let j=0;j<=count;j++){
        const a=PI+open+(TAU-2*open)*j/count,q=sin(a),t=cos(a);
        const point=[x+rx*q,y,z+rz*t,light];
        if(warp)warp(point,a,i,q,t);
        pos.push(point[0],point[1],point[2]);rgb.push(point[3]);
        if(i>0&&j>0){const k=i*(count+1)+j,l=k-count-1;idx.push(l-1,l,k-1,l,k,k-1)}
      }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,1));geo.computeVertexNormals();
    if(!open){
      const N=geo.attributes.normal;
      for(let i=0;i<rows.length;i++){
        const j=i*(count+1),k=j+count;
        const norm=V().fromBufferAttribute(N,j).add(V().fromBufferAttribute(N,k)).normalize();
        N.setXYZ(j,norm.x,norm.y,norm.z);N.setXYZ(k,norm.x,norm.y,norm.z);
      }
    }
    push(g,geo,c);
  }
  function rib(g,c,y,w,d,h,z=0){
    loft(g,c,[[y-h*.5,w*.989,d*.986,z,0,.7],[y-h*.38,w,d,z],[y+h*.37,w,d,z],[y+h*.5,w*.986,d*.98,z,0,.88]],28);
  }
  function textile(k,a,i,q,t){
    const h=k[1],v=sin(7*a+h*10)*.45+sin(4*a-h*7)*.55;
    const wr=sin(h*87+2.6*sin(a*2+h*6)+a);
    const r=1+v*.025+wr*.015;
    k[0]*=r;k[2]*=r;k[1]+=.0028*v;
    // Stacked creases have a wide softened lit side and a tighter valley.
    k[3]*=.952+.103*v+.068*wr+.024*cos(22*a)-.081*max(0,-wr)**3;
  }
  const ivory=0xf9efdb,ink=0x172b43,teal=0x095759,edge=0x043f44,metal=0xd7e2e2;
  const denim=F?0x7995ad:0x243b59,stitch=F?0xe5ddd1:0xe6b27a,sole=0xefe9d9;
  const hair=F?0x291e1a:0x39251c,dark=0x180f11;
  // Sample an average warm midtone from the supplied model portrait, retaining
  // a calibrated base for scenes without a portrait or a readable image.
  const skin=C(F?0xab694b:0xc4865f);
  if(assets.portrait?.image&&typeof document!=='undefined'){
    try{
      const c=document.createElement('canvas');c.width=c.height=72;
      const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(assets.portrait.image,0,0,72,72);
      const px=ctx.getImageData(12,1,48,57).data;let r=0,g=0,b=0,n=0;
      for(let i=0;i<px.length;i+=4){
        if(px[i]>96&&px[i]<240&&px[i]>1.21*px[i+1]&&px[i+1]>1.12*px[i+2]&&px[i+1]>55&&px[i+3]>210){
          r+=px[i];g+=px[i+1];b+=px[i+2];n++;
        }
      }
      if(n>6)skin.lerp(new T.Color().setRGB(r/(255*n),g/(255*n),b/(255*n),T.SRGBColorSpace),.31);
    }catch{}
  }
  const lip=F?0xa3504b:0x995042,shadeSkin=shade(skin,.68),neck=F?.051:.057;
  const waist=F?.149:.155,shoulder=F?.173:.19;
  // Waist, belt loops, rear yoke, patch pockets and contrast stitching.
  loft(hips,denim,[[-.079,.047,.05,0,0,.51],[-.064,.117,.090,.012],[-.032,.164,.112,.009],[.025,.18,.12,.012],[.073,.17,.111],[.122,waist,.101],[.125,.001,.001]],34,textile);
  if(F)rib(hips,shade(denim,.72),.081,waist+.016,.118,.034);
  for(const s of [-1,1]){
    cord(hips,stitch,.0018,[[s*.122,.067,.078],[s*.074,.045,.112],[s*.007,.062,.123]]);
    if(F)cord(hips,shade(denim,1.22),.005,[[s*.111,.059,.085],[s*.099,.098,.082]]);
    cord(hips,stitch,.0013,[[s*.135,.031,.091],[s*.107,-.028,.105],[s*.074,-.039,.109],[s*.036,-.02,.12],[s*.035,.039,.127],[s*.135,.032,.091]],5,16);
  }
  // Jersey profile, knitted stripes, rib collar and neck.
  const profile=[
    [-.015,waist+.012,.109,.002],[-.004,waist+.017,.112,.001],[.016,waist+.017,.111],
    [.042,waist+.009,.107],[.10,waist+.004,.103],[.158,waist+.001,.101],[.223,waist+.013,.111,-.002],
    [.302,shoulder+.002,.124,-.006],[.358,shoulder+.008,.12],[.412,shoulder+.002,.109],[.441,shoulder-.019,.094],
    [.47,.099,.085],[.479,.074,.073],[.473,0,0]];
  function sample(y){
    let i=1;while(i<profile.length-2&&profile[i][0]<y)i++;
    const a=profile[i-1],b=profile[i],u=clamp((y-a[0])/(b[0]-a[0]));
    return [y,mix(a[1],b[1],u),mix(a[2],b[2],u),mix(a[3]||0,b[3]||0,u)];
  }
  const shirtWarp=(p,a,i,q,t)=>{
    textile(p,a,i,q,t);
    const hemWeight=1-S(.013,.149,p[1]);
    p[0]*=1+hemWeight*(F?-.117:.128);p[2]*=1+hemWeight*(F?-.178:.34);
    p[1]+=.009*sin(3*a+p[1]*5)*(.47-p[1])-.006*t;
    p[3]*=.9+.1*sin(4*a+p[1]*8);
  };
  const shirtRows=[];
  for(let i=0;i<=65;i++)shirtRows.push(sample(-.015+i*.0076));
  shirtRows.push([.481,.048,.045]);
  loft(chest,ivory,shirtRows,36,shirtWarp);
  if(!F){
    for(let y=.013;y<.442;y+=.037){
      const rows=[y,y+.009].map(v=>{const r=sample(v);r[1]+=.0027;r[2]+=.0027;return r});
      loft(chest,ink,rows,36,shirtWarp);
    }
  }else{
    const open=.36;
    const p=profile.slice(3,13).map(([y,w,d,z])=>[y+.019,w+.021,d+.023,z||0]);
    p.push([.495,.078,.073,.001],[.478,.055,.05,.002]);
    loft(chest,teal,p,34,textile,open);
    for(const side of [-1,1]){
      const hem=p.map(([y,w,d,z])=>[side*w*sin(open),y,z-d*cos(open)-.004]);
      cord(chest,edge,.008,hem);cord(chest,0x93aa95,.002,hem.map(([x,y,z])=>[x,y,z-.007]));
      cord(chest,0x227e7e,.0028,[[side*.166,.177,-.078],[side*.144,.145,-.097],[side*.105,.11,-.115]]);
      cord(chest,0x14696a,.005,[[side*.072,.473,-.076],[side*.157,.452,-.056],[side*.186,.425,.004],[side*.14,.458,.067]]);
    }
    loft(chest,edge,[[.048,.174,.127],[.057,.184,.131],[.089,.185,.134],[.093,.176,.124]],32,null,open);
  }
  loft(chest,skin,[[.445,.065,.062],[.479,neck+.005,.059],[.516,neck,.055,-.002],[.59,.058,.068,-.011]],28);
  rib(chest,F?edge:ink,.478,.078,.073,.017);
  // Skull with a tapered jaw, cheeks, recessed temples, orbital ridges and brow.
  const W=F?.955:1;
  const skull=[
    [.006,.003,.008,-.064],[.011,.033,.031,-.052],[.023,.053,.054,-.034],[.046,.072,.077,-.012],
    [.075,.079,.090,-.004],[.096,.083,.096,.001],[.113,.081,.099,.008],[.128,.081,.101,.006],
    [.145,.084,.103,.004],[.172,.085,.102,.008],[.203,.077,.089,.009],[.228,.054,.062,.01],[.241,.002,.003,.012]];
  loft(head,skin,skull,44,(p,a,i,q,t)=>{
    p[0]*=W;
    if(t<0){
      const cheek=Math.exp(-((abs(p[0])-.042)**2/.00056))*Math.exp(-((p[1]-.091)**2/.00036));
      p[2]-=.0043*cheek;
      p[3]*=1-.115*cheek-.13*Math.exp(-((p[1]-.113)**2/.0001));
    }
  });
  const eyes=[];
  for(const s of [-1,1]){
    const x=s*.0325*W;
    oval(head,skin,s*.082*W,.089,.001,.015,.029,.017,.19);
    oval(head,shadeSkin,s*.092*W,.088,-.005,.006,.018,.009,.12);
    if(F)oval(head,metal,s*.09,.069,-.01,.0046,.005,.0046);
    const eye=joint(head,'Öga',x,.114,-.0875);
    eyes.push(eye);eye.rotation.y=-s*.32;
    oval(eye,0xc0a891,0,0,0,.0165,.0067,.005);
    oval(eye,0x402c1b,0,0,-.0048,.0066,.0063,.0017);
    oval(eye,0x191519,0,0,-.006,.0034,.0042,.0012);
    oval(eye,0xfffbf3,-.0017,.0025,-.007,.0013,.0013,.0009);
    cord(eye,dark,.0013,[[s*-.016,0,0],[0,.0063,-.0043],[s*.014,.003,-.002],[s*.018,.001,0]],5,9);
    cord(eye,shadeSkin,.0009,[[s*-.015,0,0],[0,-.005,-.004],[s*.015,.0003,-.002]],5,7);
    cord(head,hair,F?.0023:.0033,[[s*.013,.132,-.094],[s*.029,.136,-.092],[s*.044,.137,-.083],[s*.057,.131,-.073]],7,11);
  }
  loft(head,skin,[[.069,.004,.002,-.093],[.073,.011,.009,-.098],[.079,.013,.012,-.103],[.084,.011,.012,-.101],[.095,.008,.01,-.095],[.128,.006,.004,-.092]],18);
  for(const s of [-1,1]){
    oval(head,skin,.011*s,.077,-.1,.008,.006,.007);
    oval(head,shadeSkin,.009*s,.073,-.104,.0043,.002,.003);
  }
  cord(head,lip,.003,[[.023,.055,-.088],[.009,.053,-.093],[0,.052,-.094],[-.009,.053,-.093],[-.023,.055,-.088]]);
  cord(head,0x5d3426,.0023,[[.023,.055,-.089],[.012,.051,-.094],[0,.05,-.095],[-.012,.051,-.094],[-.023,.055,-.089]]);
  cord(head,lip,.0026,[[.019,.051,-.089],[0,.047,-.094],[-.019,.051,-.089]]);
  // Hairline follows the forehead and dives behind both ears.
  loft(head,hair,[[.087,.085,.108,.013],[.126,.091,.108,.011],[.17,.094,.116,.008],[.203,.087,.107,.01],[.236,.058,.07,.009],[.252,.001,.002,.011]],32,(p,a,i,q,t)=>{
    const rim=max(0,-t)**1.8;
    p[1]+=rim*[.081,.054,.022,.005,0,0][i]+.003*cos(a*7);
    if(i===0&&t<.3)p[2]+=.009;
  });
  const curlShape=new T.SphereGeometry(1,8,6);
  function tuft(g,x,y,z,r,lit){
    // Reuse a curled form across the scalp and ponytail, including the
    // fluted edge and lighter fibres. No tube per tuft or draw per strand.
    const curl=curlShape.clone(),u=curl.attributes.position;
    const c=new Float32Array(u.count);
    for(let j=0;j<u.count;j++){
      const theta=Math.atan2(u.getX(j),u.getZ(j)),h=u.getY(j);
      const rib=cos(3*theta+h*6)*(1-h*h),scale=1+.088*rib;
      c[j]=.98+.185*rib+.14*h;
      u.setXYZ(j,u.getX(j)*r*.965*scale,h*r*1.12,u.getZ(j)*r*scale);
    }
    curl.setAttribute('color',new T.BufferAttribute(c,1));
    push(g,curl,shade(hair,lit*1.16),x,y,z,.1*rnd(),rnd(),rnd());
  }
  for(let i=0;i<99;i++){
    const a=i*2.39996,y=(i+.25)/99,phi=Math.acos(y);
    const arc=phi*(1.17-.22*max(0,-cos(a))+.12*cos(a));
    const r=F?vary(.008,.013):vary(.013,.022);
    tuft(head,.086*sin(arc)*sin(a),.156+.09*cos(arc),.008+.105*sin(arc)*cos(a),r,vary(.68,1.43));
  }
  if(F){
    oval(tail,edge,0,.014,.017,.047,.041,.045);
    for(let i=0;i<88;i++){
      const t=i/88,a=2.39996*i,r=.035+.018*sin(PI*t);
      tuft(tail,r*cos(a),.037+.052*sin(PI*t)-.245*t*t,.038+.11*t+r*sin(a),vary(.017,.027),vary(.61,1.39));
    }
  }
  curlShape.dispose();
  // Canvas high-tops: a rounded asymmetric last, visible rubber tread,
  // long tongue, eyelets and six individually crossed laces per shoe.
  function trainer(g,s){
    const upper=F?0xf6f1e7:0xab2336,trim=F?0x2d8e85:0x89172c;
    function last(p,a,i,q,t){p[0]*=1-.12*t+.05*abs(q);p[0]+=.009*s*t}
    loft(g,F?0x3e615b:0x734630,[[-.093,.001,.001,-.059],[-.092,.052,.134,-.059],[-.086,.056,.136,-.059]],26,last);
    loft(g,sole,[[-.087,.056,.135,-.059],[-.082,.057,.137,-.059],[-.058,.057,.136,-.059],[-.052,.054,.134,-.059]],30,last);
    loft(g,trim,[[-.066,.0575,.137,-.059],[-.063,.0575,.137,-.059]],30,last);
    loft(g,upper,[[-.053,.055,.134,-.059],[-.04,.054,.13,-.057],[-.024,.052,.118,-.048],[-.009,.05,.101,-.031],[.025,.051,.081,-.016],[.055,.052,.068,-.006],[.07,.049,.067,-.008],[.072,.02,.018]],26,last);
    oval(g,F?ivory:sole,-s*.006,-.043,-.146,.053,.025,.048,.13);
    oval(g,trim,0,.017,-.068,.038,.071,.019,.55,0,0,16);
    // Heel tape and toe piping follow the last instead of floating above it.
    cord(g,trim,.004,[[0,-.045,.075],[0,.002,.071],[0,.031,.061],[0,.068,.059]]);
    cord(g,ivory,.0017,[[-.047,-.037,-.162],[-.031,-.023,-.163],[0,-.019,-.16],[.029,-.023,-.162],[.041,-.039,-.16]],5,10);
    for(let i=0;i<6;i++)for(const d of [-1,1]){
      const z=-.139+i*.0145,y=-.012+i*.015;
      const x=-s*.004+d*.028;
      oval(g,metal,x,y,z,.005,.005,.005,0,0,0,7);
      cord(g,ivory,.0038,[[x,y,z-.003],[-s*.004,y+.006,z-.011],[-s*.004-d*.028,y+.011,z+.007]],5,5);
    }
    for(const d of [-1,1]){
      cord(g,F?teal:sole,.0025,[[d*.047,-.024,-.115],[d*.053,.009,-.047],[d*.047,.047,.03]]);
      if(F)cord(g,teal,.0045,[[d*.052,-.014,-.072],[d*.052,.001,-.021],[d*.047,-.019,.037]]);
    }
  }
  const links=[];
  const L=.425,A=.093;
  for(const s of [-1,1]){
    const thigh=joint(hips,'Lår',s*.088),shin=joint(thigh,'Knä',0,-L),foot=joint(shin,'Vrist',0,-L);
    const arm=joint(chest,'Axel',s*shoulder,.398),elbow=joint(arm,'Armbåge',0,-.294),wrist=joint(elbow,'Handled',0,-.26);
    const grip=joint(wrist,'Fingrar',0,-.086);
    links.push({s,thigh,shin,foot,arm,elbow,wrist,grip});
    const slack=F?.008:0;
    function wash(p,a,i,q,t){
      textile(p,a,i,q,t);p[3]*=.88+.16*abs(t)+.073*sin(28*p[1]-2*a);
      if(Math.abs(p[0])>.043)p[0]+=.002*sin(a*13+p[1]*87);
    }
    const upper=[[-.456,.044,.051,-.002,0,.77],[-.439,.064+slack,.074],[-.413,.068+slack,.078],
      [-.4,.064+slack,.073,.003,0,.8],[-.383,.069+slack,.078,.002],[-.365,.068+slack,.075],
      [-.32,.069+slack,.077],[-.22,.079+slack,.091],[-.111,.087+slack,.101,.006],[-.055,.091,.106,.009],
      [0,.088,.103,.015],[.033,.076,.084,.013],[.057,.042,.054,.007]];
    const lower=[[-.407,.049,.055],[-.398,.059+slack,.067],[-.375,.061+slack,.067,.002],[-.366,.058+slack,.063,0,0,.65],
      [-.357,.066+slack,.073],[-.341,.062+slack,.066],[-.322,.056+slack,.061],[-.29,.056+slack,.061,.003],
      [-.2,.06+slack,.069,.009],[-.136,.067+slack,.076,.014],[-.08,.067+slack,.073,.005],
      [-.052,.068+slack,.07],[-.031,.066+slack,.073],[.004,.064+slack,.069],[.043,.041,.046]];
    function drape(rows){
      const samples=[rows[0]];
      for(let j=1;j<rows.length;j++){
        const a=rows[j-1],b=rows[j],n=Math.ceil((b[0]-a[0])/.014);
        for(let l=1;l<n;l++){
          const u=l/n;
          samples.push([mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u),
            mix(a[3]||0,b[3]||0,u),0,mix(a[5]||1,b[5]||1,u)]);
        }
        samples.push(b);
      }
      return samples;
    }
    loft(thigh,denim,drape(upper),28,wash);loft(shin,denim,drape(lower),28,wash);
    oval(shin,denim,0,0,-.004,.068+slack,.068,.071+slack,0,0,0,18);
    for(const [g,rows] of [[thigh,upper],[shin,lower]]){
      const seam=rows.map(([y,w,d,z=0])=>[s*(w+.001),y,z]);
      cord(g,shade(denim,.62),.0035,seam,5);
      cord(g,shade(stitch,.78),.0014,seam.map(([x,y,z])=>[x,y,z-.004]),5);
    }
    rib(shin,shade(denim,.8),-.394,.061+slack,.068,.014);
    trainer(foot,s);
    // Sleeves run over the shoulder pivot. The elbow keeps its own round cap.
    if(!F){
      loft(arm,skin,[[-.324,.012,.014],[-.296,.039,.043],[-.263,.043,.046],[-.217,.047,.059],
        [-.164,.053,.06],[-.102,.053,.058],[-.052,.05,.057]],22);
      const shirtSleeve=[[-.206,.056,.061,0,0,.49],[-.202,.068,.075],[-.182,.067,.074],[-.149,.068,.075],
        [-.077,.069,.079],[-.02,.072,.085],[.017,.065,.077],[.04,.049,.059],[.056,.016,.023],[.058,0,0]];
      loft(arm,ivory,shirtSleeve,22,textile);
      for(const y of [-.189,-.151,-.113,-.075]){
        const w=.0705+.004*(y+.17)*4;
        loft(arm,ink,[[y,w,w+.012],[y+.008,w,w+.012]],22,textile);
      }
    }else{
      loft(arm,teal,[[-.327,.049,.052],[-.302,.067,.069],[-.278,.065,.067],[-.244,.065,.07],[-.181,.069,.073],
        [-.093,.071,.076],[-.069,.074,.082],[-.03,.076,.084],[.005,.074,.085],[.045,.062,.07],[.067,.035,.038],[.072,0,0]],22,textile);
      cord(arm,0x82ad9e,.0028,[[s*.063,-.285,-.011],[s*.07,-.127,-.011],[s*.077,-.035,-.01],[s*.048,.055,-.008]]);
    }
    oval(elbow,F?teal:skin,0,0,0,F?.064:.041,F?.062:.043,F?.066:.044);
    if(F){
      loft(elbow,teal,[[-.224,.035,.04],[-.205,.044,.046],[-.193,.054,.055],[-.178,.049,.05],[-.168,.055,.056],
        [-.155,.054,.055],[-.095,.059,.063],[-.049,.064,.067],[-.012,.063,.065],[.025,.061,.063]],22,textile);
      rib(elbow,edge,-.226,.039,.041,.041);
    }else{
      loft(elbow,skin,[[-.267,.027,.031],[-.23,.028,.032],[-.191,.031,.034],[-.12,.039,.044],
        [-.076,.046,.048],[-.042,.045,.047],[-.015,.043,.046],[.017,.037,.04]],22);
    }
    if(s===1){
      if(F)rib(wrist,metal,-.003,.034,.037,.011);
      else {
        rib(elbow,0x172028,-.227,.034,.037,.031);
        oval(elbow,0x37424c,s*.031,-.226,0,.009,.023,.023);
        oval(elbow,0x0d1520,s*.038,-.226,0,.004,.02,.02);
        cord(elbow,metal,.0012,[[s*.042,-.217,.006],[s*.043,-.226,0],[s*.042,-.225,-.012]],4,4);
      }
    }
    loft(wrist,skin,[[-.106,.013,.026],[-.09,.019,.039],[-.061,.026,.043],
      [-.023,.025,.035],[.007,.027,.031],[.025,.023,.027]],20);
    const thumb=[[0,-.025,-.022],[-s*.007,-.055,-.045],[-s*.019,-.079,-.055],[-s*.027,-.094,-.054]];
    cord(wrist,skin,.012,thumb,9,10);oval(wrist,skin,...thumb[3],.011,.012,.011);
    for(let i=0;i<4;i++){
      const dz=(i-1.5)*.019,l=[.076,.081,.075,.062][i],r=[.01,.0105,.0094,.0084][i];
      const p=[[0,.006,dz],[.001,-l*.35,dz*1.1],[-s*.007,-l*.72,dz*1.17],[-s*.018,-l*.94,dz*1.2]];
      cord(grip,skin,r,p,7,9);oval(grip,skin,...p[3],r,r,r,0,0,0,7);
    }
  }
  for(const g of joints){
    const b=g.userData.build;if(!b)continue;
    const geo=new T.BufferGeometry();
    for(const [name,v] of [['position',b.p],['normal',b.n],['color',b.c]])
      geo.setAttribute(name,new T.Float32BufferAttribute(v,3));
    geo.setIndex(b.ix);geo.computeBoundingSphere();
    const m=new T.Mesh(geo,mat);
    m.name=g.name+' · yta';m.castShadow=true;m.receiveShadow=true;
    g.add(m);delete g.userData.build;
  }
  // Register each portrait by the eye line. Fade the projection out at the
  // temples so a flying camera sees a complete, shaded 3-D profile.
  if(assets.portrait?.isTexture){
    const face=head.children.find(child=>child.isMesh);
    const painted=mat.clone();
    const scan={value:new T.Vector4(F?490:503,F?151:117,F?822:815,F?794:830)};
    painted.onBeforeCompile=shader=>{
      shader.uniforms.uAthletePhoto={value:assets.portrait};shader.uniforms.uEyeLine=scan;
      shader.vertexShader='varying vec3 vSculpt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vSculpt=position;');
      shader.fragmentShader='uniform sampler2D uAthletePhoto;uniform vec4 uEyeLine;varying vec3 vSculpt;\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 src=uEyeLine.xy-vec2(vSculpt.x,vSculpt.y-.114)*uEyeLine.zw;
          vec3 albedo=texture2D(uAthletePhoto,vec2(src.x/1024.,1.-src.y/1536.)).rgb;
          float faceWeight=smoothstep(.047,.079,-vSculpt.z)*(1.-smoothstep(.15,.168,vSculpt.y));
          faceWeight*=smoothstep(.004,.023,vSculpt.y)*(1.-smoothstep(.05,.067,abs(vSculpt.x)));
          diffuseColor.rgb=mix(diffuseColor.rgb,albedo,faceWeight*.79);
        `);
    };
    face.material=painted;
  }
  // Bind the shirt hem to the hip line. Feather the lower-torso weights so
  // crouches and shoulder rotations cannot expose the waistband through cloth.
  const jersey=chest.children.find(c=>c.isMesh);
  const inverseChest={value:new T.Matrix3()},airFlow={value:new T.Vector2()};
  const matrix=new T.Matrix4(),untwist=new T.Quaternion();
  const garment=mat.clone();
  garment.onBeforeCompile=shader=>{
    mat.onBeforeCompile(shader);
    shader.uniforms.uWaist=inverseChest;shader.uniforms.uWind=airFlow;
    shader.vertexShader='uniform mat3 uWaist; uniform vec2 uWind;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        float pinned=1.-smoothstep(.047,.19,position.y);
        objectNormal=normalize(mix(objectNormal,uWaist*objectNormal,pinned));
      `)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed=mix(position,uWaist*position,pinned);
        float flap=.005*uWind.y*smoothstep(.13,.25,position.y)*(1.-smoothstep(.26,.41,position.y));
        transformed.z+=flap*sin(position.x*41.+position.y*72.-uWind.x);
      `);
  };
  jersey.material=garment;
  const grounded=new T.Quaternion(),yaw=new T.Quaternion(),up=V(0,1,0);
  const toe=new T.Quaternion(),across=V(1,0,0);
  // Footprints are measured from first contact, not from the moving pelvis.
  // A planted shoe has a constant world position while the hip passes over
  // it. During each transfer the trailing heel rises before the toe swings.
  const bulge=q=>{const x=clamp(q);return 16*x*x*(1-x)*(1-x)};
  function footPath(leg,t,d,shift){
    let target,lift,pitch;
    if(leg.s>0){
      const step=(t-.222)/.267;
      target=mix(.222,1.56,S(0,1,step));
      lift=.228*bulge(step);
      pitch=bulge(step)*(-.61+.84*clamp(step));
    }else{
      const swing=(t-.489)/.309;
      target=mix(-.214,.936,S(0,.222,t))+.79*S(0,1,swing);
      lift=.207*(1-S(.025,.222,t))+.049*bulge(t/.222)+.137*bulge(swing);
      pitch=-.39*(1-S(0,.219,t))+bulge(swing)*(-.45+.58*clamp(swing));
    }
    const contact=target-d;
    const side=leg.s*(.049+.022*S(.56,.84,t))-shift;
    leg.forward=contact;leg.side=side;leg.lift=lift;leg.pitch=pitch;
    // Leave a small knee bend even at the farthest reach of each step.
    return A+lift+sqrt(max(.001,(2*L-.006)**2-contact*contact-side*side));
  }
  function pose(progress,landTime,time,speed,m={}){
    const t=max(0,landTime),p=landTime>=0?1:clamp(progress);
    const length=m.duration||2.6,elapsed=length*p;
    const release=S(0,min(.42,length*.36),elapsed);
    const open=S(0,min(.27,length*.22),elapsed);
    const gather=1-S(0,min(.55,length*.35),length-elapsed);
    const effort=clamp((m.speed??speed)/82),air=release*(1-gather);
    const extension=clamp(.5+.5*(m.pose??.9));
    const stretch=S(.13,.41,p)*(1-S(.54,.82,p));
    const reach=bulge((p-.46)/.51);
    const phase=elapsed*3.35+.63,breath=sin(time*2.39),beat=sin(phase);
    const touchdown=bulge(t/.296),drive=bulge((t-.214)/.275),brake=bulge((t-.485)/.284);
    const run=m.runOut??1.65*sin(min(1,t/.86)*PI*.5);
    const recovery=S(.48,.86,t);
    const weight=gather*(.029*bulge(t/.225)-.033*drive+.021*brake);
    const stride=1-2*S(.004,.218,t)+1.62*S(.223,.514,t)-.62*S(.518,.82,t);
    const pulse=.23*touchdown+.102*drive+.054*brake;
    const lean=(1-recovery)*.24+pulse;
    // The salute fades back to a quiet standing pose, with a delayed glance
    // and a little spring in the ponytail at each change of direction.
    const salute=S(.98,1.67,t)*(1-S(3.77,4.72,t));
    const wave=salute*sin(8.43*(t-1.42));
    const rest=S(.86,1.15,t)*(1-salute);
    const impact=.071*sin(14*t)*S(0,.108,t)*(1-S(.3,.72,t));
    const drift=.016*sin(time*1.17)*rest;
    const shift=weight+drift;
    let centre=.868+.063*recovery-.208*touchdown-.095*drive-.056*brake;
    for(const leg of links)centre=min(centre,footPath(leg,t,run,shift));
    const pelvis=.259+.624*release+.036*stretch+.009*beat*air;
    hips.position.set(shift,mix(pelvis,centre,gather),0);
    const flightPitch=.24-.094*(1-extension)-open*(.37+.17*effort)-.124*stretch;
    const turn=.15*sin(p*4.65+.78)+.038*beat;
    chest.rotation.set(mix(flightPitch,-lean-.11*touchdown-.02,gather)+.009*breath,
      mix(turn*open,.154*stride-.113*salute+.061*wave+drift*4,gather),
      .04*beat*air-.042*salute+.018*wave-weight*1.3-drift,'YXZ');
    chest.scale.y=1+.0035*breath;
    untwist.copy(chest.quaternion).invert();
    inverseChest.value.setFromMatrix4(matrix.makeRotationFromQuaternion(untwist));
    airFlow.value.set(11*time,air*(.34+.66*effort));
    head.rotation.set(mix(-.16*(1-open)+.13*air+.056*stretch,.106*lean+.14*touchdown+.082*salute,gather)+breath*.017-impact,
      .13*sin(5.3*p)*air+.17*sin(t*1.83)*salute-.07*wave-.126*stride*gather-2.5*drift,.045*air-.051*salute+weight);
    tail.rotation.set(air*(-.61+.113*sin(time*6))+.41*touchdown-.86*impact+.17*drive,.14*sin(time*4)*air+.09*wave,.11*sin(time*3.86));
    const blink=(time+1.23)%3.66;
    for(const eye of eyes)eye.scale.y=.035+.77*S(.019,.084,abs(blink-.64));
    for(const leg of links){
      const {s,thigh,shin,foot,arm,elbow,wrist,grip}=leg;
      // Analytic two-link solution, including lateral weight transfer.
      const rise=centre-A-leg.lift;
      const radius=Math.hypot(rise,leg.side);
      const theta=Math.atan2(leg.forward,radius);
      const roll=Math.atan2(leg.side,rise);
      const beta=Math.acos(clamp(Math.hypot(radius,leg.forward)/(2*L)));
      const cycle=s*(.76*beat+.24);
      const hipFlex=mix(1.24+.38*extension+s*.044,
        .498+.62*cycle+.16*effort-.13*stretch+.44*reach,release);
      const knee=mix(1.65-1.17*extension+s*.045,
        .85-.28*cycle+.086*sin(phase+s)+.21*stretch-.23*reach,release);
      thigh.rotation.set(mix(hipFlex,theta+beta,gather),0,mix(s*(.087+.088*air),roll,gather),'ZXY');
      shin.rotation.x=-mix(knee,2*beta,gather);
      grounded.copy(thigh.quaternion).multiply(shin.quaternion).invert();
      grounded.multiply(yaw.setFromAxisAngle(up,-s*(.057+.086*recovery)));
      grounded.multiply(toe.setFromAxisAngle(across,leg.pitch));
      foot.rotation.set(-.107-.205*release+.065*s,.05*s,-s*.032);
      foot.quaternion.slerp(grounded,gather);
      const isUp=(F?-s:s)>0;
      // The arms counter the leading knee, then spread to trim the flight.
      // Shoulders swing first. Bent forearms trail the turn of the chest.
      const swept=mix(1.48,-.48*cycle-.45*stretch+.57*reach,release);
      const flyingSpread=mix(.17,.95+.16*s+.061*sin(phase)-.275*stretch+.168*effort,open);
      const armLead=-s*.69*stride*(1-recovery);
      const pull=.066+armLead+.51*touchdown+.149*drive-.21*recovery;
      const pitch=mix(swept,pull,gather)+(isUp?.33:-.05)*salute;
      const spread=mix(flyingSpread,.48+.37*touchdown+.13*drive-.28*recovery,gather);
      const rollArm=spread+(isUp?2.16:.061)*salute;
      arm.rotation.set(pitch,0,s*(rollArm+.023*sin(phase*3)*air+breath*.014),'ZXY');
      const elbowBend=mix(1.16,.411+.11*s+.21*reach,open);
      const bend=mix(elbowBend,.82+.16*armLead-.41*recovery,gather);
      elbow.rotation.set(bend,0,isUp?s*(.36*salute+.192*wave):0,'ZXY');
      wrist.rotation.set(-.07+beat*.035*air+.06*salute,s*(.36+.7*air-.3*salute),s*(.03+(isUp?.22*wave:0)));
      grip.rotation.z=-s*(.14+.7*(1-open)+.29*recovery-.24*(isUp?salute:0));
    }
  }
  pose(1,1.72,0,0);
  return {root,pose};
};
