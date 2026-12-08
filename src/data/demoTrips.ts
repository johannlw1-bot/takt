import type { Station, Trip } from '../types/transit'

/** Demo stations. Codes are short board-style identifiers (Amtrak codes where they exist). */
export const demoStations: Station[] = [
  { id: 'wien-hbf', name: 'Wien Hbf', code: 'WIE', lat: 48.1852, lon: 16.3781 },
  { id: 'villach-hbf', name: 'Villach Hbf', code: 'VIL', lat: 46.6192, lon: 13.8476 },
  { id: 'lisboa-sta', name: 'Lisboa Santa Apolónia', code: 'LSA', lat: 38.7139, lon: -9.1225 },
  { id: 'porto-cpa', name: 'Porto Campanhã', code: 'PCA', lat: 41.1488, lon: -8.5855 },
  { id: 'tokyo', name: 'Tokyo', code: 'TYO', lat: 35.6812, lon: 139.7671 },
  { id: 'kyoto', name: 'Kyoto', code: 'KYO', lat: 34.9858, lon: 135.7588 },
  { id: 'nyp', name: 'New York Penn Station', code: 'NYP', lat: 40.7506, lon: -73.9935 },
  { id: 'was', name: 'Washington Union Station', code: 'WAS', lat: 38.8973, lon: -77.0063 },
]

/** Demo trips. Times are local station time with UTC offset. */
export const demoTrips: Trip[] = [
  {
    id: 1,
    mode: 'regional',
    line: 'REX',
    originId: 'wien-hbf',
    destinationId: 'villach-hbf',
    departure: '2026-03-14T07:25:00+01:00',
    arrival: '2026-03-14T11:42:00+01:00',
    distanceKm: 362,
    createdAt: '2026-03-14T12:00:00+01:00',
  },
  {
    id: 2,
    mode: 'long-distance',
    line: 'AP 131',
    originId: 'lisboa-sta',
    destinationId: 'porto-cpa',
    departure: '2026-05-22T09:00:00+01:00',
    arrival: '2026-05-22T11:49:00+01:00',
    distanceKm: 337,
    createdAt: '2026-05-22T12:00:00+01:00',
  },
  {
    id: 3,
    mode: 'long-distance',
    line: 'Nozomi 21',
    originId: 'tokyo',
    destinationId: 'kyoto',
    departure: '2026-09-03T09:00:00+09:00',
    arrival: '2026-09-03T11:15:00+09:00',
    distanceKm: 514,
    createdAt: '2026-09-03T12:00:00+09:00',
  },
  {
    id: 4,
    mode: 'long-distance',
    line: 'Acela 2121',
    originId: 'nyp',
    destinationId: 'was',
    departure: '2026-11-18T08:00:00-05:00',
    arrival: '2026-11-18T10:52:00-05:00',
    distanceKm: 362,
    createdAt: '2026-11-18T11:00:00-05:00',
  },
]
