import Badge from '../ui/Badge'
import { DIAS_POR_VENCER } from '../../lib/constants'

export default function DiasBadge({ dias, className }) {
  if (dias === null || dias === undefined) {
    return (
      <Badge tone="stone" className={className}>
        Sin vencimiento
      </Badge>
    )
  }

  if (dias < 0) {
    return (
      <Badge tone="rose" className={className}>
        Vencido hace {Math.abs(dias)} d
      </Badge>
    )
  }

  if (dias === 0) {
    return (
      <Badge tone="amber" className={className}>
        Vence hoy
      </Badge>
    )
  }

  return (
    <Badge tone={dias <= DIAS_POR_VENCER ? 'amber' : 'emerald'} className={className}>
      {dias} d
    </Badge>
  )
}
