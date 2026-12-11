import type { FormEvent } from 'react'
import { useI18n } from '../../i18n/context'
import type { StopCandidate } from '../../providers/types'
import { FrequentRoutes } from '../FrequentRoutes/FrequentRoutes'
import { Icon } from '../Icon/Icon'
import { SegmentedControl } from '../SegmentedControl/SegmentedControl'
import { StationSearch } from '../StationSearch/StationSearch'

export interface RouteQuery {
  from: StopCandidate | null
  to: StopCandidate | null
  date: string
  time: string
  /** The time is when you arrive ("Ankunft um"), not when you leave ("Abfahrt um"). */
  arriveBy: boolean
}

interface RouteQueryFormProps {
  value: RouteQuery
  onChange: (value: RouteQuery) => void
  onSubmit: () => void
  onManual: () => void
  busy: boolean
}

/** Step 1: from, to, date, and the time you leave or arrive. */
export function RouteQueryForm({ value, onChange, onSubmit, onManual, busy }: RouteQueryFormProps) {
  const { t } = useI18n()
  const set = (patch: Partial<RouteQuery>) => onChange({ ...value, ...patch })
  const ready = Boolean(value.from && value.to && value.date && value.time)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (ready) onSubmit()
  }

  return (
    <form className="add-trip__form" onSubmit={submit}>
      {!value.from && !value.to && <FrequentRoutes onPick={(stops) => set(stops)} />}
      <div className="add-trip__stops">
        <StationSearch label={t('add.from')} value={value.from} onChange={(from) => set({ from })} />
        <StationSearch label={t('add.to')} value={value.to} onChange={(to) => set({ to })} />
        {(value.from || value.to) && (
          <button
            type="button"
            className="icon-btn add-trip__swap"
            onClick={() => set({ from: value.to, to: value.from })}
            aria-label={t('add.swap')}
            title={t('add.swap')}
          >
            <Icon name="swap" />
          </button>
        )}
      </div>
      <SegmentedControl
        label={t('add.timeKind')}
        value={value.arriveBy ? 'arrive' : 'depart'}
        options={[
          { value: 'depart', label: t('add.departAt') },
          { value: 'arrive', label: t('add.arriveAt') },
        ]}
        onChange={(kind) => set({ arriveBy: kind === 'arrive' })}
      />
      <div className="add-trip__row">
        <label className="field">
          <span className="field-label">{t('add.date')}</span>
          <input className="field-input" type="date" required value={value.date} onChange={(e) => set({ date: e.target.value })} />
        </label>
        <label className="field">
          <span className="field-label">{value.arriveBy ? t('add.arriveAt') : t('add.departAt')}</span>
          <input className="field-input" type="time" required value={value.time} onChange={(e) => set({ time: e.target.value })} />
        </label>
      </div>
      <button type="submit" className="btn btn--primary" disabled={!ready || busy}>
        {busy ? t('add.searching') : t('add.search')}
      </button>
      <button type="button" className="btn btn--link" onClick={onManual}>
        {t('add.manual')}
      </button>
    </form>
  )
}
