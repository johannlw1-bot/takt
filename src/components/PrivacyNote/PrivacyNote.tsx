import { useI18n } from '../../i18n/context'
import './PrivacyNote.css'

/** Which service is asked, when, and with what. Everything else stays on the device. */
const SERVICES = [
  { name: 'OpenFreeMap', key: 'privacy.tiles' },
  { name: 'Transitous', key: 'privacy.transitous' },
  { name: 'Photon (komoot)', key: 'privacy.photon' },
  { name: 'FOSSGIS', key: 'privacy.fossgis' },
] as const

/** "What leaves this device": a plain list, folded away until asked for. */
export function PrivacyNote() {
  const { t } = useI18n()
  return (
    <details className="privacy-note">
      <summary>{t('privacy.title')}</summary>
      <p>{t('privacy.local')}</p>
      <ul>
        {SERVICES.map((s) => (
          <li key={s.key}>
            <strong>{s.name}</strong> – {t(s.key)}
          </li>
        ))}
      </ul>
      <p>{t('privacy.none')}</p>
    </details>
  )
}
