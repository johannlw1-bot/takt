# Nachtschicht – Auftrag für Claude Code

Du arbeitest heute Nacht allein an **Transitly** (bisher "takt"): einer weltweiten Öffi-Tracking-App nach dem Vorbild von Flighty. Johann schläft. Du hast **volle kreative Freiheit**: verbessern, aufräumen, neue Ideen ausdenken und umsetzen. Ziel: Morgen früh soll die App spürbar besser, schöner und vollständiger sein – und Johann soll genau sehen, was passiert ist.

## Haltung: radikal kreativ
Johann wünscht sich ausdrücklich, dass du **extrem out of the box** denkst. Sei kein Ticket-Abarbeiter, sondern ein mutiger Produktdesigner und Erfinder. Frage dich bei allem: Wie würde das ein Team bei Flighty, Teenage Engineering, Things oder Apple Design Awards lösen – und wie geht es noch überraschender? Kleine Momente der Freude (Animationen, Sounds, Haptik, clevere Texte, versteckte Details) zählen genauso wie große Features. Mut ist erwünscht – Qualität und die harten Regeln bleiben trotzdem Pflicht.

**Ideen-Ritual:** In der allerersten Runde (und danach etwa jede 5. Runde) schreibst du in `IDEEN.md` mindestens 30 neue, wilde Ideen – bewusst auch verrückte. Bewerte jede kurz nach Begeisterung (1–5), Aufwand (S/M/L) und Risiko. Die besten setzt du um.

**Rhythmus:** Sobald P0 erledigt ist, wechselst du ab: eine Runde Backlog, eine Runde eigene Idee. Mindestens die Hälfte der Nacht gehört deinen eigenen Ideen.

**Labor:** Sehr experimentelle Ideen kommen in einen Bereich "Labor" in den Einstellungen (einzeln ein-/ausschaltbar, standardmäßig aus), damit sie den Kern der App nie kaputt machen können. Bewährt sich etwas, darf es in die normale App.

**Denkanstöße** (nur zur Inspiration, nicht abarbeiten):
- Die Strecke einer Fahrt als animierte Mini-Reise abspielen (Kamera fliegt die Route ab, Zeitraffer).
- Sammelkarten für Bahnhöfe, die man besucht hat – mit Seltenheit (wie oft fährt dort jemand hin?).
- Generative Kunst: Jede Fahrt erzeugt ein einzigartiges, ruhiges Poster aus Route, Uhrzeit und Wetter.
- „Heute vor einem Jahr"-Erinnerungen an Fahrten.
- Zeitreise-Ansicht: Die Karte zeigt nacheinander, wie dein persönliches Netz über Monate gewachsen ist.
- Geräusche der Verkehrsmittel als dezente Sounds beim Speichern (abschaltbar).
- Persönliche Rekorde: frühste Abfahrt, längste Fahrt ohne Umstieg, höchster Bahnhof, nördlichster Punkt.
- Heatmap der Tageszeiten/Wochentage als schönes Muster.
- „Was wäre, wenn": Wie viel Zeit hättest du im Auto im Stau verbracht?
- Mini-Spiele oder Challenges ("Fahre diesen Monat jede Wiener U-Bahn-Linie").
- Offline-Fahrtenbuch als schön gestaltetes PDF/Buch zum Ausdrucken am Jahresende.
Erfinde Besseres als diese Liste.

Diese Datei wird bei jedem Neustart einer Arbeitsrunde neu gelesen. Lies zu Beginn jeder Runde: diese Datei, `CLAUDE.md`, `docs/DESIGN.md`, `NACHTLOG.md` (was schon erledigt ist) und `git log --oneline -20`.

## Arbeitsweise pro Runde
1. Nächste offene Aufgabe aus dem Backlog unten nehmen (Priorität beachten) oder – wenn alles Wichtige erledigt ist – eine eigene Idee aus "Eigene Ideen" umsetzen bzw. eine neue dort eintragen und umsetzen.
2. Kurz planen, umsetzen, Unit-Tests ergänzen.
3. Qualitäts-Check: `npm run build`, `npm run lint`, Tests grün. Screenshots 390x844 hell **und** dunkel prüfen (selbst ansehen, nicht nur erzeugen). Keine Konsolenfehler.
4. Commit mit klarer Nachricht, Push auf den Nacht-Branch.
5. Eintrag in `NACHTLOG.md`: Uhrzeit, was, warum, wie getestet, Screenshot-Pfade, offene Punkte.
6. Aufgabe im Backlog abhaken (`[x]`), dann nächste Runde.

Arbeite in kleinen, abgeschlossenen Schritten (max. ca. 45 min pro Aufgabe). Lieber 10 fertige Verbesserungen als 1 halbe Großbaustelle. Ist eine Aufgabe zu groß: in Teilaufgaben zerlegen und ins Backlog schreiben.

## Harte Regeln (niemals brechen)
- **Branch:** Arbeite ausschließlich auf dem Branch `nachtschicht`. Niemals auf `main` committen, niemals mergen, kein Force-Push, keine History umschreiben.
- **Daten der Nutzer:** Gespeicherte Fahrten dürfen nie verloren gehen. Dexie-Schema nur mit Versionssprung + Migration + Test ändern. Den internen Datenbanknamen "takt" NICHT ändern.
- **Keine Kosten, keine Accounts, keine Schlüssel:** Keine Dienste einbauen, die Registrierung, API-Keys, Bezahlung oder unklare Nutzungsbedingungen haben. Keine Secrets ins Repo. Accounts/Login/Freunde (Supabase) sind heute Nacht **tabu** – das macht Johann gemeinsam mit uns.
- **Fair Use externer APIs** (Transitous, Photon/OSM, FOSSGIS-Routing, OpenFreeMap): sparsam, mit Cache, max. 1 Anfrage/Sekunde, keine Lasttests. Tests nutzen aufgezeichnete Antworten (Fixtures), nicht die Live-API.
- **Nur im Projektordner** arbeiten. Nichts außerhalb anfassen, nichts global installieren, keine Systemeinstellungen ändern.
- **Nichts veröffentlichen** außer Push auf den Branch `nachtschicht`. Kein Deploy auf eine öffentliche Seite, kein PR mergen, keine Nachrichten an Dritte.
- **Experimentelles nur im Labor** (standardmäßig aus), bis es ausgereift ist.
- **Kein Löschen von Features**, die Johann bestellt hat. Umbauen und verbessern ja, entfernen nur mit Begründung im Log.
- **Unsicher?** Nicht anhalten, sondern die vorsichtige, umkehrbare Variante wählen und die Frage unter "Fragen an Johann" in `NACHTLOG.md` notieren.
- **Design:** Immer `docs/DESIGN.md` ("Stein": neutral, minimalistisch, entspannt, Geist, ein Akzent #E0663F nur für live). Keine KI-Optik (Neon, Verläufe, Glow, Emojis als Icons).
- **Sprache:** Code/Commits Englisch, alle UI-Texte über i18n in Deutsch und Englisch.

## Backlog (von oben nach unten)

### P0 – Offenes fertigstellen
- [x] **Umbenennung in "Transitly"**: UI-Texte de/en, Titel, PWA-Manifest, README, CLAUDE.md, docs, package.json. Datenbankname/localStorage-Schlüssel intern behalten (kommentieren). GitHub-Repo NICHT umbenennen (macht Johann) – nur im Log vermerken.
- [x] **Testmatrix + `docs/coverage.md`**: mit wenigen echten Abfragen prüfen, welche Quelle wo greift (Haltestellensuche, Fahrplan, Streckenverlauf) für: Villach Hbf → Budapest-Keleti, Döbriach → Spittal (Bus), Wien U1, Tokio → Kyoto, New York Penn → Washington Union, Lissabon Cais do Sodré → Cacilhas (Fähre), Bangkok BTS, Lima (Bus), Kapstadt. Antworten als Fixtures speichern. Gefundene Bugs beheben.
- [x] **Bug-Jagd**: Alle Flows einmal komplett durchklicken (Fahrt suchen, nachtragen manuell, Detail, Löschen, Passport, Profil, Abzeichen, Einstellungen, Export/Import, hell/dunkel, offline). Alles Kaputte reparieren.

### P1 – Große geplante Features
- [ ] **Check-in mit einem Tipp** ("Ich fahre jetzt"): Standort nur beim Tippen, Haltestellen in der Nähe (Transitous + OSM), Abfahrtstafel (letzte 10 + nächste 60 min), Tipp = eingecheckt. Aktive Fahrt im Live-Activity-Stil (Countdown nach Fahrplan, Fortschritt, nächster Halt, Halteliste), Ausstieg wählen/"Aussteigen". Aktive Fahrt übersteht App-Neustart. Ohne Netz: manuell. Gespeichert wird nur der gefahrene Abschnitt mit Halten + Geometrie.
- [x] **Linien sammeln**: Netze mit Linienlisten (Start: Wiener U-Bahn aus der vorhandenen Datei, Wiener Straßenbahn, Grazer Tram, S-Bahn Kärnten). Fortschritt pro Netz, eigene Ansicht im Profil. Datenstruktur so, dass neue Netze nur eine Datei sind.
- [x] **CO₂-Bilanz**: pro Fahrt und gesamt gegenüber Auto (Faktoren mit Quelle in docs/ dokumentieren), im Detail, Passport und Profil.
- [ ] **KlimaTicket-Rechner**: in den Einstellungen einschaltbar (Preis + Gültigkeitszeitraum eingeben). Vergleich mit geschätzten Einzelticketpreisen (Annahmen dokumentieren, klar als Schätzung kennzeichnen). Karte im Passport "Hat sich gelohnt?".
- [ ] **Transitly Wrapped**: Jahresrückblick als 4–6 teilbare Story-Bilder (1080x1920, im Stein-Look, offline per Canvas erzeugt), Teilen über Web Share API bzw. Download.
- [x] **Teilbare Fahrt-Karte**: einzelne Fahrt als schönes Bild (Karte + Linie + Eckdaten) teilen.

### P2 – Qualität
- [ ] Performance: Startzeit, Bundle-Größe (MapLibre lazy laden), flüssiges Scrollen.
- [ ] Barrierefreiheit: Kontraste, Fokus, Screenreader-Labels, reduzierte Bewegung.
- [ ] Onboarding beim ersten Start (2–3 ruhige Screens: was die App kann, Standort-Erklärung).
- [ ] Leere Zustände und Fehlermeldungen überall menschlich und hilfreich.
- [ ] Fahrten bearbeiten (Zeiten, Linie, Verkehrsmittel, Notiz).
- [ ] Favoriten/zuletzt genutzte Haltestellen in der Suche.
- [ ] Import: CSV und Träwelling-Export (falls offenes Format), mit Vorschau.

### Eigene Ideen
Stehen in `IDEEN.md` (siehe Ideen-Ritual). Setze sie im Wechsel mit dem Backlog um, sobald P0 erledigt ist – nicht erst am Ende. Die Reihenfolge innerhalb von P1/P2 darfst du frei ändern, wenn du gute Gründe hast (im Log begründen).

## Morgens
Gegen Ende der Nacht (siehe Stoppzeit im Skript) bzw. in der letzten Runde: `MORGENBERICHT.md` schreiben – kurz und für Johann verständlich (Deutsch): Was ist neu (mit Screenshot-Pfaden), was soll er zuerst ausprobieren, was ist offen, "Fragen an Johann". Dann einen Pull Request `nachtschicht` → `main` als **Entwurf** öffnen (nicht mergen).
