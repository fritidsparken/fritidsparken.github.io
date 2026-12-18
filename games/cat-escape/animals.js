import * as T from './three.js'
import {mergeGeometries} from './three.js'
const {cos,sin,PI,abs,pow}=Math
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide})
const ball=new T.SphereGeometry(1,16,12)
function part(parent,x=0,y=0,z=0){let a=new T.Group();a.position.set(x,y,z);parent.add(a);return a}
function patch(g,x,y,z,geo,fn){
 let c=[],v=geo.attributes.position
 for(let i=0;i<v.count;i++){
 let color=new T.Color(typeof fn==='function'?fn(v.getX(i),v.getY(i),v.getZ(i)):fn)
 color.multiplyScalar(.94+Math.random()*.1).toArray(c,c.length)
 }
 geo.deleteAttribute('uv');geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.translate(x,y,z);g.userData.parts??=[];g.userData.parts.push(geo.index?geo.toNonIndexed():geo)
}
function finish(g){
 if(g.userData.parts){let m=new T.Mesh(mergeGeometries(g.userData.parts),paint);m.castShadow=true;m.receiveShadow=true;g.add(m);delete g.userData.parts}
}
function oval(g,x,y,z,w,h,d,c,tilt=0){patch(g,x,y,z,ball.clone().scale(w,h,d).rotateX(tilt),c)}
function line(g,points,r,c){patch(g,0,0,0,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),10,r,5),c)}
const white=0xfff5e1, brown=0x9b4016,ginger=0xe58230,gray=0x8c827b,pink=0xe08c86
function coat(z,y,x){let k=sin(z*33+1.6*sin(5*y)+.45*sin(z*12+x*8)+.39*sin(y*17+z*13)+.18*sin(38*x+y*13))
 return new T.Color(ginger).lerp(new T.Color(brown),Math.max(0,Math.min(1,(k-.29)*1.8))*.72).lerp(new T.Color(white),Math.max(0,Math.min(1,(-y-.12)*8)))}
export function animal(mouse=false){
 const root=new T.Group(),body=part(root,0,.465),head=part(body,0,.205,.48),legs=[],tail=[],ears=[]
 function fluff(node,n,coatfn){
 let pos=[],colors=[]
 for(let i=0;i<n;i++){
 let t=Math.random(),a=Math.random()*PI*2,[x,y,z,shade]=coatfn(t,a)
 let shade2=shade.clone().lerp(new T.Color(0xffda93),Math.random()*.24)
 let k=.008+Math.random()*.025
 let dx=cos(a),dy=sin(a)
 pos.push(x-.003*dy,y+.003*dx,z,x+.003*dy,y-.003*dx,z,x+dx*k*.51,y+dy*k*.5-.005,z-k)
 colors.push(...shade.toArray(),...shade.toArray(),...shade2.toArray())
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 let hair=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));node.add(hair)
}
const skin=mouse?gray:ginger
 // Rings through rump, waist, rib cage, shoulder and neck
 const profile=[[-.59,.05,.001,.001],[-.56,.04,.136,.135],[-.48,.014,.194,.211],[-.38,.014,.218,.236],[-.22,.013,.191,.209],[-.08,.008,.177,.212],[.11,0,.187,.224],[.25,.017,.19,.228],[.335,.07,.159,.217],[.407,.15,.145,.176],[.48,.2,.13,.125],[.54,.21,.03,.03]]
 let vertices=[],idx=[]
 for(let i=0;i<=96;i++){let t=i/96*11,j=Math.min(10,Math.floor(t)),[z,h,w,d]=profile[j].map((v,n)=>T.MathUtils.lerp(v,profile[j+1][n],t-j))
 for(let a=0;a<=48;a++){let angle=a/48*2*PI;vertices.push(w*cos(angle),h+d*sin(angle),z)
 let k=i*49+a;if(i*a)idx.push(k-50,k-49,k,k-50,k,k-1)}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals()
 patch(body,0,0,0,geo,(x,y,z)=>mouse?(y<-.12?0xafa7a1:gray):coat(z,y,x))
 // Taper the underside of the muzzle back to the hinge.
 if(mouse){
  const skull=ball.clone().scale(.218,.204,.207),v=skull.attributes.position
  for(let i=0;i<v.count;i++){
   let k=T.MathUtils.smoothstep(-v.getY(i),.064,.16)
   if(v.getZ(i)>0)v.setZ(i,v.getZ(i)*(1-k*.63))
  }
  skull.computeVertexNormals();patch(head,0,0,.02,skull,gray)
 }else oval(head,0,0,.02,.218,.204,.207,(x,y,z)=>y<-.086?white:abs(x)<.03&&z>.1?white:coat(x*1.6,y,z))
 fluff(body,mouse?4500:14200,(t,a)=>{
 let f=t*10,j=Math.floor(f),[z,h,w,d]=profile[j].map((v,n)=>T.MathUtils.lerp(v,profile[j+1][n],f-j))
 let x=cos(a)*w,y=h+d*sin(a),shade=mouse?new T.Color(gray):coat(z,y,x)
 return [x,y,z,shade.multiplyScalar((.52+Math.random()*.6)*(.84+.29*sin(a)))]
})
fluff(head,3500,(t,a)=>{let b=Math.sqrt(1-t*t);return [.218*b*cos(a),.204*b*sin(a),.02-.207*t,new T.Color(skin).multiplyScalar(.52+Math.random()*.62)]})
for(let i of [-1,1]){
 const ear=part(head,i*.134,.123,-.026);ears.push(ear)
 if(mouse){oval(ear,0,.06,0,.128,.145,.046,gray);oval(ear,0,.06,.02,.11,.125,.039,pink)}
 else{
 const shape=new T.ConeGeometry(.123,.243,16).scale(1,1,.62)
 patch(ear,0,.083,0,shape,ginger);patch(ear,0,.085,.027,shape.clone().scale(.73,.85,.82),pink)
 }
 ear.rotation.z=-i*.32;ear.rotation.y=i*.4;finish(ear)
 oval(head,i*.091,.02,.197,.049,.057,.032,0x331915);oval(head,i*.091,.02,.201,.044,.049,.032,mouse?0x151110:0x84b356)
 oval(head,i*.091,.02,.226,.016,.044,.012,0x140e0b)
 oval(head,i*.08,.042,.237,.008,.009,.006,0xffffff)
 oval(head,i*.053,-.067,.191,.079,.062,.07,mouse?0xc2b1a6:white)
 for(let n=0;n<4;n++)line(head,[[.064*i,-.063,.249],[.19*i,-.057+.022*n,.27],[.355*i,-.135+.043*n,.24]],.0021,white)
 for(let front of [true,false]){
 let pivot=part(body,.122*i,0,front?.272:-.37),low=part(pivot,0,-.212,front?-.065:.054)
 oval(pivot,0,-.075,0,front?.083:.104,.204,front?.097:.142,(x,y,z)=>mouse?gray:coat(y,.2,z),front?.22:-.25)
 oval(low,0,-.081,front?.01:-.04,.057,.144,.063,(x,y,z)=>mouse?gray:y<-.11?white:skin,front?-.12:.34)
 oval(low,0,-.207,front?.056:.016,.065,.05,.092,mouse?pink:white)
 finish(pivot);finish(low);legs.push({pivot,low,front,i})
 }}
 oval(head,0,-.032,.258,.034,.023,.019,pink)
 if(!mouse){patch(body,0,.144,.404,new T.TorusGeometry(.164,.028,12,48).rotateX(-.67),0x06c7bc);oval(body,0,.006,.496,.041,.045,.013,0xffcb43)}
 finish(head);finish(body)
 let parent=body
 for(let i=0;i<17;i++){
 let link=part(parent,0,i===0?.073:0,i===0?-.498:-.063);tail.push(link)
 let r=mouse?.021-i*.0007:.057-i*.0008
 oval(link,0,0,-.034,r,r,.061,mouse?pink:i>=14?white:i%3===0?brown:ginger)
 finish(link);parent=link
 }
 if(mouse){root.scale.setScalar(.6);body.scale.set(1,.92,.89)}
 let phase=0
 function animate(t,speed,vy,push=false,mew=false,dt=.016){
 const run=Math.min(1,speed/3.3),air=abs(vy)>.6
 phase+=speed*4.9*dt
 body.position.y=.466+.014*sin(t*3)+run*.025*sin(phase*2)+(push?.12:0)
 body.rotation.x=push?-.39:air?-.16*Math.sign(vy):sin(phase*2)*run*.04
 head.rotation.x=(push?.23:0)+(mew?-.32:0)+.046*sin(t*3.1)
 head.rotation.y=(1-run)*.24*sin(t*1.7)
 for(let ear of ears)ear.rotation.x=.1+.18*run+.25*pow(Math.max(0,sin(6*t)),28)
 for(let {pivot,low,front,i} of legs){
 let p=phase+(front?0:PI)+(i>0?PI*(1-run*.83):0)
 pivot.rotation.x=push&&front?-1.35:air?(front?-1.25:1.04):run*.77*sin(p)
 low.rotation.x=air?0:run*Math.max(0,cos(p))*(front?.84:-.75)
 }
 tail.forEach((v,i)=>{v.rotation.x=mouse?(i===0?-.46:i<8?-.03:i===8?.55:0):i===0?.31-.28*run:.052*sin(t*3+i*.32)-.025;v.rotation.y=.057*sin(t*3-i*.24)+.048})
 }
 let mouth,belly,teeth
 const target=new T.Vector3()
 function bitePoint(){return mouth.localToWorld(target.set(0,-.116,.153))}
 if(mouse){
  // Concentric sections run from the cheeks over the lip and into the throat.
  // The upper edge stays anchored below the nose while the chin drops.
  mouth=part(head,0,-.097,0)
  const rings=[
   [.11,.082,.08,-.035,.01,gray],
   [.17,.132,.104,.026,.02,gray],
   [.171,.154,.124,.105,.034,0x90867c],
   [.155,.148,.127,.165,.037,0xa89b8f],
   [.142,.137,.126,.184,.033,0xc2b1a6],
   [.131,.128,.125,.186,.035,0x71423f],
   [.126,.122,.125,.18,.036,0x46202d],
   [.107,.101,.125,.147,.044,0x331627],
   [.075,.071,.125,.104,.042,0x200f1c],
   [0,0,.125,.094,0,0x140b14]]
  const pos=[],colors=[],faces=[],steps=48
  rings.forEach(([w,h,drop,z,curve,col],j)=>{
   for(let i=0;i<steps;i++){
    const a=2*PI*i/steps,u=cos(a),v=sin(a)
    pos.push(w*u*(1+.19*v),v*h-drop+(w ? .026*u*u : 0),z+curve*v*v+(w ? .036*v-.021*Math.max(0,v)-.024*u*u : 0))
    new T.Color(col).multiplyScalar(1+.15*v).toArray(colors,colors.length)
    const k=j*steps+i,next=j*steps+(i+1)%steps
    if(j)faces.push(k-steps,next-steps,k,next-steps,next,k)
   }
  })
  const jaw=new T.BufferGeometry()
  jaw.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  jaw.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  jaw.setIndex(faces);jaw.computeVertexNormals()
  mouth.add(new T.Mesh(jaw,paint))
  oval(mouth,0,-.207,.13,.087,.033,.055,0xc75d73,-.12)
  finish(mouth)
  teeth=part(head,0,-.096,.237)
  for(const i of [-1,1]){
   const tooth=new T.BoxGeometry(.046,.054,.025,3,3,2)
   const v=tooth.attributes.position
   for(let j=0;j<v.count;j++){
    if(v.getY(j)<-.02&&abs(v.getX(j))>.02)v.setY(j,v.getY(j)+.006)
   }
   tooth.computeVertexNormals()
   patch(teeth,i*.025,-.025,0,tooth,0xfff4db)
  }
  finish(teeth);teeth.visible=false
  belly=part(body,0,-.03,-.05)
  oval(belly,0,0,0,.31,.33,.41,gray)
  oval(belly,0,-.12,.06,.29,.238,.32,0xc5b6a7)
  finish(belly)
  mouth.visible=belly.visible=false
 }
 function gulp(open,full){
  head.rotation.y=0;head.rotation.x=-.22*open+.09*full
  head.position.y=.205+.066*open
  mouth.visible=teeth.visible=open>.01
  mouth.scale.set(.68+.32*open,open,1)
  teeth.scale.y=Math.min(1,open*3)
  belly.visible=full>0;belly.scale.setScalar(.52+.59*full)
 }
 if(!mouse){
  const coatPaint=paint.clone()
  root.traverse(o=>{if(o.material===paint)o.material=coatPaint})
 }
 let hidden=false
 function fade(value){
  if(value===hidden)return
  hidden=value
  root.traverse(o=>{if(o.material){
   o.material.transparent=value;o.material.opacity=value?.24:1
   o.material.depthWrite=!value;o.material.needsUpdate=true
  }})
 }
 return {root,animate,gulp,fade,bitePoint}
}
