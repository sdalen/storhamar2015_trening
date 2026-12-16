import { useRef, useState } from 'react'
import { createSeed } from '../seed'
import { isAppData } from '../storage'
import type { AppData } from '../types'
import { DEFAULT_RATING } from '../types'
import { Button, Card } from './ui'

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

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `sil2015-hockey-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importData = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isAppData(parsed)) throw new Error('ugyldig format')
      if (confirm('Erstatte alle data med innholdet i filen?')) replace(parsed)
    } catch (e) {
      alert(`Kunne ikke lese filen: ${(e as Error).message}`)
    }
  }

  return (
    <div className="space-y-4">
      <Card title="Ferdigheter">
        <p className="mb-3 text-sm text-slate-500">
          Hver spiller vurderes 1–10 på hver ferdighet. Legg til flere (f.eks. skøyting, pasning, skudd) når dere vil
          vurdere mer detaljert.
        </p>
        <ul className="mb-3 space-y-2">
          {data.skills.map((s) => (
            <li key={s.id} className="flex items-center gap-2">
              <input
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
            className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            placeholder="Ny ferdighet, f.eks. Skøyting"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
          />
          <Button variant="primary" type="submit" disabled={!newSkill.trim()}>
            Legg til
          </Button>
        </form>
      </Card>

      <Card title="Data">
        <p className="mb-3 text-sm text-slate-500">
          Alt lagres lokalt i denne nettleseren. Ta en sikkerhetskopi hvis du vil flytte til en annen maskin.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportData}>Eksporter (JSON)</Button>
          <Button onClick={() => fileRef.current?.click()}>Importer…</Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importData(f)
              e.target.value = ''
            }}
          />
          <Button
            variant="danger"
            onClick={() => confirm('Tilbakestille til startlisten? Alle vurderinger og treninger slettes.') && replace(createSeed())}
          >
            Tilbakestill
          </Button>
        </div>
      </Card>
    </div>
  )
}
