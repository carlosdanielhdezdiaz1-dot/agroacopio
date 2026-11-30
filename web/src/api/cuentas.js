import { listAll } from './client'
import { listProductores } from './catalogos'
import { listLotesAceptados } from './lotes'
import { listTodosLosPagos } from './pagos'
import { valorLote } from '../lib/format'

export function computeCuentas(productores, lotes, pagos) {
  const cuentas = new Map(
    productores.map((productor) => [
      productor.id,
      {
        productor,
        acreditado: 0,
        pagado: 0,
        saldo: 0,
        lotesAceptados: 0,
        kilosAceptados: 0,
      },
    ]),
  )

  for (const lote of lotes) {
    const productorId = Array.isArray(lote.productor) ? lote.productor[0] : lote.productor
    const cuenta = cuentas.get(productorId)
    if (!cuenta) continue
    cuenta.acreditado += valorLote(lote)
    cuenta.lotesAceptados += 1
    cuenta.kilosAceptados +=
      (Number(lote.peso_bruto) || 0) - (Number(lote.peso_recipiente) || 0)
  }

  for (const pago of pagos) {
    const productorId = Array.isArray(pago.productor) ? pago.productor[0] : pago.productor
    const cuenta = cuentas.get(productorId)
    if (!cuenta) continue
    cuenta.pagado += Number(pago.monto) || 0
  }

  return Array.from(cuentas.values())
    .map((cuenta) => ({
      ...cuenta,
      saldo: Math.max(cuenta.acreditado - cuenta.pagado, 0),
    }))
    .sort((a, b) => a.productor.codigo.localeCompare(b.productor.codigo))
}

export async function getCuentas() {
  const [productores, lotes, pagos] = await Promise.all([
    listProductores(),
    listLotesAceptados(),
    listTodosLosPagos(),
  ])
  return computeCuentas(productores, lotes, pagos)
}

export async function getCuentaProductor(productorId) {
  const [productores, lotes, pagos] = await Promise.all([
    listProductores(),
    listLotesAceptados(),
    listTodosLosPagos(),
  ])
  return (
    computeCuentas(productores, lotes, pagos).find(
      (cuenta) => cuenta.productor.id === productorId,
    ) ?? null
  )
}
