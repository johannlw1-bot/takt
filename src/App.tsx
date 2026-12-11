import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { AddTripPanel, type AddMode } from './components/AddTrip/AddTripPanel'
import { BadgeToast } from './components/BadgeToast/BadgeToast'
import { CheckInPanel } from './components/CheckIn/CheckInPanel'
import { Passport } from './components/Passport/Passport'
import { ProfilePage } from './components/ProfilePage/ProfilePage'
import { SettingsSheet } from './components/SettingsSheet/SettingsSheet'
import { TabBar, type Tab } from './components/TabBar/TabBar'
import { TripDetail } from './components/TripDetail/TripDetail'
import { TripsHome } from './components/TripsHome/TripsHome'
import { Welcome } from './components/Welcome/Welcome'
import { demoStations, demoTrips } from './data/demoTrips'
import { db, deleteTrip } from './db/db'
import { useBadgeNotice } from './hooks/useBadgeNotice'
import { useDetailHistory } from './hooks/useDetailHistory'
import { useI18n } from './i18n/context'

// MapLibre is big: the page shows right away, the map follows.
const TripMap = lazy(() => import('./components/TripMap/TripMap').then((m) => ({ default: m.TripMap })))

const CARD_PADDING = { top: 40, bottom: 40, left: 40, right: 40 }
/** Space at the bottom of the full-screen trip map (sheet peek). */

function App() {
  const { t } = useI18n()
  const [adding, setAdding] = useState<AddMode | null>(null)
  const [checkingIn, setCheckingIn] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [focus, setFocus] = useState<{ tripId: number; nonce: number } | null>(null)
  const [tab, setTab] = useState<Tab>('trips')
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
  const checkedIn = useCallback(() => {
    setCheckingIn(false)
    detail.close()
    setTab('trips')
  }, [detail])
  const saved = (id: number) => {
    setAdding(null)
    setCheckingIn(false)
    detail.close()
    // Back on the start screen (also when added from the passport), turn to the new trip.
    setTab('trips')
    setFocus({ tripId: id, nonce: Date.now() })
    void badgeNotice.checkSaved(id)
  }

  return (
    <main className={`app${detailTrip ? ' app--detail' : ''}`}>
      <div className="app__stage">
        <TripsHome
          trips={trips ?? []}
          stations={stationsById}
          isDemo={isDemo}
          visible={tab === 'trips' && !detailTrip}
          onOpenTrip={openTrip}
          onRideNow={() => setCheckingIn(true)}
          onRideSaved={saved}
          onLogPast={() => setAdding('past')}
          onOpenSettings={openSettings}
          map={
            <Suspense fallback={null}>
              <TripMap trips={trips ?? []} stations={stationsById} flyTo={focus} padding={CARD_PADDING} cooperative onSelectTrip={openTrip} />
            </Suspense>
          }
        />
        {tab === 'passport' && (
          <Passport
            trips={savedTrips}
            stations={savedStations ?? []}
            visible={!detailTrip}
            onOpenTrip={openTrip}
            onAddTrip={() => setAdding('past')}
            onOpenSettings={openSettings}
          />
        )}
        {tab === 'profile' && (
          <ProfilePage trips={savedTrips} stations={savedStationsById} visible={!detailTrip} onOpenSettings={openSettings} />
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
      {adding && (
        <AddTripPanel
          mode={adding}
          onClose={() => setAdding(null)}
          onSaved={saved}
        />
      )}
      {checkingIn && (
        <CheckInPanel
          onClose={() => setCheckingIn(false)}
          onCheckedIn={checkedIn}
          onSearch={() => {
            setCheckingIn(false)
            setAdding('now')
          }}
        />
      )}
      <Welcome firstRun={isDemo} />
      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} onDataCleared={() => setSettingsOpen(false)} />}
    </main>
  )
}

export default App
