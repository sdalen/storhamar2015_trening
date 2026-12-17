import { useEffect, useRef, useState } from 'react'

export type Section = { id: string; label: string }

const headerHeight = () => document.querySelector('header')?.getBoundingClientRect().height ?? 0

/** Snarveimeny til seksjonene på siden. Flytende pille som henger seg fast rett under toppfeltet. */
export function SectionNav({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState(sections[0]?.id)
  const navRef = useRef<HTMLDivElement>(null)

  /** Hvor langt ned på skjermen innholdet starter (toppfelt + denne menyen). */
  const offset = () => headerHeight() + (navRef.current?.getBoundingClientRect().height ?? 0) + 24

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset(), behavior: 'smooth' })
  }

  const ids = sections.map((s) => s.id).join(',')
  useEffect(() => {
    const onScroll = () => {
      const limit = headerHeight() + (navRef.current?.getBoundingClientRect().height ?? 0) + 40
      let current = ids.split(',')[0]
      for (const id of ids.split(',')) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= limit) current = id
      }
      // Helt nederst: siste seksjon
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = ids.split(',').at(-1) ?? current
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [ids])

  return (
    <div ref={navRef} className="sticky top-[calc(var(--header-h,64px)+12px)] z-10">
      <nav className="flex w-full gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 shadow-[0_8px_24px_-10px_rgb(15_23_42/0.3)] [scrollbar-width:none]">
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => scrollToSection(s.id)}
            className={`flex-1 shrink-0 rounded-md px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition ${
              active === s.id ? 'bg-ink-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-ink-900'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

/** Rund knapp nede til høyre som vises når man har scrollet et stykke ned. */
export function BackToTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 500)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <button
      type="button"
      aria-label="Til toppen"
      title="Til toppen"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={`fixed right-5 bottom-5 z-30 flex size-12 items-center justify-center rounded-full bg-ink-900 text-gold-400 shadow-lg ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-ink-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 print:hidden ${
        visible ? 'opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <svg className="size-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2}>
        <path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}
