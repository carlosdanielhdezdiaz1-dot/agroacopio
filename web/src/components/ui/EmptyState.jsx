import { Loader2, PackageOpen } from 'lucide-react'
import { cn } from '../../lib/format'

export default function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-stone-100 p-3 text-stone-400">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-stone-800">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-stone-500">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function LoadingBlock({ label = 'Cargando…', className }) {
  return (
    <div
      className={cn('flex items-center justify-center gap-3 px-6 py-12 text-sm text-stone-500', className)}
      role="status"
    >
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-hidden="true" />
      {label}
    </div>
  )
}
