import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { exportData, importData } from './backup'
import { db } from './db'
import { ensureMemberSince } from './memberSince'

const NOW = new Date('2026-12-08T10:00:00Z')

const trip = (createdAt: string, source: Trip['source'] = 'transitous'): Trip => ({
  mode: 'train',
  originId: 'a',
  destinationId: 'b',
  departure: '2026-03-14T08:00:00Z',
  legs: [{ mode: 'train', fromId: 'a', toId: 'b', departure: '2026-03-14T08:00:00Z' }],
  source,
  createdAt,
})

afterEach(async () => {
  db.close()
  await Dexie.delete('takt')
  await db.open()
})

describe('memberSince', () => {
  it('is the first start on a fresh install', async () => {
    expect(await ensureMemberSince(NOW)).toBe(NOW.toISOString())
    expect((await db.settings.get('memberSince'))?.value).toBe(NOW.toISOString())
  })

  it('uses the oldest saved trip on existing installs, ignoring demo trips', async () => {
    await db.trips.bulkAdd([trip('2026-05-02T09:00:00Z'), trip('2026-03-20T18:00:00Z'), trip('2025-01-01T00:00:00Z', 'demo')])
    expect(await ensureMemberSince(NOW)).toBe('2026-03-20T18:00:00.000Z')
  })

  it('never lies in the future', async () => {
    await db.trips.add(trip('2027-01-01T00:00:00Z'))
    expect(await ensureMemberSince(NOW)).toBe(NOW.toISOString())
  })

  it('is set once and then kept', async () => {
    await ensureMemberSince(new Date('2026-01-01T00:00:00Z'))
    await db.trips.add(trip('2025-06-01T00:00:00Z'))
    expect(await ensureMemberSince(NOW)).toBe('2026-01-01T00:00:00.000Z')
  })

  it('travels with export and import, the earlier date wins', async () => {
    await ensureMemberSince(new Date('2026-02-01T00:00:00Z'))
    const file = JSON.parse(await (await exportData()).blob.text())
    expect(file.memberSince).toBe('2026-02-01T00:00:00.000Z')

    await db.settings.put({ key: 'memberSince', value: '2026-11-01T00:00:00.000Z' })
    await importData(JSON.stringify(file))
    expect((await db.settings.get('memberSince'))?.value).toBe('2026-02-01T00:00:00.000Z')

    await importData(JSON.stringify({ ...file, memberSince: '2026-12-01T00:00:00.000Z' }))
    expect((await db.settings.get('memberSince'))?.value).toBe('2026-02-01T00:00:00.000Z')
  })
})
