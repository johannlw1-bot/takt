import { useEffect, useRef, useState } from 'react'
import { clearAllData, exportData, ImportError, importData } from '../../db/backup'
import { useI18n } from '../../i18n/context'
import { isDataKept, keepData } from '../../lib/persist'
import { BulkRoutes } from '../BulkRoutes/BulkRoutes'
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog'
import { CsvImport } from '../CsvImport/CsvImport'

/** Export / import trips as JSON, import a spreadsheet (CSV), delete everything. */
export function DataSection({ onCleared }: { onCleared: () => void }) {
  const { t } = useI18n()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [kept, setKept] = useState<boolean | null>(null)
  const [csv, setCsv] = useState(false)
  useEffect(() => {
    void isDataKept().then(setKept)
  }, [])

  const download = async () => {
    const { filename, blob } = await exportData()
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), { href: url, download: filename })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const upload = async (file: File | undefined) => {
    if (!file) return
    try {
      const count = await importData(await file.text())
      if (count > 0) setKept(await keepData())
      setMessage({ text: t('settings.data.imported').replace('{count}', String(count)) })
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
