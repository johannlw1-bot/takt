# Nachtlog

Einträge der autonomen Nachtschicht, neueste unten. Jede Runde: Uhrzeit, was, warum, wie getestet,
Screenshot-Pfade, offene Punkte.

## Fragen an Johann

- **Bangkok BTS als Zug oder Metro?** MOTIS meldet die BTS als `SUBURBAN` → Kategorie *Zug*. Gefühlt ist sie eine
  Metro (Hochbahn). Soll ich Linien wie BTS/MRT/Skytrain per Namensliste zur Metro machen? (Heute Nacht nicht geändert.)
- **Linienlisten prüfen:** `src/data/networks/*.ts` (Stand Dez. 2026 aus meinem Wissen): Wiener Straßenbahn
  ohne die neuen Linien 12 und 27 (war mir unsicher, ob sie schon fahren), Graz nur Tageslinien 1/3/4/5/6/7,
  S-Bahn Kärnten S1–S4. Bitte ergänzen/korrigieren – je Netz eine Datei.
- **KlimaTicket-Preismodell prüfen** (`docs/klimaticket.md`): Ich habe aus dem Gedächtnis kalibriert (Stadt 3,20 €,
  Bahn 0,25 €/km bis 50 km, danach 0,17 €/km). Passt das ungefähr zu deinen echten Fahrten? Regionale
  KlimaTickets (Kärnten) werden derzeit wie das Ö-Ticket gerechnet – brauchst du das genauer?
- **Undo statt Lösch-Dialog?** (Idee 54) Eine „Rückgängig“-Leiste nach dem Löschen wäre moderner als der
  Bestätigungsdialog. Ich habe es nicht umgesetzt, weil es deinen Dialog ersetzen würde. Soll ich?
- **CO₂-Faktoren bitte gegenprüfen:** Ich habe die UBA-Werte 2024 (TREMOD 6.71B) nur aus Suchauszügen, nicht aus der
  PDF selbst (`docs/co2.md` verlinkt sie). Fähre (0,12) und Seilbahn (0,042) sind eigene Annahmen – ok so?

## Runden

### Setup (vor der Nacht)
- Branch `nachtschicht` angelegt, Auftrag, Design-Referenzen und Johanns angefangener Live-Abdeckungstest
  (`src/providers/coverage.live.ts`, `vitest.live.config.ts`, `npm run test:live`) committet.
- **Offen, zuerst beheben:** `npm run build` ist rot: `coverage.live.ts` importiert `node:fs`, die App-tsconfig
  kennt keine Node-Typen. Gehört zur P0-Aufgabe „Testmatrix“.
- Für Screenshots ist Playwright nicht als devDependency im Projekt (Browser liegen im Cache).
- Planänderung: Headless-Modus (`claude -p`) ist im Abo gesperrt, deshalb ist `scripts/nachtschicht.sh` ungenutzt
  (bleibt als Vorlage). Die Nachtschicht läuft in der interaktiven Sitzung; ein Wecker (`logs/wecker.sh`, nohup +
  caffeinate) tippt um 08:35 „weiter“ ins Terminal, falls das Nutzungslimit zuschlägt.

### 23:23 – Build wieder grün
- `src/**/*.live.ts` aus der App-tsconfig ausgenommen (laufen nur unter Vitest/Node). Commit `02a9914`.

### 23:30 – Ideen-Ritual, Runde 1
- `IDEEN.md` angelegt: 34 Ideen mit Lust/Aufwand/Risiko, Favoritenliste für die Nacht.
- Screenshot-Werkzeug: playwright-core aus einem alten Scratchpad + installiertes Chrome (nichts installiert).

### 23:35 – P0: Umbenennung in „Transitly“
- **Was:** Titel, PWA-Manifest, `app.name`, „Über Transitly“, Import-Fehlertext, Export-Dateiname
  (`transitly-trips-….json`), package.json/-lock, README, CLAUDE.md, DESIGN.md, Code-Kommentare. Neues
  Favicon im Stein-Look (das alte war noch Navy/Gelb aus der Globus-Zeit).
- **Bewusst behalten (kommentiert):** Datenbankname `takt`, localStorage-Schlüssel `takt.appearance`/`takt.locale`,
  History-State-Schlüssel, Export-Formatkennung `app: 'takt'` (alte Exporte bleiben importierbar).
- **GitHub-Repo heißt noch `takt`** – Umbenennen macht Johann (Link in „Über“ zeigt weiter aufs Repo).
- **Tests:** neuer `src/db/backup.test.ts` (Dateiname, Formatkennung, Hin-und-zurück, Duplikate, Fehler). Build, Lint, 80 Tests grün.
- **Screenshots:** `docs/screenshots/nachtschicht/rename-settings-{light,dark}.png`, `rename-icon.png`.

### 23:40 – P0: Testmatrix + `docs/coverage.md`
- **Was:** Johanns Live-Test zu einer gemeinsamen Matrix (`src/providers/coverageMatrix.ts`) umgebaut. `npm run test:live`
  fragt die echten Dienste (≤ 1 Anfrage/s, neutraler User-Agent) und nimmt alle Antworten als Fixtures auf
  (`src/providers/__fixtures__/coverage/`, 0,4 MB gz). `npm test` spielt sie offline nach (`coverage.node.test.ts`).
  Ergebnis und Erklärung in `docs/coverage.md`.
- **Gefundene und behobene Bugs:**
  1. „Tokyo Station“ → *Tokyo Disneyland Station* (Fahrt begann in Maihama). Jetzt: Tōkyō, direkte Nozomi.
  2. „Cape Town Station“ → Busstation in *George* (400 km weg). Jetzt: Cape Town.
  3. „Estación Central Lima“ hätte nach Fix 1 eine U-Bahn-Station „Lima“ in Mailand gewählt → Name + Stadt zählt jetzt stark.
  4. Busse bekamen nie Valhalla (FOSSGIS erlaubt max. 10 Wegpunkte, wir schickten 20 → HTTP 400 → Auto-Routing).
  5. Derselbe Bahnhof doppelt in der Suche (Duplikate nur über den Hauptnamen verglichen).
  6. Namen in Versalien („TOKYO“, „SIAM“) werden normal geschrieben, wenn eine Quelle den Namen so kennt.
- **Offen:** Lima und Kapstadt haben keine offenen Fahrpläne in Transitous → manuelle Eingabe (funktioniert).
  Bangkok BTS wird als *Zug* gespeichert (MOTIS liefert `SUBURBAN`) – siehe Frage unten.
- **Tests:** 91 grün (neu: Ranking-, Duplikat-, Valhalla- und 9 Wiedergabe-Tests). Build/Lint grün. Live-Matrix 4× gelaufen
  (je ~70 Anfragen, gedrosselt).
- **Screenshots:** `docs/screenshots/nachtschicht/coverage-search-tokyo-{light,dark}.png`

### 23:55 – P0: Bug-Jagd, Teil 1
Alle Abläufe per Playwright durchgeklickt (Fahrt suchen + speichern, manuell nachtragen, Detail, Zurück, Passport, Profil,
Export, alles löschen, Import, Fahrt löschen, offline mit Produktions-Build + Service Worker). Alles lief durch. Gefunden und behoben:
1. **Offline ließ sich keine Fahrt eintragen** – auch nicht manuell, weil die Haltestellensuche offline nichts fand.
   Neu: eigene Stationen als lokale Quelle (`localStops.ts`). Sie erscheinen sofort beim Tippen, offline als einzige
   Quelle mit Hinweis „Offline: nur Haltestellen aus deinen Fahrten“ und werden online leicht bevorzugt.
2. **Falsche Fehlermeldung bei älteren Fahrten:** „Details nachladen“ für einen Tag außerhalb des Fahrplanfensters
   meldete „Fahrplan nicht erreichbar“ statt „Fahrpläne reichen nur ein paar Wochen voraus“ (+ Konsolenwarnung).
3. **Haltestellennamen liefen über den Kartenrand** („Rade…“, „Wien Hauptbahnh…“). Beschriftungen zeigen jetzt zur Mitte
   des Ausschnitts und weichen nach oben/unten aus, bevor sie die Seite wechseln.
4. **Nach einem Import blieb die Übersichtskarte auf den Beispielfahrten** (New York–Tokio) stehen.
5. Offline keine Warnungen mehr von der Streckensuche (Fahrt wird über die Halte gezeichnet).
- **Tests:** 96 grün (neu: localStops, enrich). Build/Lint grün.
- **Screenshots:** `docs/screenshots/nachtschicht/bugs-offline-search-{light,dark}.png`, `bugs-labels-home-light.png`,
  `bugs-labels-detail-{light,dark}.png`
- **Beobachtet, nicht geändert:** Im manuellen Formular ist „Zug“ vorausgewählt, auch wenn beide Halte Bushaltestellen sind.
  Betreiber heißen teils sperrig („OEBB Personenverkehr AG Kundenservice“, aus den GTFS-Daten).

### 23:55 – P0: Bug-Jagd, Teil 2 (P0 damit erledigt)
- Einstellungen (Englisch, Meilen, Dunkel), ungültiger Import (klare Fehlermeldung ✓), Passport + Kategorie-Ansicht,
  Profil mit Abzeichen, „Ich fahre jetzt“ durchgeklickt.
- **Behoben:** Profil zeigte „241 mi“ mit der Unterschrift „Kilometer“. Passport-Ring sagte bei Meilen „noch 381 mi bis
  621 mi“ – das Ziel ist das 1.000-km-Abzeichen, jetzt „noch 381 mi bis 1.000 km“.
- **Kein Bug, aber vermerkt:** „Ich fahre jetzt“ öffnet bisher dasselbe Formular wie „Nachtragen“ → wird mit P1 Check-in echt.
- **Screenshots:** `docs/screenshots/nachtschicht/bugs-passport-miles-dark.png`, `bugs-profile-miles-dark.png`, `bugs-bad-import-light.png`

### 23:57 – P1: CO₂-Bilanz
- **Was:** Faktoren auf Umweltbundesamt 2024 umgestellt (vorher grobe Werte ohne Quelle), Zug/Bus nach Nah-/Fernverkehr
  (> 50 km). Neue Passport-Karte „CO₂-Bilanz“: Auto vs. deine Fahrten als zwei feine Balken, „53 kg gespart – 84 %
  weniger“. Detail und Profil nutzen dieselbe Rechnung. Quellen und Annahmen: `docs/co2.md`, Design in DESIGN.md.
- **Warum:** Backlog P1; die bisherigen Werte hatten keine belegte Quelle.
- **Tests:** Faktoren-Tests angepasst/erweitert, 96 grün, Build/Lint grün.
- **Screenshots:** `docs/screenshots/nachtschicht/co2-passport-{light,dark}.png`
- **Offen:** Faktoren gegen die UBA-PDF prüfen (siehe Fragen).

### 00:00 – Eigene Idee: Tageszeit-Uhr (IDEEN Nr. 32)
- **Was:** Neue Passport-Karte „Wann du fährst“: 24-h-Zifferblatt, jede Fahrt ein halbtransparenter Bogen von Abfahrt bis
  Ankunft (Ortszeit am Abfahrtshalt), viel befahrene Stunden werden dunkler. In der Mitte der Fahrtyp: Frühaufsteher,
  Morgenmensch, Tagfahrer, Abendfahrer oder Nachteule, mit kurzer Erklärung. Logik in `src/lib/dayClock.ts`.
- **Warum:** Ein Blick sagt mehr als Zahlen – und es ist ein kleines Stück Persönlichkeit.
- **Bug unterwegs gefunden und behoben:** Mit vielen Fahrten stürzte die Karte ab (`Math.min(...)` über ~300.000
  Trackpunkte → Stack-Überlauf). Kam aus meinem Beschriftungs-Fix vorhin; jetzt eine Schleife.
- **Tests:** `dayClock.test.ts` (Zeitzonen, über Mitternacht, Fahrtyp). 99 grün, Build/Lint grün. Mit 31 Testfahrten geprüft.
- **Screenshots:** `docs/screenshots/nachtschicht/idea-dayclock-{light,dark}.png`

### 00:03 – P1: Linien sammeln
- **Was:** Netze als Daten (`src/data/networks/`, ein Netz = eine Datei + ein Eintrag in `index.ts`): Wiener U-Bahn,
  Wiener Straßenbahn, Grazer Straßenbahn, S-Bahn Kärnten. Eine Fahrt zählt, wenn Verkehrsmittel und Liniencode passen
  („STR 49“ → „49“) und Ein- oder Ausstieg im Gebiet liegt. Neue Profil-Sektion „Netze“: Fortschritt + alle Linien
  als Pillen (gefahren / gestrichelt offen). Das U-Bahn-Abzeichen nutzt jetzt dieselbe Regel.
- **Tests:** `networks.test.ts` (Liniencodes, Stadt/Modus-Abgrenzung, Münchner U3 zählt nicht für Wien). 102 grün.
- **Screenshots:** `docs/screenshots/nachtschicht/networks-profile-{light,dark}.png`
- **Offen:** Linienlisten prüfen (Fragen oben); Netzansicht könnte später eine eigene Seite mit Netzplan bekommen.

### 00:07 – Eigene Idee: Fahrt abspielen (IDEEN Nr. 13) + Labor
- **Labor:** Neue Einstellungs-Sektion „Labor“ (`src/settings/lab.ts`): Experimente einzeln schaltbar, alle standardmäßig
  aus, gespeichert in den bestehenden Einstellungen (kein Schema-Wechsel nötig, die Tabelle ist Key/Value).
- **Fahrt abspielen (Labor):** Play-Knopf in der Fahrtansicht. Ein Punkt fährt die echte Strecke in 8 Sekunden ab
  (sanft anfahren, sanft bremsen), die gefahrene Strecke wird über die blasse Linie gezeichnet, Uhrzeit und km laufen
  mit. Kamera bleibt ruhig; bei „Bewegung reduzieren“ ausgeblendet. Stop stellt alles wieder her.
- **Tests:** `replay.test.ts` (Position nach Distanz, Teilstrecke, Easing). Im Browser durchgeklickt, hell + dunkel.
- **Screenshots:** `docs/screenshots/nachtschicht/lab-{light,dark}.png`, `replay-{mid,end}-{light,dark}.png`

### 00:11 – P1: Teilbare Fahrt-Karte
- **Was:** Teilen-Knopf in der Fahrtansicht → Vorschau → „Teilen“ (System-Teilen mit Bilddatei) bzw. „Bild sichern“
  (Download, wo Dateien-Teilen fehlt). Das Bild (1080×1350) wird offline per Canvas gezeichnet: Strecke auf ruhiger
  Fläche, Endpunkte mit Namen, Linien-Pillen, „A → B“, km/Dauer/CO₂, Quellenzeile. Farben aus den Tokens, hell/dunkel
  folgt der App. Ohne Kartenkacheln – dadurch offline und ohne Lizenzfragen für Kachelbilder.
- **Nebenbei:** Eckdaten einer Fahrt (`src/lib/tripFigures.ts`) zentral, damit Bild und Fahrtansicht gleich rechnen.
  Grundlage für „Wrapped“ (Canvas-Zeichnen, Teilen/Sichern).
- **Tests:** `shareCard.test.ts` (Einpassen, Norden oben, Ausdünnen, Dateiname). Bild in beiden Themen und für
  Zug-Track + manuelle Fahrt (gestrichelt) angesehen.
- **Screenshots:** `docs/screenshots/nachtschicht/share-{dialog,image-train,image-manual}-{light,dark}.png`
- **Nicht testbar hier:** das echte Teilen-Menü auf dem Handy (headless). Bitte am iPhone einmal ausprobieren.

### 00:12 – Ideen-Ritual, Runde 2
- 30 neue Ideen (Nr. 35–64) in `IDEEN.md`, zwei davon bewusst verworfen und begründet (Markenrecht, Wetter-API).
  Favoriten: persistenter Speicher (schützt Daten, sofort), Undo nach Löschen, Erste Male, Duplikat-Warnung,
  Zeitraffer aller Fahrten (Labor), Umstiegszeit, Grenzübertritte.

### 00:14 – Eigene Idee: Daten dauerhaft behalten (IDEEN Nr. 56)
- **Was:** Nach dem Speichern einer Fahrt bzw. nach einem Import bittet die App den Browser um dauerhaften Speicher
  (`navigator.storage.persist()`). Ohne das dürfen Safari/Chrome IndexedDB bei Platzmangel räumen – für eine App,
  deren Daten nur lokal liegen, das größte Risiko. In den Einstellungen unter „Daten“ steht ehrlich, ob der Browser
  die Daten dauerhaft behält, sonst die Empfehlung, ab und zu zu exportieren. Kein Nachfragen beim Start.
- **Tests:** `persist.test.ts` (fragt nur wenn nötig, wirft nie). Headless-Chrome gewährt es nicht → Hinweis
  „darf löschen“ sichtbar (Screenshot). Als installierte PWA gewährt Chrome es meist automatisch.
- **Screenshot:** `docs/screenshots/nachtschicht/settings-data-kept-{light,dark}.png`

### 00:17 – P1: KlimaTicket-Rechner
- **Was:** Einstellungen → „KlimaTicket“: An/Aus, Preis, gültig ab/bis (bis = automatisch ein Jahr). Im Pass die Karte
  „Hat sich gelohnt?“: Urteil als Satz („Noch 50 €, bis es sich lohnt“ / „Ja: rund 312 € gespart“), Ticketpreis gegen
  geschätzte Einzeltickets als zwei Balken, Zahl der Fahrten, Zeitraum, Hinweis „Schätzung“. Gezählt werden nur
  Fahrten in Österreich im Gültigkeitszeitraum mit Bahn/Bus/Tram/U-Bahn. Kein Preis vorgeschlagen.
- **Annahmen:** `docs/klimaticket.md` (Fragen oben).
- **Tests:** `klimaTicket.test.ts` (Modi, Ausland, Zeitraum inkl. Mitternacht in Wiener Zeit, Jahresende). 114 grün.
- **Screenshots:** `docs/screenshots/nachtschicht/klimaticket-{settings,card}-{light,dark}.png`

### 00:18 – Eigene Idee: Erste Male (IDEEN Nr. 48)
- **Was:** Neue Profil-Sektion „Erste Male“: Zeitleiste mit der ersten Fahrt, dem ersten Mal je Verkehrsmittel und dem
  ersten Mal in jedem Land (Ort + Datum). Erscheint ab zwei Einträgen. Logik in `src/lib/firsts.ts`.
- **Tests:** `firsts.test.ts` (Reihenfolge, Demo-Fahrten zählen nicht, erste Fahrt gleich ins Ausland). 117 grün.
- **Screenshots:** `docs/screenshots/nachtschicht/firsts-{light,dark}.png`

### 00:22 – P1: Transitly Wrapped (+ Idee 14 Netz-Schattenriss)
- **Was:** Im Pass unter der großen Zahl „Dein 2026 als Story“ (gewähltes Jahr, bei „Gesamt“ das neueste). Öffnet fünf
  Story-Bilder 1080×1920 zum Wischen: Titel mit Netz-Schattenriss des Jahres, Karte aller Strecken, Zahlen
  (km, Zeit an Bord, Fahrten, CO₂), Lieblinge (Linie, Strecke, Halt), Rhythmus (Fahrtyp, Tageszeit-Uhr, liebster
  Wochentag). „Alle teilen“ (System-Teilen mit allen Dateien) bzw. „Bilder sichern“. Offline per Canvas, hell/dunkel.
- **Technik:** Daten in `src/lib/wrapped.ts`, Canvas-Helfer jetzt gemeinsam mit der Fahrt-Karte
  (`ShareCard/canvas.ts`), gemeinsame Projektion für mehrere Strecken (`fitTracks`). Einzahl/Mehrzahl („1 Land“).
- **Tests:** `wrapped.test.ts` (Kalenderjahr in Ortszeit, Demo-Fahrten, Fahrtyp, Lieblingslinie), `fitTracks`. Alle
  zehn Bilder (5 × hell/dunkel) angesehen.
- **Screenshots:** `docs/screenshots/nachtschicht/wrapped-{button,dialog}-{light,dark}.png`, `wrapped-1…5-{light,dark}.png`

### 00:25 – Eigene Idee: Duplikat-Warnung (IDEEN Nr. 53)
- **Was:** Beim Speichern prüft die App, ob dieselbe Fahrt schon da ist (Abfahrt ±5 min, Start und Ziel gleich oder
  ≤ 500 m auseinander – also auch, wenn derselbe Halt einmal aus Transitous und einmal aus OSM kommt). Dann fragt sie
  „Schon gespeichert? … Trotzdem noch einmal speichern?“ statt still doppelt zu speichern. Abbrechen lässt das
  Formular stehen. Gilt für Verbindungen und manuelle Fahrten; offline genauso.
- **Technik:** `src/lib/duplicates.ts` (rein, getestet), Hook `useDuplicateGuard`; `ConfirmDialog` kann jetzt auch
  einen neutralen statt roten Bestätigungsknopf.
- **Tests:** `duplicates.test.ts` (andere Quelle, andere Zeitzonen-Schreibweise, Rückfahrt, Demo). Im Browser offline
  durchgeklickt: Dialog erscheint, „Trotzdem speichern“ speichert (2 → 3 Fahrten).
- **Screenshot:** `docs/screenshots/nachtschicht/duplicate-{light,dark}.png`

### 00:34 – P1: Check-in mit einem Tipp, Teil 1 (Tafel → Ausstieg → speichern)
- **Was:** „Ich fahre jetzt“ öffnet den Check-in: „Haltestellen in meiner Nähe“ (Standort nur auf Tipp, einmal, nicht
  gespeichert) oder Suche → Abfahrtstafel (−10 bis +60 min, Echtzeit wenn vorhanden, Ausfälle leise) → Abfahrt
  antippen → „Wo steigst du aus?“ → gespeichert wird nur der gefahrene Abschnitt mit seinen Halten und dem
  ausgeschnittenen Gleisverlauf. Duplikat-Schutz gilt auch hier. Die alte Verbindungssuche und „Manuell eintragen“
  bleiben über einen Link erreichbar (auch offline).
- **Datenqualität:** Transitous liefert dieselbe Abfahrt aus mehreren Feeds (ÖBB, DELFI, Trenitalia; teils in
  Großbuchstaben oder mit „62N“ als Linie). Die Tafel fasst sie zusammen: in Villach aus 10 Zeilen 5 echte Abfahrten,
  NJ 236 (Stuttgart) und NJ 40236 (Wien) bleiben getrennt. Getestet mit aufgezeichneten Antworten
  (`src/providers/__fixtures__/checkin/`, 3 Anfragen, mit Pausen).
- **Bug gefunden und behoben:** Der gemeinsame HTTP-Cache gab einem zweiten Aufrufer ein bereits abgebrochenes
  Request-Promise zurück → „Das hat nicht geklappt“, obwohl alles da war (in React StrictMode immer, in Produktion bei
  schnellem Hin und Her). Jetzt fragt ein Aufrufer, der die Antwort noch will, neu an (`http.test.ts`).
- **Tests:** `checkIn.test.ts` (Tafel, Zusammenfassen, Busse nicht verschmelzen, Abschnitt Villach → Linz mit Halten
  und Track), `http.test.ts`. Im Browser mit Fixtures und simuliertem Standort Villach durchgeklickt, hell + dunkel.
- **Screenshots:** `docs/screenshots/nachtschicht/checkin-{start,nearby,board,alight,saved}-{light,dark}.png`
- **Teil 2 offen:** aktive Fahrt im Live-Activity-Stil (Countdown, Fortschritt, nächster Halt, „Aussteigen“),
  übersteht Neustart.

### 00:35 – Eigene Idee: Heute vor einem Jahr (IDEEN Nr. 2)
- **Was:** Gab es an diesem Kalendertag in einem früheren Jahr Fahrten, zeigt die Startseite über „Letzte Fahrten“ die
  Sektion „Heute vor einem Jahr“ (bzw. „vor 3 Jahren“, das jüngste passende Jahr) mit diesen Fahrten zum Antippen.
  Tag in Ortszeit der Abfahrt; Demo-Fahrten nie. Logik `src/lib/onThisDay.ts`.
- **Tests:** `onThisDay.test.ts` (jüngstes Jahr, heutiger Tag zählt nicht, Ortszeit über Mitternacht). 132 grün.
- **Screenshot:** `docs/screenshots/nachtschicht/on-this-day-{light,dark}.png`
- **Gesehen, offen:** Auf der Übersichtskarte wird „Spittal an der Drau“ am linken Rand abgeschnitten → nächste Bug-Runde.

### 00:38 – P1: Check-in, Teil 2 – die aktive Fahrt (P1 damit komplett)
- **Was:** Ein Tipp auf die Abfahrt = eingecheckt. Auf der Startseite erscheint die Live-Karte: „Eingecheckt“ (Akzentfarbe,
  wie DESIGN.md sie für Live vorsieht), Linie → Ziel, „Abfahrt in 7 min“ / „Nächster Halt: Salzburg“ / „Angekommen in
  Linz“, Ankunftszeit und Restzeit, Fortschrittsbalken. „Ausstieg wählen/ändern“ (Halteliste), „Aussteigen“ speichert
  den gefahrenen Abschnitt (am gewählten Halt, sonst am Halt, an dem der Zug laut Fahrplan gerade steht bzw. zuletzt
  war), „Check-in verwerfen“. Countdown läuft alle 30 s weiter.
- **Neustart-fest:** Die aktive Fahrt liegt im Dexie-Einstellungsspeicher (Key/Value, kein Schema-Wechsel). Im Test:
  eingecheckt, Ausstieg gewählt, Seite neu geladen, Uhr 1 h 22 min vorgespult → Karte zeigt den richtigen Halt.
- **Tests:** `liveRide.test.ts` (Countdown, nächster Halt, Fortschritt, Aussteigen im Bahnhof / zwischen Halten / vor
  Abfahrt). Browser mit simulierter Uhr und Standort, hell + dunkel. 135 grün.
- **Screenshots:** `docs/screenshots/nachtschicht/live-{before,choose,riding,saved}-{light,dark}.png`
- **Frage:** Wer zwischen zwei Halten „Aussteigen“ tippt, bekommt den nächsten erreichbaren Halt gespeichert (man kann
  nicht zwischen Halten aussteigen; meist tippt man kurz vor dem Halt). Passt das so?

### 00:38 – Ideen-Ritual, Runde 3
- 30 neue Ideen (Nr. 65–94) in `IDEEN.md`, rund um Live-Fahrt, Erzählen, Karte, Qualität, Labor; zwei verworfen
  (Audio-Aufnahmen, Offline-Fahrpläne). Favoriten: Fehlerseite, Verkehrsmittel raten, Betreiber aufräumen,
  Live-Punkt auf der Karte, Pendler-Kalender, Zeitraffer (Labor).

### 00:40 – Eigene Idee: Fehlerseite (IDEEN Nr. 86) + Härtung
- **Was:** Stürzt die App beim Zeichnen ab, erscheint statt eines weißen Bildschirms eine ruhige Seite: „Da ist etwas
  schiefgelaufen – deine Fahrten sind sicher auf diesem Gerät“, „Neu laden“, „Fahrten exportieren“, Fehlertext unter
  „Details“ (`ErrorBoundary` um die App, innerhalb der Übersetzung).
- **Bug gefunden und behoben:** Zum Testen habe ich einen kaputten `activeRide`-Eintrag in IndexedDB geschrieben. Das hat
  die App bei *jedem* Start abstürzen lassen – man wäre nie mehr hineingekommen. Die Live-Karte prüft den gespeicherten
  Wert jetzt (`isActiveRide`), ignoriert Kaputtes und räumt es auf.
- **Tests:** `liveRide.test.ts` (gültig/ungültig). Browser: kaputter Eintrag → vorher Fehlerseite, jetzt normaler Start.
- **Screenshot:** `docs/screenshots/nachtschicht/error-screen-{light,dark}.png` (aufgenommen vor der Härtung)

### 00:41 – P2/Qualität: Namen am Kartenrand
- **Bug:** Auf der Übersichtskarte wurde „Spittal an der Drau“ am linken Rand abgeschnitten: Bei Kollisionen fiel das
  Label auf die Außenseite zurück. Jetzt bekommen Punkte im äußeren Viertel des Ausschnitts nie die Außenseite (lieber
  oben/unten oder gar nicht als halb). Dazu: `useLab` übersteht einen kaputten gespeicherten Labor-Wert.
- **Screenshot:** `docs/screenshots/nachtschicht/labels-edge-{light,dark}.png`

### 00:41 – Pause: Nutzungslimit erreicht
- **Stand:** Alles bis hierher ist committet und gepusht (letzter Commit: Labels am Kartenrand). P0 und P1 sind
  komplett. Nicht begonnen: Idee 81 „Betreibernamen aufräumen“ (nur Anzeige in `TripSummary`, z. B. „OEBB
  Personenverkehr AG Kundenservice“ → „ÖBB“).
- **Als Nächstes:** 81 Betreiber, 82 Verkehrsmittel raten, dann P2 (Fahrten bearbeiten, Favoriten in der Suche,
  Onboarding, Barrierefreiheit). Ab 10:00 MORGENBERICHT.md und Draft-PR.

### 03:42 – Eigene Idee: Betreibernamen (IDEEN Nr. 81)
- **Was:** Im Fahrtblatt steht jetzt „ÖBB“ statt „OEBB Personenverkehr AG Kundenservice“. Kleine Tabelle bekannter
  Betreiber (ÖBB, Wiener Linien, DB, SBB, Trenitalia, WESTbahn, Postbus, Graz Linien, …), sonst werden Rechtsformen
  und „Kundenservice“ entfernt. Nur Anzeige – gespeicherte Daten bleiben unverändert. `src/lib/operators.ts`.
- **Tests:** `operators.test.ts`. Browser hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/operator-{light,dark}.png`

### 03:47 – P2: Fahrten bearbeiten
- **Was:** Stift-Knopf in der Fahrtansicht (nur echte Fahrten). Einteilige Fahrten: Verkehrsmittel, Datum, Abfahrt,
  Ankunft, Linie. Mehrteilige: nur Notiz (Zeiten kommen aus dem Fahrplan). Neu für alle: eine **Notiz**, kursiv im
  Fahrtblatt. Neues Feld `note` (+ `editedAt`) ist nicht indiziert → keine Schema-Änderung, Export enthält es.
- **Stimmig bleiben:** Eine neue Abfahrt verschiebt alle Zeiten (Etappe, Halte) um denselben Betrag; eine unveränderte
  Ankunft wandert mit; eine Ankunft „vor“ der Abfahrt gilt als nächster Tag (Nachtzug).
- **Bug unterwegs gefunden:** Erst bekam man beim Verschieben der Abfahrt um 1 min eine 24-h-Fahrt (alte Ankunft lag
  „vorher“). Behoben, mit Test.
- **Tests:** `editTrip.test.ts` (5). Browser: Döbriach → Spittal auf Bus, 07:42–08:15, Notiz – hell + dunkel.
- **Screenshots:** `docs/screenshots/nachtschicht/edit-{form,saved}-{light,dark}.png`

### 03:48 – Eigene Idee: Verkehrsmittel raten (IDEEN Nr. 82, Bug-Hunt-Fund)
- **Was:** Das manuelle Formular stand immer auf „Zug“, auch bei zwei Bushaltestellen. Jetzt merkt sich die Suche, was
  einen Halt bedient (Transitous liefert das mit, beim Zusammenführen mit OSM bleibt es erhalten), und das Formular
  wählt ein Verkehrsmittel, das beide Halte gemeinsam haben (Zug vor U-Bahn vor Tram vor Bus). Ohne Angaben: zwei
  einfache Haltestellen = Bus. Wer selbst wählt, behält seine Wahl. `src/lib/guessMode.ts`.
- **Tests:** `guessMode.test.ts`; Such-Matrix (Fixtures) unverändert grün. Browser mit echter Suche (wenige Anfragen):
  Villach Markthalle → Congress Center = Bus.
- **Screenshot:** `docs/screenshots/nachtschicht/guess-bus-{light,dark}.png`

### 03:49 – P2: Zuletzt genutzte Haltestellen in der Suche
- **Was:** Ein leeres Suchfeld zeigt unter „Zuletzt genutzt“ bis zu fünf eigene Halte (zuletzt benutzt zuerst, bei
  Gleichstand die häufigeren; Demo-Fahrten zählen nicht). Kommt aus IndexedDB, also auch offline. Nur solange das Feld
  den Fokus hat. `src/lib/recentStops.ts`, `src/hooks/useRecentStops.ts`.
- **Tests:** `recentStops.test.ts`. Browser offline: Liste erscheint, Tipp übernimmt „Wien Hauptbahnhof“ – hell + dunkel.
- **Offen:** Echte Favoriten (anheften) habe ich nicht gebaut – „zuletzt genutzt“ deckt den Alltag ab, ohne neue UI.
- **Screenshot:** `docs/screenshots/nachtschicht/recent-stops-{light,dark}.png`

### 03:50 – Ideen-Ritual Runde 4 + Eigene Idee: Umstiegszeit (IDEEN Nr. 95)
- **Ritual:** 34 neue Ideen (95–128) in IDEEN.md, Favoriten: Umstiegszeit, Onboarding, leere Zustände, Rückfahrt, Rekorde.
- **Was:** Zwischen zwei Etappen steht jetzt „Umstieg in Spittal · 12 min“; unter 5 min „nur 3 min“, fett in der
  Textfarbe (nicht im Live-Akzent). Ohne bekannte Ankunft bleibt es beim alten Text. `src/lib/transfers.ts`.
- **Tests:** `transfers.test.ts`. Browser: Bus 5110 → S1 mit 3 min Umstieg – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/transfer-{light,dark}.png`

### 03:52 – P2: Onboarding beim ersten Start
- **Was:** Drei ruhige Seiten (Was die App kann · Bleibt auf dem Gerät, ohne Konto · Standort nur bei „Ich fahre
  jetzt“). Text unten in Daumennähe, „Überspringen“ jederzeit. Erscheint nur, solange nichts gespeichert ist und die
  neue Einstellung `welcomedAt` leer ist – wer schon Fahrten hat, sieht es nie. Neues `loaded` im Settings-Kontext
  verhindert ein Aufblitzen, bevor IndexedDB antwortet.
- **Browser:** Seite 1 und 3 hell + dunkel; nach „Los geht’s“ + Neuladen bleibt es zu.
- **Screenshots:** `docs/screenshots/nachtschicht/welcome-{1,3}-{light,dark}.png`

### 04:02 – Eigene Idee: Rückfahrt in einem Tipp (IDEEN Nr. 111)
- **Was:** Am Ende des Fahrtblatts „Rückfahrt nachtragen“: öffnet „Neue Fahrt“ mit vertauschten Halten und der
  aktuellen Zeit (nicht bei Demo-Fahrten). `src/lib/returnTrip.ts`.
- **Aufgeräumt:** App.tsx war über 150 Zeilen – Nachtragen und Check-in leben jetzt im Hook `useAddFlow` (133 Zeilen).
  Regression: Check-in → Live-Fahrt → Aussteigen läuft im Browser weiter durch.
- **Tests:** `returnTrip.test.ts`. Browser: Villach → Wien → Formular Wien Hauptbahnhof → Villach Hbf – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/return-trip-{light,dark}.png`

### 04:04 – P2: Barrierefreiheit
- **Geprüft:** Kontraste aus den Tokens (gedämpfter Text: hell 4,7:1 / 5,3:1, dunkel 6,7:1 / 6,1:1 – AA ok), alle 18
  Icon-Knöpfe haben Namen, `lang` folgt der Sprache, Fahrten sind echte Buttons.
- **Behoben:** (1) Einblend-Animationen mit festen Dauern ignorierten „Bewegung reduzieren“ → globales Sicherheitsnetz
  in `index.css`. (2) Eingabefelder hatten nur 1 px Fokusrand → 2-px-Ring. (3) Suchtreffer per Tastatur nur blass
  hinterlegt → zusätzlich Fokus-Kontur. (4) Screenreader hörten „Suche…/offline/keine Treffer“ nicht → `role=status`.
  (5) Karte hat jetzt einen Namen („Karte deiner Fahrten“).
- **Browser:** reduzierte Bewegung emuliert (Panel in ~30 ms da), nur Tastatur, hell + dunkel.
- **Offen/Frage:** Ein automatischer axe-Durchlauf bräuchte ein zusätzliches Paket – nicht installiert (vorsichtig).
- **Screenshot:** `docs/screenshots/nachtschicht/a11y-focus-{light,dark}.png`

### 04:05 – Eigene Idee: Rekorde (IDEEN Nr. 96)
- **Was:** Neue Profil-Karte „Rekorde“: weiteste Fahrt, am längsten unterwegs, früheste und späteste Abfahrt
  (Ortszeit der Abfahrtsstation, der Tag wechselt um 03:00 – ein Nachtbus um 00:40 ist „spät“), vollster Tag (ab 2
  Fahrten). Tipp öffnet die Fahrt. Erst ab zwei echten Fahrten. `src/lib/records.ts`.
- **Tests:** `records.test.ts` (3). Browser mit 50+ Fahrten, Tipp öffnet Villach → Wien – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/records-{light,dark}.png`

### 04:07 – P2: Leere Zustände und Fehlermeldungen
- **Bug:** Offline zeigte die *Verbindungs*suche „Die Stationssuche braucht Internet“ – falscher Text, und nur ein
  kleiner Link führte weiter. Jetzt: Karte „Gerade kein Netz“ bzw. „Der Fahrplan antwortet nicht“ mit Erklärung und
  großem „Fahrt selbst eintragen“ (Start, Ziel, Datum bleiben ausgefüllt).
- **Texte:** „Keine Haltestelle gefunden“ gibt jetzt einen Tipp (Ortsname dazu); „Etwas ist schiefgelaufen“ ersetzt.
- **Durchgesehen, passt schon:** leerer Pass (eigener Leerzustand), leeres Profil (gesperrte Abzeichen erklären sich),
  Startseite (Beispielfahrten + Hinweis), Check-in ohne Netz.
- **Screenshot:** `docs/screenshots/nachtschicht/offline-connections-{light,dark}.png`

### 04:08 – Eigene Idee: Kalender der Fahrtage (IDEEN Nr. 94/100)
- **Was:** Im Pass neue Karte „Kalender“: das Jahr als 12 kleine Monatskalender, jeder Tag mit Fahrt gefüllt
  (1 / 2 / 3+ Fahrten in drei Stufen der Textfarbe). Folgt dem Jahresfilter; bei „Gesamt“ das neueste Jahr.
  Tage in Ortszeit der Abfahrtsstation. Statt GitHub-Streifen (53 Wochen wären auf 375 px 5 px klein).
- **Tests:** `rideDays.test.ts` (Ortszeit über Mitternacht/Jahreswechsel, Montag-zuerst-Raster). Browser hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/calendar-{light,dark}.png`

### 04:09 – P2: Performance – MapLibre wieder aus dem App-Shell
- **Bug (von mir, Replay-Runde):** `TripReplay` importierte `reducedMotion` aus `TripMap/camera.ts` – das zog
  MapLibre (~1 MB) statisch ins Haupt-Bundle, obwohl die Karte per `lazy()` geladen wird.
- **Fix:** `reducedMotion` liegt jetzt in `src/lib/motion.ts`. Haupt-Bundle **1.592 kB → 562 kB** (gzip 451 → 177 kB);
  MapLibre lädt erst mit der ersten Karte (eigener Chunk, 1.033 kB). Rest im Haupt-Bundle: v. a. react-dom und Dexie.
- **Wächter:** `src/lib/bundle.test.ts` schlägt an, sobald Code außerhalb von `components/TripMap/` MapLibre zur
  Laufzeit importiert (gegen den alten Stand geprüft: findet `TripReplay.tsx`).
- **Browser:** Übersichts- und Detailkarte laden wie vorher (hell + dunkel).
- **Nachtrag:** Der erste Commit dieser Runde (9ddff9b) ging durch, obwohl `npm run build` am neuen Test scheiterte
  (`node:fs` ohne Node-Typen) – meine Befehlskette brach nicht ab. Sofort korrigiert: der Test liest die Quellen jetzt
  per `import.meta.glob`. Commits hängen ab jetzt per `&&` an Build, Lint und Tests.

### 04:12 – Eigene Idee: Live-Punkt auf der Karte (IDEEN Nr. 68/102)
- **Was:** Eingecheckt zeigt die Startkarte einen Punkt in der Live-Farbe, wo der Zug laut Fahrplan gerade ist:
  am Einstiegshalt bis zur Abfahrt, dazwischen entlang des echten Gleisverlaufs (zeitlich zwischen zwei Halten
  interpoliert), steht beim Halt, solange der Zug dort wartet. Alle 10 s neu. `src/lib/livePosition.ts`,
  `components/LiveRide/LiveDot.tsx` (über `onMap`, MapLibre nur als Typ – Bundle-Wächter grün).
- **Tests:** `livePosition.test.ts` (vor Abfahrt, unterwegs > 30 km von beiden Halten, Halt in Salzburg).
  Browser: Check-in NJ 40236 mit Fixtures, +65 min → Punkt zwischen Villach und Salzburg – hell + dunkel.
- **Idee für später:** Karte beim Einchecken auf die Fahrt schwenken (nicht gebaut, vorsichtig).
- **Screenshot:** `docs/screenshots/nachtschicht/live-dot-{light,dark}.png`

### 04:19 – P2: CSV-Import mit Vorschau
- **Was:** Einstellungen → Daten → „Aus Tabelle importieren (CSV)“. Komma oder Semikolon, Anführungszeichen, BOM;
  Spalten werden an deutschen/englischen Namen erkannt (von/from/origin, nach/to/destination, datum, abfahrt –
  auch als Zeitstempel –, ankunft, verkehrsmittel, linie, notiz). Vorschau der ersten 5 Zeilen, unlesbare Zeilen
  werden gezählt. Beim Import: jeder Haltestellenname **einmal** gesucht, **eine Suche pro Sekunde**, bereits
  gespeicherte Fahrten (gleiche Zeit/gleicher Ort) und Doppelte in der Datei übersprungen, Notiz übernommen.
  Strecken bleiben gestrichelt (kein Massen-Routing); „Strecke ergänzen“ geht je Fahrt.
  `src/lib/{csv,csvTrips,csvImport}.ts`, `components/CsvImport/*`. Neues Token `--font-mono` (DESIGN.md).
- **Unterwegs gefunden:** (1) Die Übersichtskarte rahmte nur beim ersten Trip neu – bei einem Import lagen spätere
  Fahrten außerhalb. Jetzt rahmt sie neu, wenn sich die Zahl der Fahrten ändert. (2) Am Rand wich ein langes Label
  nach oben *zentriert* aus und ragte hinaus – am Rand laufen oben/unten jetzt nach innen.
- **Tests:** `csvTrips.test.ts` (4), `csvImport.test.ts` (2, mit Fake-Suche: Takt, Duplikate, Unbekannte).
  Browser mit echter Suche (3 Namen): 3 importiert, 1 Zeile übersprungen – hell + dunkel.
- **Frage:** Träwellings Exportformat ist nicht öffentlich dokumentiert (Websuche ergebnislos). Hast du eine
  Beispieldatei? Dann ergänze ich die Spaltennamen. Bis dahin: allgemeines CSV.
- **Beobachtung:** Im dunklen Lauf lag der Spittal-Punkt nach dem Import knapp am Kartenrand (Label aber ganz).
- **Screenshots:** `docs/screenshots/nachtschicht/csv-{pick,preview,done,home}-{light,dark}.png`

### 04:24 – Ideen-Ritual Runde 5 + Eigene Idee: Strecken für alle ergänzen (IDEEN Nr. 133)
- **Ritual:** Backlog P0–P2 ist komplett. 32 neue Ideen (129–160), Favoriten: Strecken für alle, Schwenk beim
  Einchecken, Tag-Ansicht im Kalender, Schnellnotiz nach dem Aussteigen, Offline-Starttest, Fahrt duplizieren.
- **Was:** Einstellungen → Daten: „{n} Fahrten sind noch gestrichelt gezeichnet · Strecken ergänzen“. Nacheinander,
  **eine Fahrt pro Sekunde**: erst der Fahrplan (Halte + Gleis), sonst die Straßenroute; jede Verbesserung wird sofort
  gespeichert; „Anhalten“ jederzeit; ohne Netz Stopp mit ehrlicher Meldung. Macht den CSV-Import rund.
  `src/lib/enrichAll.ts`, `components/BulkRoutes/BulkRoutes.tsx`.
- **Tests:** `enrichAll.test.ts` (3). Browser mit echtem Fahrplan: CSV mit 2 Fahrten nächste Woche → „Fertig: 2 Strecken
  ergänzt“; mit März-Daten → 0 ergänzt, ehrliche Erklärung (Transitous antwortet 400 außerhalb des Fensters – das
  erscheint als Netzwerkfehler in der Browser-Konsole, wie schon beim einzelnen „Strecke ergänzen“).
- **Beobachtung:** Die Suche nach „Spittal-Millstättersee“ traf eine FlixBus-Haltestelle statt des Bahnhofs (Such-
  Ranking, nicht neu). Für den CSV-Import wäre „Bahnhof bevorzugen, wenn Verkehrsmittel Zug“ eine Verbesserung.
- **Screenshots:** `docs/screenshots/nachtschicht/bulk-routes-{offer,done}-{light,dark}.png`

### 04:26 – Bug-Runde: Bahnhof statt FlixBus-Halt
- **Bug:** Die Suche nach „Spittal-Millstättersee“ führte zur FlixBus-Haltestelle neben dem Bahnhof. Ursache: Transitous
  liefert beide; beim Zusammenführen naher Treffer gewann einfach die ID des zuerst gelisteten. Folge: Zugfahrten
  wurden vom Busbahnsteig aus geplant (betrifft Suche, Nachtragen und CSV-Import).
- **Fix:** Beim Zusammenführen gewinnt die Identität des größeren Halts (Rang, dann mehr Verkehrsmittel). Der CSV-Import
  wählt zusätzlich den Treffer, der das Verkehrsmittel der Zeile bedient. Plural „1 Fahrt importieren“ korrigiert.
- **Tests:** Regressionstest in `stops.test.ts` (gegen den alten Stand geprüft: rot), `csvImport.test.ts` +1.
  Such-Matrix unverändert grün. Browser mit echter Suche: Ziel ist jetzt `…Pat:42:2128` (ÖBB-Bahnhof).

### 04:27 – Eigene Idee: Tag-Ansicht im Kalender (IDEEN Nr. 143)
- **Was:** Gefahrene Tage im Kalender sind jetzt Knöpfe (nur die, nicht alle 365 – für Screenreader). Tipp markiert den
  Tag mit einem Ring und zeigt seine Fahrten darunter; Tipp auf eine Fahrt öffnet sie; nochmal tippen schließt.
- **Browser:** 1. August → Döbriach → Spittal, öffnet die Fahrt – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/calendar-day-{light,dark}.png`

### 04:28 – Qualität: Offline-Start am Produktions-Build geprüft (IDEEN Nr. 154)
- **Geprüft** (Regel 2) mit `npm run build` + Preview: einmal online laden (Service Worker übernimmt: ja), 31 Fahrten
  importieren, Netz aus, neu laden → Startseite mit allen Fahrten und Zahlen, Pass, Karte samt Linien und Labels
  (Kacheln aus dem Cache, Schrift gebündelt). Keine Seitenfehler; nur erwartete Netzfehler in der Konsole.
- **Kein Code geändert.** Screenshot: `docs/screenshots/nachtschicht/offline-start-{light,dark}.png`

### 04:29 – Eigene Idee: Karte schwenkt beim Einchecken (IDEEN Nr. 129)
- **Was:** Eingecheckt dreht die Startkarte einmal auf die gebuchte Strecke (auch wenn du den Ausstieg änderst) und
  zeichnet sie dünn in der Live-Farbe (Gleisverlauf aus dem Fahrplan), der Live-Punkt sitzt darauf. Reduzierte
  Bewegung: ohne Flug. `rideTrack` in `src/lib/livePosition.ts`, Kamera in `LiveDot.tsx`.
- **Tests:** `livePosition.test.ts` +1 (Strecke beginnt am Einstieg, endet am Ausstieg). Browser hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/live-framed-{light,dark}.png`

### 04:31 – Eigene Idee: Schnellnotiz nach dem Aussteigen (IDEEN Nr. 158)
- **Was:** Nach „Aussteigen“ erscheint auf der Startseite statt der Live-Karte „Fahrt gespeichert · Villach → Salzburg“
  mit einer Zeile für die Erinnerung („Sternenhimmel über dem Pass Lueg“). „Nicht jetzt“ schließt ohne Änderung.
  Die Notiz landet im Feld `note` der Fahrt (wie beim Bearbeiten). `components/RideNote/*`.
- **Browser:** Check-in → Aussteigen → Notiz → in IndexedDB gespeichert, Karte weg – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/ride-note-{light,dark}.png`

### 04:33 – Aufräumen: TripMap unter 150 Zeilen
- **Was:** `TripMap.tsx` (211 Zeilen, seit Längerem offen) aufgeteilt: Kamera (Rahmen, erste Ansicht vom Globus, neu
  rahmen bei mehr/weniger Fahrten, Flug zur Fahrt, Label-Seiten) → `useTripCamera.ts`; Kartenerzeugung (Optionen,
  leise Offline-Fehler, Antippen von Halten und Linien) → `createTripMap.ts`. TripMap jetzt 142 Zeilen. Kein
  Verhalten geändert.
- **Regression im Browser:** Übersicht rahmt und beschriftet wie vorher; Tipp auf die Linie bei Graz öffnet Villach →
  Wien; Detailkarte gleich – hell + dunkel. Bundle-Wächter grün.

### 04:35 – Eigene Idee: Gleiche Strecke nochmal (IDEEN Nr. 132)
- **Was:** Am Ende des Fahrtblatts jetzt „Nachtragen: Rückfahrt · Gleiche Strecke“ – zweiteres öffnet „Neue Fahrt“ mit
  denselben Halten und der aktuellen Zeit (Pendeln ohne Tippen). `tripStops` in `src/lib/returnTrip.ts`.
- **Tests:** `returnTrip.test.ts` +1. Browser: Formular Villach Hbf → Wien Hauptbahnhof – hell + dunkel.
- **Screenshots:** `docs/screenshots/nachtschicht/log-again-{light,dark}.png`

### 04:45 – Bug-Runde: echter Durchlauf mit Live-Daten
- **Durchlauf:** Neue Fahrt suchen (Villach → Klagenfurt), Verbindung wählen, speichern – mit echter Transitous-Suche
  (wenige Anfragen). Keine App-Fehler in der Konsole. Dabei gefunden:
- **Bug 1 – Linie schien vor den Halten zu enden:** Labels standen „zur Mitte hin“ direkt neben dem Punkt, bei Ost-West-
  Strecken also genau auf der Linie; ihr Halo verdeckte sie. Jetzt zuerst schräg oben/unten (wie auf Netzplänen) –
  Linien laufen sichtbar bis an die Punkte, im Detail passen sogar mehr Namen (DESIGN.md: „Map labels“).
- **Bug 2 – Rand-Punkt nach Import (die Beobachtung von vorhin, jetzt verstanden):** Fahrten und Stationen kommen aus
  zwei Live-Abfragen; eine neue Fahrt kam manchmal eine Darstellung *vor* ihrer Station an, dann wurde ohne sie
  gerahmt und nie nachgerahmt (Spittal bei x = 1 px). Der Rahmen-Schlüssel zählt jetzt die Punkte mit (x = 40 px =
  Innenabstand). Damit das den Flug zur gerade gespeicherten Fahrt nicht zurückholt: 5 s Ruhe nach einem Flug, und der
  Flug verfeinert sich, sobald die Stationen da sind. Geprüft: mit vorhandenen Fahrten bleibt die Ansicht nach 8 s auf
  Villach–Klagenfurt.
- **Bug 3 – „0h27“:** Dauern unter einer Stunde auf der Verbindungstafel jetzt „27 min“ (ab 1 h weiter „4h17“). Test.
- Außerdem geprüft, ohne Befund: i18n en/de deckungsgleich (Typen erzwingen es), alle dynamischen Schlüssel vorhanden.
- **Screenshots:** `docs/screenshots/nachtschicht/labels-diagonal-{light,dark}.png`, `labels-detail-{light,dark}.png`

### 04:47 – Eigene Idee: Sicherungs-Erinnerung (IDEEN Nr. 145)
- **Warum:** Alles liegt nur auf dem Gerät – ein verlorenes Handy oder ein Browser, der Speicher räumt, und die Fahrten
  wären weg. Schützt Nutzerdaten, ohne Konto.
- **Was:** Ab 20 neuen Fahrten seit dem letzten Export (oder 20 ohne je einen) leise Karte auf der Startseite:
  „31 neue Fahrten seit deiner letzten Sicherung“ · „Sicherung speichern“ (lädt den JSON-Export) · „Später“ (14 Tage
  Ruhe). Ein JSON-Import zählt als Sicherung der importierten Fahrten. Neue Einstellungen `lastExportAt`,
  `backupSnoozedUntil` (Key-Value, keine Schema-Änderung). Export-Download als `src/lib/downloadBackup.ts` geteilt.
- **Tests:** `backupReminder.test.ts` (2). Browser: nach Import still; mit alter Sicherung Karte → Download
  `transitly-trips-2026-12-11.json` → weg; „Später“ → weg – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/backup-reminder-{light,dark}.png`

### 04:48 – Bug-Rundgang + Eigene Idee: Rollender Zähler (IDEEN Nr. 134)
- **Rundgang** (31 Fahrten, Pass und Profil komplett gescrollt, hell + dunkel): keine optischen Brüche gefunden.
- **Was:** Die große km-Zahl im Pass zählt beim Öffnen in 0,9 s hoch (sanft beschleunigt/abgebremst), danach folgt sie
  direkt (Zeitraum wechseln springt). Reduzierte Bewegung: sofort der Endwert. `src/hooks/useCountUp.ts`.
- **Browser:** nach 350 ms „1.884“, am Ende „6.183“; mit reduzierter Bewegung sofort „6.183“ – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/count-up-{light,dark}.png` (Zwischenstand)

### 04:50 – Ideen-Ritual 6 (Nr. 161–190) + Notizen im Export + „Jänner“
- **Ritual:** 30 Ideen nach dem Rundgang in IDEEN.md (Runde 6). Favoriten: Notizen im Export, Datenschutz-Seite,
  Halte-Detail, „Jänner“, Karten-Alternative für Screenreader, „Wie gestern“.
- **Notizen im Export (Datensicherheit):** geprüft – Export/Import übernehmen ganze Fahrt-Objekte, `note` und
  `editedAt` gehen mit. Jetzt durch einen Rundlauf-Test abgesichert (`backup.test.ts`).
- **„Jänner“:** Deutsche Datumsangaben jetzt österreichisch (`de-AT`: „Jänner“, „Jän.“) – passt zu „Servus!“.
  Zahlen bleiben `de-DE` („6.183“; `de-AT` würde „6 183“ schreiben). Monats-/Wochentagsnamen in Kalender,
  Wochentag-Diagramm und Rückblick laufen über `dateLocale()`. Test.
  **Frage an Johann:** Österreichische Datumsnamen für alle deutschsprachigen Nutzer ok – oder lieber eine Einstellung
  „Deutsch (Österreich/Deutschland)“? Zurückdrehen ist eine Zeile (`DATE_LOCALE` in `format.ts`).
- **Screenshot:** `docs/screenshots/nachtschicht/jaenner-{light,dark}.png`

### 04:51 – Eigene Idee: „Was dieses Gerät verlässt“ (IDEEN Nr. 182)
- **Was:** Unter „Über Transitly“ eine aufklappbare, ehrliche Liste: alles liegt lokal; welcher Dienst wann was bekommt
  (OpenFreeMap: Kacheln; Transitous: Suchbegriffe, Halte/Datum/Zeit; Photon: Suchbegriffe; FOSSGIS: Halte einer
  Busfahrt fürs Straßenrouting); IP-Adresse sehen sie wie jede Website; kein eigener Server. Gegen den Code geprüft
  (Netzaufrufe: `http.ts`, `roadShapes.ts`, `photonStops.ts`, `transitous.ts`, Kartenstil).
- `src/components/PrivacyNote/*`, Texte en + de.
- **Frage an Johann:** Formulierung „es gibt keinen eigenen Server“ – stimmt, solange es kein Hosting mit Logs gibt.
  Beim Hosten (z. B. GitHub Pages) evtl. ergänzen.
- **Screenshot:** `docs/screenshots/nachtschicht/privacy-{light,dark}.png`

### 04:53 – Eigene Idee: „16 Fahrten hier“ (IDEEN Nr. 161, kleine Fassung)
- **Was:** Tippt man auf der Detailkarte auf einen Halt, zeigt das Callout unter Name und Zeit jetzt
  „16 Fahrten hier · seit 16. Oktober 2026“ bzw. „Zum ersten Mal hier“. Gezählt werden echte Fahrten, die dort
  ein-, aus-, umsteigen oder durchfahren (Id, sonst Name – Ids einer Station unterscheiden sich je Quelle).
  `src/lib/stopVisits.ts` + Test (2).
- **Bug nebenbei:** Das Callout war nur halb so breit wie möglich (absolut bei `left: 50%`), Namen wurden schon nach
  „Wien Haupt…“ abgeschnitten. Jetzt `width: max-content` bis zum freien Platz.
- **Beobachtung:** Tippt man genau auf „Wien Meidling“, gewinnt der nahe Endpunkt „Wien Hbf“ – vermutlich gewollt
  (Endpunkte zuerst), aber bei Zoom-Stufe Übersicht etwas grob. Offen.
- **Screenshot:** `docs/screenshots/nachtschicht/stop-visits-{light,dark}.png`

### 04:54 – Eigene Idee: Suche in „Alle Fahrten“ (IDEEN Nr. 163, deckt auch Nr. 130 Notizsuche ab)
- **Was:** „Alle 31 Fahrten anzeigen“ öffnet die Liste mit einem Suchfeld („Halt, Linie oder Notiz“). Sucht über
  Start/Ziel, Halte unterwegs, Linien, Richtung, Betreiber und Notiz; ohne Akzente („worthersee“), alle Wörter in
  beliebiger Reihenfolge („wien villach“). „15 gefunden“ / „Keine Fahrt gefunden“ als Status. „Weniger anzeigen“
  leert die Suche. Die Liste ist jetzt eine eigene Komponente `RecentTrips` (TripsHome kleiner).
- **Tests:** `tripSearch.test.ts` (2). Browser: „spittal“ → 15 Treffer, „zzz“ → keine – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/search-{light,dark}.png`

### 04:55 – Bug-Runde Bundle + Eigene Idee: Karte in Worten (IDEEN Nr. 175)
- **Bundle geprüft:** Haupt-Chunk 589 kB (185 kB gzip) – laut Sourcemap fast nur React-DOM und Dexie; eigener Code
  klein, Daten winzig. MapLibre bleibt im eigenen Chunk. Kein lohnender Schnitt – keine Änderung.
- **Karte für Screenreader:** Die Karte (eine stumme Leinwand) bekommt per `aria-describedby` einen Satz:
  „31 Fahrten zwischen 4 Orten. Alle Fahrten stehen auch als Liste auf dieser Seite.“ bzw. im Detail „Die Strecke von
  Villach Hbf nach Wien Hauptbahnhof. Ihre Halte stehen darunter als Liste.“ `src/lib/mapSummary.ts` + Test (2).
  Im Browser geprüft (Beschreibung je Karte ausgelesen). Unsichtbar → kein Screenshot.
- ~~Beobachtung: Startseiten-Karte bleibt unter dem Detail im Barrierefreiheitsbaum~~ – geprüft, falscher Alarm: die
  verdeckte Seite hat `visibility: hidden` (raus aus dem Baum); mein Test prüfte nur `offsetParent`.

### 04:58 – Eigene Idee: Jahresvergleich im Pass (IDEEN Nr. 164)
- **Was:** Wählt man im Pass ein Jahr, steht unter dem Umschalter ein ruhiger Rückblick aufs Vorjahr. Fair gerechnet:
  im laufenden Jahr „2025 bis zum selben Tag: 1.306 km“, für ein abgeschlossenes Jahr das ganze Vorjahr („2025: …“).
  Ohne Fahrten im Vorjahr keine Zeile. „Gesamt“ behält „Seit 1. August 2025“. Beides jetzt in
  `usePeriodCaption` (Passport schlanker); Logik in `src/lib/yearCompare.ts` + Test (3).
- **Browser:** Testdaten mit 18 Fahrten in 2025 – Zeile stimmt; bei 2025 (kein 2024) keine Zeile – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/year-compare-{light,dark}.png`

### 04:59 – Bug-Runde: alles auf Englisch
- Sprache auf Englisch gestellt, Start, Pass, Profil und Einstellungen komplett gescrollt; automatisch geprüft, ob ein
  Element über die 390 px hinausragt (Karte/Jahres-Chips ausgenommen): **nichts**. Optisch keine Brüche, Plurale
  stimmen („31 trips“, „1 Country“ → „Countries“-Label ok).
- **Screenshot:** `docs/screenshots/nachtschicht/english-passport-light.png`

### 05:01 – Eigene Idee: „Deine Strecken“ beim Nachtragen (IDEEN Nr. 167) + Bug in der Haltesuche
- **Was:** „Fahrt nachtragen“/„Ich fahre jetzt“ zeigen über Von/Nach bis zu drei meistgefahrene Strecken (in ihrer
  Richtung, ab 2×) als kleine Pillen: „Villach → Wien 16×“. Ein Tipp füllt beide Felder; danach verschwinden sie.
  Aus IndexedDB, also auch offline. `src/lib/frequentRoutes.ts` + Test (2), `components/FrequentRoutes/*`,
  `routeStops()` aus `returnTrip.ts` herausgezogen. DESIGN.md: „Shortcut pill“.
- **Bug gefunden und behoben:** `StationSearch` übernahm den Wert nur beim ersten Anzeigen – von außen gesetzte Halte
  blieben als leeres Feld stehen (Wert gesetzt, Text leer). Jetzt folgt der Text einem neu gesetzten Wert; Tippen
  leert weiterhin nur den Wert. Gegenprobe: „Rückfahrt nachtragen“ füllt weiter richtig.
- **Browser:** Pillen → Tipp → „Villach Hbf“ / „Wien Hauptbahnhof“ – hell + dunkel.
- **Screenshots:** `docs/screenshots/nachtschicht/your-routes-{light,dark}.png`

### 05:02 – Eigene Idee: Fahrt als Text kopieren (IDEEN Nr. 169)
- **Was:** Im „Fahrt teilen“-Dialog unter den Knöpfen ein Link „Als Text kopieren“ – für Chats, in denen ein Bild zu
  viel ist. Drei Zeilen aus denselben Daten wie die Karte:
  „Villach → Wien / RJX 638 · Dienstag, 15. Dez. 2026 · 07:13 – 10:47 / 375 km · 3 h 34 min · 52 kg CO₂ gespart“.
  Status „Kopiert“ bzw. „Kopieren nicht möglich“. `shareText()` + Test.
- **Browser:** Zwischenablage ausgelesen, Text stimmt – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/share-text-{light,dark}.png`

### 05:04 – Eigene Idee: Wochentag-Diagramm tippbar (IDEEN Nr. 190)
- **Was:** Jeder Balken in „Fahrten pro Wochentag“ ist ein Knopf (ganze Spalte, `aria-pressed`). Ein Tipp listet
  darunter „Alle Fahrten an einem Sonntag“ (bei mehr als 10: „Die letzten 10 von 45 an einem Montag“); nochmal tippen
  schließt. Gewählt: Balken umrandet, Kürzel unterstrichen – keine Farbe. Leere Tage sind nicht tippbar. Folgt dem
  Zeitraum des Passes.
- **Browser:** Sonntag → 3 Fahrten → Tipp öffnet die Fahrt – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/weekday-pick-{light,dark}.png`

### 05:07 – Bug-Runde: Tastatur und Fokus
- **Geprüft:** Tab-Reihenfolge der Startseite ist logisch (Einstellungen → Karte → Quellen-Links → Aktionen → Fahrten →
  „Alle anzeigen“ → Tab-Leiste). Einstellungen: Escape schließt, Fokus kommt zurück.
- **Bug 1:** Nach dem Öffnen einer Fahrt lag der Fokus im Nichts (`body`). Jetzt startet er auf „Zurück“.
- **Bug 2:** Escape schloss das Fahrt-Detail nicht. Jetzt: Escape schließt erst einen angetippten Halt, dann das
  Detail – nicht, solange ein Dialog/Panel darüber liegt (Teilen, Bearbeiten, Löschen-Bestätigung).
- **Bug 3:** Nach dem Schließen landete der Fokus nicht wieder auf der Fahrt, die man geöffnet hatte – jetzt schon
  (geprüft: 3. Zeile geöffnet → Escape → Fokus auf 3. Zeile).
- **Bug 4:** Die Karten-Leinwand hieß für Screenreader auch auf Deutsch „Map“ (MapLibre-Text) – jetzt
  „Karte deiner Fahrten“ / „Map of your trips“.
- `src/components/TripDetail/useDetailKeyboard.ts`.
- **Offen:** Die Vollbild-Panels (Nachtragen, Bearbeiten, Einchecken) schließen nicht mit Escape – bewusst nicht
  angefasst (dort gehen Eingaben verloren; bräuchte eine Rückfrage). Frage an Johann.
- **Screenshot:** `docs/screenshots/nachtschicht/detail-focus-light.png`

### 05:08 – Eigene Idee: Geplante Fahrt in den Kalender (IDEEN Nr. 170)
- **Was:** Bei Fahrten, die noch bevorstehen, steht im Fahrtblatt „In den Kalender“. Lädt eine .ics-Datei (offline
  erzeugt): Titel „RJX 638 Villach Hbf → Wien Hauptbahnhof“, Ort = Abfahrtshalt, Zeiten in UTC (jeder Kalender zeigt
  sie richtig), bei Umstiegen die Teilstrecken und die Notiz in der Beschreibung; Sonderzeichen nach RFC 5545
  maskiert. Vergangene Fahrten: kein Knopf. `src/lib/ics.ts` + Test (2), `components/CalendarExport/*`.
- **Browser:** Download `transitly-2026-12-15.ics` ausgelesen (DTSTART 06:13Z = 07:13 Wien) – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/calendar-export-{light,dark}.png`

### 05:09 – Labor: Kurzes Vibrieren (IDEEN Nr. 189)
- **Was:** Neues Labor-Experiment, standardmäßig aus: kurzer Impuls beim Einchecken, doppelter, wenn eine Fahrt
  gespeichert ist. Nur Android (iOS Safari erlaubt Websites kein Vibrieren – steht im Text). Fehler/fehlende API
  werden still geschluckt. `src/lib/haptics.ts` + Test (2); in App an Einchecken/Speichern.
- **Screenshot:** `docs/screenshots/nachtschicht/lab-haptics-{light,dark}.png`
- **Nicht geprüft:** echtes Vibrieren (kein Android-Gerät) – nur per Stub im Test.

### 05:10 – Bug-Runde: Produktions-Build offline nach allen neuen Funktionen
- Build neu, Vorschau-Server, Service Worker aktiv, dann offline neu geladen: Start (5 Fahrten, 6.183 km), Suche
  („döbriach“ → 15 gefunden), „Deine Strecken“ beim Nachtragen und der Pass funktionieren ohne Netz. Keine Änderung.

### 05:13 – Bug-Runde: sehr alte Fahrten, Meilen, lange Haltenamen (IDEEN Nr. 218–220)
- Testdaten mit Fahrten aus 1994 und 2003, Einheit Meilen, ein Halt „Klagenfurt am Wörthersee Hauptbahnhof
  (Bahnsteig 1–3)“. Ergebnis: Jahres-Chips „Gesamt 2026 2003 1994“, „Seit 4. November 1994“, Kalender 1994 mit
  einem Fahrtag, Bestwerte („Späteste Abfahrt … 4. November 1994“), Meilen überall, langer Name auf der Karte
  sauber umbrochen. Keine Konsolenfehler. Keine Änderung nötig.
- **Frage an Johann:** Im Meilen-Modus steht „Noch 388 mi bis 1.000 km“ – gemischte Einheiten, laut Code gewollt
  (Abzeichen heißen in km). Ok so, oder Ziel auch in Meilen umrechnen („bis 621 mi“)?
- **Screenshots:** `docs/screenshots/nachtschicht/old-trips-1994-dark.png`, `long-stop-name-light.png`

### 05:14 – Eigene Idee: „Demnächst“ auf der Startseite (IDEEN Nr. 199)
- **Problem vorher:** Geplante Fahrten (14./15. Dez.) standen ganz oben unter „Letzte Fahrten“.
- **Jetzt:** Eigener Abschnitt „Demnächst“ (bis zu 3, früheste zuerst) über „Letzte Fahrten“; dort nur Fahrten, die
  schon abgefahren sind. „Alle 31 Fahrten anzeigen“ + Suche umfassen weiter alles. Demo-Fahrten unverändert.
  `src/lib/upcoming.ts` + Test (2).
- **Frage an Johann:** „km dieses Jahr“, Pass und Abzeichen zählen geplante Fahrten schon mit (war schon vorher so).
  Erst ab Abfahrt zählen? Nicht geändert – betrifft viele Zahlen und Abzeichen-Zeitpunkte.
- **Screenshot:** `docs/screenshots/nachtschicht/coming-up-{light,dark}.png`

### 05:15 – Eigene Idee: Import sagt, was er übersprungen hat (IDEEN Nr. 215)
- **Was:** Der JSON-Import meldet jetzt „3 neue Fahrten importiert. 1 war schon da. 1 Eintrag war unlesbar und wurde
  übersprungen.“ statt nur der Zahl – mit Einzahl/Mehrzahl in beiden Sprachen.
- **Bug nebenbei:** Stand dieselbe Fahrt zweimal in einer Datei, wurde sie zweimal angelegt. Jetzt nur einmal.
- `importDataReport()` in `src/db/backup.ts` (`importData()` bleibt, liefert weiter die Zahl); Test für
  Duplikate (auch in der Datei) und unlesbare Einträge.
- **Browser:** Datei mit 3 neuen, 1 doppelten, 1 kaputten Eintrag zweimal importiert – Meldungen stimmen – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/import-report-{light,dark}.png`

### 05:16 – Eigene Idee: „Deine Halte“ im Profil (IDEEN Nr. 206)
- **Was:** Neuer Abschnitt im Profil zwischen „Zum ersten Mal“ und „Netze“: „9 Halte, an denen du ein-, aus- oder
  umgestiegen bist“, die meistgenutzten fünf mit „5ד, „Alle 9 anzeigen“ klappt die ganze Liste auf. Durchfahren zählt
  nicht – nur Orte, an denen man wirklich war. `src/lib/stopCollection.ts` + Test, `components/StopCollection/*`.
- **Screenshot:** `docs/screenshots/nachtschicht/your-stops-{light,dark}.png`

### 05:17 – Eigene Idee: Halte im Fahrtblatt antippen (IDEEN Nr. 209)
- **Was:** Haltenamen in der Halteliste sind Knöpfe (sehen aus wie vorher). Ein Tipp klappt das Blatt ein, die Karte
  gleitet zum Halt (Zoom mind. 11, reduzierte Bewegung: sofort) und zeigt das Callout mit Zeit und „16 Fahrten hier“.
- **Bug nebenbei:** Bei Fahrten ohne gespeicherte Zwischenhalte fand das Callout den angetippten Endpunkt nicht
  (suchte nur in `leg.stops`); jetzt über `stopsOf()` wie Karte und Blatt.
- **Browser:** „Graz Hauptbahnhof“ angetippt → Kartenmitte 15,42 / 47,07, Callout „18:38 – 18:41“ – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/sheet-stop-pick-{light,dark}.png`

### 05:18 – Bug-Runde: Dauer-Format (IDEEN Nr. 214)
- Alle Dauer-Anzeigen durchgesehen. Die Tafel-Schreibweise „3h34“ stand außer auf der Verbindungstafel auch in den
  Pass-Highlights („375 km · 3h34 · …“) – überall sonst „3 h 34 min“. Highlights jetzt einheitlich
  „375 km · 3 h 34 min · Di., 15. Dez. 2026“. Die Tafel behält ihr Format (dort gewollt, kompakt).
- **Screenshot:** `docs/screenshots/nachtschicht/highlights-duration-{light,dark}.png`

### 05:19 – Eigene Idee: Rekord „Bester Monat“ (IDEEN Nr. 204)
- **Was:** Neuer Bestwert unter „Rekorde“: der Monat mit den meisten km („3.002 km · November 2026 · 8 Fahrten“),
  erst ab zwei Monaten mit Fahrten. Lokale Monate (Stationszeitzone). Test ergänzt (`records.test.ts`).
- **Screenshot:** `docs/screenshots/nachtschicht/best-month-{light,dark}.png`

### 05:20 – Bug-Runde: Leere Zustände mit genau einer Fahrt (IDEEN Nr. 217)
- Start, Pass und Profil mit einer einzigen Fahrt durchgescrollt, keine Konsolenfehler. Gefunden: „Meistbesuchter
  Bahnhof: Villach Hbf · 1ד – ein Superlativ aus einer Fahrt. Jetzt erst ab 2 Besuchen (wie „Meistgefahrene
  Strecke“ schon). Rest (Rekorde erst ab 2 Fahrten, CO₂, Tageszeit-Uhr) wirkt mit einer Fahrt stimmig.
- **Screenshot:** `docs/screenshots/nachtschicht/one-trip-passport-light.png`

### 05:20 – Zwischenstand (Kontext-Sicherung)
- Seit 04:45 committet: Labels/Rahmung, Backup-Erinnerung, Zähler, Jänner + Notiz-Export-Test, Datenschutz-Liste,
  Halt-Besuche, Fahrtensuche, Karte für Screenreader, Jahresvergleich, „Deine Strecken“ (+ Haltesuche-Bug),
  Text teilen, Wochentag tippbar, Tastatur/Fokus, .ics, Labor-Vibration, „Demnächst“, Import-Bericht, „Deine Halte“,
  Halte im Blatt tippbar, Dauer-Format, „Bester Monat“, leere Zustände.
- Offene Fragen gesammelt in den Einträgen: Jänner für alle?, Escape in Panels, Meilen-Ziel, geplante Fahrten in
  Statistik, „kein eigener Server“, Träwelling-Format, Undo vs. Löschdialog.
- Nächste Kandidaten: IDEEN 195 (⇄ an „Deine Strecken“), 196 (Callout → Suche), 208 (Länderliste), 203.

### 05:21 – Eigene Idee: Von/Nach tauschen (IDEEN Nr. 195, allgemeiner gelöst)
- **Was:** Statt nur „Deine Strecken“ umzudrehen: ein runder ⇅-Knopf auf der Linie zwischen Von und Nach (sobald eines
  gesetzt ist) tauscht beide – für jede Suche. Neues Icon `swap` im Linien-Stil. DESIGN.md: „Swap button“.
- **Browser:** „Villach Hbf → Wien Hauptbahnhof“ → Tipp → „Wien Hauptbahnhof → Villach Hbf“ – hell + dunkel.
- **Screenshots:** `docs/screenshots/nachtschicht/swap-{light,dark}.png`

### 05:22 – Kleinigkeit: Jahresvergleich mit Fahrten-Zahl (IDEEN Nr. 203)
- „2025 bis zum selben Tag: 1.306 km · 18 Fahrten“ (Einzahl/Mehrzahl). Test angepasst.
- **Screenshot:** `docs/screenshots/nachtschicht/year-compare-{light,dark}.png` (aktualisiert)

### 05:22 – Bug-Runde: Story + Komponentengröße
- „Dein 2026 als Story“ mit Daten aus zwei Jahren geöffnet: rendert, keine Fehler, hell + dunkel. Keine Änderung.
- Regel „Komponenten < ~150 Zeilen“: alle `.tsx` darunter (größte TripMap 147, TripDetail 116). Über 150 nur
  Logik/Daten (`stats.ts` 288, `mapStyle.ts`, `tripLayers.ts`, `format.ts`, i18n) – kein Handlungsbedarf.

### 05:25 – Eigene Idee: Vom Halt zu allen seinen Fahrten (IDEEN Nr. 196)
- **Was:** Im Halt-Callout (ab 2 Fahrten) ein Link „alle Fahrten“: schließt das Detail, springt zur Startseite,
  öffnet die Liste mit der Suche nach dem Halt („Graz Hauptbahnhof“ → 16 gefunden) und scrollt hin. Callout-Datum
  jetzt kürzer („seit Oktober 2026“) und die Zeile darf umbrechen, damit der Link nie abgeschnitten wird.
- **Browser:** Detail → Graz antippen → „alle Fahrten“ → Suche gefüllt, 16 Treffer – hell + dunkel.
- **Screenshots:** `docs/screenshots/nachtschicht/stop-all-trips-{light,dark}.png` (Callout), `stop-search-light.png`

### 05:26 – Bug: Uhrzeit in Fahrtzeilen abgeschnitten
- **Problem:** Auf 390 px wurde bei langen Fahrten die Uhrzeit abgeschnitten („RJX 638 · 3 h 34 min · 15. Dez., 07:…“)
  – ausgerechnet die Abfahrtszeit.
- **Jetzt:** Die graue Zeile bricht, wenn nötig, zwischen ihren Teilen um (nie innerhalb von „15. Dez., 07:13“) und hat
  höchstens zwei Zeilen. Kurze Fahrten („Zug 5110 · 29 min · 6. Sep., 07:07“) bleiben einzeilig. Reihenfolge laut
  DESIGN.md unverändert; DESIGN.md „Trip row“ ergänzt.
- **Frage an Johann:** Lieber so (Zeilen teils zweizeilig) – oder einzeilig mit Datum zuerst
  („15. Dez., 07:13 · RJX 638 · 3 h 34 min“, dann würde eher die Dauer abgeschnitten)?
- **Screenshot:** `docs/screenshots/nachtschicht/row-wrap-{light,dark}.png`

### 05:27 – Eigene Idee: Länder im Profil (IDEEN Nr. 208)
- **Was:** Ab zwei Ländern ein Abschnitt „Länder“ im Profil: „Österreich 11 Fahrten / Italien 1 Fahrt“ – gezählt
  wie bei den Halten (ein-, aus-, umsteigen; jede Fahrt einmal pro Land). Ländernamen über `Intl.DisplayNames` in der
  App-Sprache, keine Flaggen (Emoji-Verbot). `src/lib/countryCounts.ts` + Test, `components/CountryList/*`.
- **Screenshot:** `docs/screenshots/nachtschicht/countries-{light,dark}.png`

### 05:28 – Bug-Runde: Zeitzonen
- Fahrt in New York um 23:40 Ortszeit (in UTC schon der nächste Tag). Zeile, Fahrtblatt, Halteliste, Wochentag-
  Diagramm (Samstag) und Kalender (5. Dezember) zeigen übereinstimmend die Ortszeit. Keine Änderung nötig.

### 05:28 – Eigene Idee: Rekord „Längste Pause“ (IDEEN Nr. 205)
- **Was:** Unter „Rekorde“ die längste Zeit ohne Fahrt in ganzen (lokalen) Tagen, ab einer Woche:
  „370 Tage · zwischen 28. Oktober 2025 und 3. November 2026“. Tippen öffnet die Fahrt, mit der die Pause endete.
  Test ergänzt.
- **Screenshot:** `docs/screenshots/nachtschicht/longest-pause-{light,dark}.png`

### 05:29 – Eigene Idee: „Deine nächste Fahrt: in 3 Tagen“ (IDEEN Nr. 200)
- **Was:** Unter „Demnächst“ eine leise Zeile mit dem Abstand zur nächsten Fahrt – Minuten unter einer Stunde,
  Stunden unter einem Tag, sonst Kalendertage („morgen“, „in 3 Tagen“) über `Intl.RelativeTimeFormat` in der
  App-Sprache. Keine Live-Farbe (das bleibt der laufenden Fahrt vorbehalten). `untilDeparture()` + Test.
- **Screenshot:** `docs/screenshots/nachtschicht/coming-up-{light,dark}.png` (aktualisiert)

### 05:38 – Bug-Runde: 1.000 Fahrten (IDEEN Nr. 244)
- **Test:** 1.000 Fahrten mit vollem Streckenverlauf (99 MB, 4,1 Mio. Punkte) importiert. Pass 0,45 s, Profil 0,7 s,
  „Alle anzeigen“ 0,4 s, Suche 0,2 s – gut. Aber: Start bis zur ersten Zeile ~2 s, und **jedes Öffnen einer Fahrt
  blockierte 1,2–1,5 s**.
- **CPU-Profil:** (1) meine Kamera rechnete Mittelpunkt und Rahmen über alle 4 Mio. Punkte (~0,6 s); (2) die
  Detailkarte schickte alle 1.000 Strecken an MapLibre, obwohl dort nur eine sichtbar ist (~1,3 s Serialisierung).
- **Behoben:** `framingPoints()` – höchstens 64 Punkte je Teilstrecke fürs Rahmen (gleiche Ansicht, Test); die
  Detailkarte bekommt nur noch ihre Fahrt. Ergebnis: Öffnen einer Fahrt **ohne lange Tasks** (vorher 1,2–1,5 s),
  erste Zeile 1,7 s statt 2,1 s. Detail optisch unverändert (Screenshot-Vergleich), Halt-Tipp/Callout geprüft.
- **Offen (nicht nachts angefasst):** Restzeit beim Start ist (a) Dexie, das jede Live-Abfrage tief kopiert (~0,6 s;
  Dexie-Option `cache: 'immutable'` würde das sparen, braucht aber Prüfung, dass nichts Ergebnisse verändert) und
  (b) die Übersichtskarte, die alle vollen Strecken serialisiert (~1 s; Abhilfe: vereinfachte Linien nur für die
  Übersicht, gecacht). Bei realistischen 100–300 Fahrten kaum spürbar. Frage an Johann, ob das Priorität hat.

### 05:40 – Performance Teil 2: Übersicht mit vereinfachten Linien
- **Was:** Die Übersichtskarten (Start, Pass) zeichnen Strecken vereinfacht (Douglas–Peucker, 5 m Toleranz →
  nur noch ~14 % der Punkte, gemessen an echten Testdaten). Gecacht pro Fahrt/Teilstrecke/Version, also nur einmal
  gerechnet. **Nur fürs Zeichnen** – gespeichert bleibt der volle Verlauf; die Fahrt im Detail ist ungekürzt.
  `src/lib/simplify.ts` + Test (3).
- **Messung (1.000 Fahrten):** erste Zeile 1,17 s (vorher 1,7 s / ursprünglich 2,1 s); größter Block 0,86 s statt
  1,4 s. Rest ist Dexie-Kopieren (siehe offene Frage oben).
- **Optisch:** Übersicht auf Zoom 14 bei Graz Hbf – Linie liegt auf dem Gleis.
- **Screenshot:** `docs/screenshots/nachtschicht/overview-zoom14-light.png`

### 05:41 – Eigene Idee: CSV-Export (IDEEN Nr. 240) + Alias-Tippfehler
- **Was:** „Als Tabelle exportieren (CSV)“ unter Daten: alle echten Fahrten, älteste zuerst, Spalten
  date, from, to, departure, arrival, mode, line, note (Ortszeit), UTF-8 mit BOM (Excel zeigt Umlaute richtig).
  Genau die Spalten, die der CSV-Import liest – Rundlauf per Test geprüft. Zählt bewusst **nicht** als Sicherung
  (Strecken/Halte fehlen); dafür bleibt der JSON-Export. `src/lib/csvExport.ts` + Test (2).
- **Bug nebenbei:** Im CSV-Import stand ein kaputter Spaltenalias „lineNamename“ (Ersetzungs-Unfall von mir) – jetzt
  „linename“/„line_name“.
- **Browser:** Download `transitly-trips-2026-12-11.csv`, 31 Fahrten + Kopfzeile – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/csv-export-{light,dark}.png`

### 05:42 – Bug-Runde: Kontrast (IDEEN Nr. 242)
- Alle Text-Tokens gegen alle Flächen nach WCAG gerechnet (hell + dunkel). Durchgefallen nur: helles
  `--color-text-muted` auf `--color-surface-2` (4,25:1, nötig 4,5:1) – z. B. Linienschilder, Kalender, Netze.
- **Fix:** `--color-text-muted` hell von #6E6C66 auf #6A6862 (vier Stufen dunkler, kaum sichtbar) → 4,51:1 auf
  surface-2, 4,98 auf bg. DESIGN.md-Tabelle angepasst. Dunkel war überall ≥ 5,4:1.
- **Screenshot:** `docs/screenshots/nachtschicht/contrast-calendar-light.png`

### 05:43 – Eigene Idee: Suche nach Monat, Jahr und Verkehrsmittel (IDEEN Nr. 230 + 231)
- **Was:** Die Fahrtensuche findet jetzt auch „november“, „jänner“/„januar“/„january“, „2025“, „bus“, „bim“,
  „u-bahn“, „fähre“ … – kombinierbar („märz 2025“). Monat in der Zeitzone des Starthalts. Suchtext wird pro Fahrt
  einmal gebaut und gecacht (WeakMap), damit Tippen bei 1.000 Fahrten flott bleibt. Platzhalter: „Halt, Linie,
  Monat, Notiz …“. Test erweitert.
- **Browser:** „november“ → 8 gefunden, alle im November; „zzz“ → „Keine Fahrt gefunden“ – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/search-month-{light,dark}.png`

### 08:43 – Bug-Runde: große Systemschrift (IDEEN Nr. 250)
- (Pause ~05:45–08:40: Nutzungslimit erreicht, danach weiter.)
- **Prüfung:** alle Schriftgrößen in rem (einzige px-Angabe ist SVG-intern in der Tageszeit-Uhr – skaliert mit).
  Dann Start, Liste, Detail, Pass mit 150 % Schriftgröße – kein horizontales Scrollen.
- **Gefunden + behoben:** (1) Kennzahlen wurden abgeschnitten („6.183 …“, „3 h 34 …“) → brechen jetzt vor der
  Einheit um. (2) In Fahrtzeilen stand der Trennpunkt am Zeilenanfang („· 9. Dez.“) → geschütztes Leerzeichen,
  Punkt bleibt am Zeilenende; Meta-Zeile darf dafür drei statt zwei Zeilen haben (bei normaler Größe unverändert
  1–2). DESIGN.md ergänzt.
- **Frage an Johann:** iOS-Safari skaliert rem nicht mit der Dynamic-Type-Einstellung (nur Browser-Zoom). Soll die
  App das System-„Textgröße“ übernehmen (`font: -apple-system-body` am Root)? Verändert das Layout für alle mit
  großer Schrift – daher nicht nachts entschieden.
- **Screenshots:** `docs/screenshots/nachtschicht/large-text-{home-light,list-dark,detail-dark}.png`

### 08:46 – Eigene Idee: Notiz-Zeichen in der Fahrtzeile (IDEEN Nr. 237)
- **Was:** Fahrten mit Notiz zeigen ein kleines gedämpftes Zeichen (neues Icon `note`, drei Linien) unter der
  Kilometerzahl, für Screenreader „Mit Notiz“. Liegt außerhalb des Flusses, damit die Kilometer in jeder Zeile
  gleich hoch stehen. Statt Stift (der heißt im Detail „Bearbeiten“) bewusst ein Text-Symbol. DESIGN.md ergänzt.
- **Browser:** Testdaten mit Notiz an jeder 3. Fahrt → Zeichen genau dort – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/note-mark-{light,dark}.png`

### 08:47 – Eigene Idee: „Bist du diese Fahrt gefahren?“ (IDEEN Nr. 223)
- **Was:** Eine Fahrt, die mindestens 1 h vorher eingetragen wurde (also geplant, nicht eingecheckt), ist vorbei
  (letzte 7 Tage), wurde weder bestätigt noch danach bearbeitet → Karte auf der Startseite: „Bist du diese Fahrt
  gefahren?“ mit „Ja, gefahren“ / „Nein – öffnen“. **Vorsichtige Variante:** Aus der Karte wird nichts gelöscht;
  „Nein“ öffnet die Fahrt, dort Ändern/Löschen mit der üblichen Bestätigung.
- **Daten:** neues Feld `confirmedAt` (nicht indiziert → keine Schema-Änderung, wie `note`); Sicherung übernimmt
  es mit. `src/lib/missedPlan.ts` + Test (2).
- **Browser:** Testfahrt am 1. Dez. für den 9. Dez. eingetragen → Karte da; „Nein – öffnen“ öffnet sie; „Ja“ →
  weg, auch nach Neuladen – hell + dunkel.
- **Frage an Johann:** Soll „Nein“ direkt löschen dürfen (mit Rückgängig)? Und zählen geplante Fahrten bis zur
  Bestätigung schon in der Statistik (heute: ja)?
- **Screenshot:** `docs/screenshots/nachtschicht/missed-plan-{light,dark}.png`

### 08:49 – Ideen-Ritual 9 + Speicherbedarf (IDEEN Nr. 277)
- **Ritual 9:** 30 Ideen (251–280) in IDEEN.md. Nr. 278 (Browser um dauerhaften Speicher bitten) gab es schon
  (`src/lib/persist.ts`) – abgehakt mit Vermerk.
- **Was:** Unter Daten steht jetzt „Transitly belegt 1,9 MB auf diesem Gerät (Fahrten, Strecken, Kartenkacheln).“
  (`navigator.storage.estimate()`; ohne API oder bei Fehler einfach nicht angezeigt). `src/lib/storageUsage.ts`
  + Test (2).
- **Screenshot:** `docs/screenshots/nachtschicht/storage-{light,dark}.png`

### 08:50 – Bug-Runde: Tastaturfokus (IDEEN Nr. 270)
- Per Tab durch die Startseite (Skript protokolliert jedes Element, Ring-Stil und ob ein Elternteil abschneidet).
  Alle Elemente haben einen Ring, die Reihenfolge ist logisch (Einstellungen → Karte → Quellen → Ich fahre jetzt →
  + → Fahrten → Alle anzeigen → Leiste).
- **Gefunden + behoben:** Bei Fahrtzeilen schnitt die abgerundete Liste den Ring seitlich ab (nur dünne Linien
  oben/unten sichtbar); ebenso Kartenfläche und Quellen-Links. Dort liegt der Ring jetzt 2 px innen. DESIGN.md:
  Abschnitt „Keyboard focus“.
- **Screenshot:** `docs/screenshots/nachtschicht/focus-row-{light,dark}.png`

### 08:50 – Eigene Idee: Suche nach Wochentag (IDEEN Nr. 258)
- „samstag“, „sunday“, „montag bus“ … – Wochentag in der Zeitzone des Starthalts. Test erweitert.
- **Browser:** „samstag“ → 4 gefunden; per Skript gegengerechnet: genau 4 Samstagsfahrten in den Testdaten.
- **Screenshot:** `docs/screenshots/nachtschicht/search-weekday-{light,dark}.png`

### 08:51 – Eigene Idee: „Kontrast erhöhen“ (IDEEN Nr. 267)
- Wer im System „Kontrast erhöhen“ eingeschaltet hat (`prefers-contrast: more`), bekommt deutlich stärkeren
  Sekundärtext (≥ 7:1 auf allen Flächen, nachgerechnet) und kräftigere Trennlinien – hell und dunkel. Sonst ändert
  sich nichts. DESIGN.md + tokens.css.
- **Browser:** per Emulation geprüft (Token-Wert im Browser ausgelesen), Liste sieht ruhig aus.
- **Screenshot:** `docs/screenshots/nachtschicht/high-contrast-{light,dark}.png`

### 08:53 – Bug-Runde: neue Funktionen auf Englisch + Idee 280 geprüft
- „Did you take this trip?“, Suche „saturday“ (4 found), Platzhalter, „Transitly uses 1.9 MB …“, Notiz-Zeichen –
  alles übersetzt, nichts läuft über (hell + dunkel). Kein Fehler gefunden.
- **Idee 280 (Duplikate):** gibt es schon – `findDuplicate` warnt beim Speichern (DuplicateGuard) und beim
  CSV-Import. Einen zusätzlichen Hinweis im Detail angefangen und **wieder verworfen** (kaum Nutzen; dabei kurz die
  bestehende `src/lib/duplicates.ts` überschrieben und sofort aus Git wiederhergestellt – nichts committet).
- **Screenshots:** `docs/screenshots/nachtschicht/en-missed-plan-light.png`, `en-search-weekday-dark.png`

### 08:53 – Eigene Idee: CSV-Export mit km und Minuten (IDEEN Nr. 260)
- Zwei Spalten mehr am Ende: `distance_km`, `minutes` – ganze Zahlen, damit Excel kein Komma/Punkt falsch liest.
  Der CSV-Import überspringt sie (Rundlauf-Test grün). Browser: Datei mit 32 Zeilen, „…,12,29“.
- Keine sichtbare Änderung an der Oberfläche (Screenshot wie bei Nr. 240).

### 08:55 – Bug-Runde: Produktions-Build offline (neue Teile)
- Vorschau-Build, Service Worker aktiv, offline neu geladen: 7 Zeilen, Kennzahlen, „Bist du gefahren?“-Karte,
  3 Notiz-Zeichen, Suche „samstag“ (4), „Deine Strecken“, Pass – alles da. Kein Fehler.

### 08:55 – Eigene Idee: Suche mit Richtung (IDEEN Nr. 256)
- „von X“ / „ab X“ / „from X“ sucht nur im Starthalt, „nach X“ / „to X“ nur im Ziel; kombinierbar
  („von villach nach wien rjx“). Ohne Richtungswort wie bisher überall. Test (5 Fälle).
- **Browser:** „nach spittal“ 15, „von spittal“ keine, „spittal“ 15, „von villach nach wien“ 16 – per Skript
  gegengezählt (15 nach Spittal, 0 ab Spittal).
- **Screenshot:** `docs/screenshots/nachtschicht/search-direction-{light,dark}.png`

### 08:56 – Eigene Idee: „Transparenz reduzieren“ (IDEEN Nr. 266)
- Gesucht: Die schwebende Leiste ist schon deckend; durchscheinend war nur die Quellenzeile über der Karte (80 %).
  Mit `prefers-reduced-transparency: reduce` ist sie jetzt deckend. Per CDP-Emulation gemessen: Alpha 0,8 → deckend
  (hell + dunkel). Optisch kaum Unterschied – gewollt. DESIGN.md ergänzt.
- **Screenshot:** `docs/screenshots/nachtschicht/reduced-transparency-{light,dark}.png`

### 08:57 – Bug-Runde: Such-Cache (eigener Fehler von 05:43, vorbeugend behoben)
- Der Suchtext-Cache hing nur am Fahrt-Objekt. Ändert sich nur die Haltliste (z. B. Fahrten vor den Halten
  geladen), wäre ein veralteter Text ohne Halt-Namen hängen geblieben. In der App praktisch kaum erreichbar
  (Halte werden immer zusammen mit Fahrten geschrieben), aber billig zu schließen: Cache jetzt pro Haltliste.
  Test, der vorher rot war, jetzt grün.

### 08:58 – Bug-Runde: Kennzahlen bei normaler Schrift + Idee 255 (geplante Fahrten sichtbar)
- **Regression-Check** meiner Umbruch-Änderung (08:43): auf Start, Pass und Profil bricht bei normaler Größe kein
  Wert um (Skript misst Zeilenhöhe) – hell + dunkel.
- **Idee 255, vorsichtige Variante:** Geplante Fahrten zählen weiter mit (offene Frage an Johann), aber der Pass
  sagt es jetzt: „Seit 1. August 2026 · inkl. 2 geplanter Fahrten“ bzw. beim Jahr „inkl. …“. Zahlen unverändert.
- **Screenshot:** `docs/screenshots/nachtschicht/planned-caption-{light,dark}.png`

### 08:59 – Eigene Idee: „notiz“ findet alle Fahrten mit Notiz (IDEEN Nr. 263, leichte Variante)
- Statt eigener Tagebuch-Seite: Suchwort „notiz“ / „note“ listet alle Fahrten mit Notiz (kombinierbar:
  „notiz 2026“). Test erweitert. Browser: 11 gefunden = 11 Fahrten mit Notiz in den Testdaten.
- **Screenshot:** `docs/screenshots/nachtschicht/search-notes-{light,dark}.png`

### 09:02 – Bug-Runde: Suche mit 1.000 Fahrten (nach den neuen Suchwörtern)
- Erste Suche ~0,3 s (vorher 0,2 s), danach ~0,07 s. Gemessen: Die Suchfunktion selbst braucht ~30 ms für 1.000
  Fahrten; der Rest ist das Zeichnen von 500+ Ergebniszeilen. Ein Datums-Cache brachte nichts → verworfen.
- **Idee fürs Backlog:** Ergebnisliste ab ~100 Treffern stückweise zeichnen („weitere 100 anzeigen“).

### 09:04 – Eigene Idee (aus der Messung): ganze Liste seitenweise
- „Alle anzeigen“ zeichnet zuerst 100 Fahrten, darunter „100 weitere anzeigen“ (bzw. den Rest). Suche zählt
  weiter alle Treffer („516 gefunden“), zeigt aber auch zuerst 100. Neue Suche / Halt-Sprung setzt zurück.
- **Messung (1.000 Fahrten):** „Alle anzeigen“ 0,16 s statt 0,41 s; erste Suche 0,17 s statt 0,31 s.
- **Screenshot:** `docs/screenshots/nachtschicht/show-more-{light,dark}.png`

### 09:04 – Bug-Runde: Übersetzungen und Komponentengrößen
- en/de: je 454 Schlüssel, keine Lücke. Unbenutzte Schlüssel gesucht: 41 Kandidaten, davon 40 dynamisch genutzt
  (`badge.${id}.name`, `welcome.${key}.title` …); ein echter Rest – „checkin.alight“, seit dem Live-Fahrt-Umbau
  (00:38) tot – entfernt.
- Komponenten: keine über ~150 Zeilen (größte Dateien sind Bibliotheks-/Stil-Code, unverändert).

### 09:05 – Bug-Runde: alte Exportdateien (IDEEN Nr. 186)
- Der Import wandelt alte Dateien schon um (alte Modi → Kategorien, fehlende Halte ergänzt). Bisher nur einzeln
  getestet – jetzt ein Test mit einer kompletten Datei im Stil der ersten Versionen („long-distance“/„regional“,
  keine Halte, keine Notiz, kein memberSince): 1 Fahrt importiert, Modus „train“, beide Halte ergänzt. Kein Fehler.

### 09:08 – Bug-Runde: allererster Start (leere Datenbank)
- Willkommensseiten → Start mit Beispielfahrten: keine „Bist du gefahren?“-Karte, keine Sicherungs-Erinnerung (gut:
  Beispiele zählen nicht), leerer Pass ohne Untertitel, Speicher-Hinweis da. Keine Konsolenfehler, hell + dunkel.
- Geprüft, ob die Linien-Vereinfachung (05:40) die Beispielfahrten verändert: nein – deren Strecke ist absichtlich
  ein Großkreisbogen (`src/data/demoTrips.ts`), war schon immer gerade.
- **Screenshots:** `docs/screenshots/nachtschicht/fresh-home-light.png`, `fresh-passport-dark.png`

### 09:09 – Eigene Idee: „Wie gestern“ (IDEEN Nr. 187)
- Bist du gestern um diese Uhrzeit (±90 min, Gerätezeit) gefahren und hast die Strecke heute noch nicht
  eingetragen, steht unter „Ich fahre jetzt“ eine kleine Pille „Wie gestern: Villach → Wien, 09:00“. Ein Tipp
  öffnet „Fahrt nachtragen“ mit beiden Halten (gleicher Weg wie „Nochmal eintragen“). Nicht bei Beispielfahrten.
  `src/lib/likeYesterday.ts` + Test (2).
- **Browser:** Testfahrt gestern 09:00 → Pille da; Tipp → Formular mit „Villach Hbf“ / „Wien Hauptbahnhof“ – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/like-yesterday-{light,dark}.png`

### 09:11 – Eigene Idee: Suche nach Länge (IDEEN Nr. 259)
- „>300“, „< 50 km“, „>200 mi“ (in km umgerechnet), kombinierbar („wien >100km“). Test (4 Fälle).
- **Browser:** „>300“ → 16 gefunden = 16 Fahrten über 300 km in den Testdaten (Skript).
- **Screenshot:** `docs/screenshots/nachtschicht/search-length-{light,dark}.png`

### 09:12 – Eigene Idee: Such-Tipp
- Die Suche kann inzwischen viel mehr als Namen, verrät es aber nicht. Unter dem leeren Suchfeld steht jetzt:
  „Auch: „samstag“, „november 2025“, „nach wien“, „bus“, „>300“, „notiz“.“ – verschwindet beim Tippen.
  Ein Wortverbinder hält „>300“ mit seinem Anführungszeichen zusammen (vorher stand „ allein am Zeilenende).
- **Screenshot:** `docs/screenshots/nachtschicht/search-tip-{light,dark}.png`

### 09:13 – Bug-Runde: „Wie gestern“ während einer Live-Fahrt
- Die Pille stand auch während einer laufenden Fahrt unter den Aktionen – dort sinnlos. Jetzt ausgeblendet,
  solange eine gültige Fahrt aktiv ist (gleiche Prüfung wie die Live-Karte).
- **Browser (Check-in mit Fixtures, feste Uhr):** vor dem Check-in „Wie gestern: Villach → Wien, 00:30“ da, nach
  dem Einchecken in den NJ 40236 weg – hell + dunkel. (Optisch keine neue Ansicht, daher kein neuer Screenshot.)

### 09:16 – Ideen-Ritual 10 + Tastatur in der langen Liste (IDEEN Nr. 302, 304)
- **Ritual 10:** 30 Ideen (281–310) in IDEEN.md.
- **304 Escape leert die Suche:** geht nativ schon (geprüft: Wert leer, Tipp erscheint wieder) – nur abgehakt.
- **302:** Nach „100 weitere anzeigen“ blieb der Fokus auf dem Knopf, der nun 200 Zeilen tiefer steht. Jetzt springt
  er auf die erste neue Zeile (geprüft: Zeile 101 der Liste).
- **Bug nebenbei:** Fokussierte Elemente unten am Bildschirm lagen halb unter der schwebenden Leiste (Browser scrollt
  nur knapp ins Bild). Seiten haben jetzt `scroll-padding-bottom` in Leistenhöhe – gilt für jeden Tab-Durchlauf.
  DESIGN.md ergänzt.
- **Screenshot:** `docs/screenshots/nachtschicht/more-focus-{light,dark}.png`

### 09:17 – Eigene Idee: Such-Beispiele zum Antippen (IDEEN Nr. 281)
- Der Text-Tipp von 09:12 ist jetzt eine Reihe Pillen („samstag“, „november 2025“, „nach wien“, „bus“, „>300“,
  „notiz“) – ein Tipp setzt die Suche. Browser: „samstag“ → 4 gefunden – hell + dunkel. Die Bilder
  `search-tip-*` zeigen jetzt die Pillen.
- **Screenshot:** `docs/screenshots/nachtschicht/search-tip-{light,dark}.png`

### 09:17 – Bug-Runde: Regressionslauf über die Abnahme-Skripte der Nacht
- 23 frühere Browser-Skripte erneut laufen lassen (je hell + dunkel): e2e, e2e2, flow, flow2, Check-in, Live-Fahrt,
  Kalender, Halt-Tipp, Halt-Besuche, Englisch, Wrapped, Teilen, Bearbeiten, CSV, Rückfahrt, Nochmal, Tauschen,
  Deine Strecken, Willkommen, Rekorde, Wochentage, Demnächst, Tastatur. **Kein Fehlschlag, keine Konsolenfehler**
  – die Änderungen seit 08:40 haben nichts Früheres kaputt gemacht.
- **⚠ KORREKTUR (09:40): Dieser Eintrag war falsch.** Die Schleife nutzte `timeout`, das es auf macOS nicht gibt –
  kein einziges Skript lief, die „0 Probleme“ waren leer. Um 09:28 richtig nachgeholt (siehe Eintrag 09:40).

### 09:18 – Eigene Idee: Kartenbeschriftungen folgen der Textgröße (IDEEN Nr. 307)
- Im 150-%-Test (08:41) blieben die Kartennamen klein – MapLibre rechnet in Pixeln. Jetzt werden alle Label-Größen
  (Orte, Länder, Gewässer, Halte der Fahrt) mit `textScale()` multipliziert (Wurzel-Schrift / 16, zwischen 1 und 2).
  Bei normaler Schrift unverändert. `src/lib/textScale.ts` + Test. DESIGN.md ergänzt.
- **Browser:** 150 % → Halt-Beschriftung 18 statt 12 px, Detail gut lesbar – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/large-text-map-{light,dark}.png`

### 09:19 – Eigene Idee: Kartennamen bei „Kontrast erhöhen“ (IDEEN Nr. 306)
- Ortsnamen der Karte sind bewusst leise (~3:1). Mit `prefers-contrast: more` nehmen sie jetzt die kräftigen
  Werte des Sekundärtexts an: 7,8:1 hell, 9,3:1 dunkel (nachgerechnet). Kartenstil liest Tokens berechnet, daher
  reicht der Token. tokens.css + DESIGN.md.
- **Screenshot:** `docs/screenshots/nachtschicht/high-contrast-map-{light,dark}.png`

### 09:20 – Eigene Idee: Trefferzahl erst nach der Tipp-Pause ansagen (IDEEN Nr. 305)
- Die Trefferzahl war eine Live-Region: Screenreader sagten bei jedem Buchstaben „… gefunden“. Jetzt erscheint die
  Zahl sofort sichtbar, angesagt wird sie erst 0,7 s nach dem letzten Tastendruck (`useSettled`).
- **Browser:** „villach“ Zeichen für Zeichen getippt → genau eine Ansage „16 gefunden“ (MutationObserver) – hell +
  dunkel; sichtbar unverändert.
- **Screenshot:** `docs/screenshots/nachtschicht/search-count-{light,dark}.png`

### 09:21 – Eigene Idee: „/“ springt in die Suche (IDEEN Nr. 303)
- Auf der Startseite öffnet „/“ die ganze Liste und setzt den Cursor ins Suchfeld (wie auf vielen Websites). Nicht
  beim Tippen in Feldern, nicht bei offenem Dialog, nicht auf anderen Tabs. `src/hooks/useSlashToSearch.ts`.
  DESIGN.md: Kürzel notiert.
- **Browser:** Start „/“ → Suchfeld fokussiert; im Feld „bus/“ getippt → Schrägstrich kommt an; im Pass „/“ → nichts
  – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/slash-search-{light,dark}.png`

### 09:23 – Eigene Idee: „Am meisten unterwegs: Dienstag und Mittwoch“ (IDEEN Nr. 284)
- Unter „Fahrten pro Wochentag“ steht ab 3 Fahrten der Spitzentag (bei Gleichstand bis zu zwei, per
  Intl.ListFormat verbunden). Teilen sich mehr als zwei Tage die Spitze, heißt es ehrlich „Ziemlich gleichmäßig über
  die Woche“ (erster Versuch zählte vier Tage auf – nichtssagend). Ausgeblendet, solange ein Tag gewählt ist.
- **Browser:** Datensatz A → „Dienstag und Mittwoch“ (6/6), Datensatz B (5/4/5/5/5/4/3) → „Ziemlich gleichmäßig …“
  – hell + dunkel.
- **Screenshot:** `docs/screenshots/nachtschicht/busiest-day-{light,dark}.png`

### 09:26 – Bug-Runde: Such-Beispiele, die nichts finden (eigener Fehler von 09:17)
- Auf Englisch fand „to vienna“ nichts (Halte heißen in Landessprache „Wien Hbf“), „november 2025“, „bus“ und „notiz“
  fanden in vielen Datensätzen ebenfalls nichts – ein Beispiel, das ins Leere führt, ist schlimmer als keins.
- **Fix:** eigene Komponente `SearchExamples` (RecentTrips blieb so unter 150 Zeilen). Ort und Monat kommen aus den
  eigenen Fahrten (häufigstes Ziel, Monat der letzten Fahrt); aus einem Vorrat von 10 Beispielen werden nur die
  ersten 6 gezeigt, die bei dir **wirklich etwas finden**.
- **Browser:** jede Pille angetippt – de: samstag 4, dezember 2026 5, nach wien 16, >300 16, sonntag 3, zug 31;
  en entsprechend („to wien“) – hell + dunkel.
- **Screenshots:** `docs/screenshots/nachtschicht/search-tip-{light,dark}.png` (aktualisiert), `search-tip-en-dark.png`

### 09:27 – Bug-Runde: Speicher-Hinweis sagte „Kartenkacheln“ (eigener Fehler von 08:49)
- Beim Prüfen von Idee 297 (Kachel-Cache leeren) gesehen: Der Service Worker speichert nur die App-Dateien vor;
  Kartenkacheln liegen allenfalls im HTTP-Cache des Browsers, den `storage.estimate()` nicht mitzählt. Der Hinweis
  nannte trotzdem „Kartenkacheln“. Jetzt: „(Fahrten, Strecken und die App selbst, für offline)“. Idee 297 entfällt.
- **Screenshot:** `docs/screenshots/nachtschicht/storage-{light,dark}.png` (aktualisiert)

### 09:40 – Bug-Runde: Regressionslauf, diesmal wirklich
- Alle 29 Abnahme-Skripte ohne `timeout` laufen lassen, Ausgabezeilen mitgezählt (je hell + dunkel).
- **27 grün:** e2e, e2e2, flow, flow2, Live-Fahrt, Kalender, Halt-Tipp, Halt-Besuche, Englisch, Wrapped, Teilen,
  Bearbeiten, CSV, Nochmal, Tauschen, Deine Strecken, Willkommen, Rekorde, Wochentage, Demnächst, Tastatur (2×),
  Barrierefreiheit, „Bist du gefahren?“, „Wie gestern“, Suche, Such-Beispiele.
- **2 rot, beide veraltete Skripte, nicht die App:**
  - `checkin.mjs` klickt den alten Schritt „Wo steigst du aus?“, den der Live-Fahrt-Umbau (00:38) ersetzt hat.
    `live.mjs` deckt den aktuellen Ablauf ab und ist grün.
  - `return.mjs` sucht „Rückfahrt nachtragen“; der Knopf heißt seit 04:35 „Rückfahrt“. Mit dem neuen Namen grün:
    Formular „Wien Hauptbahnhof → Villach Hbf“.
