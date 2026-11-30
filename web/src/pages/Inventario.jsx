import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Boxes, Clock, Layers, Package, Plus } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import { Card, CardHeader } from '../components/ui/Card'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import LotesInventarioTable from '../components/inventario/LotesInventarioTable'
import {
  despachosPorLote,
  enriquecerLote,
  ordenarPorVencimiento,
} from '../components/inventario/helpers'
import { listLotesAceptados } from '../api/lotes'
import { listTodosLosDespachos } from '../api/despachos'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { DIAS_POR_VENCER } from '../lib/constants'
import { formatKg, formatNumber, relationId } from '../lib/format'

export default function Inventario() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [lotes, despachos] = await Promise.all([listLotesAceptados(), listTodosLosDespachos()])
    return { lotes, despachos }
  }, [])

  useRealtime(['lotes', 'despachos', 'productos'], () => reload().catch(() => {}))

  const inventario = useMemo(() => {
    if (!data) return null

    const mapaDespachos = despachosPorLote(data.despachos)
    const aceptados = data.lotes.map((lote) => enriquecerLote(lote, mapaDespachos))
    const conStock = aceptados.filter((lote) => lote.stock > 0)

    const porProducto = new Map()
    for (const lote of conStock) {
      const producto = lote.expand?.producto
      const key = producto?.id || relationId(lote.producto) || 'sin-producto'
      if (!porProducto.has(key)) {
        porProducto.set(key, {
          id: key,
          nombre: producto?.nombre || 'Sin producto',
          lotes: [],
        })
      }
      porProducto.get(key).lotes.push(lote)
    }

    const grupos = [...porProducto.values()]
      .map((grupo) => ({
        ...grupo,
        lotes: [...grupo.lotes].sort(ordenarPorVencimiento),
        stock: grupo.lotes.reduce((total, lote) => total + lote.stock, 0),
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

    const vencidos = conStock
      .filter((lote) => lote.dias !== null && lote.dias < 0)
      .sort(ordenarPorVencimiento)

    const porVencer = conStock
      .filter((lote) => lote.dias !== null && lote.dias >= 0 && lote.dias <= DIAS_POR_VENCER)
      .sort(ordenarPorVencimiento)

    return {
      totalKilos: conStock.reduce((total, lote) => total + lote.stock, 0),
      lotesConStock: conStock.length,
      totalAceptados: aceptados.length,
      productosConStock: grupos.length,
      vencidos,
      porVencer,
      alertas: [...vencidos, ...porVencer].sort(ordenarPorVencimiento),
      grupos,
    }
  }, [data])

  return (
    <>
      <PageHeader
        title="Inventario"
        description="Existencias por producto y lote, en orden FIFO."
        actions={
          <Link
            to="/despachos?nuevo=1"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-brand-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo despacho
          </Link>
        }
      />

      {loading ? (
        <Card>
          <LoadingBlock label="Cargando inventario…" />
        </Card>
      ) : error ? (
        <Card>
          <ErrorState error={error} onRetry={() => reload().catch(() => {})} />
        </Card>
      ) : inventario ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              label="Kilos en almacén"
              value={formatKg(inventario.totalKilos)}
              icon={Package}
              tone="brand"
            />
            <StatCard
              label="Lotes con stock"
              value={formatNumber(inventario.lotesConStock)}
              hint={`${formatNumber(inventario.totalAceptados)} aceptados`}
              icon={Boxes}
              tone="emerald"
            />
            <StatCard
              label="Productos con stock"
              value={formatNumber(inventario.productosConStock)}
              icon={Layers}
              tone="sky"
            />
            <StatCard
              label="Lotes vencidos"
              value={formatNumber(inventario.vencidos.length)}
              icon={AlertTriangle}
              tone="rose"
            />
            <StatCard
              label="Por vencer"
              value={formatNumber(inventario.porVencer.length)}
              hint={`≤ ${DIAS_POR_VENCER} días`}
              icon={Clock}
              tone="amber"
            />
          </div>

          {inventario.alertas.length > 0 ? (
            <Card className="border-amber-200">
              <CardHeader
                title="Por vencer y vencidos"
                description="Lotes con stock que requieren atención inmediata."
                actions={
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="rose">{formatNumber(inventario.vencidos.length)} vencidos</Badge>
                    <Badge tone="amber">
                      {formatNumber(inventario.porVencer.length)} por vencer
                    </Badge>
                  </div>
                }
              />
              <LotesInventarioTable lotes={inventario.alertas} showProduct />
            </Card>
          ) : null}

          {inventario.grupos.length === 0 ? (
            <Card>
              <EmptyState
                icon={Boxes}
                title="No hay inventario disponible"
                description="Cuando se acepten lotes con stock aparecerán aquí agrupados por producto."
              />
            </Card>
          ) : (
            <div className="space-y-5">
              {inventario.grupos.map((grupo) => (
                <Card key={grupo.id}>
                  <CardHeader
                    title={grupo.nombre}
                    description={`${formatNumber(grupo.lotes.length)} lote(s) con stock · orden FIFO por vencimiento`}
                    actions={<Badge tone="brand">{formatKg(grupo.stock)}</Badge>}
                  />
                  <LotesInventarioTable lotes={grupo.lotes} />
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </>
  )
}
