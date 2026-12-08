# Design system: "Nachtzug"

Every UI decision in takt follows this document. If something is not covered here, extend this
document first, then build.

## Guiding idea

**Station departure board + transit network map — over a real Earth at night.**

The overview is a **realistic Earth** (NASA imagery, real-time day and night). Everything around
it — header, sheet, tickets, dialogs — stays in the dark **"Nachtzug"** UI.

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

### Overview globe

Passed to WebGL shaders, so these must stay plain hex values.

| Token                  | Value     | Use                                                   |
| ---------------------- | --------- | ----------------------------------------------------- |
| `--color-space`        | `#04060D` | Space behind the globe, header fade                   |
| `--color-atmosphere`   | `#5D9BFF` | Atmosphere glow at the globe's rim                    |
| `--color-night-lights` | `#FFC46B` | City lights on the night side (warm yellow)           |
| `--color-twilight`     | `#FF8A4C` | Warm tint on the land at dusk and dawn                |
| `--color-star`         | `#DFE6FF` | Stars                                                 |

### Transport categories

takt knows exactly **six categories**. Which vehicle belongs where is decided in one place,
`src/lib/modes.ts` (Transitous/MOTIS modes and modes of older takt versions → category).

| Category  | Includes                                              | Token              | Value     |
| --------- | ----------------------------------------------------- | ------------------ | --------- |
| Train     | Long-distance, high-speed, regional, S-Bahn, night    | `--mode-train`     | `#FF5A5F` |
| Metro     | U-Bahn, subway                                        | `--mode-metro`     | `#4DA3FF` |
| Tram      | Tram, streetcar, light rail                           | `--mode-tram`      | `#2ED3A6` |
| Bus       | City bus, coach                                       | `--mode-bus`       | `#B57BFF` |
| Ferry     | Ferry, boat                                           | `--mode-ferry`     | `#3DD9EB` |
| Cable car | Aerial cable car, gondola, funicular, rack railway    | `--mode-cable-car` | `#F368E0` |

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

## Overview globe (start screen)

A **realistic, living Earth** (three.js via globe.gl, `src/components/EarthGlobe/`) — think Flighty.

- **Textures:** NASA Blue Marble (day) and Black Marble (night lights), bundled as 4096×2048 WebP
  in `public/textures/` so the globe works offline.
- **Real-time day and night:** a shader blends day and night by the **actual position of the sun**
  (solar-calculator), with a soft twilight zone and a faint warm tint on the land at dusk.
  Night: land barely visible in cool moonlight, city lights in `--color-night-lights`.
  The day side is **bright and vivid** like a sunny satellite photo (Flighty-style: lifted shadows,
  a little extra saturation, clear blue oceans); the night side stays dark with city lights.
  Setting "Always day" lights the whole globe.
- **Atmosphere** glow at the rim (`--color-atmosphere`), a **subtle static starfield** behind.
- **The globe fills the free area** between header and collapsed sheet, overflowing the screen
  sides slightly, centered on all trips (never on a pole).
- **Slow rotation on start** until the first touch; then the globe stays where the user puts it.
- **Routes glow** in their transport mode color: stacked lines from wide and faint to a sharp,
  lighter core (the stencil buffer keeps translucent layers from doubling up at bends). Line widths
  are in screen pixels, so even a short route reads as a glowing line from far away.
  **Towards the horizon the glow fades out** (and so does the traveling light): seen edge-on, a
  route would otherwise pile its glow into one bright blob at the rim.
- **Real track geometry** where known; otherwise a **dashed great-circle arc**.
- **The newest trip is brightest** and a **point of light travels along it**, again and again.
  Older trips are thinner and slightly dimmer.
- **Stations are small glowing dots** (larger the more often visited), **every city in a trip is
  labeled** (Inter Medium, once per city). Overlapping labels are hidden, most visited first.
- **Tap a route** (or a ticket) to open the detail view. Hit-testing is finger-sized (24 px).
- **Performance:** device pixel ratio capped at 2, rendering pauses while the tab is hidden or
  another view covers the globe. Target: smooth 60 fps on phones.

## Detail map (one trip)

The flat **MapLibre** map (`src/components/RouteMap/`), opened by tapping a trip, zoomed to its
route. Back button (top left) and the system back gesture return to the globe.

- **Dark, flat map** on OpenFreeMap vector tiles: land `--color-land`, water `--color-bg`.
- **Hardly any labels.** No street names, no POIs. Country/city names at low contrast, only when
  zoomed in.
- Routes, dashed arcs, station dots and city labels follow the same rules as on the globe; the
  selected trip is highlighted, all others dimmed.
- Attribution sits above the collapsed sheet, always visible.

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

### Settings sheet

Opened from the small **gear icon** in the header (no large buttons in the header). A bottom sheet
dialog on `--color-bg` with sections, each titled in Departure Mono uppercase `--color-accent`,
separated by dashed rules: Language, Units, Globe, Data, About. Choices are **segmented controls**
(the selected segment tinted with the accent). Destructive actions are red links with a
confirmation dialog.

### Tab bar

The app has two main areas, switched by a **slim tab bar** at the bottom
(`src/components/TabBar/`): **Trips** (globe + trip sheet) and **Passport** (statistics). A third
tab, **Friends**, is already defined but hidden until it exists.

- Height `--tab-bar-height` (56 px) plus the bottom safe-area inset, on `--color-bg` with blur,
  separated from the content by a **dashed tear line** (like a ticket).
- Each tab: a 22 px line icon over a label in Departure Mono uppercase (0.625rem, wide tracking),
  muted when inactive. The active tab is `--color-accent` with a short accent **platform light**
  (16 × 3 px bar) on the tear line above it.
- Hidden while a trip's detail map is open (that view has its own back button).

### Passport

The statistics page, modelled on a travel passport. Everything is computed offline from
IndexedDB (`src/lib/stats.ts`); **demo trips never count**.

- **Period filter** at the top: "All time" plus one chip per year that has trips (newest first),
  in a horizontally scrolling row. Chips look like segmented-control options (accent tint when
  selected).
- **Passport card** (the hero): a `--color-land` card with ticket notches and a dashed tear line.
  Top part: "TAKT · PASSPORT" and the period in Departure Mono `--color-accent`, the total distance
  large in Departure Mono, "x times around the Earth" (40,075 km) with a thin progress track for
  the current lap. Bottom part: trips, stations, countries, lines and time on the move as
  label/value pairs (labels uppercase muted, values Departure Mono). A muted machine-readable
  line (`P<TAKT<<…`) closes the card, like a real passport.
- **Category tiles**, two per row, only for categories with trips: mode-color stripe on top, a
  tint of the mode color on `--color-land`, distance in Departure Mono in the mode color, trip
  count below. Tapping opens the category detail.
- **Highlight cards**: longest trip, most ridden route (A ⇄ B, either direction; shown from two
  rides on), most visited station. Small uppercase label, one line of content, one muted detail
  line.
- **Top 5 lines**: rank, line plate in the mode color, count and distance.
- **Trips per weekday**: seven small bars (Monday first, station-local day), the busiest day in
  `--color-accent`, the others accent at 35 %.
- **Route globe**: a small, non-interactive globe with every route of the period, in a card.
- **Empty state** (no real trips yet): a dashed passport stamp, a short text and the primary
  action "Add first trip".

### Category detail

Tapping a category tile opens a page for that category (system back returns): back button,
category name with its color dot, then the same passport card tinted in the **mode color** (instead
of the accent), top lines, longest trip and the list of all its trips as tickets.

### Line plate

A line number on a small plate in its mode color with `--color-bg` text, Departure Mono
(`src/components/LinePlate/`). Used wherever a line is named outside a ticket.

### General

- Small, focused components. One component, one job.
- Touch targets at least 44 × 44 px. Mobile-first; desktop gets more space, not more features.
- Respect safe-area insets (`env(safe-area-inset-*)`).

## Motion

Subtle and purposeful. Always honor `prefers-reduced-motion: reduce` (disable all of the below).

- **Globe settles into place on start**: it fades in once the textures are ready, eases from a
  slightly turned, farther view to the start view (2.4 s), then rotates slowly until touched.
- **New route draws itself** when a trip is added, while the globe turns to it.
- **A light travels along the newest trip.**
- UI transitions: 150–250 ms, ease-out. No bouncing, no parallax.
