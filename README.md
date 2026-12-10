# Transitly

**Log your public transport trips worldwide and see them on a map — from the globe down to the street.**

Transitly (formerly "takt") is a mobile-first, offline-first Progressive Web App — inspired by Flighty, but for trains,
buses, trams, metros, ferries and cable cars. Every trip you log lives on your device and is drawn on one
calm map that zooms continuously from the whole globe down to street level, in light and dark.

> The app was called "takt" until December 2026. The GitHub repository and the internal database
> name still say `takt` (renaming the database would lose stored trips).

> Status: early. You can search connections worldwide, log trips and see them on the map.

## Features

- **Add trips** by searching stops worldwide and picking your connection from a departure board
  (via Transitous), or enter a trip manually.
- **Real routes**: the actual track geometry of every leg is stored locally, so routes stay visible
  offline. Distances are measured along the track.
- **One map**: MapLibre in the globe projection with the own "Stein" style — zoom from the whole
  Earth down to the street. Your routes are the only strong lines on it.
- **Trip detail**: tap a trip (in the list, the passport or on the map) for a full-screen map zoomed
  to it, with every stop named and a sheet with date, times, distance, CO₂ saved and the stop list.
  Manual trips are matched to their Transitous connection to get stops and the real route.
- **Passport & profile**: kilometers, countries, stations, time on the move, CO₂ saved, by mode.
- **Badges**: enamel pins computed offline from your trips (first ride, 1,000 / 3,000 / 10,000 km,
  night train, cable car, 4 countries, all six modes, all 9 Austrian states, every Vienna U-Bahn
  line), each with the date it was earned or your progress.
- **Settings**: name and home town, language, appearance (system/light/dark), km/mi, JSON export/import
  (trips, stations and your "member since" date), delete all data.
- **Offline-first**: the app starts and shows all saved trips without a network connection.

## Principles

- **Mobile-first** — built for your phone, works on desktop.
- **Offline-first** — trips are stored locally (IndexedDB); the app shows them without a network.
- **Private by default** — no account, no tracking, your data stays on your device.
- **Design system "Stein"** — neutral, minimal, calm; light and dark. See [docs/DESIGN.md](docs/DESIGN.md).

## Tech stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- [MapLibre GL JS](https://maplibre.org/) v5 (the map, globe projection)
- [Dexie](https://dexie.org/) (IndexedDB)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)
- Font: [Geist](https://vercel.com/font) (bundled via Fontsource, SIL Open Font License)

## Setup

Requires Node.js 20.19+ (or 22.12+).

```bash
git clone https://github.com/johannlw1-bot/takt.git
cd takt
npm install
npm run dev
```

| Command           | What it does                              |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Start the dev server                      |
| `npm run build`   | Type-check and build for production       |
| `npm run preview` | Serve the production build (test offline) |
| `npm run lint`    | Lint with oxlint                          |
| `npm test`        | Unit tests (Vitest)                       |
| `npm run glyphs`  | Rebuild the Geist map label glyphs        |

The UI is available in English and German (follows the system language, or pick one in Settings).

## Data sources & attribution

- **Map data** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available
  under the Open Database License (ODbL).
- **Map tiles** by [OpenFreeMap](https://openfreemap.org/) (OpenMapTiles schema).
- **Transit data / routing** via [Transitous](https://transitous.org/) ([sources](https://transitous.org/sources/)),
  a community-run public transport routing service built on open data from many transit agencies and
  feed publishers. Transitly follows the [Transitous usage policy](https://transitous.org/api/): requests
  only on user action (debounced, cached), non-commercial, open source.
  Consider [donating to Transitous](https://transitous.org/donate/).
- **Austrian state boundaries** (`src/data/austria-states.geojson`, for the "Bundesländer" badge) from
  [Natural Earth](https://www.naturalearthdata.com/) (Admin 1 – States, Provinces), public domain.

## License

[MIT](LICENSE)
