# Coverage: which source answers where

Transitly separates three steps, each with its own sources and fallbacks (`src/providers/`):

1. **Stop search** – Transitous geocoding and Photon (OpenStreetMap), merged and ranked.
2. **Timetable** – Transitous (MOTIS) `plan`.
3. **Route shape** – the timetable's own track; without one, road routing for buses (FOSSGIS
   Valhalla, then OSRM), else a line through the stops, else a great-circle arc.

The matrix below is checked by real code in two ways:

- `npm run test:live` asks the real services once, politely (one request after another, at most
  ~1 per second, generic User-Agent), and records every response as a fixture in
  `src/providers/__fixtures__/coverage/` (gzipped JSON, ~0.4 MB).
- `npm test` replays those recordings offline (`src/providers/coverage.node.test.ts`): stop search,
  timetable and route shapes run through the real code without touching the network. After an
  intended change in the results, `UPDATE_COVERAGE=1 npx vitest run coverage` rewrites the expected
  findings from the recordings, still offline.

Recorded on 10 December 2026 for trips on Tuesday 15 December 2026.

## Matrix

| Case | Stop search (top hit, source) | Timetable | Route shape | Without a timetable track |
| ---- | ----------------------------- | --------- | ----------- | ------------------------- |
| Villach Hbf → Budapest-Keleti | Villach Hbf · Budapest-Keleti (Transitous + OSM) | RJ 857 + RJX 61 via Wien Hbf | timetable, 8 011 + 3 003 points | stops |
| Döbriach → Spittal (bus) | Döbriach Seezentrum · Spittal-Millstättersee Bahnhof (both) | Bus 180, direct | timetable, 928 points, 19 stops | road (Valhalla) |
| Wien U1 Stephansplatz → Kagran | Stephansplatz · Kagran (both) | U1, direct | timetable, 149 points | stops |
| Tokyo → Kyoto | Tōkyō (Transitous) · Kyoto Station (OSM) | Nozomi, direct | timetable, 6 489 points | stops |
| New York Penn → Washington Union | both stations (both sources) | Amtrak Acela 2109 | timetable, 2 067 points | stops |
| Lisboa Cais do Sodré → Cacilhas | Cais do Sodré · Cacilhas (both) | ferry, direct | timetable, 5 points | arc |
| Bangkok Siam → Mo Chit | Siam · Mo Chit (OSM only) | BTS Sukhumvit line | timetable, 42 points | stops |
| Lima Estación Central → Naranjal | Estación Central · Naranjal (OSM only) | **none** | – | – |
| Cape Town → Simon's Town | Cape Town · Simon's Town (OSM only) | **none** | – | – |

### What it means

- **Europe, Japan, North America:** search, timetable and real tracks work end to end.
- **Bangkok:** stops come only from OpenStreetMap; Transitous still plans the BTS ride once the
  OSM stop is matched to its nearest Transitous stop. MOTIS calls the BTS `SUBURBAN`, so it is
  logged as a *train*, not a *metro* (see the open question in NACHTLOG.md).
- **Lima and Cape Town:** Transitous has no open timetable for the Metropolitano or Metrorail
  (yet). Search still finds the right stops, and the app offers to enter the trip by hand with
  start, destination and date filled in. The route is then drawn as a dashed arc.
- **Ferries:** the timetable track has only a handful of points, which is fine on water.
- **Buses without a track** follow the road network (Valhalla's bus profile).

## Bugs this matrix found (fixed)

1. **"Tokyo Station" found Tokyo Disneyland Station.** The generic word "station" matched every
   "… Station"; Tokyo's main station is just called "Tokyo". Names that are the place itself, with
   or without "station"/"Hbf", now count as almost exact (0.9), and when nothing like that comes
   back, the search asks once more with only the place words.
2. **"Cape Town Station" found a bus station in George, 400 km away.** The real station ("Cape
   Town") was filtered out because it lacks the word "station". Same fix.
3. **"Estación Central Lima" must not become a metro stop called "Lima" in Milan.** A stop's name
   plus words of its city, in either order, now count as a strong match (0.95).
4. **Bus routes never used Valhalla.** The FOSSGIS instance accepts at most 10 locations; we sent
   up to 20, got HTTP 400 and fell back to the car router. Valhalla now gets at most 10 waypoints.
5. **Names in capitals** ("TOKYO", "SIAM") are shown in normal case when another source knows the
   stop under the same name in normal case.
6. **The same station appeared twice** ("Tōkyō" from Transitous, "Tōkyō" from OpenStreetMap,
   120 m apart): duplicates were compared by their main name only ("TOKYO" vs "東京"). All known
   names of both now count.
