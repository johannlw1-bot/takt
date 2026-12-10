import { useState } from 'react'
import { useNearbyStops } from '../../hooks/useNearbyStops'
import { useI18n } from '../../i18n/context'
import { formatNumber } from '../../lib/format'
import type { StopCandidate } from '../../providers/types'
import { StationSearch } from '../StationSearch/StationSearch'

/** Step 1: where are you? Stops near you (location only on tap), or search for one. */
export function NearbyStep({ onPick }: { onPick: (stop: StopCandidate) => void }) {
  const { t, locale } = useI18n()
  const nearby = useNearbyStops()
  const [searched, setSearched] = useState<StopCandidate | null>(null)
  const busy = nearby.status === 'locating' || nearby.status === 'loading'
  const note = { denied: 'checkin.denied', offline: 'checkin.offline', error: 'checkin.error' }[nearby.status as string]

  return (
    <div className="add-trip__form">
      <button type="button" className="btn btn--primary" onClick={nearby.locate} disabled={busy}>
        {busy ? t('checkin.locating') : t('checkin.locate')}
      </button>
      <p className="check-in__hint">{t('checkin.locateHint')}</p>
      {note && <p className="check-in__note" role="status">{t(note as 'checkin.error')}</p>}
      {nearby.status === 'done' && (
        <section>
          <h3 className="add-trip__subtitle">{t('checkin.nearby')}</h3>
          {nearby.stops.length === 0 ? (
            <p className="check-in__note">{t('checkin.noneNearby')}</p>
          ) : (
            <ul className="check-in__list">
              {nearby.stops.map(({ stop, meters }) => (
                <li key={stop.id}>
                  <button type="button" className="check-in__row check-in__row--stop" onClick={() => onPick(stop)}>
                    <span className="check-in__main">{stop.name}</span>
                    <span className="check-in__side">{formatNumber(meters, locale)} m</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <StationSearch
        label={t('checkin.search')}
        value={searched}
        onChange={(stop) => {
          setSearched(stop)
          if (stop) onPick(stop)
        }}
      />
    </div>
  )
}
