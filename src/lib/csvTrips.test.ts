import { describe, expect, it } from 'vitest'
import { parseCsv } from './csv'
import { readCsvTrips } from './csvTrips'

describe('csv', () => {
  it('reads quotes, escapes, line breaks and semicolons', () => {
    expect(parseCsv('a;b\n"x;1";"say ""hi""\nthere"\n\n')).toEqual([
      ['a', 'b'],
      ['x;1', 'say "hi"\nthere'],
    ])
    expect(parseCsv('﻿a,b\r\n1,2')).toEqual([['a', 'b'], ['1', '2']])
  })
})

describe('trips from csv', () => {
  it('finds columns by German or English names, with dates in many shapes', () => {
    const { trips, skipped, unknownFormat } = readCsvTrips(
      [
        'Datum;Von;Nach;Abfahrt;Ankunft;Verkehrsmittel;Linie;Notiz',
        '02.03.2026;Villach Hbf;Wien Hbf;07:33;11:07;Zug;RJX 638;Nebel',
        '3.3.26;Döbriach;Spittal;7:12;;Bus;5110;',
        ';Graz;Wien;;;;;',
      ].join('\n'),
    )
    expect(unknownFormat).toBe(false)
    expect(trips[0]).toMatchObject({ line: 2, from: 'Villach Hbf', to: 'Wien Hbf', date: '2026-03-02', departureTime: '07:33', arrivalTime: '11:07', mode: 'train', lineName: 'RJX 638', note: 'Nebel' })
    expect(trips[1]).toMatchObject({ date: '2026-03-03', departureTime: '07:12', mode: 'bus', arrivalTime: undefined })
    expect(skipped).toEqual([{ line: 4, reason: 'missing' }])
  })

  it('takes the date from a departure timestamp', () => {
    const { trips } = readCsvTrips('origin,destination,departure,arrival,category\nWien Hbf,Linz Hbf,2026-05-01T08:15:00+02:00,2026-05-01T09:30:00+02:00,U-Bahn')
    expect(trips[0]).toMatchObject({ date: '2026-05-01', departureTime: '08:15', arrivalTime: '09:30', mode: 'metro' })
  })

  it('says when it does not know the format', () => {
    expect(readCsvTrips('name,price\nx,1').unknownFormat).toBe(true)
  })
})
