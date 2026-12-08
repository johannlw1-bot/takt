import type { MotisItinerary } from '../../api/transitous'
import { useI18n } from '../../i18n/context'
import { duration, localTime } from '../../lib/format'
import { legLine, toTransportMode, transitLegs } from '../../lib/itinerary'
import { modeColorVar } from '../../types/transit'
import './ConnectionBoard.css'

interface ConnectionBoardProps {
  itineraries: MotisItinerary[]
  selected: number | null
  onSelect: (index: number) => void
}

/** Connections as a calm list: times, line pills, duration. */
export function ConnectionBoard({ itineraries, selected, onSelect }: ConnectionBoardProps) {
  const { t } = useI18n()

  return (
    <ol className="board" aria-label={t('add.connections')}>
      {itineraries.map((it, index) => {
        const legs = transitLegs(it)
        const first = legs[0] ?? it.legs[0]
        const last = legs[legs.length - 1] ?? it.legs[it.legs.length - 1]
        const changes = Math.max(legs.length - 1, 0)
        return (
          <li key={`${it.startTime}-${index}`}>
            <button
              type="button"
              className={`board__row${selected === index ? ' board__row--selected' : ''}`}
              aria-pressed={selected === index}
              onClick={() => onSelect(index)}
            >
              <span className="board__times">
                <span className="board__dep">{localTime(first.startTime, first.from.tz)}</span>
                <span className="board__arr">{localTime(last.endTime, last.to.tz)}</span>
              </span>
              <span className="board__lines">
                {legs.map((leg, i) => {
                  const mode = toTransportMode(leg.mode)!
                  return (
                    <span
                      key={i}
                      className="board__line"
                      style={{ '--line-mode': modeColorVar(mode) } as React.CSSProperties}
                      title={t(`mode.${mode}`)}
                    >
                      {legLine(leg) ?? t(`mode.${mode}`)}
                    </span>
                  )
                })}
                {first.headsign && <span className="board__headsign">→ {first.headsign}</span>}
              </span>
              <span className="board__meta">
                <span className="board__duration">{duration(first.startTime, last.endTime)}</span>
                <span className="board__changes">
                  {changes === 0 ? t('add.direct') : `${changes} ${changes === 1 ? t('add.change') : t('add.changes')}`}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
