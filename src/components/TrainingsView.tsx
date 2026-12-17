import { useMemo, useState } from 'react'
import { generateLines, setupAsText } from '../lines'
import { createShareLink } from '../share'
import type React from 'react'
import type { AppData, LineMode, LineSetup, Player, Training } from '../types'
import { JerseySheet } from './JerseySheet'
import { LinesBoard } from './LinesBoard'
import { Button, Card } from './ui'

type Props = {
  data: AppData
  update: (fn: (d: AppData) => AppData) => void
}

const MODES: { id: LineMode; label: string; help: string }[] = [
  {
    id: 'balanced',
    label: 'Like lag',
    help: 'Lagene blir så jevne som mulig.',
  },
  {
    id: 'level',
    label: 'Nivådelt',
    help: 'Nivåer der to jevne lag på samme nivå møtes.',
  },
  { id: 'random', label: 'Tilfeldig', help: 'Helt tilfeldig fordeling.' },
  {
    id: 'match',
    label: 'Kamplag',
    help: 'Gul, Blå, Rød og Hvit – som i kamp.',
  },
]

const PRESETS: { label: string; mode: LineMode; count: number }[] = [
  { label: 'Kamplag', mode: 'match', count: 4 },
  { label: '4 like lag', mode: 'balanced', count: 4 },
  { label: '4 nivåer (gul/blå + hvit/svart)', mode: 'level', count: 4 },
  { label: '2 nivåer (gul/blå + hvit/svart)', mode: 'level', count: 2 },
  { label: '2 like lag', mode: 'balanced', count: 2 },
]

const today = () => new Date().toISOString().slice(0, 10)

const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('nb-NO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

export function TrainingsView({ data, update }: Props) {
  const sorted = useMemo(() => [...data.trainings].sort((a, b) => b.date.localeCompare(a.date)), [data.trainings])
  const [selectedId, setSelectedId] = useState<string | null>(sorted[0]?.id ?? null)
  const training = data.trainings.find((t) => t.id === selectedId) ?? null

  const createTraining = () => {
    const t: Training = {
      id: crypto.randomUUID(),
      date: today(),
      note: '',
      attendees: data.players.map((p) => p.id),
      goalies: data.players.filter((p) => p.position === 'K').map((p) => p.id),
    }
    update((d) => ({ ...d, trainings: [...d.trainings, t] }))
    setSelectedId(t.id)
  }

  const deleteTraining = (t: Training) => {
    if (!confirm(`Slette treningen ${formatDate(t.date)}?`)) return
    update((d) => ({
      ...d,
      trainings: d.trainings.filter((x) => x.id !== t.id),
    }))
    setSelectedId(sorted.find((x) => x.id !== t.id)?.id ?? null)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
      <Card
        title="Treninger"
        actions={
          <Button variant="primary" onClick={createTraining}>
            + Ny
          </Button>
        }
      >
        {sorted.length === 0 ? (
          <p className="text-sm text-slate-500">Ingen treninger ennå. Trykk «+ Ny» for å starte.</p>
        ) : (
          <ul className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
            {sorted.map((t) => (
              <li key={t.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                    t.id === selectedId ? 'bg-blue-700 text-white' : 'hover:bg-slate-100'
                  }`}
                >
                  <div className="font-medium capitalize">{formatDate(t.date)}</div>
                  <div className={`text-xs ${t.id === selectedId ? 'text-blue-100' : 'text-slate-500'}`}>
                    {t.attendees.length} spillere{t.note ? ` · ${t.note}` : ''}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {training ? (
        <TrainingDetail key={training.id} training={training} data={data} update={update} onDelete={deleteTraining} />
      ) : (
        <Card>
          <p className="text-sm text-slate-500">Velg eller opprett en trening.</p>
        </Card>
      )}
    </div>
  )
}

function TrainingDetail({
  training,
  data,
  update,
  onDelete,
}: Props & { training: Training; onDelete: (t: Training) => void }) {
  const { skills } = data
  const [mode, setMode] = useState<LineMode>(training.lineSetup?.mode ?? 'balanced')
  const [lineCount, setLineCount] = useState(training.lineSetup?.lineCount ?? 4)
  const [basis, setBasis] = useState(
    training.lineSetup?.basis ?? (skills.length > 1 ? 'avg' : (skills[0]?.id ?? 'avg')),
  )
  const [usePositions, setUsePositions] = useState(training.lineSetup?.usePositions ?? false)
  const [showRatings, setShowRatings] = useState(true)
  const [copied, setCopied] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)
  const [shareRatings, setShareRatings] = useState(true)

  const copyShareLink = async () => {
    const url = await createShareLink(training, data, shareRatings)
    await navigator.clipboard.writeText(url)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
  }

  const playersById = useMemo(() => new Map(data.players.map((p) => [p.id, p])), [data.players])
  const players = useMemo(() => [...data.players].sort((a, b) => a.name.localeCompare(b.name, 'nb')), [data.players])
  const attending = new Set(training.attendees)

  const patch = (fn: (t: Training) => Training) =>
    update((d) => ({
      ...d,
      trainings: d.trainings.map((t) => (t.id === training.id ? fn(t) : t)),
    }))

  const goalies = (training.goalies ?? data.players.filter((p) => p.position === 'K').map((p) => p.id)).filter((id) =>
    attending.has(id),
  )
  const goalieSet = new Set(goalies)
  const [dragId, setDragId] = useState<string | null>(null)

  const toggle = (id: string) =>
    patch((t) => ({
      ...t,
      attendees: t.attendees.includes(id) ? t.attendees.filter((x) => x !== id) : [...t.attendees, id],
      goalies: goalies.filter((x) => x !== id),
    }))

  const setGoalie = (id: string, on: boolean) =>
    patch((t) => ({
      ...t,
      attendees: t.attendees.includes(id) ? t.attendees : [...t.attendees, id],
      goalies: on ? [...goalies.filter((x) => x !== id), id] : goalies.filter((x) => x !== id),
    }))

  const dragProps = (id: string) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      e.dataTransfer.setData('text/plain', id)
      e.dataTransfer.effectAllowed = 'move'
      setDragId(id)
    },
    onDragEnd: () => setDragId(null),
  })

  const dropTo = (on: boolean) => ({
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      const id = e.dataTransfer.getData('text/plain')
      if (id && playersById.has(id)) setGoalie(id, on)
      setDragId(null)
    },
  })

  const generate = (m: LineMode = mode, count: number = lineCount) => {
    setMode(m)
    setLineCount(count)
    // Keepere for denne treningen holdes utenfor inndelingen
    const att = training.attendees
      .map((id) => playersById.get(id))
      .filter((p) => p !== undefined)
      .map(
        (p) =>
          ({
            ...p,
            position: goalieSet.has(p.id) ? 'K' : p.position === 'K' ? 'A' : p.position,
          }) as Player,
      )
    const setup = generateLines(att, skills, {
      mode: m,
      lineCount: count,
      basis,
      usePositions,
    })
    patch((t) => ({ ...t, lineSetup: setup }))
  }

  const setSetup = (s: LineSetup) => patch((t) => ({ ...t, lineSetup: s }))

  const setup = training.lineSetup
  const outOfSync =
    setup &&
    (() => {
      const inSetup = new Set([...setup.goalies, ...setup.lines.flatMap((l) => [...l.forwards, ...l.backs])])
      const goaliesChanged = setup.goalies.length !== goalies.length || setup.goalies.some((id) => !goalieSet.has(id))
      return goaliesChanged || inSetup.size !== attending.size || [...attending].some((id) => !inSetup.has(id))
    })()

  const printJerseys = () => {
    const prev = document.title
    document.title = `Drakter ${training.date}`
    window.print()
    document.title = prev
  }

  const copyText = async () => {
    if (!setup) return
    const text = setupAsText(setup, (id) => playersById.get(id)?.name ?? '?', `Lag ${formatDate(training.date)}`)
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="space-y-4">
      <Card
        title="Trening"
        actions={
          <Button variant="danger" onClick={() => onDelete(training)}>
            Slett trening
          </Button>
        }
      >
        <div className="flex flex-wrap gap-3">
          <label className="text-sm">
            <span className="mb-1 block text-slate-500">Dato</span>
            <input
              type="date"
              className="rounded-lg border border-slate-300 px-3 py-1.5"
              value={training.date}
              onChange={(e) => e.target.value && patch((t) => ({ ...t, date: e.target.value }))}
            />
          </label>
          <label className="min-w-48 flex-1 text-sm">
            <span className="mb-1 block text-slate-500">Notat</span>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5"
              placeholder="f.eks. istid 18:00, hall B"
              value={training.note}
              onChange={(e) => patch((t) => ({ ...t, note: e.target.value }))}
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-sm">
          <Button onClick={copyShareLink} disabled={attending.size === 0}>
            {linkCopied ? 'Lenke kopiert ✓' : '🔗 Kopier delingslenke'}
          </Button>
          <label className="flex items-center gap-2 text-slate-600">
            <input type="checkbox" checked={shareRatings} onChange={(e) => setShareRatings(e.target.checked)} />
            Ta med nivå
          </label>
          <span className="text-xs text-slate-500">
            Send lenken til andre trenere. Treningen ligger kun i lenken – ingenting lagres på nett.
          </span>
        </div>
      </Card>

      <Card
        title={
          <>
            Oppmøte{' '}
            <span className="font-normal text-slate-500">
              ({attending.size} av {players.length})
            </span>
          </>
        }
        actions={
          <>
            <Button onClick={() => patch((t) => ({ ...t, attendees: players.map((p) => p.id) }))}>Alle</Button>
            <Button onClick={() => patch((t) => ({ ...t, attendees: [], goalies: [] }))}>Ingen</Button>
          </>
        }
      >
        <div
          className={`grid grid-cols-2 gap-1.5 rounded-lg sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 ${
            dragId && goalieSet.has(dragId) ? 'outline-2 outline-offset-4 outline-blue-300 outline-dashed' : ''
          }`}
          {...dropTo(false)}
        >
          {players
            .filter((p) => !goalieSet.has(p.id))
            .map((p) => {
              const on = attending.has(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggle(p.id)}
                  {...dragProps(p.id)}
                  className={`flex cursor-grab items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm transition ${
                    dragId === p.id ? 'opacity-40 ' : ''
                  }${
                    on
                      ? 'border-emerald-500 bg-emerald-50 font-medium text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-500 hover:border-slate-400'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                      on ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300'
                    }`}
                  >
                    {on && '✓'}
                  </span>
                  <span className="truncate">{p.name}</span>
                </button>
              )
            })}
        </div>

        <div
          className={`mt-4 rounded-xl border-2 border-dashed p-3 transition ${
            dragId && !goalieSet.has(dragId) ? 'border-amber-400 bg-amber-100' : 'border-amber-200 bg-amber-50'
          }`}
          {...dropTo(true)}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-amber-900">🥅 Keeper ({goalies.length})</h3>
            <select
              className="rounded-md border border-amber-300 bg-white px-2 py-1 text-sm"
              value=""
              onChange={(e) => e.target.value && setGoalie(e.target.value, true)}
            >
              <option value="">+ Velg keeper…</option>
              {players
                .filter((p) => attending.has(p.id) && !goalieSet.has(p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </div>
          {goalies.length === 0 ? (
            <p className="text-xs text-amber-800/70">
              Dra spillere hit (eller velg i lista). Keepere deles ikke inn i lag.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {goalies.map((id) => (
                <span
                  key={id}
                  {...dragProps(id)}
                  className={`flex cursor-grab items-center gap-1.5 rounded-lg border border-amber-400 bg-white py-1.5 pr-1.5 pl-2.5 text-sm font-medium ${
                    dragId === id ? 'opacity-40' : ''
                  }`}
                >
                  {playersById.get(id)?.name ?? '?'}
                  <button
                    type="button"
                    aria-label="Fjern som keeper"
                    className="rounded px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    onClick={() => setGoalie(id, false)}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Card title="Del inn i lag">
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 text-sm text-slate-500">Hurtigvalg</div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <Button
                  key={p.label}
                  variant="secondary"
                  disabled={attending.size === 0}
                  onClick={() => generate(p.mode, p.count)}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>
          <hr className="border-slate-100" />
          <div className="text-sm text-slate-500">Eller velg selv</div>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  mode === m.id
                    ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                    : 'border-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="text-sm font-semibold">{m.label}</div>
                <div className="text-xs text-slate-500">{m.help}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-4 text-sm">
            {mode !== 'match' && (
              <label>
                <span className="mb-1 block text-slate-500">{mode === 'level' ? 'Antall nivåer' : 'Antall lag'}</span>
                <div className="inline-flex overflow-hidden rounded-lg border border-slate-300">
                  {[2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setLineCount(n)}
                      className={`w-9 py-1.5 ${lineCount === n ? 'bg-blue-700 text-white' : 'bg-white hover:bg-slate-50'}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </label>
            )}
            {skills.length > 1 && (
              <label>
                <span className="mb-1 block text-slate-500">Basert på</span>
                <select
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                  value={basis}
                  onChange={(e) => setBasis(e.target.value)}
                >
                  <option value="avg">Snitt av alle ferdigheter</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex items-center gap-2 pb-1.5">
              <input type="checkbox" checked={usePositions} onChange={(e) => setUsePositions(e.target.checked)} />
              Del i forwards/backer
            </label>
            <span className="text-xs text-slate-500">
              {mode === 'match'
                ? 'Lagene følger kamplagene på spillersiden'
                : `≈ ${Math.round((attending.size / (mode === 'level' ? lineCount * 2 : lineCount)) * 10) / 10} per lag`}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => generate()} disabled={attending.size === 0}>
              {setup ? '↻ Del inn på nytt' : 'Del inn'}
            </Button>
            {setup && (
              <>
                <Button onClick={() => setShowRatings((v) => !v)}>{showRatings ? 'Skjul nivå' : 'Vis nivå'}</Button>
                <Button onClick={copyText}>{copied ? 'Kopiert ✓' : 'Kopier som tekst'}</Button>
                <Button onClick={printJerseys}>🖨️ Drakter (PDF)</Button>
                <Button variant="ghost" onClick={() => patch((t) => ({ ...t, lineSetup: undefined }))}>
                  Fjern
                </Button>
              </>
            )}
          </div>

          {outOfSync && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Oppmøte eller keepere er endret etter at lagene ble laget. Trykk «Del inn på nytt» for å oppdatere.
            </p>
          )}

          {setup && (
            <JerseySheet
              setup={setup}
              playersById={playersById}
              title={`Drakter – ${formatDate(training.date)}`}
              note={training.note}
            />
          )}

          {setup && (
            <LinesBoard
              setup={setup}
              playersById={playersById}
              skills={skills}
              showRatings={showRatings}
              onChange={setSetup}
            />
          )}
        </div>
      </Card>
    </div>
  )
}
