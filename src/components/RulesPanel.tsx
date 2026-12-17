import { useState } from 'react'
import { impossibleRules, ruleViolation } from '../lines'
import type { LineSetup, Player, RuleKind, TeamRule } from '../types'
import { INPUT } from './theme'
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

  const chip = (p: Player | undefined, id: string, onRemove?: () => void) => (
    <span
      key={id}
      className={`inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white py-0.5 pr-2 pl-0.5 text-sm ${
        skaterIds.has(id) ? 'text-ink-900' : 'text-slate-400'
      }`}
    >
      <Jersey team={p?.team} label={p?.number ?? '–'} className="h-5 min-w-5 text-[11px]" />
      {p?.name ?? '(slettet)'}
      {onRemove && (
        <button
          type="button"
          aria-label="Fjern"
          className="ml-0.5 text-slate-400 hover:text-rose-600"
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
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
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
        <div className="space-y-4 border-t border-slate-200 px-4 pt-3 pb-4">
          {rules.length > 0 && (
            <ul className="divide-y divide-slate-200/70">
              {ordered.map((r) => {
                const reason = impossible.get(r.id)
                const st = reason ? { text: 'Ikke mulig å oppfylle', cls: 'font-semibold text-rose-700' } : status(r)
                return (
                  <li
                    key={r.id}
                    className={`flex flex-wrap items-center gap-2 py-2 ${
                      reason ? '-mx-2 my-1 rounded-lg border-0 bg-rose-100/80 px-2 ring-1 ring-rose-300 ring-inset' : ''
                    }`}
                  >
                    <label className="flex items-center" title={r.active === false ? 'Slå på' : 'Slå av'}>
                      <input
                        type="checkbox"
                        checked={r.active !== false}
                        onChange={(e) =>
                          setRules((rs) => rs.map((x) => (x.id === r.id ? { ...x, active: e.target.checked } : x)))
                        }
                      />
                    </label>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${KIND[r.kind].badge} ${
                        r.active === false ? 'opacity-40' : ''
                      }`}
                    >
                      {KIND[r.kind].label}
                    </span>
                    <span className={`flex flex-wrap gap-1 ${r.active === false ? 'opacity-40' : ''}`}>
                      {r.players.map((id) => chip(byId.get(id), id))}
                    </span>
                    <span className={`ml-auto text-right text-xs ${st.cls}`}>
                      {st.text}
                      {reason && <span className="block font-normal text-rose-600">{reason}</span>}
                    </span>
                    <Button
                      variant="ghost"
                      className="h-7 px-2"
                      aria-label="Slett regel"
                      onClick={() => setRules((rs) => rs.filter((x) => x.id !== r.id))}
                    >
                      ✕
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}

          <div className="space-y-2.5 rounded-lg border border-dashed border-slate-300 bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                value={kind}
                onChange={setKind}
                options={[
                  { value: 'apart', label: 'Ikke sammen' },
                  { value: 'together', label: 'Sammen' },
                ]}
              />
              <select
                className={`${INPUT} py-1.5`}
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
            {picked.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {picked.map((id) => chip(byId.get(id), id, () => setPicked((p) => p.filter((x) => x !== id))))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {kind === 'apart'
                  ? 'Velg spillere som skal fordeles på hvert sitt lag.'
                  : 'Velg spillere som skal være på samme lag.'}{' '}
                Reglene gjelder bare denne treningen, og ikke for kamplag.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
