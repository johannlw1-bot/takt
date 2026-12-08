import { useEffect, useMemo, type ReactNode } from 'react'
import { useSettings } from '../settings/context'
import { I18nContext, LOCALES, type Locale } from './context'
import type { TranslationKey } from './en'

function systemLocale(): Locale {
  return navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en'
}

/** UI language from the settings ('system' follows the browser). */
export function I18nProvider({ children }: { children: ReactNode }) {
  const { language } = useSettings().settings
  const locale: Locale = language === 'system' ? systemLocale() : language

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const value = useMemo(
    () => ({
      locale,
      t: (key: TranslationKey) => LOCALES[locale][key] ?? LOCALES.en[key],
    }),
    [locale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
