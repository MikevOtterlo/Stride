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
    const bend = pose([130,13,0],[183,12,0],[101,55],[69,4],[153,5],[122,5]);
    const curl = {...bend, shoulder:[176,36,0], le:[148,24,-23], re:[148,24,23], lh:[118,15,-23], rh:[118,15,23]};
    const flat = pose([132,11,0],[187,12,0],[90,8],[49,5],[209,10],[237,8]);
    const legsUp = {...flat, lk:[132,53,-17], rk:[132,53,17], lf:[132,94,-17], rf:[132,94,17], le:bend.le, re:bend.re, lh:bend.lh, rh:bend.rh};
    const seated = pose([127,10,0],[148,62,0],[87,27],[46,38],[122,48],[94,51]);
    const bridge = {...bend, hip:[127,48,0]};
    const stand = pose([135,91,0],[135,145,0],[135,47],[135,4],[135,117],[135,91]);
    const squat = pose([112,52,0],[144,98,0],[156,42],[131,4],[160,52],[165,4]);
    const high = pose([119,53,0],[174,65,0],[77,31],[37,5],[174,35],[176,4]);
    const low = {...high, hip:[119,28,0], shoulder:[174,35,0], le:[150,33,-29], re:[150,33,29]};
    const plank = {...high, hip:[116,38,0], shoulder:[171,47,0], lk:[77,23,-17], rk:[77,23,17], le:[170,5,-23], re:[170,5,23], lh:[199,5,-23], rh:[199,5,23]};
    const sidePlank = {...plank, roll:1, lk:[77,19,0], rk:[77,12,0], lf:[37,11,0], rf:[39,5,0], re:[170,5,0], rh:[199,5,0], le:[170,76,0], lh:[170,103,0]};
    const four = pose([111,59,0],[165,57,0],[110,7],[72,4],[166,30],[166,4]);
    const prone = pose([124,10,0],[177,18,0],[81,7],[41,5],[169,6],[201,9]);
    const backLift = {...prone, shoulder:[174,32,0], le:[170,17,-29], re:[170,17,29], lh:[196,25,-8], rh:[196,25,8]};
    const singleStand = {...stand, lk:[134,48,-17], lf:[130,10,-17]};
    const hinge = {...stand, hip:[126,91,0], shoulder:[177,96,0], lk:[87,92,-17], lf:[46,90,-17], le:[179,66,-23], re:[179,66,23], lh:[182,41,-23], rh:[182,41,23]};
    const kneeUp = {...stand, lk:[174,92,-17], lf:[170,51,-17], le:[147,116,-23], re:[147,116,23], lh:[167,117,-23], rh:[167,117,23]};
    const overhead = {le:[133,168,-24], re:[133,168,24], lh:[132,193,-25], rh:[132,193,25]};
    const mirror = p => {
      const flip = ([x,y,z]) => [x,y,-z];
      const result = {...p, hip:flip(p.hip), shoulder:flip(p.shoulder)};
      for (const joint of ['k','f','e','h']) {
        result['l'+joint] = flip(p['r'+joint]);
        result['r'+joint] = flip(p['l'+joint]);
      }
      return result;
    };
    const mix = (base, changes) => ({...base,...changes});
    const cross = {...bend, lk:[99,58,39], lf:[98,54,9]};
    const kneeIn = {lk:[151,45,-17], lf:[111,18,-17]};
    const spread = {le:[140,143,-48], re:[140,143,48], lh:[140,143,-76], rh:[140,143,76]};
    const reach = {le:[205,32,-23], re:[205,32,23], lh:[232,33,-23], rh:[232,33,23]};
    const wide = {le:[176,29,-48], re:[176,29,48], lh:[176,29,-76], rh:[176,29,76]};
    const back = {le:[149,24,-23], re:[149,24,23], lh:[122,22,-23], rh:[122,22,23]};
    const ballFeet = [37,12,0,12];
    const ballHands = [176,12,0,12];
    const medicineBridge = {...bridge, lk:[87,28,-15], rk:[87,28,15], lf:[47,23,-15], rf:[47,23,15], ball:[48,12,0,12]};
    const shoulderBridge = {...bridge, shoulder:[183,31,0], le:[176,44,-30], re:[176,44,30], lh:[150,48,-10], rh:[150,48,10], ball:[183,16,0,16]};
    const handsOnBall = {...high, shoulder:[174,82,0], hip:[119,65,0], le:[174,53,-19], re:[174,53,19], lh:[175,22,-11], rh:[175,22,11], ball:ballHands};
    const feetOnBall = {...high, hip:[119,66,0], lk:[78,44,-15], rk:[78,44,15], lf:[37,23,-12], rf:[37,23,12], ball:ballFeet};
    const lift = {...high, lf:[38,29,-17], lk:[80,44,-17]};
    const rotatedPush = {...high, roll:0.72, le:[173,102,-10], lh:[173,130,-10]};
    const pull = {...stand, le:[158,143,-21], re:[158,143,21], lh:[179,143,-23], rh:[179,143,23], prop:'band'};
    const twist = {...seated, shoulder:[149,60,10], le:[123,41,7], re:[133,33,34], lh:[109,26,34], rh:[118,26,47]};
    const row = {...seated, le:[163,38,-23], re:[163,38,23], lh:[137,42,-23], rh:[137,42,23]};
    const paddle = {...seated, le:[128,43,-35], lh:[103,30,-44], re:[133,63,29], rh:[106,66,13]};
    const pronePaddle = {...backLift, le:[203,37,-25], lh:[230,39,-25], re:[204,21,25], rh:[232,19,25], rk:[83,16,17], rf:[43,24,17]};
    const jump = {...mix(stand, overhead), rise:15};
    const standingWeight = {...kneeUp, prop:'weight'};
    const weightUp = {...standingWeight, ...overhead};
  
    // De volgorde binnen elke groep volgt de oefeningenlijst en de opgeslagen trainingsselecties.
    const demos = [
      // Buik
      [[curl, mix(curl,{shoulder:[174,32,-9],lh:[104,13,-30]}), curl, mix(curl,{shoulder:[174,32,9],rh:[104,13,30]})], 'Lig op je rug met je voeten op de mat. Til je schouderbladen licht op.', 'Reik met één hand langs je zij naar je hiel. Kom terug naar het midden en wissel van kant.'],
      [[cross, mix(cross,{shoulder:[175,34,3], re:[145,28,15],rh:[109,46,16]})], 'Lig op je rug en leg je linkerenkel op je rechterbovenbeen, net boven de knie.', 'Krul je schouders op en reik met je rechterhand door de opening tussen je benen. Zak rustig en wissel van kant.'],
      [[cross, mix(cross,{shoulder:[171,38,12],re:[133,47,30],rh:[186,51,13]})], 'Lig op je rug en leg je linkerenkel op je rechterbovenbeen. Plaats je rechterhand los achter je oor.', 'Breng je rechterelleboog schuin naar je linkerknie. Laat je schouders zakken zonder aan je nek te trekken en wissel daarna van kant.'],
      [[flat, mix(curl,{shoulder:[159,54,0],lk:[100,49,-17],lf:[77,76,-17],rk:flat.rk,rf:flat.rf,lh:[88,71,-17],rh:[96,67,17]}), flat, mirror(mix(curl,{shoulder:[159,54,0],lk:[100,49,-17],lf:[77,76,-17],rk:flat.rk,rf:flat.rf,lh:[88,71,-17],rh:[96,67,17]}))], 'Begin languit op je rug met je armen boven je hoofd.', 'Til één gestrekt been en je romp tegelijk op. Reik naar je voet. Laat je romp en been langzaam zakken en wissel.'],
      [[flat, mix(seated,{shoulder:[143,55,0],lk:[100,51,-17],rk:[100,51,17],lf:[76,85,-17],rf:[76,85,17],le:[120,67,-23],re:[120,67,23],lh:[88,81,-17],rh:[88,81,17]})], 'Begin languit op je rug met gestrekte armen en benen.', 'Til beide benen en je romp tegelijk op en reik naar je voeten. Laat alles gecontroleerd zakken. Buig je knieën licht als dat helpt.'],
      [[legsUp, mix(legsUp,{hip:[137,23,0],lk:[136,64,-17],rk:[136,64,17],lf:[136,105,-17],rf:[136,105,17]})], 'Lig op je rug met je benen recht omhoog en je armen op de mat.', 'Rol je bekken iets op, met je hielen recht naar het plafond en je bovenrug op de mat. Laat je bekken langzaam terugzakken.'],
      [[seated,row], 'Balanceer op je zitbotten met je benen gestrekt en je romp iets achterover.', 'Reik met beide handen vooruit. Trek je ellebogen langs je ribben naar achteren en reik opnieuw vooruit.'],
      [[paddle,mirror(paddle)], 'Zit in balans met je benen lang en je borst omhoog.', 'Peddel afwisselend links en rechts. Laat één hand langs de buitenkant zakken terwijl de andere omhoog en naar voren gaat.'],
      [[seated,twist,seated,mirror(twist)], 'Balanceer op je zitbotten met gestrekte benen en houd je voeten stil.', 'Reik met je ene hand kruislings langs de andere knie. Draai mee vanuit je ribbenkast, kom terug en wissel.'],
      [[mix(twist,{prop:'weight'}),mix(seated,{le:[142,81,-17],re:[142,81,17],lh:[138,103,-10],rh:[138,103,10],prop:'weight'}), mix(mirror(twist),{prop:'weight'}),mix(seated,{le:[142,81,-17],re:[142,81,17],lh:[138,103,-10],rh:[138,103,10],prop:'weight'})], 'Zit met licht gebogen knieën en houd een licht gewicht met twee handen vast.', 'Breng het gewicht omhoog, draai naar één kant en tik naast je heup. Breng het omhoog en wissel van kant.'],
      // Hele lichaam
      [[stand,squat,high,squat,jump,squat,stand], 'Buig door knieën en heupen en zet je handen op de mat.', 'Ga met je voeten terug naar hoge plank. Breng ze terug onder je, spring omhoog en land zacht met gebogen knieën.'],
      [[bend, mix(bend,{hip:[130,30,0]}),bridge], 'Lig met gebogen knieën en beide voeten stevig op de mat.', 'Kantel je bekken en rol rustig op tot je schouders, heupen en knieën ongeveer op één lijn liggen. Rol langzaam terug.'],
      [[bridge,mix(bridge,{lk:[107,74,-17],lf:[90,108,-17]})], 'Duw je heupen op vanuit ruglig en houd één voet op de mat.', 'Strek het vrije been gecontroleerd omhoog. Laat het terugzakken zonder dat je bekken draait. Wissel van been.'],
      [[bridge,mix(bridge,{lk:[107,74,-17],lf:[90,108,-17]}),mix(bridge,{lk:[110,69,-41],lf:[98,96,-67]})], 'Kom in een eenbenige brug met je heupen op gelijke hoogte.', 'Strek het vrije been omhoog, beweeg het opzij en haal het terug naar het midden. Houd je bekken stil.'],
      [[mix(shoulderBridge,{hip:[131,29,0]}),shoulderBridge], 'Steun met je bovenrug en schouders op een stabiele medicinebal. Zet je voeten plat neer.', 'Duw vanuit je hielen je heupen omhoog tot je romp ongeveer horizontaal is. Laat ze langzaam zakken.'],
      [[mix(medicineBridge,{hip:[128,13,0]}),medicineBridge], 'Lig op je rug met je schouders op de grond en je hielen op de medicinebal.', 'Duw de bal met je hielen omlaag en til je heupen. Houd de bal stil en laat je heupen rustig zakken.'],
      [[mix(legsUp,{lk:[92,25,-17],rk:[92,25,17],lf:[48,31,-17],rf:[48,31,17]}), mix(legsUp,{lk:[155,49,-17],rk:[155,49,17],lf:[110,40,-17],rf:[110,40,17]}), legsUp], 'Lig op je rug en strek je benen schuin vooruit, zo laag als je je onderrug rustig kunt houden.', 'Trek je knieën naar je borst, strek je voeten omhoog en keer rustig via gebogen knieën terug.'],
      [[plank], 'Steun op je onderarmen en tenen. Plaats je ellebogen onder je schouders.', 'Houd je hoofd, romp en benen in één lange lijn. Span je buik licht aan en adem rustig door.'],
      [[plank,mix(plank,{hip:[126,39,0],shoulder:[182,49,0],lk:[86,24,-17],rk:[86,24,17]})], 'Begin in een onderarmplank met gestrekte benen.', 'Schuif je hele lichaam een klein stukje naar voren door over je tenen te rollen. Keer terug zonder door te zakken.'],
      [[plank,mix(plank,{lk:[77,34,-17],lf:[37,31,-17]}),plank,mix(plank,{rk:[77,34,17],rf:[37,31,17]})], 'Begin in een stabiele onderarmplank.', 'Til één gestrekt been een klein stukje op, zet het terug en wissel. Houd je heupen naar de mat gericht.'],
      [[plank,mix(plank,{lk:[81,23,-31],lf:[48,5,-56]}),plank,mix(plank,{rk:[81,23,31],rf:[48,5,56]})], 'Houd je schouders en bekken stabiel in een onderarmplank.', 'Tik met één voet zijwaarts, breng de voet terug onder je heup en wissel.'],
      [[sidePlank,mix(sidePlank,{roll:0.55,shoulder:[168,45,7],le:[143,31,5],lh:[134,24,25]})], 'Steun zijwaarts op één onderarm en strek je vrije arm naar boven.', 'Draai je ribbenkast naar de mat en reik met je vrije arm onder je romp door. Draai rustig terug en open weer.'],
      [[sidePlank,mix(sidePlank,{hip:[116,19,0]})], 'Start in zijplank met je elleboog onder je schouder.', 'Laat je onderste heup rustig richting mat zakken en til hem terug tot je lichaam weer één lijn vormt.'],
      [[sidePlank,mix(sidePlank,{lk:[83,37,0],lf:[49,44,0]})], 'Start in zijplank met je heup omhoog en je tenen naar voren.', 'Til je bovenste been gestrekt omhoog zonder je bekken te draaien. Laat het rustig terugzakken.'],
      [[mix(sidePlank,{lk:[82,27,22],lf:[49,26,50]}),mix(sidePlank,{lk:[82,27,-22],lf:[49,26,-50]})], 'Houd in zijplank je bovenste been een stukje vrij.', 'Beweeg het gestrekte been rustig naar voren en naar achteren. Houd je borst en heupen boven elkaar.'],
      [[high,mix(high,{le:[197,67,-23],lh:[223,68,-23],rk:[80,40,17],rf:[40,30,17]}),high,mix(high,{re:[197,67,23],rh:[223,68,23],lk:[80,40,-17],lf:[40,30,-17]})], 'Begin in een hoge plank met je voeten iets uit elkaar.', 'Strek één arm vooruit en het tegenovergestelde been naar achteren. Houd je romp stil, zet beide terug en wissel.'],
      [[high,mix(high,{le:[197,66,-23],lh:[222,66,-23]}),high,mix(high,{re:[197,66,23],rh:[222,66,23]}),high,lift,high,mirror(lift)], 'Zet je handen onder je schouders en kom in hoge plank.', 'Til achtereenvolgens je linkerarm, rechterarm, linkerbeen en rechterbeen op. Zet elk lichaamsdeel terug voordat je het volgende optilt.'],
      [[high,mix(high,kneeIn),high,mirror(mix(high,kneeIn))], 'Begin in hoge plank met je handen onder je schouders.', 'Trek één knie richting borst en strek terug. Wissel ritmisch van been zonder je heupen op te gooien.'],
      [[mix(high,{lk:[139,46,-22],lf:[116,5,-22]}),mix(high,{lf:[66,15,-21],rf:[66,15,21],lk:[101,37,-18],rk:[101,37,18]}),mix(high,{rk:[139,46,22],rf:[116,5,22]})], 'Begin in hoge plank met één voet dichter onder je romp.', 'Spring licht met beide voeten en wissel hun positie. Land zacht en houd je schouders boven je handen.'],
      [[high,mix(high,{lk:[151,46,-42],lf:[169,5,-48]}),high,mirror(mix(high,{lk:[151,46,-42],lf:[169,5,-48]}))], 'Start in hoge plank met ruimte naast je handen.', 'Stap met één voet buiten je hand aan dezelfde kant. Stap terug naar plank en herhaal aan de andere kant.'],
      [[handsOnBall,mix(handsOnBall,{lk:[149,58,-17],lf:[113,27,-17]}),handsOnBall,mirror(mix(handsOnBall,{lk:[149,58,-17],lf:[113,27,-17]}))], 'Zet beide handen op de medicinebal en strek je benen uit.', 'Beweeg één knie naar voren en weer terug, alsof je fietst. Wissel van been zodra je stabiel staat.'],
      [[feetOnBall,mix(feetOnBall,{hip:[124,77,0],lk:[142,40,-15],rk:[142,40,15],lf:[97,23,-12],rf:[97,23,12],ball:[97,12,0,12]})], 'Start in hoge plank met beide voeten op de medicinebal.', 'Buig beide knieën richting je borst en rol de bal onder je door. Strek je benen uit om terug te keren.'],
      [[handsOnBall,mix(handsOnBall,{lk:[83,50,-35],lf:[49,31,-60]}),handsOnBall,mirror(mix(handsOnBall,{lk:[83,50,-35],lf:[49,31,-60]}))], 'Begin in hoge plank met je handen op de medicinebal.', 'Til één been op en beweeg het zijwaarts. Breng het rustig terug zonder je heupen mee te draaien.'],
      [[high,low], 'Begin in hoge plank met je handen iets breder dan je schouders.', 'Buig je ellebogen schuin naar achteren en laat je borst richting mat zakken. Duw jezelf als één geheel omhoog.'],
      [[high,low,high,rotatedPush,high,low,high,mirror(mix(rotatedPush,{roll:-0.72}))], 'Begin in hoge plank en maak een gecontroleerde push-up.', 'Draai bovenaan naar één kant en strek de vrije arm omhoog. Zet de hand terug, druk opnieuw op en wissel van kant.'],
      [[four,mix(four,{lk:[111,29,-54],lf:[77,26,-52]})], 'Kom op handen en knieën met je handen onder je schouders.', 'Til één gebogen knie zijwaarts op en laat hem rustig zakken. Houd je bekken naar de vloer gericht.'],
      [[four,mix(four,{lk:[75,56,-17],lf:[72,99,-17]})], 'Start op handen en knieën met een lange rug.', 'Duw de hiel van één gebogen been omhoog. Stop voordat je onderrug hol trekt en laat de knie rustig terugkeren.'],
      [[mix(four,{arch:-13}),four,mix(four,{arch:15})], 'Begin op handen en knieën met je schouders boven je polsen.', 'Kantel je bekken en maak je rug rustig hol. Adem uit, duw de mat weg en maak je hele rug bol.'],
      // Rug
      [[prone,backLift], 'Lig op je buik met je handen los onder je kin en kijk naar de mat.', 'Til je borst een klein stukje op. Houd je bekken op de mat en laat je borst langzaam terugzakken.'],
      [[backLift,mix(backLift,{re:[198,36,39],rh:[218,48,59]})], 'Lig op je buik met beide handen onder je kin. Til je borst licht op.', 'Reik met je rechterarm schuin naar voren en omhoog, met je duim omhoog. Breng je hand terug onder je kin.'],
      [[backLift,mix(backLift,{le:[198,36,-39],lh:[218,48,-59]})], 'Lig op je buik met beide handen onder je kin. Til je borst licht op.', 'Reik met je linkerarm schuin naar voren en omhoog, met je duim omhoog. Breng je hand terug onder je kin.'],
      [[pronePaddle,mirror(pronePaddle)], 'Lig op je buik en strek je armen naar voren. Kijk naar de mat.', 'Peddel met je linkerarm en rechterbeen en wissel. Maak kleine bewegingen zonder je hoofd op te tillen.'],
      [[prone,mix(backLift,reach)], 'Lig op je buik en strek beide armen boven je hoofd.', 'Til je borst en gestrekte armen een beetje op. Houd de positie kort vast, adem door en zak gecontroleerd.'],
      [[prone,mix(backLift,wide)], 'Lig op je buik en breng je armen op schouderhoogte zijwaarts.', 'Til je borst en armen een klein stukje op in een T-vorm. Houd je nek lang en laat rustig zakken.'],
      [[prone,mix(backLift,back)], 'Lig op je buik met je armen langs je lichaam.', 'Til je borst en armen licht op en reik met je vingers richting hielen. Kijk naar beneden en adem door.'],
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
      [[mix(stand,{...overhead,prop:'stick'}),mix(squat,{le:[141,122,-28],re:[141,122,28],lh:[141,146,-32],rh:[141,146,32],prop:'stick'})], 'Zet je voeten ongeveer op schouderbreedte en houd een lichte stok boven je hoofd.', 'Zak tussen je heupen met je hielen op de mat en je knieën in de richting van je tenen. Houd de stok boven je voeten en kom weer omhoog.'],
      [[pull,mix(pull,spread),mix(pull,{le:[153,163,-25],re:[153,163,25],lh:[170,180,-25],rh:[170,180,25]}),mix(pull,{le:[138,163,-47],re:[138,163,47],lh:[135,180,-71],rh:[135,180,71]})], 'Houd het elastiek met twee handen vóór je, eerst op schouderhoogte.', 'Trek het rustig uit elkaar met je armen bijna gestrekt. Laat terugveren onder controle en herhaal met je handen wat hoger.']
    ];
  
    const narration = [
      "Reik om de beurt naar je hielen. Houd je schouders net boven de mat.",
      "Leg één enkel op je knie. Reik met je andere hand door de opening.",
      "Leg één enkel op je knie. Breng je andere elleboog er rustig naartoe.",
      "Til één gestrekt been en je romp tegelijk op. Reik naar je voet.",
      "Til je benen en je romp samen op. Reik naar je voeten en zak rustig terug.",
      "Duw je hielen naar het plafond. Rol je bekken op en houd je bovenrug op de mat.",
      "Balanceer op je zitbotten. Trek je ellebogen langs je ribben naar achteren.",
      "Houd je benen lang. Peddel links en rechts, met één hand hoog en één laag.",
      "Houd je voeten stil. Reik kruislings langs een knie en wissel van kant.",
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
      "Til je borst licht op. Reik met je rechterarm schuin vooruit, duim omhoog.",
      "Til je borst licht op. Reik met je linkerarm schuin vooruit, duim omhoog.",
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
      "Houd de stok boven je voeten. Zak door je knieën en houd je hielen laag.",
      "Trek het elastiek uit elkaar. Laat rustig terugveren en herhaal wat hoger."
    ];
    const duration = 9750;
    // Deze reeksen bevatten de volledige bewegingscyclus, inclusief de wissel van kant.
    const cyclic = new Set([0,3,7,8,9,10,19,23,24,25,26,27,28,30,31,32,34,41,51]);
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
  
    function draw(canvas, from, to = from, fraction = 0) {
      const ctx = canvas.getContext('2d');
      const lerp = (a,b) => a.map((v,i) => v + (b[i] - v) * fraction);
      const point = ([x,y,z]) => [21 + x + z * 0.83, 215 - y + z * 0.23];
      const joints = {};
      for (const key of ['hip','shoulder','lk','rk','lf','rf','le','re','lh','rh']) {
        const [x,y,z] = lerp(from[key], to[key]);
        joints[key] = [x, y + (from.rise || 0)*(1-fraction) + (to.rise || 0)*fraction, z];
      }
      const {hip, shoulder} = joints;
      const roll = (from.roll || 0)*(1-fraction) + (to.roll || 0)*fraction;
      const arch = (from.arch || 0)*(1-fraction) + (to.arch || 0)*fraction;
      const [dx,dy] = [shoulder[0]-hip[0], shoulder[1]-hip[1]];
      const length = Math.hypot(dx,dy);
      const neck = [shoulder[0]+dx/length*8, shoulder[1]+dy/length*8, shoulder[2]];
      const head = [neck[0]+dx/length*12,neck[1]+dy/length*12,neck[2]];
      function line(points, color, width) {
        ctx.beginPath();
        points.forEach((p,i) => i ? ctx.lineTo(...point(p)) : ctx.moveTo(...point(p)));
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.stroke();
      }
      function circle(pos, radius, color) {
        ctx.beginPath();
        ctx.arc(...point(pos),radius,0,Math.PI*2);
        ctx.fillStyle = color;
        ctx.fill();
      }
      function shape(points,color) {
        ctx.beginPath();
        points.forEach((p,i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p));
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
      function oval(p, radiusX, radiusY, angle, color) {
        ctx.beginPath();
        ctx.ellipse(...point(p), radiusX, radiusY, angle, 0, Math.PI*2);
        ctx.fillStyle = color;
        ctx.fill();
      }
      function muscle(a,b,fromWidth,toWidth,color) {
        const [x,y] = point(a), [endX,endY] = point(b);
        const vx = endX-x, vy = endY-y;
        const length = Math.hypot(vx,vy) || 1;
        const nx = -vy/length, ny = vx/length;
        shape([[x+nx*fromWidth,y+ny*fromWidth],[endX+nx*toWidth,endY+ny*toWidth],
          [endX-nx*toWidth,endY-ny*toWidth],[x-nx*fromWidth,y-ny*fromWidth]],color);
        circle(b,toWidth,color);
      }
  
      ctx.fillStyle = '#eef4f3';
      ctx.fillRect(0,0,310,242);
      shape([[23,-3,-40],[259,-3,-40],[259,-3,40],[23,-3,40]].map(point),'#a2beb7');
      shape([[23,0,-40],[259,0,-40],[259,0,40],[23,0,40]].map(point),'#ccdeda');
      line([[30,0,-35],[252,0,-35],[252,0,35]],'#e3efec',1);
      line([[Math.min(hip[0],shoulder[0]),0,0],[Math.max(hip[0],shoulder[0]),0,0]],'rgba(36,67,62,.13)',13);
      if (from.ball && to.ball) {
        const ball = lerp(from.ball,to.ball);
        circle(ball,ball[3],'#a55633');
        oval([ball[0]-ball[3]*.23,ball[1]+ball[3]*.26,ball[2]],
          ball[3]*.55,ball[3]*.39,-.55,'#c78153');
      }
      const origin = (p, width, sign) => [p[0],p[1]-sign*width*roll,p[2]+sign*width*(1-Math.abs(roll))];
      function leg(side,sign,pants,shoe) {
        const knee = joints[side+'k'], ankle = joints[side+'f'];
        const root = origin(hip,9,sign);
        muscle(root,knee,8.5,4.7,pants);
        muscle(knee,ankle,5.1,2.9,pants);
        const grounded = ankle[1]<9;
        const toes = [ankle[0]+(grounded ? 9 : ankle[0]<knee[0] ? -8 : 8),
          grounded ? Math.max(2,ankle[1]-1) : ankle[1]-3, ankle[2]+sign*2];
        line([ankle,toes],shoe,7);
        line([[ankle[0],ankle[1]-2,ankle[2]],[toes[0],toes[1]-2,toes[2]]],'#faf7f1',2);
      }
      function arm(side,sign,skin,shirt) {
        const elbow = joints[side+'e'], wrist = joints[side+'h'];
        const root = origin(shoulder,12,sign);
        const sleeve = root.map((n,i) => n+(elbow[i]-n)*.36);
        muscle(root,elbow,4.8,3.2,skin);
        muscle(elbow,wrist,3.5,2.2,skin);
        muscle(root,sleeve,5.9,4.5,shirt);
        circle(wrist,3.4,skin);
      }
      leg('l',-1,'#384a58','#768b7e');
      arm('l',-1,'#af795b','#43625d');
      const waist = [(hip[0]+shoulder[0])/2,(hip[1]+shoulder[1])/2+arch,(hip[2]+shoulder[2])/2];
      circle(hip,11,'#283d4b');
      muscle(hip,waist,10,9,'#49685f');
      circle(shoulder,12,'#49685f');
      muscle(waist,shoulder,9.3,12,'#49685f');
      const top = ([x,y,z]) => [x,y+4,z-4];
      line([top(hip),top(waist),top(shoulder)],'#637e70',3);
      line([shoulder,neck], '#b77f62', 7);
      const headAngle = Math.atan2(-dy,dx);
      oval(head,11,8.7,headAngle,'#c18a68');
      const hair = [head[0]+dx/length*2,head[1]+dy/length*2,head[2]-4];
      oval(hair,9.5,6.2,headAngle,'#473930');
      circle([head[0]-dx/length*1.5,head[1]-dy/length*1.5,head[2]+5],2.2,'#ac7658');
      leg('r',1,'#283d4b','#486358');
      arm('r',1,'#c88e6b','#49685f');
      if (from.prop === 'weight') circle(lerp(joints.lh,joints.rh),7,'#ad5429');
      if (from.prop === 'weights') {
        circle(joints.lh,5,'#ad5429');
        circle(joints.rh,5,'#ad5429');
      }
      if (from.prop === 'band' || from.prop === 'stick') line([joints.lh,joints.rh],'#ad5429',4);
    }
  
    function mount(view) {
      close();
      const button = view.querySelector('[data-core-guide]');
      button.onclick = () => show(view, button);
    }
  
    function show(view, opener) {
      if (!dialog || !dialog.isConnected) {
        dialog = document.createElement('dialog');
        dialog.setAttribute('aria-labelledby','core-guide-title');
        let group = '';
        const options = exercises.map(({name,group: next},i) => {
          let start = '';
          if (group !== next) {
            start = (group ? '</optgroup>' : '') + '<optgroup label="' + escape(next) + '">';
            group = next;
          }
          return start + '<option value="' + i + '">' + escape(name) + '</option>';
        }).join('') + '</optgroup>';
        dialog.innerHTML = `
          <div class="row between">
            <h2 id="core-guide-title">Oefeningenuitleg</h2>
            <button type="button" data-guide-close autofocus>Sluiten</button>
          </div>
          <p>${exercises.length} oefeningen · originele animaties van maximaal 10 seconden</p>
          <label for="core-guide-exercise">Kies een oefening</label>
          <select id="core-guide-exercise" style="width:100%;margin-bottom:12px">${options}</select>
          <h3 data-guide-name></h3>
          <canvas width="310" height="242" style="display:block;width:min(100%,360px);height:auto;margin:8px auto;border-radius:12px" aria-hidden="true"></canvas>
          <div class="row" style="flex-wrap:wrap">
            <button type="button" class="primary" data-guide-play>Speel animatie met spraak</button>
            <button type="button" data-guide-step>Volgende houding</button>
          </div>
          <p role="status" data-guide-status></p>
          <ol style="padding-inline-start:24px"><li data-guide-start></li><li data-guide-move></li></ol>`;
        view.append(dialog);
        const panel = dialog;
        const select = panel.querySelector('select');
        panel.querySelector('[data-guide-close]').onclick = close;
        const play = dialog.querySelector('[data-guide-play]');
        const step = dialog.querySelector('[data-guide-step]');
        const status = dialog.querySelector('[data-guide-status]');
        const canvas = dialog.querySelector('canvas');
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        const speech = window.speechSynthesis;
        speech?.getVoices();
        let poseIndex = 0;
        const label = 'Speel animatie met spraak';
        const noVoice = 'Nederlandse spraak is niet beschikbaar op dit apparaat. Lees de stappen hieronder.';
        function reset() {
          stop();
          play.textContent = label;
          status.textContent = '';
        }
        function selectExercise() {
          reset();
          poseIndex = 0;
          const [poses, setup, movement] = demos[select.value];
          dialog.querySelector('[data-guide-name]').textContent = exercises[select.value].name;
          dialog.querySelector('[data-guide-start]').textContent = setup;
          dialog.querySelector('[data-guide-move]').textContent = movement;
          step.hidden = poses.length < 2;
          draw(canvas,poses[0]);
        }
        select.onchange = selectExercise;
        step.onclick = () => {
          reset();
          const [poses] = demos[select.value];
          poseIndex = (poseIndex + 1) % poses.length;
          draw(canvas,poses[poseIndex]);
          status.textContent = 'Houding ' + (poseIndex + 1) + ' van ' + poses.length;
        };
        play.onclick = () => {
          if (frame !== null) {
            reset();
            status.textContent = 'Animatie gestopt.';
            return;
          }
          const [poses] = demos[select.value];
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
              speaking = new SpeechSynthesisUtterance(narration[select.value]);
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
          function tick(now) {
            if (!panel.open || !panel.isConnected) { stop(); return; }
            const time = now - start;
            // Toon kort de uitgangshouding en speel daarna één volledige bewegingscyclus.
            const span = Math.max(0, time - 850);
            const forward = cyclic.has(Number(select.value));
            const cycleLength = forward ? poses.length : Math.max(1, 2 * (poses.length - 1));
            const position = Math.min(span / 780, cycleLength) % cycleLength;
            const cycle = forward || position <= poses.length - 1 ? position : cycleLength - position;
            poseIndex = Math.floor(cycle);
            const fraction = cycle - poseIndex;
            draw(canvas, poses[poseIndex], poses[(poseIndex + 1) % poses.length],
              reduced.matches ? 0 : (1 - Math.cos(fraction * Math.PI)) / 2);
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

    const exercises = Object.entries(groups).flatMap(([group, names]) => names.map(name => ({group, name})));
    const count = 8, activeMs = 40000, cycleMs = 60000;

    function shuffled() {
      const ids = exercises.map((_, i) => i);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      return ids;
    }

    window.createStrideCore = function({escape: esc, currentKey}) {
      const guide = createCoreGuide(exercises, esc);
      let selected = [], remaining = [], storageKey;
      let elapsed = 0, startedAt = null, interval = null;

      function draw() {
        selected = [];
        while (selected.length < count) {
          const index = remaining.findIndex(i => !selected.includes(i));
          if (index < 0) remaining = shuffled();
          else selected.push(remaining.splice(index, 1)[0]);
        }
        try { localStorage.setItem(storageKey, JSON.stringify({selected, remaining})); } catch {}
      }

      function pause() {
        if (startedAt !== null) elapsed = Math.min(count * cycleMs, elapsed + Date.now() - startedAt);
        if (interval !== null) clearInterval(interval);
        startedAt = interval = null;
      }

      function load() {
        const key = currentKey() + '-core-v1';
        if (key === storageKey) return;
        storageKey = key;
        pause();
        elapsed = 0;
        selected = [];
        remaining = [];
        try {
          const saved = JSON.parse(localStorage.getItem(key));
          const validIds = ids => Array.isArray(ids) && new Set(ids).size === ids.length &&
            ids.every(i => Number.isInteger(i) && i >= 0 && i < exercises.length);
          if (saved?.selected?.length === count && validIds(saved.selected) && validIds(saved.remaining)) {
            ({selected, remaining} = saved);
          }
        } catch {}
        if (!selected.length) draw();
      }

      function update() {
        const panel = document.querySelector('#stride-core');
        if (!panel) { pause(); return; }
        const maximum = count * cycleMs;
        const time = Math.min(maximum, elapsed + (startedAt === null ? 0 : Date.now() - startedAt));
        const finished = time === maximum;
        if (finished) pause();
        const index = Math.min(count - 1, Math.floor(time / cycleMs));
        const offset = time % cycleMs;
        const active = offset < activeMs;
        const seconds = finished ? 0 : Math.ceil(((active ? activeMs : cycleMs) - offset) / 1000);
        const phase = finished ? 'Klaar' : time === 0 && startedAt === null ? 'Klaar om te starten' : active ? 'Actief' : 'Rust';
        const label = finished ? phase : `${phase} · ${index + 1} van ${count}`;
        const phaseLabel = panel.querySelector('[data-core-phase]');
        if (phaseLabel.textContent !== label) {
          phaseLabel.textContent = label;
          panel.querySelector('[data-core-current]').textContent = finished ? 'Alle oefeningen afgerond' :
            active ? exercises[selected[index]].name :
            index < count - 1 ? 'Hierna: ' + exercises[selected[index + 1]].name : 'Laatste rustpauze';
        }
        panel.querySelector('[data-core-time]').textContent = '00:' + String(seconds).padStart(2, '0');
        panel.querySelector('[data-core-timer]').dataset.phase = finished ? 'done' : active ? 'active' : 'rest';
        panel.querySelector('[data-core-toggle]').textContent = startedAt !== null ? 'Pauzeren' :
          finished ? 'Opnieuw starten' : elapsed ? 'Verdergaan' : 'Start timer';
        panel.querySelector('[data-core-draw]').disabled = startedAt !== null;
        panel.querySelectorAll('[data-core-exercise]').forEach((item, i) => {
          if (!finished && i === index) item.setAttribute('aria-current', 'step');
          else item.removeAttribute('aria-current');
        });
      }

      function render(view) {
        load();
        view.innerHTML = `<div id="stride-core">
          <div class="row between"><h1>Core</h1><button type="button" class="small" data-core-guide aria-haspopup="dialog">Oefeningenuitleg</button></div>
          <div class="card core-timer" data-core-timer>
            <div data-core-phase role="status"></div>
            <div class="core-time" data-core-time role="timer" aria-label="Resterende tijd"></div>
            <p data-core-current></p>
            <div class="row"><button class="primary" data-core-toggle>Start timer</button><button data-core-reset>Reset timer</button></div>
          </div>
          <div class="card">
            <div class="row between"><h2>Jouw 8 oefeningen</h2><button data-core-draw>Nieuwe oefeningen</button></div>
            <p>Per oefening 40 seconden actief, gevolgd door 20 seconden rust.</p>
            <ol class="core-list">${selected.map(i => `<li data-core-exercise><strong>${esc(exercises[i].name)}</strong><small>${esc(exercises[i].group)}</small></li>`).join('')}</ol>
          </div>
        </div>`;
        guide.mount(view);
        view.querySelector('[data-core-toggle]').onclick = () => {
          if (startedAt !== null) pause();
          else {
            if (elapsed >= count * cycleMs) elapsed = 0;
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
    "Zit met gestrekte benen op je stuitje en roei",
    "Zit met gestrekte benen op je stuitje en peddel",
    "Zit met gestrekte benen op je stuitje en beweeg kruislings",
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
    "Buiklig: breng vanuit je kin je rechterarm schuin omhoog",
    "Buiklig: breng vanuit je kin je linkerarm schuin omhoog",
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
    "Overhead squat",
    "Trek het elastiek uit elkaar in verschillende houdingen"
  ]
});
