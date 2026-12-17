import type { AppData, MatchTeam, Player, Staff, StaffRole } from './types'
import { DEFAULT_RATING } from './types'

export interface RosterEntry {
  name: string
  team: MatchTeam
  number?: number
  keeperNumber?: number
  /** Tidligere navn i appen, for å koble eksisterende spillere */
  aliases?: string[]
}

/** Kamplag med draktnummer. */
export const ROSTER: RosterEntry[] = [
  { team: 'gul', number: 14, name: 'Levon' },
  { team: 'gul', number: 17, name: 'Johannes' },
  { team: 'gul', number: 23, name: 'Julian RF', aliases: ['Julian F.'] },
  { team: 'gul', number: 29, name: 'Alexander' },
  { team: 'gul', number: 38, name: 'Halvor' },
  { team: 'gul', number: 39, name: 'Jan' },
  { team: 'gul', number: 45, name: 'Jonas' },
  { team: 'gul', number: 51, name: 'Timmi' },
  { team: 'gul', number: 66, name: 'Andreas' },
  { team: 'gul', number: 70, name: 'Asbjørn' },

  { team: 'bla', number: 7, name: 'Viktor' },
  { team: 'bla', number: 9, name: 'Martin' },
  { team: 'bla', number: 13, name: 'Oscar' },
  { team: 'bla', number: 26, name: 'Kacper' },
  { team: 'bla', number: 28, name: 'Olav' },
  { team: 'bla', number: 36, name: 'Gustav' },
  { team: 'bla', number: 46, name: 'Johan' },
  { team: 'bla', number: 52, name: 'Tobias NH', aliases: ['Tobias H.'] },

  { team: 'rod', number: 8, name: 'Simen' },
  { team: 'rod', number: 10, name: 'Luka' },
  { team: 'rod', number: 12, name: 'Tobias SB', aliases: ['Tobias B.'] },
  { team: 'rod', number: 16, name: 'Ludvig' },
  { team: 'rod', number: 21, name: 'Noah' },
  { team: 'rod', number: 33, name: 'Stian' },
  { team: 'rod', number: 35, name: 'Elias' },
  { team: 'rod', number: 54, name: 'William' },
  { team: 'rod', number: 58, name: 'Julian LC', aliases: ['Julian C.'] },
  { team: 'rod', name: 'Henrik' },

  { team: 'hvit', number: 19, keeperNumber: 32, name: 'Tilian' },
  { team: 'hvit', number: 22, name: 'Nicholas' },
  { team: 'hvit', number: 25, name: 'Sander' },
  { team: 'hvit', number: 27, name: 'Abdul Aziz' },
  { team: 'hvit', number: 34, name: 'Dennis' },
  { team: 'hvit', number: 41, name: 'Jesper' },
  { team: 'hvit', number: 55, name: 'Mikkel ØB', aliases: ['Mikkel B.'] },
  { team: 'hvit', name: 'Edwin' },
  { team: 'hvit', name: 'Mikkel GT', aliases: ['Mikkel T.'] },
  { team: 'hvit', name: 'Christian' },
]

/** Trenere og støtteapparat (fornavn, initial der fornavn kolliderer). */
export const STAFF: { name: string; role: StaffRole }[] = [
  { name: 'Stian H', role: 'hovedtrener' },
  { name: 'Joakim', role: 'trener' },
  { name: 'Stian B', role: 'trener' },
  { name: 'Andreas', role: 'trener' },
  { name: 'Anders', role: 'trener' },
  { name: 'Thomas', role: 'trener' },
  { name: 'Stian D', role: 'materialforvalter' },
  { name: 'Trond', role: 'materialforvalter' },
  { name: 'Henrik', role: 'materialforvalter' },
  { name: 'Tomasz', role: 'materialforvalter' },
  { name: 'Mats', role: 'materialforvalter' },
]

export const ROSTER_VERSION = 4

/** Lagledere er ikke med på trening */
const REMOVED_STAFF = ['Norita', 'Vegard']

/** Spillere som skal fjernes hvis de ble lagt inn av en tidligere versjon av listen */
const REMOVED = ['Oliver']

/** Legger kamplag og draktnummer inn i eksisterende data (beholder vurderinger). */
export function applyRoster(data: AppData): AppData {
  const key = (s: string) => s.trim().toLowerCase()
  const removedKeys = REMOVED.map(key)
  const removedIds = new Set(data.players.filter((p) => removedKeys.includes(key(p.name))).map((p) => p.id))
  const players = data.players.filter((p) => !removedIds.has(p.id))
  const trainings = data.trainings.map((t) => ({
    ...t,
    attendees: t.attendees.filter((id) => !removedIds.has(id)),
    goalies: t.goalies?.filter((id) => !removedIds.has(id)),
  }))

  for (const entry of ROSTER) {
    const names = [entry.name, ...(entry.aliases ?? [])].map(key)
    const idx = players.findIndex((p) => names.includes(key(p.name)))
    const patch = { name: entry.name, team: entry.team, number: entry.number, keeperNumber: entry.keeperNumber }
    if (idx >= 0) {
      players[idx] = { ...players[idx], ...patch }
    } else {
      const p: Player = {
        id: crypto.randomUUID(),
        position: 'A',
        ratings: Object.fromEntries(data.skills.map((s) => [s.id, DEFAULT_RATING])),
        ...patch,
      }
      players.push(p)
    }
  }
  const staff: Staff[] = (data.staff ?? []).filter((x) => !REMOVED_STAFF.map(key).includes(key(x.name)))
  for (const s of STAFF) {
    if (!staff.some((x) => key(x.name) === key(s.name))) staff.push({ id: crypto.randomUUID(), ...s })
  }
  return { ...data, players, trainings, staff, rosterVersion: ROSTER_VERSION }
}
