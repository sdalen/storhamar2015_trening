import { useMemo, useState } from 'react'
import { generateLines, impossibleRules, ruleViolation } from '../lines'
import { createShareLink } from '../share'
import type React from 'react'
import type { AppData, LineMode, LineSetup, Player, Settings, StaffRole, Training } from '../types'
import { STAFF_ROLES } from '../types'
import { JerseySheet } from './JerseySheet'
import { LinesBoard } from './LinesBoard'
import { RulesPanel } from './RulesPanel'
import { SectionNav } from './SectionNav'
import { Button, Card, Jersey, Label, Note, Segmented, Toggle } from './ui'
import { INPUT, useTeamTint } from './theme'

type Props = {
  data: AppData
  update: (fn: (d: AppData) => AppData) => void
}

const MODES: { id: LineMode; label: string }[] = [
  { id: 'balanced', label: 'Like lag' },
  { id: 'level', label: 'Nivådelt' },
  { id: 'random', label: 'Tilfeldig' },
  { id: 'uneven', label: 'Ujevne lag' },
  { id: 'match', label: 'Kamplag' },
]

const PRESETS: { label: string; mode: LineMode; count: number }[] = [
  { label: '4 like lag', mode: 'balanced', count: 4 },
  { label: '4 nivåer', mode: 'level', count: 4 },
  { label: '2 nivåer', mode: 'level', count: 2 },
  { label: '2 like lag', mode: 'balanced', count: 2 },
]

const STAFF_DND = 'application/x-staff'

type StaffStatus = 'kommer' | 'ubesvart' | 'ikke'

const STAFF_GROUPS: { id: string; title: string; roles: StaffRole[]; hide: keyof Settings }[] = [
  { id: 'sek-trenere', title: 'Trenere', roles: ['hovedtrener', 'trener'], hide: 'hideCoaches' },
  { id: 'sek-stotte', title: 'Materialforvaltere', roles: ['materialforvalter'], hide: 'hideEquipment' },
]

const STAFF_ZONES: { status: StaffStatus; label: string; empty: string; box: string; title: string; chip: string }[] = [
  {
    status: 'kommer',
    label: 'Kommer',
    empty: 'Ingen har meldt seg.',
    box: 'border-emerald-200 bg-emerald-50/60',
    title: 'text-ink-900 before:bg-emerald-400',
    chip: 'border-slate-200 bg-white text-ink-900 hover:border-slate-400',
  },
  {
    status: 'ubesvart',
    label: 'Ubesvart',
    empty: 'Alle har svart.',
    box: 'border-yellow-300 bg-yellow-50',
    title: 'text-yellow-800 before:bg-yellow-400',
    chip: 'border-dashed border-yellow-400 bg-white italic text-slate-800 hover:border-yellow-500',
  },
  {
    status: 'ikke',
    label: 'Avslått',
    empty: 'Ingen har avslått.',
    box: 'border-rose-200 bg-rose-50/70',
    title: 'text-rose-800 before:bg-rose-400',
    chip: 'border-rose-200 bg-white/70 text-rose-900/50 hover:border-rose-300 hover:text-rose-900',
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
    label: 'Kommer',
    empty: 'Ingen har meldt seg på.',
    box: 'border-emerald-200 bg-emerald-50/60',
    target: 'border-dashed border-emerald-400 bg-emerald-50',
    title: 'text-ink-900 before:bg-emerald-400',
    chip: 'border-slate-200 bg-white font-medium text-ink-900 hover:border-slate-400',
  },
  {
    status: 'ubesvart',
    label: 'Ubesvart',
    empty: 'Dra spillere hit som ikke har svart.',
    box: 'border-yellow-300 bg-yellow-50',
    target: 'border-dashed border-yellow-400 bg-yellow-100',
    title: 'text-yellow-800 before:bg-yellow-400',
    chip: 'border-dashed border-yellow-400 bg-white font-medium italic text-slate-800 hover:border-yellow-500',
  },
  {
    status: 'keeper',
    label: 'Keeper',
    empty: 'Dra keepere hit. Keepere deles ikke inn i lag.',
    box: 'border-blue-200 bg-blue-50/70',
    target: 'border-dashed border-blue-400 bg-blue-100',
    title: 'text-blue-800 before:bg-blue-400',
    chip: 'border-blue-200 bg-white font-medium text-ink-900 hover:border-blue-400',
  },
  {
    status: 'ikke',
    label: 'Avslått',
    empty: 'Ingen har avslått.',
    box: 'border-rose-200 bg-rose-50/70',
    target: 'border-dashed border-rose-400 bg-rose-100',
    title: 'text-rose-800 before:bg-rose-400',
    chip: 'border-rose-200 bg-white/70 text-rose-900/50 hover:border-rose-300 hover:text-rose-900',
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
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-[calc(var(--header-h,64px)+16px)]">
        <Card
          title="Treninger"
          actions={
            <Button variant="primary" onClick={createTraining} className="h-8 px-3">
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
                    className={`relative w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${
                      t.id === selectedId
                        ? 'bg-gold-400/10 text-ink-900 ring-1 ring-gold-400/40 ring-inset'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-ink-900'
                    }`}
                  >
                    <div className="font-display text-base leading-5 font-bold tracking-wide uppercase">
                      {formatDate(t.date)}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {t.attendees.length} spillere{t.note ? ` · ${t.note}` : ''}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {training ? (
        <TrainingDetail key={training.id} training={training} data={data} update={update} onDelete={deleteTraining} />
      ) : (
        <Card>
          <p className="py-10 text-center text-sm text-slate-500">Velg eller opprett en trening.</p>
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
  const [linkCopied, setLinkCopied] = useState(false)
  const [shareRatings, setShareRatings] = useState(true)

  const copyShareLink = async () => {
    const url = await createShareLink(training, data, shareRatings)
    await navigator.clipboard.writeText(url)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
  }

  const tint = useTeamTint()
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
        className={`rounded-xl border p-3.5 transition ${isTarget ? z.target : z.box}`}
        onDragOver={drop.onDragOver}
        onDrop={(e) => {
          if (nested) e.stopPropagation()
          drop.onDrop(e)
        }}
      >
        <div className={aside ? 'flex flex-col gap-3 lg:flex-row' : ''}>
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3
                className={`flex items-center gap-2 font-display text-base font-bold tracking-wide uppercase before:size-2 before:rounded-full before:content-[''] ${z.title}`}
              >
                {z.label} <span className="text-slate-500 tabular-nums">{ids.length}</span>
              </h3>
              {z.status !== 'kommer' && (
                <select
                  className={`${INPUT} max-w-full py-1 text-xs`}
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
              <p className="text-xs text-slate-500">{z.empty}</p>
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
                      className={`flex cursor-grab items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-sm transition ${
                        dragId === id ? 'opacity-40 ' : ''
                      }${z.chip} ${tint(playersById.get(id)?.team)}`}
                    >
                      <Jersey
                        team={playersById.get(id)?.team}
                        label={playersById.get(id)?.number ?? '–'}
                        className={checked || z.status === 'ubesvart' ? '' : 'opacity-35'}
                      />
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

  const visibleStaffGroups = STAFF_GROUPS.filter((g) => !data.settings?.[g.hide])
  const skaterIds = new Set(training.attendees.filter((id) => !goalieSet.has(id)))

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
      rules: (() => {
        if (m === 'match') return []
        const active = (training.rules ?? []).filter((r) => r.active !== false)
        const teams = m === 'level' ? count * 2 : count
        const bad = impossibleRules(active, skaterIds, teams, skaterIds.size, (id) => playersById.get(id)?.name ?? '?')
        return active.filter((r) => !bad.has(r.id))
      })(),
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

  /** Hva som ikke lenger stemmer mellom valgene og lagene som er laget. */
  const staleReasons: string[] = []
  if (setup) {
    const modeLabel = (m: LineMode) => MODES.find((x) => x.id === m)?.label ?? m
    if (setup.mode !== mode)
      staleReasons.push(`Inndeling er «${modeLabel(mode)}», lagene er «${modeLabel(setup.mode)}»`)
    else if (mode !== 'match' && setup.lineCount !== lineCount)
      staleReasons.push(
        `${mode === 'level' ? 'Antall nivåer' : 'Antall lag'} er ${lineCount}, lagene har ${setup.lineCount}`,
      )
    if (setup.mode !== 'match' && skills.length > 1 && setup.basis !== basis) staleReasons.push('«Basert på» er endret')
    if (setup.usePositions !== usePositions) staleReasons.push('Forwards/backer er endret')
    if (outOfSync) staleReasons.push('Oppmøte eller keepere er endret')
    if (setup.mode !== 'match') {
      const active = (training.rules ?? []).filter((r) => r.active !== false)
      const bad = impossibleRules(
        active,
        skaterIds,
        setup.lines.length,
        skaterIds.size,
        (id) => playersById.get(id)?.name ?? '?',
      )
      const broken = active.filter((r) => !bad.has(r.id) && ruleViolation(setup.lines, r) > 0).length
      if (broken) staleReasons.push(broken === 1 ? '1 regel er brutt' : `${broken} regler er brutt`)
    }
  }
  const stale = staleReasons.length > 0

  const printJerseys = () => {
    const prev = document.title
    document.title = `Drakter ${training.date}`
    window.print()
    document.title = prev
  }

  return (
    <div className="space-y-5">
      <SectionNav
        sections={[
          { id: 'sek-trening', label: 'Trening' },
          { id: 'sek-oppmote', label: 'Oppmøte' },
          ...visibleStaffGroups.map((g) => ({ id: g.id, label: g.title })),
          { id: 'sek-del', label: 'Del inn i lag' },
          ...(setup ? [{ id: 'sek-lag', label: 'Lagene' }] : []),
        ]}
      />
      <Card
        id="sek-trening"
        title="Trening"
        actions={
          <Button variant="danger" onClick={() => onDelete(training)}>
            Slett trening
          </Button>
        }
      >
        <div className="flex flex-wrap gap-3">
          <label className="text-sm">
            <Label>Dato</Label>
            <input
              type="date"
              className={INPUT}
              value={training.date}
              onChange={(e) => e.target.value && patch((t) => ({ ...t, date: e.target.value }))}
            />
          </label>
          <label className="min-w-48 flex-1 text-sm">
            <Label>Notat</Label>
            <input
              className={`${INPUT} w-full`}
              placeholder="f.eks. istid 18:00, hall B"
              value={training.note}
              onChange={(e) => patch((t) => ({ ...t, note: e.target.value }))}
            />
          </label>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-4 text-sm">
          <Button onClick={copyShareLink} disabled={attending.size === 0}>
            {linkCopied ? 'Lenke kopiert ✓' : 'Kopier delingslenke'}
          </Button>
          <Toggle checked={shareRatings} onChange={setShareRatings} label="Ta med nivå" />
          <span className="text-xs text-slate-500">
            Send lenken til andre trenere. Treningen ligger kun i lenken – ingenting lagres på nett.
          </span>
        </div>
      </Card>

      <Card
        id="sek-oppmote"
        title="Oppmøte"
        description={`${attending.size - unanswered.length} kommer · ${unanswered.length} ubesvart · ${goalies.length} keepere`}
        actions={
          <>
            <Button onClick={() => setAll('kommer')}>Alle kommer</Button>
            <Button onClick={() => setAll('ubesvart')}>Alle ubesvart</Button>
            <Button onClick={() => setAll('ikke')}>Ingen</Button>
          </>
        }
      >
        <p className="mb-4 text-sm text-slate-500">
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

      {visibleStaffGroups.map((g) => {
        const members = staff.filter((st) => g.roles.includes(st.role))
        if (members.length === 0) return null
        const coming = members.filter((st) => staffStatus(st.id) !== 'ikke').length
        const unans = members.filter((st) => staffStatus(st.id) === 'ubesvart').length
        return (
          <Card key={g.id} id={g.id} title={g.title} description={`${coming - unans} kommer · ${unans} ubesvart`}>
            <div className="grid gap-3 md:grid-cols-3">
              {STAFF_ZONES.map((z) => {
                const list = members.filter((st) => staffStatus(st.id) === z.status)
                const isTarget = staffDrag !== null && staffStatus(staffDrag) !== z.status
                return (
                  <div
                    key={z.status}
                    className={`rounded-xl border p-3.5 transition ${isTarget ? 'border-dashed border-slate-300 bg-slate-50' : z.box}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      const id = e.dataTransfer.getData(STAFF_DND)
                      if (id) setStaffStatus(id, z.status)
                      setStaffDrag(null)
                    }}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <h3
                        className={`flex items-center gap-2 font-display text-base font-bold tracking-wide uppercase before:size-2 before:rounded-full before:content-[''] ${z.title}`}
                      >
                        {z.label} <span className="text-slate-500 tabular-nums">{list.length}</span>
                      </h3>
                      {z.status !== 'kommer' && (
                        <select
                          className={`${INPUT} max-w-full py-1 text-xs`}
                          value=""
                          onChange={(e) => e.target.value && setStaffStatus(e.target.value, z.status)}
                        >
                          <option value="">+ Flytt hit…</option>
                          {members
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
                      <p className="text-xs text-slate-500">{z.empty}</p>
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
                            className={`flex cursor-grab items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-sm transition ${
                              staffDrag === st.id ? 'opacity-40 ' : ''
                            }${z.chip}`}
                          >
                            <span
                              className={`flex size-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                                z.status === 'ikke' ? 'bg-slate-50 text-slate-500' : 'bg-slate-100 text-ink-900'
                              }`}
                            >
                              {st.name.slice(0, 1)}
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
        )
      })}

      <Card id="sek-del" title="Del inn i lag" actions={setup && <Button onClick={printJerseys}>Drakter (PDF)</Button>}>
        <div className="space-y-4">
          <div>
            <Label>Hurtigvalg</Label>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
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
          <hr className="border-slate-200/80" />
          <Label>Eller velg selv</Label>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`flex h-10 items-center justify-center rounded-lg border px-3 text-sm font-semibold shadow-xs transition last:col-span-2 active:scale-[0.98] md:last:col-span-1 ${
                  mode === m.id
                    ? 'border-ink-900 bg-ink-900 text-white'
                    : 'border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 text-sm sm:flex sm:flex-wrap sm:items-end sm:gap-6">
            {mode !== 'match' ? (
              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    {mode === 'level' ? 'Antall nivåer' : 'Antall lag'}
                  </span>
                  <span className="text-xs text-slate-400 tabular-nums">
                    ≈{' '}
                    {(
                      Math.round((skaterIds.size / (mode === 'level' ? lineCount * 2 : lineCount)) * 10) / 10
                    ).toLocaleString('nb-NO')}{' '}
                    per lag
                  </span>
                </div>
                <Segmented
                  className="w-full sm:w-auto"
                  value={lineCount}
                  onChange={setLineCount}
                  options={[2, 3, 4, 5, 6].map((n) => ({ value: n, label: n }))}
                />
              </div>
            ) : (
              <p className="text-xs text-slate-500">Lagene følger kamplagene på spillersiden.</p>
            )}
            {skills.length > 1 && (
              <label className="block">
                <Label>Basert på</Label>
                <select
                  className={`${INPUT} w-full sm:w-auto`}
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
            <div className="flex flex-wrap gap-x-6 gap-y-3 sm:h-9 sm:items-center">
              <Toggle checked={usePositions} onChange={setUsePositions} label="Del i forwards/backer" />
              <Toggle checked={showRatings} onChange={setShowRatings} label="Vis nivå" />
            </div>
          </div>

          <RulesPanel
            players={data.players}
            rules={training.rules ?? []}
            setRules={(fn) => patch((t) => ({ ...t, rules: fn(t.rules ?? []) }))}
            skaterIds={skaterIds}
            setup={setup}
            teamCount={mode === 'match' ? null : mode === 'level' ? lineCount * 2 : lineCount}
          />

          <div
            className={`-mx-4 flex flex-col gap-3 border-y px-4 py-4 transition-colors sm:-mx-5 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
              stale ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50'
            }`}
          >
            {stale ? (
              <div className="text-sm text-amber-900">
                <span className="font-semibold">Lagene stemmer ikke med valgene.</span> Trykk «Del inn på nytt» for å
                oppdatere.
              </div>
            ) : (
              <div className="text-sm text-slate-600">
                <span className="font-semibold text-ink-900">{MODES.find((m) => m.id === mode)?.label}</span>
                {mode !== 'match' && (
                  <>
                    {' '}
                    · {lineCount} {mode === 'level' ? 'nivåer' : 'lag'}
                  </>
                )}{' '}
                · {skaterIds.size} spillere
                {goalies.length > 0 && (
                  <>
                    {' '}
                    + {goalies.length} {goalies.length === 1 ? 'keeper' : 'keepere'}
                  </>
                )}
              </div>
            )}
            <Button
              variant="primary"
              className={`h-11 w-full px-6 text-base sm:w-auto ${stale ? 'animate-pulse ring-2 ring-amber-500 ring-offset-2 ring-offset-amber-50' : ''}`}
              onClick={() => generate()}
              disabled={attending.size === 0}
            >
              {setup ? '↻ Del inn på nytt' : 'Del inn i lag'}
            </Button>
          </div>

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
            <div id="sek-lag" className="space-y-3 pt-2">
              <h3 className="flex items-center gap-2.5 font-display text-xl leading-none font-bold tracking-wide text-ink-900 uppercase">
                Lagene
                {stale && (
                  <span className="rounded-md bg-amber-100 px-2 py-1 font-sans text-xs font-semibold tracking-normal text-amber-800 normal-case ring-1 ring-amber-300 ring-inset">
                    Utdatert
                  </span>
                )}
              </h3>
              {stale && (
                <Note tone="warning">
                  <span className="font-semibold">Lagene under stemmer ikke med valgene dine:</span>
                  <ul className="mt-1 list-disc pl-5">
                    {staleReasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </Note>
              )}
              <LinesBoard
                setup={setup}
                playersById={playersById}
                skills={skills}
                showRatings={showRatings}
                unanswered={unansweredSet}
                onChange={setSetup}
              />
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
