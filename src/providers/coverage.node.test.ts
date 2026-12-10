import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { COVERAGE_CASES, runCoverageCase, type CoverageRow } from './coverageMatrix'

/**
 * The coverage matrix, offline: every response recorded by coverage.live.ts is served again, so
 * stop search, timetable and route shapes run through the real code without touching the network.
 * When the code changes how it asks (a new URL), the replay fails like an offline device would.
 * After an intended change in the results: `UPDATE_COVERAGE=1 npx vitest run coverage` rewrites
 * findings.json from the recordings (no network).
 */
const DIR = 'src/providers/__fixtures__/coverage'
const responses: Record<string, { status: number; body: string }> = JSON.parse(gunzipSync(readFileSync(`${DIR}/responses.json.gz`)).toString())
const expected: CoverageRow[] = JSON.parse(readFileSync(`${DIR}/findings.json`, 'utf8'))

const realFetch = globalThis.fetch
beforeAll(() => {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const hit = responses[String(input)]
    if (!hit) throw new TypeError(`not recorded: ${String(input)}`)
    return new Response(hit.body, { status: hit.status })
  }) as typeof fetch
})
const UPDATE = !!process.env.UPDATE_COVERAGE
const rows: CoverageRow[] = []
afterAll(() => {
  globalThis.fetch = realFetch
  if (UPDATE) writeFileSync(`${DIR}/findings.json`, JSON.stringify(rows, null, 2) + '\n')
})

describe('coverage matrix (recorded responses)', () => {
  for (const c of COVERAGE_CASES) {
    it(c.name, async () => {
      const row = await runCoverageCase(c)
      rows.push(row)
      expect(row.fromOk, `wrong stop for "${c.from}": ${row.search.from[0]}`).toBe(true)
      expect(row.toOk, `wrong stop for "${c.to}": ${row.search.to[0]}`).toBe(true)
      if (!UPDATE) expect(row).toEqual(expected.find((e) => e.case === c.name))
    })
  }
})
