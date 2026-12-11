import { useState } from 'react'
import { AddTripPanel, type AddMode } from '../components/AddTrip/AddTripPanel'
import { CheckInPanel } from '../components/CheckIn/CheckInPanel'
import type { StopCandidate } from '../providers/types'

type Prefill = { from: StopCandidate; to: StopCandidate }

interface AddFlowHandlers {
  /** A trip was saved (logged, or got off a live ride). */
  onSaved: (tripId: number) => void
  /** Checked in to a departure. */
  onCheckedIn: () => void
}

/** The two ways to add a ride, as full-screen panels: log one (search or by hand) or check in now. */
export function useAddFlow({ onSaved, onCheckedIn }: AddFlowHandlers) {
  const [adding, setAdding] = useState<{ mode: AddMode; prefill?: Prefill } | null>(null)
  const [checkingIn, setCheckingIn] = useState(false)
  const close = () => {
    setAdding(null)
    setCheckingIn(false)
  }

  const panels = (
    <>
      {adding && (
        <AddTripPanel
          mode={adding.mode}
          prefill={adding.prefill}
          onClose={close}
          onSaved={(id) => {
            close()
            onSaved(id)
          }}
        />
      )}
      {checkingIn && (
        <CheckInPanel
          onClose={close}
          onCheckedIn={() => {
            close()
            onCheckedIn()
          }}
          onSearch={() => {
            setCheckingIn(false)
            setAdding({ mode: 'now' })
          }}
        />
      )}
    </>
  )

  return {
    logPast: (prefill?: Prefill | null) => setAdding({ mode: 'past', prefill: prefill ?? undefined }),
    checkIn: () => setCheckingIn(true),
    close,
    panels,
  }
}
