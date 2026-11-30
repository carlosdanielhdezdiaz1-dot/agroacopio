import { useEffect, useState } from 'react'
import { createRecord, updateRecord } from '../../api/client'
import { getErrorMessage } from '../../lib/format'
import Button from '../ui/Button'
import { Field, Input } from '../ui/Field'
import Modal from '../ui/Modal'
import { useToast } from '../ui/Toast'

const emptyValues = () => ({ nombre: '', precio_kilo: '', vida_util_dias: '' })

function validate(values) {
  const errors = {}
  const precio = Number(values.precio_kilo)
  const vidaUtil = Number(values.vida_util_dias)

  if (!values.nombre.trim()) errors.nombre = 'Escribe el nombre del producto.'
  if (!values.precio_kilo || !Number.isFinite(precio) || precio <= 0) {
    errors.precio_kilo = 'El precio por kilo debe ser un número mayor que cero.'
  }
  if (!values.vida_util_dias || !Number.isInteger(vidaUtil) || vidaUtil < 1) {
    errors.vida_util_dias = 'La vida útil debe ser un número entero de al menos 1 día.'
  }
  return errors
}

export default function ProductoFormModal({ open, producto, onClose, onSaved }) {
  const toast = useToast()
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const editing = Boolean(producto)

  useEffect(() => {
    if (!open) return
    setValues(
      producto
        ? {
            nombre: producto.nombre || '',
            precio_kilo: String(producto.precio_kilo ?? ''),
            vida_util_dias: String(producto.vida_util_dias ?? ''),
          }
        : emptyValues(),
    )
    setErrors({})
    setServerError('')
    setSubmitting(false)
  }, [open, producto])

  const update = (key) => (event) => {
    const value = event.target.value
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
    setServerError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validate(values)
    setErrors(nextErrors)
    setServerError('')
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const data = {
        nombre: values.nombre.trim(),
        precio_kilo: Number(values.precio_kilo),
        vida_util_dias: Number(values.vida_util_dias),
      }
      if (editing) {
        await updateRecord('productos', producto.id, data)
        toast.success('Producto actualizado correctamente.')
      } else {
        await createRecord('productos', data)
        toast.success('Producto creado correctamente.')
      }
      onSaved?.()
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
      title={editing ? 'Editar producto' : 'Nuevo producto'}
      description="Completa los datos del catálogo de productos."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form="producto-form" loading={submitting}>
            {editing ? 'Guardar cambios' : 'Crear producto'}
          </Button>
        </>
      }
    >
      <form id="producto-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
        {serverError ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {serverError}
          </div>
        ) : null}

        <Field label="Nombre" htmlFor="producto-nombre" required error={errors.nombre}>
          <Input
            id="producto-nombre"
            autoComplete="off"
            maxLength={120}
            value={values.nombre}
            onChange={update('nombre')}
            placeholder="Nombre del producto"
            required
          />
        </Field>

        <Field
          label="Precio por kilo"
          htmlFor="producto-precio-kilo"
          required
          error={errors.precio_kilo}
        >
          <Input
            id="producto-precio-kilo"
            type="number"
            min="0.01"
            step="any"
            inputMode="decimal"
            value={values.precio_kilo}
            onChange={update('precio_kilo')}
            placeholder="0.00"
            required
          />
        </Field>

        <Field
          label="Vida útil (días)"
          htmlFor="producto-vida-util"
          required
          error={errors.vida_util_dias}
        >
          <Input
            id="producto-vida-util"
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={values.vida_util_dias}
            onChange={update('vida_util_dias')}
            placeholder="1"
            required
          />
        </Field>
      </form>
    </Modal>
  )
}
