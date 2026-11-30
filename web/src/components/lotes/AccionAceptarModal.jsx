import { useEffect, useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Field, Select } from '../ui/Field'
import { useToast } from '../ui/Toast'
import { aceptarLote } from '../../api/lotes'
import { CALIDADES } from '../../lib/constants'
import { formatMoney, getErrorMessage } from '../../lib/format'

export default function AccionAceptarModal({ open, onClose, lote, onSuccess }) {
  const toast = useToast()
  const [calidad, setCalidad] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setCalidad('')
    setError(null)
    setSubmitting(false)
  }, [open])

  const precioProducto = lote?.expand?.producto?.precio_kilo

  const handleClose = () => {
    if (!submitting) onClose?.()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!calidad) {
      setError('Selecciona una calidad para aceptar el lote.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await aceptarLote(lote.id, calidad)
      toast.success('Lote aceptado. El precio quedó congelado.')
      await onSuccess?.()
      onClose?.()
    } catch (err) {
      const detail = getErrorMessage(err)
      setError(detail)
      toast.error(detail)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Aceptar lote"
      description={`Define la calidad de ${lote?.codigo || 'el lote'} para cerrar el control.`}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="aceptar-lote-form"
            variant="success"
            loading={submitting}
          >
            Aceptar lote
          </Button>
        </>
      }
    >
      <form id="aceptar-lote-form" onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Calidad"
          htmlFor="calidad"
          required
          hint="La calidad define el factor de valoración del lote."
        >
          <Select
            id="calidad"
            value={calidad}
            onChange={(event) => setCalidad(event.target.value)}
            disabled={submitting}
          >
            <option value="" disabled>
              Selecciona una calidad
            </option>
            {CALIDADES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>

        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
          <p>
            Al aceptar, el precio por kilo se copia del producto y queda congelado para este lote.
          </p>
          {precioProducto != null ? (
            <p className="mt-1 font-medium">
              Precio del producto: {formatMoney(precioProducto)} / kg
            </p>
          ) : null}
        </div>

        {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}
      </form>
    </Modal>
  )
}
