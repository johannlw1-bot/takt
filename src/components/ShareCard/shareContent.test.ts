import { describe, expect, it } from 'vitest'
import { shareText } from './shareContent'

describe('shareText', () => {
  it('puts route, lines and time, and the figures on three lines', () => {
    const text = shareText({
      track: [],
      dashed: false,
      from: 'Villach',
      to: 'Wien',
      lines: [{ mode: 'train', label: 'RJX 638' }],
      when: 'Di., 15. Dez. 2026 · 07:13 – 10:47',
      stats: [
        { label: 'Strecke', value: '375 km' },
        { label: 'Dauer', value: '–' },
        { label: 'CO₂ gespart', value: '52 kg' },
      ],
      brand: 'Transitly',
      attribution: '',
    })
    expect(text).toBe('Villach → Wien\nRJX 638 · Di., 15. Dez. 2026 · 07:13 – 10:47\n375 km · 52 kg CO₂ gespart')
  })
})
