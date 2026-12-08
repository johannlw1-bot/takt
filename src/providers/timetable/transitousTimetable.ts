import { placeParam, planTrip } from '../../api/transitous'
import { HttpError } from '../http'
import type { TimetableProvider } from '../types'
import { parseWindowError } from './timeLogic'

/**
 * Transitous (MOTIS): worldwide open timetables. Respects the asked date and time exactly, also
 * in the past, as far as the loaded timetables reach; outside that window it says so.
 */
export const transitousTimetable: TimetableProvider = {
  id: 'transitous',
  async plan(q, signal) {
    try {
      const plan = await planTrip(
        {
          fromId: placeParam(q.from),
          toId: placeParam(q.to),
          time: q.time,
          arriveBy: q.arriveBy,
          pageCursor: q.pageCursor,
          maxTransfers: q.maxTransfers,
          searchWindow: q.searchWindow,
        },
        signal,
      )
      return { kind: 'ok', itineraries: plan.itineraries, earlier: plan.previousPageCursor, later: plan.nextPageCursor }
    } catch (err) {
      if (err instanceof HttpError && err.status === 400) {
        const window = parseWindowError(err.body)
        if (window !== null) return { kind: 'outside-window', window }
      }
      throw err
    }
  },
}

export const TIMETABLE_PROVIDERS: TimetableProvider[] = [transitousTimetable]
