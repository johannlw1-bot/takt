import { describe, expect, it } from 'vitest'
import type { StopCandidate, StopSearchProvider } from '../types'
import { isDuplicate, mergeStops, rankStops } from './merge'
import { nameWithCityMatch, normalizeName, similarNames, textMatch } from './normalize'
import { searchStops } from './searchStops'

const stop = (over: Partial<StopCandidate> & Pick<StopCandidate, 'id' | 'name' | 'lat' | 'lon'>): StopCandidate => ({
  kind: 'stop',
  sources: ['transitous'],
  relevance: 1,
  ...over,
})

describe('normalizeName', () => {
  it('ignores case, accents, umlauts, ß, hyphens and spells out abbreviations', () => {
    expect(normalizeName('Budapest-Keleti')).toBe('budapest keleti')
    expect(normalizeName('Cais do Sodré')).toBe('cais do sodre')
    expect(normalizeName('Wien Hbf')).toBe('wien hauptbahnhof')
    expect(normalizeName('Döbriach')).toBe('dobriach')
    expect(normalizeName('Gießen')).toBe('giessen')
    expect(normalizeName('St. Pölten Hbf')).toBe('sankt polten hauptbahnhof')
  })

  it('matches local and English names through the identifying word', () => {
    expect(similarNames('Keleti pályaudvar', 'Budapest-Keleti')).toBe(true)
    expect(similarNames('Washington Union Station', 'Union Station')).toBe(true)
    expect(similarNames('Wien Hauptbahnhof', 'Wien Westbahnhof')).toBe(true) // same city word; distance decides
    expect(similarNames('Hauptbahnhof', 'Westbahnhof')).toBe(false)
  })

  it('scores how well a name matches the query', () => {
    expect(textMatch('wien hbf', 'Wien Hauptbahnhof')).toBe(1)
    expect(textMatch('Kyoto', 'Kyoto Station')).toBe(0.9)
    expect(textMatch('Tokyo Station', 'TOKYO')).toBe(0.9)
    expect(textMatch('Cape Town Station', 'Cape Town')).toBe(0.9)
    expect(textMatch('Tokyo Station', 'Tokyo Disneyland Station')).toBe(0.6)
    expect(textMatch('Wien Ka', 'Wien Karlsplatz')).toBe(0.8)
    expect(textMatch('keleti budapest', 'Budapest-Keleti')).toBe(0.6)
    expect(textMatch('xyz', 'Budapest-Keleti')).toBe(0.3)
  })

  it('accepts the city typed after or before a generic stop name', () => {
    expect(nameWithCityMatch('Estación Central Lima', 'Estación Central', 'Cercado de Lima')).toBe(0.95)
    expect(nameWithCityMatch('Lima Estacion Central', 'Estación Central', 'Cercado de Lima')).toBe(0.95)
    expect(nameWithCityMatch('Estación Central Lima', 'Lima', 'Mailand')).toBe(0)
    expect(nameWithCityMatch('Cape Town Station', 'Maitland Station', 'Cape Town')).toBe(0)
    expect(nameWithCityMatch('Wien', 'Wien Mitte', 'Wien')).toBe(0)
  })
})

describe('mergeStops', () => {
  const keletiT = stop({ id: 'T:keleti', transitousId: 'T:keleti', name: 'Budapest-Keleti', lat: 47.5004, lon: 19.084, tz: 'Europe/Budapest', kind: 'major', country: 'HU' })
  const keletiO = stop({ id: 'osm:N1', name: 'Keleti pályaudvar', lat: 47.4997, lon: 19.0824, city: 'Budapest', country: 'HU', kind: 'station', sources: ['osm'], relevance: 0.9 })
  const nyugati = stop({ id: 'osm:N2', name: 'Nyugati pályaudvar', lat: 47.5103, lon: 19.0566, sources: ['osm'], kind: 'station' })

  it('removes duplicates by name and distance < 300 m, keeping the timetable id', () => {
    expect(isDuplicate(keletiT, keletiO)).toBe(true)
    expect(isDuplicate(keletiT, nyugati)).toBe(false)
    // One station under different scripts: "TOKYO" (alt "Tōkyō") and "東京" (alt "Tokyo"), 120 m apart.
    const tokyoT = stop({ id: 'T:tokyo', name: 'TOKYO', altNames: ['Tōkyō'], lat: 35.68096, lon: 139.76799 })
    const tokyoO = stop({ id: 'osm:N3', name: '東京', altNames: ['Tokyo'], lat: 35.68125, lon: 139.76671, sources: ['osm'] })
    expect(isDuplicate(tokyoT, tokyoO)).toBe(true)
    const merged = mergeStops([[keletiT], [keletiO, nyugati]])
    expect(merged).toHaveLength(2)
    expect(merged[0]).toMatchObject({ id: 'T:keleti', transitousId: 'T:keleti', name: 'Budapest-Keleti', city: 'Budapest', kind: 'major', tz: 'Europe/Budapest' })
    expect(merged[0].sources.sort()).toEqual(['osm', 'transitous'])
  })

  it('a coach stop beside the station merges into the station, not the other way round', () => {
    // Transitous lists the FlixBus stop first ("Spittal an der Drau (station Millstättersee)").
    const coach = stop({ id: 'flix', transitousId: 'flix', name: 'Spittal-Millstättersee', lat: 46.7955, lon: 13.4886, kind: 'station', modes: ['bus'] })
    const rail = stop({ id: 'oebb', transitousId: 'oebb', name: 'Spittal-Millstätter See', lat: 46.7958, lon: 13.4879, kind: 'major', modes: ['train', 'bus'], relevance: 0.8 })
    const [merged] = mergeStops([[coach, rail]])
    expect(merged).toMatchObject({ id: 'oebb', transitousId: 'oebb', lat: 46.7958, lon: 13.4879 })
  })

  it('keeps same-named stops apart when they are far from each other', () => {
    const a = stop({ id: 'a', name: 'Hauptbahnhof', lat: 48.185, lon: 16.376 })
    const b = stop({ id: 'b', name: 'Hauptbahnhof', lat: 48.14, lon: 11.558 })
    expect(mergeStops([[a], [b]])).toHaveLength(2)
  })

  it('treats the same spot as one stop even with different names, and shows the typed one', () => {
    const thai = stop({ id: 'T:siam', transitousId: 'T:siam', name: 'สยาม', lat: 13.7456, lon: 100.5341, kind: 'station' })
    const latin = stop({ id: 'osm:N3', name: 'Siam', lat: 13.7458, lon: 100.5342, sources: ['osm'], relevance: 0.6, kind: 'station' })
    const busStop = stop({ id: 'osm:N4', name: 'SIAM', lat: 28.07, lon: -16.73, sources: ['osm'] })
    const merged = mergeStops([[thai], [latin, busStop]])
    expect(merged).toHaveLength(2)
    const ranked = rankStops(merged, 'Siam')
    expect(ranked[0]).toMatchObject({ id: 'T:siam', name: 'Siam', altNames: ['สยาม'] })
  })

  it('merges the exact same name up to 1 km apart (big stations)', () => {
    const a = stop({ id: 'a', name: 'Wien Hauptbahnhof', lat: 48.185, lon: 16.376 })
    const b = stop({ id: 'osm:N5', name: 'Wien Hauptbahnhof', lat: 48.1875, lon: 16.3795, sources: ['osm'] })
    expect(mergeStops([[a], [b]])).toHaveLength(1)
  })
})

describe('rankStops', () => {
  it('puts the better text match first, then big stations before small stops', () => {
    const stopX = stop({ id: '1', name: 'Wien Hauptbahnhof Ost', lat: 48.18, lon: 16.38, kind: 'stop', relevance: 1 })
    const main = stop({ id: '2', name: 'Wien Hauptbahnhof', lat: 48.185, lon: 16.376, kind: 'major', relevance: 0.8 })
    expect(rankStops([stopX, main], 'Wien Hbf').map((s) => s.id)).toEqual(['2', '1'])
  })

  it('drops weak fuzzy hits when good matches exist, but keeps them for typos', () => {
    const good = stop({ id: 'g', name: 'Cais do Sodré', lat: 38.7, lon: -9.14, kind: 'station' })
    const weak = stop({ id: 'w', name: 'Caicedo Yuso', lat: 42.8, lon: -2.9, sources: ['osm'] })
    expect(rankStops([good, weak], 'Cais do Sodre').map((s) => s.id)).toEqual(['g'])
    expect(rankStops([good, weak], 'Cias do Sodre')).toHaveLength(2)
  })

  it('prefers the station near the user when everything else is equal', () => {
    const far = stop({ id: 'far', name: 'Hauptbahnhof', lat: 48.14, lon: 11.558, kind: 'major' })
    const near = stop({ id: 'near', name: 'Hauptbahnhof', lat: 48.185, lon: 16.376, kind: 'major' })
    expect(rankStops([far, near], 'Hauptbahnhof', { lat: 48.2, lon: 16.37 })[0].id).toBe('near')
    expect(rankStops([far, near], 'Hauptbahnhof')[0].id).toBe('far') // no position: source order stays
  })
})

describe('searchStops', () => {
  const provider = (source: 'transitous' | 'osm', result: StopCandidate[] | Error): StopSearchProvider => ({
    source,
    search: async () => {
      if (result instanceof Error) throw result
      return result
    },
  })
  const a = stop({ id: 'a', name: 'Cais do Sodré', lat: 38.7057, lon: -9.1446, kind: 'station' })

  it('still answers when one source fails', async () => {
    const r = await searchStops('cais', { language: 'de' }, undefined, [provider('transitous', new Error('down')), provider('osm', [a])])
    expect(r.stops.map((s) => s.id)).toEqual(['a'])
    expect(r.failed).toEqual(['transitous'])
  })

  it('skips a source that is too slow', async () => {
    const slow: StopSearchProvider = { source: 'osm', search: () => new Promise(() => {}) }
    const r = await searchStops('cais', { language: 'de' }, undefined, [provider('transitous', [a]), slow], 20)
    expect(r.stops.map((s) => s.id)).toEqual(['a'])
    expect(r.failed).toEqual(['osm'])
  })

  it('fails only when every source fails', async () => {
    await expect(searchStops('cais', { language: 'de' }, undefined, [provider('transitous', new Error('x')), provider('osm', new Error('y'))])).rejects.toThrow('x')
  })
})
