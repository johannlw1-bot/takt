import { useState } from 'react'
import { db } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { findDuplicate } from '../../lib/duplicates'
import { localDateTimeShort, shortStationName } from '../../lib/format'
import type { Station, Trip } from '../../types/transit'
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog'

/**
 * Before saving: is this trip already there? Then ask "save anyway?" instead of saving twice.
 * `guard` returns true when it saved right away, false when it is asking (or was cancelled).
 */
export function useDuplicateGuard() {
  const { t, locale } = useI18n()
  const [pending, setPending] = useState<{ text: string; save: () => void } | null>(null)

  const guard = async (trip: Trip, stations: Station[], save: () => void): Promise<boolean> => {
    const known = new Map((await db.stations.toArray()).map((s) => [s.id, s]))
    for (const s of stations) known.set(s.id, s)
    const existing = findDuplicate(trip, await db.trips.toArray(), known)
    if (!existing) {
      save()
      return true
    }
    const name = (id: string) => shortStationName(known.get(id)?.name ?? '?')
    const text = t('duplicate.body')
      .replace('{route}', `${name(existing.originId)} → ${name(existing.destinationId)}`)
      .replace('{time}', localDateTimeShort(existing.departure, locale, known.get(existing.originId)?.tz))
    setPending({ text, save })
    return false
  }

  const dialog = (
    <ConfirmDialog
      open={pending != null}
      title={t('duplicate.title')}
      body={pending?.text ?? ''}
      confirmLabel={t('duplicate.save')}
      cancelLabel={t('duplicate.cancel')}
      tone="primary"
      onConfirm={() => {
        pending?.save()
        setPending(null)
      }}
      onCancel={() => setPending(null)}
    />
  )
  return { guard, dialog }
}
