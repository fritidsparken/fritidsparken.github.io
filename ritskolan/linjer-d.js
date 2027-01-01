// Segelbåt, drake och tio små matmotiv. Alla färgytor följer pennans kurvor.
(({add,s,o,eye})=>{
  const red='#e84845',yellow='#ffce4d',sky='#78cef3',peach='#ffc094',pink='#ff91a5',
    cream='#fff2d6', gold='#eba24b', brown='#a85734',choc='#6b362a',leaf='#68b960';
  const arc=(d,c=null,w=3.1,z=0)=>[d,c,w,z];
  const thin=(...parts)=>parts.map(d=>arc(d,null,2));
  const points=(a,c,r=3,w=1.75)=>a.map(([x,y])=>o(x,y,r,r,c,w));
  const face=(x,y,r,d,smile=12)=>[
    s('Två ögon','Rita två runda ögon på samma höjd. Spara små vita blänk.',...eye(x-d,y,r),...eye(x+d,y,r)),
    s('Ett glatt leende','Böj munnen som en skål. Rita en liten tunga längst ner.',
      arc('M'+(x-smile)+' '+(y+6)+'q'+smile+' 4 '+(smile*2)+' 0q-'+smile+' '+(smile*2.35)+' -'+smile*2+' 0Z',red,2.4),
      arc('M'+(x-smile*.65)+' '+(y+12)+'q'+smile*.65+' -5 '+smile*1.3+' 0',null,1.8)),
    s('Rosiga kinder','Rita en liten platt oval snett under varje öga.',o(x-d-r,y+r+5,r*.84,r*.42,pink,1.7),o(x+d+r,y+r+5,r*.84,r*.42,pink,1.7))
  ];
  add('bat',[
    s('Relingen','Dra ett långt streck. Låt det böja sig lite uppåt i ändarna.','M41 223Q160 239 279 216'),
    s('Båtens skrov','Runda av hörnen på sidorna och dra en nästan rak linje längs botten.',
      arc('M41 223Q49 265 79 277H238Q268 262 279 216L41 223Z',red,3,-2)),
    s('Den ljusa kanten','Följ relingen med en båge strax nedanför.',arc('M44 237Q161 254 276 230Q278 222 279 216Q160 239 41 223Z',cream,2.4)),
    s('En liten hytt','Rita ett lågt hus på båtens vänstra sida. Låt väggarna luta lite.',
      arc('M69 226L78 194H145V230',cream,3,-1)),
    s('Runda fönster','Rita två runda fönster bredvid varandra.',o(98,211,8,8,sky),o(126,211,8,8,sky)),
    s('Masten','Res två raka linjer från båten. Bind ihop dem högst upp.',arc('M149 230V32Q154 24 159 32V230',brown)),
    s('Flaggan','Gör en liten våg åt höger och en likadan på vägen tillbaka.',arc('M159 32C177 19 186 51 206 39Q193 62 159 52',red)),
    s('Det vänstra seglet','Börja nära mastens topp. Böj linjen ner åt vänster, dra den tillbaka till masten och följ masten upp.',arc('M141 55Q94 131 35 191L141 179Z',cream)),
    s('Det högra seglet','Gör en lång, rundad sida. Sväng in mot masten och gå rakt upp.',
      arc('M167 56Q240 114 265 207Q220 198 167 215Z','#fffaf0')),
    s('Veck i seglen','Följ de båda ytterkanterna med var sitt kortare streck.',...thin('M125 99Q96 146 63 176','M193 90Q230 133 246 189')),
    s('Vågorna','Rita en rad mjuka kullar vid båtens botten. Böj tillbaka under dem.',
      arc('M27 277Q44 258 72 272T128 272T184 272T240 272T296 272L296 290Q268 276 240 290T184 290T128 290T72 290Q44 276 27 290Z',sky,2.7))
  ]);
  add('pappersdrake',[
    s('En spets uppåt','Börja i vänstra hörnet. Rita snett upp till toppen och ner till högra hörnet.',arc('M56 103L157 24L258 103',yellow)),
    s('Den långa spetsen','Bind ihop hörnen med ett längre V nedåt.',arc('M56 103L153 218L258 103',sky)),
    s('Pinnarna','Dra ett streck från den övre spetsen till den nedre. Koppla sedan ihop sidornas hörn.',
      'M157 24L153 218','M56 103H258'),
    s('Två färgfält','Rita en smal kant inuti två av trianglarna.',
      arc('M70 97L151 34L149 97Z','#3096c9',2.1),arc('M161 109H245L159 202Z',red,2.1)),
    s('Knyt fast snöret','Rita en liten knut runt den nedre spetsen.',o(153,219,7,6,red)),
    s('En fladdrande svans','Låt snöret svänga åt vänster. Rita en ögla och fortsätt till höger.',
      'M151 225C147 249 65 235 74 269C83 302 149 264 112 255C84 246 104 300 193 270Q237 255 280 289'),
    s('Första rosetten','Rita två små trianglar som möts mitt på snöret.',arc('M119 240L104 229L101 245Z',yellow,2.6),arc('M119 240L133 254L139 237Z',yellow,2.6)),
    s('Nästa rosett','Vrid nästa rosett lite. Låt den sitta på andra sidan öglan.',arc('M183 274L167 264L170 283Z',sky,2.6),arc('M183 274L197 286L200 268Z',sky,2.6)),
    s('Längst ut','Knyt en sista rosett längst till höger.',arc('M277 287L273 269L290 275Z',red,2.6),arc('M277 287L260 294L272 303Z',red,2.6)),
    s('Små tofsar','Rita korta fladdrande band vid båda sidohörnen.',
      arc('M56 103L37 132L42 117L31 122Z',red,2.3),arc('M258 103L275 137L276 123L284 127Z',yellow,2.3))
  ]);
  const sprinkles=(arr)=>arr.map(([x,y,angle],i)=>{
    const dx=Math.cos(angle)*9,dy=Math.sin(angle)*9;
    return arc('M'+x+' '+y+'l'+dx+' '+dy+'a2.6 2.6 0 0 1 '+(-5.2*Math.sin(angle))+' '+(5.2*Math.cos(angle))+'l'+(-dx)+' '+(-dy)+'a2.6 2.6 0 0 1 '+(5.2*Math.sin(angle))+' '+(-5.2*Math.cos(angle))+'Z',[sky,yellow,red,leaf][i%4],1.7);
  });
  add('nyrit021',[
    s('En rund munk','Gör en stor, lite platt cirkel mitt på pappret.',o(160,166,135,118,gold)),
    s('Hålet','Lämna plats för ögonen ovanför hålet. Rita en liten oval strax under mitten.',o(160,186,38,28,'#fff',3.2,3)),
    s('Hålets kant','Rita en böjd kant under hålet.',arc('M115 189C111 241 213 236 205 189Q162 217 115 189',brown,2.2,2)),
    s('Glasyren','Följ en stor båge över munken. Sväng tillbaka med vågor som droppar ner.',
      arc('M26 160C30 15 287 9 294 160Q286 201 268 189T231 199Q214 211 205 189C201 135 118 135 115 189Q109 210 88 193T52 185Q30 199 26 160Z',pink)),
    s('Kanten längst ner','Dra två korta bågar längs nederkanten.',...thin('M53 224Q90 276 171 269','M193 267Q231 262 253 242')),
    ...face(160,116,12,43),
    s('Strössel till vänster','Rita tre korta, tjocka streck. Luta dem åt olika håll.',...sprinkles([[58,129,-.6],[77,97,.65],[70,162,.15]])),
    s('Strössel upptill','Fortsätt med tre bitar i en båge över ögonen.',...sprinkles([[122,78,-.45],[151,64,.55],[185,77,-.45]])),
    s('Strössel till höger','Fyll den lediga platsen bredvid högra ögat.',...sprinkles([[226,92,.5],[250,132,-.9],[225,162,.2]]))
  ]);
  const cherry=(x,y)=>[
    s('Körsbäret','Sätt en liten rund frukt på toppen. Låt ett vitt blänk vara kvar.',
      o(x,y,21,19,red,3,2),o(x-7,y-6,5,4,'#fff',2,3)),
    s('Stjälken','Böj stjälken uppåt och åt höger från körsbäret.',
      arc('M'+x+' '+(y-9)+'q3 -23 30 -28q5 1 1 5q-20 2 -26 23Z',leaf,2.3,4))
  ];
  add('nyrit022',[
    s('Struten','Rita ett långt V med spetsen nära papprets nederkant. Lämna öppningen fri för glassen.',
      arc('M81 167L149 289Q160 308 171 289L239 167Q160 152 81 167Z',gold)),
    s('Sneda rader','Dra fyra sneda linjer i struten. Stanna vid kanterna.',
      ...thin('M101 200L125 173','M117 231L166 175','M133 259L209 174','M149 287L198 241')),
    s('Våffelrutor','Korsa raderna med streck åt andra hållet.',
      ...thin('M219 200L195 173','M203 231L154 175','M187 259L111 174','M171 287L122 241')),
    s('Den stora kulan','Runda glasskulans båda sidor. Lämna öppet upptill och gör små vågor längs nederkanten.',
      arc('M61 155C42 58 267 51 259 155C267 187 237 202 220 181C197 211 173 190 166 188Q136 216 110 185C86 213 55 189 61 155Z',pink)),
    s('Mer glass','Rita en mindre kulle ovanpå den stora. Låt glassen svänga åt vänster.',
      arc('M86 108Q66 70 148 66C195 41 241 79 236 109Q192 88 158 103Q114 125 86 108Z','#ffb9cf')),
    s('Vecket','Sätt två korta böjar i glassen.',...thin('M107 95Q118 82 143 81','M177 79Q196 70 217 93')),
    ...face(160,143,12,41),
    ...cherry(159,57)
  ]);
  add('nyrit023',[
    s('Muggen','Gör sidorna lite smalare vid botten. Runda av de två hörnen.',
      arc('M59 110L82 265Q87 290 160 290T238 265L261 110Z','#f1be83')),
    s('Locket','Rita en smal ring ovanför muggen.',
      arc('M48 109Q156 90 272 109L272 122Q160 140 48 122Z','#b6ddde')),
    s('Kupan','Rita en stor båge mellan lockets båda sidor.',
      arc('M62 105C69 23 244 17 258 106','#dff7f8',3,-1)),
    s('Sugröret','Rita ett brett, snett sugrör. Börja vid locket och låt det sticka upp ur kupan.',
      arc('M170 100L196 19L219 25L195 101Z','#9a7abe')),
    s('Öppningen','Gör ett litet hål längst upp i sugröret. Rita två ränder under det.',
      o(207,22,12,5,'#66486f',2.3),...thin('M194 31L215 37','M191 40L213 46')),
    s('Blänk i plasten','Dra en kort båge inuti kupan och ett streck på sidan av muggen.',
      arc('M86 93Q92 65 127 61Q135 64 127 69Q103 74 96 93Z','#fff',1.8),...thin('M83 146L92 204')),
    ...face(160,168,13,40),
    s('Första raden pärlor','Rita fem små runda pärlor på botten av muggen.',
      ...points([[111,260],[135,264],[159,266],[183,264],[207,260]],choc,10,2.6)),
    s('Mellanrummen','Gör fyra pärlor till. Lägg dem i gluggarna ovanför.',...points([[122,238],[147,243],[172,243],[197,238]],choc,10,2.6)),
    s('De sista pärlorna','Rita tre pärlor som flyter lite högre upp.',...points([[111,215],[161,220],[208,212]],choc,9,2.6))
  ]);
  add('nyrit024',[
    s('Formen','Rita en bred form som blir smalare mot botten. Böj nederkanten lite.',
      arc('M48 177L79 269Q160 298 241 269L272 177Z','#fa8580')),
    s('Veck till vänster','Rita tre långa veck. Luta dem lite åt höger.',
      ...thin('M75 186L99 275','M102 189L119 278','M131 191L139 281')),
    s('Veck till höger','Gör likadant på andra sidan. Avsluta med ett rakt streck i mitten.',
      ...thin('M245 186L221 275','M218 189L201 278','M189 191L181 281','M160 190V283')),
    s('Kakan','Rita kakans kanter och en båge längs formens överkant.',
      arc('M48 177Q44 125 160 122T272 177Q160 217 48 177Z',gold)),
    s('Första lagret kräm','Runda båda sidorna och lägg till droppar längst ner.',
      arc('M44 150Q50 96 160 95Q270 96 276 150Q279 189 247 169Q208 194 180 173Q164 189 138 175Q115 193 87 173Q40 197 44 150Z',pink)),
    s('Nästa varv','Gör ett lite smalare lager. Låt det slutta åt höger.',arc('M69 113C63 56 258 47 248 116C194 93 141 134 69 113Z','#ffb9cb')),
    s('En liten topp','Rita översta lagret med en liten öppning för körsbäret.',arc('M101 83Q94 54 154 52Q215 51 211 79Q158 67 101 83Z',pink)),
    ...face(160,139,11,45),
    s('Strössel','Rita små sneda streck på den lediga platsen ovanför ögonen.',
      ...sprinkles([[99,96,-.3],[142,89,.3],[181,93,-.7],[210,88,.6]])),
    ...cherry(162,56)
  ]);
  add('nyrit025',[
    s('Våfflans kant','Gör en stor blomma med fyra runda delar. Lämna plats för grädde och ett bär högst upp.',
      arc('M160 65C61 -11 0 103 58 164C-12 249 104 317 160 261C230 323 328 236 263 164C328 79 219 -9 160 65Z',gold)),
    s('En kant till','Följ kanten på insidan. Lämna en smal rand runt våfflan.',
      arc('M160 81C76 4 14 103 76 164C6 241 108 302 160 243C222 306 303 236 245 164C308 88 216 4 160 81Z','#ffcb6e',2.4)),
    s('Rutor till vänster','Rita sneda linjer i den vänstra delen. Korsa dem försiktigt.',
      ...thin('M56 115L100 77','M68 139L129 85','M59 94L104 136','M83 69L129 115')),
    s('Rutor till höger','Gör samma mönster på andra sidan.',...thin('M264 115L220 77','M252 139L191 85','M261 94L216 136','M237 69L191 115')),
    s('Rutor längst ner','Sätt kryss i de två nedre delarna.',...thin('M68 204L123 252M92 195L140 235','M73 239L113 203M100 250L131 222','M252 204L197 252M228 195L180 235','M247 239L207 203M220 250L189 222')),
    ...face(160,160,14,40),
    s('En klick grädde','Gör en liten hög med vågiga kanter på våfflan.',arc('M119 69Q103 51 127 45Q126 29 147 32L157 23Q187 35 182 47Q207 69 168 75Q146 85 119 69Z',cream)),
    s('Veck i grädden','Rita två små bågar med lätt hand.',...thin('M127 45Q148 56 162 42','M135 62Q168 71 182 47')),
    s('Ett bär','Rita en rundad triangel med spetsen nedåt.',arc('M188 68C172 39 230 27 226 58Q222 79 208 87Q194 85 188 68Z',red)),
    s('Blad och frön','Gör spetsiga blad. Lägg till tre små frön.',arc('M188 52L183 36L201 42L210 31L215 43L232 46L211 54L207 46Z',leaf,2.4),...points([[198,60],[216,60],[207,73]],yellow,2))
  ]);
  const salami=(x,y,r)=>o(x,y,r,r,red,2.6);
  add('nyrit026',[
    s('Pizzabiten','Rita ett stort V. Runda av spetsen en liten bit ovanför papprets kant.',
      arc('M37 99L150 279Q161 296 170 279L283 99Z',yellow)),
    s('Brödkanten','Lägg en bred båge över triangeln. Runda hörnen och följ bågen tillbaka.',
      arc('M37 99C-9 22 336 17 283 99Q266 115 253 97Q162 82 65 113Q54 115 37 99Z',gold)),
    s('Små veck','Rita korta bågar på brödet.',...thin('M62 78Q70 63 98 62','M145 58Q158 52 172 57','M227 60Q245 60 258 72')),
    s('Smält ost','Runda av tre droppar som hänger ner från sidorna.',
      arc('M62 139V182Q70 198 76 182L79 165',yellow,2.8,-1),
      arc('M99 198L101 225Q107 237 112 226L113 219',yellow,2.8,-1),
      arc('M226 190V217Q236 233 241 214L242 164',yellow,2.8,-1)),
    s('Runda skivor','Rita en stor rund skiva under kanten och en liten nära spetsen.',
      salami(165,112,19),salami(161,226,14)),
    s('Två till','Rita en mindre skiva på vardera sidan.',salami(85,123,14),salami(237,122,15)),
    s('Prickar på skivorna','Sätt små runda prickar inuti de stora cirklarna.',
      ...points([[159,103],[174,112],[160,119],[81,121],[232,118],[240,126],[159,224]],peach,2.8)),
    ...face(160,157,12,36),
    s('Små bubblor','Rita tre små bubblor mellan skivorna.',o(132,103,4,4,cream,2),o(193,196,4,4,cream,2),o(139,205,5,5,cream,2))
  ]);
  add('nyrit027',[
    s('Tacoskalet','Börja till vänster. Rita en stor halvcirkel och en nästan rak botten.',
      arc('M27 237C11 73 251 36 265 241Q270 254 252 255L41 249Q26 249 27 237Z',yellow)),
    s('Skalets andra sida','Rita en smalare båge bakom den första. Runda kanten längst ut till höger.',
      arc('M107 110C194 27 306 86 295 229Q293 247 262 252',gold,3,-4)),
    s('Sallad','Gör en rad små, oregelbundna vågor mellan skalen.',
      arc('M56 149Q37 121 65 118Q52 93 86 99Q75 72 112 78Q116 43 146 66Q166 36 185 73Q221 52 220 92Q253 69 250 111Q288 99 274 137Q307 141 283 168Q307 186 274 203L245 227L78 205Z',leaf,2.9,-3)),
    s('Tomater','Rita tre tomatbitar som sticker upp ur salladen.',
      o(96,108,19,17,red,3,-2),o(174,96,23,20,red,3,-2),o(257,147,19,22,red,3,-2)),
    s('Den andra fyllningen','Gör tre runda små bönor mellan tomaterna.',
      o(132,95,13,10,brown,2.5,-1),o(218,114,15,12,brown,2.5,-1),o(266,187,13,11,brown,2.5,-1)),
    s('Oststrimlor','Rita två avlånga remsor som lutar åt olika håll.',
      arc('M66 113L98 84L105 94L74 124Z',yellow,2.4,-1),arc('M204 88L245 133L237 141L196 95Z',yellow,2.4,-1)),
    ...face(143,183,12,40),
    s('Smulor till vänster','Sätt några små prickar nära skalets kant.',...points([[48,220],[62,192],[83,155],[91,226]],gold,3.8)),
    s('Smulor till höger','Sprid ut fyra prickar på högra sidan.',...points([[173,135],[211,164],[222,199],[238,230]],gold,3.8))
  ]);
  add('nyrit028',[
    s('Risbiten','Rita risets rundade sidor och små vågor längs botten.',
      arc('M52 167C67 102 246 105 268 163Q297 227 259 241Q249 259 226 252Q206 265 191 257Q173 270 148 260Q128 269 107 258Q81 266 70 252Q25 249 52 167Z',cream)),
    s('Laxen','Lägg en stor båge över riset. Sväng in på båda sidorna och följ bågen tillbaka.',
      arc('M29 166C20 24 245 10 292 160C302 192 271 193 254 166Q162 107 66 166Q33 192 29 166Z','#ff8051')),
    s('Första randen','Dra två böjda linjer nära varandra till vänster på laxen.',
      arc('M43 171Q75 90 156 66Q89 90 57 170',peach,2.2)),
    s('Randen i mitten','Låt nästa rand luta åt samma håll.',arc('M99 150Q130 91 206 79Q144 99 116 144',peach,2.2)),
    s('Randen till höger','Gör en kortare rand på den högra sidan.',arc('M174 139Q208 102 250 103Q214 114 190 141',peach,2.2)),
    ...face(158,191,12,43),
    s('Risgryn till vänster','Rita tre små ovaler. Låt det finnas luft mellan dem.',o(76,187,7,4,cream,1.7),o(66,210,5,8,cream,1.7),o(90,233,8,4,cream,1.7)),
    s('Risgryn till höger','Gör samma sak på andra sidan.',o(239,184,6,4,cream,1.7),o(255,215,5,8,cream,1.7),o(230,235,8,4,cream,1.7)),
    s('Sista grynen','Gör några korta bågar under munnen.',...thin('M130 235Q139 226 144 236','M151 245Q158 236 164 244','M177 229Q187 224 191 235'))
  ]);
  add('nyrit029',[
    s('Bärets form','Rita två runda sidor och en mjuk spets längst ner. Lämna plats för bladen upptill.',
      arc('M160 85C31 33 -16 194 140 284Q161 296 180 284C331 189 288 32 160 85Z',red)),
    s('Blad åt vänster','Rita två långa, spetsiga blad från gropen på toppen.',
      arc('M161 72Q103 22 60 65Q88 60 111 74Q83 82 78 110Q123 103 161 72Z',leaf)),
    s('Blad åt höger','Gör två liknande blad åt höger. Låt dem böja sig lite olika.',
      arc('M155 72Q197 30 254 56L211 73Q240 79 247 111Q195 104 155 72Z',leaf)),
    s('Bladet i mitten','Dra en spets ner mellan de andra bladen.',arc('M136 68Q134 95 158 119Q187 90 181 65Q158 56 136 68Z','#92c849')),
    s('En liten stjälk','Böj upp stjälken åt höger. Följ kurvan tillbaka.',
      arc('M150 66Q155 25 201 21Q209 24 203 32Q172 32 164 69Z','#85b23e')),
    ...face(160,159,14,44),
    s('Frön längs sidorna','Rita tre små stående ovaler på varje sida.',...[ [66,125],[60,160],[77,200],[252,125],[260,160],[243,200] ].map(([x,y])=>o(x,y,3.5,6,yellow,1.7))),
    s('Nedre raden','Rita tre frön i en rad under munnen.',...[116,160,204].map(x=>o(x,213,4,7,yellow,1.7))),
    s('De sista fröna','Gör två frön och avsluta med ett enda nära spetsen.',o(139,241,4,7,yellow,1.7),o(181,241,4,7,yellow,1.7),o(160,265,3,6,yellow,1.7))
  ]);
  add('nyrit030',[
    s('En päronform','Gör en liten rund topp. Böj ut sidorna och gör botten bred och rund.',
      arc('M158 26C92 26 96 87 56 146C-2 246 71 291 158 291C245 291 322 244 264 146C224 87 225 26 158 26Z','#699f48')),
    s('Innanför skalet','Följ avokadons kant på insidan. Lämna en smal rand hela vägen runt.',
      arc('M158 39C105 39 106 94 68 153C16 236 79 278 158 278C237 278 304 235 252 153C212 94 211 39 158 39Z','#cef28a')),
    s('Den stora kärnan','Gör en stor cirkel i den nedre delen. Lämna plats för ansiktet ovanför.',o(160,213,53,53,'#bf7346')),
    s('En båge på kärnan','Dra en böj längs kärnans högra kant. Låt den smalna av nedtill.',
      arc('M196 175Q245 248 149 265Q200 278 212 221Q216 190 196 175Z','#81402d',2.2)),
    s('En ljus fläck','Rita en liten oval uppe till vänster på kärnan.',o(140,193,10,7,peach,2)),
    ...face(160,110,12,42),
    s('Ögonbrynen','Gör en kort böj ovanför varje öga.',...thin('M109 86Q118 77 126 86','M194 86Q202 77 211 86')),
    s('Prickar vid skalet','Sätt tre små prickar på vänstra sidan och två på den högra.',
      ...points([[77,177],[67,196],[80,208],[242,163],[254,187]],leaf,3,1.6))
  ]);
})(window.RitLinjer);
