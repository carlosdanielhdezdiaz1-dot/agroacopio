import { listAll } from './client'

export function listEventosByLote(loteId) {
  return listAll('eventos', {
    filter: `lote = "${loteId}"`,
    sort: 'fecha,created',
    expand: 'lote',
  })
}

export function listTodosLosEventos() {
  return listAll('eventos', { sort: '-fecha', expand: 'lote,lote.productor,lote.producto' })
}

export function listEventosByLotes(loteIds) {
  if (!loteIds.length) return Promise.resolve([])
  const filter = loteIds.map((id) => `lote = "${id}"`).join(' || ')
  return listAll('eventos', { filter, sort: '-fecha', expand: 'lote' })
}
