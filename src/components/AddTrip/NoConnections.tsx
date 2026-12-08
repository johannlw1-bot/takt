import { useI18n } from '../../i18n/context'
import { dayMonthYear } from '../../lib/format'

interface NoConnectionsProps {
  /** Set when the date lies outside the loaded timetables (dates may be empty if unknown). */
  window?: { from: string; to: string }
  date: string
  onManual: () => void
}

const asDay = (date: string) => `${date}T12:00:00Z`

/** No connection found: say why in plain words and lead straight to entering the trip yourself. */
export function NoConnections({ window, date, onManual }: NoConnectionsProps) {
  const { t, locale } = useI18n()
  const day = (d: string) => dayMonthYear(asDay(d), locale, 'UTC')
  let body = t('add.noDataRoute')
  if (window) {
    body = window.from
      ? t('add.noDataDate').replace('{date}', day(date)).replace('{from}', day(window.from)).replace('{to}', day(window.to))
      : t('add.noDataDateUnknown').replace('{date}', day(date))
  }
  return (
    <div className="add-trip__empty">
      <p className="add-trip__empty-title">{t(window ? 'add.noDataDateTitle' : 'add.noDataRouteTitle')}</p>
      <p className="add-trip__empty-body">{body}</p>
      <button type="button" className="btn btn--primary" onClick={onManual}>
        {t('add.enterYourself')}
      </button>
    </div>
  )
}
