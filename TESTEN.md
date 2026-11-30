# STRIDE 3.1 — regressiecontrole

## Nieuwe tests in 3.1
- Chromium met gesimuleerde opslag: oorspronkelijke .xls-tempotabel (16 september) succesvol ingelezen: 10 afstanden, 15 percentages, 150 waarden.
- Bij 200 m: wijziging van 25 naar 24 s op 100% gaf 34,29 s op 70%, 32,00 s op 75%; andere afstanden bleven ongewijzigd. Percentagevelden zijn alleen-lezen als 100% ingevuld is. Nieuwe streeftijd zichtbaar in Planning.
- Synthetische .xlsx-werkmap met tempotabel succesvol ingelezen; aparte .xlsx met een baantraining en een krachttraining correct herkend en toegevoegd.
- Geen JavaScript-pageerrors in bovenstaande run; Node-syntaxiscontrole geslaagd. Geen privétestbestanden opgenomen in distributie.
- Niet getest: andere BIFF8-trainingsschema’s, complexe Excel-indelingen, fysieke telefoons, daadwerkelijke hosting en offline installatie. Excel leest gecachte waarden, geen formuleherberekening of macro’s.

## Eerdere regressiecontrole in 3.0

Getest met Chromium/Playwright en gesimuleerde lokale browseropslag; JavaScript-syntaxis gecontroleerd met Node. De tests gebruikten privébronbestanden buiten dit openbare pakket.

## Geslaagd
- App start leeg; tweede browsercontext start onafhankelijk.
- Geldige persoonlijke back-up: 20 trainingen en 10 tempotabelafstanden hersteld.
- Starttijd wijzigen behoudt beide varianten; 7 geplande trainingen omgezet naar U18/U20.
- 12 baantrainingen herkend uit tekst, 8 krachttrainingen uit DOCX; variantknop werkt in preview; duplicaten geblokkeerd.
- Seriepauze 6–8 min niet langer als looponderdelen gelezen. Minutenlopen op 28 november: 3, 3, 2, 2 minuten.
- Ongeldige tempotabel en 0 seconden als resultaat geweigerd; beschadigde back-up verandert huidige gegevens niet.
- Training toevoegen/verwijderen, looplog, krachtlog, hoogste reps per gewicht, 1RM en back-upexport.
- Installatie-instructievenster geopend; navigatie en gewichtenoverzicht geen horizontale paginaoverloop op 320/390/768/1280 px. Bewerkdialoog heeft witte achtergrond en donkerblauwe tekst.
- Geen JavaScript-pageerrors in genoemde regressieruns.

## Beperkt of nog niet getest
- Handmatige krachteditor toegevoegd; zie aanvullende test hieronder indien beschikbaar.
- Openstaande evaluaties en aangepaste herinneringslogica zijn geïmplementeerd; daadwerkelijke levering door het OS niet end-to-end getest.
- PDF-import via externe bibliotheek, offline caching, werkelijke PWA-installatie, Safari en Android-apparaten niet volledig getest.
- Cloudaccounts en achtergrondpush ontbreken nog. Excel-import is in 3.1 toegevoegd; zie de nieuwe tests bovenaan. Zie AGENTS.md.
