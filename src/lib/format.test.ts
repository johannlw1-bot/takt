import { describe, expect, it } from 'vitest'
import { formatMinutes, lineLabel, localDateTimeShort, shortStationName, monthYear, dayMonthYear } from './format'

const units = { hours: 'h', minutes: 'min' }

describe('shortStationName', () => {
  it('drops generic stop words and the second part of double names', () => {
    expect(shortStationName('Döbriach Ort')).toBe('Döbriach')
    expect(shortStationName('Spittal-Millstättersee Bahnhof')).toBe('Spittal')
    expect(shortStationName('Wien Hbf')).toBe('Wien')
    expect(shortStationName('Graz Hauptbahnhof')).toBe('Graz')
  })

  it('keeps names without a generic part', () => {
    expect(shortStationName('Karlsplatz')).toBe('Karlsplatz')
    expect(shortStationName('Schwarzach-St.Veit')).toBe('Schwarzach-St.Veit')
    expect(shortStationName('Bahnhof')).toBe('Bahnhof')
  })
})

describe('formatMinutes', () => {
  it('formats minutes and hours', () => {
    expect(formatMinutes(29, units)).toBe('29 min')
    expect(formatMinutes(225, units)).toBe('3 h 45 min')
    expect(formatMinutes(120, units)).toBe('2 h')
  })
})

describe('localDateTimeShort', () => {
  it('shows date and time in the station time zone', () => {
    expect(localDateTimeShort('2026-12-08T06:12:00Z', 'de', 'Europe/Vienna')).toBe('8. Dez., 07:12')
  })
})

describe('lineLabel', () => {
  it('prefixes plain numbers with the mode', () => {
    expect(lineLabel('5110', 'Bus')).toBe('Bus 5110')
    expect(lineLabel('RJX 662', 'Zug')).toBe('RJX 662')
    expect(lineLabel('U1', 'U-Bahn')).toBe('U1')
  })
})

describe('month and day labels', () => {
  it('formats "member since" and "since" dates per language', () => {
    expect(monthYear('2026-12-08T10:00:00Z', 'de')).toBe('Dezember 2026')
    expect(monthYear('2026-12-08T10:00:00Z', 'en')).toBe('December 2026')
    expect(dayMonthYear('2026-03-14T07:00:00Z', 'de', 'Europe/Vienna')).toBe('14. März 2026')
    expect(dayMonthYear('2026-03-14T07:00:00Z', 'en', 'Europe/Vienna')).toBe('March 14, 2026')
  })
})
