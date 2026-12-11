import { useI18n } from '../../i18n/context'
import { backupDue, snoozeUntil } from '../../lib/backupReminder'
import { downloadBackup } from '../../lib/downloadBackup'
import { useSettings } from '../../settings/context'
import type { Trip } from '../../types/transit'
import './BackupReminder.css'

/** "23 new trips since your last backup": one export keeps them safe. Quiet for 14 days on "Later". */
export function BackupReminder({ trips }: { trips: Trip[] }) {
  const { t } = useI18n()
  const { settings, updateSettings, loaded } = useSettings()
  const due = loaded ? backupDue(trips, settings.lastExportAt, settings.backupSnoozedUntil) : null
  if (due == null) return null

  const save = async () => {
    await downloadBackup()
    updateSettings({ lastExportAt: new Date().toISOString() })
  }

  return (
    <section className="backup-reminder card" aria-labelledby="backup-title">
      <p id="backup-title" className="backup-reminder__title">
        {t(settings.lastExportAt ? 'backup.title' : 'backup.titleNever').replace('{count}', String(due))}
      </p>
      <p className="backup-reminder__body">{t('backup.body')}</p>
      <div className="backup-reminder__actions">
        <button type="button" className="btn btn--ghost" onClick={() => updateSettings({ backupSnoozedUntil: snoozeUntil() })}>
          {t('backup.later')}
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => void save()}>
          {t('backup.save')}
        </button>
      </div>
    </section>
  )
}
