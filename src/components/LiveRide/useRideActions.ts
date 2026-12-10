import { saveTrip } from '../../db/db'
import { checkInTrip } from '../../lib/checkIn'
import { alightNow, type ActiveRide } from '../../lib/liveRide'
import { keepData } from '../../lib/persist'
import { useSettings } from '../../settings/context'
import { useDuplicateGuard } from '../DuplicateGuard/useDuplicateGuard'

/** What you can do with the live ride: choose where to get off, get off (= save), drop it. */
export function useRideActions(ride: ActiveRide | null, onSaved: (tripId: number) => void) {
  const { updateSettings } = useSettings()
  const { guard, dialog } = useDuplicateGuard()

  const choose = (alight: number) => ride && updateSettings({ activeRide: { ...ride, alight } })
  const discard = () => updateSettings({ activeRide: null })

  /** Get off now (where the train is by the timetable, or at the chosen stop once there). */
  const getOff = (now: Date) => {
    if (!ride) return
    const { trip, stations } = checkInTrip(ride.course, ride.board, alightNow(ride, now), [ride.stop])
    void guard(trip, stations, async () => {
      const id = await saveTrip(trip, stations)
      updateSettings({ activeRide: null })
      void keepData()
      onSaved(id)
    })
  }

  return { choose, discard, getOff, dialog }
}
