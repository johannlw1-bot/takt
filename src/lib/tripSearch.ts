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
  const parts = [stations.get(trip.originId)?.name, stations.get(trip.destinationId)?.name, trip.line, trip.note, MODE_WORDS[trip.mode], whenWords(trip, stations)]
  for (const leg of trip.legs) {
    parts.push(leg.line, leg.headsign, leg.operator, stations.get(leg.fromId)?.name, stations.get(leg.toId)?.name)
    for (const stop of leg.stops ?? []) parts.push(stop.name)
  }
  return fold(parts.filter(Boolean).join(' '))
}

/** Built once per trip object: typing then only compares strings (time zones and names cost). */
const texts = new WeakMap<Trip, string>()

/** The trips matching every word of the query (in any order); all of them for an empty query. */
export function searchTrips(trips: Trip[], stations: Map<string, Station>, query: string): Trip[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return trips
  return trips.filter((trip) => {
    let text = texts.get(trip)
    if (text == null) {
      text = haystack(trip, stations)
      texts.set(trip, text)
    }
    return words.every((w) => text.includes(w))
  })
}
