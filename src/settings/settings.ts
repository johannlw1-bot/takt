export type LanguageSetting = 'system' | 'en' | 'de'
export type Units = 'km' | 'mi'
/** 'realtime': day and night follow the real sun. 'day': the whole globe is lit. */
export type GlobeLighting = 'realtime' | 'day'
/** 'system' follows the device (prefers-color-scheme). */
export type Appearance = 'system' | 'light' | 'dark'

export interface Settings {
  language: LanguageSetting
  units: Units
  globeLighting: GlobeLighting
  appearance: Appearance
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'system',
  units: 'km',
  globeLighting: 'realtime',
  appearance: 'system',
}

/** One row per setting in the Dexie `settings` table. */
export interface SettingRow {
  key: keyof Settings
  value: Settings[keyof Settings]
}
