import { pb } from '../lib/pb'
import { buildFilter, escapeFilter, listAll } from './client'

export function listDespachos({ page = 1, perPage = 20, lote, puntoVenta } = {}) {
  const filters = []
  if (lote) filters.push(`lote = "${escapeFilter(lote)}"`)
  if (puntoVenta) filters.push(`punto_venta = "${escapeFilter(puntoVenta)}"`)

  return pb.collection('despachos').getList(page, perPage, {
    filter: buildFilter(filters),
    sort: '-fecha,-created',
    expand: 'lote,lote.producto,lote.productor,punto_venta',
  })
}

export function listTodosLosDespachos() {
  return listAll('despachos', {
    sort: 'fecha',
    expand: 'lote,lote.producto,lote.productor,punto_venta',
  })
}

export function createDespacho(data) {
  return pb.collection('despachos').create({
    lote: data.lote,
    punto_venta: data.punto_venta,
    cantidad: Number(data.cantidad),
  })
}
