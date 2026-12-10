# Nachtlog

Einträge der autonomen Nachtschicht, neueste unten. Jede Runde: Uhrzeit, was, warum, wie getestet,
Screenshot-Pfade, offene Punkte.

## Fragen an Johann

- **Bangkok BTS als Zug oder Metro?** MOTIS meldet die BTS als `SUBURBAN` → Kategorie *Zug*. Gefühlt ist sie eine
  Metro (Hochbahn). Soll ich Linien wie BTS/MRT/Skytrain per Namensliste zur Metro machen? (Heute Nacht nicht geändert.)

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
