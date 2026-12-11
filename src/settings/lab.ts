import { useSettings } from './context'

/**
 * The lab: experiments that can be switched on one by one in the settings, all off by default,
 * so they can never break the core of the app. A new experiment: add its id here, its texts
 * (`lab.<id>.name`, `lab.<id>.body`) to both languages, and check `useLab('<id>')` where it shows.
 */
export const LAB_EXPERIMENTS = ['replay', 'haptics'] as const
export type LabExperiment = (typeof LAB_EXPERIMENTS)[number]
export type LabFlags = Partial<Record<LabExperiment, boolean>>

/** Is this experiment switched on? */
export function useLab(experiment: LabExperiment): boolean {
  return useSettings().settings.lab?.[experiment] === true
}
