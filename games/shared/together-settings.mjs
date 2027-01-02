// Both ends use the same game and track lists. A short nickname is validated
// once at room entry. Players communicate using only the phrases below.
const indices=n=>Array.from({length:n},(_,i)=>String(i));
export const games={
  'midnight-syndicate':{title:'Midnight Motor Syndicate',max:8,tracks:indices(26),min:5000,goal:'Ett varv utan datorförare. Ni kan köra genom varandra. Snabbast i mål vinner.'},
  'kart-racing':{title:'Kart Racing',max:8,tracks:indices(12),min:5000,goal:'Två varv med föremål. Snabbast i mål vinner.'},
  fjallglod:{title:'Fjällglöd',max:8,tracks:indices(12),min:5000,goal:'Gemensam start. Snabbast i mål vinner.'},
  'monster-truck-legends':{title:'Monster Truck Legends',max:4,tracks:['krossa-24'],min:3000,goal:'Krossa alla 24 bilar i din arena. Snabbast vinner.'},
  skatepark:{title:'Skatepark',label:'Stad',max:8,tracks:['sf','manhattan','stockholm'],points:10000000,goal:'Åk i samma stad och samla trickpoäng. Flest poäng vid målet vinner.'},
  'crazy-bowling':{title:'Crazy Bowling',max:6,tracks:['classic','ramp','moving','ice','neon','bumpers','bridge','spinner','mega','final'],points:30,unit:'käglor',goal:'Turas om att kasta. Flest fällda käglor på tre rutor vinner.'},
  strafflaggaren:{title:'Straffläggaren',label:'Arena',max:2,tracks:indices(4),points:5,unit:'mål',goal:'Turas om att skjuta och stå i mål. Fem straffar var. Flest mål vinner.'},
  'basket-legends-3d':{title:'Basket Legends',label:'Arena',max:8,tracks:indices(8),points:40,unit:'träffar',goal:'Sätt flest straffkast på 60 sekunder.'},
  '4-i-rad':{title:'4 i rad',label:'Bräde',max:2,tracks:['classic'],points:1,goal:'Röd börjar. Turas om att släppa brickor. Först till fyra i rad vinner.'},
  billiards:{title:'Biljard',label:'Spelform',max:2,tracks:['8','9'],points:1,goal:'Turas om på samma bord. Välj mellan 8-ball och 9-ball.'},
  pingis:{title:'Pingis',label:'Nivå',max:2,tracks:['easy','medium','pro'],points:1000,goal:'Styr racket från din sida. Först till 11 med två poängs ledning vinner.'},
  'construction-legends':{title:'Construction Legends',max:2,tracks:['dig','drive'],team:true,label:'Värdens maskin',goal:'En gräver och lastar, den andra kör dumpern till ringen och tippar gruset.'},
  'min-matbutik':{title:'Min matbutik',max:2,tracks:['shop','work'],team:true,label:'Värdens roll',goal:'Handla tillsammans! En väljer varor och betalar. Den andra fyller på hyllorna och skannar i kassan.'},
  hemlyckan:{title:'Hemlyckan',max:4,tracks:['exterior','kitchen','living','hall','bath','bedroom','kids','utility','attic','garden','doghouse'],team:true,label:'Renovera',goal:'Välj material och renovera samma rum. Alla hjälps åt. Ditt eget hus sparas separat.'},
  vattenparken:{title:'Vattenparken',max:6,tracks:['lagunen','djungeln','solracern','vulkanen','neonroret','regnbagen','park'],min:1000,goal:'Tävla i samma rutschbana eller välj stranden och utforska ön tillsammans.'},
  rymdaventyret:{title:'Rymdäventyret',max:4,tracks:['moon','mars','mercury','europa','enceladus','free'],team:true,label:'Resmål',goal:'Flyg varsin raket. Landa alla på resmålet eller välj fri flygning och utforska rymden.'},
  'rift-atv':{title:'RIFT ATV',max:4,tracks:['mud','ridge','korp','ember','blue','coast'],min:20000,goal:'Kör samtidigt. Snabbast i mål vinner. Ni kan köra genom varandra.'},
  downhill:{title:'Downhill',max:6,tracks:['london','glacier','forest'],min:25000,goal:'Snabbast ner vinner. Alla har samma cykel och styrhjälp.'},
  'empire-swing':{title:'Empire Swing',max:8,tracks:['stockholm','paris','ny'],goal:'Tre hopp var. Ditt längsta hopp räknas.'},
  minigolf:{title:'Minigolf',max:6,tracks:['1','4','7','10','13','16'],goal:'Tre hål i egen takt. Den som har minst antal slag vinner.'},
  hogtryckstvatten:{title:'Högtryckstvätten',max:4,tracks:Array.from({length:100},(_,i)=>String(i)),goal:'Hjälps åt att tvätta hela bilden. Ni vinner tillsammans!'}
};
export const colors=['#45ecfa','#ff8975','#ffdb62','#ab94ff','#69ef94','#ff8be3','#a0bdff','#fea653'];
export const avatars=['🦊','🐯','🐼','🐸','🦄','🐵','🦁','🐧','🐨','🐙','🐰','🐲'];
export const names=['Räven','Tigern','Pandan','Grodan','Enhörningen','Apan','Lejonet','Pingvinen','Koalan','Bläckfisken','Kaninen','Draken'];
export const titles=['Snabba','Glada','Coola','Modiga','Vilda','Smarta','Flygande','Starka','Roliga','Busiga','Snälla','Magiska'];
export const phrases=['Bra jobbat!','Nu kör vi!','Heja!','En gång till!','Tack för spelet!','Snyggt!'];
export const codePattern=/^[A-HJ-NP-Z2-9]{8}$/;
