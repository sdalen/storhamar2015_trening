import { useMemo, useState } from 'react'
import { playerRating } from '../lines'
import type { AppData, MatchTeam, Player, Position } from '../types'
import { DEFAULT_RATING, MATCH_TEAMS, POSITION_LABELS } from '../types'
import { Button, Card, RatingBadge, RatingPicker } from './ui'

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
      header: MATCH_TEAMS[t].header,
      players: players.filter((p) => p.team === t),
    })),
    { key: 'none', label: 'Uten kamplag', header: 'bg-slate-100 text-slate-700', players: players.filter((p) => !p.team) },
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
      <Card title={`Spillere (${data.players.length})`}>
        <form
          className="mb-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            addPlayer()
          }}
        >
          <input
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
            placeholder="Fornavn på ny spiller"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Button variant="primary" type="submit" disabled={!newName.trim()}>
            Legg til
          </Button>
        </form>

        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <input
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 focus:border-blue-500 focus:outline-none"
            placeholder="Søk…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <span className="text-slate-500">Sorter:</span>
          <Button variant={sort === 'number' ? 'primary' : 'secondary'} onClick={() => setSort('number')}>
            Nummer
          </Button>
          <Button variant={sort === 'name' ? 'primary' : 'secondary'} onClick={() => setSort('name')}>
            Navn
          </Button>
          <Button variant={sort === 'rating' ? 'primary' : 'secondary'} onClick={() => setSort('rating')}>
            Nivå
          </Button>
        </div>

      </Card>

      {groups.map((g) => (
        <section key={g.key} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <h2 className={`flex items-center justify-between px-4 py-2.5 font-semibold ${g.header}`}>
            <span>{g.label}</span>
            <span className="text-sm font-normal opacity-80">{g.players.length} spillere</span>
          </h2>
          <div className="overflow-x-auto px-2 pb-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="px-2 py-2 text-center">Nr</th>
                  <th className="px-2 py-2">Spiller</th>
                  <th className="px-2 py-2">Kamplag</th>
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
                  <tr key={p.id}>
                    <td className="px-2 py-2 text-center">
                      <input
                        inputMode="numeric"
                        aria-label="Draktnummer"
                        placeholder="–"
                        className={`h-9 w-11 rounded-full text-center font-bold placeholder:text-current focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                          p.team ? MATCH_TEAMS[p.team].badge : 'border border-slate-300 bg-white'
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
                          className="w-32 rounded-md border border-transparent px-2 py-1 text-base font-medium hover:border-slate-200 focus:border-blue-500 focus:outline-none"
                          value={p.name}
                          onChange={(e) => patchPlayer(p.id, (x) => ({ ...x, name: e.target.value }))}
                        />
                        {p.keeperNumber !== undefined && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs whitespace-nowrap text-slate-600">
                            🥅 nr {p.keeperNumber}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <select
                        className="rounded-md border border-slate-300 bg-white px-2 py-1"
                        value={p.team ?? ''}
                        onChange={(e) =>
                          patchPlayer(p.id, (x) => ({ ...x, team: (e.target.value || undefined) as MatchTeam | undefined }))
                        }
                      >
                        <option value="">Uten lag</option>
                        {TEAM_ORDER.map((t) => (
                          <option key={t} value={t}>
                            {MATCH_TEAMS[t].label.replace('Storhamar ', '')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <select
                        className="rounded-md border border-slate-300 bg-white px-2 py-1"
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
