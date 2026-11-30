import { useEffect, useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Field, Input } from '../ui/Field'
import { useToast } from '../ui/Toast'
import { recibirLote } from '../../api/lotes'
import { cn, formatKg, getErrorMessage } from '../../lib/format'

export default function AccionRecibirModal({ open, onClose, lote, onSuccess }) {
  const toast = useToast()
  const [pesoBruto, setPesoBruto] = useState('')
  const [pesoRecipiente, setPesoRecipiente] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setPesoBruto('')
    setPesoRecipiente('')
    setError(null)
    setSubmitting(false)
  }, [open])

  const brutoNum = Number(pesoBruto)
  const recipienteNum = Number(pesoRecipiente || 0)
  const netoCalc = brutoNum - recipienteNum
  const netoValido = pesoBruto !== '' && Number.isFinite(netoCalc) && netoCalc > 0

  const validar = () => {
    if (pesoBruto === '' || !Number.isFinite(brutoNum) || brutoNum <= 0) {
      return 'El peso bruto debe ser mayor a 0.'
    }
    if (pesoRecipiente !== '' && (!Number.isFinite(recipienteNum) || recipienteNum < 0)) {
      return 'El peso del recipiente no puede ser negativo.'
    }
    if (recipienteNum >= brutoNum) {
      return 'El peso del recipiente debe ser menor al peso bruto.'
    }
    if (netoCalc <= 0) {
      return 'El peso neto debe ser mayor a 0.'
    }
    return null
  }

  const handleClose = () => {
    if (!submitting) onClose?.()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const message = validar()
    if (message) {
      setError(message)
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await recibirLote(lote.id, { peso_bruto: brutoNum, peso_recipiente: recipienteNum })
      toast.success('Lote recibido correctamente.')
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
      title="Recibir lote"
      description={`Registra el pesaje de ${lote?.codigo || 'el lote'} al llegar al centro.`}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form="recibir-lote-form" loading={submitting}>
            Confirmar recepción
          </Button>
        </>
      }
    >
      <form id="recibir-lote-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Peso bruto"
            htmlFor="peso_bruto"
            required
            hint="Peso total con recipiente, en kg."
          >
            <Input
              id="peso_bruto"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              value={pesoBruto}
              onChange={(event) => setPesoBruto(event.target.value)}
              disabled={submitting}
              autoFocus
            />
          </Field>
          <Field
            label="Peso recipiente"
            htmlFor="peso_recipiente"
            hint="Peso del recipiente, en kg."
          >
            <Input
              id="peso_recipiente"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              value={pesoRecipiente}
              onChange={(event) => setPesoRecipiente(event.target.value)}
              disabled={submitting}
            />
          </Field>
        </div>

        <div className="rounded-lg bg-stone-50 px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-stone-400">
            Peso neto calculado
          </p>
          <p
            className={cn(
              'mt-1 text-lg font-semibold',
              netoValido ? 'text-stone-900' : 'text-stone-400',
            )}
          >
            {netoValido ? formatKg(netoCalc) : '—'}
          </p>
        </div>

        {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}
      </form>
    </Modal>
  )
}
