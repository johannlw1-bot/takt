import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { describe, it } from 'vitest'
import { COVERAGE_CASES, runCoverageCase, type CoverageRow } from './coverageMatrix'

/**
 * The coverage matrix (coverageMatrix.ts) against the real services: `npm run test:live`.
 * Records every response as a fixture, replayed offline by coverage.node.test.ts, and writes the findings
 * to coverage-live.json (git-ignored) and the fixture folder.
 * Polite on purpose: one request after the other, at most ~1 per second, generic User-Agent,
 * nothing personal sent.
 */
const FIXTURE_DIR = 'src/providers/__fixtures__/coverage'

const realFetch = globalThis.fetch
const recorded: Record<string, { status: number; body: string }> = {}
let lastRequest = 0
globalThis.fetch = async (input, init) => {
  const wait = lastRequest + 1100 - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastRequest = Date.now()
  const res = await realFetch(input, { ...init, headers: { ...init?.headers, 'User-Agent': 'Transitly (coverage test)' } })
  const body = await res.text()
  recorded[String(input)] = { status: res.status, body }
  return new Response(body, { status: res.status, headers: res.headers })
}

const findings: CoverageRow[] = []

describe('coverage (live)', () => {
  for (const c of COVERAGE_CASES) {
    it(c.name, async () => {
      findings.push(await runCoverageCase(c))
    })
  }

  it('writes the findings and fixtures', () => {
    writeFileSync('coverage-live.json', JSON.stringify(findings, null, 2))
    mkdirSync(FIXTURE_DIR, { recursive: true })
    writeFileSync(`${FIXTURE_DIR}/responses.json.gz`, gzipSync(JSON.stringify(recorded)))
    writeFileSync(`${FIXTURE_DIR}/findings.json`, JSON.stringify(findings, null, 2) + '\n')
  })
})
