import { useState } from 'react'
import { useI18n } from '../../i18n/context'
import { tripIcs } from '../../lib/ics'
import type { Station, Trip } from '../../types/transit'
import './CalendarExport.css'

/** For a trip still ahead: hand it to the phone's calendar as an .ics file (made offline). */
export function CalendarExport({ trip, stations }: { trip: Trip; stations: Map<string, Station> }) {
  const { t } = useI18n()
  // "Now" once per opened sheet is enough to tell a coming trip from a past one.
  const [now] = useState(() => Date.now())
  if (Date.parse(trip.departure) <= now) return null

  const save = () => {
    const blob = new Blob([tripIcs(trip, stations)], { type: 'text/calendar' })
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), { href: url, download: `transitly-${trip.departure.slice(0, 10)}.ics` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <button type="button" className="btn btn--secondary calendar-export" onClick={save}>
      {t('detail.addToCalendar')}
    </button>
  )
}
