import { useMemo, useState, type ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import { dateLocale, formatDistance, formatNumber, localDateLong } from '../../lib/format'
import { onThisDay } from '../../lib/onThisDay'
import { computeStats, filterByPeriod, realTrips } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import { BackupReminder } from '../BackupReminder/BackupReminder'
import { LikeYesterday } from '../LikeYesterday/LikeYesterday'
import { MissedPlan } from '../MissedPlan/MissedPlan'
import { HomeActions } from '../HomeActions/HomeActions'
import { Icon } from '../Icon/Icon'
import { LiveRide } from '../LiveRide/LiveRide'
import { MapCard } from '../MapCard/MapCard'
import { untilDeparture, upcomingTrips } from '../../lib/upcoming'
import { RecentTrips } from '../RecentTrips/RecentTrips'
import { RideNote } from '../RideNote/RideNote'
import { Page, PageHeader, PageSection } from '../Page/Page'
import { StatsRow } from '../StatsRow/StatsRow'
import { TripList } from '../TripList/TripList'
import './TripsHome.css'


interface TripsHomeProps {
  /** Trips to list (the demo trips while nothing is saved). */
  trips: Trip[]
  stations: Map<string, Station>
  isDemo: boolean
  visible: boolean
  /** The overview map, shown in the card. */
  map: ReactNode
  onOpenTrip: (tripId: number) => void
  onRideNow: () => void
  /** A live ride was saved (got off). */
  onRideSaved: (tripId: number) => void
  onLogPast: () => void
  /** Log a trip's route again ("Like yesterday"). */
  onLogAgain?: (trip: Trip) => void
  onOpenSettings: () => void
  /** Search the trip list for this (from a stop's "all trips"). */
  search?: { query: string; nonce: number }
}

/** Start screen: greeting, map, this year's figures, actions and the recent trips. */
export function TripsHome(props: TripsHomeProps) {
  const { trips, stations, isDemo, visible, map, onOpenTrip, onRideNow, onRideSaved, onLogPast, onLogAgain, onOpenSettings, search } = props
  const { t, locale } = useI18n()
  const { name, units } = useSettings().settings
  // The ride you just got off: offer a note while the memory is fresh.
  const [justSaved, setJustSaved] = useState<number | null>(null)
  // The day the screen was opened; enough for a greeting and "this year".
  const [today] = useState(() => new Date())

  const sorted = useMemo(() => [...trips].sort((a, b) => b.departure.localeCompare(a.departure)), [trips])
  const real = useMemo(() => realTrips(trips), [trips])
  const year = today.getFullYear()
  const yearKm = useMemo(() => computeStats(filterByPeriod(real, stations, year), stations).summary.km, [real, stations, year])
  const total = useMemo(() => computeStats(real, stations).summary, [real, stations])
  // Demo trips have no past; only real ones are remembered.
  const memory = useMemo(() => (isDemo ? null : onThisDay(real, stations, today)), [isDemo, real, stations, today])
  const upcoming = useMemo(() => (isDemo ? [] : upcomingTrips(trips, today)), [isDemo, trips, today])
  const relative = (iso: string) => {
    const { value, unit } = untilDeparture(iso, today)
    return new Intl.RelativeTimeFormat(dateLocale(locale), { numeric: 'auto' }).format(value, unit)
  }
  const greeting = name.trim() ? t('home.greeting').replace('{name}', name.trim()) : t('home.greetingAnonymous')

  return (
    <Page visible={visible}>
      <PageHeader
        eyebrow={localDateLong(today, locale, undefined, false)}
        title={greeting}
        actions={
          <button type="button" className="icon-btn" onClick={onOpenSettings} aria-label={t('settings.open')} title={t('settings.open')}>
            <Icon name="settings" />
          </button>
        }
      />
      <MapCard>{map}</MapCard>
      <StatsRow
        items={[
          { label: t('home.kmThisYear'), value: formatDistance(yearKm, units, locale) },
          { label: t('home.trips'), value: formatNumber(total.trips, locale) },
          { label: t('home.countries'), value: formatNumber(total.countries, locale) },
        ]}
      />
      <LiveRide
        onSaved={(id) => {
          setJustSaved(id)
          onRideSaved(id)
        }}
      />
      {justSaved != null && <RideNote tripId={justSaved} onDone={() => setJustSaved(null)} />}
      <HomeActions onRideNow={onRideNow} onLogPast={onLogPast} />
      {!isDemo && onLogAgain && <LikeYesterday trips={trips} stations={stations} onLog={onLogAgain} />}
      {!isDemo && <MissedPlan trips={trips} stations={stations} onOpenTrip={onOpenTrip} />}
      {!isDemo && <BackupReminder trips={trips} />}
      {upcoming.length > 0 && (
        <PageSection title={t('home.upcoming')}>
          <p className="trips-home__hint">{t('home.nextTrip').replace('{when}', relative(upcoming[0].departure))}</p>
          <TripList trips={upcoming} stations={stations} onSelect={onOpenTrip} />
        </PageSection>
      )}
      {memory && (
        <PageSection title={memory.yearsAgo === 1 ? t('home.onThisDay.one') : t('home.onThisDay.other').replace('{count}', String(memory.yearsAgo))}>
          <TripList trips={memory.trips} stations={stations} onSelect={onOpenTrip} />
        </PageSection>
      )}
      {sorted.length > 0 && (
        <PageSection title={t('home.recent')}>
          {isDemo && <p className="trips-home__hint">{t('sheet.demoHint')}</p>}
          <RecentTrips trips={sorted} stations={stations} onOpenTrip={onOpenTrip} now={isDemo ? undefined : today} search={search} />
        </PageSection>
      )}
    </Page>
  )
}
