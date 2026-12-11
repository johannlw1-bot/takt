import { grazTram } from './grazTram'
import { sbahnKaernten } from './sbahnKaernten'
import type { Network } from './types'
import { wienTram } from './wienTram'
import { wienUbahn } from './wienUbahn'

/** Every network that can be collected, in display order. A new network: one file + one entry here. */
export const NETWORKS: Network[] = [wienUbahn, wienTram, grazTram, sbahnKaernten]

export type { Network } from './types'
