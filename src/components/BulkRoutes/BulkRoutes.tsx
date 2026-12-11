import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db, updateTrip } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { enrichTrip } from '../../lib/enrich'
import { enrichAll, missingRoute, type EnrichAllResult } from '../../lib/enrichAll'
import { resolveTripShapes } from '../../providers/shapes/resolveShape'

type Phase = { kind: 'idle' } | { kind: 'running'; done: number; total: number } | { kind: 'done'; result: EnrichAllResult }

/** "12 trips without a route": complete them all, one a second, with progress and a stop button. */
export function BulkRoutes() {
  const { t } = useI18n()
  const trips = useLiveQuery(() => db.trips.toArray(), [])
  const stations = useLiveQuery(() => db.stations.toArray(), [])
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])

  const missing = (trips ?? []).filter(missingRoute)
  if (phase.kind === 'idle' && missing.length === 0) return null

  const run = async () => {
    const ctrl = new AbortController()
    controller.current = ctrl
    const index = new Map((stations ?? []).map((s) => [s.id, s]))
    setPhase({ kind: 'running', done: 0, total: missing.length })
    const result = await enrichAll(
      missing,
      {
        enrich: (trip, signal) => enrichTrip(trip, index, signal),
        shape: (trip, signal) => resolveTripShapes(trip, index, signal),
        update: (id, trip) => updateTrip(id, trip, []),
        wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      },
      (done, total) => setPhase({ kind: 'running', done, total }),
      ctrl.signal,
    )
    setPhase({ kind: 'done', result })
  }

  return (
    <>
      {phase.kind === 'idle' && (
        <>
          <p className="settings__hint">{t(missing.length === 1 ? 'bulk.missing.one' : 'bulk.missing.other').replace('{count}', String(missing.length))}</p>
          <button type="button" className="btn btn--ghost" onClick={() => void run()}>{t('bulk.start')}</button>
        </>
      )}
      {phase.kind === 'running' && (
        <>
          <p className="settings__hint" role="status">{t('bulk.progress').replace('{done}', String(phase.done)).replace('{total}', String(phase.total))}</p>
          <button type="button" className="btn btn--ghost" onClick={() => controller.current?.abort()}>{t('bulk.stop')}</button>
        </>
      )}
      {phase.kind === 'done' && (
        <p className="settings__hint" role="status">
          {t(phase.result.offline ? 'bulk.offline' : phase.result.unchanged === 0 ? 'bulk.doneAll' : 'bulk.done').replace('{improved}', String(phase.result.improved)).replace('{unchanged}', String(phase.result.unchanged))}
        </p>
      )}
    </>
  )
}
