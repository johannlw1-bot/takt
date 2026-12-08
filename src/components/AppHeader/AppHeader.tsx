import { useI18n } from '../../i18n/context'
import './AppHeader.css'

export function AppHeader() {
  const { t, locale, setLocale } = useI18n()

  return (
    <header className="app-header">
      <div>
        <h1 className="app-header__title">{t('app.name')}</h1>
        <p className="app-header__tagline">{t('app.tagline')}</p>
      </div>
      <button
        type="button"
        className="app-header__lang"
        onClick={() => setLocale(locale === 'en' ? 'de' : 'en')}
      >
        {t('language.switch')}
      </button>
    </header>
  )
}
