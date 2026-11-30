import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Truck } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { Field, Select } from '../components/ui/Field'
import { Table, Td, Th, Tr } from '../components/ui/Table'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import Pagination from '../components/ui/Pagination'
import DespachoFormModal from '../components/despachos/DespachoFormModal'
import { listDespachos } from '../api/despachos'
import { listPuntosVenta } from '../api/catalogos'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { formatDate, formatKg } from '../lib/format'

export default function Despachos() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [puntoVenta, setPuntoVenta] = useState('')

  const modalOpen = searchParams.get('nuevo') === '1'
  const preselectedLoteId = searchParams.get('lote') || ''

  const { data, loading, error, reload } = useAsync(
    () => listDespachos({ page, perPage: 20, puntoVenta: puntoVenta || undefined }),
    [page, puntoVenta],
  )

  const puntosVentaQuery = useAsync(listPuntosVenta, [])
  const puntosVenta = puntosVentaQuery.data || []

  useRealtime(['despachos', 'lotes', 'puntos_venta'], () => {
    reload().catch(() => {})
    puntosVentaQuery.reload().catch(() => {})
  })

  const openModal = () => {
    const next = new URLSearchParams(searchParams)
    next.set('nuevo', '1')
    setSearchParams(next)
  }

  const closeModal = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('nuevo')
    next.delete('lote')
    setSearchParams(next, { replace: true })
  }

  const handleCreated = () => {
    if (page !== 1) {
      setPage(1)
    } else {
      reload().catch(() => {})
    }
  }

  const despachos = data?.items || []

  return (
    <>
      <PageHeader
        title="Despachos"
        description="Salidas de inventario hacia los puntos de venta."
        actions={
          <Button icon={Plus} onClick={openModal}>
            Nuevo despacho
          </Button>
        }
      />

      <div className="space-y-6">
        <Card>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <Field label="Punto de venta" htmlFor="filtro-punto-venta" className="sm:max-w-xs">
              <Select
                id="filtro-punto-venta"
                value={puntoVenta}
                onChange={(event) => {
                  setPuntoVenta(event.target.value)
                  setPage(1)
                }}
              >
                <option value="">Todos los puntos de venta</option>
                {puntosVenta.map((punto) => (
                  <option key={punto.id} value={punto.id}>
                    {punto.nombre}
                  </option>
                ))}
              </Select>
            </Field>
            <p className="text-xs text-stone-500">
              {data ? `${data.totalItems} despacho(s) registrado(s)` : '—'}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Salidas registradas"
            description="Los despachos más recientes aparecen primero."
          />

          {loading ? (
            <LoadingBlock label="Cargando despachos…" />
          ) : error ? (
            <ErrorState error={error} onRetry={() => reload().catch(() => {})} />
          ) : despachos.length === 0 ? (
            <EmptyState
              icon={Truck}
              title={puntoVenta ? 'Sin despachos en este punto de venta' : 'Aún no hay despachos'}
              description={
                puntoVenta
                  ? 'Prueba con otro punto de venta o registra una nueva salida.'
                  : 'Registra la primera salida de inventario hacia un punto de venta.'
              }
              action={
                <Button icon={Plus} onClick={openModal}>
                  Nuevo despacho
                </Button>
              }
            />
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <Th>Fecha</Th>
                    <Th>Lote</Th>
                    <Th>Producto</Th>
                    <Th>Productor</Th>
                    <Th>Punto de venta</Th>
                    <Th className="text-right">Cantidad</Th>
                  </tr>
                </thead>
                <tbody>
                  {despachos.map((despacho) => {
                    const lote = despacho.expand?.lote
                    return (
                      <Tr key={despacho.id}>
                        <Td className="whitespace-nowrap text-stone-600">
                          {formatDate(despacho.fecha)}
                        </Td>
                        <Td>
                          {lote ? (
                            <Link
                              to={`/lotes/${lote.id}`}
                              className="font-medium text-brand-700 hover:underline"
                            >
                              {lote.codigo || '—'}
                            </Link>
                          ) : (
                            <span className="text-stone-400">—</span>
                          )}
                        </Td>
                        <Td className="text-stone-700">
                          {lote?.expand?.producto?.nombre || '—'}
                        </Td>
                        <Td className="text-stone-700">
                          {lote?.expand?.productor?.nombre || '—'}
                        </Td>
                        <Td className="text-stone-700">
                          {despacho.expand?.punto_venta?.nombre || '—'}
                        </Td>
                        <Td className="text-right font-semibold tabular-nums text-stone-900">
                          {formatKg(despacho.cantidad)}
                        </Td>
                      </Tr>
                    )
                  })}
                </tbody>
              </Table>
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                totalItems={data.totalItems}
                onPageChange={setPage}
              />
            </>
          )}
        </Card>
      </div>

      <DespachoFormModal
        open={modalOpen}
        onClose={closeModal}
        puntosVenta={puntosVenta}
        preselectedLoteId={preselectedLoteId}
        onCreated={handleCreated}
      />
    </>
  )
}
