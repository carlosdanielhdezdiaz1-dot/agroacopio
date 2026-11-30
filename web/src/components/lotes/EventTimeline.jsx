import {
  ArrowRight,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  History,
  Megaphone,
  PackageCheck,
  XCircle,
} from 'lucide-react'
import EmptyState from '../ui/EmptyState'
import EstadoBadge from './EstadoBadge'
import { ESTADO_META } from '../../lib/constants'
import { cn, formatDateTime } from '../../lib/format'

const EVENT_ICONS = {
  anunciado: Megaphone,
  recibido: PackageCheck,
  en_control: ClipboardCheck,
  aceptado: CheckCircle2,
  rechazado: XCircle,
  cancelado: Ban,
}

const DOT_TONES = {
  sky: 'bg-sky-500',
  amber: 'bg-amber-500',
  violet: 'bg-violet-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  stone: 'bg-stone-400',
}

export default function EventTimeline({ eventos = [] }) {
  if (!eventos.length) {
    return (
      <EmptyState
        icon={History}
        title="Sin historial"
        description="Todavía no hay cambios de estado registrados para este lote."
      />
    )
  }

  return (
    <div className="relative">
      <span className="absolute bottom-3 left-3 top-3 w-px bg-stone-200" aria-hidden="true" />
      <ol className="space-y-5">
        {eventos.map((evento) => {
          const meta = ESTADO_META[evento.estado_nuevo] || { tone: 'stone' }
          const Icon = EVENT_ICONS[evento.estado_nuevo] || History
          const anterior =
            ESTADO_META[evento.estado_anterior]?.label || evento.estado_anterior || 'Inicio'

          return (
            <li key={evento.id} className="relative flex gap-3">
              <span
                className={cn(
                  'relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ring-4 ring-white',
                  DOT_TONES[meta.tone] || DOT_TONES.stone,
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-stone-600">{anterior}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                  <EstadoBadge estado={evento.estado_nuevo} />
                </div>
                <p className="mt-1 text-xs text-stone-500">{formatDateTime(evento.fecha)}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
