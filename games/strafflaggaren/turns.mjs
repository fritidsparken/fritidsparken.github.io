// The keeper and kicker choose independently. Neither client sees the other
// choice before committing. Replay using the same fixed-step physics as solo.
import {launch,keeperPose,step} from './physics.mjs';
function goal([x,y,speed,spin],[tx,ty]){
 const ball=launch(x,y,speed,spin),k={tx,ty,time:0,startX:0};
 for(let i=1;i<=961;i++){
   // Dive to peak reach just as the ball reaches the line.
   k.time=Math.max(0,i/240-Math.max(0,10.5/speed-.4));
   step(ball,1/240,ball.z<1.6?keeperPose(k).parts:[]);
   if(ball.goal||ball.done||(ball.saved&&ball.z>1&&ball.vz>0&&ball.age>.8)||(ball.z<-.4&&!ball.hit))break;
 }
 return Number(ball.goal);
}
const reply=(p,v)=>p.ws?.send(JSON.stringify({t:'act',v}));
export function turns(match,p,v){
 const s=match.shared??={turn:0,mask:0,aim:[null,null],ready:[false,false]};
 const index=match.players.indexOf(p);
 if(index<0||s.turn>=10)return;
 if(v===null){
   if(s.replay)reply(p,s.replay);
   else reply(p,[1,s.turn,s.mask,+!!s.aim[index]]);
   return;
 }
 if(v[1]!==s.turn)return;
 if(s.replay){
   if(v[0]!==1||v.length!==2)return;
   s.ready[index]=true;
   if(!s.ready.every(Boolean))return;
   s.turn++;s.aim=[null,null];s.ready=[false,false];s.replay=null;
   if(s.turn===10){
     match.players.forEach((player,i)=>{
       player.score=0;player.tries=1;
       for(let bit=i;bit<10;bit+=2)player.score+=(s.mask>>bit)&1;
     });
     match.state();match.advance();
   }else match.broadcast({t:'act',v:[1,s.turn,s.mask,0]});
   return;
 }
 if(v[0]!==0||s.aim[index])return;
 const [,,x,y,speed,spin]=v,shoot=s.turn%2,save=1-shoot;
 if(index===shoot){
   if(v.length!==6||Math.abs(x)>4.8||y<.14||y>3.5||speed<14||speed>29||Math.abs(spin)>1)return;
 }else if(v.length!==4||Math.abs(x)>2.53||y<.35||y>2.1)return;
 s.aim[index]=v.slice(2);
 if(!s.aim.every(Boolean)){reply(p,[2,s.turn]);return}
 const hit=goal(s.aim[shoot],s.aim[save]);
 s.mask|=hit<<s.turn;
 s.replay=[0,s.turn,s.mask,...s.aim[shoot],...s.aim[save]];
 match.broadcast({t:'act',v:s.replay});
}
