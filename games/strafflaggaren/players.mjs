import {kitData} from './kit.mjs?v=nord-review-20261226-1';
import {photo} from './surfaces.mjs?v=nord-review-20261226-1';
import {assets} from './blender-assets.mjs?v=nord-review-20261226-1';
import {keeperMotion} from './physics.mjs?v=nord-review-20261226-1';
// Bind-pose surfaces are stored together by material. Adjacent rings blend across
// elbow, knee and hip joints without opening gaps when the animation bends them.
const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = x => { x = clamp01(x); return x*x*(3-2*x); };
const TAU = Math.PI * 2;

function knit(T) {
  const size=64, data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const j=(y*size+x)*4, variation=Math.sin(x*Math.PI/2+Math.sin(y*Math.PI/4))*.5;
    data.set([128+variation*25,128+Math.sin(y*Math.PI/2)*13,251,255],j);
  }
  const tex=new T.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.set(16,20); tex.needsUpdate=true;
  return tex;
}
function human(T,scene,keeper,materials) {
  const root=new T.Group(),turn=new T.Group();scene.add(root);root.add(turn);
  turn.rotation.y=keeper?Math.PI:0;
  root.userData.footballActor=true;
  const bones=[], index=new Map(), origin=new Map(), batches=new Map();
  function joint(name,parent,x,y,z){
    const b=new T.Bone();b.name=name;b.position.set(x,y,z);
    (parent||turn).add(b);const q=parent?origin.get(parent):[0,0,0];
    origin.set(b,[x+q[0],y+q[1],z+q[2]]);
    index.set(b,bones.length);bones.push(b);return b;
  }
  const hip=joint('hips',null,0,0,0),spine=joint('spine',hip,0,.12,0);
  const neck=joint('neck',spine,0,.405,0),head=joint('head',neck,0,.076,0);
  function batch(m){
    if(!batches.has(m))batches.set(m,{xyz:[],uv:[],indices:[],weights:[],joints:[],lod:[]});
    return batches.get(m);
  }
  // Profiles list [height, lateral radius, depth radius, lateral offset, depth offset, blend].
  function coarse(d,base,segments,rows,lonStep,rowStep){
    for(let r=0;r<rows-1;r+=rowStep)for(let j=0;j<segments;j+=lonStep){
      const a=base+r*(segments+1)+j,b=base+Math.min(r+rowStep,rows-1)*(segments+1)+j;
      const jump=Math.min(lonStep,segments-j);d.lod.push(a,a+jump,b+jump,a,b+jump,b);
    }
  }
  function surface(b,m,rings,segments=20,next=null,rowStep=1){
    const garment=m===materials.kit||m===materials.red||m===materials.shorts||m===materials.keeperShorts||m===materials.socks;
    if(garment&&rings.length>2){
      // Interpolate the cloth profile so hems, shoulders and shorts curve continuously.
      const profile=rings.map(r=>Array.from({length:6},(_,i)=>r[i]||0)), rounded=[];
      for(let k=0;k<profile.length-1;k++)for(let step=0;step<3;step++){
        const t=step/3,p0=profile[Math.max(0,k-1)],p1=profile[k],p2=profile[k+1],p3=profile[Math.min(profile.length-1,k+2)];
        rounded.push(p1.map((v,i)=>{
          if(i===0||i===5)return v+(p2[i]-v)*t;
          const value=.5*((2*v)+(-p0[i]+p2[i])*t+(2*p0[i]-5*v+4*p2[i]-p3[i])*t*t+(-p0[i]+3*v-3*p2[i]+p3[i])*t*t*t);
          return i===1||i===2?Math.max(.001,value):value;
        }));
      }
      rounded.push(profile.at(-1));rings=rounded;segments=36;
    }
    const d=batch(m),base=d.xyz.length/3, o=origin.get(b);
    coarse(d,base,segments,rings.length,garment?1:segments>=20?2:Math.max(1,Math.floor(segments/8)),rowStep);
    for(let k=0;k<rings.length;k++){
      const [y,rx,rz,x=0,z=0,w=0]=rings[k];
      for(let j=0;j<=segments;j++){
        const a=TAU*j/segments;
        const fold=garment?1+.018*Math.sin(a*7+y*49)+.009*Math.cos(a*11-y*67):1;
        d.xyz.push(o[0]+x+rx*Math.sin(a)*fold,o[1]+y,o[2]+z+rz*Math.cos(a)*fold);
        d.uv.push(j/segments,k/(rings.length-1));
        d.joints.push(index.get(b),next?index.get(next):0,0,0);d.weights.push(1-w,w,0,0);
        if(k&&j){const v=base+k*(segments+1)+j;d.indices.push(v-segments-2,v-segments-1,v, v-segments-2,v,v-1);}
      }
    }
  }
  function sculpt(b,m,asset){
    const d=batch(m),base=d.xyz.length/3,o=origin.get(b);
    for(let i=0;i<asset.p.length;i+=3){
      const x=asset.p[i],y=asset.p[i+1],z=asset.p[i+2];
      if(asset===assets.head){
        d.xyz.push(x*.865,o[1]+y*.92-.043,z*1.04);
        d.uv.push(clamp01(.50+x*4.22),clamp01(.04+y*4.45));
        d.joints.push(index.get(b),0,0,0);d.weights.push(1,0,0,0);continue;
      }
      d.xyz.push(o[0]+x,o[1]+y,o[2]+z);
      d.uv.push(.5+Math.atan2(x,z)/TAU,Math.max(0,Math.min(1,(y+.08)/.35)));
      d.joints.push(index.get(b),0,0,0);d.weights.push(1,0,0,0);
    }
    for(let j=0;j<asset.i.length;j+=3){
      const ids=asset.i.slice(j,j+3);
      if(asset===assets.head&&ids.every(i=>asset.p[3*i+2]>.01))continue;
      for(const i of ids){d.indices.push(base+i);d.lod.push(base+i);}
    }
  }
  function tailored(name,m){
    const unpack=str=>{const a=atob(str),v=[];for(let i=0;i<a.length;i+=2)v.push((a.charCodeAt(i)|a.charCodeAt(i+1)<<8)<<16>>16);return v};
    const [v,idx]=kitData[name].map(unpack),d=batch(m),base=d.xyz.length/3,shirt=name==='shirt';
    for(let i=0;i<v.length;i+=4){
      let [x,y,z,w]=v.slice(i,i+4).map(n=>n/30000);
      const s=x<0?-1:1,limb=sides[s<0?0:1],parent=shirt?spine:hip;
      const arm=shirt?limb.upper:limb.thigh;
      const u=shirt?.5+x*1.72:.5+x*2.15;
      const h=shirt?(y+.036)/.531:(y+.277)/.34;
      if(shirt){
        // Undo the artist's 30-degree A pose before binding to the animated arms.
        const a=-s*Math.PI/6*w,dx=x-s*.202,dy=y-.399;
        x=s*.202+dx*Math.cos(a)-dy*Math.sin(a);
        y=.399+dx*Math.sin(a)+dy*Math.cos(a);
      }
      if(shirt&&y<.12){const f=smooth((.12-y)/.11);x*=1+.03*f;z*=1+.05*f;}
      d.xyz.push(x,y,z);
      d.uv.push(shirt?(z<0?.5+.5*clamp01(u):.5*clamp01(u)):clamp01(u),clamp01(h));
      if(shirt&&y<.18){
        const share=smooth((y-.02)/.16);
        d.joints.push(index.get(hip),index.get(spine),0,0);d.weights.push(1-share,share,0,0);
      }else if(!shirt&&y>-.17&&Math.abs(x)<.052){
        // The saddle is shared by both legs. Blend across its centre instead
        // of switching the entire influence at x=0 when the knees separate.
        const right=(s>0?1:0)+(smooth((x+.052)/.104)-(s>0?1:0))*smooth((y+.17)/.035);
        d.joints.push(index.get(hip),index.get(sides[0].thigh),index.get(sides[1].thigh),0);
        d.weights.push(1-w,w*(1-right),w*right,0);
      }else{
        d.joints.push(index.get(parent),index.get(arm),0,0);d.weights.push(1-w,w,0,0);
      }
    }
    for(const n of idx){d.indices.push(base+n);d.lod.push(base+n)}
  }
  function oval(b,m,x,y,z,rx,ry,rz,segs=16){
    const rings=[];for(let i=0;i<=10;i++){const a=Math.PI*i/10-Math.PI/2;
      rings.push([y+ry*Math.sin(a),Math.max(.0001,rx*Math.cos(a)),Math.max(.0001,rz*Math.cos(a)),x,z]);}
    surface(b,m,rings,segs,null,2);
  }
  const {kit,red,shorts,keeperShorts,skin,hair,sole,boot,socks,gloves,trim,eyes,lips,white}=materials;
  const shirt=keeper?red:kit, pant=keeper?keeperShorts:shorts,sock=keeper?materials.sleeve:socks;
  // Follow the tailored collar opening, not a tube buried below the shirt.
  surface(spine,trim,[[.361,.095,.075],[.372,.087,.071],[.379,.080,.067],[.380,.076,.064]],36);
  surface(neck,skin,[[-.093,.085,.081],[-.045,.074,.066],[.014,.06,.062],[.059,.064,.071],[.087,.072,.076]],32);
  sculpt(head,materials.face,assets.head);
  for(const s of [-1,1]) oval(head,skin,s*.089,.047,.003,.014,.032,.016);
  // Tapered occipital contour with a cropped hairline.
  surface(head,skin,[[-.009,.055,.046,0,.026],[.038,.086,.068,0,.029],[.092,.092,.079,0,.022],[.145,.086,.063,0,.019],[.164,.07,.057,0,.016]],36);
  // A hairline that rises over the forehead and follows the back of the skull.
  const hairBatch=batch(hair),start=hairBatch.xyz.length/3,ho=origin.get(head);
  coarse(hairBatch,start,32,9,2,2);
  for(let k=0;k<=8;k++)for(let j=0;j<=32;j++){
    const a=j/32*TAU,c=Math.cos(a),q=k/8;
    const edge=.084-.049*c+.017*Math.max(0,-c)**2;
    const p=q*Math.PI*.5,wave=1+.009*Math.cos(7*a+p*4)+.007*Math.sin(11*a-p*5);
    const y=edge+(.213-edge)*Math.sin(p);
    const radius=wave*(1-.055*(1-smooth(q*5)))*Math.sqrt(Math.max(0,1-Math.max(0,(y-.105)/.108)**2));
    hairBatch.xyz.push(ho[0]+.098*Math.sin(a)*radius,ho[1]+y,ho[2]+.012+.113*c*radius);
    hairBatch.uv.push(.14+.72*j/32,.978+.02*q);hairBatch.weights.push(1,0,0,0);hairBatch.joints.push(index.get(head),0,0,0);
    if(k&&j){const v=start+k*33+j;hairBatch.indices.push(v-34,v-33,v,v-34,v,v-1);}
  }
  const sides=[];
  for(const s of [-1,1]){
    const upper=joint('shoulder'+s,spine,s*.202,.279,0),elbow=joint('elbow'+s,upper,0,-.275,0),hand=joint('hand'+s,elbow,0,-.245,.008);
    const thigh=joint('thigh'+s,hip,s*.104,-.018,0),knee=joint('knee'+s,thigh,0,-.424,0),ankle=joint('ankle'+s,knee,0,-.408,0);
    const armMat=keeper?materials.sleeve:skin;
    surface(upper,armMat,[[-.31,.048,.045,0,.003,1],[-.283,.048,.049,0,.006,.74],[-.26,.051,.056,0,.003,.25],[-.22,.058,.068],[-.18,.065,.069],[-.132,.064,.063]],28,elbow);
    surface(upper,trim,[[-.211,.076,.08],[-.205,.082,.086],[-.19,.084,.085]],32);
    surface(upper,white,[[-.19,.084,.085],[-.187,.084,.085]],32);
    surface(elbow,armMat,[[-.26,.035,.034],[-.218,.038,.036],[-.16,.045,.042,0,-.006],[-.094,.055,.054,0,-.004],[-.063,.056,.055],[-.025,.049,.048],[.016,.047,.046]],28);
    oval(elbow,armMat,0,-.004,0,.049,.05,.05);
    if(!keeper&&s===-1)surface(elbow,white,[[-.243,.039,.037],[-.235,.041,.039],[-.20,.043,.039]],24);
    const fingers=keeper?gloves:skin,factor=keeper?1.25:.90;
    oval(hand,fingers,0,-.043,-.004,.048*factor,.073*factor,.026*factor);
    for(let i=0;i<4;i++)oval(hand,fingers,(i-1.5)*.022*factor,-.107*factor+Math.abs(i-1)*.008,-.013,.011*factor,(.05-.006*Math.abs(i-1))*factor,.012*factor,10);
    oval(hand,fingers,-s*.049,-.048,-.005,.022,.044,.018);
    if(keeper){
      surface(hand,keeperShorts,[[-.029,.054,.042],[.012,.049,.04]]);
      oval(hand,white,0,-.052,.025,.048,.050,.015);
    }
    surface(thigh,skin,[[-.467,.054,.058,0,0,1],[-.429,.063,.071,0,0,.64],[-.385,.066,.073,0,-.005,.13],[-.334,.08,.089],[-.287,.086,.099],[-.211,.080,.092],[-.171,.071,.089]],32,knee);
    oval(knee,skin,0,-.002,-.006,.061,.067,.067);
    surface(knee,sock,[[-.424,.04,.046],[-.371,.039,.046],[-.32,.041,.049],[-.261,.049,.056,0,.005],[-.182,.063,.072,0,.009],[-.126,.067,.076,0,.006],[-.093,.061,.067],[-.07,.06,.066],[-.056,.059,.064]]);
    surface(knee,trim,[[-.108,.066,.074,0,.006],[-.097,.064,.071,0,.005],[-.087,.063,.07,0,.003]],32);
    surface(knee,white,[[-.085,.063,.07,0,.003],[-.08,.063,.069,0,.003]],32);
    sculpt(ankle,boot,assets.boot);
    sculpt(ankle,sole,assets.sole);
    for(const side of [-1,1])for(const z of [-.13,-.067,.035])oval(ankle,sole,side*.042,-.074,z,.013,.017,.015,8);
    for(let i=0;i<3;i++)oval(ankle,white,0,.034-i*.007,-.06-i*.02,.030,.005,.005,10);
    sides.push({s,upper,elbow,hand,thigh,knee,ankle});
  }
  tailored("shirt",shirt);tailored("shorts",pant);
  // Bind with neutral facing so all bone-local offsets agree with the skin data.
  turn.rotation.y=0;turn.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(bones);
  for(const [material,d] of batches){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(d.xyz,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(d.joints,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(d.weights,4));
    geo.userData.softwareIndices=new Uint16Array(d.lod);geo.setIndex(d.indices);geo.computeVertexNormals();
    const normals=geo.attributes.normal,positions=geo.attributes.position,seams=new Map();
    for(let i=0;i<positions.count;i++){
      const key=[positions.getX(i),positions.getY(i),positions.getZ(i)].map(v=>v.toFixed(6)).join(',');
      if(!seams.has(key))seams.set(key,[]);seams.get(key).push(i);
    }
    for(const ids of seams.values()){
      if(ids.length<2)continue;
      const normal=new T.Vector3();
      for(const i of ids)normal.add(new T.Vector3().fromBufferAttribute(normals,i));
      normal.normalize();for(const i of ids)normals.setXYZ(i,normal.x,normal.y,normal.z);
    }
    const mesh=new T.SkinnedMesh(geo,material);
    mesh.name=Object.keys(materials).find(key=>materials[key]===material)||'actor surface';
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;turn.add(mesh);mesh.bind(skeleton,new T.Matrix4());
  }
  const badge=new T.Mesh(new T.CircleGeometry(.024,24),trim);
  badge.position.set(.085,.234,-.14);badge.rotation.y=Math.PI;spine.add(badge);
  turn.rotation.y=keeper?Math.PI:0;
  return {root,turn,hip,spine,neck,head,sides};
}

export function createPlayers(T,scene){
  const weave=knit(T),mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.85,...options});
  const fabric=color=>mat(color,{normalMap:weave,normalScale:new T.Vector2(.21,.21)});
  const m={kit:fabric('#edbf23'),red:fabric('#ba292c'),shorts:fabric('#174583'),keeperShorts:fabric('#202128'),
    skin:mat('#be8b71',{roughness:.72}),hair:mat('#382c24'),sole:mat('#30353a'),
    boot:mat('#222a31',{roughness:.43}),socks:fabric('#edbe28'),gloves:mat('#d1e890',{roughness:.58}),
    trim:fabric('#233a55'),eyes:mat('#342821'),lips:mat('#a76e59'),white:mat('#eadfcf')};
  const cotton=[.005,.005,.49,.49],drill=[.505,.005,.49,.49];
  function stamp(n){return (g,w,h)=>{
    g.save();g.fillStyle='#06152a';g.textAlign='center';g.font='900 33px Arial';g.fillText('N O R D',w/2,162);
    g.save();g.translate(w/2,0);g.scale(.83,1);g.font='900 272px Arial';g.fillText(String(n),0,404);g.restore();g.restore();
  }}
  m.kit.map=photo(T,'cloth',cotton,stamp(10));m.red.map=photo(T,'cloth',cotton,stamp(1));
  m.red.color.set('#ff5029');m.sleeve=fabric('#f24324');m.sleeve.map=photo(T,'cloth',cotton);
  m.shorts.map=m.keeperShorts.map=photo(T,'cloth',drill);
  m.shorts.color.set('#12346a');m.keeperShorts.color.set('#132031');
  m.skin.map=photo(T,'cloth',[.51,.51,.48,.48]);m.skin.color.set('#e5c4af');
  m.face=mat('#fbe5da',{map:photo(T,'face'),roughness:.71});
  m.hair.map=photo(T,'face');m.hair.color.set('#b19f90');m.boot.color.set('#ff6438');m.socks.color.set('#ffdf73');m.socks.map=photo(T,'cloth',drill);m.boot.map=photo(T,'cloth',cotton);
  const kicker=human(T,scene,false,m),keeper=human(T,scene,true,m);
  // Foot targets in pitch space. Equal consecutive positions lock a planted foot.
  // Time, x, height, z, pitch. Monotone cubic tangents avoid ground penetration.
  const path=(keys,t)=>{
    let i=0;while(i<keys.length-2&&keys[i+1][0]<t)i++;
    const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=clamp01((t-a[0])/h);
    const slope=(j,k)=>{if(!j||j===keys.length-1)return 0;
      const p=keys[j-1],v=keys[j],q=keys[j+1],l=(v[k]-p[k])/(v[0]-p[0]),r=(q[k]-v[k])/(q[0]-v[0]);
      return l*r>0?2*l*r/(l+r):0;};
    return a.slice(1).map((v,n)=>v+(b[n+1]-v)*smooth(u)+h*u*(1-u)*((1-u)*slope(i,n+1)-u*slope(i+1,n+1)));
  };
  const centre=[[0,-1.1,.917,12.72],[.13,-1.004,.865,12.58],[.25,-.802,.855,12.25],[.38,-.53,.885,11.83],[.51,-.284,.84,11.42],[.65,-.162,.891,11.187],[.81,-.16,.914,11.06],[1.09,-.148,.865,10.94],[1.38,-.146,.881,10.93]];
  const plant=[[0,-1.32,.09,12.83,0],[.138,-1.32,.09,12.83,0],[.23,-1.24,.177,12.81,-.47],[.315,-.92,.337,12.38,-.53],[.44,-.474,.167,11.47,.085],[.509,-.346,.09,11.158,0],[1.48,-.346,.09,11.158,0]];
  const strike=[[0,-.87,.09,12.62,0],[.12,-.79,.215,12.421,-.18],[.238,-.644,.09,12.04,0],[.355,-.644,.09,12.04,0],[.43,-.535,.214,12.026,-.65],[.518,-.226,.409,11.945,-.92],[.58,-.074,.304,11.788,-.64],[.64,-.006,.129,11.285,-.177],[.65,.002,.121,11.234,-.125],[.71,.024,.219,10.844,.04],[.823,-.025,.616,10.357,-.12],[.92,-.005,.452,10.38,-.28],[1.125,.062,.09,10.716,0],[1.48,.062,.09,10.716,0]];
  const axisX=new T.Vector3(1,0,0),axisY=new T.Vector3(0,1,0),axisZ=new T.Vector3(0,0,1);
  function placeBoot(limb,t,yaw){
    const [x,y,z,pitch]=path(limb.s>0?strike:plant,t);
    const {hip,root}=kicker;
    const d=new T.Vector3(x,y,z).sub(root.position).applyQuaternion(hip.quaternion.clone().invert()).sub(limb.thigh.position);
    const length=Math.min(.83199,d.length()),a=.424,b=.408;
    const knee=Math.acos(clampUnit((length*length-a*a-b*b)/(2*a*b)));
    const bend=Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee));
    const q=(axis,r)=>new T.Quaternion().setFromAxisAngle(axis,r);
    const heading=q(axisY,yaw-hip.rotation.y);
    d.applyQuaternion(heading.clone().invert());
    limb.thigh.quaternion.copy(heading).multiply(q(axisX,Math.atan2(-d.z,-d.y))).multiply(q(axisZ,Math.asin(clampUnit(d.x/d.length())))).multiply(q(axisX,bend));
    limb.knee.rotation.x=-knee;
    limb.ankle.quaternion.copy(hip.quaternion).multiply(limb.thigh.quaternion).multiply(limb.knee.quaternion).invert().multiply(q(axisY,yaw)).multiply(q(axisX,pitch));
  }
  const clampUnit=x=>Math.min(1,Math.max(-1,x));
  function animate(state,pose,dt,t){
    const b=state.ball, run=state.phase==='run'?clamp01(state.clock/.65):b?1:0;
    const follow=b?smooth(b.age/.23):0, settle=b?smooth((b.age-.23)/.55):0;
    const end=state.phase==='result'?smooth((b?.age-.45)/.6):0;
    const stride=Math.sin(run*TAU*1.35),shotFront=b?(1-settle)*(follow*1.23):0;
    const lift=Math.sin(run*Math.PI), breath=Math.sin(t*2.7),win=end*(b?.goal?1:0),miss=end-win;
    const seconds=.65*run+(b?b.age:0);
    const wind=smooth((seconds-.30)/.24)*(1-smooth((seconds-.565)/.21));
    const balance=smooth((seconds-.315)/.26)*(1-smooth((seconds-.75)/.48));
    kicker.root.position.set(...path(centre,seconds));
    kicker.hip.rotation.y=-.28-.22*wind+.51*smooth((seconds-.52)/.26)-.20*settle;
    kicker.spine.rotation.set(-.12-.19*lift-.11*balance-.18*miss,.24*wind-.24*shotFront,.015*breath+.195*balance);
    kicker.head.rotation.set(.06+.18*lift+.23*miss,-.04*(1-run)+.045*breath,.02*breath);
    kicker.spine.scale.set(1+.004*breath,1+.004*breath,1+.009*breath);
    for(const limb of kicker.sides){
      const s=limb.s,isFoot=s===1;
      placeBoot(limb,seconds,isFoot?-.27-.14*wind+.14*settle:-.33+.25*smooth((seconds-.21)/.29));
      limb.upper.rotation.set(-s*stride*.40*lift-.12-.035*breath+s*(.36*wind-.27*shotFront)+(isFoot?-.79*wind+.73*shotFront:0),-s*.12,s*(.19+.19*lift+(isFoot?.075:.88)*balance+2.02*win));
      limb.elbow.rotation.x=.36+.31*lift+.15*win+.21*wind+(isFoot?.34*balance:0);
    }
    const motion=keeperMotion(state.keeper);
    keeper.root.position.set(pose.x,pose.y,.48);
    keeper.root.rotation.z=pose.angle;
    keeper.spine.rotation.set(motion.spine,0,0);
    keeper.head.rotation.set(motion.head,0,0);
    keeper.hip.rotation.set(0,0,0);
    keeper.spine.scale.set(1,1,1);
    for(const limb of keeper.sides){
      const a=motion.limbs[limb.s===-1?0:1];
      limb.upper.rotation.set(...a.upper);
      limb.elbow.rotation.set(...a.elbow);
      limb.hand.rotation.set(...a.hand);
      limb.thigh.rotation.set(...a.thigh);
      limb.knee.rotation.set(...a.knee);
      limb.ankle.rotation.set(...a.ankle);
    }
  }
  return {kicker,keeper,kit:m.kit,gloves:m.gloves,animate};
}

// The Voronoi cells of icosahedron vertices and face centres form a stitched
// football: twelve dark pentagons alternating with twenty ivory hexagons.
export function createMatchBall(T,scene){
  const phi=(1+Math.sqrt(5))/2,vertices=[];
  function unit(x,y,z){const n=Math.hypot(x,y,z);return [x/n,y/n,z/n];}
  for(const a of [-1,1])for(const b of [-phi,phi]){
    vertices.push(unit(0,a,b),unit(a,b,0),unit(b,0,a));
  }
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cells=[...vertices];
  for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){
    const a=vertices[i],b=vertices[j],c=vertices[k];
    if(dot(a,b)>.44&&dot(b,c)>.44&&dot(a,c)>.44)cells.push(unit(a[0]+b[0]+c[0],a[1]+b[1]+c[1],a[2]+b[2]+c[2]));
  }
  const width=512,height=256,col=new Uint8Array(width*height*4),bump=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++){
    const lat=((y+.5)/height-.5)*Math.PI;
    for(let x=0;x<width;x++){
      const lon=(x+.5)/width*TAU,dir=[-Math.cos(lon)*Math.cos(lat),Math.sin(lat),Math.sin(lon)*Math.cos(lat)];
      let best=-2,second=-2,id=0;
      for(let i=0;i<cells.length;i++){
        const d=dot(dir,cells[i])-(i<12?.013:0);
        if(d>best){second=best;best=d;id=i;}else if(d>second)second=d;
      }
      const gap=best-second,edge=smooth(gap/.007),seam=.68+.32*edge;
      const rgb=id<12?[30,49,66]:[244,242,227];
      const idx=(y*width+x)*4,leather=2*Math.sin(x*2.23+y*.91);
      col.set(rgb.map(v=>Math.min(255,v*seam+leather)).concat(255),idx);
      const h=110+edge*104+leather*5;bump.set([h,h,h,255],idx);
    }
  }
  const map=new T.DataTexture(col,width,height),heightMap=new T.DataTexture(bump,width,height);
  for(const tex of [map,heightMap]){tex.wrapS=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;}
  map.colorSpace=T.SRGBColorSpace;
  const ballMat=new T.MeshStandardMaterial({color:0xffffff,map,bumpMap:heightMap,bumpScale:.0017,roughness:.59});
  const ball=new T.Mesh(new T.SphereGeometry(.11,36,24),ballMat);ball.castShadow=true;ball.receiveShadow=true;ball.userData.footballActor=true;scene.add(ball);
  return {ball,ballMat};
}

