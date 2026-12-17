import { useEffect, useMemo, useState } from 'react'
import type { AppData, LineSetup } from '../types'
import type { SharedTraining } from '../share'
import { importShared, readSharedHash, SHARED_SKILL, sharedToView } from '../share'
import { LinesBoard } from './LinesBoard'
import { Button, Card } from './ui'

type Props = {
  update: (fn: (d: AppData) => AppData) => void
  onClose: () => void
}

const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('nb-NO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

export function SharedView({ update, onClose }: Props) {
  const [shared, setShared] = useState<SharedTraining | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [setup, setSetup] = useState<LineSetup | undefined>()
  const [showRatings, setShowRatings] = useState(true)

  useEffect(() => {
    readSharedHash()
      .then((s) => {
        setShared(s)
        setSetup(sharedToView(s).setup)
      })
      .catch(() => setError('Lenken er ugyldig eller ufullstendig.'))
  }, [])

  const view = useMemo(() => (shared ? sharedToView(shared) : null), [shared])
  const playersById = useMemo(() => new Map((view?.players ?? []).map((p) => [p.id, p])), [view])
  const hasRatings = !!shared?.players.some((p) => p.r !== undefined)

  const close = () => {
    history.replaceState(null, '', location.pathname)
    onClose()
  }

  const save = () => {
    if (!shared) return
    update((d) => importShared(shared, setup, d))
    close()
  }

  if (error) {
    return (
      <Card title="Delt trening">
        <p className="mb-3 text-sm text-rose-700">{error}</p>
        <Button onClick={close}>Gå til appen</Button>
      </Card>
    )
  }
  if (!shared || !view) return <p className="text-sm text-slate-500">Laster…</p>

  return (
    <div className="space-y-4">
      <Card
        title={<span className="capitalize">Delt trening – {formatDate(shared.date)}</span>}
        actions={
          <>
            <Button variant="primary" onClick={save}>
              Lagre i mine treninger
            </Button>
            <Button onClick={close}>Lukk</Button>
          </>
        }
      >
        {shared.note && <p className="mb-2 text-sm text-slate-700">{shared.note}</p>}
        <p className="text-sm text-slate-500">
          {shared.players.length} spillere. Denne treningen ligger kun i lenken – ingenting er lagret på nett. Lagrer du
          den, havner den i denne nettleseren.
        </p>
      </Card>
      {setup ? (
        <Card
          title="Lag"
          actions={
            hasRatings && (
              <Button onClick={() => setShowRatings((v) => !v)}>{showRatings ? 'Skjul nivå' : 'Vis nivå'}</Button>
            )
          }
        >
          <LinesBoard
            setup={setup}
            playersById={playersById}
            skills={[{ id: SHARED_SKILL, name: 'Nivå' }]}
            showRatings={hasRatings && showRatings}
            unanswered={view.unanswered}
            onChange={setSetup}
          />
        </Card>
      ) : (
        <Card title="Oppmøte">
          <p className="text-sm text-slate-700">{shared.players.map((p) => p.n).join(', ')}</p>
        </Card>
      )}
    </div>
  )
}
