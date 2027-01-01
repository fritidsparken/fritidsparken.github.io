// 25 original, child-friendly motifs. Each step adds visible linework;
// all paintable regions use exactly the same geometry in the final colouring step.
(({add,s,o,eye})=>{
const extra=[];
const red='#ee665e',orange='#f4a44b',yellow='#ffd65c',cream='#fff0c8',green='#72bf75',darkGreen='#359673',sky='#83d2ed',blue='#5096d4',navy='#536d98',pink='#f9a2c0',purple='#b49bdf',brown='#ab7956',sand='#e9ba88',grey='#b4c5d3',dark='#52677c';
const p=(d,c=null,w=3.1,z=0)=>[d,c,w,z];
const line=(...d)=>d.map(x=>p(x,null,2.4));
const dots=(pts,r,c='#ink')=>pts.map(([x,y])=>o(x,y,r,r,c,1.8));
const eyePair=(x,y,d,r=8)=>[...eye(x-d,y,r),...eye(x+d,y,r)];
const rect=(x,y,w,h,r=8,c=cream,z=0)=>p(`M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h-r}Q${x+w} ${y+h} ${x+w-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`,c,3.1,z);
function lesson(id,name,category,difficulty,hint,steps){
  add(id,steps);extra.push({id,name,subjectKind:category,difficulty,hint,isNew:true});
}
lesson('nyckelpiga','Nyckelpiga','Djur','Lätt','Tänk på skalet som en rund boll med en rak linje i mitten.',[
 s('Runda skalet','Rita en stor oval mitt på papperet.',o(160,177,95,101,red)),
 s('Huvudet','Rita en mindre rund form ovanför skalet.',p('M104 95Q96 43 160 39Q224 43 216 95Q160 64 104 95Z',dark)),
 s('Dela vingarna','Börja mitt på skalets överkant, precis under huvudet. Dra en lätt böjd linje ner till skalets nederkant.','M160 77Q153 176 160 278'),
 s('Vänstra känselsprötet','Böj ett streck från huvudet åt vänster.','M131 43Q108 16 84 23'),
 s('Högra känselsprötet','Rita ett likadant böjt streck åt höger.','M189 43Q212 17 237 25'),
 s('Vänstra benen','Dra tre korta böjda ben från sidan.',...line('M77 128L45 115L35 128','M65 177L34 174L24 190','M82 231L49 239L45 258')),
 s('Högra benen','Gör tre ben på den andra sidan.',...line('M243 128L275 115L285 128','M255 177L286 174L296 190','M238 231L271 239L275 258')),
 s('Tre vänstra prickar','Rita tre runda prickar på vänstra vingen.',...dots([[126,121],[102,180],[133,229]],14,dark)),
 s('Tre högra prickar','Lägg tre prickar på andra vingen.',...dots([[194,121],[218,180],[187,229]],14,dark)),
 s('Ögon och leende','Rita två små ögon med vita blänk och en böjd mun.',...eyePair(160,58,14,6),'M151 69Q160 77 169 69')
]);
lesson('snigel','Snigel','Djur','Lätt','Följ snäckans spiral långsamt från utsidan till mitten.',[
 s('Det runda skalet','Rita en stor cirkel. Lämna plats till höger för huvudet.',o(142,159,93,91,sand)),
 s('Spiralen','Börja nära skalets kant och låt linjen snurra in mot mitten.','M220 177C218 109 155 82 110 112C53 152 98 220 145 211C191 204 194 155 161 143C133 132 117 158 135 174'),
 s('Skalets blänk','Rita en kort båge innanför skalets övre kant.',...line('M68 140Q84 98 124 90')),
 s('Huvudet och kroppen','Rita ett rundat huvud till höger. Fortsätt längs marken och gör en spets till vänster.',p('M230 146Q239 134 253 139Q280 144 281 180L291 236Q298 265 268 265H55Q32 265 28 247Q58 222 80 220',green,3.1,-1)),
 s('Spröt och ögon','Rita två smala spröt. Rita ett runt öga med en mörk prick längst upp på varje spröt.',
   p('M237 144L219 89L229 85L248 140',green,3,-2),p('M258 141L270 74L280 76L270 150',green,3,-2),
   o(224,85,13,13,cream),o(227,85,5,5,'#ink',1.8),o(276,72,13,13,cream),o(278,72,5,5,'#ink',1.8)),
 s('Leendet','Rita en liten mun som böjer sig uppåt i båda ändarna.',p('M245 187Q257 203 270 186',null,2.6)),
 s('Veck på foten','Dra två böjda streck längst ner på kroppen.',...line('M66 248Q86 255 109 251','M177 254Q205 254 217 239'))
]);
lesson('bi','Humla','Djur','Lätt','Rita vingarna som två mjuka droppar och följ de breda ränderna.',[
 s('Kroppen','Rita en stor liggande oval.',o(162,185,104,75,yellow)),
 s('Vänstra vingen','Rita en stor droppe från ryggen uppåt åt vänster.',p('M131 122C56 119 35 38 90 40C135 41 149 81 153 113Z',sky,3,-1)),
 s('Högra vingen','Rita nästa droppe uppåt åt höger.',p('M158 112C167 39 248 19 246 65C243 100 208 117 175 130Z',sky,3,-1)),
 s('Vingarnas linjer','Följ två korta bågar inne i vingarna.',...line('M79 59Q106 69 130 106','M226 55Q201 73 176 106')),
 s('Bakre randen','Rita en böjd rand som följer kroppens rundning.',p('M88 132Q58 176 82 225Q95 238 116 245Q91 180 119 117Q104 121 88 132Z',dark,2.5)),
 s('Mittenranden','Rita en andra bred rand mitt på kroppen.',p('M142 111Q117 182 145 259L173 260Q151 181 174 111Z',dark,2.5)),
 s('Ögon','Rita två glada ögon nära höger sida.',...eyePair(218,169,17,9)),
 s('Mun','Lägg till ett litet leende.',p('M211 191Q220 207 231 191',null,2.5)),
 s('Känselspröt','Böj två streck upp från huvudet.',...line('M209 120Q210 97 195 92','M239 132Q254 108 270 110')),
 s('Gadd och ben','Rita en liten spets baktill och två korta ben.',p('M59 179L35 192L60 201',dark,2.8),...line('M134 257L124 277','M178 258L188 277'))
]);
lesson('haj','Haj','Djur','Medel','Gör kroppen strömlinjeformad och låt fenorna peka ut från den.',[
 s('Hajens kropp','Rita en lång, rundad fiskkropp med nos åt vänster.',p('M25 168Q76 105 165 118Q222 129 256 163Q224 211 158 215Q69 229 25 168Z',sky)),
 s('Stjärtfenan','Rita två stora spetsar vid den smala bakänden.',p('M248 161Q255 103 296 80Q278 151 278 174Q288 218 297 248Q264 226 247 186Z',blue,3,-1)),
 s('Ryggfenan','Lägg en hög, böjd triangel på ryggen.',p('M121 120Q150 54 196 50Q167 83 180 123',blue,3,-1)),
 s('Bröstfenan','Rita en böjd fena nedåt från sidan.',p('M153 183Q156 235 198 263Q206 226 192 179Z',blue)),
 s('Magens fält','Följ underkanten med en mjuk båge från nosen.',p('M27 169Q108 192 153 183Q158 206 158 215Q69 229 25 168Z',cream,2.4)),
 s('Öga','Rita ett runt öga högt upp vid nosen.',...eye(81,151,11)),
 s('Ögonbryn','Rita en mjuk båge ovanför ögat.','M69 134Q82 127 95 136'),
 s('Munnen','Rita en bred, lite uppåtböjd mun.',p('M38 179Q77 184 112 177Q98 205 66 198Z',dark,2.6)),
 s('Tänderna','Rita två små trianglar längs munnens övre kant. Låt tänderna vara vita.',p('M56 182L64 192L72 183Z','#fff',1.8),p('M78 183L86 193L94 181Z','#fff',1.8)),
 s('Gälar','Rita tre korta bågar bakom huvudet.',...line('M123 148Q114 163 124 177','M135 145Q126 161 136 175','M147 146Q139 159 148 173'))
]);
lesson('val','Blåval','Djur','Lätt','Rita stor, rund kropp och en bred stjärtfena.',[
 s('Kroppen','Rita en stor mjuk droppe som smalnar av åt höger.',p('M27 158C26 86 119 75 188 130Q228 161 252 144Q249 184 217 218C126 271 23 244 27 158Z',blue)),
 s('Stjärtfenan','Rita två rundade spetsar som möts vid stjärten.',p('M246 155Q218 109 230 75Q257 85 269 113Q284 81 307 76Q310 128 252 165Z',sky,3,-1)),
 s('Magen','Rita en lång mjuk båge längs undersidan.',p('M28 189Q103 218 194 201Q212 200 227 207Q174 257 98 245Q42 235 28 189Z',cream,2.5)),
 s('Fenans form','Rita en bred droppe från sidan nedåt.',p('M133 174Q120 222 159 260Q193 245 177 202Z',sky)),
 s('Ögat','Rita ett runt öga med blänk.',...eye(73,154,10)),
 s('Leendet','Böj ett vänligt leende vid nosen.','M39 184Q62 198 88 179'),
 s('Tre maglinjer','Följ magen med tre böjda streck.',...line('M52 201Q78 217 107 220','M63 214Q89 232 122 232','M86 232Q106 240 133 238')),
 s('Blåshål','Rita en liten oval högst upp.',o(94,103,10,3,dark)),
 s('Vattenstrålar','Rita tre mjuka sprut åt olika håll.',...line('M94 93Q86 48 60 59','M95 92Q92 39 108 40','M100 92Q125 54 147 61')),
 s('Dropparna','Rita tre små vattendroppar i luften.',o(57,49,5,8,sky),o(109,28,5,8,sky),o(150,51,5,8,sky))
]);
lesson('blackfisk','Bläckfisk','Djur','Medel','Låt armarna svänga mjukt utan raka hörn.',[
 s('Stort huvud','Rita ett runt huvud som är bredast upptill.',p('M75 132C74 25 246 25 245 132Q250 192 205 205H115Q70 192 75 132Z',purple)),
 s('Yttre vänsterarm','Låt armen slingra sig ut åt vänster.',p('M82 163C47 178 16 182 28 215Q35 235 60 206Q74 196 106 199Z',pink,3,-1)),
 s('Yttre högerarm','Låt nästa arm slingra sig åt höger.',p('M238 163C273 178 304 182 292 215Q285 235 260 206Q246 196 214 199Z',pink,3,-1)),
 s('Två långa mittarmar','Rita två breda armar som böjer sig neråt.',p('M109 188Q79 224 66 260Q71 286 94 265Q115 233 137 204Z',purple,3,-1),p('M211 188Q241 224 254 260Q249 286 226 265Q205 233 183 204Z',purple,3,-1)),
 s('Armarna i mitten','Rita två kortare armar längst ner.',p('M138 197Q108 248 126 281Q142 294 152 269Q145 235 160 207Z',pink,3,-1),p('M182 197Q212 248 194 281Q178 294 168 269Q175 235 160 207Z',pink,3,-1)),
 s('Sista armspetsarna','Lägg två små slingor bakom de andra.',p('M96 193Q52 236 42 261Q52 277 72 260L129 198Z',purple,3,-2),p('M224 193Q268 236 278 261Q268 277 248 260L191 198Z',purple,3,-2)),
 s('Ögon','Rita två stora ögon med blänk.',...eyePair(160,127,33,12)),
 s('Mun','Rita en glad böjd mun.',p('M141 157Q160 181 179 157Z',red,2.3)),
 s('Kinder','Gör två små ovala kinder.',o(116,155,13,6,pink,2),o(204,155,13,6,pink,2)),
 s('Sugkoppar','Rita fyra runda detaljer på de långa armarna.',...dots([[95,235],[81,254],[225,235],[239,254]],4,cream))
]);
lesson('sjohast','Sjöhäst','Djur','Svårt','Börja med en lång böjd siluett och avsluta svansen med en spiral.',[
 s('Kropp och svans','Rita en lång rundad kropp som böjer sig till en spiralsvans.',p('M143 98C182 153 146 168 183 197C231 219 221 272 180 287C142 301 107 274 116 248Q130 222 155 246C127 238 134 268 163 263C191 259 191 235 151 222Q85 207 81 152Q79 108 143 98Z',orange)),
 s('Huvudet','Gör en hästlik form med rund panna.',p('M111 107Q76 63 118 36Q168 9 192 59L222 83L213 104L182 99Q163 127 129 122Z',yellow)),
 s('Nosen','Dra ett kort streck vid nosspetsen.','M205 89L220 91'),
 s('Ryggfenan','Rita tre små rundade bågar som sitter ihop längs sjöhästens rygg.',p('M89 127Q57 115 56 145Q43 161 63 172Q60 192 89 188Z',pink,3,-1)),
 s('Fenans streck','Dra tre korta streck på fenan.',...line('M63 141L84 145','M60 155L81 159','M65 174L88 177')),
 s('Kronan','Rita två spetsar som en liten krona på huvudet.',p('M116 36L113 18L134 26L149 12L163 31',orange,3,-1)),
 s('Ögat','Rita ett stort öga med en ljus glimt.',...eye(159,64,13)),
 s('Kind','Sätt en liten oval på kinden.',o(169,89,12,6,pink,2)),
 s('Magens båge','Följ framsidan med en böjd linje.','M139 120Q147 176 172 202Q204 224 197 246'),
 s('Magens ränder','Dra korta streck mellan magens båge och ytterkanten.',...line('M143 142L158 141','M148 161L162 159','M156 179L166 176','M167 195L177 191')),
 s('Svansens ränder','Dra tre korta streck tvärs över svansen.',...line('M197 246L213 248','M180 258L200 273','M155 264L153 289'))
]);
lesson('flamingo','Flamingo','Djur','Medel','Se hur den långa halsen bildar ett mjukt S.',[
 s('Kroppen','Rita en liggande oval med spetsig stjärt.',p('M57 179Q78 124 155 148Q220 158 260 135Q239 213 155 224Q91 228 57 179Z',pink)),
 s('Halsen','Rita ett långt S från kroppen upp till huvudet.',p('M118 157C101 113 181 108 170 69Q160 41 135 57L119 38C173 -2 213 52 192 93Q182 116 153 136L152 157Z',pink,3,-1)),
 s('Huvudet','Rita en rundad form längst upp på halsen.',o(130,48,30,26,pink)),
 s('Näbben','Gör en tjock böjd näbb till vänster.',p('M105 41Q67 38 67 63Q68 83 98 91L108 69Q89 65 105 61Z',cream)),
 s('Mörka näbbspetsen','Rita en kort linje som delar näbben.',p('M67 63Q68 83 98 91L103 78Q82 74 84 57Z',dark,2.1)),
 s('Ögat','Rita ett litet vaket öga.',...eye(128,44,7)),
 s('Vingen','Böj en lång spetsig form över kroppen.',p('M100 167Q142 145 224 176Q190 224 128 204Z','#f178a9')),
 s('Fjäderlinjer','Lägg tre mjuka bågar inuti vingen.',...line('M130 178Q154 195 177 185','M148 167Q175 185 197 178','M127 193Q149 205 159 199')),
 s('Rakt ben','Dra två smala linjer från kroppen nedåt.',p('M140 223L142 291H153L152 223',orange,3,-1)),
 s('Böjt ben','Rita det andra benet som en mjuk vinkel.',p('M176 222L192 253L156 271L160 279L204 256L189 218',orange,3,-1)),
 s('Fötterna','Rita smala tår vid benens ändar.',...line('M142 291L125 298H159','M157 273L144 268'))
]);
lesson('solros','Solros','Natur','Lätt','Bygg blomman från mitten och utåt.',[
 s('Blommans mitt','Rita en rund cirkel högt upp på papperet.',o(160,115,53,53,brown)),
 ...[[-90,-45], [0,45],[90,135],[180,225]].map((angles,i)=>s(['Övre kronbladen','Högra kronbladen','Nedre kronbladen','Vänstra kronbladen'][i],["Rita två spetsiga kronblad från cirkeln. Rita ett rakt upp och ett snett upp åt höger.", "Rita två spetsiga kronblad från cirkeln. Rita ett åt höger och ett snett ner åt höger.", "Rita två spetsiga kronblad från cirkeln. Rita ett rakt ner och ett snett ner åt vänster.", "Rita två spetsiga kronblad från cirkeln. Rita ett åt vänster och ett snett upp åt vänster."][i],...angles.map(a=>{
   const t=a*Math.PI/180,pt=(r,b)=>[160+r*Math.cos(t+b),115+r*Math.sin(t+b)].map(v=>Math.round(v)).join(' ');
   return p('M'+pt(48,-.29)+'Q'+pt(81,-.32)+' '+pt(100,0)+'Q'+pt(80,.32)+' '+pt(48,.29)+'Z',yellow,3,-1);
 }))),
 s('Stjälken','Rita två parallella linjer nedåt.',p('M154 210L153 292H167L166 210Z',green,3,-2)),
 s('Vänstra bladet','Rita en spetsig oval snett ut åt vänster.',p('M155 253Q87 260 65 219Q121 210 155 253Z',green)),
 s('Högra bladet','Rita ett blad som pekar snett uppåt åt höger.',p('M165 270Q193 223 257 231Q232 273 165 270Z',green)),
 s('Bladnerver','Dra ett streck från fästet till spetsen på varje blad.',...line('M155 253Q108 235 74 223','M165 270Q210 248 248 234')),
 s('Frön i mitten','Rita tio små cirklar i tre rader inne i blomman.',...dots([[138,94],[160,94],[182,94],[127,115],[149,115],[171,115],[193,115],[138,136],[160,136],[182,136]],3,sand))
]);
lesson('kaktus','Kaktus i kruka','Natur','Lätt','Rita de rundade armarna och ge krukan ett roligt mönster.',[
 s('Kaktusens stam','Rita en hög stam med rundad topp. Lämna den öppen nertill.',p('M126 228V66Q126 29 160 29Q194 29 194 66V228Z',green)),
 s('Vänster arm','Rita en svängd arm uppåt åt vänster.',p('M126 184Q55 184 55 130V96Q55 79 72 79Q88 79 88 96V124Q88 147 126 145Z',green,3,-1)),
 s('Höger arm','Rita nästa arm lite högre upp.',p('M194 158Q260 158 260 105V69Q260 52 243 52Q226 52 226 69V100Q226 123 194 122Z',green,3,-1)),
 s('Stammens ränder','Följ stamformen med två mjuka linjer.',...line('M146 58Q138 126 145 222','M174 58Q181 126 175 222')),
 s('Armränder','Följ armarna med var sin böjd linje.',...line('M71 99V124Q71 158 114 163','M244 72V105Q244 137 206 141')),
 s('Krukan','Rita en kruka som smalnar av nedåt.',p('M78 229L101 294H219L242 229Z',orange)),
 s('Krukans kant','Rita en bred avrundad kant ovanför krukan.',rect(70,212,180,25,7,sand,1)),
 s('Krukans mönster','Dra en sicksacklinje tvärs över krukan.','M91 253L110 267L130 253L150 267L170 253L190 267L210 253L229 267'),
 s('Små taggar','Rita korta, försiktiga streck vid kaktusens kanter.',...line('M126 81L116 76','M126 120L116 114','M194 84L203 78','M194 192L203 186','M55 115L45 111','M260 86L270 81')),
 s('En liten blomma','Rita två rundade kronblad på toppen.',p('M157 31Q139 14 150 7Q162 8 164 21Q180 2 185 15Q183 32 164 36Z',pink,2.4))
]);
lesson('svamp','Flugsvamp','Natur','Lätt','Låt hatten bli som ett stort paraply över foten.',[
 s('Svampens fot','Rita en bred stam som smalnar av högt upp.',p('M137 149Q139 200 114 268Q157 288 206 268Q181 200 183 149Z',cream)),
 s('Hattens undersida','Rita en bred, låg båge under hatten. Lämna plats för hattens ovansida.',o(160,161,124,27,sand)),
 s('Hatten','Rita en stor båge över foten. Bind ihop ändarna med en flack båge.',p('M36 160C43 98 99 43 160 43S277 98 284 160Q160 184 36 160Z',red)),
 s('Vita fläckar upptill','Rita tre olika stora ovala fläckar.',o(142,71,16,10,cream,2.5),o(182,80,10,15,cream,2.5),o(101,94,12,8,cream,2.5)),
 s('Fläckarna till vänster','Rita två större ovala fläckar.',o(80,134,19,10,cream,2.5),o(120,142,10,6,cream,2.5)),
 s('Fläckarna till höger','Gör tre fläckar i olika storlekar.',o(234,117,16,11,cream,2.5),o(200,140,11,7,cream,2.5),o(265,149,7,5,cream,2.5)),
 s('Skivorna','Dra små linjer på den synliga undersidan.',...line('M61 170L87 176','M93 177L109 183','M224 181L241 175','M256 175L272 168')),
 s('Ringen på foten','Rita en mjuk vågig krage runt foten.',p('M137 188Q160 200 183 188L191 215Q174 224 160 212Q147 224 129 214Z',cream,2.6)),
 s('Streck på foten','Dra två korta böjda linjer nedåt.',...line('M144 230Q140 255 134 266','M176 231Q179 248 186 266')),
 s('Grässtrån','Rita små spetsiga grässtrån bredvid svampen.',...line('M47 281L61 261L65 281L81 254L83 281','M229 282L241 260L245 281L259 251L263 281'))
]);
lesson('regnbage','Regnbåge','Natur','Lätt','Alla bågar har samma mittpunkt och lite mindre radie för varje färg.',[
 ...Array.from({length:8},(_,i)=>{
    const r=132-i*13,ri=r-13,y=205;
    const edge=`M${160-r} ${y}A${r} ${r} 0 0 1 ${160+r} ${y}`;
    const region=edge+`L${160+ri} ${y}A${ri} ${ri} 0 0 0 ${160-ri} ${y}Z`;
    const colors=[red,orange,yellow,green,sky,blue,purple];
    const title=['Ytterbågen','Andra bågen','Tredje bågen','Fjärde bågen','Femte bågen','Sjätte bågen','Sjunde bågen','Innerbågen'][i];
    const text=['Rita en stor båge från vänster till höger. Lämna plats för molnen.','Rita nästa båge lite längre in. Håll samma avstånd hela vägen.','Följ den förra bågen. Nu har du plats för två färger.','Rita en ny båge innanför den tredje.','Börja lite längre in och rita en mindre båge.','Följ den femte bågen med en ny, lite mindre båge.','Rita en båge till. Lämna plats för en sista båge.','Rita den minsta bågen. Nu har du sju fält att färglägga senare.'][i];
    return s(title,text,[edge,colors[i]||null,2.5,-i,region]);
 }),
 s('Molnet till vänster','Rita ett litet moln av runda kullar.',p('M17 224Q7 197 32 186Q37 164 58 176Q75 151 99 177Q124 169 129 194Q146 210 129 228Q77 243 17 224Z',cream,3,1)),
 s('Molnet till höger','Rita ett till moln vid andra änden.',p('M191 224Q174 208 192 192Q193 168 216 179Q240 150 259 177Q285 171 290 191Q315 205 302 226Q248 241 191 224Z',cream,3,1)),
 s('Regndropparna','Rita tre små droppar under molnen.',...[[59,259],[108,254],[247,256]].map(([x,y])=>p(`M${x} ${y-13}Q${x-16} ${y+7} ${x} ${y+10}Q${x+16} ${y+7} ${x} ${y-13}Z`,sky,2.1)))
]);
lesson('vulkan','Vulkan','Natur','Medel','Gör ett brett berg och rita lavan som rinnande floder.',[
 s('Berget','Rita två sneda bergssidor. Lämna en öppning för kratern högst upp och plats för stenarna längst ner.',p('M27 277L119 108L197 108L294 277Z',brown)),
 s('Kratern','Rita en oval öppning vid toppen.',o(158,108,39,11,dark)),
 s('Lavaflödet','Rita en vågig tunga ned från kratern.',p('M128 119Q134 158 117 172Q102 196 132 203Q166 207 163 243Q177 258 190 241Q201 207 171 189Q151 164 184 119Z',orange,2.8)),
 s('Lava i mitten','Följ den slingrande lavan med en tunn linje.',...line('M147 128Q155 157 139 179Q134 193 156 193Q183 205 177 233')),
 s('Bergsidan till vänster','Rita två kantiga sprickor i berget.',...line('M108 153L94 185L97 201L70 243','M92 201L76 211')),
 s('Bergsidan till höger','Gör sprickor på den andra sidan.',...line('M207 159L220 194L217 215L245 251','M218 215L237 218')),
 s('Rökpelaren','Rita ett mjukt stort rökmoln ovanför kratern.',p('M152 95Q114 84 127 64Q99 43 123 29Q137 4 160 20Q184 6 196 29Q224 48 200 62Q211 88 169 94Z',grey)),
 s('Virvlar i röken','Rita ett par mjuka bågar inuti molnet.',...line('M139 60Q153 46 167 60Q180 74 167 82','M164 39Q180 30 190 45')),
 s('Glödande stenar','Rita fyra små droppar i luften.',...[[91,78],[226,75],[106,43],[243,112]].map(([x,y])=>p(`M${x} ${y-8}Q${x-12} ${y+6} ${x} ${y+9}Q${x+12} ${y+6} ${x} ${y-8}Z`,red,2.2))),
 s('Små stenblock','Rita små kantiga stenar vid bergets fot.',p('M38 278L46 264L61 267L68 283Z',grey,2.4),p('M245 279L255 263L270 266L281 283Z',grey,2.4))
]);
lesson('tekanna','Tekanna','Saker','Lätt','Börja med den stora runda kannan och lägg till handtag och pip.',[
 s('Kannans kropp','Rita en rund kanna med en rak öppning upptill.',p('M95 117Q60 160 77 218Q97 258 160 258Q223 258 243 218Q260 160 225 117Z',sky)),
 s('Pipen','Rita en svängd pip som smalnar av uppåt.',p('M79 176Q48 163 38 116L18 111Q24 188 79 212Z',sky,3,-1)),
 s('Pipens öppning','Rita en avlång oval längst ut.',o(28,114,11,4,navy,2.2)),
 s('Handtaget','Gör ett böjt handtag med en öppning på höger sida.',p('M243 142Q300 113 305 172Q309 220 243 228L247 211Q289 199 284 173Q282 145 249 162Z',blue,3,-1)),
 s('Locket','Rita en bred liten kupol på kannan.',p('M91 117Q99 86 160 85Q221 86 229 117Z',cream)),
 s('Knoppen','Rita en liten rund knopp på locket.',o(160,79,15,10,orange)),
 s('Kanten under locket','Dra en lång mjuk båge längs lockets kant.','M91 117Q160 132 229 117'),
 s('Dekorband','Rita två mjuka bågar tvärs över kannan.',...line('M78 207Q160 233 242 207','M86 218Q160 243 234 218')),
 s('Blomma på kannan','Rita fem små runda kronblad mitt på kannan.',...[[160,150],[175,162],[169,181],[151,181],[145,162]].map(([x,y])=>o(x,y,10,10,pink,2.2))),
 s('Blommans mitt','Rita en liten cirkel där kronbladen möts.',o(160,167,8,8,yellow,2.2))
]);
lesson('ryggsack','Ryggsäck','Saker','Lätt','Låt framfickan och dragkedjan följa väskans rundade form.',[
 s('Väskans form','Rita en mjuk rektangel med rundad topp.',p('M77 263V108Q77 55 160 55Q243 55 243 108V263Q243 281 225 281H95Q77 281 77 263Z',blue)),
 s('Handtaget','Rita en liten ögla över väskan.',p('M136 57V38Q136 25 160 25Q184 25 184 38V57H173V41Q160 30 147 41V57Z',navy,3,-1)),
 s('Vänster axelrem','Rita en bred böjd rem bakom vänster kant.',p('M83 94Q29 100 35 218Q38 253 78 258V239Q50 233 54 192Q50 130 81 116Z',navy,3,-1)),
 s('Höger axelrem','Rita nästa rem bakom höger kant.',p('M237 94Q291 100 285 218Q282 253 242 258V239Q270 233 266 192Q270 130 239 116Z',navy,3,-1)),
 s('Väskans dragkedja','Följ toppen med en mjuk båge.',...line('M91 151V111Q91 70 160 70Q229 70 229 111V151')),
 s('Framfickan','Rita en stor rundad rektangel på framsidan.',rect(101,160,118,99,15,sky)),
 s('Fickans dragkedja','Dra en rak linje nära fickans övre kant.','M105 182H215'),
 s('Dragkedjornas handtag','Rita två små avlånga handtag.',rect(222,144,12,19,3,orange),rect(185,179,12,19,3,orange)),
 s('Märket','Rita en liten stjärna på väskan.',p('M160 91L168 108L187 110L173 123L177 142L160 133L143 142L147 123L133 110L152 108Z',yellow,2.4)),
 s('Sömmar','Rita några korta streck nära fickans nedre kant.',...line('M113 247H128','M139 247H154','M165 247H180','M191 247H206'))
]);
lesson('sneaker','Gympasko','Saker','Medel','Rita skon från sidan, med en tjock sula och snören.',[
 s('Skons form','Rita den höga hälen till vänster. Böj skons ovansida ner mot tån till höger. Lämna plats för öppningen och sulan.',p('M36 185L45 88Q67 65 93 86L135 130Q180 159 240 163Q285 169 286 212H36Z',sky)),
 s('Sulan','Rita en tjock rundad sula längs skons botten.',p('M33 208H287Q300 213 294 239Q291 251 273 251H50Q26 251 29 229Z',cream)),
 s('Hälens fält','Följ hälens form med en böjd linje.',p('M36 185L45 88Q67 65 93 86L103 101Q76 105 73 153L73 208H36Z',blue,2.6)),
 s('Öppningen','Rita en långsmal öppning över hälen.',p('M50 86Q69 61 94 82L117 107Q85 113 50 86Z',navy,2.5)),
 s('Tåns fält','Rita en böjd linje som delar av tån.',p('M224 164Q285 165 286 208H225Q234 187 224 164Z',cream,2.6)),
 s('Snörningsfältet','Rita ett snett band på skon. Låt det luta nedåt åt höger.',p('M104 108L143 132L190 157L177 181L122 153Z',blue,2.4)),
 s('Skosnören','Rita fyra korta diagonala streck över snörningen.',...line('M121 126L141 122','M134 140L159 134','M149 151L174 144','M164 162L189 156')),
 s('Sidans mönster','Rita ett spetsigt märke på skons sida.',p('M91 174L121 191L184 178L164 200H108Z',yellow,2.4)),
 s('Sulkant','Dra ett långt rakt streck nära sulans nederkant.','M36 236H291'),
 s('Sulans räfflor','Rita korta lodräta streck på nederkanten.',...line('M52 237V247','M76 237V247','M100 237V247','M124 237V247','M148 237V247','M172 237V247','M196 237V247','M220 237V247','M244 237V247','M268 237V247'))
]);
lesson('kamera','Kamera','Teknik','Lätt','Börja med kamerahuset och bygg objektivet av cirklar.',[
 s('Kamerahuset','Rita en stor rundad rektangel.',rect(36,99,248,158,17,navy)),
 s('Sökaren på toppen','Rita en liten upphöjning ovanför kameran.',p('M111 99L127 67H193L209 99Z',grey,3,-1)),
 s('Avtryckaren','Rita en låg rundad knapp på toppen.',rect(226,83,39,17,5,orange,-1)),
 s('Objektivets ytterring','Rita en stor cirkel mitt på kameran.',o(160,178,66,66,grey)),
 s('Nästa ring','Rita en lite mindre cirkel inuti objektivet.',o(160,178,53,53,dark)),
 s('Glaset','Rita en mindre rund form i mitten.',o(160,178,39,39,sky)),
 s('Ljusglimtar','Rita ett ovalt och ett runt blänk i glaset.',o(147,164,9,14,cream,2),o(172,187,6,6,cream,2)),
 s('Blixten','Rita en liten rektangel nära övre vänstra hörnet.',rect(50,112,42,26,4,yellow)),
 s('Kamerans grepp','Rita en lodrät rundad remsa längst till höger.',rect(249,125,23,111,8,blue)),
 s('Små greppstreck','Lägg fyra korta streck på greppet.',...line('M254 150H267','M254 166H267','M254 182H267','M254 198H267'))
]);
lesson('lokomotiv','Ånglok','Teknik','Medel','Börja med lokets låga bottenplatta och bygg uppåt.',[
 s('Bottenplattan','Rita en lång avrundad rektangel.',rect(34,203,250,27,6,red)),
 s('Pannan','Rita en lång rundad form för ångpannan.',rect(58,115,157,88,18,blue)),
 s('Förarhytten','Dra två raka linjer upp från plattan till höger om ångpannan. Lämna öppet för taket.',rect(202,85,71,118,6,green)),
 s('Taket','Rita en låg rundad kant ovanför hytten.',rect(192,75,92,18,7,navy)),
 s('Hyttens fönster','Rita en mindre rundad rektangel i hytten.',rect(215,105,43,53,7,sky)),
 s('Skorstenen','Rita två raka linjer upp från pannan och en bredare topp.',p('M85 115L80 66H114L109 115Z',dark)),
 s('Skorstenens kant','Rita en oval på toppen.',o(97,64,20,6,grey,2.4)),
 s('Första hjulet','Rita ett runt hjul som sticker fram under pannan.',o(93,243,29,29,red,3,-1)),
 s('Andra hjulet','Rita ett lika stort hjul bredvid. Låt överkanten döljas av plattan.',o(160,243,29,29,red,3,-1)),
 s('Tredje hjulet','Rita ett hjul längst bak.',o(238,243,29,29,red,3,-1)),
 s('Hjulens nav','Rita en mindre cirkel mitt i varje hjul.',...dots([[93,243],[160,243],[238,243]],10,cream)),
 s('Lyktan och bufferten','Rita en rund lykta och en liten kant längst fram.',o(48,154,13,16,yellow),rect(22,213,22,10,3,grey)),
 s('Streck på pannan','Rita två linjer som delar ångpannan.',...line('M121 120V200','M169 120V200'))
]);
lesson('flygplan','Flygplan','Teknik','Medel','Jämför vingarnas lutning och den rundade nosen.',[
 s('Flygkroppen','Rita en lång smal form som rundas framtill åt vänster.',p('M23 170Q32 125 103 129L259 147L291 161L262 181L108 196Q39 197 23 170Z',cream)),
 s('Bortre vingen','Rita en kantig vinge uppåt bakom flygkroppen.',p('M109 134L171 61L203 61L168 145Z',sky,3,-1)),
 s('Stjärtfenan','Rita en sned fena längst bak på flygplanet. Gör den smalare upptill och avsluta med en rak överkant.',p('M238 148L266 91H288L269 163Z',blue,3,-1)),
 s('Främre vingen','Rita en bred vinge snett ner åt höger. Lämna en öppning för motorn.',p('M111 178L180 257H217L168 174Z',blue)),
 s('Vingens kant','Dra ett streck längs den nedre vingkanten.',...line('M137 188L191 245H210')),
 s('Motor','Rita en avlång rundad form under vingen.',p('M146 210Q137 225 154 235H192Q205 224 192 208Z',grey)),
 s('Motoröppning','Rita en mindre stående oval framtill.',o(153,221,6,10,dark,2.2)),
 s('Cockpit','Rita två sneda fönster längst fram.',p('M32 155L53 142L69 141L65 158Z',sky,2.4),p('M76 141L90 142L92 158H73Z',sky,2.4)),
 s('Passagerarfönster','Rita en rad små ovala fönster.',...Array.from({length:7},(_,i)=>o(108+i*17,153,5,7,sky,1.8))),
 s('Bakdörren','Rita en smal dörr med runda hörn nära stjärten.',rect(232,155,16,24,3,cream)),
 s('Linje längs kroppen','Dra en linje framför vingen. Fortsätt bakom vingen och hoppa över dörren.','M42 180Q76 187 107 181M208 174L229 171M251 168L257 167')
]);
lesson('helikopter','Helikopter','Teknik','Medel','Rita en stor kabin och en smal stjärtbom.',[
 s('Kabinen','Rita en rundad form längst till vänster.',p('M32 174Q31 103 119 100Q188 101 196 161Q201 207 147 214H85Q38 212 32 174Z',orange)),
 s('Stjärtbommen','Rita två långa smala linjer mot höger.',p('M181 145L283 119L288 145L186 177Z',orange,3,-1)),
 s('Stjärtfenan','Rita en liten lodrät fena längst bak.',p('M276 124L275 89H292L291 143Z',blue,3,-1)),
 s('Stjärtrotorn','Rita fyra smala rotorblad som ett kryss. Gör en cirkel i mitten.',p('M285 124L261 102L267 94L291 117L302 92L309 98L294 125L312 148L304 155L288 133L271 153L265 147Z',grey,2.3),o(288,125,7,7,dark,2)),
 s('Cockpitfönstret','Rita en stor rundad framruta.',p('M44 166Q48 116 111 113V168Z',sky,2.8)),
 s('Sidofönstret','Rita en mindre rundad ruta bredvid.',rect(122,117,43,51,9,sky)),
 s('Dörrens kant','Följ dörrens kant och rita ett kort streck som handtag.',...line('M117 106V192Q117 201 131 201H171V175','M149 181H162')),
 s('Rotormasten','Rita två korta raka linjer ovanpå kabinen.',rect(111,77,16,24,4,dark,-1)),
 s('Rotorbladen','Rita två långa smala blad åt varsitt håll.',p('M119 77L32 62L34 52L119 66L239 55L239 66Z',grey)),
 s('Ställbenen','Rita två korta sneda ben ned från kabinen.',...line('M78 212L69 253','M154 214L166 253')),
 s('Medarna','Dra två långa mjuka linjer längst ner.',...line('M40 242Q41 253 62 253H193','M61 260H204Q218 259 222 248'))
]);
lesson('gravmaskin','Grävmaskin','Teknik','Svårt','Dela upp maskinen i band, hytt, arm och skopa.',[
 s('Larvbandet','Rita en lång rundad rektangel längst ner.',rect(26,229,190,57,25,dark)),
 s('Inre bandet','Rita en mindre avlång form innanför.',rect(40,239,162,36,16,grey)),
 s('Hjulen i bandet','Rita tre cirklar inuti larvbandet.',...dots([[65,257],[120,257],[177,257]],13,navy)),
 s('Överredet','Rita en låg kant ovanför larvbandet.',rect(51,209,146,20,5,orange)),
 s('Motorkåpan','Rita en stor rundad rektangel baktill.',rect(32,153,80,56,11,yellow)),
 s('Hytten','Rita en hög rundad form ovanpå underredet.',p('M111 209V111Q111 96 128 96H160Q177 96 184 118L190 209Z',yellow)),
 s('Fönstret','Rita en stor glasruta i hytten.',p('M122 116Q122 107 133 107H155Q169 107 173 121L178 164H122Z',sky,2.5)),
 s('Dörren','Rita en rektangel under rutan och ett kort streck som handtag.',...line('M119 172H179V201H119Z','M161 184H171')),
 s('Första armen','Rita en lång kantig arm som går snett uppåt.',p('M184 151L200 60L225 55L236 82L199 184Z',orange,3,-1)),
 s('Stickan','Rita den andra smala armen som går nedåt åt höger.',p('M225 55L247 70L290 195L275 205L223 94Z',yellow,3,-1)),
 s('Ledbultarna','Rita en liten cirkel i varje led.',o(218,77,8,8,grey),o(192,158,8,8,grey),o(281,197,7,7,grey)),
 s('Hydrauliken','Rita två parallella streck på första armen och ett på den andra.',...line('M200 135L217 94','M205 139L222 98','M243 102L269 177')),
 s('Skopan','Rita den stora skopan vid armens ände.',p('M274 194Q308 211 303 249Q279 272 254 259L248 242L274 247Q286 229 267 212Z',grey)),
 s('Skopans tänder','Rita tre kantiga tänder längs skopan.',...line('M254 259L247 267L242 255','M270 263L264 272L258 263','M286 260L282 269L275 263')),
 s('Motorns galler','Rita fyra små lodräta streck på motorkåpan.',...line('M46 166V191','M56 166V191','M66 166V191','M76 166V191'))
]);
lesson('robot','Robot','Figurer','Lätt','Bygg roboten av runda hörn, rektanglar och små cirklar.',[
 s('Huvudet','Rita en bred rektangel med rundade hörn.',rect(86,45,148,90,19,sky)),
 s('Kroppen','Rita en något högre rektangel under huvudet.',rect(96,150,128,100,14,blue)),
 s('Halsen','Rita en liten rektangel mellan huvud och kropp.',rect(143,135,34,15,3,grey,-1)),
 s('Ögon','Rita två stora runda ögon med blänk.',...eyePair(160,83,27,10)),
 s('Munnen','Rita en liten lång rektangel som mun.',rect(133,105,54,13,4,cream)),
 s('Antenner','Rita två raka antenner och två runda toppar.',...line('M112 45L101 26','M208 45L219 26'),o(101,24,7,7,red),o(219,24,7,7,red)),
 s('Vänstra armen','Rita en rundad arm med en liten griphand.',rect(53,157,43,73,11,grey,-1),p('M56 230L48 249L61 261L70 248L79 261L91 249L84 230Z',sky)),
 s('Högra armen','Rita en likadan arm på andra sidan.',rect(224,157,43,73,11,grey,-1),p('M234 230L226 249L239 261L248 248L257 261L269 249L262 230Z',sky)),
 s('Benen','Rita två korta ben under kroppen.',rect(111,250,36,41,5,grey,-1),rect(173,250,36,41,5,grey,-1)),
 s('Fötterna','Rita två breda runda fötter.',rect(98,283,62,18,6,sky),rect(160,283,62,18,6,sky)),
 s('Kontrollpanelen','Rita en liten ruta med tre knappar på magen.',rect(115,170,90,57,8,cream),o(135,191,7,7,red),o(160,191,7,7,yellow),o(185,191,7,7,green)),
 s('Högtalaren','Dra två vågräta streck under knapparna.',...line('M127 213H193','M130 218H190'))
]);
lesson('astronaut','Astronaut','Figurer','Medel','Rita den stora hjälmen först och gör sedan rymddräktens delar.',[
 s('Hjälmen','Rita en stor, rund hjälm. Lämna en öppning längst ner för kragen.',o(160,102,77,73,cream)),
 s('Visiret','Rita en stor rundad glasruta i hjälmen.',p('M103 88Q103 49 160 49Q217 49 217 88V119Q217 146 160 146Q103 146 103 119Z',navy)),
 s('Visirets blänk','Rita två avlånga mjuka blänk.',p('M119 87Q126 64 148 63L151 70Q132 74 126 95Z',sky,2),o(190,122,10,5,sky,2)),
 s('Dräkten','Rita en rundad rektangel under hjälmen.',rect(105,174,110,80,18,cream)),
 s('Kragen','Rita en låg tjock kant mellan dräkt och hjälm.',rect(116,164,88,16,6,grey,1)),
 s('Vänster arm','Rita en tjock böjd arm åt vänster.',p('M111 179Q80 171 65 205L46 231L65 246Q87 238 111 208Z',cream,3,-1)),
 s('Höger arm','Rita en tjock arm som vinkas uppåt.',p('M209 180Q235 172 242 145L258 154Q256 197 213 211Z',cream,3,-1)),
 s('Handskarna','Rita två rundade handskar.',o(51,240,15,13,grey),o(253,145,13,16,grey)),
 s('Byxbenen','Rita två breda ben under dräkten.',rect(114,250,42,37,8,cream,-1),rect(164,250,42,37,8,cream,-1)),
 s('Stövlarna','Rita en bred stövel med rundade hörn vid varje ben.',rect(98,277,59,23,9,grey),rect(163,277,59,23,9,grey)),
 s('Ryggpaketet','Rita ett litet paket som syns på var sida.',rect(88,185,20,53,7,blue,-2),rect(212,185,20,53,7,blue,-2)),
 s('Kontrollpanelen','Rita en liten ruta och tre knappar på bröstet.',rect(127,190,66,46,7,sky),o(143,204,5,5,red),o(160,204,5,5,yellow),o(177,204,5,5,green)),
 s('Sömmar på dräkten','Rita två smala streck över knäna.',...line('M116 264H153','M167 264H203'))
]);
lesson('sagofe','Sagofé','Figurer','Svårt','Rita en liten figur och låt vingarna bli stora som blad.',[
 s('Huvudet','Rita hakan och kinderna som en rund båge.',o(160,81,39,39,sand)),
 s('Håret','Rita håret i en mjuk båge över huvudet. Böj luggen över pannan.',p('M121 84Q104 36 151 29Q204 15 203 76L185 68Q158 67 143 49Q142 74 121 84Z',brown,3,1)),
 s('Hårknuten','Rita en rund hårknut uppe på huvudet.',o(180,23,15,15,brown,3,-1)),
 s('Klänningens liv','Rita klänningens överdel. Gör den lite bredare nertill.',p('M149 121H171L182 168H138Z',pink)),
 s('Kjolen','Rita en vid kjol med två spetsar i nederkanten.',p('M138 166H182Q193 200 215 225L186 242L160 229L134 242L105 225Q127 200 138 166Z',purple)),
 s('Armarna','Rita två böjda armar. Låt händerna peka uppåt.',p('M148 127Q126 127 110 150L89 135L84 143L110 163Q132 157 147 145Z',sand,3,-.5),p('M172 127Q194 127 210 147L237 123L242 131L211 161Q188 157 173 145Z',sand,3,-.5)),
 s('Vänster vinge','Rita en stor bladform bakom vänstra axeln.',p('M147 135Q50 94 46 137Q52 184 140 170Z',sky,3,-1)),
 s('Höger vinge','Rita en likadan vinge åt höger.',p('M173 135Q270 94 274 137Q268 184 180 170Z',sky,3,-1)),
 s('Nedre vingarna','Lägg två mindre blad under vingarna.',p('M134 165Q65 166 75 205Q113 223 142 184Z',purple,3,-1),p('M186 165Q255 166 245 205Q207 223 178 184Z',purple,3,-1)),
 s('Vingarnas mönster','Dra fyra mjuka linjer ut från vingarnas fästen.',...['M132 151Q115 174 75 153','M188 151Q205 174 245 153','M125 179Q101 181 85 199','M195 179Q219 181 235 199'].map(d=>p(d,null,2.4,-.8))),
 s('Benen','Dra två smala ben ner från kjolen.',p('M140 236L143 280H153L158 229',sand,3,-1),p('M162 229L167 280H177L180 237',sand,3,-1)),
 s('Skorna','Rita två små spetsiga skor.',p('M143 276L153 276L154 289L132 294Q130 284 143 276Z',pink),p('M167 276H177Q190 284 188 294L166 289Z',pink)),
 s('Ögon och leende','Rita två små ögon med vita blänk och en böjd mun.',...eyePair(160,83,15,6),...line('M151 102Q160 110 169 102')),
 s('Trollspöet','Rita en pinne från handen och en femuddig stjärna i toppen.','M239 124L263 81',p('M263 60L269 74L284 75L273 86L276 101L263 93L250 101L253 86L242 75L257 74Z',yellow,2.3))
]);
lesson('riddare','Riddare','Figurer','Svårt','Rita rustningen i flera delar och avsluta med sköldens mönster.',[
 s('Hjälmens form','Rita en rund form med platt botten.',p('M110 109V74Q110 35 160 35Q210 35 210 74V109L193 131H127Z',grey)),
 s('Visiret','Rita en bred hjälmfront.',p('M115 76H205L197 107L160 118L123 107Z',dark)),
 s('Visirets öppningar','Dra tre korta vågräta streck i visiret.',...line('M130 87H144','M153 87H167','M176 87H190')),
 s('Plymen','Rita en mjuk böjd fjäder på hjälmens topp.',p('M151 35Q136 10 163 8Q191 0 202 20Q169 15 170 35Z',red,3,-1)),
 s('Bröstplåten','Dra en kort båge under hjälmen. Rita de delar av bröstplåtens sidor som syns och låt dem luta inåt.',p('M112 146Q160 115 208 146L194 225H126Z',grey)),
 s('Axelplåtarna','Rita två rundade former på axlarna.',o(112,151,23,20,navy),o(208,151,23,20,navy)),
 s('Armarna','Rita ett litet streck under vänster axelplåt. Lämna plats för skölden. Böj höger arm vid armbågen.',p('M97 161L83 198L96 224L115 216L103 197L122 170Z',grey,3,-1),p('M223 161L237 198L224 224L205 216L217 197L198 170Z',grey,3,-1)),
 s('Bältet','Rita en bred rem tvärs över midjan.',rect(126,213,68,17,4,brown,1)),
 s('Bältespännet','Rita en liten fyrkant mitt på remmen.',rect(151,213,18,17,3,yellow,2)),
 s('Benen','Rita två rejäla rustningsben.',rect(126,229,30,54,6,grey,-1),rect(164,229,30,54,6,grey,-1)),
 s('Stövlarna','Rita breda rundade fötter längst ner.',rect(112,274,46,22,7,navy),rect(162,274,46,22,7,navy)),
 s('Skölden','Rita en sköld med spetsig undersida på vänster arm.',p('M54 174L112 165L129 190Q118 246 90 263Q60 244 47 190Z',blue,3,2)),
 s('Sköldens mönster','Rita en stjärna mitt på skölden.',p('M88 185L94 202L112 204L99 216L102 234L88 225L74 234L77 216L64 204L82 202Z',yellow,2.2,3)),
 s('Rustningens linjer','Följ bröstplåten med två korta böjda streck.',...line('M137 153Q160 161 183 153','M145 175Q160 180 175 175'))
]);
window.RitExtraMotiv=extra;
})(window.RitLinjer);
