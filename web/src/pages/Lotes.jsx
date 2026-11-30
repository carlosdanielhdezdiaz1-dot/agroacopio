import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, X } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import { Card, CardBody } from '../components/ui/Card'
import { Table, Th, Td, Tr } from '../components/ui/Table'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { Field, Input, Select } from '../components/ui/Field'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import Pagination from '../components/ui/Pagination'
import EstadoBadge from '../components/lotes/EstadoBadge'
import LoteFormModal from '../components/lotes/LoteFormModal'
import { useAsync } from '../hooks/useAsync'
import { useDebounce } from '../hooks/useDebounce'
import { useRealtime } from '../hooks/useRealtime'
import { listLotes } from '../api/lotes'
import { listProductores, listProductos } from '../api/catalogos'
import { ESTADOS } from '../lib/constants'
import { formatDate, formatKg, neto } from '../lib/format'

const PER_PAGE = 15
const CALIDAD_TONE = { A: 'emerald', B: 'amber', C: 'rose' }

export default function Lotes() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const q = searchParams.get('q') || ''
  const estado = searchParams.get('estado') || ''
  const producto = searchParams.get('producto') || ''
  const productor = searchParams.get('productor') || ''

  const [searchInput, setSearchInput] = useState(q)
  const debouncedQ = useDebounce(searchInput, 350)
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(() => searchParams.get('nuevo') === '1')

  const productos = useAsync(() => listProductos(), [])
  const productores = useAsync(() => listProductores(), [])
  const lotes = useAsync(
    () => listLotes({ page, perPage: PER_PAGE, estado, producto, productor, search: debouncedQ }),
    [page, estado, producto, productor, debouncedQ],
  )

  useRealtime(['lotes', 'productores', 'productos'], () => {
    lotes.reload().catch(() => {})
    productores.reload().catch(() => {})
    productos.reload().catch(() => {})
  })

  useEffect(() => {
    if ((searchParams.get('q') || '') === debouncedQ) return
    setPage(1)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (debouncedQ) next.set('q', debouncedQ)
        else next.delete('q')
        return next
      },
      { replace: true },
    )
  }, [debouncedQ])

  const updateFilter = (key, value) => {
    setPage(1)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  const limpiar = () => {
    setSearchInput('')
    setPage(1)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('q')
        next.delete('estado')
        next.delete('producto')
        next.delete('productor')
        return next
      },
      { replace: true },
    )
  }

  const closeModal = useCallback(() => {
    setModalOpen(false)
    if (!searchParams.get('nuevo')) return
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('nuevo')
        return next
      },
      { replace: true },
    )
  }, [searchParams, setSearchParams])

  const handleCreated = () => {
    closeModal()
    if (page === 1) lotes.reload().catch(() => {})
    else setPage(1)
  }

  const items = lotes.data?.items || []
  const totalItems = lotes.data?.totalItems
  const totalPages = lotes.data?.totalPages
  const currentPage = lotes.data?.page || page
  const hasFilters = Boolean(q || estado || producto || productor)

  return (
    <>
      <PageHeader
        title="Lotes"
        description="Consulta los lotes anunciados, su etapa y sus datos de recepción."
        actions={
          <Button icon={Plus} onClick={() => setModalOpen(true)}>
            Registrar lote
          </Button>
        }
      />

      <Card className="mb-4">
        <CardBody className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <Field label="Buscar" htmlFor="filtro-q" className="md:col-span-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                  aria-hidden="true"
                />
                <Input
                  id="filtro-q"
                  className="pl-9"
                  placeholder="Código, productor o producto"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </div>
            </Field>

            <Field label="Estado" htmlFor="filtro-estado">
              <Select
                id="filtro-estado"
                value={estado}
                onChange={(event) => updateFilter('estado', event.target.value)}
              >
                <option value="">Todos los estados</option>
                {ESTADOS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Producto" htmlFor="filtro-producto">
              <Select
                id="filtro-producto"
                value={producto}
                onChange={(event) => updateFilter('producto', event.target.value)}
                disabled={productos.loading}
              >
                <option value="">Todos los productos</option>
                {(productos.data || []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Productor" htmlFor="filtro-productor">
              <Select
                id="filtro-productor"
                value={productor}
                onChange={(event) => updateFilter('productor', event.target.value)}
                disabled={productores.loading}
              >
                <option value="">Todos los productores</option>
                {(productores.data || []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                    {item.codigo ? ` · ${item.codigo}` : ''}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-stone-500">
              {lotes.data
                ? `${totalItems} ${totalItems === 1 ? 'lote' : 'lotes'}`
                : 'Filtra por código, productor o producto.'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              icon={X}
              onClick={limpiar}
              disabled={!hasFilters}
            >
              Limpiar
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        {lotes.loading && !lotes.data ? (
          <LoadingBlock label="Cargando lotes…" />
        ) : lotes.error ? (
          <ErrorState error={lotes.error} onRetry={() => lotes.reload().catch(() => {})} />
        ) : items.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'Sin lotes con esos filtros' : 'Todavía no hay lotes'}
            description={
              hasFilters
                ? 'Prueba a cambiar o limpiar los filtros aplicados.'
                : 'Registra el primer lote para empezar a operar.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" icon={X} onClick={limpiar}>
                  Limpiar filtros
                </Button>
              ) : (
                <Button icon={Plus} onClick={() => setModalOpen(true)}>
                  Registrar lote
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Código</Th>
                  <Th>Producto</Th>
                  <Th>Productor</Th>
                  <Th>Estado</Th>
                  <Th className="text-right">Cant. estimada</Th>
                  <Th>Fecha prevista</Th>
                  <Th>Recepción</Th>
                  <Th className="text-right">Peso neto</Th>
                  <Th>Calidad</Th>
                  <Th className="text-right">Acciones</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((lote) => {
                  const pesoNeto = Number(lote.peso_bruto) > 0 ? neto(lote) : null
                  return (
                    <Tr key={lote.id}>
                      <Td>
                        <Link
                          to={`/lotes/${lote.id}`}
                          className="font-medium text-brand-700 hover:underline"
                        >
                          {lote.codigo}
                        </Link>
                      </Td>
                      <Td>{lote.expand?.producto?.nombre || '—'}</Td>
                      <Td>{lote.expand?.productor?.nombre || '—'}</Td>
                      <Td>
                        <EstadoBadge estado={lote.estado} />
                      </Td>
                      <Td className="text-right tabular-nums">
                        {formatKg(lote.cantidad_estimada)}
                      </Td>
                      <Td>{formatDate(lote.fecha_prevista)}</Td>
                      <Td>{formatDate(lote.fecha_recepcion)}</Td>
                      <Td className="text-right tabular-nums">
                        {pesoNeto != null ? formatKg(pesoNeto) : '—'}
                      </Td>
                      <Td>
                        {lote.calidad ? (
                          <Badge tone={CALIDAD_TONE[lote.calidad] || 'stone'}>
                            {lote.calidad}
                          </Badge>
                        ) : (
                          '—'
                        )}
                      </Td>
                      <Td className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/lotes/${lote.id}`)}
                        >
                          Ver
                        </Button>
                      </Td>
                    </Tr>
                  )
                })}
              </tbody>
            </Table>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <LoteFormModal
        open={modalOpen}
        onClose={closeModal}
        onCreated={handleCreated}
        productores={productores.data || []}
        productos={productos.data || []}
        catalogsLoading={productores.loading || productos.loading}
      />
    </>
  )
}
