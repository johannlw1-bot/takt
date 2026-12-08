import type { Station, Trip } from '../../types/transit'
import { TripRow } from '../TripRow/TripRow'
import './TripList.css'

interface TripListProps {
  trips: Trip[]
  stations: Map<string, Station>
  onSelect: (tripId: number) => void
}

/** Trip rows in one card, separated by hairlines. */
export function TripList({ trips, stations, onSelect }: TripListProps) {
  return (
    <ul className="trip-list card">
      {trips.map((trip) => {
        const origin = stations.get(trip.originId)
        const destination = stations.get(trip.destinationId)
        if (!origin || !destination || trip.id == null) return null
        const id = trip.id
        return (
          <li key={id}>
            <TripRow trip={trip} origin={origin} destination={destination} onSelect={() => onSelect(id)} />
          </li>
        )
      })}
    </ul>
  )
}
