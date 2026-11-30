export const ESTADOS = [
  { value: 'anunciado', label: 'Anunciado' },
  { value: 'recibido', label: 'Recibido' },
  { value: 'en_control', label: 'En control' },
  { value: 'aceptado', label: 'Aceptado' },
  { value: 'rechazado', label: 'Rechazado' },
  { value: 'cancelado', label: 'Cancelado' },
]

export const ESTADO_META = {
  anunciado: {
    label: 'Anunciado',
    tone: 'sky',
    description: 'El productor anunció la entrega; aún no llega al centro.',
  },
  recibido: {
    label: 'Recibido',
    tone: 'amber',
    description: 'El lote llegó y se registró su pesaje.',
  },
  en_control: {
    label: 'En control',
    tone: 'violet',
    description: 'El lote está en revisión de calidad.',
  },
  aceptado: {
    label: 'Aceptado',
    tone: 'emerald',
    description: 'Pasó el control y está disponible en el almacén.',
  },
  rechazado: {
    label: 'Rechazado',
    tone: 'rose',
    description: 'No pasó el control; no se paga.',
  },
  cancelado: {
    label: 'Cancelado',
    tone: 'stone',
    description: 'El anuncio se canceló antes de llegar al centro.',
  },
}

export const ESTADO_TRANSICIONES = {
  anunciado: ['recibido', 'cancelado'],
  recibido: ['en_control'],
  en_control: ['aceptado', 'rechazado'],
  aceptado: [],
  rechazado: [],
  cancelado: [],
}

export const CALIDADES = [
  { value: 'A', label: 'Calidad A · 100 %', factor: 1 },
  { value: 'B', label: 'Calidad B · 70 %', factor: 0.7 },
  { value: 'C', label: 'Calidad C · 40 %', factor: 0.4 },
]

export const CALIDAD_FACTOR = { A: 1, B: 0.7, C: 0.4 }

export const DIAS_POR_VENCER = 3
