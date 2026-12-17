import { useEffect, useState } from 'react'
import { PlayersView } from './components/PlayersView'
import { SharedView } from './components/SharedView'
import { SettingsView } from './components/SettingsView'
import { BackToTop } from './components/SectionNav'
import { TrainingsView } from './components/TrainingsView'
import { ShowNumbersContext } from './components/theme'
import { Icon } from './components/ui'
import { hasSharedHash } from './share'
import { useAppData } from './storage'

type Tab = 'trening' | 'spillere' | 'innstillinger'

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'trening', label: 'Trening', icon: <Icon name="calendar" /> },
  { id: 'spillere', label: 'Spillere', icon: <Icon name="users" /> },
  { id: 'innstillinger', label: 'Innstillinger', icon: <Icon name="cog" /> },
]

function Crest() {
  return (
    <svg
      viewBox="0 0 40 44"
      className="h-8 w-7 sm:h-10 sm:w-9 drop-shadow-[0_6px_16px_rgb(253_197_0/0.35)]"
      aria-hidden
    >
      <path d="M20 1 38 7v15c0 11-8 18-18 21C10 40 2 33 2 22V7Z" fill="#fdc500" />
      <path d="M20 5 34 9.7V22c0 8.6-6.1 14.4-14 17-7.9-2.6-14-8.4-14-17V9.7Z" fill="#0a1120" />
      <text
        x="20"
        y="29"
        textAnchor="middle"
        fill="#fdc500"
        style={{ font: '700 17px "Barlow Condensed", sans-serif', letterSpacing: '0.5px' }}
      >
        15
      </text>
    </svg>
  )
}

/** Holder CSS-variabelen --header-h oppdatert med høyden på toppfeltet (brukes av klebrige elementer). */
function useHeaderHeightVar() {
  useEffect(() => {
    const header = document.querySelector('header')
    if (!header) return
    const set = () => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(header)
    return () => ro.disconnect()
  }, [])
}

export default function App() {
  const [data, update, replace] = useAppData()
  const [tab, setTab] = useState<Tab>('trening')
  const [shared, setShared] = useState(hasSharedHash)
  useHeaderHeightVar()

  return (
    <div className="min-h-screen overflow-x-clip print:hidden">
      <header className="sticky top-0 z-20 border-b border-ink-950 bg-ink-900/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-2.5 sm:pt-0">
          <button
            type="button"
            aria-label="Til forsiden"
            onClick={() => {
              if (shared) history.replaceState(null, '', location.pathname)
              setShared(false)
              setTab('trening')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            className="flex items-center gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400 sm:gap-3 sm:py-3"
          >
            <Crest />
            <div className="leading-none">
              <div className="font-display text-lg font-bold sm:text-[22px] tracking-wide text-white uppercase">
                Storhamar <span className="text-gold-400">2015</span>
              </div>
              <div className="mt-1 hidden text-[11px] font-semibold tracking-[0.18em] text-slate-500 uppercase sm:block">
                Trening · Lagdeling
              </div>
            </div>
          </button>
          <nav className="-mb-px flex w-full gap-1 sm:w-auto">
            {TABS.map((t) => {
              const active = !shared && tab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (shared) history.replaceState(null, '', location.pathname)
                    setShared(false)
                    setTab(t.id)
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-2 py-2.5 text-sm font-semibold transition sm:flex-none sm:px-3 sm:py-5 ${
                    active
                      ? 'border-gold-400 text-white'
                      : 'border-transparent text-slate-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <span className={active ? 'text-gold-400' : ''}>{t.icon}</span>
                  {t.label}
                </button>
              )
            })}
          </nav>
        </div>
      </header>
      <ShowNumbersContext value={!data.settings?.hideNumbers}>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
          {shared && <SharedView update={update} onClose={() => setShared(false)} />}
          {!shared && tab === 'trening' && <TrainingsView data={data} update={update} />}
          {!shared && tab === 'spillere' && <PlayersView data={data} update={update} />}
          {!shared && tab === 'innstillinger' && <SettingsView data={data} update={update} replace={replace} />}
        </main>
      </ShowNumbersContext>
      <footer className="mx-auto flex max-w-6xl items-center gap-2 px-4 pb-8 text-xs text-slate-500">
        <Icon name="lock" /> Alle data lagres kun i denne nettleseren.
      </footer>
      <BackToTop />
    </div>
  )
}
