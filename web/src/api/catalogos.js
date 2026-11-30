import { listAll } from './client'

export function listProductores() {
  return listAll('productores', { sort: 'codigo' })
}

export function listProductos() {
  return listAll('productos', { sort: 'nombre' })
}

export function listPuntosVenta() {
  return listAll('puntos_venta', { sort: 'nombre' })
}
