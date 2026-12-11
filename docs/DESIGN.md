# Design system: "Stein"

Every UI decision in Transitly follows this document. If something is not covered here, extend this
document (and `src/styles/tokens.css`) first, then build.

## Guiding idea

**Neutral, minimal, relaxed.** Transitly is a quiet notebook of journeys, not a dashboard. Warm stone
greys, one text color, lots of air. The map is pale and calm; the user's own routes are the only
strong lines on it.

- **No effects.** No gradients, no glow, no blur, no neon or "AI" colors, no textures, no
  skeuomorphic tickets, passports or departure boards.
- **One accent, one meaning.** `--color-live` (#E0663F) marks *live* state only: checked in, the next
  stop, current progress. Never decoration, never a button color.
- **Package data, don't dump it.** "07:12 – 07:41 · 29 min" beats raw numbers. Never more than three
  levels of text hierarchy in one card.
- **Boringly obvious.** One primary action per screen, no hidden gestures for essential actions.

## Color

All colors are CSS custom properties in `src/styles/tokens.css`. Never write a hex value in a
component. Light is the default; **dark** applies automatically (`prefers-color-scheme`) unless the
user picks *System / Light / Dark* in the settings. The resolved theme is always written to
`<html data-theme>` — by an inline script in `index.html` before the first paint, then by
`src/settings/useTheme.ts`.

### Base

| Token                 | Light     | Dark      | Use                                            |
| --------------------- | --------- | --------- | ---------------------------------------------- |
| `--color-bg`          | `#F3F2EF` | `#121211` | App background                                 |
| `--color-surface`     | `#FFFFFF` | `#1C1C1A` | Cards, sheets, the tab bar                     |
| `--color-surface-2`   | `#E9E7E2` | `#262624` | Secondary fills: pills, tracks, inactive bars  |
| `--color-border`      | `#E6E4DF` | `#2A2A27` | 1 px card borders, hairlines                   |
| `--color-text`        | `#1B1B19` | `#F1F0EC` | Text, icons, primary buttons, routes on the map |
| `--color-text-muted`  | `#6A6862` | `#9C9A93` | Secondary text, captions (AA 4.5:1 on every surface) |
| `--color-on-text`     | `#FFFFFF` | `#121211` | Text on a fill in `--color-text`               |
| `--color-live`        | `#E0663F` | `#E0663F` | Live state only (see above)                    |
| `--color-danger`      | `#B3402A` | `#E08470` | Destructive links ("Delete")                   |

**Increased contrast** (`prefers-contrast: more`): `--color-text-muted` becomes `#4A4945` / `#C4C2BB`
(7:1 or more on every surface), `--color-border` `#8A8882` / `#6A6862`, and map names (`--map-label`)
take the muted text values. Nothing else changes.

### Transport categories

Transitly knows exactly **six categories**. Which vehicle belongs where is decided in one place,
`src/lib/modes.ts`. Mode colors are muted and used **only as small dots and thin bars** — never as
large fills, button colors or line colors on the map.

| Category  | Includes                                           | Token              | Light     | Dark      |
| --------- | -------------------------------------------------- | ------------------ | --------- | --------- |
| Train     | Long-distance, high-speed, regional, S-Bahn, night | `--mode-train`     | `#3F5A73` | `#7593B0` |
| Bus       | City bus, coach                                    | `--mode-bus`       | `#8C6E4E` | `#B5967A` |
| Metro     | U-Bahn, subway                                     | `--mode-metro`     | `#5E7F6B` | `#88A994` |
| Tram      | Tram, streetcar, light rail                        | `--mode-tram`      | `#A0605A` | `#C88A83` |
| Cable car | Aerial cable car, gondola, funicular, rack railway | `--mode-cable-car` | `#7A6A8F` | `#A495B8` |
| Ferry     | Ferry, boat                                        | `--mode-ferry`     | `#4F8A8B` | `#79B3B3` |

### Map

Read by the MapLibre style at runtime (hex only). See *Map* below.

| Token               | Light     | Dark      | Use                              |
| ------------------- | --------- | --------- | -------------------------------- |
| `--map-land`        | `#EFEEEA` | `#1F1F1D` | Land                             |
| `--map-water`       | `#CFD8DC` | `#2B3336` | Sea, lakes, rivers               |
| `--map-road`        | `#FFFFFF` | `#2F2F2C` | Roads                            |
| `--map-road-casing` | `#DCDAD4` | `#191917` | Fine road outline                |
| `--map-rail`        | `#B5B2AB` | `#4B4A45` | Railways (dashed)                |
| `--map-boundary`    | `#C4C1BA` | `#3D3C38` | Country borders                  |
| `--map-label`       | `#8A8880` | `#85837C` | Place and water names            |
| `--map-space`       | `#F3F2EF` | `#121211` | Behind the globe when zoomed out |

## Typography

**Geist** (`--font-ui`), bundled locally via Fontsource (`@fontsource-variable/geist`) so it renders
offline. Numbers are always **tabular** (`font-feature-settings: 'tnum'` on the body). Map labels use
Geist too, as pre-built glyphs in `public/fonts/` (`npm run glyphs`).

| Role           | Size / weight      | Example                          |
| -------------- | ------------------ | -------------------------------- |
| Greeting       | 1.75rem / 600      | "Servus, Johann"                 |
| Hero number    | 2.5rem / 600, −2 % | "911 km"                         |
| Title          | 1.125–1.375rem / 600 | "Döbriach → Spittal"           |
| Body           | 0.9375rem / 400–500 | Trip rows, list text            |
| Caption        | 0.75–0.8125rem / 400–500, muted | "Bus 5110 · 29 min · 8. Dez, 07:12" |

Sentence case everywhere. No uppercase labels, no wide letter-spacing.

## Shape & spacing

| Token                | Value  | Use                                            |
| -------------------- | ------ | ---------------------------------------------- |
| `--radius-card`      | 28 px  | Cards                                          |
| `--radius-sheet`     | 32 px  | Top corners of bottom sheets                   |
| `--radius-sm`        | 22 px  | Small elements: inputs, list tiles, small cards |
| `--radius-pill`      | 999 px | Buttons, segment controls, line pills, tab bar |
| `--size-icon-button` | 44 px  | Round icon buttons                             |
| `--touch-min`        | 44 px  | Minimum touch target                           |

Spacing on a 4 px grid (`--space-1` … `--space-8`). Screen padding 16–20 px.

Cards are `--color-surface` with a **1 px `--color-border`** and no shadow. Only floating things
(tab bar, map controls, sheets over the map) get `--shadow-float`, a soft, low shadow.

## Icons

Thin line icons, **1.7 px stroke** (`--icon-stroke`), round caps and joins, 24 × 24 viewBox, drawn at
20–24 px, in `currentColor`. One consistent set (`src/components/Icon/`); no filled or emoji icons.

## Components

### Buttons

- **Primary:** a full pill filled in `--color-text` with `--color-on-text` label (light: black with
  white text, dark: the reverse). 52 px tall. One per screen.
- **Secondary:** a pill on `--color-surface` with a 1 px border.
- **Round icon button:** 44 px circle, surface + border (settings, back, zoom, "+"). The filled
  variant (text color) is used for the "+" next to the primary action.
- **Link:** muted, underlined; red (`--color-danger`) for destructive actions, always confirmed.

- **Swap button:** a round icon button (⇅) sitting on the line between "from" and "to", shown once one
  of them is set; swaps both.
- **Shortcut pill:** a small secondary pill (44 px, 0.875rem) for one-tap choices that sit above a
  form, e.g. "Your routes" (`Villach → Wien 16×`, the count muted). Wraps; never filled.

### Segment pill

Mutually exclusive options (period, language, appearance, units): a pill on the surface with a
border; the selected segment is filled in `--color-text`.

### Line pill

A line name ("Bus 5110", "RJX 662") on `--color-surface-2`, with a 6 px dot in the mode color.
Long names **never break inside a word**: they end in "…".

### Tab bar

Floating at the bottom, a pill on `--color-surface` with a border and `--shadow-float`, inset by
`--tab-bar-gap` from the screen edges and the safe area. Four round icon tabs (44 px): **Trips,
Passport, Friends (hidden until it exists), Profile**. The active tab is a circle filled in
`--color-text`. Labels are for screen readers. Hidden while a trip is open full-screen.

### Trip row

"Recent trips" are plain rows, not tickets: a round icon (mode) on the left, "Döbriach → Spittal"
as the title, below it "Line · duration · date + time" muted, distance on the right. Rows are
separated by hairlines inside one card. When the meta line doesn't fit, it breaks between its parts
(never inside "15. Dez., 07:13") onto a second line (a third with a large system text size) rather
than cutting the time off; the "·" stays at the end of a line, never starts one. A trip with a note
shows a small muted "note" mark (three lines) under its distance.

**Keyboard focus.** Every focusable element shows a 2 px ring in `--color-text` (`:focus-visible`,
2 px outside). Inside containers that clip (rounded lists, the map) the ring sits 2 px inside. Pages keep a
bottom scroll padding the height of the floating tab bar, so a focused element is never hidden under it.
Shortcuts: "/" on the start screen opens the trip search, Escape closes the trip detail (and its stop
callout first).

**Reduced transparency** (`prefers-reduced-transparency: reduce`): the map attribution, the only
see-through surface, becomes solid `--map-land`.

**Large text.** Sizes are in rem, so the system/browser text size scales the whole app. Stat values
break before their unit ("6.183 / km") instead of ending in "…".

### Sheets & dialogs

Bottom sheets: `--color-surface`, top radius `--radius-sheet`, a small grab handle. Dialogs: a card
with `--radius-card` on a `--backdrop`. Settings is a sheet with titled sections separated by
hairlines.

### Stop list

The stops of a leg on a vertical line in the text color, with the same dots as the map: start and
end bold with a dark ring and light core, stops in between small and light with a thin ring. Time
(muted, tabular) on the left, name on the right, one line, ellipsis. A change between legs is a
dashed hairline with "Umstieg in …"; with several legs each section starts with its line pill.

### Badges

Enamel-pin look (`src/components/Badge/`): a metallic rim, a cream or black face, a line
illustration and one small `--color-live` detail. Each badge has its own shape (circle, hexagon,
octagon, shield, rounded square) and a cream or black face. Earned badges look the same in light
and dark (a pin is a physical object), only the drop shadow (`--badge-shadow`) adapts. Locked
badges are flat grey in the theme's tone, the illustration still visible, with progress below
("5 von 9") or the goal. Badge colors are the only hex values outside tokens.css, kept in one
place (`src/components/Badge/palette.ts`). Words on a pin go through i18n; numbers are formatted
per locale. A new badge: a notice above the tab bar, the pin settling in with one short, calm
turn (none with reduced motion).

## Screens

- **Trips (start):** small date, large "Servus, ‹name›", round settings button on the right. A card
  with the map. A stats row (km this year, trips, countries). The primary "I'm riding now" plus a
  round "+" (log a past trip). "Recent trips" as trip rows.
- **Passport:** period segment pill (All / years); under "All" a muted line with the real span
  ("Seit 14. März 2026", also for the share view). Hero card with a **progress ring** (kilometers in
  the middle, the ring = progress to the next km badge) and four key figures. "By mode" as a list with
  thin bars in the mode color. "CO₂ balance": two thin bars, "by car" (muted, full width) and "your
  trips" (text color, in proportion), then "x kg saved" and a muted note that it is an estimate
  (`docs/co2.md`). "When you ride": a 24-hour dial (midnight at the top, clockwise) on a
  `--color-surface-2` track; every trip a translucent arc in the text color from departure to arrival
  (local time), so busy hours grow darker; in the middle the rider type ("Morgenmensch") and a muted
  caption. Small distances are compared to a fitting route ("about Vienna →
  Venice") instead of "0.02 × around the Earth".
- **Profile:** avatar (initials), name, home town, a muted line "Dabei seit Dezember 2026" (plus
  "Fahrten seit …" when the oldest trip is from another month), figures (km, badges x/total, CO₂ saved), badge grid
  with three columns. "Netze": one card per network (`src/data/networks/`) with "x von y Linien", a
  thin progress bar and every line as a pill – ridden lines as the normal line pill, missing ones as
  a muted dashed outline of the same size.
- **Trip detail:** full-screen map zoomed to the trip; a bottom sheet with line pill, operator, title,
  date and time (always, in the departure stop's time zone), figures and the list of stops.

## Map

One **MapLibre** map with the **globe projection** zooms continuously from the whole Earth down to
street level (`src/components/RouteMap/`). Style "Stein" on OpenFreeMap vector tiles, light and dark.

- Land `--map-land`, water and rivers `--map-water`, roads white with a fine grey casing, railways
  quietly dashed grey, place names small and muted, **no POIs**.
- Zoomed out: a pale, calm globe — light land, slightly grey sea, a soft shadow; no atmosphere glow.
- **Trips are lines in `--color-text`** with a light casing for contrast. Start and end are black dots
  with a white core; intermediate stops are small white dots with a dark ring.
- Unknown track geometry: a dashed line.
- Attribution (OpenStreetMap contributors, OpenFreeMap, Transitous) stays visible.

## Motion

Calm and short. Always honor `prefers-reduced-motion: reduce` (tokens drop to 0 ms).

- UI transitions 150–250 ms, ease-out. No bouncing, no parallax.
- Camera moves on the map: one smooth `fitBounds`, no spinning.
- A new badge: a slow fade and slight scale-in of the pin, then a short notice.

## General

- Mobile-first (375 px), desktop gets more space, not more features. Content max width 560 px.
- Touch targets at least 44 × 44 px. Respect safe-area insets.
- Every user-facing string through i18n (en + de).

## Lab

Settings → "Labor": experiments, each with a name, one sentence and an Aus/An segmented control,
all off by default (`src/settings/lab.ts`). "Fahrt abspielen": a play button next to delete in
the trip detail; the trip line fades to 25 %, the ridden part is drawn over it in the text color
with a dot (text color, surface ring) under the labels, and a floating pill shows the clock and km.
8 s, ease in and out, camera stays still; hidden with reduced motion.

## Share image

A trip as a 1080×1350 PNG (4:5, fits feeds and stories), drawn offline on a canvas in the current
theme (`src/components/ShareCard/`): brand and date on top, the route on a `--map-land` panel (no
tiles) with ringed end dots and their names on the side away from the line, line pills, "A → B" as
large as fits, three key figures, attribution line at the bottom. Opened from the share button in
the trip detail; the preview dialog offers the system share sheet or "Bild sichern".

## KlimaTicket card

Passport → "Hat sich gelohnt?" (only with a ticket entered in the settings): verdict as a 1.25rem
semibold sentence, then ticket price (muted) and estimated single tickets (text color) as two
3 px bars, the larger full width, then rides and validity and the estimate note, both muted.

## First times

Profile → "Erste Male": one card, a list of first times (first trip, first ride per mode, first
time per country), oldest first. Each row: a 36 px `--color-surface-2` circle with the line icon,
title (semibold) and "place · date" (muted); a 1 px `--color-border` rule links the circles.

## Year in review ("Wrapped")

Five 1080×1920 story images per year, drawn offline (`src/components/Wrapped/`), current theme:
brand left and year right on top of each; 1 cover (year at 300 px, title, "trips · km", the year's
network as a muted silhouette), 2 map (all tracks on a `--map-land` panel), 3 numbers (four big
figures, labels muted below), 4 favourites (line pill, route, stop; labels muted above), 5 rhythm
(rider type, the day clock as a ring, favourite weekday). Attribution on every image with route
data. Opened from "Dein 2026 als Story" under the passport hero; the dialog shows the images to
swipe (scroll snap) with "Alle teilen" / "Bilder sichern".

## Check-in ("Ich fahre jetzt")

Full-screen like adding a trip (same header and body). Step 1: primary button "Haltestellen in
meiner Nähe" with a muted privacy line, then nearby stops as rows (name, distance right, muted),
then the stop search. Step 2: the departure board as rows separated by 1 px `--color-border`: time
(tabular, semibold; a changed time shows the plan struck through above the new one), line pill,
headsign; gone or cancelled rows in muted text. Step 3 "Wo steigst du aus?": the following stops
with their arrival times. A text link to search a connection or enter by hand, then attribution.

## Live ride

The ride you're checked in to, on the start screen above the actions: one card with "Eingecheckt"
in `--color-live` with a small solid dot, the line pill and "→ headsign" (muted); the headline
(1.25rem semibold: "Abfahrt in 7 min", "Nächster Halt: Salzburg", "Angekommen in Linz"); a muted
line with the arrival; a 4 px progress bar filled in `--color-live`; "Ausstieg wählen" (secondary)
and "Aussteigen" (primary); "Check-in verwerfen" as a small text link. The live color stays on the
status, the progress and nothing else.

## Error screen

If the app itself crashes: a calm full page on `--color-bg`, vertically centered: title (1.5rem
semibold), a muted sentence that the trips are safe on this device, "Neu laden" (primary) and
"Fahrten exportieren" (secondary) full width, and the error message folded away under "Details".

### Welcome (first start)

Three full-screen pages in `--color-bg`, text at the bottom within thumb reach: what the app does (the six
mode dots as the only picture), that data stays on the device, when location is asked. A step counter
("1 von 3"), primary "Weiter", ghost "Überspringen". Only shown while nothing is saved and `welcomedAt` is
empty, never to people who already have trips.

### Personal bests (profile)

A card list between badges and first times: the record's name left in 600, the figure right
(tabular, 1.125rem), the trip and date below in muted text on one line. Rows that belong to a trip are
buttons and open it. No trophies, no colors: the figure is the reward.

### Ride calendar (passport)

The year as twelve month calendars (3 a row on the phone, 4 from 600 px), Monday first, 2 px gaps, 2 px
radius. A day is `--color-surface-2` when empty, then 30 % / 60 % / 100 % `--color-text` for 1 / 2 / 3+
trips. No color scale: the rhythm is the picture. Caption: "31 Fahrtage im Jahr 2026".

### Live dot (start map)

While checked in, the start map shows where the vehicle is about now: a 6 px dot in `--color-live` with
a 2.5 px `--color-surface` ring, above the trip lines. It moves every 10 s along the track by the
timetable (waits at stops). Under it the booked part of the ride (boarding stop to exit) as a 2.5 px
line in `--color-live` at 55 % opacity. On check-in (and when the exit changes) the map turns to that
part once. The live color is right here: it is the live state.

### CSV import

A full-screen dialog over the settings (own top layer), built from the add-trip panel's parts: intro
with an example in `--font-mono` (scrolls sideways, never wraps), a preview card of the first five rows,
a muted hint about what happens, one primary button. Progress and the result are plain sentences.

### Map labels: where a name goes

Label sizes are in pixels (MapLibre has no rem), multiplied by the user's text size (`textScale()`:
root font size / 16, between 1 and 2), so a larger system text size enlarges map names too.

Beside its dot, best first: diagonally above, then diagonally below, towards the middle of the frame;
then straight inwards, above, below, outwards. Diagonal first, because a route leaving a dot sideways
(or up/down) would otherwise run under the name's halo and look cut off. In the outer quarter of the
frame only the inward places are allowed: rather no label than half a label.
