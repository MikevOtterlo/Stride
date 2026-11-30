# STRIDE 4.0 — account- en synchronisatieplan (voorbereiding)
Status: database en frontend gekoppeld aan het STRIDE Supabase-project. Broncode van 4.0 gepubliceerd op main. Openbare registratie vereist bevestigingsmailconfiguratie; echte end-to-endtests nog open.

## Configuratie
1. Gebruik een apart Supabase-project, bij voorkeur in een EU-regio.
2. Voer supabase/migrations/001_stride_accounts.sql uit in dat project.
3. Configureer e-mailauthenticatie en verificatie; voor openbaar gebruik is passende SMTP-configuratie nodig. Site URL: https://mikevotterlo.github.io/Stride/ . Sta alleen de benodigde redirect-URLs toe.
4. Gebruik uitsluitend de publieke project-URL en publishable key in browsercode. Nooit een secret/service_role key in GitHub of de client.
5. Voeg accountinterface en cloudsync toe aan index.html. Gebruik een per-account lokale cache en scheid die van gastgegevens.

## Gegevens en conflicten
- Bewaar trainingsplanning, tempotabel, gewichtengeschiedenis en logboek als gevalideerde snapshot. Laat apparaat-ID, notificatiestatus en auth-tokens buiten de gedeelde snapshot.
- De database staat uitsluitend geauthenticeerde gebruikers toe hun eigen rij te lezen. Schrijven gebeurt via stride_save_snapshot met de verwachte revisie (0 voor eerste snapshot).
- Migreer bestaande lokale gegevens pas na expliciete toestemming van de gebruiker. Bij een bestaand cloudaccount met lokale gastdata: niet automatisch overschrijven.
- Bij een revisieconflict: bewaar lokale wijzigingen, haal de cloudversie op en bied een expliciete herstel-/conflictoplossing. Geen stil last-write-wins.
- Bij offline gebruik: bewaar wijzigingen per account, synchroniseer bij terugkeer van verbinding, toon status en waarschuw voor ongesynchroniseerde wijzigingen bij afmelden.
- Afmelden: maak gebruikersdata onzichtbaar voor de volgende gebruiker; verwijder of beveilig de lokale cache. Voeg een export- en verwijdermogelijkheid toe.
- Werk service-worker-versie bij na integratie; cache geen auth- of database-antwoorden.

## Acceptatietests vóór publicatie
- Twee verschillende accounts kunnen elkaars gegevens niet lezen of schrijven, ook niet via de directe API.
- Een account op twee apparaten synchroniseert alle genoemde onderdelen.
- Gelijktijdige wijzigingen en offline wijzigingen veroorzaken geen stil gegevensverlies.
- Bestaande lokale 3.1-gegevens kunnen veilig worden overgezet; niet-ingelogde gebruikers blijven kunnen werken.
- Afmelden, verlopen sessies, netwerkfouten, e-mailverificatie en herstel van wachtwoord werken.
- Mobiele PWA, oude cache, back-upexport en accountverwijdering getest.
- Privacyverklaring en bewaartermijnen vastleggen vóór bredere uitrol.

De database-migratie is nog niet uitgevoerd of tegen een echte Supabase-database getest.

## Implementatie 4.0
`account.js` verzorgt registratie, inloggen, wachtwoordherstel, lokale accountscheiding en revisiecontrole. `index.html` koppelt de bestaande opslag en het accountvenster. De SDK is gepind op 2.119.2 via jsDelivr; offline laden van de SDK is niet gegarandeerd. Configureer in Supabase Auth de Site URL en toegestane redirect URL https://mikevotterlo.github.io/Stride/ en eigen SMTP. Behoud e-mailverificatie. Test met twee echte accounts en twee apparaten vóór brede uitrol.
