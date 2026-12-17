import type React from 'react'
import { useState } from 'react'
import { movePlayer, playerRating, swapPlayers, teamName, unansweredLast } from '../lines'
import type { LineSetup, Player, Skill } from '../types'
import { TEAM_COLORS } from '../types'
import { useTeamTint } from './theme'
import { Jersey, RatingBadge } from './ui'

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

  const tint = useTeamTint()
  const chip = (id: string) => {
    const p = playersById.get(id)
    const isSel = selected === id
    return (
      <button
        key={id}
        type="button"
        title={(p?.name ?? '') + (unanswered?.has(id) ? ' – har ikke svart' : '')}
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
        className={`flex w-full min-w-0 cursor-grab items-center gap-1.5 rounded-lg border py-1 pr-1 pl-1 sm:gap-2 sm:pr-1.5 text-left text-sm font-medium transition active:cursor-grabbing ${
          dragging === id ? 'opacity-40 ' : ''
        }${
          isSel
            ? 'border-gold-400 bg-gold-400/15 text-ink-900 ring-1 ring-gold-400'
            : selected
              ? 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
              : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
        } ${tint(p?.team)}`}
      >
        <Jersey team={p?.team} label={p?.number ?? '–'} />
        <span
          className={`min-w-0 flex-1 truncate ${
            unanswered?.has(id)
              ? 'font-bold text-yellow-800 italic underline decoration-yellow-500 decoration-dotted underline-offset-4'
              : ''
          }`}
        >
          {p?.name ?? '(slettet)'}
          {unanswered?.has(id) && ' ?'}
        </span>
        {showRatings && <RatingBadge value={rating(id)} className="h-5 min-w-7 shrink-0 text-[13px]" />}
      </button>
    )
  }

  const dropZone = (line: number, role: 'forwards' | 'backs') =>
    selected && (
      <button
        type="button"
        onClick={() => clickEmpty(line, role)}
        className="rounded-lg border border-dashed border-gold-400/40 px-2.5 py-1.5 text-sm text-yellow-800 hover:border-gold-400 hover:bg-gold-400/10"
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
    const swatch = color ? TEAM_COLORS[color].swatch : 'bg-slate-500'
    return (
      <div
        key={i}
        className={`relative overflow-hidden rounded-xl border bg-white transition ${dragging ? 'border-dashed border-gold-400/50' : 'border-slate-200'}`}
        {...(!setup.usePositions && areaProps(i, 'forwards'))}
      >
        <span className={`absolute inset-x-0 top-0 h-1.5 ${swatch}`} />
        <span
          className={`pointer-events-none absolute -top-10 left-1/2 h-16 w-3/4 -translate-x-1/2 rounded-full opacity-20 blur-2xl ${swatch}`}
        />
        <div className="relative flex items-end justify-between gap-2 px-3 pt-4 pb-2 sm:px-4">
          <h3 className="flex items-baseline gap-2 font-display text-xl leading-none font-bold tracking-wide text-ink-900 uppercase">
            {teamName(setup, i)}
            <span className="text-sm font-semibold tracking-normal text-slate-500 normal-case">
              {all.length} spillere
            </span>
          </h3>
          {showRatings && all.length > 0 && (
            <div className="text-right leading-none">
              <div className="font-display text-2xl font-bold text-ink-900 tabular-nums">{fmt(sumOf(all))}</div>
              <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">snitt {avgOf(all).toFixed(1)}</div>
            </div>
          )}
        </div>
        <div className="relative px-3 pt-1 pb-3 sm:px-4 sm:pb-4">
          {setup.usePositions ? (
            <div className="space-y-2">
              {(['forwards', 'backs'] as const).map((role) => (
                <div key={role} className="rounded-lg" {...areaProps(i, role)}>
                  <div className="mb-1.5 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
                    {role === 'forwards' ? 'Forwards' : 'Backer'}
                  </div>
                  <div className="grid min-h-9 grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-1 sm:gap-1.5">
                    {unansweredLast(line[role], unanswered).map(chip)}
                    {dropZone(i, role)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid min-h-9 grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-1 sm:gap-1.5">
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
    <div className="space-y-5">
      <p className="text-sm text-slate-500">
        {selected
          ? 'Trykk på en annen spiller for å bytte, eller «flytt hit» for å flytte.'
          : 'Dra en spiller til en annen spiller (bytt) eller til et lag (flytt) – eller trykk på en spiller for å velge.'}
      </p>
      {setup.levels ? (
        <div className="space-y-7">
          {Array.from({ length: setup.levels }, (_, k) => (
            <div key={k}>
              <div className="mb-2.5 flex items-center gap-3">
                <span className="rounded-md bg-gold-400 px-2 py-0.5 font-display text-sm font-bold tracking-wider text-ink-950 uppercase">
                  Nivå {k + 1}
                </span>
                <h3 className="font-display text-lg font-bold tracking-wide text-ink-900 uppercase">
                  {teamName(setup, 2 * k)} <span className="px-1 text-slate-500">mot</span> {teamName(setup, 2 * k + 1)}
                </h3>
                {showRatings && (
                  <span className="ml-auto font-display text-lg font-bold text-slate-500 tabular-nums">
                    {fmt(teamSum(2 * k))} <span className="text-slate-400">–</span> {fmt(teamSum(2 * k + 1))}
                  </span>
                )}
                <span className="hidden h-px flex-1 bg-slate-100 sm:block" />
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
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
          <h3 className="mb-2.5 font-display text-lg leading-none font-bold tracking-wide text-blue-800 uppercase">
            Keepere
          </h3>
          <div className="grid min-h-9 grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-1 sm:gap-1.5">
            {setup.goalies.map(chip)}
          </div>
        </div>
      )}
    </div>
  )
}
