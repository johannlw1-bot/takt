# takt — project rules

takt is a mobile-first PWA to log public transport trips worldwide (train, bus, tram, metro, ferry,
cable car) and show them on a 3D globe. Think Flighty, but for the ground.

## Stack

- Vite + React + TypeScript
- Overview globe: three.js via globe.gl, NASA textures, real-time day/night (`src/components/EarthGlobe/`)
- Trip detail map: MapLibre GL JS v5+, flat (`src/components/RouteMap/`)
- Dexie / IndexedDB for all user data (`src/db/`)
- CSS custom properties for design tokens (`src/styles/tokens.css`), plain CSS per component
- PWA via `vite-plugin-pwa` (service worker precaches the app shell)
- Simple i18n: English (default) + German (`src/i18n/`); language, units etc. are settings in Dexie (`src/settings/`)

## Rules

1. **Mobile-first.** Design and build for a ~375 px wide touch screen first, then scale up.
2. **Offline-first.** Trips are stored locally in IndexedDB. The app must start and show all saved
   trips without a network connection. Network is only for enhancements (map tiles, routing,
   station search) and every network call must fail gracefully.
3. **Design always follows `docs/DESIGN.md`.** No hard-coded colors or fonts in components — use the
   tokens. If something new is needed, update DESIGN.md and the tokens first.
4. **Small components.** One component, one job, one folder (`Component.tsx` + `Component.css`).
   Split anything that grows past ~150 lines.
5. **Commit after every feature.** Small, focused commits with a clear message. Run `npm run build`,
   `npm run lint` and `npm test` before committing.
6. **Language:** code, comments, commit messages and docs in English. Every user-facing string goes
   through i18n with both `en` and `de` translations — never inline UI text.
7. **Attribution:** keep map/data attribution visible (OpenStreetMap contributors, OpenFreeMap,
   Transitous, NASA imagery) wherever their data is shown.

## Commands

- `npm run dev` — dev server
- `npm run build` — type-check + production build
- `npm run lint` — oxlint
- `npm test` — unit tests (Vitest; pure logic in `src/lib/`, Dexie migrations via fake-indexeddb)
- `npm run preview` — serve the production build (test PWA/offline here)
- `npm run glyphs` — regenerate the Inter map label glyphs in `public/fonts/` (bundled, so labels work offline; OpenFreeMap has no Inter)
