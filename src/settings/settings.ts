export type LanguageSetting = 'system' | 'en' | 'de'
export type Units = 'km' | 'mi'
/** 'system' follows the device (prefers-color-scheme). */
export type Appearance = 'system' | 'light' | 'dark'

export interface Settings {
  language: LanguageSetting
  units: Units
  appearance: Appearance
  /** Shown in the greeting and on the profile. Empty: not set. */
  name: string
  /** Home town, shown on the profile. */
  home: string
  /** ISO time of the first app start ("Dabei seit …"); set once by ensureMemberSince. */
  memberSince: string
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'system',
  units: 'km',
  appearance: 'system',
  name: '',
  home: '',
  memberSince: '',
}

/** One row per setting in the Dexie `settings` table. */
export interface SettingRow {
  key: keyof Settings
  value: Settings[keyof Settings]
}
