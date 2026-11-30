import { daysUntil, neto, relationId, vencimiento } from '../../lib/format'

export function despachosPorLote(despachos) {
  const mapa = new Map()
  for (const despacho of despachos) {
    const loteId = relationId(despacho.lote)
    if (!loteId) continue
    const cantidad = Number(despacho.cantidad) || 0
    mapa.set(loteId, (mapa.get(loteId) || 0) + cantidad)
  }
  return mapa
}

export function enriquecerLote(lote, mapaDespachos) {
  const pesoNeto = neto(lote)
  const despachado = mapaDespachos.get(lote.id) || 0
  const stock = Math.max(pesoNeto - despachado, 0)
  const fechaVencimiento = vencimiento(lote)
  const dias = fechaVencimiento ? daysUntil(fechaVencimiento) : null
  return { ...lote, pesoNeto, despachado, stock, fechaVencimiento, dias }
}

export function ordenarPorVencimiento(a, b) {
  if (!a.fechaVencimiento && !b.fechaVencimiento) {
    return String(a.codigo || '').localeCompare(String(b.codigo || ''), 'es')
  }
  if (!a.fechaVencimiento) return 1
  if (!b.fechaVencimiento) return -1
  return a.fechaVencimiento - b.fechaVencimiento
}
