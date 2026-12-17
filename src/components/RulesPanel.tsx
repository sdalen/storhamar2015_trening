import { useState } from 'react'
import { impossibleRules, ruleViolation } from '../lines'
import type { LineSetup, Player, RuleKind, TeamRule } from '../types'
import { INPUT, useTeamTint } from './theme'
import { Button, Jersey, Segmented } from './ui'

type Props = {
  players: Player[]
  rules: TeamRule[]
  setRules: (fn: (r: TeamRule[]) => TeamRule[]) => void
  /** Spillere som deltar i inndelingen (ikke keepere). */
  skaterIds: Set<string>
  setup?: LineSetup
  /** Antall lag med valgt inndeling (null = kamplag, regler gjelder ikke). */
  teamCount: number | null
}

const KIND: Record<RuleKind, { label: string; badge: string }> = {
  together: { label: 'Sammen', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  apart: { label: 'Ikke sammen', badge: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
}

/** Regler for hvem som skal / ikke skal være på samme lag. Gjelder bare denne treningen. */
export function RulesPanel({ players: allPlayers, rules, setRules, skaterIds, setup, teamCount }: Props) {
  const [open, setOpen] = useState(rules.length > 0)
  const [kind, setKind] = useState<RuleKind>('apart')
  const [picked, setPicked] = useState<string[]>([])

  const byId = new Map(allPlayers.map((p) => [p.id, p]))
  const players = [...allPlayers].sort((a, b) => a.name.localeCompare(b.name, 'nb'))
  const activeCount = rules.filter((r) => r.active !== false).length
  const impossible =
    teamCount === null
      ? new Map<string, string>()
      : impossibleRules(rules, skaterIds, teamCount, skaterIds.size, (id) => byId.get(id)?.name ?? '?')
  // Umulige regler nederst
  const ordered = [...rules].sort((a, b) => Number(impossible.has(a.id)) - Number(impossible.has(b.id)))

  const addRule = () => {
    if (picked.length < 2) return
    setRules((r) => [...r, { id: crypto.randomUUID(), kind, players: picked }])
    setPicked([])
  }

  const status = (r: TeamRule) => {
    const present = r.players.filter((id) => skaterIds.has(id))
    if (r.active === false) return { text: 'Av', cls: 'text-slate-400' }
    if (present.length < 2) return { text: 'Under 2 til stede', cls: 'text-slate-400' }
    if (!setup || setup.mode === 'match') return { text: `${present.length} til stede`, cls: 'text-slate-500' }
    return ruleViolation(setup.lines, r) === 0
      ? { text: '✓ Oppfylt', cls: 'text-emerald-700' }
      : { text: '✗ Brutt', cls: 'font-semibold text-rose-600' }
  }

  const tint = useTeamTint()
  const chip = (p: Player | undefined, id: string, onRemove?: () => void) => (
    <span
      key={id}
      title={p?.name}
      className={`flex min-w-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white py-0.5 pr-1.5 pl-0.5 text-sm ${
        skaterIds.has(id) ? 'text-ink-900' : 'text-slate-400'
      } ${tint(p?.team)}`}
    >
      <Jersey team={p?.team} label={p?.number ?? '–'} className="h-5 min-w-5 text-[11px]" />
      <span className="min-w-0 flex-1 truncate">{p?.name ?? '(slettet)'}</span>
      {onRemove && (
        <button
          type="button"
          aria-label="Fjern"
          className="shrink-0 px-0.5 text-slate-400 hover:text-rose-600"
          onClick={onRemove}
        >
          ✕
        </button>
      )}
    </span>
  )

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left sm:px-4"
      >
        <span>
          <span className="font-display text-base font-bold tracking-wide text-ink-900 uppercase">
            Regler for lagene
          </span>
          <span className="ml-2 text-sm text-slate-500">
            {rules.length === 0 ? 'Hvem skal / skal ikke være på lag sammen' : `${activeCount} av ${rules.length} på`}
          </span>
        </span>
        <span className={`text-slate-400 transition ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-200 px-3 pt-2 pb-3 sm:px-4 sm:pb-4">
          {rules.length > 0 && (
            <ul className="divide-y divide-slate-200/70">
              {ordered.map((r) => {
                const reason = impossible.get(r.id)
                const st = reason ? { text: 'Ikke mulig å oppfylle', cls: 'font-semibold text-rose-700' } : status(r)
                return (
                  <li
                    key={r.id}
                    className={`py-2.5 ${
                      reason ? '-mx-2 my-1 rounded-lg bg-rose-100/80 px-2 ring-1 ring-rose-300 ring-inset' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        title={r.active === false ? 'Slå på' : 'Slå av'}
                        checked={r.active !== false}
                        onChange={(e) =>
                          setRules((rs) => rs.map((x) => (x.id === r.id ? { ...x, active: e.target.checked } : x)))
                        }
                      />
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${KIND[r.kind].badge} ${
                          r.active === false ? 'opacity-40' : ''
                        }`}
                      >
                        {KIND[r.kind].label}
                      </span>
                      <span className={`ml-auto text-right text-xs ${st.cls}`}>{st.text}</span>
                      <Button
                        variant="ghost"
                        className="-mr-1 h-7 shrink-0 px-2"
                        aria-label="Slett regel"
                        onClick={() => setRules((rs) => rs.filter((x) => x.id !== r.id))}
                      >
                        ✕
                      </Button>
                    </div>
                    <div
                      className={`mt-2 pl-6 grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-1 ${r.active === false ? 'opacity-40' : ''}`}
                    >
                      {r.players.map((id) => chip(byId.get(id), id))}
                    </div>
                    {reason && <p className="mt-1.5 pl-6 text-xs text-rose-700">{reason}</p>}
                  </li>
                )
              })}
            </ul>
          )}

          <div className="space-y-2.5 rounded-lg border border-dashed border-slate-300 bg-white p-2.5 sm:p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Segmented
                className="w-full sm:w-auto"
                value={kind}
                onChange={setKind}
                options={[
                  { value: 'apart', label: 'Ikke sammen' },
                  { value: 'together', label: 'Sammen' },
                ]}
              />
              <div className="flex gap-2">
                <select
                  className={`${INPUT} min-w-0 flex-1 py-1.5`}
                  value=""
                  onChange={(e) => e.target.value && setPicked((p) => [...p, e.target.value])}
                >
                  <option value="">+ Legg til spiller…</option>
                  {players
                    .filter((p) => !picked.includes(p.id))
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.number !== undefined ? ` (${p.number})` : ''}
                      </option>
                    ))}
                </select>
                <Button variant="primary" disabled={picked.length < 2} onClick={addRule}>
                  Lagre regel
                </Button>
              </div>
            </div>
            {picked.length > 0 ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-1">
                {picked.map((id) => chip(byId.get(id), id, () => setPicked((p) => p.filter((x) => x !== id))))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {kind === 'apart'
                  ? 'Velg minst to som skal på hvert sitt lag.'
                  : 'Velg minst to som skal på samme lag.'}
              </p>
            )}
          </div>
          <p className="text-xs text-slate-400">Gjelder bare denne treningen. Brukes ikke for kamplag.</p>
        </div>
      )}
    </div>
  )
}
