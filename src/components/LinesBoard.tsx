import type React from 'react'
import { useState } from 'react'
import { movePlayer, playerRating, swapPlayers, teamName, unansweredLast } from '../lines'
import type { LineSetup, Player, Skill } from '../types'
import { TEAM_COLORS } from '../types'
import { RatingBadge } from './ui'

type Props = {
  setup: LineSetup
  playersById: Map<string, Player>
  skills: Skill[]
  showRatings: boolean
  /** Spillere som ikke har svart: vises sist på laget og uthevet */
  unanswered?: Set<string>
  onChange: (s: LineSetup) => void
}

export function LinesBoard({ setup, playersById, skills, showRatings, unanswered, onChange }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const [dragging, setDragging] = useState<string | null>(null)

  const dropOnPlayer = (e: React.DragEvent, id: string) => {
    e.preventDefault()
    e.stopPropagation()
    const from = e.dataTransfer.getData('text/plain')
    if (from && from !== id) onChange(swapPlayers(setup, from, id))
    setDragging(null)
  }

  const dropOnArea = (e: React.DragEvent, line: number, role: 'forwards' | 'backs') => {
    e.preventDefault()
    const from = e.dataTransfer.getData('text/plain')
    if (from) onChange(movePlayer(setup, from, line, role))
    setDragging(null)
  }

  const areaProps = (line: number, role: 'forwards' | 'backs') => ({
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => dropOnArea(e, line, role),
  })

  const rating = (id: string) => {
    const p = playersById.get(id)
    return p ? playerRating(p, setup.basis, skills) : 0
  }
  const avgOf = (ids: string[]) => (ids.length ? ids.reduce((s, id) => s + rating(id), 0) / ids.length : 0)

  const clickPlayer = (id: string) => {
    if (!selected) return setSelected(id)
    if (selected === id) return setSelected(null)
    onChange(swapPlayers(setup, selected, id))
    setSelected(null)
  }

  const clickEmpty = (line: number, role: 'forwards' | 'backs') => {
    if (!selected) return
    onChange(movePlayer(setup, selected, line, role))
    setSelected(null)
  }

  const chip = (id: string) => {
    const p = playersById.get(id)
    const isSel = selected === id
    return (
      <button
        key={id}
        type="button"
        title={unanswered?.has(id) ? 'Har ikke svart' : undefined}
        onClick={() => clickPlayer(id)}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', id)
          e.dataTransfer.effectAllowed = 'move'
          setDragging(id)
          setSelected(null)
        }}
        onDragEnd={() => setDragging(null)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => dropOnPlayer(e, id)}
        className={`flex cursor-grab items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm font-medium transition active:cursor-grabbing ${
          dragging === id ? 'opacity-40 ' : ''
        }${
          isSel
            ? 'border-blue-600 bg-blue-600 text-white shadow'
            : selected
              ? 'border-blue-200 bg-blue-50 hover:border-blue-400'
              : 'border-slate-200 bg-white hover:border-slate-400'
        }`}
      >
        <span className={unanswered?.has(id) ? 'font-bold italic underline decoration-sky-500 decoration-2' : ''}>
          {p?.name ?? '(slettet)'}
          {unanswered?.has(id) && ' ?'}
        </span>
        {showRatings && <RatingBadge value={rating(id)} className="h-5 min-w-5 text-xs" />}
      </button>
    )
  }

  const dropZone = (line: number, role: 'forwards' | 'backs') =>
    selected && (
      <button
        type="button"
        onClick={() => clickEmpty(line, role)}
        className="rounded-lg border border-dashed border-blue-300 px-2.5 py-1.5 text-sm text-blue-600 hover:bg-blue-50"
      >
        + flytt hit
      </button>
    )

  const sumOf = (ids: string[]) => ids.reduce((s, id) => s + rating(id), 0)
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

  const teamCard = (i: number) => {
    const line = setup.lines[i]
    if (!line) return null
    const all = [...line.forwards, ...line.backs]
    const color = setup.colors?.[i]
    const header = color ? TEAM_COLORS[color].header : 'bg-slate-200 text-slate-800'
    return (
      <div
        key={i}
        className={`overflow-hidden rounded-xl border bg-slate-50 ${dragging ? 'border-dashed border-blue-400' : 'border-slate-300'}`}
        {...(!setup.usePositions && areaProps(i, 'forwards'))}
      >
        <div className={`flex items-center justify-between px-3 py-2 ${header}`}>
          <h3 className="font-semibold">
            {teamName(setup, i)} <span className="text-sm font-normal opacity-75">({all.length})</span>
          </h3>
          {showRatings && all.length > 0 && (
            <span className="text-sm tabular-nums">
              sum <strong>{fmt(sumOf(all))}</strong>
              <span className="opacity-75"> · snitt {avgOf(all).toFixed(1)}</span>
            </span>
          )}
        </div>
        <div className="p-3">
          {setup.usePositions ? (
            <div className="space-y-2">
              {(['forwards', 'backs'] as const).map((role) => (
                <div key={role} className="rounded-lg" {...areaProps(i, role)}>
                  <div className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase">
                    {role === 'forwards' ? 'Forwards' : 'Backer'}
                  </div>
                  <div className="flex min-h-9 flex-wrap gap-1.5">
                    {unansweredLast(line[role], unanswered).map(chip)}
                    {dropZone(i, role)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-9 flex-wrap gap-1.5">
              {unansweredLast(line.forwards, unanswered).map(chip)}
              {dropZone(i, 'forwards')}
            </div>
          )}
        </div>
      </div>
    )
  }

  const teamSum = (i: number) => {
    const l = setup.lines[i]
    return l ? sumOf([...l.forwards, ...l.backs]) : 0
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        {selected
          ? 'Trykk på en annen spiller for å bytte, eller «flytt hit» for å flytte.'
          : 'Dra en spiller til en annen spiller (bytt) eller til et lag (flytt) – eller trykk på en spiller for å velge.'}
      </p>
      {setup.levels ? (
        <div className="space-y-4">
          {Array.from({ length: setup.levels }, (_, k) => (
            <div key={k}>
              <div className="mb-1.5 flex items-baseline gap-2">
                <h3 className="font-semibold text-slate-800">
                  Nivå {k + 1}: {teamName(setup, 2 * k)} mot {teamName(setup, 2 * k + 1)}
                </h3>
                {showRatings && (
                  <span className="text-sm text-slate-500 tabular-nums">
                    {fmt(teamSum(2 * k))} – {fmt(teamSum(2 * k + 1))}
                  </span>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {teamCard(2 * k)}
                {teamCard(2 * k + 1)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">{setup.lines.map((_, i) => teamCard(i))}</div>
      )}
      {setup.goalies.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-amber-50 p-3">
          <h3 className="mb-2 font-semibold text-slate-800">Keepere</h3>
          <div className="flex flex-wrap gap-1.5">{setup.goalies.map(chip)}</div>
        </div>
      )}
    </div>
  )
}
