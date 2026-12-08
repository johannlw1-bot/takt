# takt

**Log your public transport trips worldwide and see them on a 3D globe.**

takt is a mobile-first, offline-first Progressive Web App — inspired by Flighty, but for trains,
buses, trams, metros, ferries and cable cars. Every trip you log lives on your device and is drawn as a
glowing route on a realistic 3D Earth — with real-time day and night — in the color of its transport mode.

> Status: early. You can search connections worldwide, log trips and see them on the globe.

## Features

- **Add trips** by searching stops worldwide and picking your connection from a departure board
  (via Transitous), or enter a trip manually.
- **Real routes**: the actual track geometry of every leg is stored locally, so routes stay visible
  offline. Distances are measured along the track.
- **Living globe**: NASA day and night imagery blended by the real position of the sun, city
  lights, atmosphere, stars. Glowing routes in transport-mode colors, a light travelling along your
  newest trip, stations sized by visits.
- **Trip detail**: tap a route or ticket for a flat map zoomed to it.
- **Settings**: language, appearance (system/light/dark), km/mi, real-time or always-day globe, JSON export/import, delete all data.
- **Offline-first**: the app starts and shows all saved trips without a network connection.

## Principles

- **Mobile-first** — built for your phone, works on desktop.
- **Offline-first** — trips are stored locally (IndexedDB); the app shows them without a network.
- **Private by default** — no account, no tracking, your data stays on your device.
- **Design system "Stein"** — neutral, minimal, calm; light and dark. See [docs/DESIGN.md](docs/DESIGN.md).

## Tech stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- [globe.gl](https://globe.gl/) / [three.js](https://threejs.org/) (overview globe),
  [solar-calculator](https://github.com/vasturiano/solar-calculator) (sun position)
- [MapLibre GL JS](https://maplibre.org/) v5 (trip detail map)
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

The UI is available in English and German (follows the system language, or pick one in Settings).

## Data sources & attribution

- **Map data** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available
  under the Open Database License (ODbL).
- **Map tiles** by [OpenFreeMap](https://openfreemap.org/) (OpenMapTiles schema).
- **Earth imagery** by NASA, bundled in `public/textures/` (resized to 4096×2048, WebP):
  - Day: [Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/),
    July 2004 (`world.200407.3x5400x2700.jpg`). Credit: NASA Earth Observatory.
  - Night: [Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/),
    grayscale 3 km (`BlackMarble_2016_3km_gray.jpg`, Suomi NPP VIIRS). Credit: NASA Earth Observatory.

  **License:** per the [NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/),
  NASA imagery (including texture maps) is generally not subject to copyright in the United States
  and may be used for educational or informational purposes, explicitly including computer
  graphical simulations and web pages. NASA should be acknowledged as the source, and the imagery must
  not imply NASA endorsement. takt credits NASA on the globe and under Settings → About.
- **Transit data / routing** via [Transitous](https://transitous.org/) ([sources](https://transitous.org/sources/)),
  a community-run public transport routing service built on open data from many transit agencies and
  feed publishers. takt follows the [Transitous usage policy](https://transitous.org/api/): requests
  only on user action (debounced, cached), non-commercial, open source.
  Consider [donating to Transitous](https://transitous.org/donate/).

## License

[MIT](LICENSE)
