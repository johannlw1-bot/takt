import { useState, type FormEvent } from 'react'
import type { StopCandidate } from '../../providers/types'
import { useI18n } from '../../i18n/context'
import { guessMode } from '../../lib/guessMode'
import { buildManualTrip } from '../../lib/manualTrip'
import type { Station, TransportMode, Trip } from '../../types/transit'
import { ModePicker } from '../ModePicker/ModePicker'
import { StationSearch } from '../StationSearch/StationSearch'

interface ManualTripFormProps {
  initial: { from: StopCandidate | null; to: StopCandidate | null; date: string; time: string; arriveBy?: boolean }
  onSave: (trip: Trip, stations: Station[]) => void
  /** Saving: looking for the matching connection. */
  busy?: boolean
}

/** Fallback when no connection is found: stations, mode and times entered by hand. */
export function ManualTripForm({ initial, onSave, busy }: ManualTripFormProps) {
  const { t } = useI18n()
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  // Guessed from the stops (two bus stops: bus) until you pick one yourself.
  const [picked, setPicked] = useState<TransportMode | null>(null)
  const mode = picked ?? (from && to ? guessMode(from, to) : 'train')
  const [date, setDate] = useState(initial.date)
  // The searched time goes where it was meant: departure, or arrival for "Ankunft um".
  const [departureTime, setDepartureTime] = useState(initial.arriveBy ? '' : initial.time)
  const [arrivalTime, setArrivalTime] = useState(initial.arriveBy ? initial.time : '')
  const [line, setLine] = useState('')
  const ready = Boolean(from && to && date && departureTime)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!from || !to) return
    const { trip, stations } = buildManualTrip({ from, to, mode, date, departureTime, arrivalTime, line })
    onSave(trip, stations)
  }

  return (
    <form className="add-trip__form" onSubmit={submit}>
      <StationSearch label={t('add.from')} value={from} onChange={setFrom} />
      <StationSearch label={t('add.to')} value={to} onChange={setTo} />
      <ModePicker value={mode} onChange={setPicked} />
      <label className="field">
        <span className="field-label">{t('add.date')}</span>
        <input className="field-input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <div className="add-trip__row">
        <label className="field">
          <span className="field-label">{t('add.departAt')}</span>
          <input className="field-input" type="time" required value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{t('add.arrivalTime')}</span>
          <input className="field-input" type="time" value={arrivalTime} onChange={(e) => setArrivalTime(e.target.value)} />
        </label>
      </div>
      <label className="field">
        <span className="field-label">{t('add.line')}</span>
        <input className="field-input" type="text" value={line} onChange={(e) => setLine(e.target.value)} />
      </label>
      <div className="add-trip__footer">
        <button type="submit" className="btn btn--primary" disabled={!ready || busy}>
          {busy ? t('add.findingRoute') : t('add.save')}
        </button>
      </div>
    </form>
  )
}
