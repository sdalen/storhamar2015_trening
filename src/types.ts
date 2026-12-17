/** F = forward, B = back, K = keeper, A = kan spille alt (fleksibel) */
export type Position = 'F' | 'B' | 'K' | 'A'

export const POSITION_LABELS: Record<Position, string> = {
  A: 'Alle',
  F: 'Forward',
  B: 'Back',
  K: 'Keeper',
}

export interface Skill {
  id: string
  name: string
}

/** Kamplag (Storhamar Gul/Blå/Rød/Hvit) */
export type MatchTeam = 'gul' | 'bla' | 'rod' | 'hvit'

export const MATCH_TEAMS: Record<MatchTeam, { label: string; header: string; badge: string }> = {
  gul: { label: 'Storhamar Gul', header: 'bg-yellow-300 text-yellow-950', badge: 'bg-yellow-400 text-yellow-950' },
  bla: { label: 'Storhamar Blå', header: 'bg-blue-800 text-white', badge: 'bg-blue-800 text-white' },
  rod: { label: 'Storhamar Rød', header: 'bg-red-700 text-white', badge: 'bg-red-700 text-white' },
  hvit: {
    label: 'Storhamar Hvit',
    header: 'bg-white text-slate-900 border-b border-slate-200',
    badge: 'bg-white text-slate-900 border-2 border-slate-300',
  },
}

export type StaffRole = 'hovedtrener' | 'trener' | 'materialforvalter'

export const STAFF_ROLES: Record<StaffRole, string> = {
  hovedtrener: 'Hovedtrener',
  trener: 'Trener',
  materialforvalter: 'Materialforvalter',
}

/** Trenere, lagledere og materialforvaltere */
export interface Staff {
  id: string
  name: string
  role: StaffRole
}

export interface Player {
  id: string
  name: string
  position: Position
  team?: MatchTeam
  /** Draktnummer */
  number?: number
  /** Nummer på keeperdrakt */
  keeperNumber?: number
  /** skillId -> 1..10 */
  ratings: Record<string, number>
}

export type LineMode = 'balanced' | 'level' | 'random' | 'match'

export interface Line {
  forwards: string[]
  backs: string[]
}

export type TeamColor = 'gul' | 'bla' | 'rod' | 'hvit' | 'svart'

export const TEAM_COLORS: Record<TeamColor, { label: string; header: string }> = {
  gul: { label: 'Gul', header: 'bg-yellow-300 text-yellow-950' },
  bla: { label: 'Blå', header: 'bg-blue-600 text-white' },
  rod: { label: 'Rød', header: 'bg-red-700 text-white' },
  hvit: { label: 'Hvit', header: 'bg-white text-slate-900 border-b border-slate-200' },
  svart: { label: 'Svart', header: 'bg-slate-900 text-white' },
}

export interface LineSetup {
  mode: LineMode
  /** Fargen på hvert lag (samme indeks som lines). */
  colors?: (TeamColor | null)[]
  /** Nivådelt: antall nivåer. Lag 2k og 2k+1 møtes på nivå k+1. */
  levels?: number
  lineCount: number
  /** skill-id, eller 'avg' for snitt av alle ferdigheter */
  basis: string
  usePositions: boolean
  lines: Line[]
  goalies: string[]
  createdAt: string
}

export interface Training {
  id: string
  date: string
  note: string
  attendees: string[]
  /** Spillere som står i mål denne treningen – deles ikke inn i lag */
  goalies?: string[]
  /** Spillere som ikke har svart – tas med i inndelingen, men vises sist og uthevet */
  unanswered?: string[]
  /** Trenere/støtteapparat som kommer */
  staffComing?: string[]
  /** Trenere/støtteapparat som ikke har svart */
  staffUnanswered?: string[]
  lineSetup?: LineSetup
}

export interface AppData {
  version: 1
  skills: Skill[]
  players: Player[]
  trainings: Training[]
  staff?: Staff[]
  /** Hvilken versjon av kamplag-listen som er lagt inn */
  rosterVersion?: number
}

export const DEFAULT_RATING = 5
