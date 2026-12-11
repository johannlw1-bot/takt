# Transitly — project rules

Transitly (formerly "takt") is a mobile-first PWA to log public transport trips worldwide (train, bus, tram, metro, ferry,
cable car) and show them on a map that zooms from the globe down to the street. Think Flighty, but for the ground.

## Stack

- Vite + React + TypeScript
- One map: MapLibre GL JS v5+ in the globe projection, zooming from the whole Earth to street level,
  own style "Stein" (light/dark) on OpenFreeMap tiles (`src/components/TripMap/`). Used for the
  overview card, the passport and the full-screen trip detail. No three.js.
- Dexie / IndexedDB for all user data (`src/db/`). Every leg stores its stops and the full-resolution
  track; the map draws the track, else stop by stop, and only with nothing known a dashed arc.
- Bundled reference data in `src/data/` (Austrian state boundaries from Natural Earth, Vienna U-Bahn
  lines); badges are computed offline from the trips (`src/lib/badges.ts`)
- CSS custom properties for design tokens (`src/styles/tokens.css`, light + dark via `<html data-theme>`), plain CSS per component
- PWA via `vite-plugin-pwa` (service worker precaches the app shell)
- Simple i18n: English (default) + German (`src/i18n/`); language, units etc. are settings in Dexie (`src/settings/`)

## Rules

1. **Mobile-first.** Design and build for a ~375 px wide touch screen first, then scale up.
2. **Offline-first.** Trips are stored locally in IndexedDB. The app must start and show all saved
   trips without a network connection. Network is only for enhancements (map tiles, routing,
   station search) and every network call must fail gracefully.
3. **Design always follows `docs/DESIGN.md`.** No hard-coded colors or fonts in components — use the
   tokens. If something new is needed, update DESIGN.md and the tokens first. Only exception: the
   badge enamel colors, kept in `src/components/Badge/palette.ts`.
4. **Small components.** One component, one job, one folder (`Component.tsx` + `Component.css`).
   Split anything that grows past ~150 lines.
5. **Commit after every feature.** Small, focused commits with a clear message. Run `npm run build`,
   `npm run lint` and `npm test` before committing.
6. **Language:** code, comments, commit messages and docs in English. Every user-facing string goes
   through i18n with both `en` and `de` translations — never inline UI text.
7. **Attribution:** keep map/data attribution visible (OpenStreetMap contributors, OpenFreeMap,
   Transitous) wherever their data is shown. The map's attribution is one visible line, never
   collapsed behind an "i".
8. **Light and dark.** Every screen must work in both themes. Read colors from tokens only (in TS:
   `readTokens(names, theme)` from `src/lib/tokens.ts`, never hard-coded).

## Commands

- `npm run dev` — dev server
- `npm run build` — type-check + production build
- `npm run lint` — oxlint
- `npm test` — unit tests (Vitest; pure logic in `src/lib/`, Dexie migrations via fake-indexeddb)
- `npm run preview` — serve the production build (test PWA/offline here)
- `npm run glyphs` — regenerate the Geist map label glyphs in `public/fonts/` (bundled, so labels work offline; OpenFreeMap has no Geist)
