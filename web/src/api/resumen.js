import { relationId, neto, vencimiento, daysUntil } from '../lib/format'
import { listProductores, listProductos } from './catalogos'
import { listTodosLosDespachos } from './despachos'
import { listTodosLosEventos } from './eventos'
import { listTodosLosLotes } from './lotes'
import { listTodosLosPagos } from './pagos'
import { computeCuentas } from './cuentas'

export function computeResumen({ lotes, productos, productores, pagos, despachos, eventos }) {
  const despachadoPorLote = new Map()
  for (const despacho of despachos) {
    const loteId = relationId(despacho.lote)
    despachadoPorLote.set(
      loteId,
      (despachadoPorLote.get(loteId) || 0) + (Number(despacho.cantidad) || 0),
    )
  }

  const stockDeLote = (lote) => neto(lote) - (despachadoPorLote.get(lote.id) || 0)

  const porEstado = Object.fromEntries(
    ['anunciado', 'recibido', 'en_control', 'aceptado', 'rechazado', 'cancelado'].map(
      (estado) => [estado, 0],
    ),
  )
  for (const lote of lotes) {
    if (porEstado[lote.estado] !== undefined) porEstado[lote.estado] += 1
  }

  const aceptados = lotes.filter((lote) => lote.estado === 'aceptado')
  const porProducto = new Map()
  for (const lote of aceptados) {
    const productoId = relationId(lote.producto)
    const actual = porProducto.get(productoId) || {
      producto: lote.expand?.producto || productos.find((p) => p.id === productoId),
      kilos: 0,
      lotes: 0,
    }
    actual.kilos += stockDeLote(lote)
    actual.lotes += 1
    porProducto.set(productoId, actual)
  }

  const conStock = aceptados
    .map((lote) => ({
      lote,
      stock: stockDeLote(lote),
      vence: vencimiento(lote),
      dias: daysUntil(vencimiento(lote)),
    }))
    .filter((item) => item.stock > 0 && item.vence)

  const vencidos = conStock.filter((item) => item.dias < 0)
  const porVencer = conStock
    .filter((item) => item.dias >= 0 && item.dias <= 3)
    .sort((a, b) => a.dias - b.dias)

  const cuentas = computeCuentas(productores, aceptados, pagos)
  const deudaTotal = cuentas.reduce((total, cuenta) => total + cuenta.saldo, 0)
  const acreditadoTotal = cuentas.reduce((total, cuenta) => total + cuenta.acreditado, 0)
  const pagadoTotal = cuentas.reduce((total, cuenta) => total + cuenta.pagado, 0)

  const kilosAlmacen = aceptados.reduce((total, lote) => total + stockDeLote(lote), 0)

  return {
    porEstado,
    totalLotes: lotes.length,
    porProducto: Array.from(porProducto.values()).sort((a, b) => b.kilos - a.kilos),
    kilosAlmacen,
    vencidos,
    porVencer,
    deudaTotal,
    acreditadoTotal,
    pagadoTotal,
    cuentas,
    eventosRecientes: eventos.slice(0, 8),
  }
}

export async function getResumen() {
  const [lotes, productos, productores, pagos, despachos, eventos] = await Promise.all([
    listTodosLosLotes(),
    listProductos(),
    listProductores(),
    listTodosLosPagos(),
    listTodosLosDespachos(),
    listTodosLosEventos(),
  ])

  return computeResumen({ lotes, productos, productores, pagos, despachos, eventos })
}
