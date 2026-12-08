/** "HH:MM" in the station's local time, read straight from an ISO string with offset. */
export function localTime(iso: string): string {
  return iso.slice(11, 16)
}

/** Localized date (e.g. "Sat, 14 Mar 2026") of the station-local calendar day. */
export function localDate(iso: string, locale: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)))
}

/** Board-style duration, e.g. "4h17". */
export function duration(fromIso: string, toIso: string): string {
  const minutes = Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000)
  const h = Math.floor(minutes / 60)
  const m = String(minutes % 60).padStart(2, '0')
  return `${h}h${m}`
}
