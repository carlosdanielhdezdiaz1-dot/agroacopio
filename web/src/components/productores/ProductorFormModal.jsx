import { useEffect, useState } from 'react'
import { createRecord } from '../../api/client'
import Button from '../ui/Button'
import { Field, Input } from '../ui/Field'
import Modal from '../ui/Modal'
import { useToast } from '../ui/Toast'
import { getErrorMessage } from '../../lib/format'

const emptyValues = () => ({ nombre: '', telefono: '' })

function validate(values) {
  const errors = {}
  if (!values.nombre.trim()) errors.nombre = 'Escribe el nombre del productor.'
  if (!/^\d{8}$/.test(values.telefono)) {
    errors.telefono = 'El teléfono debe tener exactamente 8 dígitos.'
  }
  return errors
}

export default function ProductorFormModal({ open, onClose, onCreated }) {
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
      const created = await createRecord('productores', {
        nombre: values.nombre.trim(),
        telefono: values.telefono,
      })
      toast.success(
        created.codigo
          ? `Productor ${created.codigo} creado correctamente.`
          : 'Productor creado correctamente.',
      )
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
      title="Nuevo productor"
      description="El código se asignará automáticamente al guardar."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form="productor-form" loading={submitting}>
            Crear productor
          </Button>
        </>
      }
    >
      <form id="productor-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
        {serverError ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {serverError}
          </div>
        ) : null}

        <Field label="Nombre" htmlFor="productor-nombre" required error={errors.nombre}>
          <Input
            id="productor-nombre"
            autoComplete="name"
            maxLength={120}
            value={values.nombre}
            onChange={update('nombre')}
            placeholder="Nombre y apellidos"
            required
          />
        </Field>

        <Field
          label="Teléfono"
          htmlFor="productor-telefono"
          required
          error={errors.telefono}
          hint="Introduce los 8 dígitos, sin espacios ni guiones."
        >
          <Input
            id="productor-telefono"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={8}
            value={values.telefono}
            onChange={update('telefono')}
            placeholder="12345678"
            required
          />
        </Field>
      </form>
    </Modal>
  )
}
