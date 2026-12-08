import { useState } from 'react'
import { AppHeader } from './components/AppHeader/AppHeader'
import { Globe } from './components/Globe/Globe'
import { TripSheet } from './components/TripSheet/TripSheet'
import { demoStations, demoTrips } from './data/demoTrips'

/** Collapsed sheet height: handle + header + top of the first ticket. */
const SHEET_PEEK = 196

function App() {
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [selection, setSelection] = useState<{ tripId: number; nonce: number } | null>(null)

  const selectTrip = (tripId: number) => {
    setSheetExpanded(false)
    setSelection({ tripId, nonce: Date.now() })
  }

  return (
    <main className="app">
      <Globe
        trips={demoTrips}
        stations={demoStations}
        selection={selection}
        bottomInset={SHEET_PEEK}
      />
      <AppHeader />
      <TripSheet
        trips={demoTrips}
        stations={demoStations}
        peekHeight={SHEET_PEEK}
        expanded={sheetExpanded}
        onExpandedChange={setSheetExpanded}
        selectedTripId={selection?.tripId ?? null}
        onSelectTrip={selectTrip}
      />
    </main>
  )
}

export default App
