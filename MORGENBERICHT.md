# Morgenbericht – Nachtschicht 10./11. Dezember 2026

Guten Morgen, Johann! Kurzfassung: **Das ganze Backlog (P0, P1, P2) ist erledigt**, dazu kamen rund 60 eigene
Ideen. Alles liegt auf dem Branch `nachtschicht`: 129 Commits, jeder mit grünem Build, Lint und Tests
(jetzt 221 Tests in 61 Dateien). Der Draft-PR nach `main` ist offen, gemergt ist **nichts**.

- **Pause:** Von etwa 05:45 bis 08:40 war das Nutzungslimit erreicht. Danach ging es per Wecker weiter.
- **Details:** Jede Runde steht mit Uhrzeit, Test und Screenshots in [`NACHTLOG.md`](NACHTLOG.md). Alle Ideen
  (310, erledigte mit ✅) stehen in [`IDEEN.md`](IDEEN.md).
- **Screenshots:** Alle liegen unter `docs/screenshots/nachtschicht/`, jeweils als `NAME-light.png` und
  `NAME-dark.png`. Unten steht nur `NAME`.

## Zuerst ausprobieren (10 Minuten)

1. **„Ich fahre jetzt“:** Standort erlauben, Haltestelle wählen, in eine Abfahrt einchecken. Die Startseite zeigt
   die Fahrt dann live mit Countdown, nächstem Halt und einem Punkt auf der Karte. Mit „Aussteigen“ wird nur der
   gefahrene Abschnitt gespeichert, danach kannst du eine kurze Notiz anhängen.
   *Screenshots:* `checkin-nearby`, `checkin-board`, `live-riding`, `live-dot`, `ride-note`
2. **Pass → „Dein 2026 als Story“:** Transitly Wrapped erzeugt fünf Story-Bilder zum Teilen.
   *Screenshots:* `wrapped-1` … `wrapped-5`
3. **Eine Fahrt öffnen:**
   - Halt in der Liste antippen: Die Karte springt hin, die Sprechblase sagt „16 Fahrten hier · seit Oktober“,
     und „alle Fahrten“ sucht sie dir heraus.
   - Teilen gibt es als Bild oder als Text, außerdem „Nochmal eintragen“, „Rückfahrt“ und Bearbeiten.
   *Screenshots:* `stop-visits`, `sheet-stop-pick`, `share-image-train`, `edit-form`
4. **Suche** („Alle … Fahrten anzeigen“). Probier diese Eingaben:
   - „november“, „samstag“, „bus“, „bim“
   - „nach spittal“ oder „von villach nach wien“
   - „notiz“ und „>300“
   - Das leere Suchfeld bietet passende Beispiele aus deinen eigenen Fahrten zum Antippen an. Am Computer
     springt „/“ direkt in die Suche.
   *Screenshots:* `search-tip`, `search-month`, `search-weekday`, `search-direction`, `search-length`,
   `search-notes`
5. **Profil:** Rekorde, Länder, „Deine Halte“, Netze mit Linienfortschritt, Erste Male.
   *Screenshots:* `records`, `countries`, `your-stops`, `networks-profile`, `firsts`
6. **Einstellungen → Daten:** CSV-Import mit Vorschau und CSV-Export (der Import liest ihn wieder ein), dazu
   „Strecken ergänzen“ für alle gestrichelten Fahrten auf einmal.
   *Screenshots:* `csv-preview`, `csv-export`, `bulk-routes-offer`

## Was neu ist

### Backlog
- **P0:**
  - Umbenennung in **Transitly**. Die Datenbank heißt weiter `takt`, damit nichts verloren geht. Das Repo musst
    du selbst umbenennen.
  - Testmatrix in `docs/coverage.md` mit gespeicherten Antworten als Fixtures.
  - Bug-Jagd durch alle Abläufe.
- **P1:**
  - Check-in und Live-Fahrt (`checkin-*`, `live-*`)
  - Netze und Linien sammeln (`networks-profile`)
  - CO₂-Bilanz (`co2-passport`; Quellen in `docs/co2.md`)
  - KlimaTicket-Rechner (`klimaticket-card`, `klimaticket-settings`; Annahmen in `docs/klimaticket.md`)
  - Wrapped (`wrapped-*`)
  - Fahrt als Bild teilen (`share-image-*`)
- **P2:**
  - **Tempo:** MapLibre lädt erst bei Bedarf, das App-Bundle schrumpfte von 1,6 MB auf 562 kB. Mit 1.000 Fahrten
    öffnet eine Fahrt ohne Hänger (vorher 1,2–1,5 s), die Übersichtskarten zeichnen vereinfachte Linien, und die
    ganze Liste kommt in 100er-Schritten.
  - **Barrierefreiheit:**
    - reduzierte Bewegung und Escape im Detail
    - Fokus: sichtbar, nie unter der Leiste versteckt
    - Screenreader-Texte; die Trefferzahl wird erst nach der Tipp-Pause angesagt
    - Kontrast nach WCAG AA; „Kontrast erhöhen“ gilt auch für die Karte
    - große Systemschrift, auch für die Kartennamen
    *Screenshots:* `focus-row`, `more-focus`, `high-contrast`, `high-contrast-map`, `large-text-home`,
    `large-text-map`
  - **Weiteres:** Willkommensseiten (`welcome-1`), menschliche Fehler- und Leerzustände (`error-screen`,
    `offline-connections`), Fahrten bearbeiten (`edit-*`), zuletzt genutzte Halte (`recent-stops`) und
    CSV-Import (`csv-*`).

### Eigene Ideen
- **Startseite:**
  - „Demnächst“ mit „Deine nächste Fahrt: in 3 Tagen“ (`coming-up`)
  - „An diesem Tag“ (`on-this-day`)
  - Sicherungs-Erinnerung nach 20 neuen Fahrten (`backup-reminder`)
  - „Bist du diese Fahrt gefahren?“ bei vorbei gegangenen geplanten Fahrten (`missed-plan`)
  - „Wie gestern: Villach → Wien, 09:00“ (`like-yesterday`)
  - Notiz-Zeichen in der Zeile (`note-mark`)
- **Eintragen:**
  - „Deine Strecken“ als Ein-Tipp-Kürzel (`your-routes`)
  - Von und Nach tauschen (`swap`)
  - Verkehrsmittel raten (`guess-bus`)
  - Warnung vor doppelten Fahrten (`duplicate`)
  - Umstiegszeit zwischen Teilstrecken (`transfer`)
- **Pass:**
  - Kalender: Tag antippen zeigt seine Fahrten (`calendar-day`)
  - Wochentage antippbar (`weekday-pick`)
  - Vorjahresvergleich (`year-compare`)
  - Zahl zählt beim Öffnen hoch (`count-up`)
  - Hinweis „inkl. 2 geplanter Fahrten“ (`planned-caption`)
  - „Am meisten unterwegs: Dienstag und Mittwoch“ (`busiest-day`)
- **Detail:**
  - Kalendereintrag (.ics) für künftige Fahrten (`calendar-export`)
  - Kurze Betreibernamen wie ÖBB (`operator`)
  - Kartenbeschriftungen diagonal neben dem Punkt (`labels-diagonal`)
- **Labor** (alles standardmäßig aus):
  - Fahrt abspielen (`replay-mid`)
  - Vibration bei Check-in und Speichern (`lab-haptics`)
- **Über:** Was dieses Gerät verlässt, Dienst für Dienst (`privacy`). Dazu Speicherbedarf (`storage`) und
  österreichische Monatsnamen („Jänner“) (`jaenner`).

## Was offen ist
- **Startzeit mit sehr vielen Fahrten:** Bei 1.000 Fahrten (99 MB Strecken) dauert es ~1,2 s bis zur ersten
  Zeile. Der Rest ist Dexie, das jede Abfrage tief kopiert. Mit Dexies `cache: 'immutable'` ginge das
  schneller, das braucht aber eine sorgfältige Prüfung. Bei 100–300 Fahrten ist es nicht spürbar.
- **Träwelling-Import:** nicht gebaut, weil das Format nicht öffentlich dokumentiert ist (siehe Fragen).
- **Ehrlichkeitshinweis:** Ein Regressionslauf um 09:17 lief wegen eines Skriptfehlers (`timeout` fehlt auf
  macOS) gar nicht, wurde aber als grün geloggt. Ich habe ihn um 09:40 richtig nachgeholt: 27 Skripte sind grün,
  2 veraltete Skripte rot (die App ist dort in Ordnung). Der alte Eintrag ist im NACHTLOG als falsch markiert.
- **Kein automatischer axe-Test:** Dafür wäre ein zusätzliches Paket nötig, das ich nicht installiert habe.
- **Ideen für später:** Viele stehen ohne ✅ in `IDEEN.md`. Lohnend wären etwa ein Tablet-Layout (269), ein Foto
  pro Fahrt (276) oder Gleis und Sitzplatz (274/275).

## Fragen an Johann
1. **Bangkok BTS:** als Zug oder als Metro? MOTIS meldet `SUBURBAN`.
2. **Linienlisten prüfen** (`src/data/networks/*.ts`): Wiener Straßenbahn 12/27, Graz, S-Bahn Kärnten.
3. **KlimaTicket-Preismodell und CO₂-Faktoren gegenprüfen** (`docs/klimaticket.md`, `docs/co2.md`). Diese Werte
   stammen aus Suchauszügen bzw. meinem Gedächtnis.
4. **Undo statt Lösch-Dialog?** Ich habe deinen Dialog behalten.
5. **Geplante Fahrten:** Sie zählen heute schon in km, Pass und Abzeichen mit. Der Pass sagt das jetzt dazu.
   Sollen sie erst nach der Fahrt (bzw. nach „Ja, gefahren“) zählen?
6. **„Bist du gefahren?“ → „Nein“:** Soll das direkt löschen dürfen (mit Rückgängig)? Im Moment öffnet es nur
   die Fahrt.
7. **Österreichische Monatsnamen** („Jänner“) für alle Deutschsprachigen, oder lieber als Einstellung?
8. **Escape in Vollbild-Formularen** (Nachtragen, Bearbeiten): Dort gingen Eingaben verloren, darum ist es
   nicht eingebaut. Mit Rückfrage einbauen?
9. **Meilen-Modus:** Dort steht „Noch 388 mi bis 1.000 km“. Ist das Meilenziel in km so gewollt?
10. **Fahrtzeilen:** Bei schmalem Platz bricht das Datum in eine zweite Zeile. Lieber einzeilig mit dem Datum
    zuerst?
11. **iOS-Textgröße:** Soll die App die System-Textgröße übernehmen (`-apple-system-body`)? Das verändert das
    Layout für alle mit großer Schrift.
12. **Formulierung „kein eigener Server“** in „Über“: Das stimmt nur, solange es kein Hosting mit Logs gibt. Passt
    das so?
13. **Träwelling:** Hast du eine Beispiel-Exportdatei? Dann baue ich den Import.
14. **Wien Meidling:** Ein Tipp auf Meidling auf der Karte wählt Wien Hbf, weil die Punkte überlappen. Ok, oder
    soll ich die Treffer genauer machen?
