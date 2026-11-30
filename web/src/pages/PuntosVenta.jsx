import { useState } from 'react'
import { MapPin, Pencil, Plus, Store, Trash2 } from 'lucide-react'
import { deleteRecord } from '../api/client'
import { listPuntosVenta } from '../api/catalogos'
import PuntoVentaFormModal from '../components/catalogos/PuntoVentaFormModal'
import Button from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import PageHeader from '../components/ui/PageHeader'
import { Table, Td, Th, Tr } from '../components/ui/Table'
import { useToast } from '../components/ui/Toast'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { getErrorMessage } from '../lib/format'

export default function PuntosVenta() {
  const puntosQuery = useAsync(listPuntosVenta, [])
  useRealtime(['puntos_venta', 'despachos'], () => puntosQuery.reload().catch(() => {}))
  const toast = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deletingId, setDeletingId] = useState('')
  const puntos = puntosQuery.data || []

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (punto) => {
    setEditing(punto)
    setFormOpen(true)
  }

  const handleSaved = () => {
    setFormOpen(false)
    setEditing(null)
    puntosQuery.reload().catch(() => {})
  }

  const handleDelete = async () => {
    if (!deleting || deletingId) return
    setDeletingId(deleting.id)
    try {
      await deleteRecord('puntos_venta', deleting.id)
      puntosQuery.setData((current) => (current || []).filter((item) => item.id !== deleting.id))
      toast.success('Punto de venta eliminado correctamente.')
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
        title="Puntos de venta"
        description="Destinos de los despachos del centro."
        actions={
          <Button icon={Plus} onClick={openCreate}>
            Nuevo punto de venta
          </Button>
        }
      />

      {puntosQuery.loading && !puntosQuery.data ? (
        <Card>
          <LoadingBlock label="Cargando puntos de venta…" />
        </Card>
      ) : puntosQuery.error && !puntosQuery.data ? (
        <Card>
          <ErrorState
            error={puntosQuery.error}
            onRetry={() => puntosQuery.reload().catch(() => {})}
          />
        </Card>
      ) : (
        <Card>
          {puntosQuery.error ? (
            <ErrorState
              error={puntosQuery.error}
              onRetry={() => puntosQuery.reload().catch(() => {})}
            />
          ) : puntos.length === 0 ? (
            <EmptyState
              icon={Store}
              title="Todavía no hay puntos de venta"
              description="Registra el primer destino para poder gestionar los despachos."
              action={
                <Button icon={Plus} onClick={openCreate}>
                  Nuevo punto de venta
                </Button>
              }
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Nombre</Th>
                  <Th>Dirección</Th>
                  <Th className="text-right">Acciones</Th>
                </tr>
              </thead>
              <tbody>
                {puntos.map((punto) => (
                  <Tr key={punto.id}>
                    <Td className="font-medium text-stone-900">{punto.nombre || '—'}</Td>
                    <Td>
                      <span className="inline-flex items-center gap-2">
                        {punto.direccion ? (
                          <MapPin
                            className="h-4 w-4 shrink-0 text-stone-400"
                            aria-hidden="true"
                          />
                        ) : null}
                        {punto.direccion || '—'}
                      </span>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Pencil}
                          onClick={() => openEdit(punto)}
                          aria-label={`Editar ${punto.nombre}`}
                        >
                          Editar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Trash2}
                          className="text-rose-700 hover:bg-rose-50"
                          onClick={() => setDeleting(punto)}
                          aria-label={`Eliminar ${punto.nombre}`}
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
      )}

      <PuntoVentaFormModal
        open={formOpen}
        puntoVenta={editing}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => (deletingId ? null : setDeleting(null))}
        onConfirm={handleDelete}
        title="Eliminar punto de venta"
        description={`¿Quieres eliminar «${deleting?.nombre || ''}»? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar punto de venta"
        tone="danger"
        loading={Boolean(deletingId)}
      >
        <p className="text-sm text-stone-600">
          Si el punto de venta tiene despachos asociados, el servidor impedirá su eliminación.
        </p>
      </ConfirmDialog>
    </>
  )
}
