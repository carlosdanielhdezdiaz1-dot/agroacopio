import { pb } from '../lib/pb'
import { buildFilter, escapeFilter, listAll } from './client'

export function listPagos({ page = 1, perPage = 20, productor } = {}) {
  const filters = []
  if (productor) filters.push(`productor = "${escapeFilter(productor)}"`)

  return pb.collection('pagos').getList(page, perPage, {
    filter: buildFilter(filters),
    sort: '-fecha,-created',
    expand: 'productor',
  })
}

export function listTodosLosPagos() {
  return listAll('pagos', { sort: '-fecha', expand: 'productor' })
}

export function createPago({ productor, monto, nota }) {
  return pb.collection('pagos').create({
    productor,
    monto: Number(monto),
    nota: nota?.trim() || '',
  })
}
