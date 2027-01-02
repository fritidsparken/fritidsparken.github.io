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
  const textile=standard(.91), cloth=standard(.7), trim=standard(.46,.13), metal=standard(.29,.64);
  const shirt=0x105752, pants=0x253346, skin=0xbf815f, white=0xf5f6ef, leather=0xe6e5dd, ink=0x152636, gold=0xefbc56;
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
    return {loft,ell,pipe,finish,surface,point,p,id};
  }

  // Position the two bones with a pole vector and skin the rounded joint in a common frame.
  // Rest heights are normalised: wrist/ankle 0, elbow/knee .5, shoulder/hip 1.
  function limb(mesh,upper,lower,adjust) {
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
    return (a,b,pole,fit)=>{
      const along=b.clone().sub(a),distance=along.length(); along.normalize();
      const side=V().crossVectors(along,pole).normalize();
      const bend=V().crossVectors(side,along);
      const d=(upper*upper-lower*lower+distance*distance)/(2*distance);
      // A soft reach limit prevents a snapping elbow near full extension.
      const k=upper*upper-d*d;
      const h=Math.sqrt(Math.max(.00016,.5*(k+Math.sqrt(k*k+.000006))));
      joint.copy(a).addScaledVector(along,d).addScaledVector(bend,h);
      frame(m0,b,joint,side); frame(m1,joint,a,side);
      // Compensate for lost volume on the outside of a flexed elbow or knee.
      const bendScale=Math.min(.55,2*h*h/(upper*upper));
      for(let i=0,j=0;i<pos.count;i++,j+=3) {
        const w=weights[i];
        const x=base[j];
        tmp.set(x>0?x*(1+bendScale*w*(1-w)):x,base[j+1]-.5,base[j+2]);
        if(w===1)tmp.applyMatrix4(m1);
        else if(w===0)tmp.applyMatrix4(m0);
        else {tmp2.copy(tmp);tmp.applyMatrix4(m0).lerp(tmp2.applyMatrix4(m1),w)}
        pos.setXYZ(i,tmp.x,tmp.y,tmp.z);
      }
      if(adjust)adjust(pos,fit,a);
      pos.needsUpdate=true;
      g.computeVertexNormals();
      return joint;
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
    m.loft(leather,[[.085,.045,.037],[.111,.036,.034],[.132,.033,.031]],18);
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
      [-.005,.052,.045,0,0,.45],[.002,.062,.054],[.012,.063,.055],[.021,.061,.054,0,0,.72],
      [.038,.063,.055],[.053,.058,.052],[.077,.06,.054],[.095,.055,.052],
      [.17,.056,.052],[.25,.061,.058,-.003],[.32,.066,.059,-.003],[.39,.065,.058],
      [.43,.065,.06],[.457,.066,.059],[.474,.062,.059],[.492,.067,.061,.001],
      [.518,.069,.061],[.537,.066,.062],[.56,.071,.064],[.592,.071,.065],
      [.68,.079,.07],[.746,.085,.075],[.793,.09,.08],[.828,.094,.084],[.862,.098,.087],
      [.896,.102,.091],[.93,.105,.093],[.968,.109,.094],[1,.111,.094],
      [1.035,.112,.094],[1.065,.113,.095],[1.092,.114,.096]
    ],32,(v,a,j)=>{
      const cuff=Math.exp(-Math.pow((v.y-.053)*14,2)),knee=Math.exp(-Math.pow((v.y-.494)*11,2));
      const ripple=Math.sin(a*3+1.5*j)*.6+Math.sin(a*5-1.6*j)*.4;
      const w=cuff+knee*(.6-.42*Math.cos(a));
      const f=1+.016*Math.cos(a*5+j*.18)+.05*w*ripple;
      v.x*=f; v.z*=f; v.y+=.013*w*Math.cos(2*a+j*.59);
      const crease=Math.pow(Math.abs(Math.cos(a)),50);
      v.x+=.003*crease*Math.cos(a);
      return (1+.075*w*ripple+.055*crease)*(1+.115*s*Math.sin(a))*(1-.12*smooth(.03,.095,v.y)*Math.exp(-((v.y-.115)**2)/.002));
    });
    // The top edge of each leg runs around half the waistband then returns
    // down a common centre seam. Both halves share their exact seam position.
    const crotch=[[.118,.086],[.122,.046],[.121,.006],[.112,-.039],[.092,-.079],[.054,-.096],[.008,-.104],[-.045,-.098],[-.091,-.08],[-.119,-.048],[-.133,-.006],[-.128,.047],[-.118,.086]];
    const belt=[],hipLine=[];
    for(let i=0;i<32;i++){
      const n=(s*i+34)%32,a=Math.PI*n/20;
      const x=Math.cos(a),z=Math.sin(a);
      const [cx,cy]=crotch[32-n]||[0,0];
      const isOuter=n<20;
      belt.push(isOuter?V(.118*x,.086,.164*z*s):V(cx,cy,0));
      hipLine.push(isOuter?V(.129*x-.006,-.007,.18*z*s):V(cx,cy-.024,0));
    }
    const p=V(),waist=V(),middle=V(),top=V();
    function cut(pos,q,hip){
      const offset=V(0,0,-s*.094).applyQuaternion(q).add(hip);
      for(let i=0;i<32;i++){
        waist.copy(belt[i]).applyQuaternion(q).add(offset);
        middle.copy(hipLine[i]).applyQuaternion(q).add(offset);
        const first=22*32+i;
        p.fromBufferAttribute(pos,first);
        for(let k=1;k<=9;k++){
          const idx=first+k*32,t=k/9;
          top.copy(p).multiplyScalar((1-t)**2).addScaledVector(middle,2*t*(1-t)).addScaledVector(waist,t*t);
          const blend=1-smooth(0,.66,t);
          if(blend)top.lerp(a.fromBufferAttribute(pos,idx),blend);
          pos.setXYZ(idx,top.x,top.y,top.z);
        }
      }
    }
    const a=V();
    return limb(m.finish(root,s<0?'Lead leg':'Trail leg',textile),.451,.441,cut);
  }
  const feet=[shoe(-1),shoe(1)],legs=[trouser(-1),trouser(1)];
  const pelvis=(()=>{
    const m=batch();
    // Dark woven belt with a rectangular brushed buckle, tucked-in loops.
    m.loft(0x16212b,[[.064,.113,.159,0,0,.54],[.066,.123,.175],[.071,.124,.175],[.098,.12,.171],[.103,.118,.168],[.103,.105,.152]],48);
    for(const a of [-2.46,-1.34,-.53,.53,1.34,2.46,Math.PI]){
      const x=Math.cos(a),z=Math.sin(a);
      m.surface(5,5,pants,(j,u)=>{
        const h=[.058,.067,.077,.101,.108][j],f=(u-.5)*.014;
        return [V([.116,.124,.126,.121,.113][j]*x-z*f,h,[.168,.175,.177,.172,.163][j]*z+x*f),.86+.25*Math.sin(u*Math.PI)];
      },false);
    }
    m.pipe(0xabb3af,[[.126,.069,-.024],[.126,.069,.024],[.123,.099,.024],[.123,.099,-.024],[.126,.069,-.024]],.003);
    m.pipe(0x9ea5a8,[[.124,.084,-.023],[.126,.084,.005]],.002);
    return m.finish(root,'Tailored waistband');
  })();

  const torso=(()=>{
    const m=batch();
    // One indexed panel from the waistband to the collar. Leave two armholes,
    // then sew each moving sleeve directly to its boundary vertices.
    const rows=[
      [.074,.103,.15],[.095,.108,.156],[.105,.112,.166],[.113,.123,.175],
      [.123,.13,.177],[.136,.129,.18],[.15,.128,.176],[.161,.126,.177],
      [.174,.125,.178],[.189,.123,.174],[.206,.124,.172],[.223,.123,.17],
      [.242,.121,.169],[.265,.122,.17],[.287,.125,.172],[.31,.128,.175],
      [.331,.131,.178],[.363,.133,.178],[.375,.135,.181],[.388,.137,.193],
      [.409,.14,.196],[.43,.141,.201],[.451,.14,.205],[.474,.136,.207],
      [.495,.128,.203],[.515,.116,.193],[.532,.105,.173],[.545,.092,.146],
      [.553,.084,.116],[.562,.075,.09],[.565,.058,.063]
    ];
    const N=48,lo=17,hi=27,half=6, count=4*half+2*(hi-lo);
    const vertex=(j,i)=>j*N+(i+N)%N;
    const bell=x=>Math.exp(-x*x);
    for(let j=0;j<rows.length;j++)for(let i=0;i<N;i++){
      const [y,rx,rz]=rows[j],a=i*tau/N,ca=Math.cos(a),sa=Math.sin(a);
      const waist=bell((y-.153)/.095);
      const diagonal=y+.043*ca-.026*Math.sin(2*a+.2);
      const bunch=Math.sin(114*diagonal+.45*Math.sin(4*a))+ .47*Math.sin(173*y-3*a);
      const dart=bell((y-.35-.063*Math.sin(2*a))/.061)*Math.sin(98*y-5*a);
      const fold=waist*(.35+.56*Math.abs(ca))*bunch+.55*dart+.25*Math.sin(a*9+4*y)*bell((y-.29)/.125);
      const radius=.0042*fold;
      const v=V((rx+radius)*ca,y,(rz+radius)*sa);
      v.x+=.004*bell((y-.435)/.065)*ca*ca;
      v.y+=.034*bell((y-.35)/.09)*Math.pow(Math.abs(sa),5)+.004*waist*Math.sin(3*a+.16*j);
      const dim=1-.31*Math.pow(Math.abs(sa),8)*bell((y-.362)/.092);
      m.point(v,shirt,(.75+.25*smooth(.093,.15,y))*dim*(1+.059*fold));
      if(!j||j>lo&&j<=hi&&Math.abs(i%(N/2)+.5-N/4)<half)continue;
      const l=vertex(j,i),r=vertex(j,i+1);
      m.id.push(l-N,l,r-N,r-N,l,r);
    }
    const panels=[-1,1].map(s=>{
      const mid=s<0?36:12,rim=[];
      for(let k=0;k<half;k++)rim.push(vertex(hi,mid-k));
      for(let j=hi;j>lo;j--)rim.push(vertex(j,mid-half));
      for(let k=-half;k<half;k++)rim.push(vertex(lo,mid+k));
      for(let j=lo;j<hi;j++)rim.push(vertex(j,mid+half));
      for(let k=half;k>0;k--)rim.push(vertex(hi,mid+k));
      const start=m.p.length/3, pattern=[];
      // Sleeve cap, drape, two rows of topstitching, folded hem, inside.
      for(const [u,r,shade] of [[.09,0,1],[.21,0,1],[.36,0,1],[.51,0,1],[.66,0,1],[.8,0,1],[.91,0,1],[1,.071,1],
        [1.12,.069,1],[1.26,.067,1],[1.4,.065,1],[1.55,.064,.99],[1.61,.062,.86],[1.64,.063,1.08],[1.74,.063,1],[1.77,.062,.93],[1.77,.054,.4],[1.68,.046,.32]]){
        for(let i=0;i<count;i++){
          const a=tau*i/count,c=Math.cos(a),b=Math.sin(a);
          const light=1-.31*Math.max(0,-c)*Math.max(0,1-u*.58);
          const crease=(.55*Math.cos(4*a+5*u)+.45*Math.sin(6*a-2*u))*smooth(.32,.93,u);
          const k=m.p.length/3,next=i+1===count?1-count:1;
          const prev=k<start+count?rim[i]:k-count;
          const prevNext=k<start+count?rim[(i+1)%count]:k-count+next;
          m.id.push(prev,k,prevNext,prevNext,k,k+next);
          m.point(V(),u===1.64?0x21736b:shirt,shade*light*(1+.085*crease));
          pattern.push({u,r:r+.0028*crease,c,b});
        }
      }
      return {rim,start,pattern,s};
    });
    // Open placket. The two leaves lie over the chest, meeting at the nape.
    for(const s of [-1,1]){
      const points=[[.072,.598,.009,.137,.487,.061],[.068,.6,.034,.127,.493,.075],
        [.057,.602,.055,.101,.522,.10],[.035,.603,.071,.061,.543,.118],
        [0,.605,.075,.005,.552,.122],[-.038,.605,.066,-.049,.555,.108],
        [-.063,.605,.046,-.091,.555,.073],[-.074,.604,.024,-.098,.545,.036],[-.078,.604,0,-.102,.544,0]];
      const leaf=new T.CatmullRomCurve3(points.map(r=>V(...r.slice(3))));
      const fold=new T.CatmullRomCurve3(points.map(r=>V(...r.slice(0,3))));
      m.surface(7,32,0x155b57,(j,u)=>{
        const t=s<0?1-u:u;
        const v=fold.getPoint(t),l=leaf.getPoint(t);
        const k=[1,.98,.89,.52,.11,0,0][j];
        v.lerp(l,k);v.z*=s;
        v.y+=.004*Math.sin(Math.PI*k);
        if(j===6){v.y-=.055;v.x*=.87;v.z*=.87}
        return [v,[.62,1.1,1,.97,.94,1.05,.48][j]];
      },false);
    }
    m.surface(6,5,0x0f504e,(j,u)=>{
      const [x,y]=[[.142,.406],[.146,.43],[.14,.466],[.13,.495],[.113,.52],[.088,.548]][j];
      return [V(x+.002*Math.sin(Math.PI*u),y,(u-.5)*.021),.78+.22*Math.sin(Math.PI*u)];
    },false);
    for(const [x,y] of [[.149,.429],[.142,.461],[.133,.49]])m.ell(0xb9ccbf,x,y,0,.002,.0037,.0037,null,10,5);
    m.pipe(white,[[.122,.437,-.107],[.126,.451,-.095],[.128,.437,-.083]],.002);
    m.pipe(gold,[[.126,.436,-.096],[.128,.441,-.091],[.13,.436,-.086]],.0017);
    const mesh=m.finish(root,'Piqué polo',textile);
    // Relax the seam allowance and sleeve cap in the posed garment.
    const active=[],links=Array.from({length:panels[1].start+panels[1].pattern.length},()=>new Set());
    for(let i=0;i<m.id.length;i+=3){
      const face=m.id.slice(i,i+3);
      if(face[0]>=links.length)break;
      for(let j=0;j<3;j++){
        const a=face[j],b=face[(j+1)%3];
        links[a].add(b);links[b].add(a);
      }
    }
    const next=new Float32Array(links.length*3);
    links.forEach((nb,i)=>{
      if(!nb.size)return;
      const weight=i<panels[0].start?smooth(.285,.35,m.p[3*i+1])*(1-smooth(.53,.56,m.p[3*i+1]))*(.21+.79*smooth(.074,.131,Math.abs(m.p[3*i+2]))):
        1-smooth(5,10,Math.floor(((i-panels[0].start)%panels[0].pattern.length)/count));
      if(weight>0)active.push({v:3*i,nb:[...nb].map(x=>3*x),k:.62*weight});
    });
    function drape(p){
      for(let pass=0;pass<6;pass++){
        for(const {v,nb,k} of active){
          let x=0,y=0,z=0;
          for(let j=0;j<nb.length;j++){
            const l=nb[j];
            x+=p[l];y+=p[l+1];z+=p[l+2];
          }
          next[v]=lerp(p[v],x/nb.length,k);
          next[v+1]=lerp(p[v+1],y/nb.length,k);
          next[v+2]=lerp(p[v+2],z/nb.length,k);
        }
        for(const {v} of active){p[v]=next[v];p[v+1]=next[v+1];p[v+2]=next[v+2]}
      }
    }
    const g=mesh.geometry,pos=g.attributes.position,base=pos.array.slice();
    const w=Array.from({length:pos.count},(_,i)=>smooth(.1,.4,base[i*3+1]));
    mesh.frustumCulled=false;pos.setUsage(T.DynamicDrawUsage);
    const v=V(),a=V(),edge=V(),radial=V(),end=V();
    return (hip,qPelvis,qSpine,sockets)=>{
      mesh.position.copy(hip);
      for(let i=0;i<pos.count;i++) {
        if(i===panels[0].start)i+=panels[0].pattern.length*2;
        v.fromArray(base,i*3);
        if(w[i]===1)v.applyQuaternion(qSpine);
        else v.applyQuaternion(qPelvis).lerp(a.fromArray(base,i*3).applyQuaternion(qSpine),w[i]);
        pos.setXYZ(i,v.x,v.y,v.z);
      }
      panels.forEach(({rim,start,pattern,s},k)=>{
        const {shoulder,elbow,sweep}=sockets[k];
        const d=elbow.clone().sub(shoulder).normalize(),origin=shoulder.clone().sub(hip);
        const out=V(0,0,s).applyQuaternion(qSpine),q=new T.Quaternion().setFromUnitVectors(out,d);
        const up=Y.clone().applyQuaternion(qSpine).applyQuaternion(q);
        const across=V(s,0,0).applyQuaternion(qSpine).applyQuaternion(q);
        out.addScaledVector(X.clone().applyQuaternion(qSpine),.68*sweep).normalize();
        for(let j=0;j<pattern.length;j++){
          const {u,r,c,b}=pattern[j];
          radial.copy(up).multiplyScalar(c).addScaledVector(across,b);
          const hem=-.012*c-.004*s*b;
          if(u<1){
            edge.fromBufferAttribute(pos,rim[j%count]);
            end.copy(origin).addScaledVector(d,.1+hem).addScaledVector(radial,.071);
            const t=1-u;
            v.copy(edge).multiplyScalar(t*t*(1+2*u)).addScaledVector(end,u*u*(3-2*u));
            v.addScaledVector(out,3*t*t*u*(.054+.034*c+.025*sweep)).addScaledVector(d,-(.168+.048*sweep)*t*u*u);
          }else v.copy(origin).addScaledVector(d,.1*u+hem).addScaledVector(radial,r);
          pos.setXYZ(start+j,v.x,v.y,v.z);
        }
      });
      drape(pos.array);pos.needsUpdate=true;g.computeVertexNormals();
    };
  })();
  function arm(s) {
    const m=batch();
    // Wrist, radial taper, forearm, olecranon, upper arm. The outside of
    // the elbow stays defined, with a much shallower crease on the inside.
    m.loft(skin,[
      [-.046,.018,.016,0,0,.68],[-.018,.024,.021],[.004,.026,.024],[.032,.027,.025],[.064,.028,.026],
      [.117,.031,.029],[.167,.035,.032],[.218,.039,.036],[.27,.044,.039,-.002],
      [.317,.047,.042,-.003],[.365,.048,.043,-.004],[.403,.046,.043,-.004],
      [.432,.042,.041,-.002],[.458,.038,.039],[.478,.037,.039,.002],
      [.495,.037,.04,.003],[.51,.037,.039,.003],[.529,.038,.038,.001],
      [.551,.04,.039,-.001],[.58,.043,.041,-.003],[.625,.048,.044,-.004],
      [.674,.051,.047,-.003],[.721,.053,.049,0,0,.85],[.77,.051,.046,0,0,.42],[.81,.049,.043,0,0,.3]
    ],24,(v,a)=>{
      const x=Math.cos(a),z=Math.sin(a),flex=Math.exp(-(((v.y-.5)/.041)**2));
      v.z+=s*.004*Math.sin(6.5*v.y);
      v.x+=.003*flex*x*x;
      return (1-.18*flex*Math.max(0,-x))*(1-.07*z*s);
    });
    if(s<0)m.loft(white,[[-.029,.0255,.023],[-.009,.029,.026],[.033,.029,.026],
      [.036,.03,.027],[.061,.03,.027],[.064,.028,.025,0,0,.65]],24);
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
      m.ell(skin,-.012,-.025,s*.075,.015,.029,.014,rz(12),20,13);
      m.ell(0x945a42,-.014,-.023,s*.086,.01,.019,.003,rz(12));
      m.pipe(skin,[[-.012,-.043,s*.085],[-.019,-.029,s*.089],[-.019,-.016,s*.089],[-.01,-.011,s*.087],[-.005,-.019,s*.087]],[.002,.003,.003,.002,.001]);
      m.ell(hair,.009,.01,s*.076,.01,.038,.006,rz(10));
      m.pipe(0x694633,[[.011,-.018,s*.074],[.012,-.039,s*.072],[.018,-.056,s*.065]],[.004,.003,.001]);
    }
    m.loft(hair,[[-.079,.029,.05,-.049],[-.072,.039,.061,-.049],[-.064,.047,.067,-.047],
      [-.052,.051,.072,-.046],[-.036,.056,.075,-.044],[-.025,.062,.078,-.038],
      [-.009,.069,.079,-.027],[.009,.077,.08,-.018],[.032,.081,.079,-.012]],48,(v,a,j)=>{
      const strand=Math.sin(38*a+.22*j)+.53*Math.cos(23*a-.15*j);
      v.x+=.001*strand;v.y+=.0018*strand*(1-j/9);
      return .93+.12*strand;
    });
    const cap=[[-.008,.105,.089,-.005,0,.84],[-.003,.106,.09,-.005],[.008,.106,.09,-.005],[.048,.106,.089,-.005],[.074,.095,.083,-.005],[.094,.079,.069,-.005],[.115,.044,.042,-.005],[.122,.017,.018,-.005],[.123,.001,.001,-.005]];
    m.loft(white,cap,60,(v,a,j)=>{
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
    m.pipe(shirt,[[.098,.049,-.021],[.096,.059,-.012],[.093,.068,0],[.096,.059,.012],[.098,.049,.021]],.0026);
    m.pipe(gold,[[.101,.049,-.01],[.099,.059,0],[.101,.049,.01]],.0022);
    m.pipe(0xcfcecb,[[-.101,-.032,-.042],[-.11,-.034,0],[-.101,-.032,.042]],.004);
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
      // The palm and knuckles form one tapered surface around the handle.
      m.loft(base,[[-.041,.009,.009,-.008],[-.035,.022,.015,-.01],[-.024,.029,.018,-.012],
        [-.005,.033,.02,-.013],[.015,.035,.021,-.015],[.028,.033,.021,-.021],
        [.041,.028,.022,-.029],[.05,.019,.018,-.035],[.056,.009,.01,-.038]],22,(v,a,j)=>{
        v.z=v.z+s*(.019+.004*Math.sin(j*.47));v.y+=y;
        return .89+.11*s*Math.sin(a);
      });
      for(let j=0;j<4;j++) {
        const yy=y+.029-j*.0185,r=[.0087,.0098,.0099,.0091][j];
        const length=[.82,.97,1,.96][j];
        m.pipe(base,[[-.022,yy+.005,.022*s],[-.004,yy,.028*s],[.011,yy-.002,.022*s],
          [.021,yy-.005,.01*s],[.022,yy-.007,-.004*s],[.015,yy-.008,-.015*s],
          [.006,yy-.007,-.019*s],[.002,yy-.006,-.018*s]].map(([x,h,z])=>[x*length,h,z]),
          [1,1.04,1,.97,.9,.83,.62,.06].map(v=>r*v),10);
      }
      m.pipe(base,[[-.032,y+.026,.019*s],[-.035,y+.006,.009*s],[-.029,y-.013,-.004*s],[-.024,y-.029,-.011*s],[-.017,y-.042,-.011*s],[-.014,y-.047,-.012*s]],[.018,.017,.014,.011,.009,.002],10);
      if(lead) {
        m.surface(4,4,0xcdd4ce,(j,u)=>[V(-.047+u*.036,y-.004+j*.012,-.042+.003*Math.abs(2*u-1)),j===0?.8:1],false);
        m.pipe(ink,[[-.036,y+.012,-.043],[-.03,y+.019,-.043],[-.023,y+.012,-.043]],.0018);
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
    const sockets=[];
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
      legs[i](legTop,ankle,X.clone().applyQuaternion(ry(kneeYaw)),qPelvis);
      const address=1-smooth(5,70,Math.abs(shoulders));
      // The scapula glides forward when the arm crosses the chest.
      const sweep=putt?0:smooth(47,99,s*shoulders);
      const shoulder=moved(hip,qSpine,.012+(i?.025:0)*address+(i?.075:.041)*sweep,
        .498-s*.006*address+.008*sweep,s*(.18-.006*address-.021*sweep));
      const wrist=moved(grip.position,grip.quaternion,-.036,-s*.043+.033,s*.022);
      // Clavicle protraction allows the lead arm to cross the chest without stretching.
      const reach=wrist.clone().sub(shoulder);
      shoulder.addScaledVector(reach.normalize(),.028*smooth(.589,.67,wrist.distanceTo(shoulder)));
      const pole=V(-.91,-.76,s*(putt?.23:.45)).applyQuaternion(ry(shoulders*turn*.67));
      if(i)pole.lerp(V(1,-.28,.32).applyQuaternion(qSpine),sweep);
      const elbow=arms[i](shoulder,wrist,pole);
      sockets.push({shoulder,elbow,sweep});
    }
    torso(hip,qPelvis,qSpine,sockets);
  }
  pose(0);
  // Bind the weave to the rest pose. Screen-space filtering suppresses
  // flicker on distant surfaces and during camera changes.
  root.traverse(obj=>{
    if(obj.material===textile){
      const attr=obj.geometry.attributes.position;
      obj.geometry.setAttribute('cutPosition',new T.BufferAttribute(attr.array.slice(),3));
    }
  });
  textile.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 cutPosition; varying vec3 vCut;\n'+
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCut = cutPosition;');
    shader.fragmentShader='varying vec3 vCut;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 yarn = vec2(dot(vCut,vec3(710.,240.,680.)),dot(vCut,vec3(280.,930.,-320.)));
        vec2 footprint=fwidth(yarn);
        float fine=1.0-smoothstep(1.0,3.0,max(footprint.x,footprint.y));
        diffuseColor.rgb *= 1.0 + 0.075 * fine * sin(yarn.x) * sin(yarn.y);
      `).replace('#include <opaque_fragment>',`
        float fuzz = 1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
        outgoingLight += diffuseColor.rgb * (0.18 * fuzz * fuzz);
        #include <opaque_fragment>
      `);
  };
  return {root,pose,impact};
};
})();
