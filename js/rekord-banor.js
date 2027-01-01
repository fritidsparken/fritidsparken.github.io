// One catalogue for the browser and the game-records Edge Function.
// All times use integer milliseconds, distances decimetres and other scores whole units.
(()=>{
  'use strict';
  const games={};
  function game(id,title,description,icon,unit){
    const courses=[];
    games[id]={title,description,icon:icon.startsWith('/')?icon:'/games/'+id+'/'+icon,courses};
    return (key,label,min,max,group='',metric=unit,step=1)=>{
      courses.push({key,label,min,max,group,unit:metric,step,lower:metric==='ms'||metric==='slag'});
    };
  }
  const timeLimit=3600000;
  let add=game('rift-atv','RIFT ATV','Snabbaste tid eller flest trickpoäng','icon.webp','ms');
  const atvTracks=[
    ['mud','Svartmyren',27],['ridge','Kopparpasset',36],['korp','Korpåsen',32],
    ['ember','Glödpasset',41],['blue','Månskogen',32],['coast','Havsbranten',36]
  ];
  for(const [mode,label] of [['race','Tävling'],['solo','Tidsträning'],['cup','Turnering']]){
    for(const [id,title,minSeconds] of atvTracks){
      add(id+'-'+mode+'-time',title,minSeconds*1000,timeLimit,label+' · Tid','ms',10);
      add(id+'-'+mode+'-trick',title,75,150000,label+' · Trickpoäng','p',5);
    }
  }
  add=game('skatepark','Skatepark','Flest trickpoäng på en hel bana','sf/icon.webp','p');
  for(const [a,aid] of [['assist','Med hopphjälp'],['manual','Utan hopphjälp']])
    for(const [k,v] of [['stockholm','Stockholm'],['sf','San Francisco'],['manhattan','New York']])
      add(k+'-'+a,v,1,10000000,aid);
  add=game('downhill','Downhill','Snabbaste tid eller flest trickpoäng','/assets/game-icons-2026/new-downhill.webp','ms');
  for(const [a,aid] of [['assist','med styrhjälp'],['manual','utan styrhjälp']])
    for(const [m,mode] of [['race','Tävling'],['time','Tidtagning'],['trick','Trickjakt']])
      for(const [r,route,min] of [['london','London',38000],['glacier','Alptoppen',46000],['forest','Tallpasset',41000]])
        add([r,m,a].join('-'),route,m==='trick'?1:min,m==='trick'?10000000:timeLimit,mode+' · '+aid,m==='trick'?'p':'ms');
  add=game('crazy-bowling','Crazy Bowling','Flest poäng på tio rutor','/assets/game-icons-2026/new-bowling.webp','p');
  ['classic','ramp','moving','ice','neon','bumpers','bridge','spinner','mega','final'].forEach((key,i)=>
    add(key,['Klassisk','Rampen','Rörliga hinder','Isbanan','Neon Bowling','Flipperbanan','Brobanan','Snurran','Megarampen','Crazy Bowling'][i],1,300));
  add=game('pingis','Pingis Legends','Flest returer i rad i träning','icon.png','returer');
  for(const [k,v] of [['easy','Lätt'],['medium','Medel'],['pro','Proffs']])add(k,v,1,10000);
  add=game('monster-truck-legends','Monster Truck Legends','Snabbast i Tidjakt','icon.webp','ms');
  add('krossa-24','Krossa 24 bilar',5000,timeLimit,'','ms',10);
  add=game('minigolf','Minigolf','Minst antal slag på en hel runda','/assets/game-icons-2026/new-minigolf.webp','slag');
  add('round','Alla 18 hål',18,17982);
  add=game('fjallglod','Fjällglöd','Snabbast i mål, inklusive tidstillägg','icon-slopestyle.webp','ms');
  ['Lär mig','Vanlig','Expert'].forEach((aid,a)=>
    ['Mjukstarten','Björkstigen','Vågängen','Solryggen','Kvarnfallet','Liftparken','Ravinsvängen','Kopparbranten','Norrskensparken','Korpnålen','Iskatedralen','Kungslinjen']
      .forEach((route,i)=>add('p'+(i+1)+'-a'+a,route,5000,timeLimit,aid,'ms',10)));
  add=game('formula-legends','Formula Legends','Snabbaste giltiga varv i Time Trial','icon.webp','ms');
  for(const [a,level] of [['easy','Lätt'],['medium','Medel'],['sim','Simulator']])
    ['monaco','silverstone','spa','monza','suzuka','singapore','vegas','abudhabi','interlagos','berg'].forEach((key,i)=>
      add(key+'-'+a,['Monaco','Silverstone','Spa','Monza','Suzuka','Singapore','Las Vegas','Abu Dhabi','Interlagos','Bergsbanan'][i],
        [16,25,25,27,24,21,22,23,25,25][i]*1000,timeLimit,level));
  add=game('kart-racing','Kart Racing','Snabbaste varv i Time Trial','/assets/game-icons-2026/new-kart.webp','ms');
  ['tropical','alpine','neon','jungle','desert','candy','volcano','winter','sky','pirate','moon','rainbow'].forEach((key,i)=>
    add(key,['Tropical Paradise','Alpine Rush','Neon City','Jungle Adventure','Desert Canyon','Candy Kingdom','Volcano Escape','Winter Wonderland','Sky Islands','Pirate Bay','Moon Circuit','Rainbow Speedway'][i],8500,timeLimit));
  add=game('grodhoppet','Grodhoppet','Flest poäng när du når målet','/assets/game-icons-2026/new-frog.webp','p');
  for(const [d,level] of [['easy','Lätt'],['medium','Medel'],['hard','Svår']])
    ['Hela resan','Skogen','Floden','Staden','Kvällen','Bäckstigen','Tågstationen','Näckrosviken','Stjärnvägen'].forEach((name,i)=>{
      const [min,max]=[[3620,5620],[1320,1520],[1320,1520],[1320,1620],[1590,1890],[1330,1530],[1330,1630],[1330,1630],[1080,1280]][i];
      add(d+'-'+i,name,min,max,level,'p',100);
    });
  add=game('empire-swing','Empire Swing','Längsta hoppet från gungan','icon-stockholm.webp','dm');
  for(const [k,v] of [['stockholm','Stockholm'],['paris','Paris'],['ny','New York']])add(k,v,1,11080);
  globalThis.FPRecordGames=games;
})();
