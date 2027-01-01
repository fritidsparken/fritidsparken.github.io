// Match the complete instruction *after* applying the learner's choices.
// Use only verified recordings. Keep the written instruction on any error.
(()=>{
  'use strict';
  const base=new URL('./rost/',document.currentScript.src);
  const recordings=[
    ["steg-01.mp3", 6.24, "Rita håret i en mjuk båge över huvudet. Böj luggen över pannan."],
    ["steg-02.mp3", 4.36, "Rita klänningens överdel. Gör den lite bredare nertill."],
    ["steg-03.mp3", 4.39, "Rita en vid kjol med två spetsar i nederkanten."],
    ["steg-04.mp3", 4.3, "Rita en stor bladform bakom vänstra axeln."],
    ["steg-05.mp3", 3.41, "Rita en likadan vinge åt höger."],
    ["steg-06.mp3", 3.37, "Lägg två mindre blad under vingarna."],
    ["steg-07.mp3", 4.5, "Dra fyra mjuka linjer ut från vingarnas fästen."],
    ["steg-08.mp3", 4.33, "Rita två böjda armar. Låt händerna peka uppåt."],
    ["steg-09.mp3", 4.21, "Dra två smala ben ner från kjolen."],
    ["steg-10.mp3", 3.32, "Rita två små spetsiga skor."],
    ["steg-11.mp3", 5.45, "Rita två små ögon med vita blänk och en böjd mun."],
    ["steg-12.mp3", 5.3, "Rita en pinne från handen och en femuddig stjärna i toppen."],
    ["steg-13.mp3", 5.59, "Rita en stor cirkel. Lämna plats till höger för huvudet."],
    ["steg-14.mp3", 5.43, "Börja nära skalets kant och låt linjen snurra in mot mitten."],
    ["steg-15.mp3", 4.49, "Rita en kort båge innanför skalets övre kant."],
    ["steg-16.mp3", 7.43, "Rita ett rundat huvud till höger. Fortsätt längs marken och gör en spets till vänster."],
    ["steg-17.mp3", 8.51, "Rita två smala spröt. Rita ett runt öga med en mörk prick längst upp på varje spröt."],
    ["steg-18.mp3", 5.34, "Rita en liten mun som böjer sig uppåt i båda ändarna."],
    ["steg-19.mp3", 4.31, "Dra två böjda streck längst ner på kroppen."],
    ["steg-20.mp3", 9.62, "Nu är alla linjer klara. Färglägg din teckning med dina favoritfärger. Titta på färgerna i exemplet om du vill."],
    ["steg-21.mp3", 5.31, "Prova solens varma färger. Börja med ljusgult. Måla ett tunt lager."],
    ["steg-22.mp3", 6.37, "Prova havets kalla färger. Börja med ljust turkosblått. Måla ett tunt lager."],
    ["steg-23.mp3", 6.28, "Prova bärens rosa och lila färger. Börja med blekrosa. Måla ett tunt lager."],
    ["steg-24.mp3", 6.34, "Spara de ljusa partierna. Måla med orange och välj en mörkare färg till skuggorna."],
    ["steg-25.mp3", 6.33, "Spara de ljusa partierna. Måla med blått och välj en mörkare färg till skuggorna."],
    ["steg-26.mp3", 6.32, "Spara de ljusa partierna. Måla med rosa och välj en mörkare färg till skuggorna."],
    ["steg-27.mp3", 8.38, "Prova korta streck där två nyanser möts. Tryck lite lättare nära det ljusa och låt färgerna smälta ihop."],
    ["steg-28.mp3", 5.31, "Ta fram din linjeteckning. Titta på formen innan du börjar skugga."],
    ["steg-29.mp3", 7.35, "Solen är uppe till vänster. Låt den sidan vara ljus. Skugga försiktigt på andra sidan."],
    ["steg-30.mp3", 7.38, "Solen är uppe till höger. Låt den sidan vara ljus. Skugga försiktigt på andra sidan."],
    ["steg-31.mp3", 6.29, "Låt den ljusa sidan vara nästan vit. Gör mitten grå och skuggan mörkare."],
    ["steg-32.mp3", 4.43, "Mjuka upp skuggan. Låt den långsamt övergå i ljus."],
    ["steg-33.mp3", 6.39, "Gör skuggan tydligare. Låt sidan som är vänd mot ljuset vara ljus."],
    ["steg-34.mp3", 4.54, "Rita en stor oval mitt på papperet."],
    ["steg-35.mp3", 4.24, "Rita en mindre rund form ovanför skalet."],
    ["steg-36.mp3", 4.49, "Böj ett streck från huvudet åt vänster."],
    ["steg-37.mp3", 4.27, "Rita ett likadant böjt streck åt höger."],
    ["steg-38.mp3", 4.29, "Dra tre korta böjda ben från sidan."],
    ["steg-39.mp3", 4.21, "Gör tre ben på den andra sidan."],
    ["steg-40.mp3", 4.37, "Rita tre runda prickar på vänstra vingen."],
    ["steg-41.mp3", 3.26, "Lägg tre prickar på andra vingen."],
    ["steg-42.mp3", 5.6, "Rita två runda ögon på samma höjd. Spara små vita blänk."],
    ["steg-43.mp3", 5.51, "Böj munnen som en skål. Rita en liten tunga längst ner."],
    ["steg-44.mp3", 4.4, "Rita en liten platt oval snett under varje öga."],
    ["steg-45.mp3", 6.46, "Bygg upp håret med stora runda lockar. Lägg till fyra små böjar inuti lockarna."],
    ["steg-46.mp3", 7.47, "Rita en svept frisyr över pannan och ner vid öronen. Rita två bågar som följer håret."],
    ["steg-47.mp3", 4.37, "Rita hakan och kinderna som en rund båge."],
    ["steg-48.mp3", 3.78, "Rita en rund hårknut uppe på huvudet."],
    ["steg-49.mp3", 5.61, "Rita en bred oval. Lämna plats för öronen ovanför huvudet."],
    ["steg-50.mp3", 6.21, "Rita två mjuka trianglar på huvudet. Gör en mindre triangel i varje öra."],
    ["steg-51.mp3", 6.31, "Rita två små kullar som ögon. Gör en nos med ett leende under."],
    ["steg-52.mp3", 7.38, "Böj ögonen nedåt som två skålar. Rita en liten nos och en kort båge som mun."],
    ["steg-53.mp3", 7.26, "Rita två runda ögon med vita blänk. Gör en liten nos och ett O som mun."],
    ["steg-54.mp3", 6.32, "Dra tre morrhår från varje kind. Gör tre korta, tjocka streck på pannan."],
    ["steg-55.mp3", 7.31, "Ta fram din teckning. Se till att alla linjer är klara innan du börjar färglägga."],
    ["steg-56.mp3", 8.32, "Gör ett mörkt öga med en liten vit fläck. Rita ett leende nära kanten."]
  ];
  const entries=new Map();
  for(const [file,duration,text,offset=0] of [...recordings,...(window.RitInspelningar||[])]){
    if(entries.has(text))throw Error('Dubbel röstinspelning: '+file);
    entries.set(text,{file:new URL(file,base).href,duration,offset});
  }
  const choose=text=>entries.get(text)||null;
  const buffers=new Map();
  let ctx,active,sequence=0,controller=null;
  function context(){
    if(!ctx||ctx.state==='closed'){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)throw Error('Audio unavailable');
      ctx=new AC();
    }
    return ctx;
  }
  function unlock(){try {context().resume().catch(()=>{})}catch{}}
  function stop(){
    ++sequence;
    controller?.abort();controller=null;
    if(active){
      const {source,gain}=active;
      active=null;
      try{
        const t=ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setTargetAtTime(0,t,.004);
        source.stop(t+.024);
      }catch{source.disconnect()}
    }
  }
  async function load(file,audio,signal){
    if(buffers.has(file))return buffers.get(file);
    const response=await fetch(file,{signal});
    if(!response.ok)throw Error('Recording unavailable');
    const decoded=await audio.decodeAudioData(await response.arrayBuffer());
    if(signal.aborted)return;
    // Limit decoded memory on mobile, even with a high sample rate.
    const bytes=b=>b.length*b.numberOfChannels*4;
    let size=bytes(decoded);
    for(const b of buffers.values())size+=bytes(b);
    for(const [key,b] of buffers){
      if(size<=32*1024*1024)break;
      size-=bytes(b);buffers.delete(key);
    }
    buffers.set(file,decoded);
    return decoded;
  }
  function position(){
    if(controller)return 0;
    if(!active)return null;
    const elapsed=active.from+Math.max(0,ctx.currentTime-active.started);
    return elapsed<active.duration ? elapsed : null;
  }
  async function play(clip,from=0){
    stop();
    const ticket=sequence,audio=context(),request=new AbortController();
    controller=request;
    let timer;
    try{
      const timeout=new Promise((_,reject)=>{
        timer=setTimeout(()=>{request.abort();reject(Error('Audio timeout'))},9000);
      });
      const [,buffer]=await Promise.race([Promise.all([audio.resume(),load(clip.file,audio,request.signal)]),timeout]);
      if(ticket!==sequence||request.signal.aborted)return;
      if(clip.offset && clip.offset+clip.duration>buffer.duration+.01)throw Error('Incomplete recording');
      const source=audio.createBufferSource(),gain=audio.createGain();
      source.buffer=buffer;
      source.connect(gain);gain.connect(audio.destination);
      source.onended=()=>{source.disconnect();gain.disconnect();if(active?.source===source)active=null};
      const duration=clip.offset?clip.duration:buffer.duration;
      const started=audio.currentTime;
      if(from>0){
        gain.gain.setValueAtTime(0,started);
        gain.gain.linearRampToValueAtTime(1,started+.008);
      }
      source.start(started,clip.offset+from,duration-from);
      active={source,gain,from,started,duration};
      return duration;
    }finally{
      clearTimeout(timer);
      if(controller===request)controller=null;
    }
  }
  window.RitRost={play,stop,position,unlock,choose,entries};
})();
