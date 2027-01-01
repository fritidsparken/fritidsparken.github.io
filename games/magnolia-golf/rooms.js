/*
 * Two players, one temporary session. No account, storage, database events
 * or replay. Supabase Realtime v1 JSON transport, using the public browser
 * settings from Fritidsparken's js/visitor-time.js. Same-origin tabs can
 * exchange the same packets directly, even with no internet connection.
 *
 * The broadcast topic is public. A code is an invitation, not an identity
 * check. Pin the first peer and use an ephemeral Web Crypto key for the
 * paired session. Do not put personal information into a game message.
 */
(() => {
  'use strict';
  const socketURL='wss://bglrvlswqsuahqyytvny.supabase.co/realtime/v1/websocket?apikey=sb_publishable_6IU6ykRQuyEQ6KuVUFd6pg_RCE-83Gw&vsn=1.0.0';
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>alphabet[x&31]).join('');
  const encode=new TextEncoder(),decode=new TextDecoder();
  const ec={name:'ECDH',namedCurve:'P-256'};
  const aes={name:'AES-GCM',length:256};
  const from64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  function to64(bytes){
    let s='';
    for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(s);
  }

  class GolfRoom {
    constructor({code,onState,onMessage,onNetwork}={}){
      this.host=code==null || code==='';
      this.code=this.host ? random(6) : String(code).toUpperCase().replace(/[\s-]/g,'');
      this.topic='realtime:fp-golf-v1-'+this.code;
      this.id=random(24);
      this.connected=this.online=this.active=false;
      this.onState=onState||(()=>{});
      this.onMessage=onMessage||(()=>{});
      this.onNetwork=onNetwork||(()=>{});
      this._reset();
    }
    _reset(){
      this.peer=null;
      this.out=[];
      this.tx=this.rx=0;
      this.lastHello=this.lastPing=0;
    }
    _state(state){
      if(this.state===state) return;
      this.state=state;
      this.connected=state==='connected';
      this.onState(state);
    }
    async open(){
      if(this.active||this.closed) return;
      if(!/^[A-Z0-9]{6}$/.test(this.code)) return this._state('error');
      this.active=true;
      this._state('waiting');
      try{
        if(crypto.subtle){
          this.keys=await crypto.subtle.generateKey(ec,false,['deriveKey']);
          this.pub=to64(new Uint8Array(await crypto.subtle.exportKey('raw',this.keys.publicKey)));
        }
      }catch{this.keys=null}
      if(!this.active) return;
      try{
        this.channel=new BroadcastChannel(this.topic);
        this.channel.onmessage=e=>this._receive(e.data,true);
      }catch{this.channel=null}
      if(!this.channel && !this.keys) return this._end('error');
      this.start=Date.now();
      this.attempt=this.retryAt=0;
      this.timer=setInterval(()=>this._tick(),250);
      this._tick();
    }
    _network(value){
      if(this.online===value) return;
      this.online=value;
      if(this.active) this.onNetwork(value);
    }
    _offline(){
      if(this.ws){
        const ws=this.ws;
        this.ws=null;
        ws.onclose=ws.onerror=ws.onmessage=ws.onopen=null;
        try{ws.close()}catch{}
      }
      this.retryAt=Date.now()+Math.min(15000,1000*2**Math.min(4,this.attempt++));
      this._network(false);
    }
    _frame(event,payload,heartbeat=false){
      if(this.ws?.readyState!==1) return;
      const topic=heartbeat?'phoenix':this.topic;
      const ref=String(++this.ref);
      try{
        this.ws.send(JSON.stringify({event,topic,payload,ref,join_ref:heartbeat?null:'1'}));
      }catch{this._offline()}
    }
    _connect(){
      let ws;
      try{ws=new WebSocket(socketURL)}catch{return this._offline()}
      this.ws=ws;
      this.ref=0;
      this.serverSeen=this.beat=Date.now();
      ws.onopen=()=>this._frame('phx_join',{config:{
        broadcast:{self:false,ack:false},presence:{enabled:false},private:false
      }});
      ws.onerror=ws.onclose=()=>this._offline();
      ws.onmessage=e=>{
        if(!this.active||this.ws!==ws||typeof e.data!=='string'||e.data.length>190000) return;
        let m;
        try{m=JSON.parse(e.data)}catch{return}
        if(!m||(m.topic!==this.topic&&m.topic!=='phoenix')) return;
        this.serverSeen=Date.now();
        if(m.event==='phx_close'||m.event==='phx_error') return this._offline();
        if(m.event==='phx_reply'&&m.ref==='1'){
          if(m.payload?.status!=='ok') return this._offline();
          this.attempt=0;
          this.lastHello=this.lastPing=0;
          this._network(true);
          this._tick();
        }else if(m.event==='broadcast'&&m.topic===this.topic&&m.payload?.event==='golf'){
          this._receive(m.payload.payload,false);
        }
      };
    }
    _post(packet){
      const body={from:this.id,...packet};
      try{this.channel?.postMessage(body)}catch{}
      if(this.online && !packet.local){
        this._frame('broadcast',{type:'broadcast',event:'golf',payload:body});
      }
    }
    async _pair(m){
      if(this.host&&this.peer?.seen&&this.peer.id!==m.from&&Date.now()-this.peer.seen>45000){
        // Keep the seat for a temporarily disconnected player. Retaining
        // their sequence numbers also allows a longer idle tab to resume.
        this._reset();
      }
      if(this.peer && this.peer.id!==m.from){
        if(this.host) this._post({kind:'busy',to:m.from});
        return;
      }
      if(!this.peer){
        const p=this.peer={id:m.from,since:Date.now(),seen:0,pub:m.pub};
        if(this.keys){
          try{
            const publicKey=await crypto.subtle.importKey('raw',from64(m.pub),ec,false,[]);
            p.key=await crypto.subtle.deriveKey({name:'ECDH',public:publicKey},this.keys.privateKey,aes,false,['encrypt','decrypt']);
          }catch{
            if(this.peer===p) this._reset();
            return;
          }
        }
        if(!this.active||this.peer!==p) return;
        p.ready=true;
      }
      if(!this.peer.ready||this.peer.pub!==m.pub) return;
      if(this.host) this._post({kind:'offer',to:m.from,pub:this.pub});
      else this._secure({kind:'accept'});
    }
    async _secure(message){
      const p=this.peer;
      if(!p?.ready) return;
      const packet={kind:'paired',to:p.id};
      const data=encode.encode(JSON.stringify(message));
      if(p.key){
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const additionalData=encode.encode(this.topic+this.id+p.id);
        const box=await crypto.subtle.encrypt({name:aes.name,iv,additionalData},p.key,data);
        packet.iv=to64(iv);
        packet.box=to64(new Uint8Array(box));
      }else{
        // Non-secure local HTTP origins may lack Web Crypto. In that case
        // no socket is opened and only local tabs can connect.
        packet.local=message;
      }
      if(this.peer===p&&(this.active||message.kind==='bye')) this._post(packet);
    }
    async _receive(m,local){
      if(!this.active||!m||typeof m.from!=='string'||!/^[A-Z2-9]{24}$/.test(m.from)||m.from===this.id) return;
      const hello=m.kind==='hello';
      if(!hello&&m.to!==this.id) return;
      if(this.host&&hello || !this.host&&m.kind==='offer'){
        if(this.keys ? typeof m.pub!=='string'||m.pub.length!==88 : !local||m.pub) return;
        return this._pair(m);
      }
      if(!this.host&&m.kind==='busy'&&!this.peer) return this._end('busy');
      const p=this.peer;
      if(m.kind!=='paired'||!p?.ready||p.id!==m.from) return;
      let body;
      if(p.key){
        if(typeof m.iv!=='string'||m.iv.length!==16||typeof m.box!=='string'||m.box.length>180000) return;
        try{
          const additionalData=encode.encode(this.topic+p.id+this.id);
          const data=await crypto.subtle.decrypt({name:aes.name,iv:from64(m.iv),additionalData},p.key,from64(m.box));
          body=JSON.parse(decode.decode(data));
        }catch{return}
      }else if(local) body=m.local;
      if(!this.active||this.peer!==p||!body) return;
      if(body.kind==='bye'){
        this._reset();
        if(this.host) this._state('disconnected');
        else this._end('disconnected');
        return;
      }
      if(this.host&&body.kind==='accept') this._secure({kind:'welcome'});
      const validHello=this.host?body.kind==='accept':body.kind==='welcome';
      if(!p.seen && !validHello && !(body.kind==='data'&&!this.host)) return;
      p.seen=Date.now();
      if(!this.connected){
        this.lastPing=p.seen;
        this._state('connected');
        this._pump(false);
      }
      if(!this.active) return;
      if(body.kind==='ack'&&this.out[0]?.seq===body.seq&&this.out.length){
        this.out.shift();
        this._pump(true);
      }
      if(body.kind==='data'&&Number.isSafeInteger(body.seq)&&body.seq>0&&body.seq<=this.rx+1){
        this._secure({kind:'ack',seq:body.seq});
        if(body.seq===this.rx+1){
          this.rx=body.seq;
          this.onMessage(body.value);
        }
      }
    }
    // Stop-and-wait in each direction keeps shots ordered over duplicate,
    // interrupted and reconnected transports. Payloads are snapshotted.
    send(obj){
      if(!this.active||!this.connected||this.out.length>=64) return false;
      let value;
      try{
        const data=JSON.stringify(obj);
        if(encode.encode(data).length>128000) return false;
        value=JSON.parse(data);
      }catch{return false}
      this.out.push({kind:'data',seq:++this.tx,value});
      this._pump(false);
      return true;
    }
    _pump(force){
      const first=this.out[0];
      if(!this.connected||!first) return;
      const now=Date.now();
      if(!force&&this.sent===first.seq&&now-this.lastTry<950) return;
      this.sent=first.seq;
      this.lastTry=now;
      this._secure(first);
    }
    _tick(){
      if(!this.active) return;
      const now=Date.now();
      if(this.keys && !this.ws && now>=this.retryAt) this._connect();
      if(this.ws && now-this.serverSeen>(this.online?34000:10000)) this._offline();
      if(this.online && now-this.beat>17000){
        this.beat=now;
        this._frame('heartbeat',{},true);
      }
      const p=this.peer;
      if(this.connected&&now-p.seen>14000) this._state('disconnected');
      if(!this.active) return;
      if(this.connected){
        if(now-this.lastPing>3100){
          this.lastPing=now;
          this._secure({kind:'ping'});
        }
        this._pump(false);
      }else if(!this.host){
        if(!p?.seen && now-this.start>18000) return this._end('error');
        if(now-this.lastHello>1100){
          this.lastHello=now;
          this._post({kind:'hello',pub:this.pub});
        }
      }else if(p){
        if(!p.seen&&now-p.since>9000) this._reset();
        
      }else if(!this.channel&&!this.online&&now-this.start>18000){
        this._end('error');
      }
    }
    _end(state){
      this.close();
      this._state(state);
    }
    close(){
      if(this.closed) return;
      this.closed=true;
      this.active=this.connected=false;
      clearInterval(this.timer);
      const finish=()=>{
        this._offline();
        this.channel?.close();
        this.channel=null;
        this._reset();
        this.keys=null;
      };
      if(this.peer?.ready) this._secure({kind:'bye'}).then(finish,finish);
      else finish();
    }
  }
  globalThis.GolfRoom=GolfRoom;
})();
