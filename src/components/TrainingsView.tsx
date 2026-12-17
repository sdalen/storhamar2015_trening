import { useMemo, useState } from 'react'
import { generateLines, orderUnansweredLast, setupAsText } from '../lines'
import { createShareLink } from '../share'
import type React from 'react'
import type { AppData, LineMode, LineSetup, Player, Training } from '../types'
import { STAFF_ROLES } from '../types'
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

const STAFF_DND = 'application/x-staff'

type StaffStatus = 'kommer' | 'ubesvart' | 'ikke'

const STAFF_ZONES: { status: StaffStatus; label: string; empty: string; box: string; title: string; chip: string }[] = [
  {
    status: 'kommer',
    label: '✅ Kommer',
    empty: 'Ingen har meldt seg.',
    box: 'border-emerald-200 bg-emerald-50/40',
    title: 'text-emerald-900',
    chip: 'border-emerald-500 bg-emerald-50 text-emerald-900',
  },
  {
    status: 'ubesvart',
    label: '❔ Ubesvart',
    empty: 'Alle har svart.',
    box: 'border-sky-200 bg-sky-50/40',
    title: 'text-sky-900',
    chip: 'border-sky-400 bg-white italic text-sky-900',
  },
  {
    status: 'ikke',
    label: '❌ Avslått',
    empty: 'Ingen har avslått.',
    box: 'border-slate-200 bg-slate-50',
    title: 'text-slate-600',
    chip: 'border-slate-200 bg-white text-slate-500',
  },
]

type Status = 'kommer' | 'ubesvart' | 'ikke' | 'keeper'

const ZONES: {
  status: Status
  label: string
  empty: string
  box: string
  target: string
  title: string
  chip: string
}[] = [
  {
    status: 'kommer',
    label: '✅ Kommer',
    empty: 'Ingen har meldt seg på.',
    box: 'border-emerald-200 bg-emerald-50/40',
    target: 'border-dashed border-emerald-400 bg-emerald-100',
    title: 'text-emerald-900',
    chip: 'border-emerald-500 bg-emerald-50 font-medium text-emerald-900',
  },
  {
    status: 'ubesvart',
    label: '❔ Ubesvart',
    empty: 'Dra spillere hit som ikke har svart.',
    box: 'border-sky-200 bg-sky-50/40',
    target: 'border-dashed border-sky-400 bg-sky-100',
    title: 'text-sky-900',
    chip: 'border-sky-400 bg-white font-semibold italic text-sky-900',
  },
  {
    status: 'keeper',
    label: '🥅 Keeper',
    empty: 'Dra keepere hit. Keepere deles ikke inn i lag.',
    box: 'border-yellow-300 bg-yellow-100',
    target: 'border-dashed border-yellow-500 bg-yellow-200',
    title: 'text-amber-900',
    chip: 'border-amber-400 bg-white font-medium',
  },
  {
    status: 'ikke',
    label: '❌ Avslått',
    empty: 'Ingen har avslått.',
    box: 'border-slate-200 bg-slate-50',
    target: 'border-dashed border-slate-400 bg-slate-100',
    title: 'text-slate-600',
    chip: 'border-slate-200 bg-white text-slate-500',
  },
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
      staffComing: (data.staff ?? []).map((s) => s.id),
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

  const unanswered = (training.unanswered ?? []).filter((id) => attending.has(id) && !goalieSet.has(id))
  const unansweredSet = new Set(unanswered)

  const statusOf = (id: string): Status =>
    goalieSet.has(id) ? 'keeper' : unansweredSet.has(id) ? 'ubesvart' : attending.has(id) ? 'kommer' : 'ikke'

  /** Flytter en spiller til en oppmøtestatus. `attendees` = alle som deltar i inndelingen (kommer, ubesvart, keeper). */
  const setStatus = (id: string, status: Status) =>
    patch((t) => {
      const without = (ids: string[]) => ids.filter((x) => x !== id)
      const inAttendees = status !== 'ikke'
      return {
        ...t,
        attendees: inAttendees ? [...without(t.attendees), id] : without(t.attendees),
        goalies: status === 'keeper' ? [...without(goalies), id] : without(goalies),
        unanswered: status === 'ubesvart' ? [...without(unanswered), id] : without(unanswered),
      }
    })

  const setAll = (status: Status) =>
    patch((t) => {
      const ids = players.map((p) => p.id)
      const keep = status === 'ikke' ? [] : goalies
      return {
        ...t,
        attendees: status === 'ikke' ? [] : ids,
        goalies: keep,
        unanswered: status === 'ubesvart' ? ids.filter((id) => !keep.includes(id)) : [],
      }
    })

  const dragProps = (id: string) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      e.dataTransfer.setData('text/plain', id)
      e.dataTransfer.effectAllowed = 'move'
      setDragId(id)
    },
    onDragEnd: () => setDragId(null),
  })

  const dropTo = (status: Status) => ({
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      const id = e.dataTransfer.getData('text/plain')
      if (id && playersById.has(id)) setStatus(id, status)
      setDragId(null)
    },
  })

  const zone = (status: Status) => ZONES.find((z) => z.status === status)!

  /** Ett oppmøtefelt. `aside` legges til høyre (brukes for keeper inni «Kommer»). */
  const zoneBox = (z: (typeof ZONES)[number], cols: string, aside: React.ReactNode = null, nested = false) => {
    const ids = players.filter((p) => statusOf(p.id) === z.status).map((p) => p.id)
    const isTarget = dragId !== null && statusOf(dragId) !== z.status
    const drop = dropTo(z.status)
    return (
      <div
        key={z.status}
        className={`rounded-xl border-2 p-3 transition ${isTarget ? z.target : z.box}`}
        onDragOver={drop.onDragOver}
        onDrop={(e) => {
          if (nested) e.stopPropagation()
          drop.onDrop(e)
        }}
      >
        <div className={aside ? 'flex flex-col gap-3 lg:flex-row' : ''}>
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className={`text-sm font-semibold ${z.title}`}>
                {z.label} ({ids.length})
              </h3>
              {z.status !== 'kommer' && (
                <select
                  className="max-w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
                  value=""
                  onChange={(e) => e.target.value && setStatus(e.target.value, z.status)}
                >
                  <option value="">+ Flytt hit…</option>
                  {players
                    .filter((p) => statusOf(p.id) !== z.status)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              )}
            </div>
            {ids.length === 0 ? (
              <p className="text-xs text-slate-400">{z.empty}</p>
            ) : (
              <div className={`grid gap-1.5 ${cols}`}>
                {ids.map((id) => {
                  const checked = z.status === 'kommer' || z.status === 'keeper'
                  return (
                    <button
                      key={id}
                      type="button"
                      {...dragProps(id)}
                      onClick={() => setStatus(id, z.status === 'kommer' ? 'ikke' : 'kommer')}
                      title={z.status === 'kommer' ? 'Trykk: avslått' : 'Trykk: kommer'}
                      className={`flex cursor-grab items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm transition ${
                        dragId === id ? 'opacity-40 ' : ''
                      }${z.chip}`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                          checked ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked ? '✓' : z.status === 'ubesvart' ? '?' : ''}
                      </span>
                      <span className="truncate">{playersById.get(id)?.name ?? '?'}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          {aside}
        </div>
      </div>
    )
  }

  const ROLE_ORDER = Object.keys(STAFF_ROLES)
  const staff = [...(data.staff ?? [])].sort(
    (a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || a.name.localeCompare(b.name, 'nb'),
  )
  // Ikke satt = alle kommer
  const staffComing = new Set(training.staffComing ?? staff.map((st) => st.id))
  const [staffDrag, setStaffDrag] = useState<string | null>(null)
  const staffUnanswered = new Set((training.staffUnanswered ?? []).filter((id) => staffComing.has(id)))
  const staffStatus = (id: string): StaffStatus =>
    staffUnanswered.has(id) ? 'ubesvart' : staffComing.has(id) ? 'kommer' : 'ikke'
  /** `staffComing` = kommer + ubesvart; `staffUnanswered` ⊆ staffComing */
  const setStaffStatus = (id: string, status: StaffStatus) =>
    patch((t) => {
      const coming = [...staffComing].filter((x) => x !== id)
      const unanswered = [...staffUnanswered].filter((x) => x !== id)
      return {
        ...t,
        staffComing: status === 'ikke' ? coming : [...coming, id],
        staffUnanswered: status === 'ubesvart' ? [...unanswered, id] : unanswered,
      }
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
    const text = setupAsText(
      orderUnansweredLast(setup, unansweredSet),
      (id) => (playersById.get(id)?.name ?? '?') + (unansweredSet.has(id) ? ' (ikke svart)' : ''),
      `Lag ${formatDate(training.date)}`,
    )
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
              ({attending.size - unanswered.length} kommer · {unanswered.length} ubesvart)
            </span>
          </>
        }
        actions={
          <>
            <Button onClick={() => setAll('kommer')}>Alle kommer</Button>
            <Button onClick={() => setAll('ubesvart')}>Alle ubesvart</Button>
            <Button onClick={() => setAll('ikke')}>Ingen</Button>
          </>
        }
      >
        <p className="mb-3 text-xs text-slate-500">
          Dra spillere mellom feltene, eller trykk for å hake av/på. Ubesvarte tas med i inndelingen, men står sist på
          laget med uthevet skrift.
        </p>
        <div className="space-y-3">
          {zoneBox(
            zone('kommer'),
            'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4',
            <div className="w-full shrink-0 lg:w-64">
              {zoneBox(zone('keeper'), 'grid-cols-2 lg:grid-cols-1', null, true)}
            </div>,
          )}
          {zoneBox(zone('ubesvart'), 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6')}
          {zoneBox(zone('ikke'), 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6')}
        </div>
      </Card>

      <Card
        title={
          <>
            Trenere og støtteapparat{' '}
            <span className="font-normal text-slate-500">
              ({staffComing.size - staffUnanswered.size} kommer · {staffUnanswered.size} ubesvart)
            </span>
          </>
        }
      >
        <div className="grid gap-3 md:grid-cols-3">
          {STAFF_ZONES.map((z) => {
            const list = staff.filter((st) => staffStatus(st.id) === z.status)
            const isTarget = staffDrag !== null && staffStatus(staffDrag) !== z.status
            return (
              <div
                key={z.status}
                className={`rounded-xl border-2 p-3 transition ${isTarget ? 'border-dashed border-blue-400 bg-blue-50' : z.box}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const id = e.dataTransfer.getData(STAFF_DND)
                  if (id) setStaffStatus(id, z.status)
                  setStaffDrag(null)
                }}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className={`text-sm font-semibold ${z.title}`}>
                    {z.label} ({list.length})
                  </h3>
                  {z.status !== 'kommer' && (
                    <select
                      className="max-w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
                      value=""
                      onChange={(e) => e.target.value && setStaffStatus(e.target.value, z.status)}
                    >
                      <option value="">+ Flytt hit…</option>
                      {staff
                        .filter((st) => staffStatus(st.id) !== z.status)
                        .map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                    </select>
                  )}
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-slate-400">{z.empty}</p>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    {list.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(STAFF_DND, st.id)
                          e.dataTransfer.effectAllowed = 'move'
                          setStaffDrag(st.id)
                        }}
                        onDragEnd={() => setStaffDrag(null)}
                        onClick={() => setStaffStatus(st.id, z.status === 'kommer' ? 'ikke' : 'kommer')}
                        title={z.status === 'kommer' ? 'Trykk: avslått' : 'Trykk: kommer'}
                        className={`flex cursor-grab items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition ${
                          staffDrag === st.id ? 'opacity-40 ' : ''
                        }${z.chip}`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                            z.status === 'kommer'
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {z.status === 'kommer' ? '✓' : z.status === 'ubesvart' ? '?' : ''}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{st.name}</span>
                          <span className="block truncate text-xs opacity-70">{STAFF_ROLES[st.role]}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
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
              unanswered={unansweredSet}
              note={training.note}
            />
          )}

          {setup && (
            <LinesBoard
              setup={setup}
              playersById={playersById}
              skills={skills}
              showRatings={showRatings}
              unanswered={unansweredSet}
              onChange={setSetup}
            />
          )}
        </div>
      </Card>
    </div>
  )
}
