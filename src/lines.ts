import type { Line, LineMode, LineSetup, MatchTeam, Player, Skill, TeamColor, TeamRule } from './types'
import { DEFAULT_RATING, TEAM_COLORS } from './types'

export function playerRating(p: Player, basis: string, skills: Skill[]): number {
  if (basis === 'avg') {
    if (skills.length === 0) return DEFAULT_RATING
    const sum = skills.reduce((s, sk) => s + (p.ratings[sk.id] ?? DEFAULT_RATING), 0)
    return sum / skills.length
  }
  return p.ratings[basis] ?? DEFAULT_RATING
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Fordeler n spillere på L grupper så jevnt som mulig, største grupper først. */
function groupSizes(n: number, groups: number): number[] {
  const base = Math.floor(n / groups)
  const extra = n % groups
  return Array.from({ length: groups }, (_, i) => base + (i < extra ? 1 : 0))
}

function chunk<T>(items: T[], sizes: number[]): T[][] {
  const out: T[][] = []
  let i = 0
  for (const size of sizes) {
    out.push(items.slice(i, i + size))
    i += size
  }
  return out
}

type Rated = { id: string; r: number }

const avg = (g: Rated[]) => (g.length ? g.reduce((s, x) => s + x.r, 0) / g.length : 0)

function spread(groups: Rated[][]): number {
  const avgs = groups.filter((g) => g.length > 0).map(avg)
  if (avgs.length < 2) return 0
  return Math.max(...avgs) - Math.min(...avgs)
}

/** Grådig fordeling + bytte-forbedring, kjørt flere ganger med tilfeldig rekkefølge for variasjon. */
function balancedGroups(pool: Rated[], groups: number): Rated[][] {
  const sizes = groupSizes(pool.length, groups)
  const candidates: { groups: Rated[][]; score: number }[] = []

  for (let attempt = 0; attempt < 40; attempt++) {
    // Sorter synkende, men med litt støy så like/nesten like spillere stokkes
    const ordered = shuffle(pool).sort((a, b) => b.r + Math.random() * 0.8 - (a.r + Math.random() * 0.8))
    const result: Rated[][] = sizes.map(() => [])
    const sums = sizes.map(() => 0)

    for (const p of ordered) {
      let best = -1
      let bestScore = Infinity
      for (const gi of shuffle(sizes.map((_, i) => i))) {
        if (result[gi].length >= sizes[gi]) continue
        const score = sums[gi] / sizes[gi]
        if (score < bestScore) {
          bestScore = score
          best = gi
        }
      }
      result[best].push(p)
      sums[best] += p.r
    }

    // Lokal forbedring: bytt spillere mellom grupper så lenge spredningen synker
    let improved = true
    let guard = 0
    while (improved && guard++ < 200) {
      improved = false
      const current = spread(result)
      outer: for (let a = 0; a < result.length; a++) {
        for (let b = a + 1; b < result.length; b++) {
          for (let i = 0; i < result[a].length; i++) {
            for (let j = 0; j < result[b].length; j++) {
              if (result[a][i].r === result[b][j].r) continue
              ;[result[a][i], result[b][j]] = [result[b][j], result[a][i]]
              if (spread(result) < current - 1e-9) {
                improved = true
                break outer
              }
              ;[result[a][i], result[b][j]] = [result[b][j], result[a][i]]
            }
          }
        }
      }
    }
    candidates.push({ groups: result, score: spread(result) })
  }

  const bestScore = Math.min(...candidates.map((c) => c.score))
  const good = candidates.filter((c) => c.score <= bestScore + 0.05)
  return good[Math.floor(Math.random() * good.length)].groups
}

function distribute(pool: Rated[], groups: number, mode: Exclude<LineMode, 'match'>): Rated[][] {
  const sizes = groupSizes(pool.length, groups)
  switch (mode) {
    case 'random':
      return chunk(shuffle(pool), sizes)
    case 'level':
      return chunk(
        shuffle(pool).sort((a, b) => b.r - a.r),
        sizes,
      )
    case 'balanced':
      return balancedGroups(pool, groups)
  }
}

export interface GenerateOptions {
  mode: LineMode
  /** Antall lag (jevne/tilfeldig) eller antall nivåer (nivådelt, 2 lag per nivå). */
  lineCount: number
  basis: string
  usePositions: boolean
  /** Regler som skal oppfylles (ignoreres for kamplag). */
  rules?: Pick<TeamRule, 'kind' | 'players'>[]
}

/**
 * Finner aktive regler som ikke kan oppfylles, med forklaring.
 * - «Sammen» og «Ikke sammen» som krever det motsatte for de samme spillerne (også via flere «Sammen»-regler)
 * - «Ikke sammen» med flere spillere til stede enn det finnes lag
 * - «Sammen» med flere spillere enn det er plass til på ett lag
 */
export function impossibleRules(
  rules: TeamRule[],
  present: Set<string>,
  teamCount: number,
  skaterCount: number,
  nameOf: (id: string) => string,
): Map<string, string> {
  const out = new Map<string, string>()
  const active = rules.filter((r) => r.active !== false)
  const here = (r: TeamRule) => r.players.filter((id) => present.has(id))

  // Slå sammen spillere som må være på samme lag (transitivt)
  const parent = new Map<string, string>()
  const find = (x: string): string => {
    const p = parent.get(x) ?? x
    if (p === x) return x
    const root = find(p)
    parent.set(x, root)
    return root
  }
  const together = active.filter((r) => r.kind === 'together')
  together.forEach((r) => {
    const ids = here(r)
    ids.slice(1).forEach((id) => parent.set(find(id), find(ids[0])))
  })

  const maxTeamSize = Math.ceil(skaterCount / Math.max(1, teamCount))
  const groupSize = new Map<string, number>()
  present.forEach((id) => groupSize.set(find(id), (groupSize.get(find(id)) ?? 0) + 1))

  for (const r of active.filter((x) => x.kind === 'apart')) {
    const ids = here(r)
    if (ids.length > teamCount) {
      out.set(r.id, `${ids.length} spillere kan ikke fordeles på ${teamCount} lag`)
      continue
    }
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        if (find(ids[i]) !== find(ids[j])) continue
        const reason = `${nameOf(ids[i])} og ${nameOf(ids[j])} skal både være sammen og ikke sammen`
        out.set(r.id, reason)
        together.filter((t) => here(t).some((id) => find(id) === find(ids[i]))).forEach((t) => out.set(t.id, reason))
      }
    }
  }
  for (const r of together) {
    const ids = here(r)
    if (ids.length && (groupSize.get(find(ids[0])) ?? 0) > maxTeamSize && !out.has(r.id)) {
      out.set(r.id, `For mange spillere til ett lag (maks ${maxTeamSize})`)
    }
  }
  return out
}

/** Hvor mye en regel er brutt: 0 = oppfylt. */
export function ruleViolation(lines: Line[], rule: Pick<TeamRule, 'kind' | 'players'>): number {
  const teamOf = new Map<string, number>()
  lines.forEach((l, i) => [...l.forwards, ...l.backs].forEach((id) => teamOf.set(id, i)))
  const teams = rule.players.map((id) => teamOf.get(id)).filter((t) => t !== undefined)
  if (teams.length < 2) return 0
  if (rule.kind === 'together') return new Set(teams).size - 1
  const counts = new Map<number, number>()
  teams.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1))
  return [...counts.values()].reduce((s, c) => s + (c * (c - 1)) / 2, 0)
}

/**
 * Bytter spillere mellom lag til reglene er oppfylt, mens lagene holdes så jevne som mulig.
 * Regelbrudd veier tyngst; deretter balanse (og i nivådelt: at spillere blir på sitt nivå).
 */
function enforceRules(
  lines: Line[],
  rules: Pick<TeamRule, 'kind' | 'players'>[],
  rating: Map<string, number>,
  mode: LineMode,
  levels?: number,
): Line[] {
  if (lines.length < 2 || rules.every((r) => ruleViolation(lines, r) === 0)) return lines
  const L = lines.map((l) => ({ forwards: [...l.forwards], backs: [...l.backs] }))
  const homeLevel = new Map<string, number>()
  if (levels) L.forEach((l, i) => [...l.forwards, ...l.backs].forEach((id) => homeLevel.set(id, Math.floor(i / 2))))

  const teamAvg = (l: Line) => {
    const ids = [...l.forwards, ...l.backs]
    return ids.length ? ids.reduce((s, id) => s + (rating.get(id) ?? 0), 0) / ids.length : 0
  }
  const balance = () => {
    if (mode === 'random') return 0
    const avgs = L.map(teamAvg)
    if (levels) {
      let s = 0
      for (let k = 0; k < levels; k++) s += Math.abs((avgs[2 * k] ?? 0) - (avgs[2 * k + 1] ?? 0))
      L.forEach((l, i) =>
        [...l.forwards, ...l.backs].forEach((id) => (s += Math.abs(Math.floor(i / 2) - (homeLevel.get(id) ?? 0)) * 2)),
      )
      return s
    }
    return Math.max(...avgs) - Math.min(...avgs)
  }
  const cost = () => rules.reduce((s, r) => s + ruleViolation(L, r), 0) * 100 + balance()

  for (let iter = 0; iter < 300; iter++) {
    const current = cost()
    let best = current
    let bestSwap: [number, 'forwards' | 'backs', number, number, number] | null = null
    for (let a = 0; a < L.length; a++) {
      for (let b = a + 1; b < L.length; b++) {
        for (const role of ['forwards', 'backs'] as const) {
          const A = L[a][role]
          const B = L[b][role]
          for (let i = 0; i < A.length; i++) {
            for (let j = 0; j < B.length; j++) {
              ;[A[i], B[j]] = [B[j], A[i]]
              const c = cost()
              if (c < best - 1e-9) {
                best = c
                bestSwap = [a, role, i, b, j]
              }
              ;[A[i], B[j]] = [B[j], A[i]]
            }
          }
        }
      }
    }
    if (!bestSwap) break
    const [a, role, i, b, j] = bestSwap
    ;[L[a][role][i], L[b][role][j]] = [L[b][role][j], L[a][role][i]]
    // Ferdig når alle regler er oppfylt og balansen ikke blir bedre av flere bytter som skyldes regler
    if (rules.every((r) => ruleViolation(L, r) === 0)) break
  }
  return L
}

/** Deler spillere i `count` lag, med eller uten forward/back-fordeling. */
function buildTeams(
  skaters: Player[],
  count: number,
  mode: 'balanced' | 'random',
  usePositions: boolean,
  rate: (p: Player) => Rated,
): Line[] {
  if (!usePositions) {
    return distribute(skaters.map(rate), count, mode).map((g) => ({ forwards: g.map((x) => x.id), backs: [] }))
  }
  const fwd = skaters.filter((p) => p.position === 'F')
  const back = skaters.filter((p) => p.position === 'B')
  const flex = shuffle(skaters.filter((p) => p.position === 'A'))

  // Fyll opp mot ca. 3 forwards : 2 backer med fleksible spillere
  const targetBacks = Math.round((skaters.length * 2) / 5)
  const needBacks = Math.min(Math.max(targetBacks - back.length, 0), flex.length)
  back.push(...flex.slice(0, needBacks))
  fwd.push(...flex.slice(needBacks))

  const fGroups = distribute(fwd.map(rate), count, mode)
  const bGroups = distribute(back.map(rate), count, mode)
  if (mode === 'balanced') {
    // Sterkeste forward-gruppe får svakeste back-gruppe
    fGroups.sort((a, b) => avg(b) - avg(a))
    bGroups.sort((a, b) => avg(a) - avg(b))
  }
  return fGroups.map((g, i) => ({
    forwards: g.map((x) => x.id),
    backs: (bGroups[i] ?? []).map((x) => x.id),
  }))
}

const COLOR_ORDER: TeamColor[] = ['gul', 'bla', 'hvit', 'svart']

export function generateLines(attending: Player[], skills: Skill[], opts: GenerateOptions): LineSetup {
  const rate = (p: Player): Rated => ({ id: p.id, r: playerRating(p, opts.basis, skills) })
  const goalies = attending.filter((p) => p.position === 'K').map((p) => p.id)
  const skaters = attending.filter((p) => p.position !== 'K')
  const L = Math.max(1, opts.lineCount)

  let lines: Line[]
  let colors: (TeamColor | null)[]
  let levels: number | undefined

  if (opts.mode === 'match') {
    // Kamplag: spillerne står på sitt faste lag, sortert på draktnummer
    const order: MatchTeam[] = ['gul', 'bla', 'rod', 'hvit']
    const byNumber = (a: Player, b: Player) =>
      (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name, 'nb')
    const groups: { color: TeamColor | null; players: Player[] }[] = order.map((t) => ({
      color: t,
      players: skaters.filter((p) => p.team === t),
    }))
    const without = skaters.filter((p) => !p.team)
    if (without.length) groups.push({ color: null, players: without })
    const used = groups.filter((g) => g.players.length > 0)
    lines = used.map((g) => {
      const sorted = [...g.players].sort(byNumber)
      if (!opts.usePositions) return { forwards: sorted.map((p) => p.id), backs: [] }
      const [team] = buildTeams(sorted, 1, 'balanced', true, rate)
      return team
    })
    colors = used.map((g) => g.color)
  } else if (opts.mode === 'level') {
    // Sorter etter nivå, del i L nivåer, og lag to jevne lag innen hvert nivå
    levels = L
    const ranked = shuffle(skaters).sort((a, b) => rate(b).r - rate(a).r)
    const teamSizes = groupSizes(ranked.length, L * 2)
    const levelSizes = Array.from({ length: L }, (_, k) => teamSizes[2 * k] + teamSizes[2 * k + 1])
    lines = chunk(ranked, levelSizes).flatMap((group) => buildTeams(group, 2, 'balanced', opts.usePositions, rate))
    // Øverste halvdel av nivåene spiller gul mot blå, resten hvit mot svart
    const topLevels = Math.ceil(L / 2)
    colors = Array.from({ length: L }, (_, k): TeamColor[] =>
      k < topLevels ? ['gul', 'bla'] : ['hvit', 'svart'],
    ).flat()
  } else {
    lines = buildTeams(skaters, L, opts.mode as 'balanced' | 'random', opts.usePositions, rate)
    colors = lines.map((_, i) => COLOR_ORDER[i] ?? null)
  }

  if (opts.mode !== 'match' && opts.rules?.length) {
    const rating = new Map(skaters.map((p) => [p.id, rate(p).r]))
    lines = enforceRules(lines, opts.rules, rating, opts.mode, levels)
  }

  return {
    mode: opts.mode,
    colors,
    levels,
    lineCount: L,
    basis: opts.basis,
    usePositions: opts.usePositions,
    lines,
    goalies,
    createdAt: new Date().toISOString(),
  }
}

export function teamName(setup: LineSetup, i: number): string {
  const c = setup.colors?.[i]
  if (c) return TEAM_COLORS[c].label
  return setup.mode === 'match' ? 'Uten kamplag' : `Lag ${i + 1}`
}

type Slot =
  { kind: 'line'; line: number; role: 'forwards' | 'backs'; index: number } | { kind: 'goalie'; index: number }

function findSlot(setup: LineSetup, id: string): Slot | null {
  const gi = setup.goalies.indexOf(id)
  if (gi >= 0) return { kind: 'goalie', index: gi }
  for (let l = 0; l < setup.lines.length; l++) {
    for (const role of ['forwards', 'backs'] as const) {
      const i = setup.lines[l][role].indexOf(id)
      if (i >= 0) return { kind: 'line', line: l, role, index: i }
    }
  }
  return null
}

function setSlot(setup: LineSetup, slot: Slot, id: string) {
  if (slot.kind === 'goalie') setup.goalies[slot.index] = id
  else setup.lines[slot.line][slot.role][slot.index] = id
}

/** Bytter plass på to spillere i oppsettet. */
export function swapPlayers(setup: LineSetup, a: string, b: string): LineSetup {
  const copy: LineSetup = {
    ...setup,
    goalies: [...setup.goalies],
    lines: setup.lines.map((l) => ({ forwards: [...l.forwards], backs: [...l.backs] })),
  }
  const sa = findSlot(copy, a)
  const sb = findSlot(copy, b)
  if (!sa || !sb) return setup
  setSlot(copy, sa, b)
  setSlot(copy, sb, a)
  return copy
}

/** Flytter en spiller til et lag/rolle (legges sist). */
export function movePlayer(setup: LineSetup, id: string, line: number, role: 'forwards' | 'backs'): LineSetup {
  const copy: LineSetup = {
    ...setup,
    goalies: setup.goalies.filter((g) => g !== id),
    lines: setup.lines.map((l) => ({
      forwards: l.forwards.filter((x) => x !== id),
      backs: l.backs.filter((x) => x !== id),
    })),
  }
  copy.lines[line][role].push(id)
  return copy
}

/** Ubesvarte spillere sist på hvert lag (stabil rekkefølge ellers). */
export function unansweredLast(ids: string[], unanswered?: Set<string>): string[] {
  if (!unanswered?.size) return ids
  return [...ids].sort((a, b) => Number(unanswered.has(a)) - Number(unanswered.has(b)))
}

export function orderUnansweredLast(setup: LineSetup, unanswered?: Set<string>): LineSetup {
  return {
    ...setup,
    lines: setup.lines.map((l) => ({
      forwards: unansweredLast(l.forwards, unanswered),
      backs: unansweredLast(l.backs, unanswered),
    })),
  }
}

export function setupAsText(setup: LineSetup, nameOf: (id: string) => string, title: string): string {
  const rows = [title]
  const team = (i: number) => {
    const l = setup.lines[i]
    if (setup.usePositions) {
      rows.push(`${teamName(setup, i)}`)
      rows.push(`  F: ${l.forwards.map(nameOf).join(', ') || '–'}`)
      rows.push(`  B: ${l.backs.map(nameOf).join(', ') || '–'}`)
    } else {
      rows.push(`${teamName(setup, i)}: ${l.forwards.map(nameOf).join(', ')}`)
    }
  }
  if (setup.levels) {
    for (let k = 0; k < setup.levels; k++) {
      rows.push('', `Nivå ${k + 1}: ${teamName(setup, 2 * k)} mot ${teamName(setup, 2 * k + 1)}`)
      team(2 * k)
      team(2 * k + 1)
    }
  } else {
    rows.push('')
    setup.lines.forEach((_, i) => team(i))
  }
  if (setup.goalies.length) {
    rows.push('', `Keeper: ${setup.goalies.map(nameOf).join(', ')}`)
  }
  return rows.join('\n')
}
