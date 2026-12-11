import { useState } from 'react'
import { saveTrip } from '../../db/db'
import { keepData } from '../../lib/persist'
import { useConnections } from '../../hooks/useConnections'
import { useI18n } from '../../i18n/context'
import { enrichTrip } from '../../lib/enrich'
import { itineraryToTrip } from '../../lib/itinerary'
import { resolveTripShapes } from '../../providers/shapes/resolveShape'
import { nowLocal, zonedToUtcIso } from '../../lib/timezone'
import type { StopCandidate } from '../../providers/types'
import type { Station, Trip } from '../../types/transit'
import { TransitousAttribution } from '../Attribution/TransitousAttribution'
import { useDuplicateGuard } from '../DuplicateGuard/useDuplicateGuard'
import { Icon } from '../Icon/Icon'
import { ManualTripForm } from '../ManualTripForm/ManualTripForm'
import { ConnectionsStep } from './ConnectionsStep'
import { RouteQueryForm, type RouteQuery } from './RouteQueryForm'
import './AddTripPanel.css'

type Step = 'query' | 'connections' | 'manual'

/** Saving a manual trip waits this long at most for its connection (then saves without it). */
const ENRICH_TIMEOUT_MS = 8000
/** Routing a line for a leg without one: at most this long, then it is saved with the fallback. */
const SHAPE_TIMEOUT_MS = 8000

/** 'now': the trip you're about to take; 'past': log one that already happened. */
export type AddMode = 'now' | 'past'

interface AddTripPanelProps {
  mode: AddMode
  onClose: () => void
  onSaved: (tripId: number) => void
  /** Start with these stops filled in (the way back). */
  prefill?: { from: StopCandidate; to: StopCandidate }
}

/** Full-screen flow: search stations → pick a connection (or enter manually) → save to Dexie. */
export function AddTripPanel({ mode, onClose, onSaved, prefill }: AddTripPanelProps) {
  const { t } = useI18n()
  const [step, setStep] = useState<Step>('query')
  const [query, setQuery] = useState<RouteQuery>(() => ({ from: prefill?.from ?? null, to: prefill?.to ?? null, arriveBy: false, ...nowLocal() }))
  const [selected, setSelected] = useState<number | null>(null)
  const connections = useConnections()

  const search = () => {
    if (!query.from || !query.to) return
    setSelected(null)
    setStep('connections')
    // The time is wall-clock time at the station it refers to: departure → origin, arrival → destination.
    const tz = query.arriveBy ? query.to.tz : query.from.tz
    connections.search({ from: query.from, to: query.to, time: zonedToUtcIso(query.date, query.time, tz), arriveBy: query.arriveBy })
  }

  const [savingManual, setSavingManual] = useState(false)
  const { guard, dialog } = useDuplicateGuard()

  /** Every trip gets its best line before it is stored (timetable → road routing → stops → arc). */
  const persist = async (trip: Trip, stations: Station[]) => {
    const index = new Map(stations.map((s) => [s.id, s]))
    const shaped = await resolveTripShapes(trip, index, AbortSignal.timeout(SHAPE_TIMEOUT_MS))
    const id = await saveTrip(shaped, stations)
    void keepData()
    onSaved(id)
  }

  /** Manual trips: look for the matching connection first, for its stops and real route. */
  const persistManual = async (trip: Trip, stations: Station[]) => {
    setSavingManual(true)
    const result = await enrichTrip(trip, new Map(stations.map((s) => [s.id, s])), AbortSignal.timeout(ENRICH_TIMEOUT_MS))
    await persist(result.status === 'ok' ? result.trip : trip, stations)
  }

  const saveManual = (trip: Trip, stations: Station[]) => {
    void guard(trip, stations, () => void persistManual(trip, stations))
  }

  const saveConnection = () => {
    const it = selected != null ? connections.itineraries[selected] : undefined
    if (!it) return
    const known = [query.from, query.to].filter((m) => m != null)
    const { trip, stations } = itineraryToTrip(it, known)
    void guard(trip, stations, () => {
      setSavingManual(true)
      void persist(trip, stations)
    })
  }

  return (
    <div className="add-trip" role="dialog" aria-modal="true" aria-labelledby="add-trip-title">
      <header className="add-trip__header">
        {step !== 'query' ? (
          <button type="button" className="icon-btn" onClick={() => setStep('query')} aria-label={t('add.back')} title={t('add.back')}>
            <Icon name="back" />
          </button>
        ) : (
          <span />
        )}
        <h2 id="add-trip-title" className="add-trip__title">
          {step === 'manual' ? t('add.manual') : mode === 'now' ? t('home.rideNow') : t('add.title')}
        </h2>
        <button type="button" className="icon-btn add-trip__close" onClick={onClose} aria-label={t('add.close')} title={t('add.close')}>
          <Icon name="close" />
        </button>
      </header>

      <div className="add-trip__body">
        {step === 'query' && (
          <RouteQueryForm
            value={query}
            onChange={setQuery}
            onSubmit={search}
            onManual={() => setStep('manual')}
            busy={connections.status === 'loading'}
          />
        )}
        {step === 'connections' && (
          <ConnectionsStep
            {...connections}
            date={query.date}
            tz={(query.arriveBy ? query.to : query.from)?.tz}
            arriveBy={query.arriveBy}
            selected={selected}
            onSelect={setSelected}
            onEarlier={() => void connections.loadEarlier()}
            onLater={() => void connections.loadLater()}
            onSave={saveConnection}
            onManual={() => setStep('manual')}
          />
        )}
        {step === 'manual' && (
          <ManualTripForm initial={query} busy={savingManual} onSave={saveManual} />
        )}
        {step !== 'manual' && (
          <p className="add-trip__attribution">
            <TransitousAttribution />
          </p>
        )}
      </div>
      {dialog}
    </div>
  )
}
