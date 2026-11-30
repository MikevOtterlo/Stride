# STRIDE — projecthandleiding voor ontwikkelaars en AI-agents

## Doel
STRIDE is een Nederlandstalige, mobiele atletiekplanner voor individuele atleten en trainingsgroepen. De app brengt coachschema's, persoonlijke streeftijden, krachttrainingen en evaluaties samen. Het doel is dat een atleet dagelijks ziet wat hij moet doen, resultaten kan registreren en zijn progressie kan volgen. De openbare versie start met een lege persoonlijke planning en tempotabel.

## Kernfunctionaliteit
- Vandaag en Planning: kalender, trainingen toevoegen, bewerken, verwijderen en afronden.
- Schema importeren: PDF (tekstlaag), DOCX, Excel (.xls/.xlsx), tekst en CSV; herkenning van datums, series, afstanden, intensiteiten, pauzes en krachtoefeningen. Controleer het importoverzicht voordat je bevestigt. De parser is regelgebaseerd, geen AI.
- Trainingsvarianten: Algemeen is de standaard. U18/U20 is met één tik te selecteren wanneer het schema een alternatief bevat. Bestaande, niet-afgeronde en inhoudelijk ongewijzigde trainingen kunnen worden omgezet. Bewaar beide varianten; verander geen afgeronde resultaten.
- Tempo & gewichten: persoonlijke tempotabel (handmatig, Excel .xls/.xlsx, CSV/TSV of geplakte cellen); streeftijden per afstand en intensiteit. Herkent afstanden in de eerste kolom of bovenaan met percentages onder elkaar. Een gewijzigde 100%-tijd berekent alle percentagekolommen van die afstand opnieuw volgens tijd = 100%-tijd / (percentage/100), afgerond op twee decimalen. De overige percentagevelden zijn alleen-lezen zodra 100% ingevuld is. Niet-percentuele labels blijven handmatig. Importeer opgeslagen Excel-waarden zonder formule-evaluatie; pas bij wijziging van 100% herberekenen. De actuele streeftijden volgen de tabel; historische logtargets blijven bewaard. Geen verzonnen tijden bij ontbrekende waarden. Registratie van sets, herhalingen, externe gewichten, lichaamsgewicht, elastiek en ondersteuning.
- Krachtrecords: per oefening en gewicht alleen het hoogste aantal herhalingen tonen; volledige historie behouden. Epley: e1RM = gewicht × (1 + reps/30), voor 1 rep het werkelijk getilde gewicht. Alleen extern gewicht en maximaal 12 reps; schatting, geen advies om maximaal te tillen.
- Logboek: gelopen tijden, krachtresultaten, trainingsgevoel en opmerkingen.
- Instellingen: JSON-back-up, herstel van vorige lokale versie, delen, installeren op beginscherm en herinneringen. De dashboardkaart toont openstaande evaluaties.

## Technische architectuur
- `index.html`: zelfstandige HTML/CSS/JavaScript-app, Nederlandstalige UI, ingebedde JSZip-library voor DOCX/XLSX, lokale OOXML/BIFF8-lezer voor Excel, importlogica en opslag. Geen buildstap vereist.
- `manifest.json`: PWA-naam, start-URL, scope en iconen.
- `sw.js`: service worker voor offline app-shell, cacheversie `stride-online-v31`, afhandeling van notificatieklikken. Bij wijziging aan app-shell cacheversie verhogen.
- `icon*.png`, `icon.svg`: installatie-iconen.
- `_headers`: statische hostingheaders.
- `INSTALLEREN.txt`: korte gebruikersinstructie.
- `TESTEN.md`: uitgevoerde regressiechecks en beperkingen.

## Data en privacy
De app gebruikt browser-localStorage met sleutel `stride-online-v1`. Hoofdstructuur: `paces` (cols, rows), `trainings`, `weights`, `notified`, `device`, `importGroup`. Een training heeft o.a. id, datum, start, duur, type, notes, sets, strength, log en optioneel variants/variant. Een gewichtregistratie kan via trainingId en exerciseIndex gekoppeld zijn. `stride-online-v1-recovery` bevat de vorige geldige lokale versie. Verander de opslagsleutel niet zomaar: dat zou bestaande data ontoegankelijk maken. Valideer imports vóór het vervangen van gegevens. Gebruik geen persoonlijke coachbestanden of atleetgegevens als openbare fixtures. Geen accounts, cloudopslag of automatische synchronisatie; gebruikers in hetzelfde browserprofiel delen dezelfde lokale opslag. Back-ups bevatten persoonlijke data en moeten privé blijven.

## Ontwikkelregels
1. Behoud bestaande functies en compatibiliteit met geldige back-ups. Maak destructieve acties expliciet en bevestig ze.
2. Test import van zowel algemene als U18/U20-schema's, met eenheden, pauzes, warming-up en minutenlopen. Een rustpauze is nooit een looponderdeel.
3. Bewaar ongestructureerde coachinstructies in notes. Toon ontbrekende gegevens als onbekend; verzin geen tempo's, tijden of gewichten.
4. Accepteer alleen geldige positieve tijden, afstanden en herhalingen. Lege resultaten mogen onbekend blijven. Controleer JSON-structuur, inclusief geneste data.
5. Houd het recordoverzicht compact; verwijder niet de historische prestaties. Koppel logs aan de juiste training en oefeningen.
6. Houd de sportieve donkerblauw/lime huisstijl, maar zorg voor goed contrast (ook in donkere systeemmodus), leesbare invoervelden en grote aanraakknoppen. Test op 320, 390, 768 en 1280 px.
7. Geen geheime sleutels of persoonsgegevens in clientcode. Gebruik veilige DOM-escaping voor geïmporteerde tekst. Bij toekomstige accounts: server-side authenticatie, autorisatie en per-gebruiker dataseparatie.

## Starten, publiceren en installeren
Pak de ZIP uit. Serveer de map voor lokale ontwikkeling met `python3 -m http.server 8000` en open `http://localhost:8000`. Publiceer voor mobiel gebruik de inhoud via HTTPS (bijv. bestaande Netlify-site). Behoud hetzelfde domein en dezelfde scope voor lokale gebruikersdata. iPhone: Safari → Delen → Zet op beginscherm. Android: Chrome → Installeer app of browsermenu. Offline caching vereist een succesvolle eerste online opening. De app zelf heeft geen draaiende backend in deze distributie.

## Openstaande ontwikkelpunten
- Echte Web Push bij gesloten app: vereist een backend met abonnementen, VAPID, planning en beveiliging; huidige herinneringen werken alleen voor zover de browser/app actief is.
- Accounts, synchronisatie tussen telefoon en computer, veilige online back-ups: nog niet gebouwd. Lokale herstelkopie is geen bescherming tegen verlies van apparaat/browseropslag.
- Excel: lokale import leest gangbare .xlsx en BIFF8 .xls-werkbladen en opgeslagen formule-uitkomsten, maar voert geen formules/macro’s uit. Beveiligde, afwijkende, oude of complexe werkmappen kunnen worden geweigerd; sla zo nodig op als .xlsx of exporteer als CSV/TSV. Controleer het importoverzicht. PDF-parser is afhankelijk van een externe bibliotheek; gescande PDF's vereisen OCR of tekstinvoer.
- Test fysieke iOS/Android-installatie, service-worker-updates, offline gedrag en systeemmeldingen op een echte HTTPS-site. Test ook afwijkende coachdocumenten. De parser kan nooit alle documentindelingen garanderen.
- Geen claim dat alle bugs opgelost zijn. Lees TESTEN.md en voer tests opnieuw uit bij wijzigingen.
