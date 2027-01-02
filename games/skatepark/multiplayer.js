import {loadSunnyRider} from './sunny-rider.js?v=amber2';
const server='wss://fritidsparken-github-io.th8kdfmyr7.workers.dev/skate/';
const colors=[0x59aacc,0xff9944,0x995ed3,0x39ac79];
function packet(p,k){
 const phase=v=>v?Math.min(1,v.t/v.duration):0;
 return [p.x,p.y,p.z,p.dir,p.stance,p.spin,p.speed,p.vy,+p.air,p.slope||0,p.deckYaw,p.recover,p.settle,p.manual??-1,p.rail?.id??-1,p.flip?.id??-1,phase(p.flip),p.stunt?.id??-1,phase(p.stunt),p.loop?.a||0,p.loop?.sign||0,p.loop?.track.r||1,p.loop?.track.drift||0,p.spinCount,Number(k.go)||0,(k.right||0)-(k.left||0),p.total,p.combo.at(-1)??-1].map(n=>Math.round(n*1000)/1000);
}
function unpack(v){
 const [x,y,z,dir,stance,spin,speed,vy,air,slope,deckYaw,recover,settle,manual,rail,flip,ft,stunt,st,a,sign,r,drift,spinCount,go,steer]=v;
 return {x,y,z,dir,stance,spin,speed,vy,air,slope,deckYaw,recover,settle,spinCount,manual:manual<0?null:manual,rail:rail<0?null:{id:rail},flip:flip<0?null:{id:flip,t:ft,duration:1},stunt:stunt<0?null:{id:stunt,t:st,duration:1},loop:sign?{a,sign,track:{r,drift}}:null,controls:{go,right:steer,left:0}};
}
// Draw a non-interactive label only when a peer first appears or changes name.
// The texture stays local to the room and is never part of a movement packet.
function clearLabel(peer){
 const tag=peer.tag;
 if(!tag)return;
 tag.removeFromParent();
 tag.material.map.dispose();
 tag.material.dispose();
 peer.tag=null;
}
function setLabel(peer,name){
 if(name===peer.name)return;
 clearLabel(peer);
 peer.name=name;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const font='bold 34px system-ui, sans-serif';
 ctx.font=font;
 canvas.width=Math.ceil(ctx.measureText(name).width)+54;canvas.height=64;
 ctx.fillStyle='#102729';
 ctx.beginPath();
 ctx.arc(32,32,31,Math.PI/2,Math.PI*1.5);
 ctx.arc(canvas.width-32,32,31,-Math.PI/2,Math.PI/2);
 ctx.closePath();ctx.fill();
 ctx.lineWidth=2;ctx.strokeStyle='#91eed0';ctx.stroke();
 ctx.fillStyle='#ffffff';ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(name,canvas.width/2,31);
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
 tag.scale.set(.36*canvas.width/canvas.height,.36,1);
 tag.visible=false;
 peer.group.add(tag);peer.tag=tag;
}
function release(peer){
 clearLabel(peer);
 peer.rider?.dispose();peer.group.removeFromParent();
 peer.group.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of [].concat(o.material))m.dispose()}o.skeleton?.dispose()});
}
export function openSession(code,park,api){
 const socket=new WebSocket(server+(code||'create?park='+park));
 const peers=new Map(),latest=new Map();
 let room='',scene=null,last=0,previous='',ended=false;
 const timer=setTimeout(()=>socket.close(),12000);
 function remove(id){latest.delete(id);const peer=peers.get(id);if(peer){peers.delete(id);release(peer)}}
 function renderPeer(id,{pose,name}){
  if(!scene)return;
  let peer=peers.get(id);
  if(!peer){
   const group=new THREE.Group();scene.add(group);peer={group};peers.set(id,peer);
   const tint=colors[parseInt(id[0],16)%colors.length];
   loadSunnyRider(group,true,tint,null).then(rider=>{peer.rider=rider;if(!group.parent)release(peer)}).catch(()=>{release(peer)});
  }
  setLabel(peer,name);
  peer.target=unpack(pose);
 }
 socket.onmessage=async e=>{
  if(ended)return;
  const m=JSON.parse(e.data);
  if(m.kind==='room'){
   if(room)return;
   room=m.code;clearTimeout(timer);
   // Older room servers only accept numeric movement arrays.
   if(m.supportsName===true&&socket.readyState===1)socket.send(JSON.stringify({kind:'name',name:api.name||'Åkare'}));
   try{const built=await api.start(m.park);if(ended)return;scene=built;for(const [id,v] of latest)renderPeer(id,v);api.status(room,latest.size+1)}
   catch{socket.close()}
  }else if(m.kind==='ride'){
   const prior=latest.get(m.id);
   const name=window.FPPlayerName?.clean(m.name||'',16)||prior?.name||'Åkare';
   const ride={pose:m.pose,name};
   latest.set(m.id,ride);renderPeer(m.id,ride);
   if(!prior&&scene)api.status(room,latest.size+1);
  }
  else if(m.kind==='leave'){remove(m.id);if(scene)api.status(room,latest.size+1)}
 };
 function dispose(){clearTimeout(timer);for(const id of [...latest.keys()])remove(id);ended=true}
 socket.onclose=()=>{if(!ended){dispose();api.lost(room)}};
 return {close(){dispose();socket.close()},frame(p,k,dt,now){
  if(!scene)return;
  for(const peer of peers.values()){
   const t=peer.target;if(!peer.rider||!t)continue;
   const curr=peer.position??={x:t.x,y:t.y,z:t.z};
   for(const key of ['x','y','z'])curr[key]+=(t[key]-curr[key])*(1-Math.exp(-dt*22));
   peer.rider.update({...t,...curr},t.controls,dt,false);
   if(peer.tag){peer.tag.position.set(curr.x,curr.y+2.1,curr.z);peer.tag.visible=true}
  }
  if(now-last<110||socket.readyState!==1)return;
  const msg=JSON.stringify(packet(p,k));if(msg!==previous){socket.send(msg);previous=msg}last=now;
 }};
}
