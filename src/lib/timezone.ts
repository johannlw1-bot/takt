/** Offset (ms) of `tz` from UTC at the given instant. */
function tzOffsetMs(tz: string, at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - at.getTime()
}

/**
 * Convert a wall-clock date + time ("2026-12-09", "08:30") in time zone `tz` to a UTC ISO string.
 * Without a tz the device time zone is used.
 */
export function zonedToUtcIso(date: string, time: string, tz?: string): string {
  if (!tz) return new Date(`${date}T${time}`).toISOString()
  const naiveUtc = Date.parse(`${date}T${time}:00Z`)
  // Two passes handle DST transitions correctly enough for trip logging.
  let utc = naiveUtc - tzOffsetMs(tz, new Date(naiveUtc))
  utc = naiveUtc - tzOffsetMs(tz, new Date(utc))
  return new Date(utc).toISOString()
}

/** Today's date ("YYYY-MM-DD") and current time ("HH:MM") on this device. */
export function nowLocal(): { date: string; time: string } {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}

/** Wall-clock date ("YYYY-MM-DD") and time ("HH:MM") of an instant in `tz` (device zone without). */
export function zonedParts(iso: string, tz?: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(iso))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` }
}
