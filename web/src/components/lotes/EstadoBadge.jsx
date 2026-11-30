import Badge from '../ui/Badge'
import { ESTADO_META } from '../../lib/constants'

export default function EstadoBadge({ estado, className }) {
  const meta = ESTADO_META[estado] || { label: estado || '—', tone: 'stone' }
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  )
}
