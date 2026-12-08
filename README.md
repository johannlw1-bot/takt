# takt

**Log your public transport trips worldwide and see them on a 3D globe.**

takt is a mobile-first, offline-first Progressive Web App — inspired by Flighty, but for trains,
buses, trams, metros, ferries and cable cars. Every trip you log lives on your device and is drawn on
a dark, glowing globe in the color of its transport mode.

> Status: early skeleton. No features yet.

## Principles

- **Mobile-first** — built for your phone, works on desktop.
- **Offline-first** — trips are stored locally (IndexedDB); the app shows them without a network.
- **Private by default** — no account, no tracking, your data stays on your device.
- **Design system "Nachtzug"** — departure board meets transit map. See [docs/DESIGN.md](docs/DESIGN.md).

## Tech stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- [MapLibre GL JS](https://maplibre.org/) v5 (globe projection)
- [Dexie](https://dexie.org/) (IndexedDB)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)
- Fonts: [Inter](https://rsms.me/inter/), [Departure Mono](https://departuremono.com/) (bundled via Fontsource)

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

The UI is available in English and German (detected from the browser language).

## Data sources & attribution

- **Map data** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available
  under the Open Database License (ODbL).
- **Map tiles** by [OpenFreeMap](https://openfreemap.org/) (OpenMapTiles schema).
- **Transit data / routing** via [Transitous](https://transitous.org/), a community-run public
  transport routing service built on open data from many transit agencies and feed publishers.

## License

[MIT](LICENSE)
