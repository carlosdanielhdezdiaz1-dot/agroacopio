import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Field, Input, Select } from '../ui/Field'
import EmptyState, { LoadingBlock } from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import DiasBadge from '../inventario/DiasBadge'
import {
  despachosPorLote,
  enriquecerLote,
  ordenarPorVencimiento,
} from '../inventario/helpers'
import { useToast } from '../ui/Toast'
import { useAsync } from '../../hooks/useAsync'
import { useRealtime } from '../../hooks/useRealtime'
import { createDespacho, listTodosLosDespachos } from '../../api/despachos'
import { listLotesAceptados } from '../../api/lotes'
import { formatDate, formatKg, getErrorMessage } from '../../lib/format'

export default function DespachoFormModal({
  open,
  onClose,
  puntosVenta = [],
  preselectedLoteId = '',
  onCreated,
}) {
  const toast = useToast()
  const [puntoVentaId, setPuntoVentaId] = useState('')
  const [loteId, setLoteId] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const { data: lotes, loading, error, reload } = useAsync(
    async () => {
      const [lotesAceptados, despachos] = await Promise.all([
        listLotesAceptados(),
        listTodosLosDespachos(),
      ])
      const mapaDespachos = despachosPorLote(despachos)
      return lotesAceptados
        .map((lote) => enriquecerLote(lote, mapaDespachos))
        .filter((lote) => lote.stock > 0)
        .sort(ordenarPorVencimiento)
    },
    [open],
    { immediate: open },
  )

  useRealtime(['lotes', 'despachos', 'productos'], () => reload().catch(() => {}), open)

  useEffect(() => {
    if (!open) return
    setPuntoVentaId('')
    setLoteId(preselectedLoteId || '')
    setCantidad('')
    setFormError('')
  }, [open, preselectedLoteId])

  useEffect(() => {
    if (!open || !lotes) return
    if (loteId && !lotes.some((lote) => lote.id === loteId)) {
      setLoteId('')
    }
  }, [open, lotes, loteId])

  const loteSeleccionado = useMemo(
    () => (lotes || []).find((lote) => lote.id === loteId) || null,
    [lotes, loteId],
  )

  const handleSubmit = async (event) => {
    event.preventDefault()
    const valor = Number(cantidad)

    if (!puntoVentaId) {
      setFormError('Selecciona un punto de venta.')
      return
    }
    if (!loteId || !loteSeleccionado) {
      setFormError('Selecciona un lote con stock disponible.')
      return
    }
    if (!cantidad || !Number.isFinite(valor) || valor <= 0) {
      setFormError('Ingresa una cantidad mayor que cero.')
      return
    }
    if (valor > loteSeleccionado.stock) {
      setFormError(
        `La cantidad supera el stock disponible del lote (${formatKg(loteSeleccionado.stock)}).`,
      )
      return
    }

    setSubmitting(true)
    setFormError('')
    try {
      await createDespacho({
        lote: loteId,
        punto_venta: puntoVentaId,
        cantidad: valor,
      })
      toast.success('Despacho registrado correctamente.')
      onCreated?.()
      onClose?.()
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nuevo despacho"
      description="Registra la salida de un lote hacia un punto de venta."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="despacho-form"
            loading={submitting}
            disabled={loading || Boolean(error) || !lotes || lotes.length === 0}
          >
            Registrar despacho
          </Button>
        </>
      }
    >
      {loading || (!lotes && !error) ? (
        <LoadingBlock label="Cargando lotes disponibles…" />
      ) : error ? (
        <ErrorState
          error={error}
          title="No se pudieron cargar los lotes"
          onRetry={() => reload().catch(() => {})}
        />
      ) : !lotes || lotes.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No hay lotes con stock"
          description="Necesitas al menos un lote aceptado con existencia para registrar un despacho."
        />
      ) : (
        <form id="despacho-form" onSubmit={handleSubmit} className="space-y-4">
          <Field label="Punto de venta" htmlFor="despacho-punto-venta" required>
            <Select
              id="despacho-punto-venta"
              value={puntoVentaId}
              onChange={(event) => setPuntoVentaId(event.target.value)}
              required
            >
              <option value="">Selecciona un punto de venta…</option>
              {puntosVenta.map((punto) => (
                <option key={punto.id} value={punto.id}>
                  {punto.nombre}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Lote"
            htmlFor="despacho-lote"
            hint="Solo se listan lotes aceptados con stock, ordenados por vencimiento (FIFO)."
            required
          >
            <Select
              id="despacho-lote"
              value={loteId}
              onChange={(event) => {
                setLoteId(event.target.value)
                setCantidad('')
                setFormError('')
              }}
              required
            >
              <option value="">Selecciona un lote…</option>
              {lotes.map((lote) => (
                <option key={lote.id} value={lote.id}>
                  {lote.codigo || 'Sin código'} · {lote.expand?.producto?.nombre || 'Producto'} ·{' '}
                  {formatKg(lote.stock)} · vence{' '}
                  {lote.fechaVencimiento ? formatDate(lote.fechaVencimiento) : 's/f'}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Cantidad (kg)"
            htmlFor="despacho-cantidad"
            hint={
              loteSeleccionado
                ? `Máximo disponible: ${formatKg(loteSeleccionado.stock)}`
                : 'Selecciona un lote para conocer el máximo disponible.'
            }
            required
          >
            <Input
              id="despacho-cantidad"
              type="number"
              min="0.01"
              step="0.01"
              max={loteSeleccionado ? loteSeleccionado.stock : undefined}
              inputMode="decimal"
              placeholder="0.00"
              value={cantidad}
              onChange={(event) => {
                setCantidad(event.target.value)
                setFormError('')
              }}
              required
            />
          </Field>

          {loteSeleccionado ? (
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-stone-900">
                    {loteSeleccionado.expand?.producto?.nombre || 'Producto'}
                  </p>
                  <p className="text-xs text-stone-500">
                    Lote {loteSeleccionado.codigo || '—'} ·{' '}
                    {loteSeleccionado.expand?.productor?.nombre || 'Productor desconocido'}
                  </p>
                </div>
                <DiasBadge dias={loteSeleccionado.dias} />
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-stone-500">Stock disponible</dt>
                  <dd className="font-semibold text-stone-900">
                    {formatKg(loteSeleccionado.stock)}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">Vencimiento</dt>
                  <dd className="font-semibold text-stone-900">
                    {loteSeleccionado.fechaVencimiento
                      ? formatDate(loteSeleccionado.fechaVencimiento)
                      : 'Sin vencimiento'}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">Días restantes</dt>
                  <dd className="font-semibold text-stone-900">
                    {loteSeleccionado.dias === null ? '—' : `${loteSeleccionado.dias} d`}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500">Despachado</dt>
                  <dd className="font-semibold text-stone-900">
                    {formatKg(loteSeleccionado.despachado)}
                  </dd>
                </div>
              </dl>

              {loteSeleccionado.dias !== null && loteSeleccionado.dias < 0 ? (
                <p className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  Este lote está vencido; el servidor rechazará el despacho.
                </p>
              ) : null}
            </div>
          ) : null}

          {formError ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </p>
          ) : null}
        </form>
      )}
    </Modal>
  )
}
