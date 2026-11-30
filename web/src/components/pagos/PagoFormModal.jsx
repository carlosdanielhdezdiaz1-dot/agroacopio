import { useEffect, useMemo, useState } from 'react'
import { getCuentas } from '../../api/cuentas'
import { createPago } from '../../api/pagos'
import { useAsync } from '../../hooks/useAsync'
import { useRealtime } from '../../hooks/useRealtime'
import { formatMoney, getErrorMessage, relationId } from '../../lib/format'
import Button from '../ui/Button'
import EmptyState, { LoadingBlock } from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import { Field, Input, Select, Textarea } from '../ui/Field'
import Modal from '../ui/Modal'
import { useToast } from '../ui/Toast'

function fixedProducerId(value) {
  if (value && typeof value === 'object') return value.id || relationId(value)
  return relationId(value) || ''
}

export default function PagoFormModal({
  open,
  onClose,
  onCreated,
  productorFijo,
  productores,
}) {
  const toast = useToast()
  const fixedId = fixedProducerId(productorFijo)
  const cuentasQuery = useAsync(() => getCuentas(), [open], { immediate: open })
  useRealtime(
    ['productores', 'lotes', 'pagos'],
    () => cuentasQuery.reload().catch(() => {}),
    open,
  )
  const [values, setValues] = useState({ productor: fixedId, monto: '', nota: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const cuentas = cuentasQuery.data || []
  const productorRecords = useMemo(() => {
    if (productores?.length) return productores
    return cuentas.map((cuenta) => cuenta.productor)
  }, [productores, cuentas])
  const productorSeleccionado = productorRecords.find((item) => item.id === values.productor)
  const cuentaSeleccionada = cuentas.find((item) => item.productor.id === values.productor)
  const saldo = Number(cuentaSeleccionada?.saldo) || 0
  const sinProductores = !cuentasQuery.loading && !cuentasQuery.error && productorRecords.length === 0

  useEffect(() => {
    if (!open) return
    setValues({ productor: fixedId, monto: '', nota: '' })
    setErrors({})
    setServerError('')
    setSubmitting(false)
  }, [open, fixedId])

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => {
      if (!current[key] && (key !== 'productor' || !current.monto)) return current
      const next = { ...current }
      delete next[key]
      if (key === 'productor') delete next.monto
      return next
    })
    setServerError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    const nextErrors = {}
    const monto = Number(values.monto)
    if (!values.productor) nextErrors.productor = 'Selecciona un productor.'
    if (!values.monto || !Number.isFinite(monto) || monto <= 0) {
      nextErrors.monto = 'Indica un monto mayor que 0.'
    } else if (monto > saldo) {
      nextErrors.monto = `El monto supera el saldo disponible (${formatMoney(saldo)}).`
    }
    setErrors(nextErrors)
    setServerError('')
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const created = await createPago({
        productor: values.productor,
        monto,
        nota: values.nota,
      })
      toast.success(`Pago de ${formatMoney(created.monto ?? monto)} registrado correctamente.`)
      await onCreated?.(created)
      onClose?.()
    } catch (error) {
      const message = getErrorMessage(error)
      setServerError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar pago"
      description="El saldo se actualiza al guardar; el servidor verifica el monto disponible."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="pago-form"
            loading={submitting}
            disabled={cuentasQuery.loading || Boolean(cuentasQuery.error) || sinProductores}
          >
            Registrar pago
          </Button>
        </>
      }
    >
      {cuentasQuery.loading && !cuentasQuery.data ? (
        <LoadingBlock label="Cargando saldos…" />
      ) : cuentasQuery.error ? (
        <ErrorState
          error={cuentasQuery.error}
          onRetry={() => cuentasQuery.reload().catch(() => {})}
          title="No se pudieron cargar los saldos"
        />
      ) : sinProductores ? (
        <EmptyState
          title="No hay productores disponibles"
          description="Registra un productor antes de crear un pago."
        />
      ) : (
        <form id="pago-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
          {serverError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {serverError}
            </div>
          ) : null}

          {fixedId ? (
            <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Productor</p>
              <p className="mt-1 font-semibold text-stone-900">
                {productorSeleccionado?.nombre || 'Productor'}
                {productorSeleccionado?.codigo ? ` · ${productorSeleccionado.codigo}` : ''}
              </p>
            </div>
          ) : (
            <Field label="Productor" htmlFor="pago-productor" required error={errors.productor}>
              <Select id="pago-productor" value={values.productor} onChange={update('productor')}>
                <option value="">Selecciona un productor</option>
                {productorRecords.map((productor) => (
                  <option key={productor.id} value={productor.id}>
                    {productor.nombre}
                    {productor.codigo ? ` · ${productor.codigo}` : ''}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <div className="rounded-lg bg-brand-50 px-4 py-3 text-sm">
            <span className="text-brand-800">Saldo disponible</span>
            <span className="float-right font-semibold tabular-nums text-brand-900">
              {formatMoney(saldo)}
            </span>
          </div>

          <Field label="Monto" htmlFor="pago-monto" required error={errors.monto}>
            <Input
              id="pago-monto"
              type="number"
              inputMode="decimal"
              min="0.01"
              max={saldo}
              step="0.01"
              placeholder="0,00"
              value={values.monto}
              onChange={update('monto')}
              required
            />
          </Field>

          <Field label="Nota" htmlFor="pago-nota" hint="Opcional.">
            <Textarea
              id="pago-nota"
              maxLength={500}
              placeholder="Detalle del pago"
              value={values.nota}
              onChange={update('nota')}
            />
          </Field>
        </form>
      )}
    </Modal>
  )
}
