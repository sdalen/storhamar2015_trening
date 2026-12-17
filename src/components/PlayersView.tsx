import { useMemo, useState } from 'react'
import { playerRating } from '../lines'
import type { AppData, MatchTeam, Player, Position } from '../types'
import { DEFAULT_RATING, MATCH_TEAMS, POSITION_LABELS } from '../types'
import { Button, Card, RatingBadge, RatingPicker, Segmented } from './ui'
import { INPUT } from './theme'

type Props = {
  data: AppData
  update: (fn: (d: AppData) => AppData) => void
}

type SortKey = 'number' | 'name' | 'rating'

const TEAM_ORDER: MatchTeam[] = ['gul', 'bla', 'rod', 'hvit']

export function PlayersView({ data, update }: Props) {
  const [newName, setNewName] = useState('')
  const [sort, setSort] = useState<SortKey>('number')
  const [filter, setFilter] = useState('')

  const { skills } = data
  const multiSkill = skills.length > 1

  const players = useMemo(() => {
    const list = data.players.filter((p) => p.name.toLowerCase().includes(filter.trim().toLowerCase()))
    const byName = (a: Player, b: Player) => a.name.localeCompare(b.name, 'nb')
    return list.sort((a, b) =>
      sort === 'name'
        ? byName(a, b)
        : sort === 'number'
          ? (a.number ?? 999) - (b.number ?? 999) || byName(a, b)
          : playerRating(b, 'avg', skills) - playerRating(a, 'avg', skills) || byName(a, b),
    )
  }, [data.players, filter, sort, skills])

  const groups = [
    ...TEAM_ORDER.map((t) => ({
      key: t,
      label: MATCH_TEAMS[t].label,
      swatch: MATCH_TEAMS[t].swatch,
      players: players.filter((p) => p.team === t),
    })),
    { key: 'none', label: 'Uten kamplag', swatch: 'bg-slate-500', players: players.filter((p) => !p.team) },
  ].filter((g) => g.players.length > 0)

  const patchPlayer = (id: string, patch: (p: Player) => Player) =>
    update((d) => ({ ...d, players: d.players.map((p) => (p.id === id ? patch(p) : p)) }))

  const addPlayer = () => {
    const name = newName.trim()
    if (!name) return
    const ratings = Object.fromEntries(skills.map((s) => [s.id, DEFAULT_RATING]))
    update((d) => ({
      ...d,
      players: [...d.players, { id: crypto.randomUUID(), name, position: 'A', ratings }],
    }))
    setNewName('')
  }

  const removePlayer = (p: Player) => {
    if (!confirm(`Slette ${p.name}?`)) return
    update((d) => ({
      ...d,
      players: d.players.filter((x) => x.id !== p.id),
      trainings: d.trainings.map((t) => ({ ...t, attendees: t.attendees.filter((id) => id !== p.id) })),
    }))
  }

  return (
    <div className="space-y-4">
      <Card title="Spillere" description={`${data.players.length} spillere fordelt på kamplag`}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <form
            className="flex flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              addPlayer()
            }}
          >
            <input
              className={`${INPUT} min-w-0 flex-1`}
              placeholder="Fornavn på ny spiller"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Button variant="primary" type="submit" disabled={!newName.trim()}>
              Legg til
            </Button>
          </form>
          <div className="flex flex-wrap items-center gap-2">
            <input
              className={`${INPUT} w-40`}
              placeholder="Søk…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <Segmented
              value={sort}
              onChange={setSort}
              options={[
                { value: 'number', label: 'Nummer' },
                { value: 'name', label: 'Navn' },
                { value: 'rating', label: 'Nivå' },
              ]}
            />
          </div>
        </div>
      </Card>

      {groups.map((g) => (
        <section
          key={g.key}
          className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.05),0_12px_32px_-16px_rgb(15_23_42/0.15)]"
        >
          <span className={`absolute inset-x-0 top-0 h-1.5 ${g.swatch}`} />
          <span
            className={`pointer-events-none absolute -top-12 left-10 h-20 w-72 rounded-full opacity-15 blur-3xl ${g.swatch}`}
          />
          <h2 className="relative flex items-end justify-between px-5 pt-5 pb-3">
            <span className="font-display text-2xl leading-none font-bold tracking-wide text-ink-900 uppercase">
              {g.label}
            </span>
            <span className="text-sm text-slate-500 tabular-nums">{g.players.length} spillere</span>
          </h2>
          <div className="relative overflow-x-auto px-3 pb-3">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 text-left text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                  <th className="px-2 py-2 text-center">Nr</th>
                  <th className="px-2 py-2">Spiller</th>
                  <th className="px-2 py-2">Posisjon</th>
                  {skills.map((s) => (
                    <th key={s.id} className="px-2 py-2 text-center whitespace-nowrap">
                      {s.name}
                    </th>
                  ))}
                  {multiSkill && <th className="px-2 py-2 text-center">Snitt</th>}
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {g.players.map((p) => (
                  <tr key={p.id} className="transition hover:bg-slate-50">
                    <td className="px-2 py-2 text-center">
                      <input
                        inputMode="numeric"
                        aria-label="Draktnummer"
                        placeholder="–"
                        className={`h-8 w-10 rounded-md text-center font-display text-lg font-bold tabular-nums placeholder:text-current focus:ring-2 focus:ring-gold-400 focus:ring-offset-2 focus:ring-offset-white focus:outline-none ${
                          p.team ? MATCH_TEAMS[p.team].badge : 'bg-slate-100 text-slate-700'
                        }`}
                        value={p.number ?? ''}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, '').slice(0, 2)
                          patchPlayer(p.id, (x) => ({ ...x, number: v ? Number(v) : undefined }))
                        }}
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <div className="flex items-center gap-2">
                        <input
                          className="w-36 rounded-md border border-transparent bg-transparent px-2 py-1 text-[15px] font-semibold text-ink-900 hover:border-slate-300 focus:border-gold-400 focus:outline-none"
                          value={p.name}
                          onChange={(e) => patchPlayer(p.id, (x) => ({ ...x, name: e.target.value }))}
                        />
                        {p.keeperNumber !== undefined && (
                          <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-blue-800 ring-1 ring-blue-200 ring-inset">
                            Keeper #{p.keeperNumber}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <select
                        className={`${INPUT} py-1`}
                        value={p.position}
                        onChange={(e) => patchPlayer(p.id, (x) => ({ ...x, position: e.target.value as Position }))}
                      >
                        {(Object.keys(POSITION_LABELS) as Position[]).map((pos) => (
                          <option key={pos} value={pos}>
                            {POSITION_LABELS[pos]}
                          </option>
                        ))}
                      </select>
                    </td>
                    {skills.map((s) => (
                      <td key={s.id} className="px-2 py-2 text-center">
                        <RatingPicker
                          value={p.ratings[s.id] ?? DEFAULT_RATING}
                          onChange={(v) => patchPlayer(p.id, (x) => ({ ...x, ratings: { ...x.ratings, [s.id]: v } }))}
                        />
                      </td>
                    ))}
                    {multiSkill && (
                      <td className="px-2 py-2 text-center">
                        <RatingBadge value={Math.round(playerRating(p, 'avg', skills) * 10) / 10} />
                      </td>
                    )}
                    <td className="py-2 pl-2 text-right">
                      <Button variant="ghost" aria-label={`Slett ${p.name}`} onClick={() => removePlayer(p)}>
                        ✕
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}
