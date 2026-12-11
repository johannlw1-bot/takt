import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useCategoryHistory } from '../../hooks/useCategoryHistory'
import { useI18n } from '../../i18n/context'
import { dayMonthYear } from '../../lib/format'
import { firstTripStart } from '../../lib/memberSince'
import { dayArcs } from '../../lib/dayClock'
import { klimaTicketBalance } from '../../lib/klimaTicket'
import { useSettings } from '../../settings/context'
import { computeStats, filterByPeriod, realTrips, tripYears, type Period } from '../../lib/stats'
import type { Station, Trip } from '../../types/transit'
import { CategoryDetail } from '../CategoryDetail/CategoryDetail'
import { Icon } from '../Icon/Icon'
import { MapCard } from '../MapCard/MapCard'
import { ModeBreakdown } from '../ModeBreakdown/ModeBreakdown'
import { Co2Balance } from '../Co2Balance/Co2Balance'
import { KlimaTicketCard } from '../KlimaTicketCard/KlimaTicketCard'
import { DayClock } from '../DayClock/DayClock'
import { Page, PageHeader, PageSection as PassportSection } from '../Page/Page'
import { PassportEmpty } from '../PassportEmpty/PassportEmpty'
import { PassportHero } from '../PassportHero/PassportHero'
import { PassportHighlights } from '../PassportHighlights/PassportHighlights'
import { PeriodFilter } from '../PeriodFilter/PeriodFilter'
import { TopLines } from '../TopLines/TopLines'
import { WrappedButton } from '../Wrapped/WrappedButton'
import { RideCalendar } from '../RideCalendar/RideCalendar'
import { WeekdayChart } from '../WeekdayChart/WeekdayChart'
import './Passport.css'

// MapLibre stays out of the app shell; the map loads with the passport.
const TripMap = lazy(() => import('../TripMap/TripMap').then((m) => ({ default: m.TripMap })))

const MAP_PADDING = { top: 32, bottom: 32, left: 32, right: 32 }

interface PassportProps {
  /** Saved trips (demo trips are ignored); undefined while loading. */
  trips: Trip[] | undefined
  stations: Station[]
  /** false while another view (a trip's detail) covers the page. */
  visible: boolean
  onOpenTrip: (tripId: number) => void
  onAddTrip: () => void
  onOpenSettings: () => void
}

/** Statistics page: all real trips of a period, as a travel passport. */
export function Passport({ trips, stations, visible, onOpenTrip, onAddTrip, onOpenSettings }: PassportProps) {
  const { t, locale } = useI18n()
  const category = useCategoryHistory()
  const [chosenPeriod, setPeriod] = useState<Period>('all')
  const pageRef = useRef<HTMLDivElement>(null)
  const overviewScroll = useRef(0)

  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations])
  const real = useMemo(() => realTrips(trips ?? []), [trips])
  const years = useMemo(() => tripYears(real, stationsById), [real, stationsById])
  // A year whose last trip was deleted falls back to "All time".
  const period = chosenPeriod !== 'all' && !years.includes(chosenPeriod) ? 'all' : chosenPeriod
  const periodTrips = useMemo(() => filterByPeriod(real, stationsById, period), [real, stationsById, period])
  const stats = useMemo(() => computeStats(periodTrips, stationsById), [periodTrips, stationsById])
  const arcs = useMemo(() => dayArcs(stats.rides, stationsById), [stats, stationsById])
  // The KlimaTicket has its own validity, so it ignores the period filter.
  const ticket = useSettings().settings.klimaTicket
  const klima = useMemo(
    () => (ticket && ticket.priceEur > 0 ? { ticket, balance: klimaTicketBalance(real, stationsById, ticket) } : null),
    [ticket, real, stationsById],
  )
  const periodLabel = period === 'all' ? t('passport.allTime') : String(period)
  // "Gesamt" names its real span; the share view will use the same label.
  const start = firstTripStart(real, stationsById)
  const sinceLabel = start ? t('passport.since').replace('{date}', dayMonthYear(start.iso, locale, start.tz)) : undefined

  // The category page starts at the top; back on the overview, the old position returns.
  useLayoutEffect(() => {
    pageRef.current?.scrollTo({ top: category.mode ? 0 : overviewScroll.current })
  }, [category.mode])

  const openCategory = (mode: Parameters<typeof category.open>[0]) => {
    overviewScroll.current = pageRef.current?.scrollTop ?? 0
    category.open(mode)
  }

  const hasCategory = category.mode && stats.categories.some((c) => c.mode === category.mode)

  return (
    <Page ref={pageRef} visible={visible}>
      <PageHeader
        eyebrow={t('passport.tagline')}
        title={t('passport.title')}
        actions={
          <button type="button" className="icon-btn" onClick={onOpenSettings} aria-label={t('settings.open')} title={t('settings.open')}>
            <Icon name="settings" />
          </button>
        }
      />
        {trips === undefined ? null : real.length === 0 ? (
          <PassportEmpty onAddTrip={onAddTrip} />
        ) : hasCategory && category.mode ? (
          <CategoryDetail
            mode={category.mode}
            trips={periodTrips}
            stations={stationsById}
            periodLabel={periodLabel}
            onBack={category.close}
            onOpenTrip={onOpenTrip}
          />
        ) : (
          <>
            <PeriodFilter years={years} value={period} onChange={setPeriod} caption={period === 'all' ? sinceLabel : undefined} />
            <PassportHero summary={stats.summary} />
            {years.length > 0 && <WrappedButton trips={real} stations={stationsById} year={period === 'all' ? years[0] : period} />}
            <PassportSection title={t('passport.categories')}>
              <ModeBreakdown categories={stats.categories} onSelect={openCategory} />
            </PassportSection>
            <PassportSection title={t('co2.title')}>
              <Co2Balance emittedKg={stats.summary.co2EmittedKg} carKg={stats.summary.co2CarKg} />
            </PassportSection>
            {klima && (
              <PassportSection title={t('klima.card')}>
                <KlimaTicketCard ticket={klima.ticket} balance={klima.balance} />
              </PassportSection>
            )}
            <PassportSection title={t('passport.highlights')}>
              <PassportHighlights stats={stats} stations={stationsById} onOpenTrip={onOpenTrip} />
            </PassportSection>
            {stats.topLines.length > 0 && (
              <PassportSection title={t('passport.topLines')}>
                <TopLines lines={stats.topLines} />
              </PassportSection>
            )}
            <PassportSection title={t('dayClock.title')}>
              <DayClock arcs={arcs} />
            </PassportSection>
            <PassportSection title={t('passport.weekdays')}>
              <WeekdayChart counts={stats.weekdays} />
            </PassportSection>
            <PassportSection title={t('calendar.title')}>
              <RideCalendar trips={real} stations={stationsById} year={period === 'all' ? years[0] : period} onOpenTrip={onOpenTrip} />
            </PassportSection>
            <PassportSection title={t('passport.map')}>
              <Suspense fallback={<div className="passport__map-placeholder" />}>
                <MapCard>
                  <TripMap trips={periodTrips} stations={stationsById} padding={MAP_PADDING} cooperative onSelectTrip={onOpenTrip} />
                </MapCard>
              </Suspense>
            </PassportSection>
          </>
        )}
    </Page>
  )
}
