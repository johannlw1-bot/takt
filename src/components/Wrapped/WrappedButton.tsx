import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { wrappedYear } from '../../lib/wrapped'
import type { Station, Trip } from '../../types/transit'
import { Icon } from '../Icon/Icon'
import { Wrapped } from './Wrapped'

/** "Dein 2026 als Story": opens the year in review for the given year (if it has trips). */
export function WrappedButton({ trips, stations, year }: { trips: Trip[]; stations: Map<string, Station>; year: number }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const data = useMemo(() => (open ? wrappedYear(trips, stations, year) : null), [open, trips, stations, year])
  return (
    <>
      <button type="button" className="btn btn--secondary wrapped-button" onClick={() => setOpen(true)}>
        <Icon name="share" size={18} />
        {t('wrapped.open').replace('{year}', String(year))}
      </button>
      {open && data && <Wrapped year={data} stations={stations} onClose={() => setOpen(false)} />}
    </>
  )
}
