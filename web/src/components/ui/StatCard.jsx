import { cn } from '../../lib/format'

const tones = {
  brand: 'bg-brand-50 text-brand-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
  sky: 'bg-sky-50 text-sky-700',
  violet: 'bg-violet-50 text-violet-700',
  stone: 'bg-stone-100 text-stone-600',
}

export default function StatCard({ label, value, hint, icon: Icon, tone = 'brand' }) {
  return (
    <div className="card flex items-start justify-between gap-3 p-5">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
        <p className="mt-1 truncate text-2xl font-bold tracking-tight text-stone-900">{value}</p>
        {hint ? <p className="mt-1 text-xs text-stone-500">{hint}</p> : null}
      </div>
      {Icon ? (
        <span className={cn('rounded-lg p-2.5', tones[tone] || tones.brand)}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      ) : null}
    </div>
  )
}
