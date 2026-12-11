import type { StopCandidate } from '../providers/types'
import type { TransportMode } from '../types/transit'

/** When both stops share several modes, the likelier ride first. */
const ORDER: TransportMode[] = ['train', 'metro', 'tram', 'bus', 'ferry', 'cable-car']

/**
 * The likely mode of a trip between two stops: a mode both serve (train before metro before
 * tram before bus…). Unknown modes: two plain stops are a bus ride, anything with a station a train.
 */
export function guessMode(from: StopCandidate, to: StopCandidate): TransportMode {
  if (from.modes?.length && to.modes?.length) {
    const shared = ORDER.find((m) => from.modes!.includes(m) && to.modes!.includes(m))
    if (shared) return shared
  }
  return from.kind === 'stop' && to.kind === 'stop' ? 'bus' : 'train'
}
