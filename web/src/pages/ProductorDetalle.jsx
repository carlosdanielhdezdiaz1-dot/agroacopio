import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, CreditCard, History, Package, SearchX, Wallet } from 'lucide-react'
import { getCuentaProductor } from '../api/cuentas'
import { listEventosByLotes } from '../api/eventos'
import { listLotesByProductor } from '../api/lotes'
import { listTodosLosPagos } from '../api/pagos'
import EstadoBadge from '../components/lotes/EstadoBadge'
import PagoFormModal from '../components/pagos/PagoFormModal'
import Badge from '../components/ui/Badge'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import { Table, Td, Th, Tr } from '../components/ui/Table'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { ESTADO_META } from '../lib/constants'
import {
  formatDate,
  formatDateTime,
  formatKg,
  formatMoney,
  neto,
  relationId,
  valorLote,
} from '../lib/format'

const CALIDAD_TONE = { A: 'emerald', B: 'amber', C: 'rose' }

function ProductorTimeline({ eventos, lotes }) {
  if (!eventos.length) {
    return (
      <EmptyState
        icon={History}
        title="Sin historial"
        description="Todavía no hay cambios de estado en los lotes de este productor."
      />
    )
  }

  const lotesPorId = new Map(lotes.map((lote) => [lote.id, lote]))
  const ordenados = [...eventos].sort(
    (a, b) => new Date(String(b.fecha || b.created || '').replace(' ', 'T')) -
      new Date(String(a.fecha || a.created || '').replace(' ', 'T')),
  )

  return (
    <div className="relative">
      <span className="absolute bottom-3 left-3 top-3 w-px bg-stone-200" aria-hidden="true" />
      <ol className="space-y-5">
        {ordenados.map((evento) => {
          const loteId = relationId(evento.lote)
          const lote = evento.expand?.lote || lotesPorId.get(loteId)
          const anterior = ESTADO_META[evento.estado_anterior]?.label || evento.estado_anterior || 'Inicio'
          return (
            <li key={evento.id} className="relative flex gap-3">
              <span
                className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white ring-4 ring-white"
                aria-hidden="true"
              >
                <History className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 pt-0.5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {loteId ? (
                    <Link to={`/lotes/${loteId}`} className="font-medium text-brand-700 hover:underline">
                      {lote?.codigo || 'Ver lote'}
                    </Link>
                  ) : (
                    <span className="font-medium text-stone-700">{lote?.codigo || 'Lote'}</span>
                  )}
                  <span className="text-stone-400">·</span>
                  <span className="text-stone-600">{anterior}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                  <EstadoBadge estado={evento.estado_nuevo} />
                </div>
                <p className="mt-1 text-xs text-stone-500">{formatDateTime(evento.fecha)}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default function ProductorDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [pagoOpen, setPagoOpen] = useState(false)

  const cuentaQuery = useAsync(() => getCuentaProductor(id), [id])
  const lotesQuery = useAsync(() => listLotesByProductor(id), [id])
  const pagosQuery = useAsync(async () => {
    const pagos = await listTodosLosPagos()
    return pagos.filter((pago) => relationId(pago.productor) === id)
  }, [id])

  const lotes = lotesQuery.data || []
  const lotesKey = lotes.map((lote) => lote.id).join(',')
  const eventosQuery = useAsync(
    () => listEventosByLotes(lotes.map((lote) => lote.id)),
    [id, lotesKey],
  )
  const cuenta = cuentaQuery.data
  const reloadAll = useCallback(
    () =>
      Promise.allSettled([
        cuentaQuery.reload(),
        lotesQuery.reload(),
        pagosQuery.reload(),
        eventosQuery.reload(),
      ]),
    [cuentaQuery.reload, lotesQuery.reload, pagosQuery.reload, eventosQuery.reload],
  )

  useRealtime(['productores', 'lotes', 'pagos', 'eventos'], reloadAll)

  if (cuentaQuery.loading && !cuenta) {
    return (
      <>
        <PageHeader backTo="/productores" backLabel="Volver a productores" title="Productor" />
        <Card>
          <LoadingBlock label="Cargando cuenta del productor…" />
        </Card>
      </>
    )
  }

  if (cuentaQuery.error && !cuenta) {
    const noEncontrado = cuentaQuery.error.status === 404
    return (
      <>
        <PageHeader
          backTo="/productores"
          backLabel="Volver a productores"
          title={noEncontrado ? 'Productor no encontrado' : 'Cuenta del productor'}
        />
        <Card>
          {noEncontrado ? (
            <EmptyState
              icon={SearchX}
              title="Productor no encontrado"
              description="El productor que buscas no existe o ya no está disponible."
              action={
                <Button variant="secondary" onClick={() => navigate('/productores')}>
                  Volver a productores
                </Button>
              }
            />
          ) : (
            <ErrorState
              error={cuentaQuery.error}
              onRetry={() => cuentaQuery.reload().catch(() => {})}
              title="No se pudo cargar la cuenta"
            />
          )}
        </Card>
      </>
    )
  }

  if (!cuenta) {
    return (
      <>
        <PageHeader backTo="/productores" backLabel="Volver a productores" title="Productor" />
        <Card>
          <EmptyState
            icon={SearchX}
            title="Productor no encontrado"
            description="No existe una cuenta asociada a este productor."
            action={
              <Button variant="secondary" onClick={() => navigate('/productores')}>
                Volver a productores
              </Button>
            }
          />
        </Card>
      </>
    )
  }

  const productor = cuenta.productor

  return (
    <>
      <PageHeader
        backTo="/productores"
        backLabel="Volver a productores"
        eyebrow={productor.codigo || 'Productor'}
        title={productor.nombre || 'Productor'}
        description={productor.telefono ? `Teléfono: ${productor.telefono}` : 'Cuenta, lotes, pagos e historial.'}
        actions={
          <Button
            icon={CreditCard}
            onClick={() => setPagoOpen(true)}
            disabled={Number(cuenta.saldo) <= 0}
          >
            Registrar pago
          </Button>
        }
      />

      <section
        aria-label="Resumen de cuenta"
        className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        <StatCard label="Acreditado" value={formatMoney(cuenta.acreditado)} icon={Wallet} tone="emerald" />
        <StatCard label="Pagado" value={formatMoney(cuenta.pagado)} icon={CreditCard} tone="sky" />
        <StatCard label="Saldo pendiente" value={formatMoney(cuenta.saldo)} icon={Wallet} tone="amber" />
        <StatCard label="Lotes aceptados" value={cuenta.lotesAceptados} icon={Package} tone="brand" />
        <StatCard label="Kilos aceptados" value={formatKg(cuenta.kilosAceptados)} icon={Package} tone="violet" />
      </section>

      <div className="space-y-6">
        <Card>
          <CardHeader title="Lotes del productor" description="Entregas registradas y su valoración." />
          {lotesQuery.loading && !lotesQuery.data ? (
            <LoadingBlock label="Cargando lotes…" />
          ) : lotesQuery.error ? (
            <ErrorState
              error={lotesQuery.error}
              onRetry={() => lotesQuery.reload().catch(() => {})}
              title="No se pudieron cargar los lotes"
            />
          ) : lotes.length === 0 ? (
            <EmptyState icon={Package} title="Sin lotes" description="Este productor todavía no tiene lotes registrados." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Código</Th>
                  <Th>Producto</Th>
                  <Th>Estado</Th>
                  <Th className="text-right">Neto</Th>
                  <Th>Calidad</Th>
                  <Th className="text-right">Valor</Th>
                  <Th>Recepción</Th>
                </tr>
              </thead>
              <tbody>
                {lotes.map((lote) => (
                  <Tr key={lote.id}>
                    <Td>
                      <Link to={`/lotes/${lote.id}`} className="font-medium text-brand-700 hover:underline">
                        {lote.codigo || 'Ver lote'}
                      </Link>
                    </Td>
                    <Td>{lote.expand?.producto?.nombre || '—'}</Td>
                    <Td><EstadoBadge estado={lote.estado} /></Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">
                      {lote.peso_bruto != null ? formatKg(neto(lote)) : '—'}
                    </Td>
                    <Td>
                      {lote.calidad ? (
                        <Badge tone={CALIDAD_TONE[lote.calidad] || 'stone'}>{lote.calidad}</Badge>
                      ) : '—'}
                    </Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">
                      {lote.peso_bruto != null && lote.calidad && lote.precio_kilo != null
                        ? formatMoney(valorLote(lote))
                        : '—'}
                    </Td>
                    <Td className="whitespace-nowrap">{formatDate(lote.fecha_recepcion)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader title="Pagos" description="Pagos registrados para este productor." />
          {pagosQuery.loading && !pagosQuery.data ? (
            <LoadingBlock label="Cargando pagos…" />
          ) : pagosQuery.error ? (
            <ErrorState
              error={pagosQuery.error}
              onRetry={() => pagosQuery.reload().catch(() => {})}
              title="No se pudieron cargar los pagos"
            />
          ) : !pagosQuery.data?.length ? (
            <EmptyState icon={Wallet} title="Sin pagos" description="Todavía no hay pagos registrados para este productor." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Fecha</Th>
                  <Th className="text-right">Monto</Th>
                  <Th>Nota</Th>
                </tr>
              </thead>
              <tbody>
                {pagosQuery.data.map((pago) => (
                  <Tr key={pago.id}>
                    <Td className="whitespace-nowrap">{formatDate(pago.fecha || pago.created)}</Td>
                    <Td className="whitespace-nowrap text-right font-semibold tabular-nums">
                      {formatMoney(pago.monto)}
                    </Td>
                    <Td className="max-w-md whitespace-pre-wrap text-stone-600">{pago.nota || '—'}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader title="Historial de lotes" description="Transiciones de estado y fecha de cada cambio." />
          <CardBody>
            {((lotesQuery.loading && !lotesQuery.data) ||
              (eventosQuery.loading && !eventosQuery.data)) ? (
              <LoadingBlock label="Cargando historial…" />
            ) : eventosQuery.error ? (
              <ErrorState
                error={eventosQuery.error}
                onRetry={() => eventosQuery.reload().catch(() => {})}
                title="No se pudo cargar el historial"
              />
            ) : (
              <ProductorTimeline eventos={eventosQuery.data || []} lotes={lotes} />
            )}
          </CardBody>
        </Card>
      </div>

      <PagoFormModal
        open={pagoOpen}
        onClose={() => setPagoOpen(false)}
        onCreated={() => reloadAll()}
        productorFijo={productor.id}
      />
    </>
  )
}
