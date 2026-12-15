const eastRun=[[726,28,252],[788,42,252],[882,46,252],[966,38,252],[1050,38,252],[1118,30,252]];
const westRun=eastRun.map(([x,y,z])=>[-x,y,-z]);
const transit=[...westRun.slice().reverse(),[-672,37,-252],[-420,33,-252],[-168,31,-252],[0,38,-252],[0,45,0],[0,47,252],[252,44,252],[504,36,252],[672,30,252],...eastRun];
const tours=[
 ['Över vattnet',eastRun,[663,0,252,-1]],
 ['Broarnas mästare',transit,[-1176,0,-252,-1]],
 ['Downtown Express',[[1176,32,252],[1344,46,252],[1512,55,252],[1680,35,252],[1680,32,168],[1680,51,0],[1512,58,0],[1344,45,0]],[1103,0,252,-1]],
 ['Mellan jättarna',[[1344,277,84],[1344,253,0],[1344,228,-84],[1428,210,-84],[1512,162,-84],[1512,110,0],[1512,84,168],[1428,55,168]],[1344,314,162,0]],
 ['Hamnjakten',[[-1092,39,0],[-1092,26,84],[-1092,17,168],[-1092,22,336],[-1092,28,504],[-1176,33,504],[-1260,24,504]],[-1092,58,-70,2]],
 ['Skyskrapornas dal',[[1596,232,168],[1596,192,84],[1596,164,0],[1512,137,0],[1428,102,0],[1344,94,0],[1260,69,0],[1176,42,0]],[1596,260,230,0]],
 ['Brookhaven Rush',[[-1176,25,-252],[-1260,32,-252],[-1344,46,-252],[-1344,40,-168],[-1344,31,0],[-1512,25,0],[-1512,30,168],[-1680,28,168]],[-1100,0,-252,1]],
 ['Höga höjder',[[1428,521,0],[1428,485,-84],[1428,428,-168],[1428,363,-252],[1428,255,-336],[1428,151,-420],[1428,99,-504],[1428,70,-588],[1428,36,-672]],[1428,551,76,0]],
 ['Legends Tower',[[1344,578,42],[1344,539,0],[1428,484,0],[1428,419,84],[1344,362,84],[1344,302,0],[1428,245,0],[1428,183,84],[1344,120,84],[1344,58,0]],[1344,610,108,0]],
 ['Hela storstaden',[[-1512,55,-252],[-1344,51,-252],...transit,[1260,45,252],[1428,61,252],[1596,51,252],[1764,33,252],[1848,27,252]],[-1690,65,-252,-1]]
];
const landmarks=[
 ['Legends Tower',1386,650,42,1],['Östra bron',663,0,252,-1],['Västra bron',-663,0,-252,1],
 ['Hamnen',-1092,0,168,1],['Fontäntorget',1218,0,318,0],['Basketparken',-1218,0,-274,0]
];
const extraTasks=[
 ['Högst i stan','Klättra upp på Legends Tower. Håll framåt och sprinta för att nå plattformen på 650 meter.',[1386,0,79,0]],
 ['Utan mellanlandning','Svinga från City till Downtown Heights utan att landa på bron. Håll in Svinga hela vägen.',[663,0,252,-1]],
 ['Tre stadsdelar','Besök Brookhaven, City och Downtown Heights under samma tur. Ringarna visar vägen.',[-1176,0,-252,-1],transit],
 ['Hoppet','Hoppa ut från ett tak på minst 500 meters höjd. Tryck på hopp och styr framåt.',[1374.35,650,42,1]],
 ['Under bron','Håll Svinga från servicebryggan. Svinga 70 meter under körbanan utan att nudda vattnet.',[799,1,252,-1]],
 ['Fem tak','Landa på fem olika skyskrapor som är minst 200 meter höga. På kartan syns de som gula punkter.',[1134,0,243,0]],
 ['Vattenringar','Passera alla sex ringarna längs utsidan av västra bron.',[-661,0,-270,1],westRun.map(([x,y,z])=>[x,y,z-18])],
 ['Långflygning','Färdas 1 500 meter i luften i ett svep. Följ ringarna som vägledning.',[-1764,70,-252,-1],[[-1512,46,-252],[-1260,38,-252],...transit]],
 ['Tvillingtornen','Stå på båda tornen på östra bron. Klättra på de röda pelarna på samma sida.',[748,13.76,263,-1]],
 ['Stadsguiden','Besök de två broarna, hamnen, basketparken, fontäntorget och Legends Tower. Följ markeringen eller välj ordning själv.',[-1092,0,100,2]]
];
function positionKite([x,y,z,angle]){
 h.p.set(x,y,z);h.ground=y===0||y===650||y===1||y===142;
 h.face=yaw=cameraYaw=angle*Math.PI/2;camFocus.copy(h.p).y+=1.24
}
function prepareTrip(s){
 if(s.type==='race'&&s.i>=10)positionKite(tours[s.i-10][2]);
 if(s.type!=='mission'||s.i<6)return;
 let [, ,start,route]=extraTasks[s.i-6];
 positionKite(start);s.seen=new Set();s.manual=!route;
 s.goals=(route||[]).map(v=>V(...v));s.under=0;
 if(s.i===6)s.goals=[crown.clone().add(V(0,6,0))];
 if(s.i===7)s.goals=[V(1093,31,252)];
 if(s.i===10)s.goals=[V(879,6,252)];
 if(s.i===14)s.goals=[V(770,139,263)];
 if(s.i===15)s.goals=[V(-1092,5,168)]
}
function challenge(s,dt){
 const p=h.p,seen=s.seen;
 function win(){end(true);return true}
 function retry(msg){restart(msg);return true}
 switch(s.i){
  case 6:
   if(h.ground&&p.y>=650&&Math.hypot(p.x-crown.x,p.z-crown.z)<23)return win();
   break;
  case 7:
   if(p.x<680&&h.rope)s.crossing=true;
   if(p.x>680&&p.x<1084&&h.ground)return retry('Försök igen utan att landa');
   if(p.x>=1084&&s.crossing&&s.swings>=2&&Math.abs(p.z-252)<55)return win();
   break;
  case 8:{
   const a=islandAt(p.x,p.z);
   if(a)seen.add(a.name);
   if(seen.size===3)return win();
   return false
  }
  case 9:if(s.jumpHeight>=500&&!h.ground&&p.x<1373)return win();break;
  case 10:
   if(p.y<13.7&&p.x>800&&p.x<1000&&Math.abs(p.z-252)<13&&!h.ground){
    if(h.rope?.cable)s.under+=Math.max(0,h.v.x)*dt
   }else s.under=0;
   if(s.under>=70)return win();
   break;
  case 11:
   if(h.ground&&p.y>=200)near(p,1,b=>{
    if(b.skyscraper&&contains(b,p,.36)&&Math.abs(b.h-p.y)<.1)seen.add(b.skyscraper)
   });
   if(seen.size>=5)return win();
   break;
  case 12:return false;
  case 13:
   if(s.air>=1500)return win();
   return false;
  case 14:
   if(h.ground&&p.y>=135.9&&Math.abs(p.z-252)<15){
    for(let x of [770,994])if(Math.abs(p.x-x)<6)seen.add(x);
    if(seen.size===2)return win();
    s.goals=[V(seen.has(770)?994:770,139,263)]
   }
   break;
  case 15:{
   let nearest=Infinity;
   landmarks.forEach(([name,x,y,z])=>{
    if(seen.has(name))return;
    const d=Math.hypot(p.x-x,p.z-z);
    if(d<(y?47:35)&&p.y<710){
     seen.add(name);notice(name+' ✓');sfx('star')
    }else if(d<nearest){nearest=d;s.goals[0]=V(x,y?Math.min(650,p.y+5):10,z)}
   });
   if(seen.size===landmarks.length)return win();
   break
  }
 }
 return true
}
function taskStatus(s){
 switch(s.i){
  case 6:return Math.floor(h.p.y)+' / 650 m';
  case 7:return 'Över bron · '+Math.max(0,Math.ceil(1084-h.p.x))+' m';
  case 8:return s.seen.size+' / 3 stadsdelar';
  case 9:return 'Hoppa från taket';
  case 10:return Math.floor(s.under)+' / 70 m under bron';
  case 11:return s.seen.size+' / 5 skyskrapor';
  case 12:return s.index+' / 6 vattenringar';
  case 13:return Math.floor(s.air)+' / 1 500 m';
  case 14:return s.seen.size+' / 2 brotorn';
  case 15:return s.seen.size+' / '+landmarks.length+' landmärken'
 }
}
