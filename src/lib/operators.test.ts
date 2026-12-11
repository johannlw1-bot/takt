import { describe, expect, it } from 'vitest'
import { operatorName } from './operators'

describe('operator names', () => {
  it('uses the name people know', () => {
    expect(operatorName('OEBB Personenverkehr AG Kundenservice')).toBe('ÖBB')
    expect(operatorName('Wiener Linien GmbH & Co KG')).toBe('Wiener Linien')
    expect(operatorName('DB Fernverkehr AG')).toBe('DB')
  })

  it('drops legal forms of unknown operators, never everything', () => {
    expect(operatorName('Kärntner Linien GmbH')).toBe('Kärntner Linien')
    expect(operatorName('Arriva Italia S.p.A.')).toBe('Arriva Italia')
    expect(operatorName('Ferrovie Nord Milano')).toBe('Ferrovie Nord Milano')
    expect(operatorName('AG')).toBe('AG')
  })
})
