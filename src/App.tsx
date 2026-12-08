import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { AddTripPanel } from './components/AddTrip/AddTripPanel'
import { AppHeader } from './components/AppHeader/AppHeader'
import { Globe, type GlobeSelection } from './components/Globe/Globe'
import { TripSheet } from './components/TripSheet/TripSheet'
import { demoStations, demoTrips } from './data/demoTrips'
import { db, deleteTrip } from './db/db'

/** Height of the header overlay (title + tagline). */
const HEADER_HEIGHT = 88
/** Collapsed sheet height: handle + header + top of the first ticket. */
const SHEET_PEEK = 208

function App() {
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [selection, setSelection] = useState<GlobeSelection | null>(null)
  const [adding, setAdding] = useState(false)

  // Offline-first: everything shown comes from IndexedDB.
  const savedTrips = useLiveQuery(() => db.trips.toArray(), [])
  const savedStations = useLiveQuery(() => db.stations.toArray(), [])

  // Demo trips only while nothing real is saved.
  const isDemo = savedTrips?.length === 0
  const trips = savedTrips === undefined ? null : isDemo ? demoTrips : savedTrips
  const stations = isDemo ? demoStations : (savedStations ?? [])

  const selectTrip = (tripId: number, animate = false) => {
    setSheetExpanded(false)
    setSelection({ tripId, nonce: Date.now(), animate })
  }

  return (
    <main className="app">
      <Globe trips={trips} stations={stations} selection={selection} topInset={HEADER_HEIGHT} bottomInset={SHEET_PEEK} />
      <AppHeader />
      <TripSheet
        trips={trips ?? []}
        stations={stations}
        isDemo={isDemo}
        peekHeight={SHEET_PEEK}
        expanded={sheetExpanded}
        onExpandedChange={setSheetExpanded}
        selectedTripId={selection?.tripId ?? null}
        onSelectTrip={(id) => selectTrip(id)}
        onAddTrip={() => setAdding(true)}
        onDeleteTrip={(id) => {
          setSelection(null)
          void deleteTrip(id)
        }}
      />
      {adding && (
        <AddTripPanel
          onClose={() => setAdding(false)}
          onSaved={(id) => {
            setAdding(false)
            selectTrip(id, true)
          }}
        />
      )}
    </main>
  )
}

export default App
