import { createContext, useContext } from 'react'
import { de } from './de'
import { en, type TranslationKey } from './en'

export const LOCALES = { en, de } as const
export type Locale = keyof typeof LOCALES

export interface I18nValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: TranslationKey) => string
}

export const I18nContext = createContext<I18nValue | null>(null)

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>')
  return ctx
}
