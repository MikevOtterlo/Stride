/* Oefeningen uit Core oefeningen.docx. */
(function install(groups) {
  /* Originele schematische demonstraties. Coördinaten: x, hoogte boven de mat, diepte. */
  function createCoreGuide(exercises, escape) {
    const pose = (hip, shoulder, knee, foot, elbow, hand) => {
      const side = (point, z) => [...point, z];
      return {hip, shoulder,
        lk: side(knee, -17), rk: side(knee, 17), lf: side(foot, -17), rf: side(foot, 17),
        le: side(elbow, -23), re: side(elbow, 23), lh: side(hand, -23), rh: side(hand, 23)};
    };
    const bend = {...pose([130,13,0],[183,12,0],[98,49],[82,4],[153,5],[122,5]), supine:true};
    const curl = {...bend, shoulder:[176,36,0], le:[148,24,-23], re:[148,24,23], lh:[118,15,-23], rh:[118,15,23]};
    const flat = {...pose([132,11,0],[187,12,0],[90,8],[49,5],[209,11],[237,10]), supine:true};
    const legsUp = {...flat, lk:[132,53,-17], rk:[132,53,17], lf:[132,94,-17], rf:[132,94,17], le:bend.le, re:bend.re, lh:bend.lh, rh:bend.rh};
    const seated = pose([127,10,0],[148,62,0],[87,27],[46,38],[122,48],[94,51]);
    const bridge = {...bend, hip:[129,38,0]};
    const stand = pose([135,91,0],[135,145,0],[135,47],[135,4],[135,117],[135,91]);
    const squat = pose([112,52,0],[144,98,0],[156,42],[131,4],[160,52],[165,4]);
    const high = {...pose([119,47,0],[174,65,0],[77,27],[37,5],[174,35],[176,4]), toes:true};
    const low = {...high, hip:[119,24,0], shoulder:[164,35,0], lk:[77,15,-17], rk:[77,15,17], le:[150,31,-34], re:[150,31,34]};
    const plank = {...high, hip:[116,38,0], shoulder:[171,47,0], lk:[77,23,-17], rk:[77,23,17], le:[170,5,-23], re:[170,5,23], lh:[199,5,-23], rh:[199,5,23]};
    const sidePlank = {...plank, hip:[116,32,0], roll:1, lk:[77,26,0], rk:[77,14,0], lf:[39,14,0], rf:[39,5,0], re:[170,5,0], rh:[199,5,0], le:[170,76,0], lh:[170,103,0]};
    const four = pose([111,59,0],[165,57,0],[110,7],[72,4],[166,30],[166,4]);
    const prone = {...pose([124,10,0],[177,13,0],[81,7],[41,5],[169,6],[196,8]), toes:true};
    const backLift = {...prone, shoulder:[174,32,0], le:[170,17,-29], re:[170,17,29], lh:[196,25,-8], rh:[196,25,8]};
    const singleStand = {...stand, hip:[135,89,12], shoulder:[135,143,12], lk:[133,52,-9], lf:[124,17,-8], rk:[143,46,17]};
    const hinge = {...singleStand, hip:[123,87,12], shoulder:[176,93,12], lk:[84,88,-1], lf:[43,88,-7], le:[179,66,-23], re:[179,66,23], lh:[182,41,-23], rh:[182,41,23]};
    const kneeUp = {...stand, lk:[174,92,-17], lf:[170,51,-17], le:[147,116,-23], re:[147,116,23], lh:[167,117,-23], rh:[167,117,23]};
    const overhead = {le:[133,168,-24], re:[133,168,24], lh:[132,193,-25], rh:[132,193,25]};
    const mirror = p => {
      const flip = ([x,y,z]) => [x,y,-z];
      const result = {...p, hip:flip(p.hip), shoulder:flip(p.shoulder), roll:-(p.roll||0)};
      for (const joint of ['k','f','e','h']) {
        result['l'+joint] = flip(p['r'+joint]);
        result['r'+joint] = flip(p['l'+joint]);
      }
      return result;
    };
    const mix = (base, changes) => ({...base,...changes});
    const cross = {...bend, lk:[106,55,-43], lf:[100,51,13]};
    const throughKnee = {...cross, shoulder:[173,34,-4], re:[141,34,10], rh:[111,41,-7]};
    const throughKneeEnd = {...throughKnee, shoulder:[169,40,-5], re:[130,39,4], rh:[89,43,-16]};
    const kneeIn = {lk:[151,45,-17], lf:[111,18,-17]};
    const spread = {le:[140,143,-48], re:[140,143,48], lh:[140,143,-76], rh:[140,143,76]};
    const reach = {le:[205,32,-23], re:[205,32,23], lh:[232,33,-23], rh:[232,33,23]};
    const wide = {le:[176,29,-48], re:[176,29,48], lh:[176,29,-76], rh:[176,29,76]};
    const back = {le:[149,24,-23], re:[149,24,23], lh:[122,22,-23], rh:[122,22,23]};
    const ballFeet = [38,16,0,16];
    const ballHands = [176,15,0,15];
    const medicineBridge = {...bridge, hip:[129,33,0], lk:[87,39,-15], rk:[87,39,15], lf:[47,29,-8], rf:[47,29,8], ball:[48,16,0,16]};
    const shoulderBridge = {...bridge, hip:[129,44,0], shoulder:[183,44,0], le:[162,56,-23], re:[162,56,23], lh:[142,59,-11], rh:[142,59,11], ball:[182,17,0,17]};
    const handsOnBall = {...high, shoulder:[174,82,0], hip:[119,65,0], le:[174,53,-19], re:[174,53,19], lh:[175,28,-8], rh:[175,28,8], ball:ballHands};
    const feetOnBall = {...high, hip:[119,66,0], lk:[78,44,-15], rk:[78,44,15], lf:[38,29,-8], rf:[38,29,8], ball:ballFeet};
    const lift = {...high, lf:[38,29,-17], lk:[80,44,-17]};
    const rotatedPush = {...high, roll:.88, shoulder:[174,65,13], hip:[118,45,9], lk:[78,29,0], lf:[37,9,-2], rk:[77,22,8], rf:[37,5,9], le:[174,104,8], lh:[174,130,7]};
    const pull = {...stand, le:[158,143,-21], re:[158,143,21], lh:[179,143,-23], rh:[179,143,23], prop:'band'};
    const twist = {...seated, shoulder:[149,60,10], le:[123,41,7], re:[133,33,34], lh:[109,26,34], rh:[118,26,47]};
    const legBalance = {...seated, le:[143,36,-26], re:[143,36,26], lh:[120,22,-26], rh:[120,22,26]};
    const legRow = {...legBalance, lk:[105,64,-17], rk:[105,64,17], lf:[81,32,-17], rf:[81,32,17]};
    const legPaddle = {...legBalance, lk:[89,34,-17], lf:[50,56,-17], rk:[86,20,17], rf:[45,24,17]};
    const legWide = {...legBalance, lk:[87,26,-25], rk:[87,26,25], lf:[49,38,-39], rf:[49,38,39]};
    const legOver = {...legBalance, lk:[86,36,-5], rk:[86,19,5], lf:[47,50,16], rf:[47,26,-16]};
    const pronePaddle = {...backLift, le:[203,37,-25], lh:[230,39,-25], re:[204,21,25], rh:[232,19,25], rk:[83,16,17], rf:[43,24,17]};
    const jump = {...mix(stand, overhead), rise:15};
    const standingWeight = {...kneeUp, prop:'weight'};
    const weightUp = {...standingWeight, ...overhead, lh:[135,192,-7], rh:[135,192,7]};
  
    // De volgorde binnen elke groep volgt de oefeningenlijst en de opgeslagen trainingsselecties.
    const demos = [
      // Buik
      [[curl, mix(curl,{shoulder:[174,32,-9],lh:[104,13,-30]}), curl, mix(curl,{shoulder:[174,32,9],rh:[104,13,30]})], 'Lig op je rug met je voeten op de mat. Til je schouderbladen licht op.', 'Reik met één hand langs je zij naar je hiel. Kom terug naar het midden en wissel van kant.'],
      [[cross,throughKnee,throughKneeEnd,throughKnee,cross,bend,mirror(cross),mirror(throughKnee),mirror(throughKneeEnd),mirror(throughKnee),mirror(cross),bend], 'Lig op je rug met je rechtervoet op de mat. Leg je linkerenkel op je rechterbovenbeen en laat je linkerknie naar buiten wijzen.', 'Til je schouderbladen licht op. Steek je rechterhand en onderarm door het gat onder je linkerknie, tussen je bovenbenen door. Trek je arm langs dezelfde weg terug en wissel van kant.'],
      [[mix(cross,{re:[180,19,43],rh:[198,17,12]}), mix(cross,{shoulder:[170,38,-8],re:[143,46,-7],rh:[184,45,1]}),bend,mirror(mix(cross,{re:[180,19,43],rh:[198,17,12]})),mirror(mix(cross,{shoulder:[170,38,-8],re:[143,46,-7],rh:[184,45,1]})),bend], 'Lig op je rug en leg je linkerenkel op je rechterbovenbeen. Plaats je rechterhand los achter je oor.', 'Breng je rechterelleboog schuin naar je linkerknie. Laat je schouders zakken zonder aan je nek te trekken en wissel daarna van kant.'],
      [[flat, mix(curl,{shoulder:[159,54,0],lk:[100,49,-17],lf:[77,76,-17],rk:flat.rk,rf:flat.rf,lh:[88,71,-17],rh:[96,67,17]}), flat, mirror(mix(curl,{shoulder:[159,54,0],lk:[100,49,-17],lf:[77,76,-17],rk:flat.rk,rf:flat.rf,lh:[88,71,-17],rh:[96,67,17]}))], 'Begin languit op je rug met je armen boven je hoofd.', 'Til één gestrekt been en je romp tegelijk op. Reik naar je voet. Laat je romp en been langzaam zakken en wissel.'],
      [[flat, mix(seated,{shoulder:[143,55,0],lk:[100,51,-17],rk:[100,51,17],lf:[76,85,-17],rf:[76,85,17],le:[120,67,-23],re:[120,67,23],lh:[88,81,-17],rh:[88,81,17]})], 'Begin languit op je rug met gestrekte armen en benen.', 'Til beide benen en je romp tegelijk op en reik naar je voeten. Laat alles gecontroleerd zakken. Buig je knieën licht als dat helpt.'],
      [[legsUp, mix(legsUp,{hip:[137,23,0],lk:[136,64,-17],rk:[136,64,17],lf:[136,105,-17],rf:[136,105,17]})], 'Lig op je rug met je benen recht omhoog en je armen op de mat.', 'Rol je bekken iets op, met je hielen recht naar het plafond en je bovenrug op de mat. Laat je bekken langzaam terugzakken.'],
      [[legBalance,legRow], 'Balanceer op je zitbotten. Leun iets achterover, houd je armen stil en strek je benen vooruit, vrij van de mat.', 'Trek beide knieën tegelijk naar je borst en strek je benen weer vooruit. Houd je voeten van de mat en je romp zo stil mogelijk.'],
      [[legPaddle,mirror(legPaddle)], 'Balanceer op je zitbotten met je benen gestrekt en vrij van de mat. Houd je armen stil.', 'Beweeg je benen afwisselend op en neer. Als je linkerbeen omhooggaat, zakt je rechterbeen. Maak kleine bewegingen zonder de mat te raken.'],
      [[legWide,legOver,legWide,mirror(legOver)], 'Balanceer op je zitbotten met je benen gestrekt boven de mat en je armen stil.', 'Open je benen en kruis je linkerbeen boven je rechterbeen. Open ze weer en kruis daarna je rechterbeen boven je linkerbeen. Houd je romp stil.'],
      [[mix(twist,{lh:[114,9,38],rh:[122,10,48],prop:'weight'}),mix(seated,{le:[142,81,-17],re:[142,81,17],lh:[138,103,-10],rh:[138,103,10],prop:'weight'}), mirror(mix(twist,{lh:[114,9,38],rh:[122,10,48],prop:'weight'})),mix(seated,{le:[142,81,-17],re:[142,81,17],lh:[138,103,-10],rh:[138,103,10],prop:'weight'})], 'Zit met licht gebogen knieën en houd een licht gewicht met twee handen vast.', 'Breng het gewicht omhoog, draai naar één kant en tik naast je heup. Breng het omhoog en wissel van kant.'],
      // Hele lichaam
      [[stand,mix(squat,{lh:high.lh,rh:high.rh}),mix(high,{lk:[117,31,-17],rk:[117,31,17],lf:[87,19,-17],rf:[87,19,17]}),high,mix(high,{lk:[129,41,-17],rk:[129,41,17],lf:[104,19,-17],rf:[104,19,17]}),mix(squat,{lh:high.lh,rh:high.rh}),jump,mix(stand,{hip:[126,75,0],shoulder:[137,127,0],lk:[144,41,-17],rk:[144,41,17]})], 'Buig door knieën en heupen en zet je handen op de mat.', 'Ga met je voeten terug naar hoge plank. Breng ze terug onder je, spring omhoog en land zacht met gebogen knieën.'],
      [[bend, mix(bend,{hip:[130,29,0],arch:-6}),mix(bridge,{arch:-1})], 'Lig met gebogen knieën en beide voeten stevig op de mat.', 'Kantel je bekken en rol rustig op tot je schouders, heupen en knieën ongeveer op één lijn liggen. Rol langzaam terug.'],
      [[bridge,mix(bridge,{lk:[109,79,-17],lf:[94,116,-17]}),bridge,mirror(mix(bridge,{lk:[109,79,-17],lf:[94,116,-17]}))], 'Duw je heupen op vanuit ruglig en houd één voet op de mat.', 'Strek het vrije been gecontroleerd omhoog. Laat het terugzakken zonder dat je bekken draait. Wissel van been.'],
      [[bridge,mix(bridge,{lk:[107,74,-17],lf:[90,108,-17]}),mix(bridge,{lk:[110,69,-41],lf:[98,96,-67]})], 'Kom in een eenbenige brug met je heupen op gelijke hoogte.', 'Strek het vrije been omhoog, beweeg het opzij en haal het terug naar het midden. Houd je bekken stil.'],
      [[mix(shoulderBridge,{hip:[131,29,0]}),shoulderBridge], 'Steun met je bovenrug en schouders op een stabiele medicinebal. Zet je voeten plat neer.', 'Duw vanuit je hielen je heupen omhoog tot je romp ongeveer horizontaal is. Laat ze langzaam zakken.'],
      [[mix(medicineBridge,{hip:[128,13,0]}),medicineBridge], 'Lig op je rug met je schouders op de grond en je hielen op de medicinebal.', 'Duw de bal met je hielen omlaag en til je heupen. Houd de bal stil en laat je heupen rustig zakken.'],
      [[mix(legsUp,{lk:[92,25,-17],rk:[92,25,17],lf:[48,31,-17],rf:[48,31,17]}), mix(legsUp,{lk:[155,49,-17],rk:[155,49,17],lf:[110,40,-17],rf:[110,40,17]}), legsUp], 'Lig op je rug en strek je benen schuin vooruit, zo laag als je je onderrug rustig kunt houden.', 'Trek je knieën naar je borst, strek je voeten omhoog en keer rustig via gebogen knieën terug.'],
      [[plank,mix(plank,{arch:1.6})], 'Steun op je onderarmen en tenen. Plaats je ellebogen onder je schouders.', 'Houd je hoofd, romp en benen in één lange lijn. Span je buik licht aan en adem rustig door.'],
      [[plank,mix(plank,{hip:[126,39,0],shoulder:[182,49,0],lk:[86,24,-17],rk:[86,24,17]})], 'Begin in een onderarmplank met gestrekte benen.', 'Schuif je hele lichaam een klein stukje naar voren door over je tenen te rollen. Keer terug zonder door te zakken.'],
      [[plank,mix(plank,{lk:[77,34,-17],lf:[37,31,-17]}),plank,mix(plank,{rk:[77,34,17],rf:[37,31,17]})], 'Begin in een stabiele onderarmplank.', 'Til één gestrekt been een klein stukje op, zet het terug en wissel. Houd je heupen naar de mat gericht.'],
      [[plank,mix(plank,{lk:[81,23,-31],lf:[48,5,-56]}),plank,mix(plank,{rk:[81,23,31],rf:[48,5,56]})], 'Houd je schouders en bekken stabiel in een onderarmplank.', 'Tik met één voet zijwaarts, breng de voet terug onder je heup en wissel.'],
      [[sidePlank,mix(sidePlank,{roll:0.55,shoulder:[168,45,7],le:[149,29,-5],lh:[133,22,22]})], 'Steun zijwaarts op één onderarm en strek je vrije arm naar boven.', 'Draai je ribbenkast naar de mat en reik met je vrije arm onder je romp door. Draai rustig terug en open weer.'],
      [[sidePlank,mix(sidePlank,{hip:[116,19,0]})], 'Start in zijplank met je elleboog onder je schouder.', 'Laat je onderste heup rustig richting mat zakken en til hem terug tot je lichaam weer één lijn vormt.'],
      [[sidePlank,mix(sidePlank,{lk:[83,37,0],lf:[49,44,0]})], 'Start in zijplank met je heup omhoog en je tenen naar voren.', 'Til je bovenste been gestrekt omhoog zonder je bekken te draaien. Laat het rustig terugzakken.'],
      [[mix(sidePlank,{lk:[82,27,22],lf:[49,26,50]}),mix(sidePlank,{lk:[82,27,-22],lf:[49,26,-50]})], 'Houd in zijplank je bovenste been een stukje vrij.', 'Beweeg het gestrekte been rustig naar voren en naar achteren. Houd je borst en heupen boven elkaar.'],
      [[high,mix(high,{le:[197,67,-23],lh:[223,68,-23],rk:[80,40,17],rf:[40,30,17]}),high,mix(high,{re:[197,67,23],rh:[223,68,23],lk:[80,40,-17],lf:[40,30,-17]})], 'Begin in een hoge plank met je voeten iets uit elkaar.', 'Strek één arm vooruit en het tegenovergestelde been naar achteren. Houd je romp stil, zet beide terug en wissel.'],
      [[high,mix(high,{le:[197,66,-23],lh:[222,66,-23]}),high,mix(high,{re:[197,66,23],rh:[222,66,23]}),high,lift,high,mirror(lift)], 'Zet je handen onder je schouders en kom in hoge plank.', 'Til achtereenvolgens je linkerarm, rechterarm, linkerbeen en rechterbeen op. Zet elk lichaamsdeel terug voordat je het volgende optilt.'],
      [[high,mix(high,kneeIn),high,mirror(mix(high,kneeIn))], 'Begin in hoge plank met je handen onder je schouders.', 'Trek één knie richting borst en strek terug. Wissel ritmisch van been zonder je heupen op te gooien.'],
      [[mix(high,{lk:[139,46,-22],lf:[116,5,-22]}),mix(high,{lf:[75,18,-21],rf:[75,18,21],lk:[107,42,-18],rk:[107,42,18]}),mix(high,{rk:[139,46,22],rf:[116,5,22]}),mix(high,{lf:[75,18,-21],rf:[75,18,21],lk:[107,42,-18],rk:[107,42,18]})], 'Begin in hoge plank met één voet dichter onder je romp.', 'Spring licht met beide voeten en wissel hun positie. Land zacht en houd je schouders boven je handen.'],
      [[high,mix(high,{lk:[151,46,-42],lf:[169,5,-48]}),high,mirror(mix(high,{lk:[151,46,-42],lf:[169,5,-48]}))], 'Start in hoge plank met ruimte naast je handen.', 'Stap met één voet buiten je hand aan dezelfde kant. Stap terug naar plank en herhaal aan de andere kant.'],
      [[handsOnBall,mix(handsOnBall,{lk:[149,58,-17],lf:[113,27,-17]}),handsOnBall,mirror(mix(handsOnBall,{lk:[149,58,-17],lf:[113,27,-17]}))], 'Zet beide handen op de medicinebal en strek je benen uit.', 'Beweeg één knie naar voren en weer terug, alsof je fietst. Wissel van been zodra je stabiel staat.'],
      [[feetOnBall,mix(feetOnBall,{hip:[124,77,0],lk:[142,40,-15],rk:[142,40,15],lf:[97,29,-8],rf:[97,29,8],ball:[97,16,0,16]})], 'Start in hoge plank met beide voeten op de medicinebal.', 'Buig beide knieën richting je borst en rol de bal onder je door. Strek je benen uit om terug te keren.'],
      [[handsOnBall,mix(handsOnBall,{lk:[83,50,-35],lf:[49,31,-60]}),handsOnBall,mirror(mix(handsOnBall,{lk:[83,50,-35],lf:[49,31,-60]}))], 'Begin in hoge plank met je handen op de medicinebal.', 'Til één been op en beweeg het zijwaarts. Breng het rustig terug zonder je heupen mee te draaien.'],
      [[high,low], 'Begin in hoge plank met je handen iets breder dan je schouders.', 'Buig je ellebogen schuin naar achteren en laat je borst richting mat zakken. Duw jezelf als één geheel omhoog.'],
      [[high,low,high,rotatedPush,high,low,high,mirror(rotatedPush)], 'Begin in hoge plank en maak een gecontroleerde push-up.', 'Draai bovenaan naar één kant en strek de vrije arm omhoog. Zet de hand terug, druk opnieuw op en wissel van kant.'],
      [[four,mix(four,{lk:[110,40,-54],lf:[73,35,-52]})], 'Kom op handen en knieën met je handen onder je schouders.', 'Til één gebogen knie zijwaarts op en laat hem rustig zakken. Houd je bekken naar de vloer gericht.'],
      [[four,mix(four,{lk:[75,56,-17],lf:[72,99,-17]})], 'Start op handen en knieën met een lange rug.', 'Duw de hiel van één gebogen been omhoog. Stop voordat je onderrug hol trekt en laat de knie rustig terugkeren.'],
      [[mix(four,{arch:-10,hip:[113,59,0],shoulder:[164,53,0],gaze:.16}),four,mix(four,{arch:13,hip:[111,54,0],shoulder:[164,58,0],gaze:-.35})], 'Begin op handen en knieën met je schouders boven je polsen.', 'Kantel je bekken en maak je rug rustig hol. Adem uit, duw de mat weg en maak je hele rug bol.'],
      // Rug
      [[prone,backLift], 'Lig op je buik met je handen los onder je kin en kijk naar de mat.', 'Til je borst een klein stukje op. Houd je bekken op de mat en laat je borst langzaam terugzakken.'],
      [[backLift,mix(backLift,{re:[198,36,39],rh:[218,48,59]}),backLift,mix(backLift,{le:[198,36,-39],lh:[218,48,-59]})], 'Lig op je buik met beide handen onder je kin. Til je borst licht op en kijk naar de mat.', 'Reik met je rechterarm schuin naar voren en omhoog, met je duim omhoog. Breng je hand terug onder je kin en herhaal met links. Wissel steeds van arm en houd je bekken op de mat.'],
      [[pronePaddle,mirror(pronePaddle)], 'Lig op je buik en strek je armen naar voren. Kijk naar de mat.', 'Peddel met je linkerarm en rechterbeen en wissel. Maak kleine bewegingen zonder je hoofd op te tillen.'],
      [[mix(prone,{le:[207,7,-23],re:[207,7,23],lh:[234,7,-23],rh:[234,7,23]}),mix(backLift,reach)], 'Lig op je buik en strek beide armen boven je hoofd.', 'Til je borst en gestrekte armen een beetje op. Houd de positie kort vast, adem door en zak gecontroleerd.'],
      [[mix(prone,{le:[176,6,-49],re:[176,6,49],lh:[176,6,-76],rh:[176,6,76]}),mix(backLift,wide)], 'Lig op je buik en breng je armen op schouderhoogte zijwaarts.', 'Til je borst en armen een klein stukje op in een T-vorm. Houd je nek lang en laat rustig zakken.'],
      [[mix(prone,{le:[149,8,-23],re:[149,8,23],lh:[123,7,-23],rh:[123,7,23]}),mix(backLift,back)], 'Lig op je buik met je armen langs je lichaam.', 'Til je borst en armen licht op en reik met je vingers richting hielen. Kijk naar beneden en adem door.'],
      [[mix(backLift,reach),mix(prone,{...reach,hip:[125,15,0],lk:[82,18,-17],rk:[82,18,17],lf:[43,28,-17],rf:[43,28,17]})], 'Lig op je buik met je armen vooruit en strek je lang uit.', 'Wieg zacht van een kleine borstlift naar een kleine beenlift. Houd de beweging klein en beheerst.'],
      [[mix(backLift,reach),mix(backLift,wide),mix(backLift,back)], 'Lig op je buik met je borst licht omhoog en je armen lang naar voren.', 'Laat beide armen via de zijkant naar je heupen gaan en beweeg ze via dezelfde boog terug. Houd je hoofd in lijn.'],
      // Eenbenige balans
      [[singleStand,hinge], 'Sta op één been met je standknie licht gebogen.', 'Scharnier vanuit je heupen en strek je vrije been naar achteren. Houd je rug lang en beide heupen naar de grond gericht. Kom rechtop.'],
      [[mix(singleStand,{prop:'weights'}),mix(hinge,{le:[177,95,-48],re:[177,95,48],lh:[177,96,-75],rh:[177,96,75],prop:'weights'})], 'Sta stevig op één been met een licht gewicht in elke hand.', 'Kantel voorover vanuit je heupen en strek je armen zijwaarts. Houd kort vast met je vrije been naar achteren en kom rustig terug.'],
      [[mix(hinge,{le:[174,65,-30],re:[173,65,-7],lh:[166,54,-58],rh:[160,51,-35]}),mix(hinge,{le:[173,65,7],re:[174,65,30],lh:[160,51,35],rh:[166,54,58]})], 'Sta op één been, kantel voorover en strek je vrije been naar achteren.', 'Beweeg beide armen rustig van links naar rechts onder je borst. Houd je standvoet en bekken stabiel.'],
      [[standingWeight,weightUp], 'Sta op één been en til de andere knie op tot ongeveer heuphoogte. Houd het gewicht voor je borst.', 'Duw het gewicht recht omhoog zonder je ribben naar voren te duwen. Breng het terug naar je borst.'],
      [[standingWeight,mix(standingWeight,{lh:[141,106,38],rh:[140,108,53]}),weightUp,mix(standingWeight,{lh:[140,108,-53],rh:[141,106,-38]})], 'Sta op één been, til je andere knie op en pak een licht gewicht met twee handen.', 'Leid het gewicht langs één zijde en in een boog boven je hoofd naar de andere zijde. Houd je standbeen stabiel.'],
      [[kneeUp,mix(kneeUp,{lk:[144,91,-57],lf:[146,50,-42]})], 'Sta op één been en til de andere knie op tot ongeveer heuphoogte.', 'Draai je opgetilde knie rustig naar buiten vanuit de heup en breng hem terug naar voren. Blijf rechtop staan.'],
      // Schouders
      [[pull,mix(pull,{le:[136,163,-40],re:[135,166,43],lh:[132,186,-49],rh:[131,189,49]}),mix(pull,{le:[112,138,-42],re:[112,138,42],lh:[91,124,-49],rh:[91,124,49]})], 'Houd een soepel elastiek breed vast met beide handen vóór je lichaam.', 'Breng het elastiek met lange armen over je hoofd en zo ver achter je als comfortabel voelt. Beweeg rustig terug.'],
      [[pull,mix(pull,spread),pull,mix(pull,{le:[153,163,-25],re:[153,163,25],lh:[170,180,-25],rh:[170,180,25]}),mix(pull,{le:[138,163,-47],re:[138,163,47],lh:[135,180,-71],rh:[135,180,71]})], 'Houd het elastiek met twee handen vóór je, eerst op schouderhoogte.', 'Trek het rustig uit elkaar met je armen bijna gestrekt. Laat terugveren onder controle en herhaal met je handen wat hoger.']
    ];
  
    const narration = [
      "Reik om de beurt naar je hielen. Houd je schouders net boven de mat.",
      "Wijs met je knie naar buiten. Steek je andere onderarm door het gat onder die knie.",
      "Leg één enkel op je knie. Breng je andere elleboog er rustig naartoe.",
      "Til één gestrekt been en je romp tegelijk op. Reik naar je voet.",
      "Til je benen en je romp samen op. Reik naar je voeten en zak rustig terug.",
      "Duw je hielen naar het plafond. Rol je bekken op en houd je bovenrug op de mat.",
      "Trek beide knieën naar je borst en strek je benen weer. Houd je armen stil.",
      "Peddel met gestrekte benen. Eén been gaat omhoog terwijl het andere zakt.",
      "Kruis links boven rechts, open je benen en kruis rechts boven links.",
      "Til het gewicht op. Draai naar één kant en tik naast je heup. Wissel.",
      "Handen op de mat. Voeten naar achteren, weer naar voren. Spring en land zacht.",
      "Druk vanuit je hielen. Rol je bekken en rug op en zak langzaam terug.",
      "Houd je bekken recht. Til je vrije been op en laat het rustig zakken.",
      "Strek je vrije been omhoog. Beweeg het opzij en houd je bekken stil.",
      "Steun met je schouders op de bal. Duw je heupen omhoog vanuit je hielen.",
      "Zet je hielen op de bal. Til je heupen op en houd de bal stil.",
      "Strek je benen vooruit. Trek je knieën in en duw je voeten omhoog.",
      "Ellebogen onder je schouders. Houd je lijf lang en adem rustig door.",
      "Rol op je tenen iets naar voren en terug. Houd je romp recht.",
      "Til in de plank één been iets op. Houd je heupen stil en wissel.",
      "Tik één voet opzij en terug. Houd je bekken stil en wissel van kant.",
      "Reik met je vrije arm onder je romp door. Draai terug en open.",
      "Laat je onderste heup rustig zakken. Til weer op tot je lijf recht is.",
      "Til je bovenste been gestrekt op. Houd je heupen boven elkaar.",
      "Houd je bovenste been vrij. Beweeg naar voren en terug zonder mee te draaien.",
      "Strek één arm en je andere been. Zet ze terug en wissel.",
      "Til om de beurt een arm en een been. Zet elk eerst terug.",
      "Trek één knie richting je borst. Strek terug en wissel van been.",
      "Wissel je voeten met een kleine sprong. Land zacht en houd je schouders stil.",
      "Stap naast je hand, stap terug en herhaal aan de andere kant.",
      "Steun op de bal. Trek om de beurt één knie naar voren.",
      "Voeten op de bal. Trek beide knieën in en rol de bal weer terug.",
      "Steun met je handen op de bal. Til één been op en reik opzij.",
      "Buig je ellebogen schuin naar achteren. Laat je borst zakken en duw omhoog.",
      "Druk op. Draai bovenaan open met één arm omhoog. Wissel daarna van kant.",
      "Til één gebogen knie opzij. Houd je bekken naar de mat gericht.",
      "Duw één hiel omhoog met je knie gebogen. Houd je onderrug rustig.",
      "Kantel je bekken en maak je rug hol. Adem uit en maak je rug bol.",
      "Handen onder je kin. Til je borst een beetje op en zak rustig terug.",
      "Reik schuin vooruit en omhoog, duim omhoog. Terug onder je kin. Wissel van arm.",
      "Peddel met één arm en het andere been. Wissel rustig, met je blik omlaag.",
      "Reik met beide armen vooruit. Til je borst licht op en blijf doorademen.",
      "Breng je armen zijwaarts. Til je borst licht op en houd je nek lang.",
      "Til je borst een beetje op. Reik met je handen richting je hielen.",
      "Wieg met kleine bewegingen tussen een borstlift en een beenlift.",
      "Reik naar voren. Haal beide armen via de zijkant naar je heupen en terug.",
      "Kantel vanuit je heupen. Strek je vrije been naar achteren en houd je rug lang.",
      "Kantel op één been voorover. Strek je armen met de gewichten naar opzij.",
      "Kantel voorover op één been. Beweeg je armen rustig van links naar rechts.",
      "Til één knie op. Duw het gewicht recht omhoog en laat het rustig zakken.",
      "Blijf op één been staan. Beweeg het gewicht in een boog over je hoofd.",
      "Til je knie op. Draai die knie rustig naar buiten en weer terug.",
      "Houd het elastiek breed vast. Beweeg het over je hoofd en weer terug.",
      "Trek het elastiek uit elkaar. Laat rustig terugveren en herhaal wat hoger."
    ];
    const duration = 16000;
    // Deze reeksen bevatten de volledige bewegingscyclus, inclusief de wissel van kant.
    const cyclic = new Set([0,1,2,3,7,8,9,10,12,19,20,25,26,27,28,29,30,32,34,39,40,50,53]);
    let dialog, frame = null, deadline, speaking;
    function stop() {
      cancelAnimationFrame(frame);
      clearTimeout(deadline);
      frame = null;
      if (speaking) window.speechSynthesis?.cancel();
      speaking = null;
    }
  
    function close() {
      stop();
      if (dialog?.open) dialog.close();
    }
  
    // De coördinaten bewaren links/rechts en voor/achter voor de bewegingscontrole.
    // Tekenen gebeurt met vlakke vormen en duidelijke voor- en achtergrondlagen.
    const plus = (a,b) => a.map((n,i) => n+b[i]);
    const minus = (a,b) => a.map((n,i) => n-b[i]);
    const scale = (a,f) => a.map(n => n*f);
    const dot = (a,b) => a.reduce((sum,n,i) => sum+n*b[i],0);
    const cross3 = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
    const unit = a => scale(a,1/(Math.hypot(...a)||1));
    const lerp = (a,b,t) => plus(a,scale(minus(b,a),t));
    const joints = ['hip','shoulder','lk','rk','lf','rf','le','re','lh','rh'];

    function bodyFrame(pose) {
      const axis = unit(minus(pose.shoulder,pose.hip));
      const across = unit(minus([0,0,1],scale(axis,axis[2])));
      const turn = (pose.roll||0)*Math.PI/2;
      const side = plus(scale(across,Math.cos(turn)),scale(cross3(axis,across),Math.sin(turn)));
      const front = scale(cross3(axis,side),pose.supine ? -1 : 1);
      return {axis,side,front};
    }

    function clearTorso(pose,exercise) {
      const {axis,side,front} = bodyFrame(pose);
      const length = Math.hypot(...minus(pose.shoulder,pose.hip));
      const result = {...pose};
      const low = 2, high = length-6, radius = 16;
      function route(a,b,direction,minT=0) {
        const d = minus(b,a);
        const along = dot(minus(a,pose.hip),axis);
        const advance = dot(d,axis);
        let start = minT, end = 1;
        if (Math.abs(advance)<.001) {
          if (along<low || along>high) return 0;
        } else {
          const enter=(low-along)/advance, exit=(high-along)/advance;
          start=Math.max(start,Math.min(enter,exit));
          end=Math.min(end,Math.max(enter,exit));
          if (start>end) return 0;
        }
        // Dichtstbijzijnde punt van dit segment bij de rompas, binnen de romp.
        const radial = minus(minus(a,pose.hip),scale(axis,along));
        const travel = minus(d,scale(axis,advance));
        const t = Math.max(start,Math.min(end,-dot(radial,travel)/(dot(travel,travel)||1)));
        const point = lerp(a,b,t);
        const delta = minus(point,pose.hip);
        const transverse = minus(delta,scale(axis,dot(delta,axis)));
        if (dot(transverse,transverse)>=radius*radius) return 0;
        const outward = dot(transverse,direction);
        return Math.max(0,Math.sqrt(Math.max(0,radius*radius-dot(transverse,transverse)+outward*outward))-outward);
      }
      for (const [key,sign] of [['l',-1],['r',1]]) {
        const elbow=key+'e', hand=key+'h';
        const origin=plus(pose.shoulder,scale(side,13*sign));
        const planted=pose[hand][1]<=6 && !pose.supine;
        const acrossBody = [1,2,9,21,48,50].includes(exercise);
        // Kruisbewegingen lopen vóór de borst. Bij een doorgestoken zijplank
        // gaat de vrije hand door de ruimte onder de romp.
        const down = plus([0,-1,0],scale(front,.42));
        const crossDirection = exercise===21 ? unit(minus(down,scale(axis,dot(down,axis)))) : front;
        const direction = acrossBody && !planted ? crossDirection : scale(side,sign);
        let e=pose[elbow], h=pose[hand];
        const upper = route(origin,e,scale(side,sign),.35);
        if (upper) e=plus(e,scale(side,sign*(upper+1)));
        const floor = (p,y) => [p[0],Math.max(y,p[1]),p[2]];
        for (let pass=0;pass<4;pass++) {
          const forearm = route(e,h,direction);
          if (forearm<.05) break;
          e=floor(plus(e,scale(direction,forearm+.2)),5);
          if (!planted) h=floor(plus(h,scale(direction,forearm+.2)),4);
        }
        result[elbow]=floor(e,5);
        result[hand]=floor(h,4);
      }
      return result;
    }

    function draw(canvas, raw, view, exercise) {
      const pose = clearTorso(raw,exercise);
      const ctx = canvas.getContext('2d');
      const {axis,side,front} = bodyFrame(pose);
      const camera = view === 0 ? [0,0,-1] : [.56,0,-.83];
      const horizontal = [-camera[2],0,camera[0]];
      const project = p => [220+dot(minus(p,[139,0,0]),horizontal)*1.28,
        135-(p[1]-pose.stageHeight)*1.12-(view===1?dot(minus(p,[139,0,0]),camera)*.24:0)];
      const body = Object.fromEntries(joints.map(key => [key,plus(pose[key],[0,pose.rise||0,0])]));
      function line(points,color,width) {
        ctx.beginPath();
        points.forEach((p,i)=> i ? ctx.lineTo(...project(p)) : ctx.moveTo(...project(p)));
        ctx.lineWidth=width; ctx.strokeStyle=color; ctx.lineCap=ctx.lineJoin='round'; ctx.stroke();
      }
      function ellipse(center,rx,ry,angle,color) {
        ctx.beginPath();
        ctx.ellipse(...project(center),rx,ry,angle,0,2*Math.PI);
        ctx.fillStyle=color;ctx.fill();
      }
      function limb(a,b,width,end,color) {
        const [x,y]=project(a),[u,v]=project(b);
        const length=Math.hypot(u-x,v-y)||1, nx=(y-v)/length, ny=(u-x)/length;
        ctx.beginPath();
        ctx.moveTo(x+nx*width,y+ny*width);
        ctx.lineTo(u+nx*end,v+ny*end);
        ctx.lineTo(u-nx*end,v-ny*end);
        ctx.lineTo(x-nx*width,y-ny*width);
        ctx.closePath();ctx.fillStyle=color;ctx.fill();
        ellipse(b,end,end,0,color);
      }
      ctx.fillStyle='#f0f5f2';
      ctx.fillRect(0,0,440,280);
      if (view===0) line([[12,0,0],[267,0,0]],'#c4d9d2',6);
      else {
        const mat=[[15,0,-52],[263,0,-52],[263,0,52],[15,0,52]];
        ctx.beginPath();
        mat.forEach((p,i)=>i?ctx.lineTo(...project(p)):ctx.moveTo(...project(p)));
        ctx.closePath();ctx.fillStyle='#c9dcd4';ctx.fill();
      }
      if(pose.ball) {
        const [x,y,z,r]=pose.ball;
        ellipse([x,y,z],r*1.12,r*1.12,0,'#ba744a');
        ellipse([x-3,y+4,z],r*.58,r*.43,-.45,'#d69162');
      }

      const {hip,shoulder} = body;
      const farSign = dot(side,camera)>0 ? -1 : 1;
      const segments=[];
      for(const [key,sign] of [['l',-1],['r',1]]) {
        const root=plus(hip,scale(side,sign*10));
        const collar=plus(shoulder,scale(side,sign*13));
        const knee=body[key+'k'],foot=body[key+'f'],elbow=body[key+'e'],wrist=body[key+'h'];
        const far=sign===farSign;
        const paintLeg=()=> {
          const cloth=far?'#465e70':'#293f52';
          limb(root,knee,8.5,5.1,cloth); limb(knee,foot,5.3,3.8,cloth);
          const grounded=foot[1]<10;
          const toe=plus(foot, grounded && pose.toes && !pose.ball ? [-6,-Math.min(3,foot[1]-1),0] :
            [grounded ? 9 : foot[0]<knee[0] ? -8 : 8,-1,sign*1.5]);
          line([foot,toe],far?'#759489':'#557b6c',7);
          line([plus(foot,[0,-2,0]),plus(toe,[0,-2,0])],'#f4f3e7',2);
        };
        const skin=far?'#af7657':'#ce956e';
        const armLayer=dot(minus(lerp(elbow,wrist,.55),lerp(hip,shoulder,.58)),camera);
        const reachingThrough = exercise===1 && wrist[0] < 120 && wrist[1] > 28;
        const paintArm=()=> {
          const cuff=lerp(collar,elbow,.30);
          limb(collar,cuff,6,5.2,far?'#52786c':'#3e6657');
          limb(cuff,elbow,4.5,3.4,skin); limb(elbow,wrist,4,2.7,reachingThrough ? '#a85435' : skin);
          ellipse(wrist,4,3,0,reachingThrough ? '#a85435' : skin);
        };
        segments.push({layer:far?-1:1,paint:paintLeg},{layer:armLayer,paint:paintArm});
      }
      for(const segment of segments) if(segment.layer<0)segment.paint();
      const waist=plus(lerp(hip,shoulder,.53),[0,pose.arch||0,0]);
      ellipse(hip,10.8,11.5,0,'#293f52');
      limb(hip,waist,10,9.3,'#527c6b');
      limb(waist,shoulder,9.8,13.2,'#527c6b');
      ellipse(shoulder,12,12,0,'#527c6b');
      line([plus(hip,scale(front,5)),plus(waist,scale(front,5)),plus(shoulder,scale(front,5))],'#638d7b',3);
      const neck=plus(shoulder,scale(axis,8));
      const headAxis=unit(plus(axis,scale(front,pose.gaze||0)));
      const head=plus(neck,scale(headAxis,10.2));
      const [hx,hy]=project(head),[nx,ny]=project(neck);
      const angle=Math.atan2(hy-ny,hx-nx);
      line([shoulder,neck], '#bd825e',8);
      ellipse(head,11.7,9,angle,'#ca906b');
      ellipse(plus(plus(head,scale(headAxis,3)),scale(front,-4)),9.5,6.6,angle,'#533d36');
      ellipse(plus(head,scale(front,8)),3.3,2.6,angle,'#c28a66');
      ellipse(plus(head,plus(scale(front,5.8),scale(headAxis,2.5))),1.2,.9,angle,'#503930');
      for(const segment of segments) if(segment.layer>=0)segment.paint();
      if (pose.prop==='weight') ellipse(lerp(body.lh,body.rh,.5),7.5,6,0,'#a35b33');
      if (pose.prop==='weights') for(const hand of [body.lh,body.rh])ellipse(hand,6,5,0,'#a35b33');
      if (pose.prop==='band') line([body.lh,body.rh],'#a35b33',3);
    }

    // Monotone kubische interpolatie: vloeiende overgangen zonder uitschieten voorbij een houding.
    function between(a,b,before,after,t) {
      const delta = b-a;
      function tangent(left,right) {
        return left*right > 0 ? 2*left*right/(left+right) : 0;
      }
      const start = tangent(a-before,delta), end = tangent(delta,after-b);
      return a+t*(start+t*(3*delta-2*start-end+t*(start+end-2*delta)));
    }
    function animatedPose(poses, progression, loop, reduced) {
      const order = loop || poses.length<3 ? poses : [...poses,...poses.slice(1,-1).reverse()];
      const count = order.length;
      const i = Math.floor(progression)%count;
      const t = reduced ? 0 : progression%1;
      const a=order[i], b=order[(i+1)%count], before=order[(i+count-1)%count], after=order[(i+2)%count];
      const blend = (v,w,x,y) => between(v,w,x,y,t);
      const result = {...a};
      for (const key of joints) result[key] = a[key].map((v,j) => blend(v,b[key][j],before[key][j],after[key][j]));
      for (const key of ['roll','arch','rise','gaze']) result[key] = blend(a[key]||0,b[key]||0,before[key]||0,after[key]||0);
      if (a.ball && b.ball) result.ball = a.ball.map((v,j) => blend(v,b.ball[j],before.ball?.[j]??v,after.ball?.[j]??b.ball[j]));
      return result;
    }
  
    function mount(view, workout) {
      close();
      const button = view.querySelector('[data-core-guide]');
      button.onclick = () => show(view, button, workout);
    }
  
    function show(view, opener, workout) {
      if (!dialog || !dialog.isConnected) {
        dialog = document.createElement('dialog');
        dialog.setAttribute('aria-labelledby','core-guide-title');
        const groups = [...new Set(exercises.map(exercise => exercise.group))];
        dialog.innerHTML = `
          <div class="row between" style="position:sticky;top:0;z-index:1;background:#191a1d;padding-bottom:4px">
            <h2 id="core-guide-title">Oefeningenuitleg</h2>
            <button type="button" data-guide-close autofocus>Sluiten</button>
          </div>
          <details data-guide-picker open style="margin-block:12px">
            <summary style="cursor:pointer;font-weight:700">Zoek een oefening</summary>
            <div class="row" style="align-items:end;flex-wrap:wrap;gap:8px;margin-block:8px">
              <div style="flex:2 1 190px;min-width:0">
                <label for="core-guide-search">Naam of trefwoord</label>
                <input id="core-guide-search" type="search" placeholder="Bijv. zijplank of bal" autocomplete="off" style="width:100%">
              </div>
              <div style="flex:1 1 145px;min-width:0">
                <label for="core-guide-group">Groep</label>
                <select id="core-guide-group" style="width:100%">
                  <option value="all">Alle oefeningen</option>
                  <option value="workout">Jouw 8 oefeningen</option>
                  ${groups.map(group => '<option>' + escape(group) + '</option>').join('')}
                </select>
              </div>
            </div>
            <p data-guide-count role="status" style="margin:5px 0"></p>
            <ul data-guide-results aria-label="Oefeningen" style="margin:0;padding:0;list-style:none;max-height:160px;overflow:auto"></ul>
          </details>
          <h3 data-guide-name tabindex="-1" style="margin:12px 0 6px;overflow-wrap:anywhere"></h3>
          <canvas width="440" height="280" style="display:block;width:min(100%,440px);height:auto;margin:8px auto;border-radius:12px" aria-hidden="true"></canvas>
          <div class="row" role="group" aria-label="2D-aanzicht" style="flex-wrap:wrap;gap:6px;margin-block:8px">
            <button type="button" class="small" data-guide-angle="0" aria-pressed="false">Zijkant</button>
            <button type="button" class="small" data-guide-angle="1" aria-pressed="true">Schuin aanzicht</button>
          </div>
          <div class="row" style="flex-wrap:wrap">
            <button type="button" class="primary" data-guide-play>Speel animatie met spraak</button>
            <button type="button" data-guide-step>Volgende houding</button>
          </div>
          <p role="status" data-guide-status></p>
          <ol style="padding-inline-start:24px"><li data-guide-start></li><li data-guide-move></li></ol>`;
        view.append(dialog);
        const panel = dialog;
        const picker = panel.querySelector('[data-guide-picker]');
        const search = panel.querySelector('input');
        const filter = panel.querySelector('select');
        const results = panel.querySelector('[data-guide-results]');
        const heading = panel.querySelector('[data-guide-name]');
        const angles = [...panel.querySelectorAll('[data-guide-angle]')];
        panel.querySelector('[data-guide-close]').onclick = close;
        const play = dialog.querySelector('[data-guide-play]');
        const step = dialog.querySelector('[data-guide-step]');
        const status = dialog.querySelector('[data-guide-status]');
        const canvas = dialog.querySelector('canvas');
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        const speech = window.speechSynthesis;
        speech?.getVoices();
        let exercise = workout[0] ?? 0;
        let poseIndex = 0, stageHeight, displayedPose, angle = 1;
        const label = 'Speel animatie met spraak';
        function display(pose) {
          displayedPose = pose;
          draw(canvas,{...pose,stageHeight},angle,exercise);
        }
        for (const [index,button] of angles.entries()) {
          button.classList.toggle('primary',index===angle);
          button.onclick = () => {
            angle = index;
            for (const item of angles) {
              item.setAttribute('aria-pressed',String(item===button));
              item.classList.toggle('primary',item===button);
            }
            display(displayedPose);
          };
        }
        const noVoice = 'Nederlandse spraak is niet beschikbaar op dit apparaat. Lees de stappen hieronder.';
        function reset() {
          stop();
          play.textContent = label;
          status.textContent = '';
        }
        function selectExercise() {
          reset();
          poseIndex = 0;
          const [poses, setup, movement] = demos[exercise];
          stageHeight = Math.max(105,...poses.map(p => Math.max(p.shoulder[1]+24,p.lh[1],p.rh[1])+(p.rise||0)))/2;
          heading.textContent = exercises[exercise].name;
          dialog.querySelector('[data-guide-start]').textContent = setup;
          dialog.querySelector('[data-guide-move]').textContent = movement;
          step.hidden = poses.length < 2;
          display(poses[0]);
        }
        const normalize = value => value.toLocaleLowerCase('nl').normalize('NFD')
          .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
        const aliases = {10:'burpee',17:'core buikspieren',27:'mountain climber knie',33:'push up pushup',34:'push up pushup rotatie',46:'single leg deadlift balans'};
        const searchIndex = exercises.map(({name,group},i) => normalize(name+' '+group+' '+(aliases[i]||'')));
        function showMatches() {
          const words = normalize(search.value).split(' ').filter(Boolean);
          const choice = filter.value;
          const hits = exercises.map((_,i) => i).filter(i =>
            (choice === 'all' || (choice === 'workout' ? workout.includes(i) : exercises[i].group === choice)) &&
            words.every(word => searchIndex[i].includes(word)));
          panel.querySelector('[data-guide-count]').textContent =
            hits.length ? hits.length + (hits.length === 1 ? ' oefening' : ' oefeningen') : 'Geen oefeningen gevonden.';
          results.innerHTML = hits.map(i =>
            '<li style="margin-bottom:4px"><button type="button" data-guide-result="'+i+'" style="width:100%;text-align:left;overflow-wrap:anywhere"'+
            (i===exercise ? ' aria-current="true"' : '')+'>'+escape(exercises[i].name)+'</button></li>').join('');
          results.scrollTop = 0;
        }
        search.oninput = () => {
          if (filter.value === 'workout') filter.value = 'all';
          showMatches();
        };
        filter.onchange = showMatches;
        results.onclick = event => {
          const result = event.target.closest('[data-guide-result]');
          if (!result) return;
          exercise = Number(result.dataset.guideResult);
          selectExercise();
          showMatches();
          picker.open = false;
          heading.focus({preventScroll:true});
          panel.scrollTop = 0;
        };
        filter.value = workout.length ? 'workout' : 'all';
        showMatches();
        step.onclick = () => {
          reset();
          const [poses] = demos[exercise];
          poseIndex = (poseIndex + 1) % poses.length;
          display(poses[poseIndex]);
          status.textContent = 'Houding ' + (poseIndex + 1) + ' van ' + poses.length;
        };
        play.onclick = () => {
          if (frame !== null) {
            reset();
            status.textContent = 'Animatie gestopt.';
            return;
          }
          const [poses] = demos[exercise];
          display(poses[0]);
          let voiceError = false;
          status.textContent = 'Animatie speelt.';
          if (speech && window.SpeechSynthesisUtterance) {
            const voices = speech.getVoices().filter(item => /^nl(?:[-_]|$)/i.test(item.lang));
            const natural = /natural|natuurlijk|premium|enhanced|neural|online|siri/i;
            const sameRegion = item => /^nl[-_]nl$/i.test(item.lang);
            const voice = voices.find(item => sameRegion(item) && natural.test(item.name))
              || voices.find(item => natural.test(item.name))
              || voices.find(sameRegion) || voices[0];
            if (voice) {
              speaking = new SpeechSynthesisUtterance(narration[exercise]);
              speaking.lang = voice.lang.replace('_','-');
              speaking.voice = voice;
              speaking.rate = 1;
              speaking.onstart = event => {
                if (speaking === event.utterance) status.textContent = 'Animatie en Nederlandse spraak spelen.';
              };
              speaking.onerror = event => {
                if (speaking === event.utterance) {
                  voiceError = true;
                  status.textContent = noVoice;
                }
              };
              speech.speak(speaking);
            } else voiceError = true;
          } else voiceError = true;
          if (voiceError) status.textContent = noVoice;
          play.textContent = 'Stop animatie';
          const start = performance.now();
          deadline = setTimeout(() => {
            reset();
            status.textContent = voiceError ? noVoice : 'Animatie afgelopen.';
          }, duration);
          const forward = cyclic.has(exercise);
          const beat = ({10:760,17:2050,27:560,28:530,34:880,1:1050, 40:590})[exercise] || 1120;
          let lastFrame = -Infinity;
          function tick(now) {
            if (!panel.open || !panel.isConnected) { stop(); return; }
            if (poses.length > 1 && now-lastFrame >= 1000/60-1) {
              lastFrame = now;
              const progression = Math.max(0,now-start-750)/beat;
              display(animatedPose(poses,progression,forward,reduced.matches));
            }
            frame = requestAnimationFrame(tick);
          }
          frame = requestAnimationFrame(tick);
        };
        selectExercise();
        panel.addEventListener('close', () => {
          if (panel.open || !panel.isConnected) return;
          reset();
          if (opener?.isConnected) opener.focus();
        });
      }
      dialog.showModal();
    }
    return {mount, close};
  }

    const exercises = Object.entries(groups).flatMap(([group, names]) => names.map(name => ({group, name, requiresEquipment: /gewicht|medicinebal|elastiek/i.test(name)})));
    const count = 8;let activeMs=40000,cycleMs=60000;

    function shuffled(pool) {
      const ids = [...pool];
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      return ids;
    }

    window.createStrideCore = function({escape: esc, currentKey}) {
      const guide = createCoreGuide(exercises, esc);
      let selected = [], remaining = [], storageKey, allowEquipment = true;
      let history=[],rounds=1,recorded=false
      const logHtml=()=>history.map(x=>`<p>${esc(new Date(x.date).toLocaleString('nl-NL'))} · ${esc(x.minutes)} min</p><small>${esc(x.names.join(' · '))}</small>`).join('')||'Voltooi de timer om een training op te slaan.'
      let elapsed = 0, startedAt = null, interval = null;

      function eligible(index) {
        return Number.isInteger(index) && index >= 0 && index < exercises.length &&
          (allowEquipment || !exercises[index].requiresEquipment);
      }

      function save() {
        try { localStorage.setItem(storageKey, JSON.stringify({selected, remaining, allowEquipment,activeMs,cycleMs,rounds,history})); } catch {}
      }

      function balanced(selection) {
        const groups = exercises.filter((_,i) => eligible(i)).map(exercise => exercise.group);
        return selection.length === count && new Set(selection).size === count && selection.every(eligible) && [...new Set(groups)].every(group => {
          const total = selection.filter(i => exercises[i].group === group).length;
          return total >= 1 && total <= 2;
        });
      }

      function draw(keep = []) {
        const pools = new Map();
        exercises.forEach(({group},i) => {
          if (!eligible(i)) return;
          if (!pools.has(group)) pools.set(group, []);
          pools.get(group).push(i);
        });

        // Give every group a place before filling the three remaining places.
        const groups = shuffled([...pools.keys()]);
        const picks = new Set(keep);
        remaining = remaining.filter(i => !picks.has(i));
        selected = [];

        function take(group) {
          const pool = pools.get(group);
          const kept = keep.find(i => pool.includes(i) && !selected.includes(i));
          if (kept !== undefined) return kept;
          let next = remaining.findIndex(i => pool.includes(i));
          if (next === -1) {
            next = remaining.length;
            remaining.push(...shuffled(pool.filter(i => !selected.includes(i))));
          }
          return remaining.splice(next,1)[0];
        }

        for (const group of groups) selected.push(take(group));
        const doubles = groups.filter(group => pools.get(group).length >= 2);
        // Repair a saved workout with as few replacements as possible.
        const keptGroups = new Set(keep.filter(i => !selected.includes(i)).map(i => exercises[i].group));
        const secondRound = [...doubles.filter(group => keptGroups.has(group)), ...doubles.filter(group => !keptGroups.has(group))];
        for (const group of secondRound.slice(0,count-selected.length)) selected.push(take(group));
        selected = keep.length
          ? [...keep.filter(i => selected.includes(i)), ...selected.filter(i => !picks.has(i))]
          : shuffled(selected);
        remaining = [...remaining, ...keep.filter(i => !selected.includes(i))];
        save();
      }

      function pause() {
        if (startedAt !== null) elapsed = Math.min(count * rounds * cycleMs, elapsed + Date.now() - startedAt);
        if (interval !== null) clearInterval(interval);
        startedAt = interval = null;
      }

      function load() {
        const prefix = currentKey();
        const key = prefix + '-core-v3';
        if (key === storageKey) return;
        storageKey = key;
        pause();history=[];activeMs=40000;cycleMs=60000;rounds=1;recorded=false;
        elapsed = 0;
        selected = [];
        remaining = [];
        allowEquipment = true;
        try {
          const current = localStorage.getItem(key);
          const previous = localStorage.getItem(prefix + '-core-v2');
          const saved = JSON.parse(current ?? previous ?? localStorage.getItem(prefix + '-core-v1'));
          allowEquipment = saved?.allowEquipment !== false;
          if([20000,30000,40000,45000,60000].includes(saved?.activeMs)&&[10000,15000,20000,30000,60000].includes(saved.cycleMs-saved.activeMs)){activeMs=saved.activeMs;cycleMs=saved.cycleMs}
          if([1,2,3,4].includes(saved?.rounds))rounds=saved.rounds
          if(Array.isArray(saved?.history))history=saved.history.filter(x=>Array.isArray(x?.names))
          // v1: combineer beide armoefeningen; v2: verwijder overhead squat (53).
          const migrate = id => {
            if (current) return id;
            const old = previous || id < 40 ? id : id - 1;
            return old === 53 ? -1 : old > 53 ? old - 1 : old;
          };
          const normalize = ids => Array.isArray(ids)
            ? [...new Set(ids.filter(Number.isInteger).map(migrate).filter(eligible))]
            : [];
          selected = normalize(saved?.selected).slice(0,count);
          remaining = normalize(saved?.remaining).filter(i => !selected.includes(i));
          if (balanced(selected) && !current) save();
        } catch {}
        if (!balanced(selected)) draw(selected);
      }

      function update() {
        const panel = document.querySelector('#stride-core');
        if (!panel) { pause(); return; }
        const maximum = count * rounds * cycleMs;
        if(!elapsed&&startedAt===null)recorded=false
        const time = Math.min(maximum, elapsed + (startedAt === null ? 0 : Date.now() - startedAt));
        const finished = time === maximum;
        if (finished){
          pause()
          if(!recorded){
            recorded=true
            history.unshift({date:new Date().toISOString(),minutes:+(maximum/60000).toFixed(1),names:selected.map(i=>exercises[i].name)})
            history=history.slice(0,100);save();panel.querySelector('#history23').innerHTML=logHtml()
          }
        }
        const index = finished?count-1:Math.floor(time/cycleMs)%count;
        panel.querySelector('#round23').textContent='Ronde '+Math.min(rounds,1+Math.floor(time/(count*cycleMs)))+' / '+rounds+' · '+(maximum/60000).toLocaleString('nl-NL',{maximumFractionDigits:1})+' min'
        panel.querySelector('#timer23').disabled=startedAt!==null
        const offset = time % cycleMs;
        const active = offset < activeMs;
        const seconds = finished ? 0 : Math.ceil(((active ? activeMs : cycleMs) - offset) / 1000);
        const phase = finished ? 'Klaar' : time === 0 && startedAt === null ? 'Klaar om te starten' : active ? 'Actief' : 'Rust';
        const label = finished ? phase : `${phase} · ${index + 1} van ${count}`;
        const phaseLabel = panel.querySelector('[data-core-phase]');
        if (phaseLabel.textContent !== label) {
          phaseLabel.textContent = label;
          panel.querySelectorAll('.splits i').forEach((el,i)=>el.className=finished||i<index?'ran':i===index?'running':'');
          panel.querySelector('[data-core-current]').textContent = finished ? 'Alle oefeningen afgerond' :
            active ? exercises[selected[index]].name :
            time<maximum-cycleMs+activeMs || index<count-1 ? 'Hierna: ' + exercises[selected[(index + 1)%count]].name : 'Laatste rustpauze';
        }
        panel.querySelector('[data-core-time]').textContent = String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
        panel.querySelector('[data-core-timer]').dataset.phase = finished ? 'done' : active ? 'active' : 'rest';
        panel.querySelector('[data-core-toggle]').textContent = startedAt !== null ? 'Pauzeren' :
          finished ? 'Opnieuw starten' : elapsed ? 'Verdergaan' : 'Start timer';
        panel.querySelector('[data-core-draw]').disabled = startedAt !== null;
        panel.querySelector('[data-core-equipment]').disabled = startedAt !== null;
        panel.querySelectorAll('[data-core-exercise]').forEach((item, i) => {
          if (!finished && i === index) item.setAttribute('aria-current', 'step');
          else item.removeAttribute('aria-current');
        });
      }

      function render(view) {
        load();
        view.innerHTML = `<div id="stride-core">
          <div class="row between"><h1>Core</h1><button type="button" class="small" data-core-guide aria-haspopup="dialog">Oefeningenuitleg</button></div>
          <details class="card"><summary>Zo werkt de coretraining</summary><p>Elke ronde bevat acht oefeningen uit vijf spiergroepen. Standaard werk je 40 seconden en rust 20 seconden. Kies zonder materiaal voor een ronde zonder elastiek of gewicht. Via Oefeningenuitleg kun je een beweging vooraf bekijken.</p></details><div class="card core-timer" data-core-timer>
            <small id="round23"></small><div data-core-phase role="status"></div><div class="splits" aria-hidden="true">${selected.map(()=>`<i></i>`).join("")}</div>
            <div class="core-time" data-core-time role="timer" aria-label="Resterende tijd"></div>
            <p data-core-current></p>
            <div class="row"><button class="primary" data-core-toggle>Start timer</button><button data-core-reset>Reset timer</button></div>
          </div>
          <div class="card">
            <details><summary>Timer instellen</summary><fieldset id="timer23" class="row">${[['Werk',[20,30,40,45,60],activeMs/1000],['Rust',[10,15,20,30,60],(cycleMs-activeMs)/1000],['Rondes',[1,2,3,4],rounds]].map(([label,choices,value])=>`<label>${label}<select>${choices.map(n=>`<option value="${n}" ${n===value?'selected':''}>${n}${label==='Rondes'?'':' sec'}</option>`).join('')}</select></label>`).join('')}</fieldset><small>Wijzigen zet de timer terug naar het begin.</small></details>
            <details><summary>Corelogboek op dit apparaat</summary><div id="history23">${logHtml()}</div></details>
            <div class="row between"><h2>Jouw 8 oefeningen</h2><button data-core-draw>Nieuwe oefeningen</button></div>
            <div class="row" style="align-items:center;gap:12px;flex-wrap:wrap;margin-block:8px">
              <button type="button" class="small" role="switch" aria-checked="${allowEquipment}" aria-describedby="core-equipment-mode" data-core-equipment style="display:inline-flex;align-items:center;gap:8px">
                <span aria-hidden="true" style="display:inline-flex;flex:none;width:32px;height:18px;border-radius:20px;align-items:center;background:${allowEquipment ? '#207457' : '#687588'};padding:2px;box-sizing:border-box;justify-content:${allowEquipment ? 'flex-end' : 'flex-start'}">
                  <span style="display:block;width:14px;height:14px;border-radius:50%;background:#191a1d"></span>
                </span>
                Attributen toestaan
              </button>
              <small id="core-equipment-mode">${allowEquipment ? 'Lichaamsgewicht en attributen' : 'Alleen lichaamsgewicht'}</small>
            </div>
            <p>Eén of twee oefeningen per beschikbare groep. Kies Uitleg om de beweging te bekijken.</p>
            <ol class="core-list">${selected.map(i => `<li data-core-exercise><strong>${esc(exercises[i].name)}</strong><small>${esc(exercises[i].group)}</small><button class="small" data-explain23="${i}">Uitleg</button></li>`).join('')}</ol>
          </div>
        </div>`;
        guide.mount(view, selected);
        view.querySelector('#timer23').onchange=e=>{
          const [a,r,n]=[...e.currentTarget.querySelectorAll('select')].map(x=>Number(x.value))
          activeMs=a*1000;cycleMs=(a+r)*1000;rounds=n;elapsed=0;save();update()
        }
        for(const b of view.querySelectorAll('[data-explain23]'))b.onclick=()=>{
          pause();update();view.querySelector('[data-core-guide]').click()
          document.querySelector('[data-guide-result="'+b.dataset.explain23+'"]')?.click()
        }
        view.querySelector('[data-core-equipment]').onclick = () => {
          allowEquipment = !allowEquipment;
          remaining = [];
          elapsed = 0;
          draw();
          render(view);
          view.querySelector('[data-core-equipment]').focus();
        };
        view.querySelector('[data-core-toggle]').onclick = () => {
          if (startedAt !== null) pause();
          else {
            if (elapsed >= count * rounds * cycleMs){elapsed=0;recorded=false}
            startedAt = Date.now();
            interval = setInterval(update, 100);
          }
          update();
        };
        view.querySelector('[data-core-reset]').onclick = () => { pause(); elapsed = 0; update(); };
        view.querySelector('[data-core-draw]').onclick = () => { draw(); elapsed = 0; render(view); };
        update();
      }

      return {render, leave() { guide.close(); pause(); }};
    };
  })({
  "Buik": [
    "Zijwaartse buikspieren: beweeg je armen langs je lichaam",
    "Zijwaartse buikspieren: leg één voet op je knie en duw je arm door de opening",
    "Zijwaartse buikspieren: leg één voet op je knie en breng je elleboog naar je knie",
    "Eenbenige knipmessen",
    "Volledige knipmessen",
    "Ruglig met benen omhoog: duw je heupen omhoog en houd je rug op de grond",
    "Zit op je stuitje en roei met beide benen",
    "Zit op je stuitje en peddel met gestrekte benen",
    "Zit op je stuitje en kruis je gestrekte benen",
    "Zit op je stuitje: breng een gewicht omhoog en tik links en rechts aan"
  ],
  "Hele lichaam": [
    "Burpees",
    "Tweebenige brug: rol wervel voor wervel op",
    "Eenbenige brug: breng het vrije been gecontroleerd omhoog",
    "Eenbenige brug: breng het vrije been omhoog en beweeg zijwaarts",
    "Brug met je schouders op de medicinebal",
    "Brug met je voeten op de medicinebal",
    "Ruglig: strek je benen vooruit, trek ze naar je borst en duw ze recht omhoog",
    "Plank",
    "Plank: wip naar voren",
    "Plank: til afwisselend een been op",
    "Plank: beweeg je benen zijwaarts",
    "Zijplank: draai je arm onder je lichaam door en strek hem omhoog",
    "Zijplank: laat je heup zakken en til hem weer op",
    "Zijplank: til je bovenste been op en laat het zakken",
    "Zijplank: houd je bovenste been vrij en beweeg het voor- en achterwaarts",
    "Supermans in voorligsteun",
    "Voorligsteun: til één voor één je armen en benen op",
    "Mountain climbers",
    "Split jumps in voorligsteun",
    "Voorligsteun: plaats je voet afwisselend naast je hand",
    "Voorligsteun op een medicinebal: peddel met één been en wissel",
    "Voorligsteun: trek de medicinebal met beide voeten naar je borst",
    "Voorligsteun op een medicinebal: til één been op en beweeg het zijwaarts",
    "Opdrukken",
    "Opdrukken met afwisselende armrotatie",
    "Hondenzit: beweeg één been zijwaarts",
    "Hondenzit: duw één gebogen been omhoog",
    "Hondenzit: maak je rug afwisselend hol en bol"
  ],
  "Rug": [
    "Buiklig: handen onder je kin, duw je borst omhoog",
    "Buiklig: breng afwisselend je rechter- en linkerarm schuin omhoog",
    "Buiklig: peddel",
    "Buiklig: houd je armen gestrekt naar voren",
    "Buiklig: houd je armen gestrekt opzij",
    "Buiklig: houd je armen gestrekt naar achteren",
    "Buiklig: wieg",
    "Buiklig: beweeg je armen langs je lichaam omlaag"
  ],
  "Eenbenige balans": [
    "Eenbenige deadlift",
    "Sta op één been, buig voorover en houd je armen zijwaarts met gewicht",
    "Sta op één been, buig voorover en beweeg beide armen van links naar rechts",
    "Step-uphouding op de grond: breng het gewicht boven je hoofd en weer terug",
    "Step-uphouding: beweeg het gewicht langs, om en boven je lichaam",
    "Sta op één been en draai je opgetilde knie naar buiten en naar binnen"
  ],
  "Schouders": [
    "Draai het elastiek om je lichaam",
    "Trek het elastiek uit elkaar in verschillende houdingen"
  ]
});
