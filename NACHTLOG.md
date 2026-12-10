# Nachtlog

Einträge der autonomen Nachtschicht, neueste unten. Jede Runde: Uhrzeit, was, warum, wie getestet,
Screenshot-Pfade, offene Punkte.

## Fragen an Johann

_(noch keine)_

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
