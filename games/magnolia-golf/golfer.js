/*
 * Right-handed adult golfer. Metres, +Y up, -Z target, +X towards ball.
 * All meshes are made here. Each moving garment is a single continuous skin.
 */
(function () {
'use strict';
window.makeGolfer = function makeGolfer(T) {
  const root = new T.Group(), rad = Math.PI / 180, tau = Math.PI*2;
  root.name = 'Golfer';
  const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z), X=V(1), Y=V(0,1), Z=V(0,0,1);
  const lerp = (a,b,t)=>a+(b-a)*t, clamp=t=>Math.max(0,Math.min(1,t));
  function smooth(a,b,t) { t=clamp((t-a)/(b-a)); return t*t*(3-2*t); }
  const Q = (axis,a)=>new T.Quaternion().setFromAxisAngle(axis,a*rad);
  const rx=a=>Q(X,a), ry=a=>Q(Y,a), rz=a=>Q(Z,a);
  const moved = (v,q,x,y,z)=>V(x,y,z).applyQuaternion(q).add(v);
  const standard = (roughness,metalness=0)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
  const cloth=standard(.87), trim=standard(.46,.13), metal=standard(.29,.64);
  const shirt=0x105451, pants=0x252e43, skin=0xc38660, white=0xf5f6ef, leather=0xe6e5dd, ink=0x152636, dark=0x141b22, edge=0xb3b6b9, gold=0xefbc56;
  const colors = new Map();
  function color(c) {
    if (!colors.has(c)) colors.set(c,new T.Color(c));
    return colors.get(c);
  }

  // Compact geometry batcher. Shape profiles specify height, x/z radii, x/z offsets and local AO.
  function batch() {
    const p=[],co=[],id=[];
    function point(v,c,s=1) {
      const col=color(c);
      p.push(v.x,v.y,v.z);
      co.push(col.r*s,col.g*s,col.b*s);
    }
    function surface(rings,n,c,sample,closed=true) {
      const start=p.length/3;
      for(let j=0;j<rings;j++) for(let i=0;i<n;i++) {
        const a=start+j*n+i, b=start+j*n+(i+1)%n;
        const [v,s,col]=sample(j,i/(closed?n:n-1),i);
        point(v,col===undefined?c:col,s);
        if (j>0 && (closed||i<n-1)) id.push(a-n,a,b-n,b-n,a,b);
      }
    }
    function loft(c,rows,n=22,deform) {
      surface(rows.length,n,c,(j,u)=>{
        const [y,ax,az,x=0,z=0,shade=1]=rows[j], a=tau*u;
        const v=V(x+ax*Math.cos(a),y,z+az*Math.sin(a));
        return [v,shade*(deform ? deform(v,a,j,rows[j])??1 : 1)];
      });
    }
    function ell(c,x,y,z,ax,ay,az,q,n=14,k=10) {
      surface(k+1,n,c,(j,u)=>{
        const a=(j/k-.5)*Math.PI, b=u*tau, r=Math.cos(a);
        const v=V(ax*r*Math.cos(b),ay*Math.sin(a),az*r*Math.sin(b));
        if(q)v.applyQuaternion(q);
        return [v.add(V(x,y,z)),1-.09*(1-Math.sin(a))];
      });
    }
    // Parallel-transport the frame along curved trim, piping, laces and cap seams.
    function pipe(c,path,radius,n=7) {
      const pts=path.map(a=>Array.isArray(a)?V(...a):a);
      const frames=[]; let x;
      pts.forEach((v,i)=>{
        const y=pts[Math.min(pts.length-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
        if (!x) x=Math.abs(y.x)>.88?Z.clone():X.clone();
        const z=V().crossVectors(x,y).normalize(); x=V().crossVectors(y,z);
        frames.push([x,z]);
      });
      surface(pts.length,n,c,(j,u)=>{
        const [x,z]=frames[j], r=Array.isArray(radius)?radius[j]:radius, a=u*tau;
        return [pts[j].clone().addScaledVector(x,r*Math.cos(a)).addScaledVector(z,r*Math.sin(a)),1];
      });
    }
    function finish(parent,name,material=cloth) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(co,3));
      g.setIndex(id); g.computeVertexNormals();
      const mesh=new T.Mesh(g,material);
      mesh.name=name; mesh.castShadow=true; mesh.receiveShadow=true;
      parent.add(mesh);
      return mesh;
    }
    return {loft,ell,pipe,finish,surface};
  }

  // Position the two bones with a pole vector and skin the rounded joint in a common frame.
  // Rest heights are normalised: wrist/ankle 0, elbow/knee .5, shoulder/hip 1.
  function limb(mesh,upper,lower) {
    const g=mesh.geometry, pos=g.attributes.position, base=pos.array.slice();
    pos.setUsage(T.DynamicDrawUsage);
    const weights=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++)weights[i]=smooth(.39,.61,base[i*3+1]);
    mesh.frustumCulled=false;
    const tmp=V(),tmp2=V(),joint=V(),m0=new T.Matrix4(),m1=new T.Matrix4();
    function frame(m,a,b,side) {
      const y=b.clone().sub(a), z=side.clone(), x=V().crossVectors(y,z).normalize();
      return m.makeBasis(x,y.multiplyScalar(2),z).setPosition(joint);
    }
    return (a,b,pole)=>{
      const along=b.clone().sub(a),distance=along.length(); along.normalize();
      const side=V().crossVectors(along,pole).normalize();
      const bend=V().crossVectors(side,along);
      const d=(upper*upper-lower*lower+distance*distance)/(2*distance);
      // A soft reach limit prevents a snapping elbow near full extension.
      const k=upper*upper-d*d;
      const h=Math.sqrt(Math.max(.00016,.5*(k+Math.sqrt(k*k+.000006))));
      joint.copy(a).addScaledVector(along,d).addScaledVector(bend,h);
      frame(m0,b,joint,side); frame(m1,joint,a,side);
      for(let i=0,j=0;i<pos.count;i++,j+=3) {
        const w=weights[i];
        tmp.set(base[j],base[j+1]-.5,base[j+2]);
        if(w===1)tmp.applyMatrix4(m1);
        else if(w===0)tmp.applyMatrix4(m0);
        else tmp.applyMatrix4(m0).lerp(tmp2.set(base[j],base[j+1]-.5,base[j+2]).applyMatrix4(m1),w);
        pos.setXYZ(i,tmp.x,tmp.y,tmp.z);
      }
      pos.needsUpdate=true;
      g.computeVertexNormals();
    };
  }

  function shoe(s) {
    const m=batch(), sole=0x233440;
    const shape=(v,a)=>{
      v.z*=1-.14*Math.cos(a*2)+.07*Math.cos(a);
      v.z+=s*.006*Math.cos(a);
      return 1;
    };
    m.loft(sole,[[.001,.129,.047,.061,0,.65],[.006,.145,.05,.061],[.017,.148,.05,.061]],28,shape);
    m.loft(leather,[[.011,.145,.049,.061,0,.7],[.018,.15,.051,.061],[.03,.15,.052,.061],[.038,.144,.051,.06],[.041,.139,.05,.06]],30,(v,a)=>{
      v.y+=.007*Math.max(0,Math.cos(a)); return shape(v,a);
    });
    m.loft(white,[[.032,.145,.05,.06],[.053,.145,.051,.06],[.068,.137,.049,.054],[.08,.12,.046,.041],[.09,.092,.044,.017],[.108,.073,.043,-.004],[.115,.063,.04,-.006],[.112,.045,.036,-.006,0,.42]],30,(v,a,j)=>{
      v.y+=.012*Math.cos(a)*(j>3?1:0); return shape(v,a);
    });
    m.ell(ink,-.064,.078,0,.025,.038,.046,rz(-9));
    m.ell(white,-.073,.092,0,.015,.022,.042,rz(-14));
    m.ell(0xd0d5d5,.071,.091,0,.057,.009,.031,rz(-24));
    m.loft(leather,[[.085,.045,.037],[.115,.044,.038],[.177,.041,.035]],18);
    for(const dir of [-1,1]) {
      const z=dir*.052;
      m.pipe(0xc0c6c6,[[-.055,.06,z*.8],[-.008,.052,z],[.051,.055,z],[.13,.052,z*.95],[.158,.048,z*.78]],.0019);
      m.pipe(ink,[[-.02,.051,z*.98],[.016,.054,z*1.03],[.059,.08,z*.93],[.075,.09,z*.8]],[.002,.005,.004,.001]);
      m.pipe(0xd7d8d5,[[.027,.049,z],[.071,.074,z*.96],[.12,.071,z*.94],[.143,.047,z*.91]],.0015);
      for(let i=0;i<5;i++){
        const x=.038+i*.015,y=.117-i*.0068;
        m.pipe(0xfafaf2,[[x,y-.005,dir*.028],[x+.005,y,.002],[x+.013,y-.009,-dir*.029]],.0023,6);
      }
    }
    return m.finish(root,s<0?'Lead shoe':'Trail shoe',trim);
  }
  function trouser(s) {
    const m=batch();
    m.loft(pants,[
      [-.005,.046,.04,0,0,.45],[.002,.062,.054],[.012,.063,.055],[.021,.061,.054,0,0,.72],
      [.038,.064,.055],[.053,.055,.051],[.077,.059,.054],[.095,.055,.052],
      [.17,.056,.052],[.25,.061,.058,-.003],[.32,.066,.059,-.003],[.39,.065,.058],
      [.43,.065,.06],[.457,.066,.059],[.474,.062,.059],[.492,.067,.061,.001],
      [.518,.069,.061],[.537,.066,.062],[.56,.071,.064],[.592,.071,.065],
      [.68,.079,.07],[.76,.089,.078],[.85,.102,.087],[.924,.109,.092],[.997,.113,.095],
      [1.046,.106,.091],[1.098,.088,.074,0,0,.8],[1.118,.062,.057,0,0,.6]
    ],24,(v,a,j)=>{
      const cuff=Math.exp(-Math.pow((v.y-.053)*14,2)),knee=Math.exp(-Math.pow((v.y-.494)*11,2));
      const ripple=Math.sin(a*3+1.5*j)*.6+Math.sin(a*5-1.6*j)*.4;
      const w=cuff+knee*(.6-.42*Math.cos(a));
      const f=1+.016*Math.cos(a*5+j*.18)+.05*w*ripple;
      v.x*=f; v.z*=f; v.y+=.017*w*Math.cos(2.4*a+j*.59);
      return (1+.11*w*ripple)*(1+.12*s*Math.sin(a));
    });
    for(const side of [-1,1]) {
      const seam=[ [.001,.054],[.075,.053],[.17,.052],[.25,.058],[.32,.059],[.43,.06],[.5,.061],[.56,.064],[.68,.07],[.76,.078],[.85,.087],[.93,.092],[1,.095]];
      m.pipe(0x394455,seam.map(([y,z])=>[.001,y,z*side]),.0015,5);
    }
    return limb(m.finish(root,s<0?'Lead leg':'Trail leg'),.451,.441);
  }
  const feet=[shoe(-1),shoe(1)],legs=[trouser(-1),trouser(1)];
  const pelvis=(()=>{
    const m=batch();
    m.loft(pants,[[-.086,.03,.063,-.012,0,.65],[-.066,.072,.113,-.008],[-.047,.098,.152,-.007],[-.01,.116,.176,-.006],[.046,.124,.18],[.079,.114,.167],[.102,.108,.16]],30,(v,a,j)=>{
      v.x+=.003*Math.cos(6*a+j*.7);return j<3?.75:1;
    });
    m.loft(leather,[[.065,.118,.175,0,0,.68],[.069,.12,.176],[.098,.118,.17],[.103,.114,.168]],36);
    for(const a of [-2.46,-1.34,-.53,.53,1.34,2.46,Math.PI]){
      const x=Math.cos(a),z=Math.sin(a);
      m.pipe(pants,[[.116*x,.052,.181*z],[.123*x,.075,.178*z],[.119*x,.103,.172*z],[.115*x,.11,.165*z]],.007,8);
    }
    m.ell(0x71777a,.12,.086,0,.007,.022,.035);
    m.ell(0x354854,.124,.086,0,.005,.015,.029);
    for(const s of [-1,1]) {
      m.pipe(0x18202d,[[-.119,.045,s*.047],[-.11,.043,s*.094],[-.081,.04,s*.141]],.003);
      m.ell(0x414858,-.115,.035,s*.081,.005,.006,.006);
    }
    return m.finish(root,'Tailored waistband');
  })();

  const torso=(()=>{
    const m=batch();
    const rows=[
      [.051,.083,.125,0,0,.53],[.08,.107,.149,0,0,.64],[.103,.111,.158],[.114,.119,.17],
      [.125,.122,.177],[.139,.126,.179],[.15,.122,.171],[.163,.126,.174],
      [.17,.119,.17],[.19,.124,.174],[.214,.119,.167],[.239,.117,.164],
      [.26,.12,.164],[.306,.126,.17],[.353,.13,.184],[.396,.134,.192,.002],
      [.434,.139,.206,.003],[.467,.131,.224,.003],[.498,.119,.221],
      [.518,.11,.21],[.538,.099,.18],[.555,.088,.131],[.566,.076,.083],[.565,.058,.063]
    ];
    m.loft(shirt,rows,44,(v,a,j)=>{
      const fall=Math.exp(-Math.pow((v.y-.15)*11,2)), underarm=Math.pow(Math.abs(Math.sin(a)),7);
      const folds=Math.sin(a*5+j*.72)+.5*Math.sin(9*a-j*.31)+.33*Math.sin(16*a+j*.29);
      const f=1+folds*(.009+.018*fall+.012*underarm);
      v.x*=f; v.z*=f;
      v.y+=.005*folds*fall;
      return (1+.06*folds*(.3+fall))*(1-.38*underarm*smooth(.28,.5,v.y))*(.8+.2*smooth(.1,.25,v.y));
    });
    for(const s of [-1,1]){
      m.pipe(0x104f4e,rows.slice(5,18).map(([y,,az])=>[-.012,y,az*s]),.0018);
      m.pipe(0x216d64,[[-.073,.512,s*.042],[-.074,.503,s*.12],[-.069,.479,s*.179],[-.052,.45,s*.201]],.0015);
    }
    // Folded pique collar, placket and buttons
    m.loft(0x0b4847,[[.513,.091,.116],[.533,.096,.112],[.58,.079,.089],[.592,.083,.088]],28,(v,a)=>{v.y-=.036*Math.max(0,Math.cos(a));});
    m.loft(0x19706b,[[.534,.113,.131],[.541,.112,.129],[.58,.085,.097],[.59,.082,.091]],36,(v,a,j)=>{
      const peak=Math.exp(-Math.pow((Math.abs(Math.sin(a))-.37)*6,2))*Math.max(0,Math.cos(a));
      v.y-=.041*Math.max(0,Math.cos(a))+.027*peak*(1-j/3);
      v.x+=.017*peak*(1-j/3);
    });
    m.pipe(0x0f524e,[[.136,.398,0],[.143,.433,0],[.136,.465,0],[.122,.5,0],[.102,.536,0]],.007);
    for(const [x,y] of [[.147,.427],[.14,.46],[.13,.489]])m.ell(white,x,y,0,.003,.004,.004,null,8,6);
    m.pipe(white,[[.122,.437,-.107],[.126,.451,-.095],[.128,.437,-.083]],.002);
    m.pipe(gold,[[.126,.436,-.096],[.128,.441,-.091],[.13,.436,-.086]],.0017);
    const mesh=m.finish(root,'Piqué polo');
    const g=mesh.geometry,pos=g.attributes.position,base=pos.array.slice();
    const w=Array.from({length:pos.count},(_,i)=>smooth(.1,.4,base[i*3+1]));
    mesh.frustumCulled=false;pos.setUsage(T.DynamicDrawUsage);
    const v=V(),a=V();
    return (hip,qPelvis,qSpine)=>{
      mesh.position.copy(hip);
      for(let i=0;i<pos.count;i++) {
        v.fromArray(base,i*3);
        if(w[i]===1)v.applyQuaternion(qSpine);
        else v.applyQuaternion(qPelvis).lerp(a.fromArray(base,i*3).applyQuaternion(qSpine),w[i]);
        pos.setXYZ(i,v.x,v.y,v.z);
      }
      pos.needsUpdate=true;g.computeVertexNormals();
    };
  })();
  function arm(s) {
    const m=batch();
    m.loft(skin,[
      [-.051,.028,.026,0,0,.68],[.035,.029,.026],[.093,.032,.029],[.167,.036,.032],
      [.245,.042,.037],[.325,.047,.043],[.399,.047,.043],[.448,.04,.039],
      [.48,.041,.037],[.508,.043,.04,.002],[.544,.042,.04],[.61,.045,.043],[.706,.055,.049],[.79,.05,.049]
    ],18,(v,a,j)=>1-.23*smooth(.62,.71,v.y));
    m.loft(shirt,[
      [.662,.052,.047,0,0,.44],[.658,.065,.06],[.674,.065,.062],[.704,.066,.063],
      [.712,.064,.062],[.731,.066,.065],[.76,.068,.064],[.803,.067,.062],[.843,.072,.064],
      [.897,.075,.069],[.955,.078,.073],[.997,.077,.072],[1.035,.071,.069],
      [1.061,.063,.059],[1.083,.051,.048],[1.098,.03,.029],[1.102,.003,.003]
    ],24,(v,a,j)=>{
      const r=Math.sin(a*6+j*.61)*.6+Math.cos(a*4-j*.91)*.4;
      const k=1+.024*r;
      v.x*=k; v.z*=k;
      return 1+.08*r;
    });
    m.loft(0x77aba0,[[.68,.066,.063],[.685,.066,.063]],24);
    return limb(m.finish(root,s<0?'Lead arm':'Trail arm'),.315,.266);
  }
  const arms=[arm(-1),arm(1)];
  // Sculpted head and six panel cap. Face is +X in its own frame.
  const neck=(()=>{
    const m=batch(); m.loft(skin,[[-.03,.069,.069,0,0,.4],[.012,.063,.065],[.05,.061,.061],[.12,.059,.059],[.155,.054,.054]],20);
    return m.finish(root,'Neck');
  })();
  const head=(()=>{
    const m=batch(),hair=0x30221c,beard=0x7d503b;
    m.loft(skin,[
      [-.116,.016,.023,.064,0,.5],[-.111,.032,.039,.052,0,.76],[-.095,.049,.054,.038,0,.87],
      [-.084,.061,.062,.025],[-.073,.07,.066,.015],[-.062,.081,.069,.006],
      [-.051,.085,.071,.003],[-.041,.087,.074,.002],[-.032,.091,.076,.001],
      [-.019,.094,.077,-.002],[-.008,.09,.078,-.004],[.004,.088,.078,-.003],
      [.016,.094,.079,-.002],[.029,.095,.08,-.003],[.053,.091,.078,-.007],
      [.077,.078,.072,-.009],[.092,.06,.055,-.005],[.104,.031,.032,-.005],[.109,.002,.003,-.004]
    ],38,(v,a,j)=>{
      const front=Math.max(0,Math.cos(a)), side=Math.sin(a);
      if(j>=4 && j<=10)v.x+=.006*Math.pow(front,5);
      if(j<=6)v.x+=.006*Math.abs(side)*front;
      const stubble=j<4||j<7&&Math.abs(side)>.32;
      return (stubble?.72:1)*(1-.37*smooth(-.025,.018,v.y))*(1-.18*Math.max(0,-Math.cos(a)));
    });
    // Nose, lips, eye sockets, ears, temple and soft stubble lines
    m.loft(0xc78660,[[-.044,.006,.009,.094,0,.6],[-.038,.014,.017,.098],[-.032,.017,.015,.1],[-.024,.013,.012,.1],[-.008,.012,.009,.095],[.016,.009,.01,.088,0,.65]],16);
    m.pipe(0x714431,[[.089,-.064,-.023],[.094,-.062,-.01],[.095,-.063,0],[.094,-.062,.01],[.089,-.064,.023]],.0018);
    m.ell(0x985e49,.092,-.067,0,.004,.004,.019);
    m.ell(0x995c48,.091,-.06,0,.004,.003,.021);
    for(const s of [-1,1]) {
      m.ell(beard,.106,-.038,s*.011,.004,.002,.003);
      m.ell(0x89543e,.079,-.004,.033*s,.01,.01,.02,ry(-s*19));
      m.ell(0xc5ac93,.082,-.006,.032*s,.009,.005,.014,ry(-s*19));
      m.ell(0x44332a,.09,-.006,.031*s,.0033,.005,.005,ry(-s*18));
      m.pipe(0x432d24,[[.093,.006,s*.015],[.09,.009,s*.031],[.083,.01,s*.044],[.069,.004,s*.056]],[.003,.004,.004,.0015],7);
      m.ell(skin,-.013,-.024,s*.079,.017,.031,.015,rz(10));
      m.ell(0x965638,-.014,-.023,s*.09,.011,.021,.005,rz(10));
      m.ell(0xbf7a55,-.011,-.025,s*.092,.006,.011,.004,rz(18));
      m.ell(hair,.009,.01,s*.076,.01,.038,.006,rz(10));
      m.pipe(0x694633,[[.011,-.018,s*.074],[.012,-.039,s*.072],[.018,-.056,s*.065]],[.004,.003,.001]);
    }
    m.loft(hair,[[-.078,.033,.055,-.048],[-.062,.042,.068,-.054],[-.038,.048,.077,-.06],[-.012,.057,.081,-.051],[.011,.071,.083,-.034],[.04,.086,.084,-.014],[.055,.084,.085,-.009]],30,(v,a,j)=>{
      const ripple=Math.sin(a*16+j*.81);v.y+=ripple*.004;v.z*=1+.017*ripple;return 1+.17*ripple;
    });
    for(let i=0;i<18;i++) {
      const a=i/17*2.7+.23;
      m.ell(i%3===0?0x412d22:hair,-.054-.044*Math.sin(a),-.051+.006*Math.cos(i*1.78),.069*Math.cos(a),.013,.018,.012,ry(i*17),7,6);
    }
    const cap=[[-.008,.102,.087,-.005,0,.86],[-.003,.106,.09,-.005],[.008,.106,.09,-.005],[.048,.106,.089,-.005],[.074,.095,.083,-.005],[.094,.079,.069,-.005],[.115,.044,.042,-.005],[.122,.017,.018,-.005],[.123,.001,.001,-.005]];
    m.loft(white,cap,36,(v,a,j)=>{
      const w=Math.pow(Math.abs(Math.cos(a*3)),18);
      v.y+=.028*Math.cos(a)*Math.max(0,1-j*.19);
      v.x*=1-w*.008; v.z*=1-w*.008;
      return 1-.08*w;
    });
    for(let i=0;i<6;i++) {
      const a=i*tau/6;
      m.pipe(0xd8d9d3,cap.slice(1).map(([y,x,z],j)=>[x*Math.cos(a)-.005,y+.028*Math.cos(a)*Math.max(0,1-(j+1)*.19),z*Math.sin(a)]),.0014,5);
      m.ell(0xb7b9b6,.091*Math.cos(a+.48)-.005,.074,.077*Math.sin(a+.48),.003,.003,.003,null,8,6);
    }
    m.ell(white,-.005,.123,0,.01,.005,.01);
    m.pipe(0xcfcecb,[[-.109,-.032,-.043],[-.112,-.033,0],[-.109,-.032,.043]],.004);
    // Closed curved brim with dark inner lining visible from the side.
    m.surface(6,42,white,(j,u)=>{
      const a=u*tau, x=Math.cos(a),z=Math.sin(a);
      const r=[.001,.985,1,1,.985,.001][j];
      const h=[-.003,-.003,-.002,.002,.003,.003][j];
      const v=V(.107+.07*r*x,.029+h-.029*z*z*r*r-.01*x*r,.086*r*z);
      return [v,1,j<2?ink:white];
    });
    return m.finish(root,'Head and cap');
  })();

  const grip=new T.Group();
  grip.name='Grip and wrists';root.add(grip);
  (()=>{
    const m=batch();
    for(const s of [-1,1]){
      const lead=s<0, y=-.043*s, base=lead?white:skin;
      m.ell(base,-.013,y,s*.021,.035,.047,.021,rz(13));
      m.ell(base,-.032,y+.025,s*.022,.029,.037,.026,rz(21));
      m.ell(base,-.006,y-.018,s*.017,.026,.032,.022);
      for(let j=0;j<4;j++) {
        const yy=y+.03-j*.019;
        m.pipe(base,[[-.026,yy+.005,.022*s],[-.002,yy,.028*s],[.017,yy-.004,.019*s],[.021,yy-.007,.003*s],[.014,yy-.008,-.011*s],[.002,yy-.006,-.017*s]],[.011,.011,.0105,.01,.009,.008]);
        m.ell(base,.003,yy-.006,-.016*s,.008,.008,.008);
      }
      m.pipe(base,[[-.028,y+.019,.019*s],[-.026,y-.009,.005*s],[-.021,y-.026,-.008*s],[-.018,y-.045,-.012*s]],[.018,.016,.013,.011]);
      m.ell(base,-.018,y-.046,-.012*s,.012,.013,.012);
      if(lead) {
        m.ell(0xb4bbb7,-.022,y+.016,-.041,.019,.02,.004,rz(-17));
        m.ell(white,-.022,y+.016,-.043,.017,.017,.004,rz(-17));
        m.ell(ink,-.022,y+.018,-.046,.007,.007,.002);
        for(let i=0;i<3;i++)m.ell(0x939c9e,.002,y+.016-.01*i,-.039,.002,.002,.002,null,6,5);
      }
    }
    return m.finish(grip,'Interlocking grip');
  })();
  const shaft=(()=>{
    const m=batch();
    m.loft(0x353c44,[[-1,.005,.005],[-.97,.006,.006],[-.92,.005,.005],[-.1,.008,.008]],12);
    m.loft(0xb4bec6,[[-.949,.006,.006],[-.94,.006,.006],[-.93,.006,.006]],14);
    m.loft(ink,[[-.164,.009,.009],[-.154,.013,.013],[-.11,.013,.013],[.122,.016,.016],[.132,.017,.017],[.135,.002,.002]],16);
    m.loft(gold,[[.109,.0164,.0164],[.113,.0164,.0164]],16);
    return m.finish(grip,'Shaft',trim);
  })();
  const headMount=new T.Group(); grip.add(headMount);
  const woods=(()=>{
    const m=batch();
    // Hosel is the local pivot. Face plane is z = -.033.
    m.ell(0x19262b,.037,-.009,.022,.063,.034,.057,rx(-8),26,18);
    m.ell(0x16463b,.037,.005,.022,.06,.024,.052,rx(-6),24,14);
    m.ell(0xb2b5b8,.038,-.012,-.027,.058,.027,.006,rx(-10),26,14);
    for(let i=-2;i<=2;i++)m.pipe(0x747c7c,[[-.008,-.012+i*.007,-.032-i*.0012],[.083,-.012+i*.007,-.032-i*.0012]],.0008,5);
    m.pipe(0x101b20,[[.012,-.012,0],[0,0,0],[-.013,.022,0]],[.018,.01,.008]);
    return m.finish(headMount,'Carbon driver',trim);
  })();
  const iron=(()=>{
    const m=batch();
    m.loft(0xc3c9cc,[[-.043,.048,.012,.038,-.003],[-.04,.053,.015,.039,-.005],[-.028,.051,.011,.042,.001],[.009,.045,.006,.049,.015],[.014,.042,.004,.05,.016],[.016,.032,.001,.054,.016]],24,(v,a,j)=>{
      v.y+=.18*(v.x-.05)*smooth(1,5,j);return 1;
    });
    m.pipe(0xb9c0c3,[[.008,-.034,0],[.002,-.027,0],[0,0,0],[-.012,.024,0]],[.012,.009,.008,.006]);
    m.ell(0x536067,.042,-.019,.016,.035,.012,.004,rz(8));
    for(let i=0;i<5;i++)m.pipe(0x858d90,[[.012,-.036+i*.006,-.017+i*.003],[.08,-.036+i*.006,-.017+i*.003]],.0008,5);
    return m.finish(headMount,'Forged iron',metal);
  })();
  const putter=(()=>{
    const m=batch();
    m.loft(0x626e76,[[-.039,.055,.019,.022],[-.036,.061,.02,.022],[-.011,.06,.02,.022],[-.009,.056,.019,.022]],24);
    m.pipe(white,[[.022,-.008,-.017],[.022,-.008,.017]],.0016);
    m.pipe(0xb8c3c6,[[0,-.024,0],[0,0,0],[-.011,.034,0]],.006);
    return m.finish(headMount,'Putter',metal);
  })();
  // Time, grip path (cm relative to strike), hinge angle, plane change, forearm roll,
  // pelvis turn, shoulder turn, spine incline change, hip shift, hip drop, heel lift, head turn.
  const motion=[
    [0,      0, 0, 10, -5,  0,   0,   0,   0,  0,   0, 0,  0,  0],
    [.09,    0, 0, 15,  2,  0,   2,  -1,  -5,  0,   1, 0,  0, -1],
    [.175,  -3, 4, 33, 37,  1,  11,  -9, -23,  0,   2, 0,  0, -3],
    [.245, -10,13, 51, 84,  2,  17, -19, -42,  1,   3,-1,  0, -5],
    [.324, -23,43, 62,161,  4,  20, -32, -65,  1,   4,-1,  0, -7],
    [.409, -36,70, 61,230,  2,  23, -42, -84,  1,   4, 0,  0, -9],
    [.463, -41,78, 54,259,  0,  25, -44, -91,  1,   3, 0,  0,-10],
    [.493, -41,78, 53,265,  0,  25, -38, -90,  1,   1,-1,  0,-10],
    [.536, -34,60, 55,225,  5,  21, -19, -72,  2,  -3,-3,  0, -8],
    [.568, -21,33, 49,161,  7,  16,   3, -45,  3,  -6,-4,  1, -3],
    [.592,  -9,11, 32, 90,  4,  11,  23, -17,  2,  -8,-3,  3,  0],
    [.608,  -2, 2, 16, 40,  1,   4,  34,   3,  1,  -9,-1,  7,  1],
    [.62,    0, 0,  0,  0,  0,   0,  40,  17,  0, -10, 0, 11,  3],
    [.632,  -1, 2,-15,-40,  0,  -5,  46,  31,  0, -11, 1, 16,  6],
    [.65,   -9,14,-33,-92, -1, -14,  54,  50, -1, -12, 1, 24, 12],
    [.686, -32,45,-49,-166,-4, -26,  67,  78, -6, -14, 2, 39, 28],
    [.746, -61,78,-44,-242,-9, -38,  80, 100,-16, -16, 2, 56, 55],
    [.828, -81,88,-27,-295,-22,-48,  88, 117,-24, -18, 2, 70, 77],
    [.91,  -84,84,-20,-313,-33,-54,  90, 120,-27, -18, 2, 75, 86],
    [1,    -82,82,-23,-304,-31,-51,  89, 117,-27, -18, 2, 74, 87]
  ];
  // Monotone cubic interpolation through the swing phases. No overshoot at the top or finish.
  function tangent(i,j) {
    if(i===0||i===motion.length-1)return 0;
    const a=motion[i-1],b=motion[i],c=motion[i+1];
    const l=(b[j]-a[j])/(b[0]-a[0]),r=(c[j]-b[j])/(c[0]-b[0]);
    return l*r>0?2*l*r/(l+r):0;
  }
  const slopes=motion.map((r,i)=>r.map((v,j)=>tangent(i,j)));
  function sample(t) {
    let i=0;
    while(i<motion.length-2&&t>motion[i+1][0])i++;
    const a=motion[i],b=motion[i+1],d=b[0]-a[0],u=(t-a[0])/d,v=1-u;
    return a.map((k,j)=>k*v*v*(1+2*u)+b[j]*u*u*(1+2*v)+u*v*d*(v*slopes[i][j]-u*slopes[i+1][j]));
  }
  // Shaft length to centre of hands, lie complement, forward lean, half stance, hip setback,
  // hip height, torso incline, ball position and maximum swing amplitude.
  const clubs={
    driver:[.96,32,5,.245,.502,.938,24,.043,1],
    wood:[.918,30,5,.225,.484,.934,26,.033,.98],
    iron:[.865,27,6,.207,.474,.926,30,.019,.945],
    wedge:[.827,25,6,.177,.46,.923,33,.013,.89],
    putter:[.78,19,1,.161,.415,.926,38,.006,0]
  };
  const impact=.62;
  // Partial swings are shorter arcs along the same hand path. Scaling grip coordinates
  // directly would pull the arms through the chest on chips and half wedges.
  function byHinge(angle,lo,hi,dir) {
    for(let i=0;i<15;i++){
      const m=(lo+hi)*.5;
      if(dir*(sample(m)[4]-angle)<0)lo=m;
      else hi=m;
    }
    return sample((lo+hi)*.5);
  }
  function stroke(t,power) {
    const full=sample(t);
    if(power>.9999||t===impact||t===0)return full;
    const mix=row=>row.map((v,i)=>lerp(v,full[i],smooth(.925,1,power)));
    const hinge=full[4];
    if(t<.493){
      const angle=(hinge+5)*power-5;
      return mix(byHinge(angle,0,.493,1));
    }
    if(t<impact) {
      const desc=byHinge(hinge*power,.493,impact,-1);
      const back=byHinge((hinge+5)*power-5,0,.493,1);
      const f=smooth(.493,.596,t);
      return mix(desc.map((v,i)=>lerp(back[i],v,f)));
    }
    return mix(byHinge(hinge*power,impact,.91,-1));
  }
  let lastT,lastClub,lastPower;
  function pose(t=0,club='driver',power=1) {
    t=clamp(t); power=clamp(power);
    if(lastT===t && lastClub===club && lastPower===power)return;
    lastT=t;lastClub=club;lastPower=power;
    const putt=club==='putter',wood=club==='driver'||club==='wood';
    const [len,lie,lean,stance,setback,height,pitch,ball,max]=clubs[club]||clubs.iron;
    const strength=putt?0:max*(.15+.85*Math.pow(power,.72));
    const contact=wood?V(-.038,.045,.05383):putt?V(-.022,.04,.041):V(-.041,.044,.034606);
    const square=rz(lie).multiply(rx(-lean));
    const strike=moved(contact,square,0,len,0);
    const base=V(strike.x-setback,height,ball);
    let [,dx,dy,dz,swing,plane,roll,hips,shoulders,incline,shift,rise,lift,watch]=putt?sample(t):stroke(t,strength);
    const turn=putt?0:1;
    if(putt) {
      // The short stroke is a rigid pendulum about the shoulder line.
      const arc=t<=.43?smooth(0,.43,t):t<=impact?Math.cos((t-.43)/(impact-.43)*Math.PI*.5):-Math.sin(clamp((t-impact)/.24)*Math.PI*.5);
      const alpha=arc*(.024+.15*Math.sqrt(power));
      const q=rx(-alpha/rad);
      const pivot=moved(base,rz(-pitch),0,.51,0);
      grip.position.copy(strike).sub(pivot).applyQuaternion(q).add(pivot);
      grip.quaternion.copy(q).multiply(square);
      shoulders=0;watch=0;
    } else {
      grip.position.copy(strike).add(V(dx,dy,dz).multiplyScalar(.01));
      grip.quaternion.copy(rz(lie+plane)).multiply(rx(-lean-swing)).multiply(ry(roll));
    }
    // Give the ball a little air at address. The club returns to the
    // calibrated strike path before acceleration starts.
    grip.position.z+=(putt?.033:wood?.093:.071)*(1-smooth(0,.17,t));
    shaft.scale.y=len;
    headMount.position.set(0,-len,0);
    headMount.quaternion.copy(square).invert();
    woods.visible=wood; iron.visible=!wood&&!putt; putter.visible=putt;
    const extension=putt?0:smooth(40,245,-swing);
    const hip=base.clone().add(V(-.018*smooth(.52,.75,t)*turn,rise*.01*turn,shift*.01*turn));
    const qPelvis=ry(hips*turn).multiply(rz(-7+6*extension));
    const leanForward=pitch+incline*turn;
    const shoulderRoll=putt?2:6-5*extension;
    const qSpine=rz(-leanForward).multiply(ry(shoulders*turn)).multiply(rx(shoulderRoll));
    if(putt){
      const offset=grip.position.z-strike.z;
      qSpine.premultiply(rx(-offset*86));
    }
    pelvis.position.copy(hip);pelvis.quaternion.copy(qPelvis);
    torso(hip,qPelvis,qSpine);
    neck.position.copy(moved(hip,qSpine,0,.543,0));
    neck.quaternion.copy(rz(-leanForward-6));
    head.position.copy(moved(neck.position,neck.quaternion,0,.157,0));
    const look=putt?0:watch*turn;
    head.quaternion.copy(ry(look+ball*57)).multiply(rz(-(putt?61:46-45*smooth(0,79,watch))));
    for(let i=0;i<2;i++) {
      const s=i?1:-1, foot=feet[i], yaw=i?-7:19;
      const pivot=moved(base,ry(yaw),.189,.002,0);
      pivot.x+=.105; pivot.y=.002; pivot.z+=stance*s;
      const angle=i?lift*turn:0;
      foot.quaternion.copy(ry(yaw+angle*.62)).multiply(rz(-angle));
      foot.position.copy(pivot).sub(V(.189,.002,0).applyQuaternion(foot.quaternion));
      foot.position.y+=.016*Math.sin(angle*rad);
      const ankle=moved(foot.position,foot.quaternion,0,.088,0);
      const legTop=moved(hip,qPelvis,0,0,s*.094);
      const kneeYaw=i?yaw+Math.max(0,hips*turn)*.82:yaw+Math.min(0,hips*turn)*.65;
      legs[i](legTop,ankle,X.clone().applyQuaternion(ry(kneeYaw)));
      const address=1-smooth(5,70,Math.abs(shoulders));
      const shoulder=moved(hip,qSpine,.006+(i?.028:0)*address,.506-s*.014*address,s*(.184-.009*address));
      const wrist=moved(grip.position,grip.quaternion,-.034,-s*.041+.024+.012*s,s*.021);
      // Clavicle protraction allows the lead arm to cross the chest without stretching.
      const reach=wrist.clone().sub(shoulder);
      shoulder.addScaledVector(reach.normalize(),.028*smooth(.589,.67,wrist.distanceTo(shoulder)));
      const pole=V(-.65,-.95,s*.52).applyQuaternion(ry(shoulders*turn*.67));
      arms[i](shoulder,wrist,pole);
    }
  }
  pose(0);
  return {root,pose,impact};
};
})();
