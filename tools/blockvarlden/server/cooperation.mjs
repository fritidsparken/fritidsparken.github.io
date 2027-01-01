// Short-lived team tasks. Never read or overwrite a player's saved game.
import {ROOMS} from '../../../games/hemlyckan/data.js';
import {GOODS,total} from '../../../games/min-matbutik/logic.js';
const whole=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
const win=match=>{
  match.teamTime=Math.max(1,Date.now()-match.at);
  match.advance();
};
function sync(m,p,v,reconnect){
  if(reconnect)p.ws?.send(JSON.stringify({t:'act',v}));
  else m.broadcast({t:'act',v});
}
export function renovate(m,p,v){
  const room=ROOMS.find(r=>r.id===m.track);
  const s=m.shared??={tier:0,step:0,work:Array(6).fill(0)};
  const task=room.tasks[s.step];
  if(v){
    if(!task&&v[0]===2)return win(m);
    if(!s.tier&&v[0]===0&&whole(v[1],3)&&v[1])s.tier=v[1];
    else if(task&&s.tier&&v[0]===1&&v[1]===s.step){
      const size=task.tool==='connect'?3:6;
      if(!whole(v[2],size-1)||!whole(v[3],1000)||s.work[v[2]]>=v[3])return;
      s.work[v[2]]=v[3];
      if(s.work.slice(0,size).every(n=>n===1000)){s.step++;s.work.fill(0)}
    }else return;
  }
  sync(m,p,[s.tier,s.step,...s.work],!v);
}
export function store(m,p,v){
  const customer=(p.id===m.host)===(m.track==='shop');
  const s=m.shared??={ready:false,scanned:0,items:[],stock:0};
  if(v){
    if(!s.ready&&!customer&&v[0]===0&&whole(v[1],2)){
      s.stock|=1<<v[1];
    }else if(!s.ready&&customer&&v[0]===1){
      const cart=v.slice(1);
      if(s.stock!==7||!cart.length||cart.length>20||new Set(cart).size!==cart.length||
        cart.some(i=>!whole(i,GOODS.length-1))||total(cart)>150)return;
      s.items=cart;s.ready=true;
    }else if(s.ready&&!customer&&v[0]===2&&v[1]===s.scanned+1&&v[1]<=s.items.length){
      s.scanned++;
    }else if(customer&&v[0]===3&&s.ready&&s.scanned===s.items.length)return win(m);
    else return;
  }
  sync(m,p,[s.stock,s.scanned,...s.items],!v);
}
export function construction(m,p,v){
  const digger=(p.id===m.host)===(m.track==='dig');
  const s=m.shared??={load:0};
  if(v){
    if(digger&&v[0]===0&&s.load===0&&v[1]>0&&v[1]<=1.501)s.load=v[1];
    else if(!digger&&s.load>0&&v[0]===1){
      // The rear of the truck must be inside the delivery ring.
      const [,x,z]=v;
      if(Math.hypot(x+5,z+23)<5)return win(m);
      return;
    }else return;
  }
  sync(m,p,[s.load],!v);
}
