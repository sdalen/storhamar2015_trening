import { playerRating } from './lines'
import type { AppData, LineSetup, Player, Training } from './types'
import { DEFAULT_RATING } from './types'

/**
 * Deling av en trening via lenke. Alt innhold ligger i URL-fragmentet (#del=…),
 * som nettleseren aldri sender til serveren – ingenting lagres på nett.
 */

const PREFIX = '#del='

export interface SharedTraining {
  v: 1
  date: string
  note: string
  /** Spillere som deltar: navn og (valgfritt) nivå */
  players: { n: string; r?: number; u?: 1 }[]
  /** Oppsett der spillere er referert med indeks i `players` */
  setup?: Omit<LineSetup, 'lines' | 'goalies'> & { lines: { f: number[]; b: number[] }[]; goalies: number[] }
}

async function compress(text: string): Promise<string> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function decompress(b64: string): Promise<string> {
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Response(stream).text()
}

export async function createShareLink(training: Training, data: AppData, includeRatings: boolean): Promise<string> {
  const byId = new Map(data.players.map((p) => [p.id, p]))
  const basis = training.lineSetup?.basis ?? 'avg'
  const ids = training.attendees.filter((id) => byId.has(id))
  const index = new Map(ids.map((id, i) => [id, i]))
  const idx = (id: string) => index.get(id) ?? -1

  const payload: SharedTraining = {
    v: 1,
    date: training.date,
    note: training.note,
    players: ids.map((id) => {
      const p = byId.get(id)!
      const entry: SharedTraining['players'][number] = { n: p.name }
      if (includeRatings) entry.r = Math.round(playerRating(p, basis, data.skills) * 10) / 10
      if (training.unanswered?.includes(id)) entry.u = 1
      return entry
    }),
  }
  const s = training.lineSetup
  if (s) {
    const { lines, goalies, ...rest } = s
    payload.setup = {
      ...rest,
      lines: lines.map((l) => ({ f: l.forwards.map(idx).filter((i) => i >= 0), b: l.backs.map(idx).filter((i) => i >= 0) })),
      goalies: goalies.map(idx).filter((i) => i >= 0),
    }
  }
  const base = `${location.origin}${location.pathname}`
  return `${base}${PREFIX}${await compress(JSON.stringify(payload))}`
}

export function hasSharedHash(): boolean {
  return location.hash.startsWith(PREFIX)
}

export async function readSharedHash(): Promise<SharedTraining> {
  const parsed = JSON.parse(await decompress(location.hash.slice(PREFIX.length))) as SharedTraining
  if (parsed?.v !== 1 || !Array.isArray(parsed.players)) throw new Error('Ugyldig lenke')
  return parsed
}

export const SHARED_SKILL = 'delt'

/** Gjør en delt trening om til spillere + oppsett som kan vises med LinesBoard. */
export function sharedToView(shared: SharedTraining): {
  players: Player[]
  setup?: LineSetup
  unanswered: Set<string>
} {
  const players: Player[] = shared.players.map((p, i) => ({
    id: `s${i}`,
    name: p.n,
    position: 'A',
    ratings: { [SHARED_SKILL]: p.r ?? 0 },
  }))
  const s = shared.setup
  const id = (i: number) => `s${i}`
  const setup: LineSetup | undefined = s && {
    ...s,
    basis: SHARED_SKILL,
    lines: s.lines.map((l) => ({ forwards: l.f.map(id), backs: l.b.map(id) })),
    goalies: s.goalies.map(id),
  }
  const unanswered = new Set(shared.players.flatMap((p, i) => (p.u ? [`s${i}`] : [])))
  return { players, setup, unanswered }
}

/** Legger den delte treningen inn i egne data. Spillere kobles på navn; ukjente opprettes. */
export function importShared(shared: SharedTraining, setup: LineSetup | undefined, data: AppData): AppData {
  const players = [...data.players]
  const byName = new Map(players.map((p) => [p.name.trim().toLowerCase(), p.id]))
  const map = new Map<string, string>()

  shared.players.forEach((sp, i) => {
    const key = sp.n.trim().toLowerCase()
    let id = byName.get(key)
    if (!id) {
      id = crypto.randomUUID()
      const r = Math.min(10, Math.max(1, Math.round(sp.r ?? DEFAULT_RATING)))
      players.push({ id, name: sp.n.trim(), position: 'A', ratings: Object.fromEntries(data.skills.map((s) => [s.id, r])) })
      byName.set(key, id)
    }
    map.set(`s${i}`, id)
  })
  const m = (x: string) => map.get(x) ?? x

  const training: Training = {
    id: crypto.randomUUID(),
    date: shared.date,
    note: shared.note,
    attendees: [...map.values()],
    unanswered: shared.players.flatMap((p, i) => (p.u ? [map.get(`s${i}`)!] : [])),
    lineSetup: setup && {
      ...setup,
      basis: data.skills.length > 1 ? 'avg' : (data.skills[0]?.id ?? 'avg'),
      lines: setup.lines.map((l) => ({ forwards: l.forwards.map(m), backs: l.backs.map(m) })),
      goalies: setup.goalies.map(m),
    },
  }
  return { ...data, players, trainings: [...data.trainings, training] }
}
