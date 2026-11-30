import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NoEncontrado() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-4 rounded-full bg-stone-100 p-4 text-stone-400">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-bold text-stone-900">Página no encontrada</h1>
      <p className="mt-1 max-w-sm text-sm text-stone-500">
        La ruta que buscas no existe en el panel de administración.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex h-10 items-center rounded-lg bg-brand-700 px-4 text-sm font-medium text-white transition hover:bg-brand-800"
      >
        Volver al resumen
      </Link>
    </div>
  )
}
