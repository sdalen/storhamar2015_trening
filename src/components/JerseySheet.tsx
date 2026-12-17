import { createPortal } from 'react-dom'
import { teamName } from '../lines'
import type { LineSetup, Player, TeamColor } from '../types'

type Props = {
  setup: LineSetup
  playersById: Map<string, Player>
  title: string
  note: string
  unanswered?: Set<string>
}

const SWATCH: Record<TeamColor, string> = {
  gul: 'bg-yellow-300 text-yellow-950',
  bla: 'bg-blue-600 text-white',
  rod: 'bg-red-700 text-white',
  hvit: 'bg-white text-slate-900 border-2 border-slate-400',
  svart: 'bg-slate-900 text-white',
}

/**
 * Utskriftsark for draktutdeling: lag gruppert per kamp med farge, uten nivå eller vurderinger.
 * Rendres kun ved utskrift (print:block); resten av appen skjules med print:hidden.
 */
export function JerseySheet({ setup, playersById, title, note, unanswered }: Props) {
  const name = (id: string) => playersById.get(id)?.name ?? '?'
  const names = (ids: string[]) => ids.map(name).sort((a, b) => a.localeCompare(b, 'nb'))
  /** Svarte først (alfabetisk), deretter ubesvarte (alfabetisk) */
  const teamIds = (ids: string[]) =>
    [...ids].sort(
      (a, b) =>
        Number(!!unanswered?.has(a)) - Number(!!unanswered?.has(b)) || name(a).localeCompare(name(b), 'nb'),
    )

  const teamBox = (i: number) => {
    const line = setup.lines[i]
    if (!line) return null
    const color = setup.colors?.[i]
    const list = teamIds([...line.forwards, ...line.backs])
    return (
      <section key={i} className="break-inside-avoid overflow-hidden rounded-xl border border-slate-300">
        <h3
          className={`flex items-center justify-between px-4 py-2 text-lg font-bold ${color ? SWATCH[color] : 'bg-slate-200'}`}
        >
          <span>{teamName(setup, i)}</span>
          <span className="text-sm font-normal">{list.length} drakter</span>
        </h3>
        <ol className="list-inside list-decimal space-y-0.5 px-4 py-2">
          {list.map((id) => (
            <li key={id} className={unanswered?.has(id) ? 'font-bold italic' : ''}>
              {name(id)}
              {unanswered?.has(id) && ' (ikke svart)'}
            </li>
          ))}
        </ol>
      </section>
    )
  }

  const goalies = names(setup.goalies)

  return createPortal(
    <div className="hidden p-6 text-slate-900 [print-color-adjust:exact] print:block">
      <h1 className="text-2xl font-bold">{title}</h1>
      {note && <p className="mt-1 text-slate-600">{note}</p>}
      {setup.levels ? (
        <div className="mt-4 space-y-4">
          {Array.from({ length: setup.levels }, (_, k) => (
            <div key={k} className="break-inside-avoid">
              <h2 className="mb-2 text-lg font-semibold">
                {teamName(setup, 2 * k)} mot {teamName(setup, 2 * k + 1)}
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {teamBox(2 * k)}
                {teamBox(2 * k + 1)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4">{setup.lines.map((_, i) => teamBox(i))}</div>
      )}
      {goalies.length > 0 && (
        <section className="mt-4 break-inside-avoid overflow-hidden rounded-xl border border-slate-300">
          <h2 className="flex items-center justify-between bg-amber-200 px-4 py-2 text-lg font-bold">
            <span>Keeper</span>
            <span className="text-sm font-normal">{goalies.length}</span>
          </h2>
          <p className="px-4 py-2">{goalies.join(', ')}</p>
        </section>
      )}
    </div>,
    document.body,
  )
}
