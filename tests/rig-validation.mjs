import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createPlayers} from '../games/strafflaggaren/players.mjs';
import {keeperPose} from '../games/strafflaggaren/physics.mjs';
const require=createRequire(import.meta.url),T=require('../js/vendor/three.min.js');
global.document={createElement(){return {width:0,height:0,getContext(){return {fillRect(){},fillText(){},save(){},restore(){},translate(){},scale(){}}}}}};
const scene=new T.Scene(),players=createPlayers(T,scene);
let checked=0;
for(const tx of [-3,-1,0,1,3])for(const ty of [.4,1.3,2.1])for(let t=0;t<2.6;t+=.05){
 const keeper={tx,ty,time:t};const pose=keeperPose(keeper);
 players.animate({keeper,phase:'flight',ball:{age:t}},pose,.016,t);scene.updateMatrixWorld(true);
 for(const [i,limb] of players.keeper.sides.entries()){
   const p=new T.Vector3(0,-.09,0);limb.hand.localToWorld(p);
   const target=pose.parts[4+i*6+2];
   assert.ok(p.distanceTo(new T.Vector3(target.x,target.y,target.z))<1e-5,'Glove collider differs from rig');
   for(const [key,local] of [['a',[0,-.033,-.006]],['b',[0,-.148,-.013]]]){
     const endpoint=limb.hand.localToWorld(new T.Vector3(...local)),c=target[key];
     assert.ok(endpoint.distanceTo(new T.Vector3(c.x,c.y,c.z))<1e-5,'Capsule endpoint differs from glove rig');
   }
 }
 checked++;
}
let vertices=0,triangles=0,meshCount=0;
scene.traverse(o=>{if(o.isSkinnedMesh){meshCount++;vertices+=o.geometry.attributes.position.count;triangles+=o.geometry.index.count/3;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));}});
console.log({checked,meshCount,vertices,triangles});
for(const [phase,clock,age] of [['run',.5,null],['run',.64,null],['flight',0,0],['flight',0,.1]]){
const keeper={tx:0,ty:.94,time:0};players.animate({phase,clock,keeper,ball:age==null?null:{age}},keeperPose(keeper),.016,0);scene.updateMatrixWorld(true);
const limb=players.kicker.sides[1];const p=limb.ankle.localToWorld(new T.Vector3(0,-.015,-.15));if(phase==='flight'&&age===0){assert.ok(p.distanceTo(new T.Vector3(0,.11,11))<.125,'boot must contact ball at launch');}
 if(phase==='run'&&clock===.64){assert.ok(p.z>11.09&&p.z<11.17,'boot must approach ball continuously');}
}
let maxSlide=0;
const anchor=new T.Vector3(-.346,.09,11.158);
for(let f=0;f<=120;f++){
 const time=.51+f/240,keeper={tx:0,ty:1,time:0};
 players.animate({keeper,phase:time<.65?'run':'flight',clock:time,ball:time<.65?null:{age:time-.65}},keeperPose(keeper),1/240,time);
 scene.updateMatrixWorld(true);
 maxSlide=Math.max(maxSlide,players.kicker.sides[0].ankle.getWorldPosition(new T.Vector3()).distanceTo(anchor));
}
console.log({maxSlide});assert.ok(maxSlide<.005,'Left boot must remain planted through contact');
