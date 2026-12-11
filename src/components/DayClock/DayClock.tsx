import { useI18n } from '../../i18n/context'
import { chronotype, type DayArc } from '../../lib/dayClock'
import './DayClock.css'

interface DayClockProps {
  arcs: DayArc[]
}

const SIZE = 240
const C = SIZE / 2
const R = 86
const MINUTES_PER_DAY = 1440

/** Point on the clock: midnight at the top, clockwise. */
function at(minute: number, r: number): [number, number] {
  const angle = (minute / MINUTES_PER_DAY) * 2 * Math.PI - Math.PI / 2
  return [C + r * Math.cos(angle), C + r * Math.sin(angle)]
}

function arcPath({ start, end }: DayArc): string {
  const [x1, y1] = at(start, R)
  const [x2, y2] = at(end, R)
  const large = end - start > MINUTES_PER_DAY / 2 ? 1 : 0
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

/**
 * A 24-hour clock of when you ride: every trip a thin arc from departure to arrival (local time
 * at the departure stop), overlapping arcs grow darker. In the middle, what kind of rider you are.
 */
export function DayClock({ arcs }: DayClockProps) {
  const { t } = useI18n()
  const type = chronotype(arcs)
  if (!type) return null
  return (
    <figure className="day-clock card">
      <svg className="day-clock__dial" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={t(`dayClock.caption.${type}`)}>
        <circle className="day-clock__track" cx={C} cy={C} r={R} />
        {Array.from({ length: 24 }, (_, h) => {
          const [x1, y1] = at(h * 60, R + 11)
          const [x2, y2] = at(h * 60, R + (h % 6 === 0 ? 17 : 14))
          return <line key={h} className="day-clock__tick" x1={x1} y1={y1} x2={x2} y2={y2} />
        })}
        {[0, 6, 12, 18].map((h) => {
          const [x, y] = at(h * 60, R + 28)
          return (
            <text key={h} className="day-clock__hour" x={x} y={y} textAnchor="middle" dominantBaseline="central">
              {h}
            </text>
          )
        })}
        {arcs.map((arc, i) => (
          <path key={i} className="day-clock__arc" d={arcPath(arc)} />
        ))}
      </svg>
      <figcaption className="day-clock__center">
        <span className="day-clock__type">{t(`dayClock.type.${type}`)}</span>
        <span className="day-clock__caption">{t(`dayClock.caption.${type}`)}</span>
      </figcaption>
    </figure>
  )
}
