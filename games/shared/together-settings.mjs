// Both ends use the same allow-list. Only numbers, game IDs and track IDs
// are accepted from the room setup form. There is no free-text channel.
export const games={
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
