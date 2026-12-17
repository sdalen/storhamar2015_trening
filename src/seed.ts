import { applyRoster } from './roster'
import type { AppData } from './types'

export const GENERAL_SKILL_ID = 'niva'

export function createSeed(): AppData {
  return applyRoster({
    version: 1,
    skills: [{ id: GENERAL_SKILL_ID, name: 'Spillferdigheter' }],
    players: [],
    trainings: [],
  })
}
