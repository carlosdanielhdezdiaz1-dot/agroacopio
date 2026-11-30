import { AlertTriangle, RefreshCw } from 'lucide-react'
import Button from './Button'
import { getErrorMessage } from '../../lib/format'

export default function ErrorState({ error, onRetry, title = 'No se pudieron cargar los datos' }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-rose-50 p-3 text-rose-500">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-stone-800">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-stone-500">{getErrorMessage(error)}</p>
      {onRetry ? (
        <Button variant="secondary" icon={RefreshCw} className="mt-4" onClick={onRetry}>
          Reintentar
        </Button>
      ) : null}
    </div>
  )
}
