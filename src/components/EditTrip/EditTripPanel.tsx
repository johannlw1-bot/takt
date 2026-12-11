import { useState, type FormEvent } from 'react'
import { updateTrip } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { applyTripEdit, editableDetails } from '../../lib/editTrip'
import { zonedParts } from '../../lib/timezone'
import type { Station, TransportMode, Trip } from '../../types/transit'
import { Icon } from '../Icon/Icon'
import { ModePicker } from '../ModePicker/ModePicker'
import '../AddTrip/AddTripPanel.css'
import './EditTripPanel.css'

interface EditTripPanelProps {
  trip: Trip
  stations: Map<string, Station>
  onClose: () => void
}

/** Edit a saved trip: times, line, mode (single-leg trips) and a note (all trips). */
export function EditTripPanel({ trip, stations, onClose }: EditTripPanelProps) {
  const { t } = useI18n()
  const tz = stations.get(trip.originId)?.tz
  const details = editableDetails(trip)
  const start = zonedParts(trip.departure, tz)
  const [mode, setMode] = useState<TransportMode>(trip.legs[0]?.mode ?? trip.mode)
  const [line, setLine] = useState(trip.legs[0]?.line ?? '')
  const [date, setDate] = useState(start.date)
  const [departureTime, setDepartureTime] = useState(start.time)
  const [arrivalTime, setArrivalTime] = useState(trip.arrival ? zonedParts(trip.arrival, tz).time : '')
  const [note, setNote] = useState(trip.note ?? '')
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (trip.id == null) return
    setSaving(true)
    await updateTrip(trip.id, applyTripEdit(trip, { note, mode, line, date, departureTime, arrivalTime }, tz), [])
    onClose()
  }

  return (
    <div className="add-trip" role="dialog" aria-modal="true" aria-labelledby="edit-trip-title">
      <header className="add-trip__header">
        <span />
        <h2 id="edit-trip-title" className="add-trip__title">{t('edit.title')}</h2>
        <button type="button" className="icon-btn add-trip__close" onClick={onClose} aria-label={t('add.close')} title={t('add.close')}>
          <Icon name="close" />
        </button>
      </header>
      <div className="add-trip__body">
        <form className="add-trip__form" onSubmit={(e) => void submit(e)}>
          {details ? (
            <>
              <ModePicker value={mode} onChange={setMode} />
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
            </>
          ) : (
            <p className="field-label">{t('edit.multiLeg')}</p>
          )}
          <label className="field">
            <span className="field-label">{t('edit.note')}</span>
            <textarea className="field-input edit-trip__note" rows={3} maxLength={280} value={note} placeholder={t('edit.notePlaceholder')} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="add-trip__footer">
            <button type="submit" className="btn btn--primary" disabled={saving || (details && (!date || !departureTime))}>
              {t('edit.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
