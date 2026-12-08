# Design system: "Nachtzug"

Every UI decision in takt follows this document. If something is not covered here, extend this
document first, then build.

## Guiding idea

**Station departure board + transit network map.**

- **Package data, don't dump it.** Never show raw numbers or lists when a card, a line or a badge
  can tell the story. "3 h 12 min · 287 km" beats `duration: 11520`.
- **Status is color-coded.** Every transport mode has exactly one color, used consistently on the
  globe, on tickets, in stats and in legends.
- **Boringly obvious.** One primary action per screen, no hidden gestures for essential actions,
  labels over icons when in doubt.

## Colors

All colors live as CSS custom properties in `src/styles/tokens.css`. Never hard-code a hex value in a
component.

### Base

| Token                | Value     | Use                                 |
| -------------------- | --------- | ----------------------------------- |
| `--color-bg`         | `#0B1020` | App background, ocean on the globe  |
| `--color-land`       | `#151B2E` | Land on the globe, raised surfaces  |
| `--color-text`       | `#F2F4F8` | Primary text                        |
| `--color-text-muted` | `#8A93A8` | Secondary text, captions, borders   |
| `--color-accent`     | `#FFC93C` | Platform yellow: primary action, focus, highlights |

### Transport modes

| Mode                       | Token                  | Value     |
| -------------------------- | ---------------------- | --------- |
| Long-distance train        | `--mode-long-distance` | `#FF5A5F` |
| Regional train             | `--mode-regional`      | `#FF9F43` |
| S-Bahn / U-Bahn (metro)    | `--mode-metro`         | `#4DA3FF` |
| Tram                       | `--mode-tram`          | `#2ED3A6` |
| Bus                        | `--mode-bus`           | `#B57BFF` |
| Ferry                      | `--mode-ferry`         | `#3DD9EB` |
| Cable car / gondola        | `--mode-cable-car`     | `#F368E0` |

Mode colors are for **identity**, not for decoration. Don't use them for buttons or general
highlights — that is what the accent is for.

## Typography

| Font               | Token          | Use                                                       |
| ------------------ | -------------- | --------------------------------------------------------- |
| **Inter**          | `--font-ui`    | All UI text: labels, headings, body                       |
| **Departure Mono** | `--font-board` | Times, durations, kilometers, station codes, line numbers |

Rule of thumb: if it would appear on a departure board, it's Departure Mono. Use
`font-variant-numeric: tabular-nums` for Inter numbers that must align.

Both fonts are bundled locally (via Fontsource) so the app renders correctly offline.

## Map / globe

- **Dark globe** (MapLibre globe projection) with a **subtle atmosphere** — a soft blue rim light,
  not a glowing sci-fi sphere.
- **The globe fills the free area** between header and collapsed sheet, overflowing it slightly
  (Flighty-style). The start view frames all trips: a fitted close-up when they are close together,
  otherwise the filling globe centered on them (never on a pole).
- **Hardly any labels.** No street names, no POIs. At most country/city names at low contrast,
  only when zoomed in.
- **Routes glow** in their transport mode color (a wide, blurred, low-opacity line under a thin
  sharp line). Each leg of a trip has its own mode color. Glow and line keep a minimum width, so even
  a short route reads as a glowing line from far away.
- **Real track geometry** where known (Transitous `legGeometry`). Without it the route is a
  **dashed great-circle arc** — honest about being approximate.
- **Older trips are thinner** (and slightly less opaque); recent trips stand out.
- **Stations are dots**, **larger the more often visited**. Dots use `--color-text` with a thin
  `--color-bg` outline, and stay small when zoomed far out.
- **Every city in a trip is labeled** (Inter Medium, `--color-text`, once per city, next to the dot).
  These labels win collisions: basemap names never cover a station dot.

## Components

### Trip card ("ticket")

Trips are shown as **tickets**: a card in `--color-land` with a **perforated edge** (semicircle
cut-outs and a dashed tear line between the main part and the stub).

- Main part: origin → destination (station codes in Departure Mono, names in Inter below),
  departure/arrival times in Departure Mono.
- Stub: mode color stripe, line number, distance, duration.
- No more than three levels of text hierarchy per ticket.

### Departure board (connections)

Connection results look like a station departure board: rows on `--color-land` separated by dashed
rules, departure time large in Departure Mono and `--color-accent`, arrival below in muted text,
line numbers as small plates in the mode color, duration and changes on the right.

### Primary action ("Add trip")

A platform-yellow (`--color-accent`) plate with notched ticket edges, label in Departure Mono
uppercase. Only one per screen.

### Example content

Demo data carries a rotated "Example" stamp in `--color-accent` and a dashed hint box, and disappears
as soon as real data exists.

### General

- Small, focused components. One component, one job.
- Touch targets at least 44 × 44 px. Mobile-first; desktop gets more space, not more features.
- Respect safe-area insets (`env(safe-area-inset-*)`).

## Motion

Subtle and purposeful. Always honor `prefers-reduced-motion: reduce` (disable all of the below).

- **Globe turns into place on start**: it begins rotated ~70° and eases to the start view (3 s).
- **New route draws itself** along its path when a trip is added, leg after leg, after the camera
  has flown there.
- UI transitions: 150–250 ms, ease-out. No bouncing, no parallax.
