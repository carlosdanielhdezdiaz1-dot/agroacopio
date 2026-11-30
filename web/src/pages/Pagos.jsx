import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CreditCard, Plus } from 'lucide-react'
import { listProductores } from '../api/catalogos'
import { listPagos } from '../api/pagos'
import PagoFormModal from '../components/pagos/PagoFormModal'
import { Card, CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import PageHeader from '../components/ui/PageHeader'
import Pagination from '../components/ui/Pagination'
import { Table, Td, Th, Tr } from '../components/ui/Table'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { formatDate, formatMoney, relationId } from '../lib/format'

const PER_PAGE = 20

export default function Pagos() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const pagosQuery = useAsync(() => listPagos({ page, perPage: PER_PAGE }), [page])
  const productoresQuery = useAsync(() => listProductores(), [])
  useRealtime(['pagos', 'lotes', 'productores'], () => {
    pagosQuery.reload().catch(() => {})
    productoresQuery.reload().catch(() => {})
  })
  const modalOpen = searchParams.get('nuevo') === '1'
  const pagos = pagosQuery.data?.items || []

  const openModal = () => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('nuevo', '1')
      return next
    })
  }

  const closeModal = () => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.delete('nuevo')
        return next
      },
      { replace: true },
    )
  }

  const handleCreated = () => {
    if (page !== 1) setPage(1)
    else pagosQuery.reload().catch(() => {})
  }

  return (
    <>
      <PageHeader
        title="Pagos"
        description="Pagos registrados a los productores."
        actions={
          <Button icon={Plus} onClick={openModal}>
            Registrar pago
          </Button>
        }
      />

      <Card>
        <CardHeader
          title="Pagos registrados"
          description="Los movimientos más recientes aparecen primero."
        />
        {pagosQuery.loading && !pagosQuery.data ? (
          <LoadingBlock label="Cargando pagos…" />
        ) : pagosQuery.error ? (
          <ErrorState
            error={pagosQuery.error}
            onRetry={() => pagosQuery.reload().catch(() => {})}
          />
        ) : pagos.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="Todavía no hay pagos"
            description="Registra el primer pago para actualizar la cuenta de un productor."
            action={
              <Button icon={Plus} onClick={openModal}>
                Registrar pago
              </Button>
            }
          />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Fecha</Th>
                  <Th>Productor</Th>
                  <Th className="text-right">Monto</Th>
                  <Th>Nota</Th>
                </tr>
              </thead>
              <tbody>
                {pagos.map((pago) => {
                  const productorId = relationId(pago.productor)
                  const productor = pago.expand?.productor ||
                    productoresQuery.data?.find((item) => item.id === productorId)
                  return (
                    <Tr key={pago.id}>
                      <Td className="whitespace-nowrap">{formatDate(pago.fecha || pago.created)}</Td>
                      <Td>
                        {productorId ? (
                          <Link
                            to={`/productores/${productorId}`}
                            className="font-medium text-brand-700 hover:underline"
                          >
                            {productor?.nombre || productor?.codigo || 'Ver productor'}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </Td>
                      <Td className="whitespace-nowrap text-right font-semibold tabular-nums">
                        {formatMoney(pago.monto)}
                      </Td>
                      <Td className="max-w-md whitespace-pre-wrap text-stone-600">{pago.nota || '—'}</Td>
                    </Tr>
                  )
                })}
              </tbody>
            </Table>
            <Pagination
              page={pagosQuery.data.page}
              totalPages={pagosQuery.data.totalPages}
              totalItems={pagosQuery.data.totalItems}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <PagoFormModal
        open={modalOpen}
        onClose={closeModal}
        onCreated={handleCreated}
        productores={productoresQuery.data}
      />
    </>
  )
}
