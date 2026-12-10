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
