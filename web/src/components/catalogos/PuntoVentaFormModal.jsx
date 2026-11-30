import { useEffect, useState } from 'react'
import { createRecord, updateRecord } from '../../api/client'
import { getErrorMessage } from '../../lib/format'
import Button from '../ui/Button'
import { Field, Input } from '../ui/Field'
import Modal from '../ui/Modal'
import { useToast } from '../ui/Toast'

const emptyValues = () => ({ nombre: '', direccion: '' })

export default function PuntoVentaFormModal({ open, puntoVenta, onClose, onSaved }) {
  const toast = useToast()
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const editing = Boolean(puntoVenta)

  useEffect(() => {
    if (!open) return
    setValues(
      puntoVenta
        ? { nombre: puntoVenta.nombre || '', direccion: puntoVenta.direccion || '' }
        : emptyValues(),
    )
    setErrors({})
    setServerError('')
    setSubmitting(false)
  }, [open, puntoVenta])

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
    const nextErrors = {}
    if (!values.nombre.trim()) nextErrors.nombre = 'Escribe el nombre del punto de venta.'
    setErrors(nextErrors)
    setServerError('')
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const data = {
        nombre: values.nombre.trim(),
        direccion: values.direccion.trim(),
      }
      if (editing) {
        await updateRecord('puntos_venta', puntoVenta.id, data)
        toast.success('Punto de venta actualizado correctamente.')
      } else {
        await createRecord('puntos_venta', data)
        toast.success('Punto de venta creado correctamente.')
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
      title={editing ? 'Editar punto de venta' : 'Nuevo punto de venta'}
      description="Indica el nombre y, si lo deseas, la dirección del destino."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form="punto-venta-form" loading={submitting}>
            {editing ? 'Guardar cambios' : 'Crear punto de venta'}
          </Button>
        </>
      }
    >
      <form id="punto-venta-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
        {serverError ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {serverError}
          </div>
        ) : null}

        <Field label="Nombre" htmlFor="punto-venta-nombre" required error={errors.nombre}>
          <Input
            id="punto-venta-nombre"
            autoComplete="organization"
            maxLength={120}
            value={values.nombre}
            onChange={update('nombre')}
            placeholder="Nombre del punto de venta"
            required
          />
        </Field>

        <Field label="Dirección" htmlFor="punto-venta-direccion" hint="Opcional">
          <Input
            id="punto-venta-direccion"
            autoComplete="street-address"
            maxLength={240}
            value={values.direccion}
            onChange={update('direccion')}
            placeholder="Calle, número, localidad"
          />
        </Field>
      </form>
    </Modal>
  )
}
