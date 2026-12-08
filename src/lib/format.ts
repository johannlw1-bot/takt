import type { Locale } from '../i18n/context'

/** BCP 47 tags used for formatting. German uses "." as thousands separator, English ",". */
const FORMAT_LOCALE: Record<Locale, string> = { en: 'en-US', de: 'de-DE' }

/** Whole number with a plain thousands separator (no narrow spaces, which look odd in Departure Mono). */
export function formatNumber(n: number, locale: Locale): string {
  return new Intl.NumberFormat(FORMAT_LOCALE[locale], { maximumFractionDigits: 0 }).format(n)
}

/** "HH:MM" in the station's local time zone (falls back to the offset written in the ISO string). */
export function localTime(iso: string, tz?: string): string {
  if (!tz) return iso.slice(11, 16)
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: tz,
  }).format(new Date(iso))
}

/** Localized date (e.g. "Sat, 14 Mar 2026") of the station-local calendar day. */
export function localDate(iso: string, locale: Locale, tz?: string): string {
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }
  if (tz) return new Intl.DateTimeFormat(FORMAT_LOCALE[locale], { ...options, timeZone: tz }).format(new Date(iso))
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Intl.DateTimeFormat(FORMAT_LOCALE[locale], { ...options, timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

/** Board-style duration, e.g. "4h17". */
export function duration(fromIso: string, toIso: string): string {
  const minutes = Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000)
  const h = Math.floor(minutes / 60)
  const m = String(minutes % 60).padStart(2, '0')
  return `${h}h${m}`
}

/** Words that say nothing about which station it is. */
const GENERIC_WORDS = /^(hbf|hauptbahnhof|bahnhof|bf|station|stazione|gare|estação|estacion|estación|haltestelle|central|centraal|centrale|main|hl\.?n\.?)$/i

/**
 * Short board-style station code (3 letters). Prefers the distinguishing part of the name:
 * "Innsbruck Station Hungerburg" in Innsbruck → "HUN", "Villach Hbf" → "VIL".
 */
export function stationCode(station: { code?: string; name: string; city?: string }): string {
  if (station.code) return station.code
  const letters = (s: string) => s.normalize('NFD').replace(/[^\p{L}]/gu, '')
  const words = station.name.split(/[\s,/-]+/).filter(Boolean)
  const city = station.city?.toLowerCase()
  const specific = words.filter((w) => w.toLowerCase() !== city && !GENERIC_WORDS.test(w))
  const source = specific[0] ?? words[0] ?? station.name
  return letters(source).slice(0, 3).toUpperCase().padEnd(3, letters(station.name).toUpperCase().slice(3, 6) || ' ')
}

/** Map label for a station: its city, or its name without generic words ("Schwarzach-St.Veit Bahnhof" → "Schwarzach-St.Veit"). */
export function stationPlace(station: { name: string; city?: string }): string {
  if (station.city) return station.city
  const words = station.name.split(/\s+/).filter((w) => !GENERIC_WORDS.test(w))
  return words.join(' ') || station.name
}

const KM_PER_MILE = 1.609344

/** Distance in the user's units, e.g. "1,234 km" or "767 mi". */
export function formatDistance(km: number, units: 'km' | 'mi', locale: Locale): string {
  return units === 'mi' ? `${formatNumber(km / KM_PER_MILE, locale)} mi` : `${formatNumber(km, locale)} km`
}
