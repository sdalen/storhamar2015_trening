import type { ButtonHTMLAttributes, ReactNode } from 'react'

function ratingColor(r: number): string {
  if (r >= 8) return 'bg-emerald-500 text-white'
  if (r >= 6) return 'bg-lime-400 text-lime-950'
  if (r >= 4) return 'bg-amber-300 text-amber-950'
  return 'bg-rose-400 text-white'
}

export function RatingBadge({ value, className = '' }: { value: number; className?: string }) {
  const shown = Number.isInteger(value) ? value : value.toFixed(1)
  return (
    <span
      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-sm font-semibold tabular-nums ${ratingColor(value)} ${className}`}
    >
      {shown}
    </span>
  )
}

export function RatingPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        aria-label="Senk"
        className="h-7 w-7 rounded-full border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-30"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <RatingBadge value={value} />
      <button
        type="button"
        aria-label="Øk"
        className="h-7 w-7 rounded-full border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-30"
        disabled={value >= 10}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-blue-700 text-white hover:bg-blue-800 shadow-sm',
  secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50',
  danger: 'bg-white text-rose-700 border border-rose-300 hover:bg-rose-50',
  ghost: 'text-slate-600 hover:bg-slate-200/60',
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

export function Card({ title, actions, children }: { title?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold text-slate-800">{title}</h2>}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  )
}
