import { useEffect, useRef, useState } from 'react'
import { clearAllData, ImportError, importDataReport } from '../../db/backup'
import { useI18n } from '../../i18n/context'
import { downloadBackup } from '../../lib/downloadBackup'
import { downloadCsv } from '../../lib/downloadCsv'
import { numberLocale } from '../../lib/format'
import { isDataKept, keepData } from '../../lib/persist'
import { formatBytes, storageUsed } from '../../lib/storageUsage'
import { useSettings } from '../../settings/context'
import { BulkRoutes } from '../BulkRoutes/BulkRoutes'
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog'
import { CsvImport } from '../CsvImport/CsvImport'

/** Export / import trips as JSON, import a spreadsheet (CSV), delete everything. */
export function DataSection({ onCleared }: { onCleared: () => void }) {
  const { t, locale } = useI18n()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [kept, setKept] = useState<boolean | null>(null)
  const [csv, setCsv] = useState(false)
  const [used, setUsed] = useState<number | null>(null)
  useEffect(() => {
    void isDataKept().then(setKept)
    void storageUsed().then(setUsed)
  }, [])

  const { updateSettings } = useSettings()
  const download = async () => {
    await downloadBackup()
    updateSettings({ lastExportAt: new Date().toISOString() })
  }

  const upload = async (file: File | undefined) => {
    if (!file) return
    try {
      const report = await importDataReport(await file.text())
      if (report.added > 0) setKept(await keepData())
      // The file just imported is itself a backup of these trips.
      if (report.added > 0) updateSettings({ lastExportAt: new Date().toISOString() })
      const counted = (key: 'imported' | 'duplicates' | 'unreadable', count: number) =>
        t(`settings.data.${key}.${count === 1 ? 'one' : 'other'}`).replace('{count}', String(count))
      const parts = [
        counted('imported', report.added),
        report.duplicates > 0 && counted('duplicates', report.duplicates),
        report.unreadable > 0 && counted('unreadable', report.unreadable),
      ]
      setMessage({ text: parts.filter(Boolean).join(' ') })
    } catch (e) {
      setMessage({ text: e instanceof ImportError ? t('settings.data.importError') : t('add.error'), error: true })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="settings__actions">
      <button type="button" className="btn btn--ghost" onClick={() => void download()}>
        {t('settings.data.export')}
      </button>
      <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
        {t('settings.data.import')}
      </button>
      <button type="button" className="btn btn--ghost" onClick={() => setCsv(true)}>
        {t('csv.open')}
      </button>
      <button type="button" className="btn btn--ghost" onClick={() => void downloadCsv()}>
        {t('csv.export')}
      </button>
      {csv && <CsvImport onClose={() => setCsv(false)} />}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => void upload(e.target.files?.[0])}
      />
      {message && (
        <p className={`settings__message${message.error ? ' settings__message--error' : ''}`} role="status">
          {message.text}
        </p>
      )}
      {kept !== null && <p className="settings__hint">{t(kept ? 'settings.data.kept' : 'settings.data.notKept')}</p>}
      {used != null && used > 0 && <p className="settings__hint">{t('settings.data.used').replace('{size}', formatBytes(used, numberLocale(locale)))}</p>}
      <BulkRoutes />
      <button type="button" className="btn btn--link settings__delete" onClick={() => setConfirming(true)}>
        {t('settings.data.delete')}
      </button>
      <ConfirmDialog
        open={confirming}
        title={t('settings.deleteAll.title')}
        body={t('settings.deleteAll.body')}
        confirmLabel={t('settings.deleteAll.confirm')}
        cancelLabel={t('delete.cancel')}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          void clearAllData().then(onCleared)
        }}
      />
    </div>
  )
}
