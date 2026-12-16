import type { AppData, Player } from './types'
import { DEFAULT_RATING } from './types'

/** Spillere fra påmeldingslisten (kun fornavn; etternavnsinitial der fornavn kolliderer). */
const NAMES = [
  'Abdul Aziz',
  'Alexander',
  'Andreas',
  'Asbjørn',
  'Christian',
  'Dennis',
  'Edwin',
  'Elias',
  'Gustav',
  'Halvor',
  'Henrik',
  'Jan',
  'Jesper',
  'Johan',
  'Johannes',
  'Jonas',
  'Julian C.',
  'Julian F.',
  'Kacper',
  'Levon',
  'Ludvig',
  'Luka',
  'Martin',
  'Mikkel B.',
  'Mikkel T.',
  'Nicholas',
  'Noah',
  'Olav',
  'Oscar',
  'Sander',
  'Simen',
  'Stian',
  'Tilian',
  'Timmi',
  'Tobias B.',
  'Tobias H.',
  'Viktor',
  'William',
]

export const GENERAL_SKILL_ID = 'niva'

export function createSeed(): AppData {
  const players: Player[] = NAMES.map((name) => ({
    id: crypto.randomUUID(),
    name,
    position: 'A',
    ratings: { [GENERAL_SKILL_ID]: DEFAULT_RATING },
  }))
  return {
    version: 1,
    skills: [{ id: GENERAL_SKILL_ID, name: 'Spillferdigheter' }],
    players,
    trainings: [],
  }
}
