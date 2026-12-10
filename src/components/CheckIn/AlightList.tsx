import type { MotisPlace } from '../../api/transitous'
import { localTime } from '../../lib/format'

interface AlightListProps {
  stops: MotisPlace[]
  /** Index where you got on: only the stops after it are listed. */
  board: number
  /** The stop chosen so far, marked. */
  chosen?: number
  tz?: string
  busy?: boolean
  onPick: (index: number) => void
}

/** Where do you get off? The stops after yours, with their arrival times. */
export function AlightList({ stops, board, chosen, tz, busy, onPick }: AlightListProps) {
  return (
    <ul className="check-in__list">
      {stops.map((stop, i) =>
        i <= board ? null : (
          <li key={`${stop.stopId ?? stop.name}-${i}`}>
            <button
              type="button"
              className={`check-in__row${i === chosen ? ' check-in__row--chosen' : ''}`}
              aria-pressed={i === chosen}
              onClick={() => onPick(i)}
              disabled={busy}
            >
              <span className="check-in__time">{stop.arrival ? localTime(stop.arrival, stop.tz ?? tz) : ''}</span>
              <span className="check-in__main">{stop.name}</span>
            </button>
          </li>
        ),
      )}
    </ul>
  )
}
