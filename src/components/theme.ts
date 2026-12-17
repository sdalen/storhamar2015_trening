import { createContext, useContext } from 'react'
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

/** Om draktnummer skal vises på spillerne (Innstillinger → Visning). */
export const ShowNumbersContext = createContext(true)

/** Lagfarge-tone på spillerkort: stripe til venstre + svak toning mot høyre. */
const TEAM_TINT: Record<MatchTeam, string> = {
  gul: 'before:bg-gold-400 bg-linear-to-r from-gold-400/25 to-transparent to-75%',
  bla: 'before:bg-blue-600 bg-linear-to-r from-blue-500/15 to-transparent to-75%',
  rod: 'before:bg-red-600 bg-linear-to-r from-red-500/15 to-transparent to-75%',
  hvit: 'before:bg-slate-300 bg-linear-to-r from-slate-300/30 to-transparent to-75%',
}

/** Klasser som farger et spillerkort i lagfargen når draktnummer er skjult (ellers ingenting). */
export function useTeamTint() {
  const showNumbers = useContext(ShowNumbersContext)
  return (team?: string) =>
    showNumbers
      ? ''
      : `relative overflow-hidden pl-3! before:absolute before:inset-y-0 before:left-0 before:w-1 ${
          team && team in TEAM_TINT ? TEAM_TINT[team as MatchTeam] : 'before:bg-slate-200'
        }`
}
