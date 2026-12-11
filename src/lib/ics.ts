import type { Station, Trip } from '../types/transit'

/** "20261215T061300Z": iCalendar UTC time. */
const icsTime = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Commas, semicolons, backslashes and line breaks are escaped in iCalendar text. */
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n')

/**
 * A trip as an iCalendar event for the phone's calendar: the line and route as the title, the
 * departure station as the place, the changes in the notes. Times in UTC, so every calendar shows
 * them right in its own zone.
 */
export function tripIcs(trip: Trip, stations: Map<string, Station>, now = new Date()): string {
  const name = (id: string) => stations.get(id)?.name ?? id
  const lines = trip.legs.map((leg) => leg.line).filter(Boolean)
  const route = `${name(trip.originId)} → ${name(trip.destinationId)}`
  const end = trip.arrival ?? trip.legs[trip.legs.length - 1]?.arrival ?? trip.departure
  const changes = trip.legs.length > 1 ? trip.legs.map((leg) => `${leg.line ?? ''} ${name(leg.fromId)} → ${name(leg.toId)}`.trim()).join('\n') : ''
  const description = [changes, trip.note].filter(Boolean).join('\n\n')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Transitly//EN',
    'BEGIN:VEVENT',
    `UID:${`transitly-${trip.departure}-${trip.originId}-${trip.destinationId}`.replace(/[^\w@.-]/g, '-')}`,
    `DTSTAMP:${icsTime(now.toISOString())}`,
    `DTSTART:${icsTime(trip.departure)}`,
    `DTEND:${icsTime(end)}`,
    `SUMMARY:${icsText(lines.length ? `${lines.join(' / ')} ${route}` : route)}`,
    `LOCATION:${icsText(name(trip.originId))}`,
    ...(description ? [`DESCRIPTION:${icsText(description)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}
