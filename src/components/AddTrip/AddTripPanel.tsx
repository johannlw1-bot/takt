import { useState } from 'react'
import { saveTrip } from '../../db/db'
import { useConnections } from '../../hooks/useConnections'
import { useI18n } from '../../i18n/context'
import { itineraryToTrip } from '../../lib/itinerary'
import { nowLocal, zonedToUtcIso } from '../../lib/timezone'
import type { Station, Trip } from '../../types/transit'
import { TransitousAttribution } from '../Attribution/TransitousAttribution'
import { Icon } from '../Icon/Icon'
import { ManualTripForm } from '../ManualTripForm/ManualTripForm'
import { ConnectionsStep } from './ConnectionsStep'
import { RouteQueryForm, type RouteQuery } from './RouteQueryForm'
import './AddTripPanel.css'

type Step = 'query' | 'connections' | 'manual'

/** 'now': the trip you're about to take; 'past': log one that already happened. */
export type AddMode = 'now' | 'past'

interface AddTripPanelProps {
  mode: AddMode
  onClose: () => void
  onSaved: (tripId: number) => void
}

/** Full-screen flow: search stations → pick a connection (or enter manually) → save to Dexie. */
export function AddTripPanel({ mode, onClose, onSaved }: AddTripPanelProps) {
  const { t } = useI18n()
  const [step, setStep] = useState<Step>('query')
  const [query, setQuery] = useState<RouteQuery>(() => ({ from: null, to: null, ...nowLocal() }))
  const [selected, setSelected] = useState<number | null>(null)
  const connections = useConnections()

  const search = () => {
    if (!query.from || !query.to) return
    setSelected(null)
    setStep('connections')
    connections.search({
      fromId: query.from.id,
      toId: query.to.id,
      time: zonedToUtcIso(query.date, query.time, query.from.tz),
    })
  }

  const persist = async (trip: Trip, stations: Station[]) => {
    onSaved(await saveTrip(trip, stations))
  }

  const saveConnection = () => {
    const it = selected != null ? connections.itineraries[selected] : undefined
    if (!it) return
    const known = [query.from, query.to].filter((m) => m != null)
    const { trip, stations } = itineraryToTrip(it, known)
    void persist(trip, stations)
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
            selected={selected}
            onSelect={setSelected}
            onLater={() => void connections.loadLater()}
            onSave={saveConnection}
            onManual={() => setStep('manual')}
          />
        )}
        {step === 'manual' && <ManualTripForm initial={query} onSave={(trip, stations) => void persist(trip, stations)} />}
        {step !== 'manual' && (
          <p className="add-trip__attribution">
            <TransitousAttribution />
          </p>
        )}
      </div>
    </div>
  )
}
