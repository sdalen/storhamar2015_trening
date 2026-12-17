import { useContext } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { MatchTeam } from '../types'
import { ShowNumbersContext, TEAM_DOT } from './theme'

function ratingColor(r: number): string {
  if (r >= 8) return 'text-emerald-700 bg-emerald-50 ring-emerald-600/20'
  if (r >= 6) return 'text-lime-800 bg-lime-50 ring-lime-600/25'
  if (r >= 4) return 'text-amber-800 bg-amber-50 ring-amber-600/25'
  return 'text-rose-700 bg-rose-50 ring-rose-600/20'
}

export function RatingBadge({ value, className = '' }: { value: number; className?: string }) {
  const shown = Number.isInteger(value) ? value : value.toFixed(1)
  return (
    <span
      className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 font-display text-[15px] font-bold tabular-nums ring-1 ring-inset ${ratingColor(value)} ${className}`}
    >
      {shown}
    </span>
  )
}

const STEP =
  'flex size-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-ink-900 disabled:pointer-events-none disabled:opacity-25'

export function RatingPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
      <button
        type="button"
        aria-label="Senk"
        className={STEP}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <RatingBadge value={value} />
      <button type="button" aria-label="Øk" className={STEP} disabled={value >= 10} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  )
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-gold-400 text-ink-950 hover:bg-gold-300 shadow-[0_0_0_1px_rgb(255_210_63/0.4),0_8px_24px_-8px_rgb(253_197_0/0.5)]',
  secondary: 'border border-slate-300 bg-white text-slate-800 shadow-xs hover:border-slate-400 hover:bg-slate-50',
  danger: 'border border-rose-200 bg-white text-rose-600 hover:bg-rose-50',
  ghost: 'text-slate-500 hover:bg-slate-100 hover:text-ink-900',
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-35 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** Segmentvelger (sortering, antall lag osv.). */
export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  className = '',
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <div className={`inline-flex rounded-lg border border-slate-200 bg-white p-0.5 ${className}`}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={`min-w-9 flex-1 rounded-md whitespace-nowrap px-3 py-1 text-sm font-semibold transition ${
            o.value === value ? 'bg-gold-400 text-ink-950' : 'text-slate-500 hover:text-ink-900'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Stor, smal sportsoverskrift. */
export function Heading({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`font-display text-xl leading-6 font-bold tracking-wide text-ink-900 uppercase ${className}`}>
      {children}
    </h2>
  )
}

export function Card({
  title,
  description,
  actions,
  children,
  flush = false,
  id,
}: {
  id?: string
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  /** Uten innvendig padding (tabeller, lister). */
  flush?: boolean
}) {
  return (
    <section
      id={id}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgb(15_23_42/0.05),0_12px_32px_-16px_rgb(15_23_42/0.15)]"
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            {title && <Heading>{title}</Heading>}
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      <div className={flush ? '' : 'p-4 sm:p-5'}>{children}</div>
    </section>
  )
}

/** Diskret infolinje. */
export function Note({ tone = 'neutral', children }: { tone?: 'neutral' | 'warning'; children: ReactNode }) {
  const cls =
    tone === 'warning'
      ? 'border-yellow-300 bg-yellow-50 text-yellow-900'
      : 'border-slate-200 bg-slate-50 text-slate-600'
  return <div className={`rounded-lg border px-3 py-2 text-sm ${cls}`}>{children}</div>
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-500 uppercase">{children}</span>
}

export function Count({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`font-display font-bold tabular-nums ${className}`}>{children}</span>
}

/** Draktnummer i kamplagets farge. */
export function Jersey({ team, label, className = '' }: { team?: MatchTeam; label: ReactNode; className?: string }) {
  const showNumbers = useContext(ShowNumbersContext)
  // Uten nummer: kortet farges i stedet (useTeamTint)
  if (!showNumbers) return null
  return (
    <span
      className={`inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1 font-display text-[13px] leading-none font-bold tabular-nums ${
        team ? TEAM_DOT[team] : 'bg-slate-100 text-slate-700'
      } ${className}`}
    >
      {label}
    </span>
  )
}

const ICON = 'size-5 shrink-0'
const ICONS = {
  calendar: (
    <svg className={ICON} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
      <path d="M3 8.5h14M7 2.5v3M13 2.5v3" strokeLinecap="round" />
    </svg>
  ),
  users: (
    <svg className={ICON} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <circle cx="8" cy="7" r="3" />
      <path d="M2.5 16.5c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5" strokeLinecap="round" />
      <path d="M13 4.2a3 3 0 0 1 0 5.6M15.5 12.5c1 .7 1.7 2 2 4" strokeLinecap="round" />
    </svg>
  ),
  cog: (
    <svg className={ICON} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <circle cx="10" cy="10" r="2.5" />
      <path
        d="M10 2.5v2M10 15.5v2M17.5 10h-2M4.5 10h-2M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4M15.3 15.3l-1.4-1.4M6.1 6.1 4.7 4.7"
        strokeLinecap="round"
      />
    </svg>
  ),
  lock: (
    <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <rect x="4" y="9" width="12" height="8.5" rx="2" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </svg>
  ),
}

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return ICONS[name]
}

/** Av/på-bryter med tekst. */
export function Toggle({
  checked,
  onChange,
  label,
  help,
  className = '',
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: ReactNode
  help?: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`group flex items-center gap-2.5 text-left text-sm select-none ${help ? 'items-start' : ''} ${className}`}
    >
      <span
        className={`relative inline-flex h-6 w-10 shrink-0 rounded-full p-0.5 transition-colors ${
          checked ? 'bg-gold-400' : 'bg-slate-300 group-hover:bg-slate-400'
        } group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-gold-500`}
      >
        <span
          className={`size-5 rounded-full bg-white shadow-sm ring-1 ring-ink-900/10 transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </span>
      <span>
        <span className="block font-medium text-slate-800">{label}</span>
        {help && <span className="block text-slate-500">{help}</span>}
      </span>
    </button>
  )
}
