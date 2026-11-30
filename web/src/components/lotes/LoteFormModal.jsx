import { useEffect, useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Field, Input, Select } from '../ui/Field'
import { useToast } from '../ui/Toast'
import { createLote } from '../../api/lotes'
import { getErrorMessage, todayInput } from '../../lib/format'

const emptyValues = () => ({
  productor: '',
  producto: '',
  cantidad: '',
  fecha: todayInput(),
})

function validate(values) {
  const errors = {}
  if (!values.productor) errors.productor = 'Selecciona un productor.'
  if (!values.producto) errors.producto = 'Selecciona un producto.'

  const cantidad = Number(values.cantidad)
  if (!values.cantidad || !Number.isFinite(cantidad) || cantidad <= 0) {
    errors.cantidad = 'Indica una cantidad mayor que 0.'
  }

  if (!values.fecha) {
    errors.fecha = 'Indica la fecha prevista.'
  } else if (values.fecha < todayInput()) {
    errors.fecha = 'La fecha no puede ser anterior a hoy.'
  }

  return errors
}

export default function LoteFormModal({
  open,
  onClose,
  onCreated,
  productores = [],
  productos = [],
  catalogsLoading = false,
}) {
  const toast = useToast()

  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setValues(emptyValues())
    setErrors({})
    setServerError('')
    setSubmitting(false)
  }, [open])

  const update = (key) => (event) => {
    const value = event.target.value
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validate(values)
    setErrors(nextErrors)
    setServerError('')
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const created = await createLote({
        productor: values.productor,
        producto: values.producto,
        cantidad_estimada: Number(values.cantidad),
        fecha_prevista: values.fecha,
      })
      toast.success(`Lote ${created.codigo} creado`)
      onCreated?.(created)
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
      title="Registrar lote"
      description="Anuncia la entrega de un productor al centro de acopio."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form="lote-form" loading={submitting}>
            Registrar lote
          </Button>
        </>
      }
    >
      <form id="lote-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
        {serverError ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {serverError}
          </div>
        ) : null}

        <Field
          label="Productor"
          htmlFor="lote-productor"
          required
          error={errors.productor}
        >
          <Select
            id="lote-productor"
            value={values.productor}
            onChange={update('productor')}
            disabled={catalogsLoading}
          >
            <option value="">
              {catalogsLoading ? 'Cargando productores…' : 'Selecciona un productor'}
            </option>
            {productores.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
                {item.codigo ? ` · ${item.codigo}` : ''}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Producto" htmlFor="lote-producto" required error={errors.producto}>
          <Select
            id="lote-producto"
            value={values.producto}
            onChange={update('producto')}
            disabled={catalogsLoading}
          >
            <option value="">
              {catalogsLoading ? 'Cargando productos…' : 'Selecciona un producto'}
            </option>
            {productos.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Cantidad estimada (kg)"
            htmlFor="lote-cantidad"
            required
            error={errors.cantidad}
          >
            <Input
              id="lote-cantidad"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              placeholder="0,00"
              value={values.cantidad}
              onChange={update('cantidad')}
            />
          </Field>

          <Field
            label="Fecha prevista"
            htmlFor="lote-fecha"
            required
            error={errors.fecha}
          >
            <Input
              id="lote-fecha"
              type="date"
              min={todayInput()}
              value={values.fecha}
              onChange={update('fecha')}
            />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
