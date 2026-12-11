import { describe, expect, it } from 'vitest'
import type { StopCandidate } from '../providers/types'
import { guessMode } from './guessMode'

const stop = (kind: StopCandidate['kind'], modes?: StopCandidate['modes']): StopCandidate => ({ id: 'x', name: 'x', lat: 0, lon: 0, kind, sources: [], relevance: 1, modes })

describe('guessing the mode', () => {
  it('takes a mode both stops share, the likelier first', () => {
    expect(guessMode(stop('major', ['train', 'bus']), stop('stop', ['bus']))).toBe('bus')
    expect(guessMode(stop('major', ['train', 'bus']), stop('station', ['train', 'bus']))).toBe('train')
    expect(guessMode(stop('station', ['metro', 'tram']), stop('station', ['metro']))).toBe('metro')
  })

  it('falls back on the kind of stop', () => {
    expect(guessMode(stop('stop'), stop('stop'))).toBe('bus')
    expect(guessMode(stop('stop'), stop('station'))).toBe('train')
    expect(guessMode(stop('stop', ['tram']), stop('stop', ['bus']))).toBe('bus')
  })
})
