// Private short-lived games. No database or storage, separate from saved worlds.
// The regular WebSocket API keeps this object in memory while a game is live.
// Close inactive clients, abandoned lobbies and long-running rooms explicitly.
import {games,colors,avatars,names,titles,phrases,codePattern} from '../../../games/shared/together-settings.mjs';
import '../../../games/empire-swing/physics.js';
import '../../../games/shared/player-name.js';
import {duel as four} from '../../../games/4-i-rad/duel.mjs';
import {duel as pool} from '../../../games/billiards/duel.mjs';
import {duel as pingis} from '../../../games/pingis/duel.mjs';
import {turns as bowling,left as bowlerLeft} from '../../../games/crazy-bowling/turns.mjs';
import {turns as penalty} from '../../../games/strafflaggaren/turns.mjs';
import {renovate,store,construction} from './cooperation.mjs';
const actions={'4-i-rad':four,billiards:pool,pingis,'crazy-bowling':bowling,strafflaggaren:penalty,
  hemlyckan:renovate,'min-matbutik':store,'construction-legends':construction};
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const uid=()=>crypto.randomUUID();
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function togetherRoute(url,env){
  const [,,game,part,...extra]=url.pathname.split('/');
  const create=part==='create';
  if(!Object.hasOwn(games,game)||extra.length||(!create&&!codePattern.test(part)))return new Response('Unknown game or room',{status:404});
  const code=create?Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join(''):part;
  const room=env.TOGETHER.get(env.TOGETHER.idFromName(game+'/'+code));
  return room.fetch('https://room/'+game+'/'+code+(create?'?create=1':''),{headers:{Upgrade:'websocket'}});
}
const send=(ws,data)=>{try{ws?.send(JSON.stringify(data))}catch{}};
const close=(ws,reason)=>{try{ws?.close(4000,reason)}catch{}};
const reject=(ws,reason)=>{send(ws,{t:'error',reason});close(ws,reason)};
const waitForReturn=30000;
const wash='hogtryckstvatten',swing='empire-swing';
export class Match {
  constructor(game,code){
    this.game=game;this.code=code;this.shared=null;this.rules=games[game];this.players=[];
    this.phase='lobby';this.pending=0;this.round=0;this.history=[];this.lock=false;
    this.born=this.changed=Date.now();
  }
  broadcast(data,except){
    const str=JSON.stringify(data);
    for(const p of this.players)if(p!==except&&p.ws)try{p.ws.send(str)}catch{}
  }
  state(){
    this.broadcast({t:'state',game:this.game,code:this.code,track:this.track,limit:this.limit,
      host:this.host,phase:this.phase,lock:this.lock,round:this.round,at:this.at,now:Date.now(),
      teamTime:this.teamTime,players:this.players.map(({id,name,color,avatar,ready,loaded,ws,score,tries})=>
        ({id,name,color,avatar,ready,loaded,online:!!ws,score,tries}))});
  }
  join(ws,m,creator){
    if(m.t!=='hello'||this.closed)return reject(ws,'missing');
    let p;
    if(m.token){
      p=this.players.find(x=>x.token===m.token);
      if(!p)return reject(ws,'expired');
      if(p.ws){const old=p.ws;p.ws=null;close(old,'replaced')}
    }else{
      if(creator){
        if(this.host)return reject(ws,'full');
        if(!this.rules.tracks.includes(m.track)||!integer(m.limit,2,this.rules.max))return reject(ws,'settings');
        this.track=m.track;this.limit=m.limit;
      }else if(!this.host)return reject(ws,'missing');
      if(this.lock||this.phase!=='lobby')return reject(ws,'locked');
      if(this.players.length>=this.limit)return reject(ws,'full');
      if(!integer(m.avatar,0,avatars.length-1)||!integer(m.title,0,titles.length-1)||!integer(m.color,0,colors.length-1))return reject(ws,'settings');
      const available=c=>!this.players.some(x=>x.color===c);
      const color=available(colors[m.color])?colors[m.color]:colors.find(available);
      // Older clients send only the title and avatar indices. A reconnect
      // uses the existing name and can never rename another player.
      const base=globalThis.FPPlayerName.clean(m.name,16)||titles[m.title]+' '+names[m.avatar];
      let name=base,num=2;
      while(this.players.some(x=>x.name.toLowerCase()===name.toLowerCase()))name=base+' '+num++;
      p={id:uid(),token:uid(),name,color,avatar:avatars[m.avatar],ready:creator,loaded:false,tries:0,score:null};
      if(creator)this.host=p.id;
      this.players.push(p);this.changed=Date.now();
    }
    p.ws=ws;p.seen=Date.now();p.rate=0;p.window=p.seen;
    send(ws,{t:'welcome',id:p.id,token:p.token,code:this.code});
    this.state();
    if(m.token&&this.phase==='play'){
      actions[this.game]?.(this,p,null);
      if(this.game===wash){
        for(const h of this.history)if(h.id!==p.id&&h.at>Date.now()-65000)send(ws,h);
      }else for(const other of this.players)if(other!==p&&other.pose)send(ws,{t:'pose',id:other.id,v:other.pose});
    }
    this.advance();return p;
  }
  lobby(){
    this.phase='lobby';this.at=null;this.shared=null;this.history=[];this.teamTime=null;this.changed=Date.now();
    for(const p of this.players)Object.assign(p,{ready:p.id===this.host,loaded:false,score:null,tries:0,pose:null});
  }
  remove(p,reason){
    if(!this.players.includes(p))return;
    const ws=p.ws;p.ws=null;
    this.players.splice(this.players.indexOf(p),1);
    if(reason)reject(ws,reason);else close(ws,'left');
    if(!this.players.length){this.shutdown();return}
    if(this.host===p.id){
      const host=this.players.find(x=>x.ws)||this.players[0];
      this.host=host.id;host.ready=true;
    }
    if(this.game==='crazy-bowling'&&this.phase==='play'&&this.players.length>=2)bowlerLeft(this,p);
    if((this.players.length===1||this.phase==='prepare')&&['prepare','play'].includes(this.phase)){
      this.lobby();if(this.players.length===1)this.broadcast({t:'notice',reason:'alone'});
    }
    this.state();this.advance();
  }
  disconnect(p,ws){
    if(p?.ws!==ws)return;
    p.ws=null;p.seen=Date.now();this.state();
  }
  advance(){
    if(!this.players.length)return;
    if(this.phase==='prepare'&&this.players.every(p=>p.loaded&&p.ws)){
      this.at=Date.now()+3500;this.phase='play';this.state();
      if(this.game==='crazy-bowling')bowling(this,this.players[0],null);
    }else if(this.phase==='play'&&(this.teamTime||this.players.every(p=>p.score!==null&&(this.game!==swing||p.tries===3)))){
      if(this.game==='rymdaventyret')this.teamTime=Math.max(1,Date.now()-this.at);
      this.phase='results';this.history=[];this.changed=Date.now();this.state();
    }
  }
  receive(p,ws,m){
    if(!p||p.ws!==ws||!m||typeof m!=='object')return;
    const now=Date.now();p.seen=now;
    if(now-p.window>=1000){p.window=now;p.rate=0}
    if(++p.rate>55)return;
    if(m.t==='ping')return send(ws,{t:'pong',now,echo:Number(m.echo)});
    if(m.t==='leave')return this.remove(p);
    if(m.t==='say'&&integer(m.n,0,phrases.length-1)&&(!p.said||now-p.said>=2200)){
      p.said=now;this.broadcast({t:'say',id:p.id,n:m.n});return;
    }
    if(m.t==='kick'&&p.id===this.host){
      const target=this.players.find(a=>a.id===m.id&&a!==p);
      if(target){this.lock=true;this.remove(target,'kicked')}return;
    }
    if(m.t==='lock'&&p.id===this.host){this.lock=!!m.value;this.state();return}
    if(m.t==='reset'&&p.id===this.host&&this.phase!=='lobby'){
      this.lobby();this.state();return;
    }
    if(this.phase==='lobby'){
      if(m.t==='track'&&p.id===this.host&&this.rules.tracks.includes(m.track)){
        this.track=m.track;this.lobby();
      }else if(m.t==='ready'&&p.id!==this.host)p.ready=!!m.value;
      else if(m.t==='start'&&p.id===this.host&&this.players.length>1&&this.players.every(a=>a.ready&&a.ws)){
        this.phase='prepare';this.round++;
      }else return;
      this.changed=now;this.state();return;
    }
    if(m.round!==this.round)return;
    if(this.phase==='prepare'&&m.t==='loaded'){
      if(!p.loaded){p.loaded=true;this.state();this.advance()}return;
    }
    if(this.phase!=='play'||now<this.at||p.tries>=(this.game===swing?3:1))return;
    if(m.t==='act'){
      if(!Array.isArray(m.v)||m.v.length<1||m.v.length>96||!m.v.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e7))return;
      actions[this.game]?.(this,p,m.v);
      return;
    }
    if(m.t==='pose'){
      const v=m.v;
      if(!Array.isArray(v)||v.length<1||v.length>16||!v.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e7))return;
      if(this.game===wash){
        if(v.length<6||v.length%2||v[0]<0||v[0]>100||!integer(v[1],1,1e7)||v[1]<=(p.pose?.[1]||0)||!v.slice(2).every(n=>integer(n,0,10000)))return;
      }else if(this.game==='minigolf'){
        if(!integer(v[0],0,2997)||!integer(v[1],Number(this.track),Number(this.track)+2))return;
      }else if(this.game===swing||v[0]<0||v[0]>1)return;
      if(this.game==='midnight-syndicate'){
        // Lap progress, world coordinates, heading, brake and finish flags.
        if(v.length!==6||!integer(v[4],0,1)||!integer(v[5],0,1)||(v[5]&&v[0]!==1))return;
      }
      p.pose=v;
      const packet={t:'pose',id:p.id,v};
      if(this.game===wash){
        packet.at=now;this.history.push(packet);
        if(this.history.length>6000)this.history.splice(0,200);
        if(this.history[0].at<now-70000)this.history=this.history.filter(x=>x.at>=now-65000);
      }
      this.broadcast(packet,p);return;
    }
    if(m.t!=='finish'||m.attempt!==p.tries+1||actions[this.game]||this.track==='free'||this.track==='park')return;
    if(this.game===swing){
      if(!integer(m.value,0,11080)||typeof m.proof!=='string'||m.proof.length>400000||now-(p.checked||0)<700)return send(ws,{t:'invalid'});
      p.checked=now;
      const dm=globalThis.Swing.replayDecimetres(m.proof);
      if(dm!==m.value)return send(ws,{t:'invalid'});
      p.score=Math.max(p.score??0,dm);
    }else if(this.game===wash){
      if(!p.pose||p.pose[0]<90)return send(ws,{t:'invalid'});
      this.teamTime=Math.max(1,now-this.at);p.score=this.teamTime;
    }else if(this.rules.points){
      if(!integer(m.value,0,this.rules.points)||(this.game==='basket-legends-3d'&&now-this.at<59600))return send(ws,{t:'invalid'});
      p.score=m.value;
    }else if(this.game==='rymdaventyret'){
      if(m.value!==1)return send(ws,{t:'invalid'});
      p.score=1;
    }else if(this.game==='minigolf'){
      if(!integer(m.value,3,2997))return send(ws,{t:'invalid'});
      p.score=m.value;
    }else {
      if(!integer(m.value,this.rules.min,3600000))return send(ws,{t:'invalid'});
      p.score=Math.max(now-this.at-350,m.value);
    }
    p.tries++;this.state();this.advance();
  }
  sweep(now=Date.now()){
    if(now-this.born>3600000||now-this.changed>900000&&this.phase!=='play')return this.shutdown();
    if(this.phase==='prepare'&&now-this.changed>120000){
      this.lobby();this.broadcast({t:'notice',reason:'slow'});this.state();
    }
    for(const p of [...this.players]){
      if(p.ws&&now-p.seen>40000){const ws=p.ws;this.disconnect(p,ws);close(ws,'timeout')}
      if(!p.ws&&now-p.seen>waitForReturn)this.remove(p);
    }
    if(this.phase==='play'&&now-this.at>(this.rules.team||this.track==='park'?2700000:900000)){
      this.phase='results';this.history=[];this.changed=now;this.state();
    }
  }
  shutdown(){
    this.closed=true;
    for(const p of this.players){const ws=p.ws;p.ws=null;reject(ws,'expired')}
    this.players=[];this.history=[];
  }
}
export class TogetherRoom {
  fetch(req){
    const u=new URL(req.url),[,game,code]=u.pathname.split('/'),create=u.searchParams.has('create');
    if(create&&!this.match)this.match=new Match(game,code);
    const match=this.match;
    if(!match||match.closed||match.game!==game||match.code!==code||create&&match.host||match.pending>=12)return new Response('Room unavailable',{status:409});
    const [client,ws]=Object.values(new WebSocketPair());
    ws.accept();let p,done=false;match.pending++;
    const expire=setTimeout(()=>{if(!p){drop();close(ws,'timeout')}},12000);
    const drop=()=>{
      if(done)return;done=true;clearTimeout(expire);
      if(!p)match.pending--;else match.disconnect(p,ws);
    };
    ws.addEventListener('close',drop);ws.addEventListener('error',drop);
    ws.addEventListener('message',e=>{
      if(done)return;
      if(typeof e.data!=='string'||e.data.length>(p&&game===swing?401024:p&&actions[game]?3072:1024)){close(ws,'invalid');return}
      let m;try{m=JSON.parse(e.data)}catch{close(ws,'invalid');return}
      if(!p){
        if(!m||typeof m!=='object')return reject(ws,'invalid');
        p=match.join(ws,m,create);
        if(p){match.pending--;clearTimeout(expire)}else drop()
      }else match.receive(p,ws,m);
    });
    if(!this.timer)this.timer=setInterval(()=>{
      match.sweep();
      if(match.closed||(!match.players.length&&!match.pending)){clearInterval(this.timer);this.timer=null;this.match=null}
    },4000);
    return new Response(null,{status:101,webSocket:client});
  }
}
