import { useState } from 'react'
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { deleteRecord } from '../api/client'
import { listProductos } from '../api/catalogos'
import ProductoFormModal from '../components/catalogos/ProductoFormModal'
import Button from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import { Field, Input } from '../components/ui/Field'
import PageHeader from '../components/ui/PageHeader'
import { Table, Td, Th, Tr } from '../components/ui/Table'
import { useToast } from '../components/ui/Toast'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { formatMoney, getErrorMessage } from '../lib/format'

export default function Productos() {
  const productosQuery = useAsync(listProductos, [])
  useRealtime(['productos', 'lotes'], () => productosQuery.reload().catch(() => {}))
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deletingId, setDeletingId] = useState('')
  const productos = productosQuery.data || []
  const query = search.trim().toLocaleLowerCase('es')
  const filtrados = productos.filter((producto) =>
    String(producto.nombre || '').toLocaleLowerCase('es').includes(query),
  )

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (producto) => {
    setEditing(producto)
    setFormOpen(true)
  }

  const handleSaved = () => {
    setFormOpen(false)
    setEditing(null)
    productosQuery.reload().catch(() => {})
  }

  const handleDelete = async () => {
    if (!deleting || deletingId) return
    setDeletingId(deleting.id)
    try {
      await deleteRecord('productos', deleting.id)
      productosQuery.setData((current) => (current || []).filter((item) => item.id !== deleting.id))
      toast.success('Producto eliminado correctamente.')
      setDeleting(null)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setDeletingId('')
    }
  }

  return (
    <>
      <PageHeader
        title="Productos"
        description="Catálogo, precio vigente y vida útil."
        actions={
          <Button icon={Plus} onClick={openCreate}>
            Nuevo producto
          </Button>
        }
      />

      {productosQuery.loading && !productosQuery.data ? (
        <Card>
          <LoadingBlock label="Cargando productos…" />
        </Card>
      ) : productosQuery.error && !productosQuery.data ? (
        <Card>
          <ErrorState
            error={productosQuery.error}
            onRetry={() => productosQuery.reload().catch(() => {})}
          />
        </Card>
      ) : (
        <>
          <Card className="mb-4 p-5">
            <Field label="Buscar producto" htmlFor="buscar-producto">
              <div className="relative max-w-xl">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                  aria-hidden="true"
                />
                <Input
                  id="buscar-producto"
                  className="pl-9"
                  placeholder="Nombre del producto"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </Field>
          </Card>

          <Card>
            {productosQuery.error ? (
              <ErrorState
                error={productosQuery.error}
                onRetry={() => productosQuery.reload().catch(() => {})}
              />
            ) : filtrados.length === 0 ? (
              <EmptyState
                icon={Package}
                title={query ? 'No hay productos con esa búsqueda' : 'Todavía no hay productos'}
                description={
                  query
                    ? 'Prueba con otro nombre.'
                    : 'Registra el primer producto para completar el catálogo.'
                }
                action={
                  query ? null : (
                    <Button icon={Plus} onClick={openCreate}>
                      Nuevo producto
                    </Button>
                  )
                }
              />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Nombre</Th>
                    <Th className="text-right">Precio por kg</Th>
                    <Th className="text-right">Vida útil</Th>
                    <Th className="text-right">Acciones</Th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((producto) => (
                    <Tr key={producto.id}>
                      <Td className="font-medium text-stone-900">{producto.nombre || '—'}</Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">
                        {formatMoney(producto.precio_kilo)}
                      </Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">
                        {producto.vida_util_dias} días
                      </Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Pencil}
                            onClick={() => openEdit(producto)}
                            aria-label={`Editar ${producto.nombre}`}
                          >
                            Editar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Trash2}
                            className="text-rose-700 hover:bg-rose-50"
                            onClick={() => setDeleting(producto)}
                            aria-label={`Eliminar ${producto.nombre}`}
                          >
                            Eliminar
                          </Button>
                        </div>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </>
      )}

      <ProductoFormModal
        open={formOpen}
        producto={editing}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => (deletingId ? null : setDeleting(null))}
        onConfirm={handleDelete}
        title="Eliminar producto"
        description={`¿Quieres eliminar «${deleting?.nombre || ''}»? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar producto"
        tone="danger"
        loading={Boolean(deletingId)}
      >
        <p className="text-sm text-stone-600">
          Si el producto tiene lotes asociados, el servidor impedirá su eliminación.
        </p>
      </ConfirmDialog>
    </>
  )
}
