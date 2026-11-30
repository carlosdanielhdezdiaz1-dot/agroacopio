import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Ban, CheckCircle2, ClipboardCheck, PackageCheck, SearchX, Truck, XCircle } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import Button from '../components/ui/Button'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import { Table, Td, Th, Tr } from '../components/ui/Table'
import { useToast } from '../components/ui/Toast'
import EstadoBadge from '../components/lotes/EstadoBadge'
import EventTimeline from '../components/lotes/EventTimeline'
import AccionRecibirModal from '../components/lotes/AccionRecibirModal'
import AccionAceptarModal from '../components/lotes/AccionAceptarModal'
import AccionRechazarModal from '../components/lotes/AccionRechazarModal'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { cancelarLote, getLote, pasarAControl } from '../api/lotes'
import { listEventosByLote } from '../api/eventos'
import { listDespachos } from '../api/despachos'
import { CALIDADES, DIAS_POR_VENCER } from '../lib/constants'
import {
  cn,
  daysUntil,
  formatDate,
  formatKg,
  formatMoney,
  getErrorMessage,
  neto,
  relationId,
  valorLote,
  vencimiento,
} from '../lib/format'
import { pb } from '../lib/pb'

const FINAL_NOTES = {
  aceptado: {
    tone: 'emerald',
    text: 'Este lote está aceptado y sigue disponible en el almacén hasta que se despache por completo.',
  },
  rechazado: {
    tone: 'rose',
    text: 'Etapa final: el lote fue rechazado y no se paga.',
  },
  cancelado: {
    tone: 'stone',
    text: 'Etapa final: el anuncio se canceló antes de recibir el lote.',
  },
}

const NOTE_CLASSES = {
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  rose: 'border-rose-200 bg-rose-50 text-rose-800',
  stone: 'border-stone-200 bg-stone-50 text-stone-700',
}

function Dato({ label, children }) {
  const empty = children === null || children === undefined || children === ''
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-stone-400">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-stone-800">{empty ? '—' : children}</dd>
    </div>
  )
}

function textoVencimiento(dias) {
  if (dias == null) return ''
  if (dias < 0) {
    const abs = Math.abs(dias)
    return `vencido hace ${abs} ${abs === 1 ? 'día' : 'días'}`
  }
  if (dias === 0) return 'vence hoy'
  return `quedan ${dias} ${dias === 1 ? 'día' : 'días'}`
}

export default function LoteDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [modal, setModal] = useState(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  const {
    data: lote,
    error: loteError,
    reload: reloadLote,
  } = useAsync(() => getLote(id), [id])
  const {
    data: eventosData,
    loading: eventosLoading,
    error: eventosError,
    reload: reloadEventos,
  } = useAsync(() => listEventosByLote(id), [id])
  const {
    data: despachosData,
    loading: despachosLoading,
    error: despachosError,
    reload: reloadDespachos,
  } = useAsync(() => listDespachos({ lote: id, perPage: 200 }), [id])

  const despachos = useMemo(() => despachosData?.items ?? [], [despachosData])
  const despachado = useMemo(
    () => despachos.reduce((total, despacho) => total + (Number(despacho.cantidad) || 0), 0),
    [despachos],
  )
  const eventos = eventosData ?? []

  const reloadAll = useCallback(async () => {
    await Promise.allSettled([reloadLote(), reloadEventos(), reloadDespachos()])
  }, [reloadLote, reloadEventos, reloadDespachos])

  useRealtime(['lotes', 'eventos', 'despachos', 'productos'], reloadAll)

  const runConfirm = async (action, message) => {
    setConfirmLoading(true)
    try {
      await action()
      toast.success(message)
      setModal(null)
      await reloadAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setConfirmLoading(false)
    }
  }

  const notFound = loteError?.status === 404

  if (!lote) {
    return (
      <>
        <PageHeader
          backTo="/lotes"
          backLabel="Volver a lotes"
          title={notFound ? 'Lote no encontrado' : 'Lote'}
        />
        <div className="card">
          {loteError ? (
            notFound ? (
              <EmptyState
                icon={SearchX}
                title="Lote no encontrado"
                description="El lote que buscas no existe o ya no está disponible."
                action={
                  <Button variant="secondary" onClick={() => navigate('/lotes')}>
                    Volver a lotes
                  </Button>
                }
              />
            ) : (
              <ErrorState
                error={loteError}
                onRetry={() => reloadLote().catch(() => {})}
                title="No se pudo cargar el lote"
              />
            )
          ) : (
            <LoadingBlock label="Cargando lote…" />
          )}
        </div>
      </>
    )
  }

  const stock = neto(lote) - despachado
  const venc = vencimiento(lote)
  const diasVenc = venc ? daysUntil(venc) : null
  const calidadMeta = CALIDADES.find((item) => item.value === lote.calidad)
  const productorId = relationId(lote.productor)
  const fotos = Array.isArray(lote.fotos) ? lote.fotos : lote.fotos ? [lote.fotos] : []
  const finalNote = FINAL_NOTES[lote.estado]

  let acciones = null
  if (lote.estado === 'anunciado') {
    acciones = (
      <>
        <Button icon={PackageCheck} onClick={() => setModal('recibir')}>
          Recibir lote
        </Button>
        <Button variant="danger" icon={Ban} onClick={() => setModal('cancelar')}>
          Cancelar anuncio
        </Button>
      </>
    )
  } else if (lote.estado === 'recibido') {
    acciones = (
      <Button icon={ClipboardCheck} onClick={() => setModal('control')}>
        Pasar a control
      </Button>
    )
  } else if (lote.estado === 'en_control') {
    acciones = (
      <>
        <Button variant="success" icon={CheckCircle2} onClick={() => setModal('aceptar')}>
          Aceptar lote
        </Button>
        <Button variant="danger" icon={XCircle} onClick={() => setModal('rechazar')}>
          Rechazar lote
        </Button>
      </>
    )
  }

  const descripcion =
    [lote.expand?.producto?.nombre, lote.expand?.productor?.nombre].filter(Boolean).join(' · ') ||
    undefined

  return (
    <>
      <PageHeader
        backTo="/lotes"
        backLabel="Volver a lotes"
        eyebrow="Lote"
        title={lote.codigo}
        description={descripcion}
        actions={
          <>
            <EstadoBadge estado={lote.estado} />
            {acciones}
          </>
        }
      />

      {finalNote ? (
        <div className={cn('mb-4 rounded-xl border px-4 py-3 text-sm', NOTE_CLASSES[finalNote.tone])}>
          {finalNote.text}
        </div>
      ) : null}

      <div className="space-y-6">
        <Card>
          <CardHeader
            title="Datos del lote"
            description="Información general, pesaje y valoración."
          />
          <CardBody>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <Dato label="Productor">
                {productorId ? (
                  <Link
                    to={`/productores/${productorId}`}
                    className="text-brand-700 hover:underline"
                  >
                    {lote.expand?.productor?.nombre || 'Ver productor'}
                  </Link>
                ) : null}
              </Dato>
              <Dato label="Producto">{lote.expand?.producto?.nombre}</Dato>
              <Dato label="Cantidad estimada">
                {lote.cantidad_estimada != null ? formatKg(lote.cantidad_estimada) : null}
              </Dato>
              <Dato label="Fecha prevista">{formatDate(lote.fecha_prevista)}</Dato>
              <Dato label="Peso bruto">
                {lote.peso_bruto != null ? formatKg(lote.peso_bruto) : null}
              </Dato>
              <Dato label="Peso recipiente">
                {lote.peso_recipiente != null ? formatKg(lote.peso_recipiente) : null}
              </Dato>
              <Dato label="Peso neto">
                {lote.peso_bruto != null ? formatKg(neto(lote)) : null}
              </Dato>
              <Dato label="Fecha de recepción">{formatDate(lote.fecha_recepcion)}</Dato>
              <Dato label="Calidad">{calidadMeta?.label}</Dato>
              <Dato label="Precio por kilo">
                {lote.precio_kilo != null ? formatMoney(lote.precio_kilo) : null}
              </Dato>
              <Dato label="Valor del lote">
                {lote.precio_kilo != null && lote.calidad ? formatMoney(valorLote(lote)) : null}
              </Dato>
              <Dato label="Vencimiento">
                {venc ? (
                  <span
                    className={
                      diasVenc != null && diasVenc < 0
                        ? 'text-rose-600'
                        : diasVenc != null && diasVenc <= DIAS_POR_VENCER
                          ? 'text-amber-600'
                          : undefined
                    }
                  >
                    {formatDate(venc)} · {textoVencimiento(diasVenc)}
                  </span>
                ) : null}
              </Dato>
              <Dato label="Stock disponible">
                {lote.peso_bruto != null && despachosData ? (
                  <span className={stock > 0 ? undefined : 'text-rose-600'}>{formatKg(stock)}</span>
                ) : null}
              </Dato>
            </dl>

            {lote.motivo_rechazo ? (
              <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-rose-500">
                  Motivo de rechazo
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-rose-800">
                  {lote.motivo_rechazo}
                </p>
              </div>
            ) : null}

            {fotos.length ? (
              <div className="mt-5 border-t border-stone-100 pt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-400">
                  Fotos
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {fotos.map((foto) => (
                    <a
                      key={foto}
                      href={pb.files.getURL(lote, foto)}
                      target="_blank"
                      rel="noreferrer"
                      className="group block overflow-hidden rounded-lg border border-stone-200"
                    >
                      <img
                        src={pb.files.getURL(lote, foto, { thumb: '400x400' })}
                        alt={`Foto del lote ${lote.codigo}`}
                        loading="lazy"
                        className="h-32 w-full object-cover transition group-hover:scale-105"
                      />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Despachos del lote"
            description={
              despachos.length
                ? `${despachos.length} salida${despachos.length === 1 ? '' : 's'} registrada${
                    despachos.length === 1 ? '' : 's'
                  }.`
                : 'Salidas hacia puntos de venta.'
            }
          />
          {despachosLoading && !despachosData ? (
            <LoadingBlock label="Cargando despachos…" />
          ) : despachosError ? (
            <ErrorState
              error={despachosError}
              onRetry={() => reloadDespachos().catch(() => {})}
              title="No se pudieron cargar los despachos"
            />
          ) : despachos.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="Sin despachos"
              description="Este lote todavía no tiene salidas registradas."
            />
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <Th>Fecha</Th>
                    <Th>Punto de venta</Th>
                    <Th className="text-right">Cantidad</Th>
                  </tr>
                </thead>
                <tbody>
                  {despachos.map((despacho) => (
                    <Tr key={despacho.id}>
                      <Td>{formatDate(despacho.fecha)}</Td>
                      <Td>{despacho.expand?.punto_venta?.nombre || '—'}</Td>
                      <Td className="text-right">{formatKg(despacho.cantidad)}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-5 py-3 text-sm">
                <span className="text-stone-500">
                  Total despachado{' '}
                  <span className="font-semibold text-stone-800">{formatKg(despachado)}</span>
                </span>
                <span className="text-stone-500">
                  Stock restante{' '}
                  <span
                    className={cn('font-semibold', stock > 0 ? 'text-stone-800' : 'text-rose-600')}
                  >
                    {formatKg(stock)}
                  </span>
                </span>
              </div>
            </>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Historial"
            description="Cambios de estado registrados automáticamente."
          />
          <CardBody>
            {eventosLoading && !eventosData ? (
              <LoadingBlock label="Cargando historial…" />
            ) : eventosError ? (
              <ErrorState
                error={eventosError}
                onRetry={() => reloadEventos().catch(() => {})}
                title="No se pudo cargar el historial"
              />
            ) : (
              <EventTimeline eventos={eventos} />
            )}
          </CardBody>
        </Card>
      </div>

      <AccionRecibirModal
        open={modal === 'recibir'}
        onClose={() => setModal(null)}
        lote={lote}
        onSuccess={reloadAll}
      />
      <AccionAceptarModal
        open={modal === 'aceptar'}
        onClose={() => setModal(null)}
        lote={lote}
        onSuccess={reloadAll}
      />
      <AccionRechazarModal
        open={modal === 'rechazar'}
        onClose={() => setModal(null)}
        lote={lote}
        onSuccess={reloadAll}
      />

      <ConfirmDialog
        open={modal === 'cancelar'}
        onClose={() => setModal(null)}
        onConfirm={() => runConfirm(() => cancelarLote(lote.id), 'Anuncio cancelado.')}
        title="Cancelar anuncio"
        description="El lote pasará a cancelado y ya no podrá recibirse."
        confirmLabel="Cancelar lote"
        cancelLabel="Volver"
        tone="danger"
        loading={confirmLoading}
      />

      <ConfirmDialog
        open={modal === 'control'}
        onClose={() => setModal(null)}
        onConfirm={() => runConfirm(() => pasarAControl(lote.id), 'Lote en control.')}
        title="Pasar a control"
        description="El lote pasará a revisión de calidad. Los pesos quedarán congelados."
        confirmLabel="Pasar a control"
        cancelLabel="Volver"
        loading={confirmLoading}
      />
    </>
  )
}
