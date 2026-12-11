import type { KlimaTicket } from '../lib/klimaTicket'
import type { ActiveRide } from '../lib/liveRide'
import type { LabFlags } from './lab'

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
  /** The user's KlimaTicket for the "paid off?" card; null: switched off. */
  klimaTicket: KlimaTicket | null
  /** The ride you're checked in to (survives a restart); null: none. */
  activeRide: ActiveRide | null
  /** Experiments switched on in the lab (see lab.ts); all off by default. */
  lab: LabFlags
  /** ISO time the welcome pages were closed; empty: not yet (first start). */
  welcomedAt: string
  /** When the trips were last exported (backup reminder); empty: never. */
  lastExportAt: string
  /** "Later" on the backup reminder: quiet until then. */
  backupSnoozedUntil: string
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'system',
  units: 'km',
  appearance: 'system',
  name: '',
  home: '',
  memberSince: '',
  klimaTicket: null,
  activeRide: null,
  lab: {},
  welcomedAt: '',
  lastExportAt: '',
  backupSnoozedUntil: '',
}

/** One row per setting in the Dexie `settings` table. */
export interface SettingRow {
  key: keyof Settings
  value: Settings[keyof Settings]
}
