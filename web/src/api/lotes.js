import { pb } from '../lib/pb'
import { buildFilter, escapeFilter, listAll } from './client'

export function listLotes({ page = 1, perPage = 15, estado, producto, productor, search } = {}) {
  const filters = []
  if (estado) filters.push(`estado = "${escapeFilter(estado)}"`)
  if (producto) filters.push(`producto = "${escapeFilter(producto)}"`)
  if (productor) filters.push(`productor = "${escapeFilter(productor)}"`)
  if (search && search.trim()) {
    const term = escapeFilter(search.trim())
    filters.push(
      `(codigo ~ "${term}" || productor.nombre ~ "${term}" || producto.nombre ~ "${term}")`,
    )
  }

  return pb.collection('lotes').getList(page, perPage, {
    filter: buildFilter(filters),
    sort: '-created',
    expand: 'productor,producto',
  })
}

export function getLote(id) {
  return pb.collection('lotes').getOne(id, { expand: 'productor,producto' })
}

export function createLote(data) {
  return pb.collection('lotes').create(data)
}

export function updateLote(id, data) {
  return pb.collection('lotes').update(id, data)
}

export function listLotesAceptados() {
  return listAll('lotes', {
    filter: 'estado = "aceptado"',
    sort: 'created',
    expand: 'productor,producto',
  })
}

export function listLotesByProductor(productorId) {
  return listAll('lotes', {
    filter: `productor = "${escapeFilter(productorId)}"`,
    sort: '-created',
    expand: 'productor,producto',
  })
}

export function listTodosLosLotes() {
  return listAll('lotes', { sort: '-created', expand: 'productor,producto' })
}

export function recibirLote(id, { peso_bruto, peso_recipiente }) {
  return updateLote(id, {
    estado: 'recibido',
    peso_bruto: Number(peso_bruto),
    peso_recipiente: Number(peso_recipiente),
  })
}

export function pasarAControl(id) {
  return updateLote(id, { estado: 'en_control' })
}

export function aceptarLote(id, calidad) {
  return updateLote(id, { estado: 'aceptado', calidad })
}

export function rechazarLote(id, motivo_rechazo) {
  return updateLote(id, { estado: 'rechazado', motivo_rechazo })
}

export function cancelarLote(id) {
  return updateLote(id, { estado: 'cancelado' })
}
