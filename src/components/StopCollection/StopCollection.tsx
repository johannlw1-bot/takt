import { useState } from 'react'
import { useI18n } from '../../i18n/context'
import { formatNumber } from '../../lib/format'
import type { CollectedStop } from '../../lib/stopCollection'
import './StopCollection.css'

/** Stops shown before "show all". */
const TOP = 5

/** "Your stops": every stop you got on, off or changed at, most used first. */
export function StopCollection({ stops }: { stops: CollectedStop[] }) {
  const { t, locale } = useI18n()
  const [all, setAll] = useState(false)
  const shown = all ? stops : stops.slice(0, TOP)
  return (
    <div className="stop-collection card">
      <p className="stop-collection__total">
        {t(stops.length === 1 ? 'stops.total.one' : 'stops.total.other').replace('{count}', formatNumber(stops.length, locale))}
      </p>
      <ol className="stop-collection__list">
        {shown.map(({ station, count }) => (
          <li key={station.id} className="stop-collection__stop">
            <span className="stop-collection__name">{station.name}</span>
            <span className="stop-collection__count">{count}×</span>
          </li>
        ))}
      </ol>
      {stops.length > TOP && (
        <button type="button" className="btn btn--link stop-collection__more" onClick={() => setAll(!all)}>
          {all ? t('home.showLess') : t('stops.showAll').replace('{count}', formatNumber(stops.length, locale))}
        </button>
      )}
    </div>
  )
}
