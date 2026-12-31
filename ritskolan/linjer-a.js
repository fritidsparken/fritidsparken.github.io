// Konturer i ritordning. Varje öppen båge möter en redan ritad form.
// Spegling används bara för absoluta M-, L-, Q- och C-kommandon.
(({add,s,o,eye})=>{
  const pink='#f89391', cream='#fff1d2', sand='#ebca94', white='#fff9ed', charcoal='#41434c',
    fur='#a65e35', amber='#eda13c', grey='#87929e', rust='#dd702c', mint='#b8ded3';
  const a=(d,c,w=3.1,z=0)=>[d,c,w,z];
  const mirror=d=>{
    let x=false;
    const flip=p=>p.replace(/-?\d+(?:\.\d+)?/g,n=>(x=!x)?320-Number(n):n);
    return typeof d==='string'?flip(d):[flip(d[0]),...d.slice(1)];
  };
  const pair=(...ds)=>[...ds,...ds.map(mirror)];
  const eyes=(x,y,r)=>[...eye(x,y,r),...eye(320-x,y,r)];
  const cheeks=(x,y,w=10,h=6)=>[o(x,y,w,h,pink,1.9),o(320-x,y,w,h,pink,1.9)];
  const dots=(...xy)=>xy.map(([x,y,r])=>o(x,y,r,r,'#ink',0));
  const brow=(x,y)=>pair('M'+x+' '+y+'Q'+(x+8)+' '+(y-10)+' '+(x+18)+' '+(y-4));
  const nose=(y,w,h,c='#ink')=>a('M'+(160-w)+' '+y+'C'+(160-w)+' '+(y-h)+' '+(160+w)+' '+(y-h)+' '+(160+w)+' '+y+'Q'+(160+w)+' '+(y+h*.5)+' 160 '+(y+h)+'Q'+(160-w)+' '+(y+h*.5)+' '+(160-w)+' '+y+'Z',c,2.4);
  const smile=(y,r=16)=>pair('M160 '+y+'Q'+(160-r*.54)+' '+(y+10)+' '+(160-r)+' '+y);
  const toes=(x,y)=>pair('M'+x+' '+y+'Q'+(x-2)+' '+(y-5)+' '+(x+2)+' '+(y-10));

  add('spoke',[
    s('Ett böljande lakan','Börja nere till vänster. Rita en hög båge som blir bredare igen längst ner.',
      a('M59 235C123 170 63 28 160 28C257 28 197 170 261 235','#fff7dd')),
    s('Vågorna längst ner','Bind ihop sidorna med mjuka vågor. Låt vågen i mitten hänga längst ner.',
      a('M59 235C41 258 72 273 96 263C126 249 126 291 160 291C194 291 194 249 224 263C248 273 279 258 261 235','#fff7dd')),
    s('En vinkande arm','Börja på vänster sida. Sväng ut i en mjuk vante och tillbaka till lakanet.',
      a('M97 141C57 175 43 114 23 132C5 149 40 170 45 183Q65 226 81 195','#fff7dd',3,-1)),
    s('Vinka tillbaka','Rita en likadan arm på andra sidan. Händerna når lika högt.',
      a('M223 141C263 175 277 114 297 132C315 149 280 170 275 183Q255 226 239 195','#fff7dd',3,-1)),
    s('Veck i tyget','Dra en lätt böjd linje upp från varje liten våg.',...pair(a('M96 263Q122 241 123 206',null,2.4))),
    s('Två ögon','Rita ett stort öga på var sida. Lämna en liten ljus prick i varje.',...eyes(128,105,14)),
    s('Höga ögonbryn','Rita två mjuka bågar en bit ovanför ögonen.',...brow(111,77)),
    s('Ett glatt leende','Böj en kort linje som ett U mitt under ögonen.','M149 130Q160 148 171 130'),
    s('Rosiga kinder','Rita två små liggande ovaler strax under ögonen.',...cheeks(118,134)),
    s('Lätta skuggor','Låt två korta bågar följa lakanets nederkant. Då ser tyget mjukt ut.',...pair(a('M66 248Q73 258 88 253',null,2.1)))
  ]);

  add('pumpa',[
    s('En bullig pumpa','Gör en bred, rund form med en liten grop upptill och vågor nertill.',a('M160 65C134 44 112 57 97 57C11 63 0 229 84 250Q111 268 135 261Q160 274 185 261Q209 268 236 250C320 229 309 63 223 57C208 57 186 44 160 65Z','#f98a22')),
    s('Vänster klyfta','Börja i toppen. Låt linjen följa vänster kant i en lång båge.',a('M97 57C38 82 32 213 84 250',null,2.4)),
    s('Höger klyfta','Gör samma båge på andra sidan. Lämna gott om plats för ansiktet.',a('M223 57C282 82 288 213 236 250',null,2.4)),
    s('Stjälken','Rita en böjd stjälk ur gropen. Låt toppen luta lite åt höger.',a('M146 57Q155 17 183 18L195 30Q171 34 170 59','#67893f',3,-1)),
    s('Snittytan','Gör ett litet snett lock på stjälken och rita en linje längs den.',a('M183 18C190 13 202 26 195 30C188 35 175 23 183 18Z','#c7d777',2.4),'M157 47Q162 32 175 26'),
    s('Två spetsiga ögon','Rita två stora trianglar bredvid varandra. Vrid spetsarna lite inåt.',...pair(a('M82 142L111 100L127 145Z','#30291f'))),
    s('En stor mun','Rita en halvmåne. Hoppa ner i två små fyrkanter på vägen över munnen.',a('M78 164Q99 171 124 174L124 191L144 192L144 175L176 175L176 192L196 191L196 174Q221 171 242 164C224 246 96 246 78 164Z','#30291f')),
    s('Bågar vid pannan','Rita två korta böjar från stjälken ner mot ögonen.',...pair('M148 58Q130 63 119 90')),
    s('Små veck','Dra en kort linje i luckan mellan varje öga och munnen.',...pair('M109 144Q108 156 110 172')),
    s('Nedre ränder','Avsluta med två mjuka streck mellan leendet och pumpans nederkant.',...pair('M116 222Q120 247 135 261'))
  ]);

  add('fladdermus',[
    s('Ett brett huvud','Rita en rund form med breda kinder en bit ovanför papprets mitt.',a('M160 80C112 80 93 111 97 146C92 178 130 188 160 188C190 188 228 178 223 146C227 111 208 80 160 80Z','#64606b')),
    s('Stora öron','Dra två höga spetsar från huvudet. Böj sidorna som blad.',...pair(a('M101 119Q66 103 83 21Q123 47 133 85','#514954',3,-2))),
    s('Mjuka insidor','Följ öronens kanter med mindre blad. Lämna en smal kant.',...pair(a('M102 107Q82 90 89 39Q111 62 117 94','#d38597',2.5,-1))),
    s('Liten kropp','Runda kroppen under huvudet och avsluta med en mjuk spets.',a('M138 186Q108 246 160 282Q212 246 182 186','#5d5965',3,-2)),
    s('Fluffigt bröst','Rita en liten pälsfläck som slutar i tre tussar.',a('M145 188Q130 213 146 226L146 219L160 237L174 219L174 226Q190 213 175 188','#e6ccb1',2.5,-1)),
    s('Vänster vinge','Sväng ut mot vänster. Låt tre små bågar leda tillbaka till kroppen.',a('M131 207C93 197 64 142 15 159Q40 177 27 233Q53 219 76 257Q101 244 135 256','#9b6aa2',3,-3)),
    s('Höger vinge','Rita en lika bred vinge till höger. Gör tre vågor längs kanten.',a('M189 207C227 197 256 142 305 159Q280 177 293 233Q267 219 244 257Q219 244 185 256','#9b6aa2',3,-3)),
    s('Veck i vingarna','Dra två bågar från varje vings ovansida till spetsarna under.',...pair('M82 174Q42 186 27 233','M82 174Q74 207 76 257')),
    s('Små fötter','Rita en fot med tre små tår på var sida om kroppens spets.',...pair(a('M137 258Q119 264 126 278L132 272Q130 288 137 283L141 274Q145 286 150 280L150 273','#746575',2.5,-3))),
    s('Runda ögon','Placera två stora runda ögon under öronen. Spara blänket.',...eyes(132,136,16)),
    s('Nyfikna ögonbryn','Böj två streck uppåt över ögonen.',...brow(113,111)),
    s('En liten nos','Sätt en rosa nos mellan ögonen och lite längre ner.',nose(153,10,7,pink),...dots([155,153,2],[165,153,2])),
    s('Ett leende','Rita en böjd mun med två små skrattrynkor.','M134 160Q160 181 186 160',...pair('M130 163L137 158')),
    s('Två hörntänder','Häng två små trianglar på munstrecket. De pekar neråt.',...pair(a('M139 164L144 175L149 169',white,2.3)))
  ]);

  // Fyra sittande djur med samma enkla grundform för ben och tassar.
  function sitting(c,paw,chest,collar=true){
    return [
      s('Två framben','Börja under kinderna. Rita två långa framben med en smal öppning mellan dem.',
        a('M127 142Q95 178 122 262Q135 258 154 265L160 220L166 265Q185 258 198 262Q225 178 193 142',c,3.2,-4)),
      s('Framtassarna','Runda av varje framben med en mjuk, bred tass.',
        ...pair(a('M122 262C101 275 114 288 134 288Q159 290 154 265',paw,3.1,-4))),
      s('Bakbenen','Lägg en rund båge utanför varje framben. Låt den sluta vid tassen.',
        ...pair(a('M109 207Q68 224 87 268Q98 258 118 265',c,3,-5))),
      s('Baktassarna','Låt två små baktassar titta fram bredvid de stora tassarna.',
        ...pair(a('M87 268Q78 287 117 282L118 266Q98 258 87 268Z',paw,3,-5))),
      s('Små tår','Rita två korta böjar på framtassarna och en på varje baktass.',
        ...toes(127,287),...toes(141,288),...toes(97,282)),
      ...(collar?[s('Bröstpäls','Rita en ljus fläck under hakan. Gör små taggar där pälsen byter riktning.',
        a('M133 141Q116 176 122 190L126 185Q124 202 140 213L140 204L160 238L180 204L180 213Q196 202 194 185L198 190Q204 176 187 141',chest,2.4,-3))]:[])
    ];
  }
  const muzzle=(c)=>a('M112 137Q120 129 139 135Q160 120 181 135Q200 129 208 137Q197 157 160 157Q123 157 112 137Z',c,2.2);
  const happy=(y,x=16)=>s('Ett glatt leende','Börja mitt under nosen. Böj munnen åt vänster och sedan åt höger.',
    'M160 '+(y-5)+'L160 '+y,...smile(y,x));
  const streaks=(y)=>pair('M119 '+y+'Q99 '+(y-9)+' 78 '+(y-1),'M120 '+(y+6)+'Q96 '+(y+5)+' 81 '+(y+16),'M123 '+(y+11)+'Q104 '+(y+16)+' 98 '+(y+23));
  const catFace='M160 53Q105 52 99 104L92 119L99 117L93 128L101 126Q110 156 160 162Q210 156 219 126L227 128L221 117L228 119L221 104Q215 52 160 53Z';
  add('katt',[
    s('Huvud och kinder','Gör ett runt huvud högt på pappret. Stick ut två små pälstussar på varje kind.',a(catFace,'#7c828a')),
    s('Spetsiga öron','Rita två höga öron. Låt spetsarna luta utåt.',...pair(a('M103 88Q91 47 100 19Q129 29 142 55','#777d87',3,-2))),
    s('Inuti öronen','Gör ett mindre öra inuti varje stort. Följ formen med blyertspennan.',...pair(a('M108 77Q102 61 106 33Q124 43 130 59','#f5a090',2.4,-1))),
    ...sitting('#757c84',white,white),
    s('En svängd svans','Börja vid högra bakbenet. Böj svansen uppåt och låt spetsen peka utåt.',
      a('M234 251C270 217 217 186 263 160C252 195 303 259 226 277','#757c84',3,-6)),
    s('Ljus svanstipp','Gör en sicksacklinje tvärs över svansen. Följ sedan svängarna upp till spetsen.',a('M241 206L249 199L256 208L262 198L267 204Q257 177 263 160Q236 176 241 206Z',white,2.1,-5)),
    s('Ögon och ögonbryn','Rita stora runda ögon. Gör en liten båge ovanför varje öga.',...eyes(135,112,14),...brow(117,89)),
    s('Ljusa kinder','Rita en ljus fläck från kind till kind med en liten bula i mitten.',muzzle(white)),
    s('Rosa nos','Gör en liten rundad triangel som pekar nedåt.',nose(135,8,6,pink)),
    happy(146),
    s('Morrhår','Rita tre tunna morrhår på varje kind. Sprid dem som en solfjäder.',...streaks(135))
  ]);

  add('hund',[
    s('Valpens huvud','Rita en bred form med mjuka kinder. Lämna plats för öron på sidorna.',a('M160 50C98 45 93 93 95 126Q103 148 126 151Q160 169 194 151Q217 148 225 126C227 93 222 45 160 50Z','#bd642f')),
    s('Hängande öron','Rita långa mjuka öron. Börja högt och runda av dem i höjd med hakan.',
      ...pair(a('M127 53C91 37 96 69 60 84Q39 98 62 137Q78 161 95 126','#934825',3,-1))),
    s('Veck i öronen','Följ öronens ytterkanter med ett kort streck på varje sida.',...pair('M73 87Q49 103 69 132')),
    ...sitting('#b86032',cream,cream),
    s('Vit svanstipp','Rita en pigg svans som böjer sig runt höger bakben. Gör spetsen lite rufsig.',
      a('M232 233Q260 207 249 165Q306 219 230 278','#b96030',3,-6),
      a('M246 210L253 205L256 214L262 203L269 209Q270 188 249 165Q257 191 246 210Z',cream,2.3,-5)),
    s('Vit bläs','Låt en ljus rand i pannan bli bredare där nosen ska sitta.',a('M151 50Q155 82 144 121Q114 117 106 134Q116 146 132 149Q160 161 188 149Q204 146 214 134Q206 117 176 121Q165 82 169 50',cream,2.3)),
    s('Runda ögon','Placera ett öga på var sida om randen. Böj ögonbrynen lite uppåt.',...eyes(132,103,13),...brow(115,81)),
    s('En blank nos','Rita en stor, mörk nos. Lämna en liten ljus fläck upptill.',nose(126,14,9),o(156,123,6,2,'#fff',0)),
    s('Valpens mun','Dra ett kort streck ner från nosen. Låt det dela sig i två böjar.','M160 135L160 139',...smile(139,28)),
    s('Tungan','Rita tungan som ett runt U under munnen. Lägg ett litet veck i mitten.',a('M148 144C152 160 168 160 172 144L160 139Z','#ec8175',2.6),'M160 142L158 148')
  ]);

  add('kanin',[
    s('Kaninens huvud','Rita ett runt huvud med breda kinder. Lämna mycket plats för öronen ovanför.',
      a('M160 88Q110 88 102 130L96 137L102 137Q111 163 160 164Q209 163 218 137L224 137L218 130Q210 88 160 88Z','#ad9e8d')),
    s('Långa öron','Rita två långa blad som lutar utåt. De ska nästan nå papprets överkant.',
      ...pair(a('M121 99Q81 68 99 14Q146 42 144 90','#ad9e8d',3,-2))),
    s('Rosa insidor','Följ ytterkanten inuti varje öra. Spara en remsa päls runtom.',...pair(a('M127 96Q99 62 105 30Q137 56 136 92','#f59292',2.4,-1))),
    ...sitting('#ad9e8d',cream,cream),
    s('En bomullstuss','Rita en liten rund svans till höger. Låt kanten bli fluffig med korta svängar.',a('M224 220Q233 196 247 206L247 200Q272 213 259 240L266 237Q251 259 234 253',cream,3,-6)),
    s('Nosen','Rita en liten trekant med mjuka hörn mitt på kinderna.',nose(139,8,5,pink)),
    s('Vänliga ögon','Rita två stora ögon bredvid nosen och en bit högre upp.',...eyes(132,124,11)),
    s('Ögonbryn','Lägg två bågar ovanför ögonen. Lämna lite luft emellan.',...brow(121,107)),
    happy(149),
    s('Tunna morrhår','Rita tre långa streck ut från varje kind. Låt några peka uppåt och andra neråt.',...streaks(143))
  ]);

  add('fjaril',[
    s('Litet huvud','Rita ett runt huvud mitt på pappret. Spara mycket plats på båda sidorna.',o(160,118,49,41,'#f9b851')),
    s('Övre vänster vinge','Börja högt på huvudet. Gör en stor båge mot hörnet och tillbaka under kinden.',a('M127 88C38 -5 5 31 16 111Q26 172 144 161','#45362d',3.3,-4)),
    s('Övre höger vinge','Rita en lika stor vinge åt höger. Försök få vingspetsarna på samma höjd.',a('M193 88C282 -5 315 31 304 111Q294 172 176 161','#45362d',3.3,-4)),
    s('Nedre vingar','Runda av två lite kortare vingar under de stora. Låt dem mötas under huvudet.',
      ...pair(a('M75 158C-25 168 39 333 112 277Q136 257 145 179L139 161','#45362d',3,-5))),
    s('Kroppen','Rita en lång oval under huvudet som blir smal nedtill.',a('M144 157Q121 217 160 280Q199 217 176 157','#685142',3,-2)),
    s('Mjuka ringar','Dela kroppen med tre korta bågar. Alla ska böja sig åt samma håll.','M138 207Q160 222 182 207M141 230Q160 243 179 230M148 253Q160 263 172 253'),
    s('Bröstet','Gör en fluffig krage strax under hakan. Avsluta med en liten spets.',a('M145 157Q133 179 145 189L148 184L160 201L172 184L175 189Q187 179 175 157',cream,2.4,-1)),
    s('Stora vingfält','Rita ett långt droppformat fält i varje övre vinge.',...pair(a('M112 108C63 40 14 38 47 74Q68 96 111 122Z','#f47d24',2.5,-3))),
    s('En rad till','Fyll platsen under dropparna med breda bågar. Smalna av in mot kroppen.',
      ...pair(a('M114 131C17 58 16 134 80 142L125 150Q116 140 114 131Z','#ffae28',2.4,-3))),
    s('Mönster nertill','Dra ett par långa blommiga former i varje nedre vinge.',...pair(
      a('M127 172C30 159 14 246 70 211Z','#f77f25',2.5,-3),
      a('M131 181C57 231 75 293 109 244Z','#ffb438',2.5,-3))),
    s('Ljusprickar','Placera tre ljusa prickar längs kanten på varje vinge.',
      ...[ [28,55],[28,85],[35,120],[33,217],[53,250],[80,269] ].flatMap(([x,y])=>[o(x,y,4.2,4.2,cream,1.3,-3),o(320-x,y,4.2,4.2,cream,1.3,-3)])),
    s('Känselspröt','Dra två smala bågar från hjässan. Rita en liten oval på varje spets.',...pair('M152 78Q145 38 117 18'),o(112,16,8,5,amber),o(208,16,8,5,amber)),
    s('Ögon och bryn','Rita runda ögon och två glada bågar ovanför.',...eyes(137,118,11),...brow(124,101)),
    s('En glad nos','Gör en liten nos. Rita en mun med två små böjar under den.',nose(131,6,4),...smile(135,13))
  ]);

  add('panda',[
    s('Pandaansiktet','Rita först en stor välvd panna. Gör små tofsar vid kinderna och en rund haka.',
      a('M160 40C99 40 88 83 75 116L82 113L77 126L85 124Q93 161 160 166Q227 161 235 124L243 126L238 113L245 116C232 83 221 40 160 40Z','#ffefd9')),
    s('Runda öron','Rita två runda bågar som tittar fram bakom huvudet.',...pair(a('M87 91C40 71 87 -2 126 46',charcoal,3,-2))),
    s('Små bågar','Rita en mindre rund båge i varje öra.',...pair(a('M93 75Q74 46 113 53','#ce9e7d',2.2,-1))),
    s('En rund kropp','Dra långa böjar ner från huvudet. Låt dem mötas i en rund mage.',a('M108 155C56 210 66 284 160 285C254 284 264 210 212 155',cream,3,-5)),
    s('Stora bakben','Böj ut två runda bakben på sidorna. Låt dem vila på samma linje.',
      ...pair(a('M86 195C35 197 39 282 91 282L132 282',charcoal,3,-6))),
    s('Frambenen','Börja under kinderna. Rita två tjocka armar som når nästan ända ner.',
      ...pair(a('M106 162Q82 191 100 262L144 262Q141 202 118 185L119 177L114 178L120 159',charcoal,3,-3))),
    s('Svarta tassar','Rita två stora, liggande ovaler längst ner på armarna.',o(121,274,31,17,charcoal),o(199,274,31,17,charcoal)),
    s('Runda tår','Dra två små bågar på varje tass, nerifrån och upp.',...toes(112,290),...toes(129,290)),
    s('Ögonfläckar','Rita mörka fläckar som sluttar nedåt mot de yttre kinderna.',...pair(a('M143 88C118 57 77 110 101 126Q122 140 143 119Q155 104 143 88Z',charcoal))),
    s('Glittriga ögon','Gör ögonen inne i fläckarna. Lämna en ljus prick i varje öga.',o(125,105,15,16,white,2),o(195,105,15,16,white,2),...eyes(125,105,11)),
    s('Ögonbryn','Rita en kort båge över varje fläck.',...brow(117,69)),
    s('En blank nos','Sätt en bred mörk nos under ögonen. Lägg till ett vitt blänk.',nose(126,14,9),o(157,122,6,2,'#fff',0)),
    s('Leendet','Rita ett streck från nosen och en böj ut mot varje kind.','M160 135L160 140',...smile(140,24)),
    s('En rosa tunga','Gör ett kort U som hänger under leendet. Rita ett veck i mitten.',a('M145 145Q160 167 175 145L160 140Z',pink,2.6),'M160 146L160 150')
  ]);

  add('lejon',[
    s('Lejonets huvud','Lämna plats för kroppen till höger. Rita ett huvud med bred panna och rundade kinder.',
      a('M121 61Q151 43 169 79Q172 98 180 106Q186 133 146 139Q129 159 99 143Q61 136 70 106Q77 96 79 75Q87 47 121 61Z','#e7a255')),
    s('Vänster öra','Rita en rund båge ovanför vänster kind. Gör en mindre båge inuti.',
      a('M79 81C33 83 55 27 93 58','#e8a657',3,-2),a('M79 73Q53 55 87 62',sand,2,-1)),
    s('Höger öra','Gör ett likadant öra på andra sidan. Håll öronen i höjd med varandra.',
      a('M155 60C190 23 219 84 171 87','#e8a657',3,-2),a('M160 65Q194 54 169 78',sand,2,-1)),
    s('Pannluggen','Rita en tuss mellan öronen med några böjda spetsar.',a('M91 56Q69 33 104 38L92 29Q111 26 119 35Q123 14 150 16L137 27Q174 20 171 48L164 44L155 60Q141 50 121 61Q109 51 91 56Z',fur,2.7,-3)),
    s('Den stora manen','Runda av pälsen runt kinderna. Låt manen sluta i en spets under hakan.',
      a('M57 71Q24 96 37 125L43 113Q27 163 66 184L63 167Q78 197 101 201L123 221L130 207Q177 202 186 167L187 181Q214 156 203 112L212 122Q217 91 193 74',fur,3.2,-4)),
    s('Veck i manen','Rita långa mjuka bågar från kinderna ner genom pälsen.',
      'M73 122Q51 132 56 154M101 152Q87 175 108 195M150 148Q164 169 140 193M180 123Q197 135 187 154'),
    s('Kroppen','Rita ryggen ut åt höger och böj den ner över rumpan. Låt magen sticka fram under manen.',
      a('M205 139Q270 144 267 198Q261 236 183 235Q99 234 76 185','#db9d54',3,-8)),
    s('Frambenen','Rita två raka ben. Låt det högra bli lite längre så att det ser närmare ut.',
      a('M75 186Q86 215 85 266L112 266L113 212','#e2a353',3,-6),
      a('M144 203Q149 224 139 273L169 273Q182 218 175 190','#e2a353',3,-6)),
    s('Bakbenen','Böj bakbenen lite på mitten. Det bortre benet tittar fram under magen.',
      a('M237 180Q233 216 256 238L251 268L283 268L286 229Q269 208 267 187','#df9c50',3,-7),
      a('M183 235L187 261L212 261L215 232','#c68342',3,-9)),
    s('Fyra tassar','Runda av alla fyra tassarna som små tofflor. Låt tårna peka åt vänster.',
      a('M86 266C63 267 57 284 81 284L105 284Q119 282 112 266Z',charcoal,3,-5),
      a('M139 273C115 274 116 294 139 294L159 294Q177 293 169 273Z',charcoal,3,-5),
      a('M187 261Q162 279 197 279Q219 282 212 261Z',charcoal,3,-5),
      a('M251 268C226 269 223 288 249 288L271 288Q290 289 283 268Z',charcoal,3,-5)),
    s('Svansen','Dra ut en kort svans bakom kroppen. Gör en spetsig tofs i änden.',
      a('M266 186Q280 188 284 175L291 179Q286 202 267 198','#e3a34e',2.6,-8),
      a('M284 175Q280 161 299 154Q306 180 291 179Z',fur,2.7,-7)),
    s('En ljus nosdel','Gör två mjuka kinder under ögonen och en rund haka undertill.',
      a('M113 101C79 92 74 132 94 132Q102 153 126 141Q130 138 132 133C164 126 147 91 113 101Z',cream,2.6)),
    s('Blicken','Placera två ögon över nospartiet. Lägg ett litet ögonbryn över varje.',
      ...eye(96,87,9),...eye(143,87,10),'M84 73Q92 63 104 70M131 69Q143 62 153 73'),
    s('Nos och mun','Rita en trekantig nos och låt munnen böja sig utåt från spetsen.',
      a('M100 106Q113 100 126 106Q127 113 113 119Q99 113 100 106Z','#ink',2.4),'M113 119L113 124Q101 135 92 124M113 124Q122 134 134 124'),
    s('Morrhår','Rita två morrhår på varje sida. Låt de nedre peka neråt.',
      'M97 118Q79 110 62 116M96 124Q77 121 64 132M132 118Q149 110 165 114M134 124Q151 122 163 133')
  ]);

  add('rav',[
    s('Spetsiga kinder','Rita huvudet ganska högt upp. Gör två tofsar på varje sida och en smal haka.',
      a('M160 54Q107 54 105 99L90 116L101 113L89 128L100 127Q126 153 160 154Q194 153 220 127L231 128L219 113L230 116L215 99Q213 54 160 54Z',rust)),
    s('Öronen','Börja i pannan. Rita två öron med riktigt spetsiga toppar.',...pair(a('M110 84Q85 51 96 18Q118 24 141 56',rust,3,-3))),
    s('Svarta öronspetsar','Dra en sned linje över toppen på varje öra. Lämna plats för den ljusa insidan.',...pair(
      a('M92 44Q93 30 96 18Q111 23 121 34L111 34L107 41L101 37Z',charcoal,2.4,-2))),
    s('Ljus öronpäls','Rita en mindre, spetsig form inuti varje öra.',...pair(a('M113 78L101 41Q121 51 128 62',cream,2.4,-1))),
    ...sitting(rust,charcoal,cream),
    s('Mörka strumpor','Markera den mörka pälsen på varje framben med en liten sicksackkant.',...pair(a('M112 224L122 233L129 228L140 235L145 230L158 236L154 265Q135 258 122 262Q115 241 112 224Z',charcoal,2.2,-3))),
    s('En yvig svans','Börja vid högra bakbenet. Rita en riktigt tjock svans med en uppåtriktad spets.',a('M225 220C246 199 226 142 300 135C275 181 336 285 217 284',rust,3,-7)),
    s('Vit svanstipp','Gör kanten på den vita pälsen taggig. Dra den tvärs över svansen.',a('M242 186L251 174L258 190L266 179L274 195L283 181L290 194Q286 156 300 135Q255 142 242 186Z',cream,2.3,-6)),
    s('Ljusa kinder','Rita från kind till kind. Låt linjen sjunka ner mot nosen i mitten.',
      a('M108 127Q123 114 160 130Q197 114 212 127Q192 149 160 151Q128 149 108 127Z',cream,2.4)),
    s('Pigga ögon','Ge räven två runda ögon med böjda ögonbryn.',...eyes(135,104,11),...brow(117,83)),
    s('En mörk nos','Placera en liten rundad triangel där kinderna möts.',nose(130,9,6)),
    happy(141)
  ]);

  add('elefant',[
    s('Ett stort huvud','Rita en stor rund form lite till vänster om mitten. Låt kinderna bukta ut.',
      a('M148 46C75 42 86 104 78 132Q72 167 119 176Q166 200 209 162C245 127 218 46 148 46Z','#9a9ca2')),
    s('Vänster öra','Rita ett mjukt elefantöra som börjar vid pannan och når ner till kinden.',
      a('M106 57C55 5 0 86 30 141Q53 201 95 168','#9698a1',3,-3)),
    s('Höger öra','Rita ett stort öra på andra sidan. Låt det luta utåt.',
      a('M192 60C253 2 322 91 279 147Q246 199 206 165','#9698a1',3,-3)),
    s('Öronens insida','Följ öronens ytterkanter och lämna en smal grå rand runt varje öra.',
      a('M97 71C61 28 20 91 43 137Q65 180 87 162','#ec999b',2.5,-2),
      a('M204 73C242 27 302 86 265 142Q238 180 214 155','#ec999b',2.5,-2)),
    s('Rygg och mage','Rita en böjd rygg från höger kind. Runda av magen under huvudet.',
      a('M203 167Q265 195 241 246Q174 281 90 233L101 167',grey,3,-7)),
    s('Främre fötterna','Rita två stadiga framben ner till marken. Gör höger framfot lite större.',
      a('M100 170Q78 188 77 264Q79 281 119 273L128 230','#9b9ba0',3,-4),
      a('M151 220L144 277Q157 296 196 284L208 229','#a5a4a7',3,-4)),
    s('Bakfötter','Rita en bakfot till höger och en liten skymt av den andra mellan frambenen.',
      a('M217 254L217 273Q248 286 259 271L249 223','#91969a',3,-8),
      a('M122 247L121 267Q129 274 145 267L147 255','#83898d',3,-8)),
    s('Små naglar','Rita små bågar längs nederkanten på fötterna. Fyll inte i dem än.',
      a('M81 270Q86 252 96 275Q104 254 114 274',cream,2.3,-3),
      a('M147 280Q154 258 163 286Q172 261 181 286Q188 266 195 284',cream,2.3,-3),
      a('M220 274Q225 256 235 278Q245 255 253 276',cream,2.3,-6)),
    s('En svanstofs','Böj en tunn svans ut från rumpan och avsluta med ett litet löv.',
      'M250 214Q270 220 271 237',a('M271 237Q288 241 281 261Q263 249 271 237Z','#74777e',2.3)),
    s('Glatt humör','Rita en liten mun under högra kinden och en rosa tunga längst ner.',
      a('M142 156Q160 165 186 146Q172 192 147 173Z','#ink',2.5),a('M153 171Q159 158 173 162Q164 177 153 171Z',pink,1.9)),
    s('En snabel','Börja mellan ögonen. Sväng ner och åt höger, gör en liten knorr och följ insidan upp igen.',
      a('M151 132C131 99 96 135 99 170C101 231 181 248 185 214C188 200 166 197 166 212C132 205 125 172 149 155Q158 142 151 132Z','#b0adaa')),
    s('Veck på snabeln','Korta böjar gör snabeln mjuk. Vrid strecken när snabeln svänger.',
      'M116 139Q125 134 137 142M108 155Q119 150 129 156M107 172Q116 167 125 171M115 192Q120 185 128 184M132 210L138 201M174 208Q174 216 180 217'),
    s('Vänliga ögon','Rita två små ögon på var sida om snabeln. Lämna vita prickar som blänk.',...eye(112,111,10),...eye(183,109,12)),
    s('Höga ögonbryn','Avsluta med två höga bågar som följer pannans form.','M98 87Q105 76 117 82M176 80Q190 73 199 88')
  ]);

  add('uggla',[
    s('Runt huvud','Rita ett brett huvud. Gör två små fjädrar på varje sida om kinderna.',
      a('M160 56Q87 45 67 106L57 118L65 117L61 132L70 128Q83 164 160 165Q237 164 250 128L259 132L255 117L263 118L253 106Q233 45 160 56Z','#8e542e')),
    s('Örontofsar','Rita spetsiga fjädrar som sticker upp ur huvudet. Låt varje sida få tre spetsar.',
      ...pair(a('M83 78L51 53L69 56L48 35L79 42L64 23Q99 31 121 57','#975630',3,-2))),
    s('Ljusa tofsar','Gör en mindre rad fjädrar inuti tofsarna.',...pair(a('M91 71L76 58L87 61L78 45L108 61',sand,2.3,-1))),
    s('Kropp','Rita en mjukt rundad kropp från kinderna ner till fötterna.',a('M106 154Q78 270 160 280Q242 270 214 154','#996138',3,-4)),
    s('Vingarna','Rita två långa vingar som hänger på sidorna. Spetsarna ska peka nedåt.',
      ...pair(a('M103 153C31 174 60 248 93 267L110 238','#784124',3,-5))),
    s('Vingfjädrar','Dra två smala U i varje vinge. Gör dem lite olika långa.',...pair(a('M72 184Q55 259 90 201',fur,2.4),a('M85 173Q74 211 97 184',fur,2.4))),
    s('Ljust bröst','Gör en stor hjärtformad bröstfläck som slutar i en spets, precis under hakan.',
      a('M109 156Q102 210 160 250Q218 210 211 156',cream,2.5,-2)),
    s('Små fjädrar','Rita tre mjuka V på bröstet och ett till under dem.',
      'M123 177Q123 185 132 191Q138 186 138 177M148 179Q149 188 160 196Q171 188 172 179M182 177Q182 185 188 191Q197 185 197 177M148 207Q149 214 160 222Q171 214 172 207'),
    s('Tassar','Rita två smala ovaler under magen. Dela varje fot i tre tår.',o(123,273,28,14,'#827064'),o(197,273,28,14,'#827064'),...toes(116,286),...toes(132,286)),
    s('En ljus mask','Rita två stora bågar runt ögonen. Gör en liten spets i mitten.',
      a('M160 109C136 14 37 127 105 145Q135 152 160 133Q185 152 215 145C283 127 184 14 160 109Z',cream,2.5)),
    s('Två guldringar','Rita en stor cirkel på var sida om näbben. Låt båda nå lika högt.',
      o(121,113,24,24,'#eba43b'),o(199,113,24,24,'#eba43b')),
    s('Blicken','Rita mörka ögon inuti ringarna. Spara små prickar för ljuset.',...eyes(121,113,16)),
    s('En krokig näbb','Sätt en liten romb mellan ögonen. Låt nederdelen bli vass.',a('M160 117Q151 121 148 131L160 149L172 131Q169 121 160 117Z','#52433a',2.8)),
    s('Fjäderbryn','Rita en liten böjd fjäder över varje öga.',...pair(a('M101 79Q112 60 136 76Q121 70 101 79Z','#543320',2)))
  ]);

  const green='#85b54a',darkgreen='#527f35',lime='#bcce63',olive='#476536',belly='#f4d293';
  const spot=(x,y,r)=>o(x,y,r,r*.81,darkgreen,2);
  function nails(x,y,r=8,z=0){
    return [-2,0,2].map(n=>o(x+n*r,y-Math.abs(n),r,r+2,cream,2.4,z));
  }
  add('skoldpadda',[
    s('Ett glatt huvud','Rita huvudet högt till vänster. Gör pannan välvd och kinderna lite platta.',
      a('M93 49C45 47 28 81 25 113Q22 149 92 159Q156 151 158 115C160 79 135 49 93 49Z','#92bb50')),
    s('Halsen','Börja under vänster kind. Gör ett böjt U under hakan och sluta på höger sida.',
      a('M70 154Q75 226 121 195Q107 177 117 153',belly,3,-2)),
    s('Skalet','Låt ett stort, runt skal växa fram bakom huvudet. Böj kanten in mot halsen.',
      a('M156 112C227 96 290 145 292 211Q226 246 119 165L117 146',olive,3,-5)),
    s('En tjock kant','Följ nederkanten på skalet med en ny linje precis under den första.',
      a('M119 165Q220 272 292 222L292 211Q226 246 119 165Z','#92a85a',2.6,-4)),
    s('Plattor på skalet','Rita tre mjuka rutor på skalet. Låt det vara lite luft mellan plattorna.',
      a('M164 121Q196 116 214 126L216 136L193 160L160 150Q156 137 164 121Z','#6c8c42',2.5,-4),
      a('M221 135Q254 148 267 175L231 171L203 160Z','#769248',2.5,-4),
      a('M194 170L226 179L220 208Q200 201 173 185Z','#779144',2.5,-4)),
    s('Magen','Runda av magen under skalet. Rita en båge till mitt på magen.',
      a('M77 187Q117 273 225 251L265 228','#e7ba77',3,-7),
      a('M104 218Q131 234 168 222',null,2.5,-6)),
    s('Frambenet längst bort','Rita ett tjockt ben till vänster om halsen. Låt foten vila platt på marken.',
      a('M70 169Q29 188 35 260Q59 273 88 261Q89 217 79 192',green,3,-6)),
    s('Det närmaste benet','Rita nästa ben lite större. Börja under skalkanten och gör en stadig fot.',
      a('M145 190Q171 190 198 211Q211 245 206 272Q183 287 148 275Q129 245 145 190Z',green,3,-1)),
    s('En bakfot','Gör en kort fot som sticker fram längst bak under skalet.',
      a('M248 240L245 262Q270 274 291 262Q291 237 280 227',green,3,-8)),
    s('Tårna','Rita tre små, runda tår på varje fot. Gör dem störst på benet i mitten.',
      ...nails(60,258,8),...nails(176,272,9),...nails(269,260,7)),
    s('Mjuka fläckar','Rita små och stora fläckar på frambenen. Lämna mellanrum mellan dem.',
      spot(58,207,6),spot(49,222,5),spot(69,224,8),spot(57,237,4),
      spot(167,211,8),spot(184,224,7),spot(156,228,5),spot(171,244,6),spot(193,242,4)),
    s('Guldgula ögon','Rita två cirklar och lägg till det mörka i mitten. Spara blänket.',
      o(57,105,17,18,cream),o(126,105,17,18,cream),...eye(60,106,12),...eye(123,106,12)),
    s('Leendet','Gör en lång, böjd mun och rita en liten tunga längs nederkanten.',
      a('M63 128Q92 138 122 128Q92 174 63 128Z','#ink',2.5),
      a('M79 144Q91 134 104 144Q92 153 79 144Z',pink,1.8)),
    s('Nosen','Låt en liten grön kulle vila precis ovanför munnen. Lägg till två näsborrar.',
      a('M72 127Q75 109 92 110Q109 109 112 127Q92 135 72 127Z',lime,2.4),...dots([83,121,2.6],[101,121,2.6])),
    s('Fläckar på pannan','Placera tre runda fläckar ovanför ögonen. Gör den översta störst.',
      spot(90,64,10),spot(72,73,6),spot(103,78,6))
  ]);

  add('dinosaurie',[
    s('Ett stort huvud','Rita en bred form uppe till vänster. Låt nosen sticka ut åt vänster.',
      a('M102 44Q56 38 44 87C9 91 12 131 47 135Q60 170 130 147Q176 139 168 95Q161 44 102 44Z','#82bc46')),
    s('En rund mage','Böj ryggen ut åt höger och låt den fortsätta runt magen. Anslut till hakan.',
      a('M154 136C203 148 244 189 231 233Q220 270 138 249Q70 229 94 155',green,3,-5)),
    s('Svansen','Dra ut en lång svans från ryggen. Böj spetsen uppåt innan du går tillbaka till magen.',
      a('M217 183Q258 227 298 177Q306 247 222 247',green,3,-7)),
    s('Ljus mage','Rita från halsen ner till magen. Låt ett ljust fält följa den rundade kanten.',
      a('M128 148Q114 206 177 256Q70 252 94 155',belly,2.5,-4)),
    s('Ränder','Dela magen i breda ränder med korta, svagt böjda linjer.',
      a('M92 169Q107 178 125 167M90 187Q111 198 127 185M94 207Q111 217 133 204M107 229Q124 238 146 222',null,2.2,-3)),
    s('Taggar på huvudet','Rita tre rundade trianglar bakom huvudet. Vrid spetsarna när du följer kurvan.',
      a('M78 47Q96 19 110 45Q138 23 140 55Q175 41 160 76',amber,3,-1)),
    s('Taggar på ryggen','Fortsätt med en rad mindre taggar ända ner mot svansen.',
      ...[
        'M167 94Q199 111 163 120','M163 120Q194 117 171 144',
        'M171 142Q204 120 195 155','M195 155Q230 144 218 178',
        'M218 177Q252 166 232 199','M232 199Q254 180 260 205','M260 205Q268 179 282 195'
      ].map(d=>a(d,amber,2.8,-9))),
    s('Benet längst bort','Rita ett kraftigt lår under magen. Böj benet till en fot som pekar åt vänster.',
      a('M99 216Q60 242 98 264Q62 259 54 280Q84 292 128 280Q135 258 115 236',green,3,-7)),
    s('Stora bakbenet','Gör ett stort runt lår. Sväng in vid knät och avsluta med en lång fot.',
      a('M182 194C142 192 137 248 178 269Q141 266 134 293Q164 302 214 292Q222 275 208 257Q230 201 201 194',green,3,-1)),
    s('Mörka klor','Rita tre små, spetsiga klor på varje fot.',
      ...[[53,281],[70,284],[88,285],[134,293],[153,296],[172,296]].map(([x,y])=>
        a('M'+x+' '+y+'q2 -20 16 -9q-8 0 -16 9Z',charcoal,2.5))),
    s('Små armar','Rita två korta böjda armar. Låt de små fingrarna peka neråt.',
      a('M92 170Q59 168 61 197L70 190L74 196Q76 184 91 183',green,2.8,-6),
      a('M150 167Q161 181 134 182Q115 183 116 202L125 196L129 203L137 194Q174 194 171 170',green,2.8)),
    s('Fläckig hud','Gör en rad mörka fläckar längs ryggen, låret och svansen.',
      spot(154,154,5),spot(180,164,6),spot(199,180,4),spot(201,211,6),spot(189,224,4),spot(246,215,5),spot(265,219,4)),
    s('Två ögon','Gör ögat närmast dig stort och det bortre lite mindre.',
      o(64,79,12,14,cream),o(119,88,18,19,cream),...eye(62,80,8),...eye(116,89,13)),
    s('Munnen','Böj en stor mun uppåt i mungipan. Lämna gott om plats för tänder.',
      a('M31 122Q77 131 116 111Q97 145 64 144Q46 144 31 122Z','#633228',2.9)),
    s('Tänder','Rita en liten rad vita spetsar. Några pekar upp och andra ner.',
      a('M41 125L48 135L53 126L61 137L68 125L77 134L83 122L90 129L96 120',white,2.2),
      a('M69 144L76 136L84 141L88 132L95 136',white,2.2)),
    s('Nosen','Markera den runda nosen med en båge. Rita två små näsborrar.',a('M44 87Q73 83 87 108',null,2.5),...dots([37,104,3.2],[57,106,3.2])),
    s('Glada ögonbryn','Avsluta med ett par välvda streck över ögonen.','M55 60Q64 51 74 59M109 60Q122 51 135 66')
  ]);

  const giraffe='#edb24d',patch='#ad5924';
  add('giraff',[
    s('Pannan','Rita ett litet, brett huvud upptill på pappret. Spara gott om plats för halsen.',
      a('M160 49Q114 45 111 88Q103 115 160 119Q217 115 209 88Q206 45 160 49Z',giraffe)),
    s('Stora öron','Rita ett långt, spetsigt blad som sticker ut på varje sida av huvudet.',
      ...pair(a('M114 81Q69 83 65 44Q102 40 122 62',giraffe,3,-2))),
    s('Inuti öronen','Dra en mindre bladform i varje öra. Följ kanten ut mot spetsen.',
      ...pair(a('M115 73Q94 77 75 50Q101 51 115 73Z','#ef9167',2.2,-1))),
    s('Två små horn','Rita två korta horn på huvudet. Luta dem lite åt sidorna.',
      ...pair(a('M135 52L130 29L141 27L148 50',giraffe,3,-1))),
    s('Ludna toppar','Sätt en liten boll längst upp på varje horn. Gör en tofs i pannan.',
      o(135,25,10,8,patch),o(185,25,10,8,patch),
      a('M149 52Q151 39 166 43L163 47L173 46Q163 54 160 62Q158 55 149 52Z',patch,2.4)),
    s('Väldigt lång hals','Dra två långa linjer från hakan. Sväng ut i en mjuk mage och tillbaka upp.',
      a('M142 116C139 196 98 192 111 251Q120 286 160 282Q200 286 209 251C222 192 181 196 178 116',giraffe,3,-4)),
    s('Ljusa magen','Rita ett smalare ljust fält från halsen ner till magen.',
      a('M149 118Q151 165 136 208L154 282L166 282L184 208Q169 165 171 118',cream,2.6,-3)),
    s('Bakbenen','Gör två fylliga bakben. Rita långa bågar som tittar fram på sidorna.',
      ...pair(a('M112 216Q64 233 89 273L120 273',giraffe,3,-6))),
    s('Frambenen','Rita två långa framben som lutar in mot magen. Lämna en glipa mellan dem.',
      ...pair(a('M114 215Q113 237 121 277L155 279Q154 232 140 220',giraffe,3,-2))),
    s('Fyra hovar','Ge varje ben en mörk, rundad hov. Låt de främre hovarna mötas på mitten.',
      ...pair(a('M89 273Q106 253 123 274L121 289Q79 292 89 273Z','#614633',2.6,-3),
        a('M120 275Q137 260 155 277Q167 294 139 294Q111 294 120 275Z','#584539',2.8))),
    s('En svängd svans','Dra en linje åt höger från bakbenet. Gör en liten mörk pensel i änden.',
      'M231 247Q259 228 245 206',a('M245 206Q227 194 261 166Q274 195 245 206Z',fur,2.7),'M245 206Q245 193 253 186'),
    s('Halsfläckar','Fyll halsen med mjuka, ojämna fläckar. Variera storleken.',...pair(
      a('M143 127Q152 129 148 142L142 145L141 135Z',patch,1.6),
      a('M139 151L147 155L143 168L135 165Z',patch,1.6),
      a('M131 173Q148 172 138 189L128 192L125 184Z',patch,1.6))),
    s('Fler fläckar','Lägg till ett par stora bruna fläckar på varje ben.',...pair(
      a('M123 226Q134 219 141 234L135 246L121 240Z',patch,1.7),
      a('M134 255L142 247L149 253L147 264L136 263Z',patch,1.7),
      a('M94 242L105 234L111 245L104 256L93 253Z',patch,1.7))),
    s('Vänliga ögon','Rita stora ögon och två små ögonbryn. Lägg till ögonfransar på utsidan.',
      ...eyes(134,86,10),...brow(121,69),...pair('M125 85L118 80M126 81L122 75')),
    s('Rund mule','Rita en liggande oval längst ner på huvudet. Ge den två näsborrar.',
      o(160,105,24,12,cream,2.7),...dots([150,104,2.7],[170,104,2.7])),
    s('Ett leende','Böj en kort linje som en skål mellan näsborrarna och hakan.','M148 109Q160 117 172 109')
  ]);
})(window.RitLinjer);
