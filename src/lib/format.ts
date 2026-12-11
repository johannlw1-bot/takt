import type { Locale } from '../i18n/context'

/** BCP 47 tags used for formatting. German uses "." as thousands separator, English ",". */
const FORMAT_LOCALE: Record<Locale, string> = { en: 'en-US', de: 'de-DE' }

/** The locale numbers are written in. */
export const numberLocale = (locale: Locale) => FORMAT_LOCALE[locale]
/**
 * Dates read Austrian ("Jänner", "Jän.") like the rest of the app ("Servus!"); numbers keep de-DE's
 * plain "6.183" (de-AT would write "6 183").
 */
const DATE_LOCALE: Record<Locale, string> = { en: 'en-US', de: 'de-AT' }
/** The locale for dates and month/weekday names. */
export const dateLocale = (locale: Locale): string => DATE_LOCALE[locale]

/** Whole number with a plain thousands separator (no narrow spaces). */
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
  if (tz) return new Intl.DateTimeFormat(DATE_LOCALE[locale], { ...options, timeZone: tz }).format(new Date(iso))
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], { ...options, timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

/** Board-style duration, e.g. "4h17"; under an hour "27 min" (not "0h27"). */
export function duration(fromIso: string, toIso: string): string {
  const minutes = Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000)
  if (minutes < 60) return `${minutes} min`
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

/** Number with up to `digits` decimals, e.g. "0.04" / "0,04". */
export function formatDecimal(n: number, locale: Locale, digits: number): string {
  return new Intl.NumberFormat(FORMAT_LOCALE[locale], { maximumFractionDigits: digits }).format(n)
}

/** Number rounded to one significant digit, e.g. "0.004". */
export function formatSignificant(n: number, locale: Locale): string {
  return new Intl.NumberFormat(FORMAT_LOCALE[locale], { maximumSignificantDigits: 1 }).format(n)
}

/** Total time on the move, board style: "45 min", "12 h 05 min", "5 d 03 h". */
export function formatTravelTime(minutes: number, units: { days: string; hours: string; minutes: string }): string {
  const total = Math.round(minutes)
  const pad = (n: number) => String(n).padStart(2, '0')
  if (total < 60) return `${total} ${units.minutes}`
  const h = Math.floor(total / 60)
  if (h < 48) return `${h} ${units.hours} ${pad(total % 60)} ${units.minutes}`
  return `${Math.floor(h / 24)} ${units.days} ${pad(h % 24)} ${units.hours}`
}

/** Words that only say what kind of stop it is ("Ort" = village center stop in Austria). */
const STOP_WORDS = /^(hbf|hauptbahnhof|bahnhof|bf|bhf|station|stazione|gare|centrale|central|centraal|ort|haltestelle|hst)$/i

/**
 * Short place name for titles: "Döbriach Ort" → "Döbriach", "Spittal-Millstättersee Bahnhof" →
 * "Spittal", "Wien Hbf" → "Wien". Names without a generic part stay as they are ("Karlsplatz").
 */
export function shortStationName(name: string): string {
  const words = name.split(/\s+/).filter(Boolean)
  const specific = words.filter((w) => !STOP_WORDS.test(w.replace(/[.,]/g, '')))
  if (!specific.length) return name
  if (specific.length < words.length) {
    // A double-barrelled station name: the first part is the town.
    return specific.join(' ').split(/-(?=\p{Lu})/u)[0]
  }
  return specific.join(' ')
}

/** Duration in words: "29 min", "3 h 45 min". */
export function formatMinutes(minutes: number, units: { hours: string; minutes: string }): string {
  const total = Math.max(0, Math.round(minutes))
  if (total < 60) return `${total} ${units.minutes}`
  const m = total % 60
  return m ? `${Math.floor(total / 60)} ${units.hours} ${String(m).padStart(2, '0')} ${units.minutes}` : `${total / 60} ${units.hours}`
}

/** "8. Dez., 07:12" / "Dec 8, 07:12", in the station's time zone. */
export function localDateTimeShort(iso: string, locale: Locale, tz?: string): string {
  const date = new Intl.DateTimeFormat(DATE_LOCALE[locale], { day: 'numeric', month: 'short', timeZone: tz }).format(new Date(iso))
  return `${date}, ${localTime(iso, tz)}`
}

/** "Dienstag, 8. Dez. 2026" / "Tuesday, Dec 8, 2026", in the station's time zone. */
export function localDateLong(iso: string | Date, locale: Locale, tz?: string, withYear = true): string {
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], {
    weekday: 'long',
    day: 'numeric',
    month: withYear ? 'short' : 'long',
    year: withYear ? 'numeric' : undefined,
    timeZone: tz,
  }).format(new Date(iso))
}

/** Line label: plain numbers get the mode in front ("Bus 5110", "Tram 7"); names stay ("RJX 662", "U1"). */
export function lineLabel(line: string, modeName: string): string {
  return /^\d/.test(line.trim()) ? `${modeName} ${line.trim()}` : line.trim()
}

/** CO₂ mass: "41 kg", from a tonne on "1.2 t" / "1,2 t". */
export function formatCo2(kg: number, locale: Locale): string {
  return kg >= 1000 ? `${formatDecimal(kg / 1000, locale, 1)} t` : `${formatNumber(kg, locale)} kg`
}

/** Up to two initials for an avatar: "Johann Lassnig" → "JL". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts.slice(0, 2).map((p) => [...p][0].toUpperCase()).join('')
}

/** "Dezember 2026" / "December 2026". */
export function monthYear(iso: string, locale: Locale, tz?: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], { month: 'long', year: 'numeric', timeZone: tz }).format(new Date(iso))
}

/** "14. März 2026" / "March 14, 2026". */
/** A calendar day "YYYY-MM-DD" as "1. Jan. 2026" / "1 Jan 2026" (no time zone involved). */
export function shortDay(day: string, locale: Locale): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)))
}

export function dayMonthYear(iso: string, locale: Locale, tz?: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }).format(new Date(iso))
}

const regionNames = new Map<Locale, Intl.DisplayNames>()
/** "AT" → "Österreich" / "Austria"; the code itself when unknown. */
export function countryName(code: string, locale: Locale): string {
  let names = regionNames.get(locale)
  if (!names) {
    names = new Intl.DisplayNames([FORMAT_LOCALE[locale]], { type: 'region' })
    regionNames.set(locale, names)
  }
  try {
    return names.of(code.toUpperCase()) ?? code
  } catch {
    return code
  }
}
