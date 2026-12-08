import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useMemo, useState } from 'react'
import { AddTripPanel, type AddMode } from './components/AddTrip/AddTripPanel'
import type { GlobeFocus } from './components/EarthGlobe/EarthGlobe'
import { GlobeAttribution } from './components/GlobeAttribution/GlobeAttribution'
import { Passport } from './components/Passport/Passport'
import { ProfilePage } from './components/ProfilePage/ProfilePage'
import { SettingsSheet } from './components/SettingsSheet/SettingsSheet'
import { TabBar, type Tab } from './components/TabBar/TabBar'
import { TripDetail } from './components/TripDetail/TripDetail'
import { TripsHome } from './components/TripsHome/TripsHome'
import { demoStations, demoTrips } from './data/demoTrips'
import { db, deleteTrip } from './db/db'
import { useDetailHistory } from './hooks/useDetailHistory'
import { useI18n } from './i18n/context'
import { useSettings } from './settings/context'

// three.js is big: the page shows right away, the globe follows.
const EarthGlobe = lazy(() => import('./components/EarthGlobe/EarthGlobe').then((m) => ({ default: m.EarthGlobe })))

/** Space at the bottom of the full-screen trip map (sheet peek). */
const DETAIL_BOTTOM = 96

function App() {
  const { settings } = useSettings()
  const { t } = useI18n()
  const [adding, setAdding] = useState<AddMode | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [focus, setFocus] = useState<GlobeFocus | null>(null)
  const [tab, setTab] = useState<Tab>('trips')
  const detail = useDetailHistory()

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

  return (
    <main className={`app${detailTrip ? ' app--detail' : ''}`}>
      <div className="app__stage">
        <TripsHome
          trips={trips ?? []}
          stations={stationsById}
          isDemo={isDemo}
          visible={tab === 'trips' && !detailTrip}
          onOpenTrip={openTrip}
          onRideNow={() => setAdding('now')}
          onLogPast={() => setAdding('past')}
          onOpenSettings={openSettings}
          map={
            <>
              <Suspense fallback={null}>
                <EarthGlobe
                  trips={trips}
                  stations={stations}
                  active={tab === 'trips' && !detailTrip && !adding}
                  lighting={settings.globeLighting}
                  focus={focus}
                  onSelectTrip={openTrip}
                  topInset={0}
                  bottomInset={0}
                />
              </Suspense>
              <GlobeAttribution bottom={0} />
            </>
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
            stations={stations}
            tripId={detailTrip.id}
            onBack={detail.close}
            backLabel={tab === 'passport' ? t('passport.back') : undefined}
            bottomInset={DETAIL_BOTTOM}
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
      {adding && (
        <AddTripPanel
          mode={adding}
          onClose={() => setAdding(null)}
          onSaved={(id) => {
            setAdding(null)
            detail.close()
            // Back on the start screen (also when added from the passport), turn to the new trip.
            setTab('trips')
            setFocus({ tripId: id, nonce: Date.now() })
          }}
        />
      )}
      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} onDataCleared={() => setSettingsOpen(false)} />}
    </main>
  )
}

export default App
