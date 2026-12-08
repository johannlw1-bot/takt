import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useState } from 'react'
import { AddTripPanel } from './components/AddTrip/AddTripPanel'
import { AppHeader } from './components/AppHeader/AppHeader'
import type { GlobeFocus } from './components/EarthGlobe/EarthGlobe'
import { GlobeAttribution } from './components/GlobeAttribution/GlobeAttribution'
import { SettingsSheet } from './components/SettingsSheet/SettingsSheet'
import { TripDetail } from './components/TripDetail/TripDetail'
import { TripSheet } from './components/TripSheet/TripSheet'
import { demoStations, demoTrips } from './data/demoTrips'
import { db, deleteTrip } from './db/db'
import { useDetailHistory } from './hooks/useDetailHistory'
import { useSettings } from './settings/context'

// three.js is big: the header and trip list show right away, the globe follows.
const EarthGlobe = lazy(() => import('./components/EarthGlobe/EarthGlobe').then((m) => ({ default: m.EarthGlobe })))

/** Height of the header overlay (title + tagline). */
const HEADER_HEIGHT = 88
/** Collapsed sheet height: handle + header + top of the first ticket. */
const SHEET_PEEK = 208

function App() {
  const { settings } = useSettings()
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [adding, setAdding] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [focus, setFocus] = useState<GlobeFocus | null>(null)
  const detail = useDetailHistory()

  // Offline-first: everything shown comes from IndexedDB.
  const savedTrips = useLiveQuery(() => db.trips.toArray(), [])
  const savedStations = useLiveQuery(() => db.stations.toArray(), [])

  // Demo trips only while nothing real is saved.
  const isDemo = savedTrips?.length === 0
  const trips = savedTrips === undefined ? null : isDemo ? demoTrips : savedTrips
  const stations = isDemo ? demoStations : (savedStations ?? [])
  const detailTrip = trips?.find((t) => t.id === detail.tripId)

  const openTrip = (tripId: number) => {
    setSheetExpanded(false)
    setFocus(null)
    detail.open(tripId)
  }

  return (
    <main className="app">
      <Suspense fallback={null}>
        <EarthGlobe
          trips={trips}
          stations={stations}
          active={!detailTrip && !adding}
          lighting={settings.globeLighting}
          focus={focus}
          onSelectTrip={openTrip}
          topInset={HEADER_HEIGHT}
          bottomInset={SHEET_PEEK}
        />
      </Suspense>
      {detailTrip?.id != null && trips ? (
        <TripDetail trips={trips} stations={stations} tripId={detailTrip.id} onBack={detail.close} bottomInset={SHEET_PEEK} />
      ) : (
        <>
          <AppHeader onOpenSettings={() => setSettingsOpen(true)} />
          <GlobeAttribution bottom={SHEET_PEEK} />
        </>
      )}
      <TripSheet
        trips={trips ?? []}
        stations={stations}
        isDemo={isDemo}
        peekHeight={SHEET_PEEK}
        expanded={sheetExpanded}
        onExpandedChange={setSheetExpanded}
        // The open trip, or the one just added (the globe turns to it).
        selectedTripId={detailTrip?.id ?? focus?.tripId ?? null}
        onSelectTrip={openTrip}
        onAddTrip={() => setAdding(true)}
        onDeleteTrip={(id) => {
          detail.close()
          setFocus(null)
          void deleteTrip(id)
        }}
      />
      {adding && (
        <AddTripPanel
          onClose={() => setAdding(false)}
          onSaved={(id) => {
            setAdding(false)
            detail.close()
            // Back on the globe, turn to the new trip.
            setFocus({ tripId: id, nonce: Date.now() })
          }}
        />
      )}
      {settingsOpen && (
        <SettingsSheet onClose={() => setSettingsOpen(false)} onDataCleared={() => setSettingsOpen(false)} />
      )}
    </main>
  )
}

export default App
