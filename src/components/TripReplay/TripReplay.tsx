import type { Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { formatDistance, localTime } from '../../lib/format'
import { easeInOut, prepareTrack, replayAt } from '../../lib/replay'
import { tripPoints } from '../../lib/tripGeometry'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import { Icon } from '../Icon/Icon'
import { reducedMotion } from '../TripMap/camera'
import { clearReplay, drawReplay } from './replayLayers'
import './TripReplay.css'

/** How long a replay takes, whatever the trip's length. */
const DURATION_MS = 8000

interface TripReplayProps {
  map: MapLibreMap | null
  trip: Trip
  stations: Map<string, Station>
}

/**
 * Lab: replay a trip. A dot rides the real route in a few seconds (slow start, slow stop), the
 * ridden part drawn over the faded trip, a small clock and km counter running along. The camera
 * stays where it is. Hidden with reduced motion.
 */
export function TripReplay({ map, trip, stations }: TripReplayProps) {
  const { t, locale } = useI18n()
  const { settings, theme } = useSettings()
  const track = useMemo(() => prepareTrack(tripPoints(trip, stations)), [trip, stations])
  const [progress, setProgress] = useState<number | null>(null)
  const frame = useRef(0)
  const tz = stations.get(trip.originId)?.tz

  const stop = () => {
    cancelAnimationFrame(frame.current)
    if (map) clearReplay(map)
    setProgress(null)
  }

  const play = () => {
    if (!map || track.points.length < 2) return
    const started = performance.now()
    const tick = (now: number) => {
      const fraction = easeInOut(Math.min((now - started) / DURATION_MS, 1))
      const { dot, drawn } = replayAt(track, fraction)
      drawReplay(map, theme, drawn, dot)
      setProgress(fraction)
      if (fraction < 1) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  // Leaving the trip (or switching to another) ends the replay.
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      if (map) clearReplay(map)
    },
    [map, trip],
  )

  if (!map || track.points.length < 2 || reducedMotion()) return null
  const playing = progress !== null
  const departure = Date.parse(trip.departure)
  const arrival = trip.arrival ? Date.parse(trip.arrival) : NaN
  const clock = playing && Number.isFinite(arrival) ? localTime(new Date(departure + (arrival - departure) * progress).toISOString(), tz) : null

  return (
    <>
      <button
        type="button"
        className="icon-btn trip-replay__button"
        onClick={playing ? stop : play}
        aria-label={t(playing ? 'replay.stop' : 'replay.play')}
        title={t(playing ? 'replay.stop' : 'replay.play')}
      >
        <Icon name={playing ? 'stop' : 'play'} />
      </button>
      {playing && (
        <p className="trip-replay__clock" aria-live="off">
          {clock && <span>{clock}</span>}
          <span>{formatDistance(track.totalKm * progress, settings.units, locale)}</span>
        </p>
      )}
    </>
  )
}
