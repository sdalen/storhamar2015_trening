import { useMemo, useState } from 'react'
import { playerRating } from '../lines'
import type { AppData, Player, Position } from '../types'
import { DEFAULT_RATING, POSITION_LABELS } from '../types'
import { Button, Card, RatingBadge, RatingPicker } from './ui'

type Props = {
  data: AppData
  update: (fn: (d: AppData) => AppData) => void
}

type SortKey = 'name' | 'rating'

export function PlayersView({ data, update }: Props) {
  const [newName, setNewName] = useState('')
  const [sort, setSort] = useState<SortKey>('name')
  const [filter, setFilter] = useState('')

  const { skills } = data
  const multiSkill = skills.length > 1

  const players = useMemo(() => {
    const list = data.players.filter((p) => p.name.toLowerCase().includes(filter.trim().toLowerCase()))
    return list.sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name, 'nb')
        : playerRating(b, 'avg', skills) - playerRating(a, 'avg', skills) || a.name.localeCompare(b.name, 'nb'),
    )
  }, [data.players, filter, sort, skills])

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
          <Button variant={sort === 'name' ? 'primary' : 'secondary'} onClick={() => setSort('name')}>
            Navn
          </Button>
          <Button variant={sort === 'rating' ? 'primary' : 'secondary'} onClick={() => setSort('rating')}>
            Nivå
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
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
              {players.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 pr-2">
                    <input
                      className="w-36 rounded-md border border-transparent px-2 py-1 text-base font-medium hover:border-slate-200 focus:border-blue-500 focus:outline-none"
                      value={p.name}
                      onChange={(e) => patchPlayer(p.id, (x) => ({ ...x, name: e.target.value }))}
                    />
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
      </Card>
    </div>
  )
}
