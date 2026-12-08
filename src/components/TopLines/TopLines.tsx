import { useI18n } from '../../i18n/context'
import { formatDistance } from '../../lib/format'
import type { LineTotal } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import { LinePlate } from '../LinePlate/LinePlate'
import './TopLines.css'

/** The most ridden lines, as a small ranked board. */
export function TopLines({ lines }: { lines: LineTotal[] }) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  return (
    <ol className="top-lines">
      {lines.map((l, i) => (
        <li key={`${l.mode}|${l.line}`} className="top-lines__row">
          <span className="top-lines__rank">{i + 1}</span>
          <span className="top-lines__line">
            <LinePlate mode={l.mode} line={l.line} />
            <span className="top-lines__mode">{t(`mode.${l.mode}`)}</span>
          </span>
          <span className="top-lines__count">{t('passport.times').replace('{n}', String(l.count))}</span>
          <span className="top-lines__km">{formatDistance(l.km, units, locale)}</span>
        </li>
      ))}
    </ol>
  )
}
