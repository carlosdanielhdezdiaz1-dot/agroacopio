import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Users, Wallet, CircleDollarSign, Banknote } from 'lucide-react'
import { getCuentas } from '../api/cuentas'
import ProductorFormModal from '../components/productores/ProductorFormModal'
import { Card } from '../components/ui/Card'
import Button from '../components/ui/Button'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import { Field, Input } from '../components/ui/Field'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import { Table, Td, Th, Tr } from '../components/ui/Table'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { formatKg, formatMoney } from '../lib/format'

export default function Productores() {
  const cuentasQuery = useAsync(() => getCuentas(), [])
  useRealtime(['productores', 'lotes', 'pagos'], () => cuentasQuery.reload().catch(() => {}))
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const cuentas = cuentasQuery.data || []
  const query = search.trim().toLocaleLowerCase('es')
  const filtradas = cuentas.filter(({ productor }) =>
    [productor.codigo, productor.nombre, productor.telefono]
      .filter(Boolean)
      .some((value) => String(value).toLocaleLowerCase('es').includes(query)),
  )
  const resumen = cuentas.reduce(
    (total, cuenta) => ({
      acreditado: total.acreditado + (Number(cuenta.acreditado) || 0),
      pagado: total.pagado + (Number(cuenta.pagado) || 0),
      saldo: total.saldo + (Number(cuenta.saldo) || 0),
    }),
    { acreditado: 0, pagado: 0, saldo: 0 },
  )

  const handleCreated = () => {
    setModalOpen(false)
    cuentasQuery.reload().catch(() => {})
  }

  return (
    <>
      <PageHeader
        title="Productores"
        description="Registro y cuenta de cada productor."
        actions={
          <Button icon={Plus} onClick={() => setModalOpen(true)}>
            Nuevo productor
          </Button>
        }
      />

      {cuentasQuery.loading && !cuentasQuery.data ? (
        <Card>
          <LoadingBlock label="Cargando productores…" />
        </Card>
      ) : cuentasQuery.error && !cuentasQuery.data ? (
        <Card>
          <ErrorState
            error={cuentasQuery.error}
            onRetry={() => cuentasQuery.reload().catch(() => {})}
          />
        </Card>
      ) : (
        <>
          <section
            aria-label="Resumen de cuentas de productores"
            className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard label="Productores" value={cuentas.length} icon={Users} tone="brand" />
            <StatCard
              label="Deuda pendiente"
              value={formatMoney(resumen.saldo)}
              icon={Wallet}
              tone="amber"
            />
            <StatCard
              label="Acreditado"
              value={formatMoney(resumen.acreditado)}
              icon={CircleDollarSign}
              tone="emerald"
            />
            <StatCard
              label="Pagado"
              value={formatMoney(resumen.pagado)}
              icon={Banknote}
              tone="sky"
            />
          </section>

          <Card className="mb-4 p-5">
            <Field label="Buscar productor" htmlFor="buscar-productor">
              <div className="relative max-w-xl">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                  aria-hidden="true"
                />
                <Input
                  id="buscar-productor"
                  className="pl-9"
                  placeholder="Código, nombre o teléfono"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </Field>
          </Card>

          <Card>
            {cuentasQuery.error ? (
              <ErrorState
                error={cuentasQuery.error}
                onRetry={() => cuentasQuery.reload().catch(() => {})}
              />
            ) : filtradas.length === 0 ? (
              <EmptyState
                icon={Users}
                title={query ? 'No hay productores con esa búsqueda' : 'Todavía no hay productores'}
                description={
                  query
                    ? 'Prueba con otro código, nombre o teléfono.'
                    : 'Registra el primer productor para empezar a gestionar sus entregas y pagos.'
                }
                action={
                  query ? null : (
                    <Button icon={Plus} onClick={() => setModalOpen(true)}>
                      Nuevo productor
                    </Button>
                  )
                }
              />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Código</Th>
                    <Th>Nombre</Th>
                    <Th>Teléfono</Th>
                    <Th className="text-right">Lotes aceptados</Th>
                    <Th className="text-right">Kilos</Th>
                    <Th className="text-right">Acreditado</Th>
                    <Th className="text-right">Pagado</Th>
                    <Th className="text-right">Saldo</Th>
                    <Th>Cuenta</Th>
                  </tr>
                </thead>
                <tbody>
                  {filtradas.map((cuenta) => (
                    <Tr key={cuenta.productor.id}>
                      <Td className="font-medium text-stone-700">
                        {cuenta.productor.codigo || '—'}
                      </Td>
                      <Td className="font-medium text-stone-900">
                        {cuenta.productor.nombre || '—'}
                      </Td>
                      <Td className="whitespace-nowrap">{cuenta.productor.telefono || '—'}</Td>
                      <Td className="text-right tabular-nums">{cuenta.lotesAceptados}</Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">
                        {formatKg(cuenta.kilosAceptados)}
                      </Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">
                        {formatMoney(cuenta.acreditado)}
                      </Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">
                        {formatMoney(cuenta.pagado)}
                      </Td>
                      <Td className="whitespace-nowrap text-right font-semibold tabular-nums">
                        {formatMoney(cuenta.saldo)}
                      </Td>
                      <Td>
                        <Link
                          to={`/productores/${cuenta.productor.id}`}
                          className="font-medium text-brand-700 hover:underline"
                        >
                          Ver cuenta
                        </Link>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </>
      )}

      <ProductorFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
      />
    </>
  )
}
