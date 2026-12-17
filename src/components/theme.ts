import type { MatchTeam } from '../types'

/** Felles stil for tekstfelt og nedtrekk. */
export const INPUT =
  'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-ink-900 shadow-xs outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-gold-500 focus:ring-2 focus:ring-gold-400/40'
export const SELECT = INPUT

/** Draktfarger, brukt til nummer-merke og fargeprikker. */
export const TEAM_DOT: Record<MatchTeam, string> = {
  gul: 'bg-gold-400 text-ink-950',
  bla: 'bg-blue-600 text-white',
  rod: 'bg-red-600 text-white',
  hvit: 'bg-white text-ink-950 ring-1 ring-inset ring-slate-300',
}
