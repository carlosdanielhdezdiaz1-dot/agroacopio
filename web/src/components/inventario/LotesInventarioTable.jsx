import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Table, Td, Th, Tr } from '../ui/Table'
import { formatDate, formatKg } from '../../lib/format'
import DiasBadge from './DiasBadge'

export default function LotesInventarioTable({ lotes, showProduct = false }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Lote</Th>
          {showProduct ? <Th>Producto</Th> : null}
          <Th>Recepción</Th>
          <Th>Vencimiento</Th>
          <Th>Días restantes</Th>
          <Th className="text-right">Peso neto</Th>
          <Th className="text-right">Despachado</Th>
          <Th className="text-right">Stock</Th>
          <Th className="text-right">Acción</Th>
        </tr>
      </thead>
      <tbody>
        {lotes.map((lote) => (
          <Tr key={lote.id}>
            <Td>
              <Link
                to={`/lotes/${lote.id}`}
                className="font-medium text-brand-700 hover:underline"
              >
                {lote.codigo || '—'}
              </Link>
            </Td>
            {showProduct ? (
              <Td className="text-stone-700">{lote.expand?.producto?.nombre || '—'}</Td>
            ) : null}
            <Td className="whitespace-nowrap text-stone-600">
              {formatDate(lote.fecha_recepcion || lote.created)}
            </Td>
            <Td className="whitespace-nowrap text-stone-600">
              {lote.fechaVencimiento ? formatDate(lote.fechaVencimiento) : '—'}
            </Td>
            <Td>
              <DiasBadge dias={lote.dias} />
            </Td>
            <Td className="text-right tabular-nums text-stone-600">{formatKg(lote.pesoNeto)}</Td>
            <Td className="text-right tabular-nums text-stone-600">{formatKg(lote.despachado)}</Td>
            <Td className="text-right font-semibold tabular-nums text-stone-900">
              {formatKg(lote.stock)}
            </Td>
            <Td className="text-right">
              <Link
                to={`/despachos?lote=${lote.id}&nuevo=1`}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 shadow-sm transition hover:bg-stone-50"
              >
                Despachar
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  )
}
