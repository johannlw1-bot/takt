import { useMemo, useState } from 'react'
import { useI18n } from '../i18n/context'
import { dayMonthYear, formatDistance } from '../lib/format'
import { firstTripStart } from '../lib/memberSince'
import { filterByPeriod, type Period, type StationIndex } from '../lib/stats'
import { upcomingTrips } from '../lib/upcoming'
import { yearCompare } from '../lib/yearCompare'
import { useSettings } from '../settings/context'
import type { Trip } from '../types/transit'

/**
 * The line under the period switch: "All time" names its real span ("Since 1 August 2026"), a year
 * looks back at the one before ("2025 up to today: 3,104 km"). When trips still to come are counted
 * in, it says so ("incl. 2 planned").
 */
export function usePeriodCaption(trips: Trip[], stations: StationIndex, period: Period): string | undefined {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const [now] = useState(() => new Date())
  return useMemo(() => {
    const planned = upcomingTrips(filterByPeriod(trips, stations, period), now, Infinity).length
    const withPlanned = (text: string | undefined) =>
      planned === 0 ? text : [text, t(planned === 1 ? 'passport.planned.one' : 'passport.planned.other').replace('{count}', String(planned))].filter(Boolean).join(' · ')
    if (period === 'all') {
      const start = firstTripStart(trips, stations)
      return withPlanned(start ? t('passport.since').replace('{date}', dayMonthYear(start.iso, locale, start.tz)) : undefined)
    }
    const prev = yearCompare(trips, stations, period)
    if (!prev) return withPlanned(undefined)
    return withPlanned(
      t(prev.toDate ? 'passport.prevYearToDate' : 'passport.prevYear')
        .replace('{year}', String(prev.year))
        .replace('{km}', formatDistance(prev.km, units, locale))
        .replace('{trips}', t(prev.trips === 1 ? 'passport.prevTrips.one' : 'passport.prevTrips.other').replace('{count}', String(prev.trips))),
    )
  }, [trips, stations, period, t, locale, units, now])
}
