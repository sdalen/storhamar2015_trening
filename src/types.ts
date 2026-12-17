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

/** `swatch` = fargeflate (stripe/prikk), `badge` = draktnummer. */
export const MATCH_TEAMS: Record<MatchTeam, { label: string; swatch: string; badge: string }> = {
  gul: { label: 'Storhamar Gul', swatch: 'bg-gold-400', badge: 'bg-gold-400 text-ink-950' },
  bla: { label: 'Storhamar Blå', swatch: 'bg-blue-600', badge: 'bg-blue-600 text-white' },
  rod: { label: 'Storhamar Rød', swatch: 'bg-red-600', badge: 'bg-red-600 text-white' },
  hvit: { label: 'Storhamar Hvit', swatch: 'bg-slate-200', badge: 'bg-white text-ink-950 ring-1 ring-inset ring-slate-300' },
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

export type LineMode = 'balanced' | 'level' | 'random' | 'match' | 'uneven'

export interface Line {
  forwards: string[]
  backs: string[]
}

export type TeamColor = 'gul' | 'bla' | 'rod' | 'hvit' | 'svart'

export const TEAM_COLORS: Record<TeamColor, { label: string; swatch: string }> = {
  gul: { label: 'Gul', swatch: 'bg-gold-400' },
  bla: { label: 'Blå', swatch: 'bg-blue-600' },
  rod: { label: 'Rød', swatch: 'bg-red-600' },
  hvit: { label: 'Hvit', swatch: 'bg-slate-200' },
  svart: { label: 'Svart', swatch: 'bg-ink-950' },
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
  /** Regler for hvem som skal / ikke skal være på lag sammen – gjelder bare denne treningen */
  rules?: TeamRule[]
  lineSetup?: LineSetup
}

export interface Settings {
  /** Skjul trenere på treningssiden */
  hideCoaches?: boolean
  /** Skjul materialforvaltere på treningssiden */
  hideEquipment?: boolean
  /** Skjul draktnummer på spillerne (vis bare lagfarge) */
  hideNumbers?: boolean
}

/** «Sammen»: alle på samme lag. «Ikke sammen»: på hvert sitt lag. */
export type RuleKind = 'together' | 'apart'

export interface TeamRule {
  id: string
  kind: RuleKind
  players: string[]
  /** Av = regelen ignoreres ved deling. Standard på. */
  active?: boolean
}

export interface AppData {
  version: 1
  skills: Skill[]
  players: Player[]
  trainings: Training[]
  staff?: Staff[]
  /** Visningsvalg */
  settings?: Settings
  /** Hvilken versjon av kamplag-listen som er lagt inn */
  rosterVersion?: number
}

export const DEFAULT_RATING = 5
