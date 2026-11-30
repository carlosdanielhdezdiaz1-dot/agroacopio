import { useEffect, useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Field, Textarea } from '../ui/Field'
import { useToast } from '../ui/Toast'
import { rechazarLote } from '../../api/lotes'
import { getErrorMessage } from '../../lib/format'

export default function AccionRechazarModal({ open, onClose, lote, onSuccess }) {
  const toast = useToast()
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setMotivo('')
    setError(null)
    setSubmitting(false)
  }, [open])

  const handleClose = () => {
    if (!submitting) onClose?.()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const texto = motivo.trim()
    if (!texto) {
      setError('Indica el motivo del rechazo.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await rechazarLote(lote.id, texto)
      toast.success('Lote rechazado.')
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
      title="Rechazar lote"
      description={`Registra por qué ${lote?.codigo || 'el lote'} no pasó el control de calidad.`}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form="rechazar-lote-form" variant="danger" loading={submitting}>
            Rechazar lote
          </Button>
        </>
      }
    >
      <form id="rechazar-lote-form" onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Motivo de rechazo"
          htmlFor="motivo_rechazo"
          required
          hint="Quedará registrado en el historial del lote."
        >
          <Textarea
            id="motivo_rechazo"
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
            placeholder="Ej. Fruta con daños, humedad excesiva…"
            maxLength={500}
            disabled={submitting}
            autoFocus
          />
        </Field>

        {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}
      </form>
    </Modal>
  )
}
