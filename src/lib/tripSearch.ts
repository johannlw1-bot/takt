import type { Station, TransportMode, Trip } from '../types/transit'
import { zonedParts } from './timezone'

/** Lower case, without accents: "Wörthersee" is found by "worthersee". */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Words for each kind of transport, in both languages and the Austrian way ("Bim"). */
const MODE_WORDS: Record<TransportMode, string> = {
  train: 'zug train bahn',
  bus: 'bus',
  tram: 'tram straßenbahn strassenbahn bim',
  metro: 'u-bahn ubahn metro subway',
  ferry: 'fähre faehre ferry schiff boat',
  'cable-car': 'seilbahn gondel cable car',
}

/** "notiz" / "note" finds every trip with a note: a quick diary. */
const NOTE_WORDS = 'notiz note'

/** Month names in German (Austrian and German) and English, for "dezember", "jänner", "march". */
const MONTH_FORMATS = ['de-AT', 'de-DE', 'en-US'].map((l) => new Intl.DateTimeFormat(l, { month: 'long', timeZone: 'UTC' }))

/** Weekday names in German and English, for "samstag", "sunday". */
const WEEKDAY_FORMATS = ['de-AT', 'en-US'].map((l) => new Intl.DateTimeFormat(l, { weekday: 'long', timeZone: 'UTC' }))

/** The year, the month's and the weekday's names, in the station's time zone. */
function whenWords(trip: Trip, stations: Map<string, Station>): string {
  const { date } = zonedParts(trip.departure, stations.get(trip.originId)?.tz)
  const month = new Date(`${date.slice(0, 7)}-15T12:00:00Z`)
  const day = new Date(`${date}T12:00:00Z`)
  return [date.slice(0, 4), ...MONTH_FORMATS.map((f) => f.format(month)), ...WEEKDAY_FORMATS.map((f) => f.format(day))].join(' ')
}

/** Everything a trip can be found by: its stations and stops, lines, operator, note, kind and date words. */
function haystack(trip: Trip, stations: Map<string, Station>): string {
  const parts = [stations.get(trip.originId)?.name, stations.get(trip.destinationId)?.name, trip.line, trip.note, trip.note?.trim() && NOTE_WORDS, MODE_WORDS[trip.mode], whenWords(trip, stations)]
  for (const leg of trip.legs) {
    parts.push(leg.line, leg.headsign, leg.operator, stations.get(leg.fromId)?.name, stations.get(leg.toId)?.name)
    for (const stop of leg.stops ?? []) parts.push(stop.name)
  }
  return fold(parts.filter(Boolean).join(' '))
}

/**
 * Built once per trip object and stations map: typing then only compares strings (time zones and
 * names cost). A renamed station arrives as a new map, so its trips are read afresh.
 */
const textsByStations = new WeakMap<Map<string, Station>, WeakMap<Trip, string>>()

/** "von wien", "from vienna", "ab graz" / "nach graz", "to graz": the word after names that end. */
const DIRECTION = /(?:^|\s)(von|from|ab|nach|to)\s+(\S+)/g
const FROM_WORDS = new Set(['von', 'from', 'ab'])

/** ">300", "<10 km", ">200 mi": a length filter (miles converted). */
const LENGTH = /(?:^|\s)([<>])\s*(\d+(?:[.,]\d+)?)\s*(km|mi)?(?=\s|$)/g
const KM_PER_MI = 1.609344

/**
 * The trips matching every word of the query (in any order); all of them for an empty query.
 * "von X" / "nach X" (also from/ab/to) must match where the trip starts / ends; ">300" / "<10 km"
 * filter by length.
 */
export function searchTrips(trips: Trip[], stations: Map<string, Station>, query: string): Trip[] {
  const ends: { from: boolean; word: string }[] = []
  const rest = fold(query).replace(DIRECTION, (_, dir: string, word: string) => {
    ends.push({ from: FROM_WORDS.has(dir), word })
    return ' '
  })
  const lengths: { more: boolean; km: number }[] = []
  const plain = rest.replace(LENGTH, (_, sign: string, value: string, unit?: string) => {
    const n = parseFloat(value.replace(',', '.'))
    lengths.push({ more: sign === '>', km: unit === 'mi' ? n * KM_PER_MI : n })
    return ' '
  })
  const words = plain.split(/\s+/).filter(Boolean)
  if (words.length === 0 && ends.length === 0 && lengths.length === 0) return trips
  let texts = textsByStations.get(stations)
  if (!texts) {
    texts = new WeakMap()
    textsByStations.set(stations, texts)
  }
  const cache = texts
  return trips.filter((trip) => {
    let text = cache.get(trip)
    if (text == null) {
      text = haystack(trip, stations)
      cache.set(trip, text)
    }
    return (
      words.every((w) => text.includes(w)) &&
      ends.every(({ from, word }) => fold(stations.get(from ? trip.originId : trip.destinationId)?.name ?? '').includes(word)) &&
      lengths.every(({ more, km }) => trip.distanceKm != null && (more ? trip.distanceKm > km : trip.distanceKm < km))
    )
  })
}
