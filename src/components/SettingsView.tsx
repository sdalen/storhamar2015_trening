import { useRef, useState } from 'react'
import { createSeed } from '../seed'
import type { Backup } from '../storage'
import { downloadJson, isAppData, listBackups, migrate, saveBackup } from '../storage'
import type { AppData } from '../types'
import { DEFAULT_RATING } from '../types'
import { Button, Card, Note } from './ui'
import { INPUT } from './theme'

const formatTime = (iso: string) => new Date(iso).toLocaleString('nb-NO', { dateStyle: 'medium', timeStyle: 'short' })

type Props = {
  data: AppData
  update: (fn: (d: AppData) => AppData) => void
  replace: (d: AppData) => void
}

export function SettingsView({ data, update, replace }: Props) {
  const [newSkill, setNewSkill] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const addSkill = () => {
    const name = newSkill.trim()
    if (!name) return
    const id = crypto.randomUUID()
    update((d) => ({
      ...d,
      skills: [...d.skills, { id, name }],
      players: d.players.map((p) => ({ ...p, ratings: { ...p.ratings, [id]: DEFAULT_RATING } })),
    }))
    setNewSkill('')
  }

  const removeSkill = (id: string, name: string) => {
    if (!confirm(`Slette ferdigheten «${name}» og alle vurderinger av den?`)) return
    update((d) => ({
      ...d,
      skills: d.skills.filter((s) => s.id !== id),
      players: d.players.map((p) => {
        const { [id]: _removed, ...rest } = p.ratings
        return { ...p, ratings: rest }
      }),
    }))
  }

  const [backups, setBackups] = useState<Backup[]>(listBackups)
  const stamp = () => new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '')

  const saveAll = () => downloadJson(data, `storhamar2015-alt-${stamp()}.json`)

  /** Tar automatisk sikkerhetskopi (i nettleseren + nedlastet fil) før data overskrives. */
  const backupBeforeOverwrite = (reason: string) => {
    saveBackup(data, reason)
    downloadJson(data, `storhamar2015-backup-${stamp()}.json`)
    setBackups(listBackups())
  }

  const OVERWRITE_WARNING =
    'Dette overskriver ALT du har i denne nettleseren: spillere, nivåvurderinger, treninger og inndelinger.\n\n' +
    'En sikkerhetskopi av dataene dine tas automatisk først – den lastes ned som fil og kan gjenopprettes under ' +
    'Innstillinger → Sikkerhetskopier.\n\nVil du fortsette?'

  const importData = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isAppData(parsed)) throw new Error('filen er ikke en eksport fra denne appen')
      const summary = `Filen inneholder ${parsed.players.length} spillere og ${parsed.trainings.length} treninger.\n\n`
      if (!confirm(summary + OVERWRITE_WARNING)) return
      backupBeforeOverwrite(`Før import av ${file.name}`)
      replace(migrate(parsed))
      alert('Import fullført. Sikkerhetskopien av dine tidligere data er lastet ned og lagret under Sikkerhetskopier.')
    } catch (e) {
      alert(`Kunne ikke lese filen: ${(e as Error).message}`)
    }
  }

  const restore = (b: Backup) => {
    if (!confirm(`Gjenopprette sikkerhetskopien fra ${formatTime(b.at)}?\n\n${OVERWRITE_WARNING}`)) return
    backupBeforeOverwrite('Før gjenoppretting')
    replace(migrate(b.data))
  }

  return (
    <div className="space-y-4">
      <Card title="Visning" description="Velg hva som skal vises på treningssiden.">
        <div className="space-y-3">
          {(
            [
              ['hideCoaches', 'Vis trenere', 'Oppmøte for hovedtrener og trenere'],
              ['hideEquipment', 'Vis materialforvaltere', 'Oppmøte for materialforvaltere'],
            ] as const
          ).map(([key, label, help]) => (
            <label key={key} className="flex cursor-pointer items-start gap-3 select-none">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={!data.settings?.[key]}
                onChange={(e) => update((d) => ({ ...d, settings: { ...d.settings, [key]: !e.target.checked } }))}
              />
              <span>
                <span className="block text-sm font-semibold text-ink-900">{label}</span>
                <span className="block text-sm text-slate-500">{help}</span>
              </span>
            </label>
          ))}
        </div>
      </Card>

      <Card title="Ferdigheter">
        <p className="mb-3 text-sm text-slate-500">
          Hver spiller vurderes 1–10 på hver ferdighet. Legg til flere (f.eks. skøyting, pasning, skudd) når dere vil
          vurdere mer detaljert.
        </p>
        <ul className="mb-3 space-y-2">
          {data.skills.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              <input
                className={`${INPUT} flex-1`}
                value={s.name}
                onChange={(e) =>
                  update((d) => ({
                    ...d,
                    skills: d.skills.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)),
                  }))
                }
              />
              <Button variant="danger" disabled={data.skills.length <= 1} onClick={() => removeSkill(s.id, s.name)}>
                Slett
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            addSkill()
          }}
        >
          <input
            className={`${INPUT} flex-1`}
            placeholder="Ny ferdighet, f.eks. Skøyting"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
          />
          <Button variant="primary" type="submit" disabled={!newSkill.trim()}>
            Legg til
          </Button>
        </form>
      </Card>

      <Card title="Lagre og importer alt">
        <p className="mb-3 text-sm text-slate-500">
          Alt lagres kun i denne nettleseren. «Lagre alt» laster ned en fil med spillere, nivåvurderinger og treninger.
          Filen kan importeres på en annen maskin eller av en annen trener med «Importer alt».
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={saveAll}>
            Lagre alt
          </Button>
          <Button onClick={() => fileRef.current?.click()}>Importer alt…</Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importData(f)
              e.target.value = ''
            }}
          />
        </div>
        <div className="mt-4">
          <Note tone="warning">
            «Importer alt» overskriver alt du har fra før. Det tas automatisk en sikkerhetskopi av dine data før
            importen.
          </Note>
        </div>
      </Card>

      <Card title="Sikkerhetskopier">
        {backups.length === 0 ? (
          <p className="text-sm text-slate-500">
            Ingen ennå. Det tas automatisk en sikkerhetskopi før import, gjenoppretting og tilbakestilling.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {backups.map((b) => (
              <li key={b.at} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <div className="font-semibold text-ink-900">{formatTime(b.at)}</div>
                  <div className="text-xs text-slate-500">
                    {b.reason} · {b.data.players.length} spillere · {b.data.trainings.length} treninger
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => downloadJson(b.data, `storhamar2015-backup-${b.at.slice(0, 16)}.json`)}>
                    Last ned
                  </Button>
                  <Button onClick={() => restore(b)}>Gjenopprett</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-slate-500">De siste {5} sikkerhetskopiene beholdes i nettleseren.</p>
      </Card>

      <Card title="Tilbakestill">
        <Button
          variant="danger"
          onClick={() => {
            if (
              !confirm(
                'Tilbakestille til startlisten? Alle vurderinger og treninger slettes.\n\nEn sikkerhetskopi tas først.',
              )
            )
              return
            backupBeforeOverwrite('Før tilbakestilling')
            replace(createSeed())
          }}
        >
          Tilbakestill til startlisten
        </Button>
      </Card>
    </div>
  )
}
