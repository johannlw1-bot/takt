import { useEffect, useRef } from 'react'
import { useI18n } from '../../i18n/context'
import { dayMonthYear } from '../../lib/format'
import { Icon } from '../Icon/Icon'
import { useCsvImport } from './useCsvImport'
import '../AddTrip/AddTripPanel.css'
import './CsvImport.css'

const PREVIEW_ROWS = 5

/** Import trips from a spreadsheet (CSV): pick, check the preview, import. Its own top-layer dialog. */
export function CsvImport({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const { phase, read, run, cancel, reset } = useCsvImport()

  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const close = () => {
    cancel()
    onClose()
  }

  return (
    <dialog ref={ref} className="csv-import add-trip" aria-labelledby="csv-title" onCancel={close}>
      <header className="add-trip__header">
        <span />
        <h2 id="csv-title" className="add-trip__title">{t('csv.title')}</h2>
        <button type="button" className="icon-btn add-trip__close" onClick={close} aria-label={t('add.close')} title={t('add.close')}>
          <Icon name="close" />
        </button>
      </header>
      <div className="add-trip__body">
        {phase.kind === 'pick' && (
          <div className="add-trip__empty">
            <p className="add-trip__empty-body">{t('csv.intro')}</p>
            <p className="csv-import__example">{t('csv.example')}</p>
            <button type="button" className="btn btn--primary" onClick={() => fileRef.current?.click()}>{t('csv.pick')}</button>
            <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => e.target.files?.[0] && void read(e.target.files[0])} />
          </div>
        )}
        {phase.kind === 'preview' && phase.read.unknownFormat && (
          <div className="add-trip__empty">
            <p className="add-trip__empty-title">{t('csv.unknownTitle')}</p>
            <p className="add-trip__empty-body">{t('csv.unknown')}</p>
            <button type="button" className="btn btn--secondary" onClick={reset}>{t('csv.again')}</button>
          </div>
        )}
        {phase.kind === 'preview' && !phase.read.unknownFormat && (
          <>
            <p className="add-trip__status">
              {t(phase.read.trips.length === 1 ? 'csv.found.one' : 'csv.found.other').replace('{count}', String(phase.read.trips.length))}
              {phase.read.skipped.length > 0 && ` ${t(phase.read.skipped.length === 1 ? 'csv.skippedRows.one' : 'csv.skippedRows.other').replace('{count}', String(phase.read.skipped.length))}`}
            </p>
            <ul className="csv-import__rows card">
              {phase.read.trips.slice(0, PREVIEW_ROWS).map((r) => (
                <li key={r.line}>
                  <span className="csv-import__route">{r.from} → {r.to}</span>
                  <span className="csv-import__meta">{[dayMonthYear(`${r.date}T12:00:00Z`, locale, 'UTC'), r.departureTime, t(`mode.${r.mode}`), r.lineName].filter(Boolean).join(' · ')}</span>
                </li>
              ))}
            </ul>
            {phase.read.trips.length > PREVIEW_ROWS && <p className="add-trip__status">{t('csv.more').replace('{count}', String(phase.read.trips.length - PREVIEW_ROWS))}</p>}
            <p className="csv-import__hint">{t('csv.hint')}</p>
            <div className="add-trip__footer">
              <button type="button" className="btn btn--primary" disabled={phase.read.trips.length === 0} onClick={() => void run(phase.read)}>
                {t(phase.read.trips.length === 1 ? 'csv.import.one' : 'csv.import.other').replace('{count}', String(phase.read.trips.length))}
              </button>
            </div>
          </>
        )}
        {phase.kind === 'running' && (
          <p className="add-trip__status" role="status">
            {t('csv.searching').replace('{done}', String(phase.done)).replace('{total}', String(phase.total))}
          </p>
        )}
        {phase.kind === 'done' && (
          <div className="add-trip__empty" role="status">
            <p className="add-trip__empty-title">{t(phase.result.imported === 1 ? 'csv.doneTitle.one' : 'csv.doneTitle.other').replace('{count}', String(phase.result.imported))}</p>
            {phase.result.duplicates > 0 && <p className="add-trip__empty-body">{t('csv.duplicates').replace('{count}', String(phase.result.duplicates))}</p>}
            {phase.result.unknown.length > 0 && <p className="add-trip__empty-body">{t('csv.unknownStops').replace('{names}', phase.result.unknown.join(', '))}</p>}
            <button type="button" className="btn btn--primary" onClick={close}>{t('csv.close')}</button>
          </div>
        )}
        {phase.kind === 'failed' && (
          <div className="add-trip__empty">
            <p className="add-trip__empty-body">{t(navigator.onLine ? 'csv.failed' : 'csv.offline')}</p>
            <button type="button" className="btn btn--secondary" onClick={reset}>{t('csv.again')}</button>
          </div>
        )}
      </div>
    </dialog>
  )
}
