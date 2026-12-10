# Redesign "Stein" – Auftrag

Wir bauen die komplette Oberfläche von takt neu. Alle Funktionen (Dexie, Transitous, Statistik, Einstellungen, Migrationen) bleiben, nur Design, Karte und Fahrtdaten werden erweitert. Arbeite in den Phasen unten, nach jeder Phase build + lint + test, Screenshots (390x844, hell UND dunkel) und ein eigener Commit + Push.

## Phase 1 – Designsystem "Stein" (docs/DESIGN.md komplett neu schreiben, Tokens in src/styles/tokens.css)
- Stimmung: neutral, minimalistisch, entspannt. Keine Neon-/KI-Farben, keine Verläufe, keine Effekte.
- Hell: Hintergrund #F3F2EF, Karten #FFFFFF mit 1px Rand #E6E4DF, Text #1B1B19, Text gedämpft #6E6C66, Flächen sekundär #E9E7E2.
- Dunkel (automatisch per prefers-color-scheme, plus Auswahl in den Einstellungen: System/Hell/Dunkel): Hintergrund #121211, Karten #1C1C1A, Rand #2A2A27, Text #F1F0EC, gedämpft #9C9A93.
- Primärbutton: volle Pille in Textfarbe (hell: schwarz mit weißer Schrift, dunkel: umgekehrt). Sekundär: Karte mit Rand.
- Einziger Akzent: #E0663F, NUR für "live"-Zustände (eingecheckt, nächster Halt, aktueller Fortschritt).
- Verkehrsmittel gedämpft, nur als kleine Punkte/Balken: Zug #3F5A73, Bus #8C6E4E, U-Bahn #5E7F6B, Tram #A0605A, Seilbahn #7A6A8F, Fähre #4F8A8B (im Dunkelmodus jeweils etwas heller).
- Schrift: Geist (lokal gebündelt via @fontsource, offline), Zahlen tabular. Departure Mono komplett entfernen.
- Formen: Karten-Radius 28px, kleine Elemente 22px, Pillen 999px, runde Icon-Buttons 44px, Touch-Ziele min. 44px. Icons: dünne Linien-Icons (1.7px), einheitlich.
- Entfernen: Fahrkarten-Look mit Perforation, Reisepass-Zeile (P<TAKT...), Anzeigetafel-Optik, Glow-Effekte.

## Phase 2 – Layout & Screens
- Schwebende Tab-Leiste unten (Pille, mit Rand und leichtem Schatten, 4 runde Icon-Tabs, aktiver Tab gefüllt in Textfarbe): Fahrten, Passport, Freunde (noch ausgeblendet), Profil.
- Start: Datum klein + "Servus, <Name>" groß, rechts runder Einstellungs-Button. Darunter eine Karte mit der Karte/dem Globus (Phase 3), Statistik-Zeile (km dieses Jahr, Fahrten, Länder), Buttons "Ich fahre jetzt" (Primär) + runder "+"-Button (Fahrt nachtragen), "Letzte Fahrten" als schlichte Zeilen (rundes Icon, "Döbriach → Spittal", darunter Linie · Dauer · Datum + Uhrzeit, rechts km).
- Passport: Zeitraum-Umschalter als Segment-Pille (Gesamt/Jahre), Hauptkarte mit Fortschrittsring (Kilometer in der Mitte, Ring = Fortschritt zum nächsten km-Abzeichen) und 4 Kennzahlen, darunter "Nach Verkehrsmittel" als Liste mit dünnen Balken. Kleine Distanzen: statt "0,02-mal um die Erde" ein passender Vergleich ("etwa Wien → Venedig").
- Profil: Avatar, Name, Ort, Kennzahlen (km, Abzeichen x/40, CO₂ gespart), Abzeichen-Raster 3 Spalten (Phase 5).
- Einstellungen: im neuen Look, inkl. Erscheinungsbild System/Hell/Dunkel.
- Lange Liniennamen nie mitten im Wort umbrechen (kürzen mit …).

## Phase 3 – Karte: ein durchgehender Zoom vom Globus bis zur Straße
- Den three.js/globe.gl-Globus entfernen. Es gibt nur noch EINE MapLibre-Karte mit Globe-Projektion, die stufenlos vom ganzen Globus bis auf Straßenebene zoomt.
- Eigener Kartenstil "Stein" (OpenFreeMap-Vektorkacheln) in hell und dunkel, Vorbild: design-ref/map-zoom-example.svg. Land #EFEEEA, Wasser #CFD8DC, Flüsse in Wasserfarbe, Straßen weiß mit feinem grauem Rand, Bahnstrecken dezent grau gestrichelt, Ortsnamen klein und gedämpft, keine POIs. Ausgezoomt: heller ruhiger Globus, Land hell, Meer leicht grau, dezenter Schatten.
- Fahrten als Linien in Textfarbe (mit heller Kontur für Lesbarkeit), Start/Ziel als schwarze Punkte mit weißem Kern, Zwischenhalte als kleine weiße Punkte mit dunklem Rand.

## Phase 4 – Fahrt-Detail mit echten Halten (wichtig!)
- Datenmodell erweitern (Dexie-Version erhöhen, Migration ohne Datenverlust): jeder Leg speichert zusätzlich stops: [{ id, name, lat, lon, arrival, departure }] in Fahrtreihenfolge, inkl. Start und Ziel. Quelle: intermediateStops/from/to aus der Transitous-Verbindung, beim Speichern übernehmen. Beim Check-in später nur die Halte zwischen Ein- und Ausstieg.
- Tippt man eine Fahrt an (Liste, Passport, Karte): Vollbild-Karte, automatisch auf genau diese Strecke gezoomt (fitBounds mit Padding für das Blatt unten), echte Streckengeometrie, alle Halte als Punkte mit Namen (Kollisionen vermeiden), Tippen auf einen Halt zeigt Name + Uhrzeit. Zoom-Buttons +/- rechts, Zurück-Button oben links.
- Blatt unten (Radius 32 oben, Griff): Linien-Pille (z. B. "Bus 5110"), Betreiber, Titel "Döbriach → Spittal", IMMER Datum + Uhrzeit ("Dienstag, 8. Dez 2026 · 07:12 – 07:41", in der Zeitzone des Abfahrtsorts), Kennzahlen (Strecke, Dauer, CO₂ gespart) und Halteliste mit Zeiten. Bei Umstiegen: jeder Leg eigener Abschnitt, Umstieg markiert.
- Manuell eingetragene Fahrten: beim Speichern versuchen, per Transitous eine passende Verbindung (gleiche Start/Ziel-Halte, Zeit ± 60 min, gleiches Verkehrsmittel) zu finden und Halte + Geometrie zu übernehmen; sonst gestrichelte Linie und Button "Strecke ergänzen". Für bestehende Fahrten ohne Halte: Button "Details nachladen" (funktioniert nur, solange der Fahrplan gilt, sonst freundliche Meldung).
- Unit-Tests für Migration und Stop-Speicherung.

## Phase 5 – Abzeichen
- In design-ref/badges/ liegen 9 SVG-Vorlagen (Emaille-Pin-Look: Metallrand, cremefarbene oder schwarze Fläche, Linien-Illustration, ein kleiner #E0663F-Akzent; gesperrte Abzeichen grau). Übernimm diesen Stil und lege die Abzeichen als React-SVG-Komponenten an, jedes mit eigener Form (Kreis, Sechseck, Achteck, Wappen, abgerundetes Quadrat) und eigener Illustration. Im Dunkelmodus müssen sie genauso gut aussehen.
- Abzeichen-Logik in src/lib/badges.ts (aus den Fahrten berechnet, offline): Erste Fahrt, 1.000 / 3.000 / 10.000 km, Nachtzug (Abfahrt nach 21 Uhr, Ankunft am nächsten Tag), Gipfelstürmer (erste Seilbahn), Grenzgänger (Fahrten in 4 Ländern), Alle Öffis (alle 6 Verkehrsmittel), Bundesländer (Fahrten in x von 9 österreichischen Bundesländern). Jedes Abzeichen mit Datum, wann es erreicht wurde; gesperrte zeigen Fortschritt ("5 von 9"). Unit-Tests dazu.
- Neues Abzeichen = kurze, ruhige Animation + Hinweis nach dem Speichern einer Fahrt.

Halte dich bei allem an CLAUDE.md (offline-first, i18n de/en, kleine Komponenten). Aktualisiere CLAUDE.md, wo sich Regeln geändert haben. design-ref/ ist nur Vorlage und gehört nicht in den App-Build. Wenn etwas unklar ist oder eine Entscheidung ansteht, frag, bevor du rätst.
