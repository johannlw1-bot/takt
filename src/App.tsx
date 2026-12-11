import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useMemo, useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { BadgeToast } from './components/BadgeToast/BadgeToast'
import { LiveDot } from './components/LiveRide/LiveDot'
import { Passport } from './components/Passport/Passport'
import { ProfilePage } from './components/ProfilePage/ProfilePage'
import { SettingsSheet } from './components/SettingsSheet/SettingsSheet'
import { TabBar, type Tab } from './components/TabBar/TabBar'
import { TripDetail } from './components/TripDetail/TripDetail'
import { TripsHome } from './components/TripsHome/TripsHome'
import { Welcome } from './components/Welcome/Welcome'
import { demoStations, demoTrips } from './data/demoTrips'
import { db, deleteTrip } from './db/db'
import { useAddFlow } from './hooks/useAddFlow'
import { useBadgeNotice } from './hooks/useBadgeNotice'
import { useDetailHistory } from './hooks/useDetailHistory'
import { useI18n } from './i18n/context'
import { buzz, HAPTICS } from './lib/haptics'
import { tripStops } from './lib/returnTrip'
import { useLab } from './settings/lab'

// MapLibre is big: the page shows right away, the map follows.
const TripMap = lazy(() => import('./components/TripMap/TripMap').then((m) => ({ default: m.TripMap })))

const CARD_PADDING = { top: 40, bottom: 40, left: 40, right: 40 }
/** Space at the bottom of the full-screen trip map (sheet peek). */

function App() {
  const { t } = useI18n()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [focus, setFocus] = useState<{ tripId: number; nonce: number } | null>(null)
  const [tab, setTab] = useState<Tab>('trips')
  const [homeMap, setHomeMap] = useState<MapLibreMap | null>(null)
  const detail = useDetailHistory()
  const badgeNotice = useBadgeNotice()

  // Offline-first: everything shown comes from IndexedDB.
  const savedTrips = useLiveQuery(() => db.trips.toArray(), [])
  const savedStations = useLiveQuery(() => db.stations.toArray(), [])

  // Demo trips only while nothing real is saved.
  const isDemo = savedTrips?.length === 0
  const trips = savedTrips === undefined ? null : isDemo ? demoTrips : savedTrips
  const stations = useMemo(() => (isDemo ? demoStations : (savedStations ?? [])), [isDemo, savedStations])
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations])
  const savedStationsById = useMemo(() => new Map((savedStations ?? []).map((s) => [s.id, s])), [savedStations])
  const detailTrip = trips?.find((trip) => trip.id === detail.tripId)

  const openTrip = (tripId: number) => {
    setFocus(null)
    detail.open(tripId)
  }
  const openSettings = () => setSettingsOpen(true)
  const haptics = useLab('haptics')
  // A stop's "all trips": the start screen's list opens searching for it.
  const [search, setSearch] = useState<{ query: string; nonce: number }>()
  const checkedIn = () => {
    if (haptics) buzz(HAPTICS.checkIn)
    detail.close()
    setTab('trips')
  }
  const saved = (id: number) => {
    if (haptics) buzz(HAPTICS.saved)
    add.close()
    detail.close()
    // Back on the start screen (also when added from the passport), turn to the new trip.
    setTab('trips')
    setFocus({ tripId: id, nonce: Date.now() })
    void badgeNotice.checkSaved(id)
  }
  const add = useAddFlow({ onSaved: saved, onCheckedIn: checkedIn })

  return (
    <main className={`app${detailTrip ? ' app--detail' : ''}`}>
      <div className="app__stage">
        <TripsHome
          trips={trips ?? []}
          stations={stationsById}
          isDemo={isDemo}
          search={search}
          visible={tab === 'trips' && !detailTrip}
          onOpenTrip={openTrip}
          onRideNow={add.checkIn}
          onRideSaved={saved}
          onLogPast={() => add.logPast()}
          onLogAgain={(trip) => add.logPast(tripStops(trip, stationsById))}
          onOpenSettings={openSettings}
          map={
            <Suspense fallback={null}>
              <TripMap trips={trips ?? []} stations={stationsById} flyTo={focus} padding={CARD_PADDING} cooperative onSelectTrip={openTrip} onMap={setHomeMap} />
              <LiveDot map={homeMap} />
            </Suspense>
          }
        />
        {tab === 'passport' && (
          <Passport
            trips={savedTrips}
            stations={savedStations ?? []}
            visible={!detailTrip}
            onOpenTrip={openTrip}
            onAddTrip={() => add.logPast()}
            onOpenSettings={openSettings}
          />
        )}
        {tab === 'profile' && (
          <ProfilePage trips={savedTrips} stations={savedStationsById} visible={!detailTrip} onOpenSettings={openSettings} onOpenTrip={openTrip} />
        )}
        {detailTrip?.id != null && trips && (
          <TripDetail
            trips={trips}
            stations={stationsById}
            tripId={detailTrip.id}
            onBack={detail.close}
            backLabel={tab === 'passport' ? t('passport.back') : undefined}
            onDelete={
              detailTrip.source === 'demo'
                ? undefined
                : () => {
                    detail.close()
                    void deleteTrip(detailTrip.id!)
                  }
            }
            onLogAgain={detailTrip.source === 'demo' ? undefined : (back) => add.logPast(tripStops(detailTrip, stationsById, back))}
            onSearchStop={(query) => {
              detail.close()
              setTab('trips')
              setSearch({ query, nonce: Date.now() })
            }}
          />
        )}
      </div>
      {!detailTrip && <TabBar active={tab} onChange={setTab} />}
      {badgeNotice.fresh.length > 0 && !detailTrip && (
        <BadgeToast
          badges={badgeNotice.fresh}
          onClose={badgeNotice.dismiss}
          onShow={() => {
            badgeNotice.dismiss()
            setTab('profile')
          }}
        />
      )}
      {add.panels}
      <Welcome firstRun={isDemo} />
      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} onDataCleared={() => setSettingsOpen(false)} />}
    </main>
  )
}

export default App
