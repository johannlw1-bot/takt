import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { db, updateTrip } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { shortStationName } from '../../lib/format'
import './RideNote.css'

/** Right after getting off: "saved", and one line for the memory, while it's fresh. Skippable. */
export function RideNote({ tripId, onDone }: { tripId: number; onDone: () => void }) {
  const { t } = useI18n()
  const trip = useLiveQuery(() => db.trips.get(tripId), [tripId])
  const stations = useLiveQuery(() => db.stations.bulkGet(trip ? [trip.originId, trip.destinationId] : []), [trip])
  const [note, setNote] = useState('')
  if (!trip) return null
  const [from, to] = stations ?? []
  const route = from && to ? `${shortStationName(from.name)} → ${shortStationName(to.name)}` : ''

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (note.trim()) await updateTrip(tripId, { ...trip, note: note.trim(), editedAt: new Date().toISOString() }, [])
    onDone()
  }

  return (
    <form className="ride-note card" onSubmit={(e) => void save(e)} aria-label={t('rideNote.title')}>
      <p className="ride-note__title">{t('rideNote.title')}</p>
      {route && <p className="ride-note__route">{route}</p>}
      <label className="field">
        <span className="sr-only">{t('edit.note')}</span>
        <input className="field-input" type="text" maxLength={280} value={note} placeholder={t('rideNote.placeholder')} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className="ride-note__actions">
        <button type="button" className="btn btn--ghost" onClick={onDone}>{t('rideNote.skip')}</button>
        <button type="submit" className="btn btn--primary" disabled={!note.trim()}>{t('rideNote.save')}</button>
      </div>
    </form>
  )
}
