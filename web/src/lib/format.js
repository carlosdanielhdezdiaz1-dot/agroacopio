import { CALIDAD_FACTOR } from './constants'

export function cn(...values) {
  return values.filter(Boolean).join(' ')
}

export function relationId(value) {
  return Array.isArray(value) ? value[0] : value
}

export function parseDate(value) {
  if (!value) return null
  const date = new Date(String(value).replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? null : date
}

const dateFormatter = new Intl.DateTimeFormat('es-CU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat('es-CU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const numberFormatter = new Intl.NumberFormat('es-CU', {
  maximumFractionDigits: 1,
})

const moneyFormatter = (() => {
  try {
    return new Intl.NumberFormat('es-CU', {
      style: 'currency',
      currency: 'CUP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  } catch {
    return new Intl.NumberFormat('es-CU', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }
})()

export function formatDate(value) {
  const date = parseDate(value)
  return date ? dateFormatter.format(date) : '—'
}

export function formatDateTime(value) {
  const date = parseDate(value)
  return date ? dateTimeFormatter.format(date) : '—'
}

export function formatNumber(value, maximumFractionDigits = 1) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '0'
  return new Intl.NumberFormat('es-CU', { maximumFractionDigits }).format(number)
}

export function formatKg(value) {
  return `${formatNumber(value, 1)} kg`
}

export function formatMoney(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return moneyFormatter.format(0)
  return moneyFormatter.format(number)
}

export function todayInput() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function toInputDate(value) {
  const date = parseDate(value)
  if (!date) return ''
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function addDays(value, days) {
  const date = parseDate(value)
  if (!date) return null
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function daysUntil(value) {
  const date = parseDate(value)
  if (!date) return null
  const today = new Date()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round((end - start) / 86400000)
}

export function neto(lote) {
  const bruto = Number(lote?.peso_bruto) || 0
  const recipiente = Number(lote?.peso_recipiente) || 0
  return Math.max(bruto - recipiente, 0)
}

export function factorCalidad(calidad) {
  return CALIDAD_FACTOR[calidad] ?? 0
}

export function valorLote(lote) {
  return neto(lote) * (Number(lote?.precio_kilo) || 0) * factorCalidad(lote?.calidad)
}

export function vencimiento(lote) {
  const vidaUtil = Number(lote?.expand?.producto?.vida_util_dias)
  if (!Number.isFinite(vidaUtil) || vidaUtil <= 0) return null
  return addDays(lote?.fecha_recepcion || lote?.created, vidaUtil)
}

export function getErrorMessage(error) {
  if (!error) return 'Ocurrió un error inesperado.'
  if (error.status === 0 || /failed to fetch|networkerror|load failed/i.test(error.message || '')) {
    return 'No se pudo conectar con el servidor. Verifica que PocketBase esté arrancado en el puerto 8090.'
  }
  const data = error?.response?.data
  if (data && typeof data === 'object') {
    const first = Object.values(data).find((item) => item?.message)
    if (first?.message) return first.message
  }
  return error.message || 'Ocurrió un error inesperado.'
}
