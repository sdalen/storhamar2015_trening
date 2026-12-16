import { useState } from 'react'
import { PlayersView } from './components/PlayersView'
import { SharedView } from './components/SharedView'
import { SettingsView } from './components/SettingsView'
import { TrainingsView } from './components/TrainingsView'
import { hasSharedHash } from './share'
import { useAppData } from './storage'

type Tab = 'trening' | 'spillere' | 'innstillinger'

const TABS: { id: Tab; label: string }[] = [
  { id: 'trening', label: 'Trening' },
  { id: 'spillere', label: 'Spillere' },
  { id: 'innstillinger', label: 'Innstillinger' },
]

export default function App() {
  const [data, update, replace] = useAppData()
  const [tab, setTab] = useState<Tab>('trening')
  const [shared, setShared] = useState(hasSharedHash)

  return (
    <div className="min-h-screen print:hidden">
      <header className="bg-blue-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <h1 className="text-lg font-bold tracking-tight">🏒 Storhamar 2015</h1>
          <nav className="flex gap-1 rounded-xl bg-blue-950/50 p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (shared) history.replaceState(null, '', location.pathname)
                  setShared(false)
                  setTab(t.id)
                }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  !shared && tab === t.id ? 'bg-white text-blue-900' : 'text-blue-100 hover:bg-blue-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5">
        {shared && <SharedView update={update} onClose={() => setShared(false)} />}
        {!shared && tab === 'trening' && <TrainingsView data={data} update={update} />}
        {!shared && tab === 'spillere' && <PlayersView data={data} update={update} />}
        {!shared && tab === 'innstillinger' && <SettingsView data={data} update={update} replace={replace} />}
      </main>
    </div>
  )
}
