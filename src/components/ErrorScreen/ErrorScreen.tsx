import { useState } from 'react'
import { exportData } from '../../db/backup'
import { useI18n } from '../../i18n/context'
import './ErrorScreen.css'

/** Shown when the app itself failed: the data is safe on this device, reload or take a backup. */
export function ErrorScreen({ error }: { error: Error }) {
  const { t } = useI18n()
  const [exportFailed, setExportFailed] = useState(false)

  const backup = async () => {
    try {
      const { filename, blob } = await exportData()
      const url = URL.createObjectURL(blob)
      Object.assign(document.createElement('a'), { href: url, download: filename }).click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setExportFailed(true)
    }
  }

  return (
    <main className="error-screen" role="alert">
      <h1 className="error-screen__title">{t('crash.title')}</h1>
      <p className="error-screen__body">{t('crash.body')}</p>
      <div className="error-screen__actions">
        <button type="button" className="btn btn--primary" onClick={() => location.reload()}>
          {t('crash.reload')}
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => void backup()}>
          {t('settings.data.export')}
        </button>
      </div>
      {exportFailed && <p className="error-screen__body">{t('add.error')}</p>}
      <details className="error-screen__details">
        <summary>{t('crash.details')}</summary>
        <code>{error.message}</code>
      </details>
    </main>
  )
}
