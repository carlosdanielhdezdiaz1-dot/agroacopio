import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Boxes,
  CalendarClock,
  CreditCard,
  Package,
  Plus,
  Truck,
  Wallet,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getResumen } from '../api/resumen'
import EstadoBadge from '../components/lotes/EstadoBadge'
import Badge from '../components/ui/Badge'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import EmptyState, { LoadingBlock } from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import { useAsync } from '../hooks/useAsync'
import { useRealtime } from '../hooks/useRealtime'
import { ESTADOS, ESTADO_META } from '../lib/constants'
import {
  formatDate,
  formatDateTime,
  formatKg,
  formatMoney,
  formatNumber,
  relationId,
} from '../lib/format'

const linkClass = 'font-medium text-brand-700 transition hover:text-brand-900 hover:underline'

function QuickAction({ to, icon: Icon, children, primary = false }) {
  return (
    <Link
      to={to}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${
        primary
          ? 'bg-brand-700 text-white shadow-sm hover:bg-brand-800'
          : 'border border-stone-300 bg-white text-stone-700 shadow-sm hover:bg-stone-50'
      }`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {children}
    </Link>
  )
}

function BarRow({ label, value, max, color = 'bg-brand-600', to, suffix }) {
  const width = max > 0 ? Math.min((value / max) * 100, 100) : 0
  const content = (
    <>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="truncate font-medium text-stone-700">{label}</span>
        <span className="shrink-0 tabular-nums text-stone-600">
          {formatNumber(value)}{suffix ? ` ${suffix}` : ''}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${width}%` }}
          aria-hidden="true"
        />
      </div>
    </>
  )

  return to ? (
    <Link
      to={to}
      className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      {content}
    </Link>
  ) : (
    <div>{content}</div>
  )
}

function VencimientoRow({ item, vencido }) {
  const lote = item.lote || {}
  const loteId = lote.id || relationId(item.lote)
  const dias = Number(item.dias)

  return (
    <div className="flex flex-col gap-2 border-b border-stone-100 py-3 last:border-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-stone-800">
          {lote.expand?.producto?.nombre || 'Producto sin nombre'}
        </p>
        <p className="mt-0.5 text-xs text-stone-500">
          Lote{' '}
          {loteId ? (
            <Link to={`/lotes/${loteId}`} className={linkClass}>
              {lote.codigo || 'Ver lote'}
            </Link>
          ) : (
            lote.codigo || '—'
          )}
          <span className="mx-1.5 text-stone-300">·</span>
          {formatKg(item.stock)}
          <span className="mx-1.5 text-stone-300">·</span>
          Vence {formatDate(item.vence)}
        </p>
      </div>
      <Badge tone={vencido ? 'rose' : 'amber'} className="self-start sm:self-auto">
        {vencido
          ? `${formatNumber(Math.abs(dias))} ${Math.abs(dias) === 1 ? 'día vencido' : 'días vencidos'}`
          : dias === 0
            ? 'Vence hoy'
            : `En ${formatNumber(dias)} ${dias === 1 ? 'día' : 'días'}`}
      </Badge>
    </div>
  )
}

function EstadoSection({ title, items, vencido }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-stone-800">{title}</h3>
        <Badge tone={vencido ? 'rose' : 'amber'}>{items.length}</Badge>
      </div>
      {items.length ? (
        <div>
          {items.map((item, index) => (
            <VencimientoRow
              key={item.lote?.id || `${title}-${index}`}
              item={item}
              vencido={vencido}
            />
          ))}
        </div>
      ) : (
        <p className="py-3 text-sm text-stone-500">
          {vencido ? 'No hay lotes vencidos.' : 'No hay lotes por vencer en los próximos días.'}
        </p>
      )}
    </div>
  )
}

function Actividad({ evento }) {
  const lote = evento.expand?.lote || {}
  const loteId = lote.id || relationId(evento.lote)
  const anterior = ESTADO_META[evento.estado_anterior]?.label || evento.estado_anterior || '—'
  const nuevo = ESTADO_META[evento.estado_nuevo]?.label || evento.estado_nuevo || '—'

  return (
    <li className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Activity className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-stone-700">
          {loteId ? (
            <Link to={`/lotes/${loteId}`} className={linkClass}>
              {lote.codigo || 'Lote'}
            </Link>
          ) : (
            <span className="font-medium">{lote.codigo || 'Lote'}</span>
          )}
          <span className="mx-1.5 text-stone-400">·</span>
          {anterior}{' '}
          <ArrowRight className="mx-1 inline h-3.5 w-3.5 text-stone-400" aria-hidden="true" />{' '}
          {nuevo}
        </p>
        <p className="mt-0.5 text-xs text-stone-500">{formatDateTime(evento.fecha)}</p>
      </div>
      <EstadoBadge estado={evento.estado_nuevo} className="hidden shrink-0 sm:inline-flex" />
    </li>
  )
}

export default function Dashboard() {
  const resumen = useAsync(() => getResumen(), [])
  useRealtime(['lotes', 'despachos', 'pagos', 'eventos', 'productos', 'productores'], () => {
    resumen.reload().catch(() => {})
  })
  const data = resumen.data
  const cuentas = data?.cuentas || []
  const cuentasConSaldo = cuentas.filter((cuenta) => Number(cuenta.saldo) > 0)
  const cuentasVisibles = (cuentasConSaldo.length ? cuentasConSaldo : cuentas).slice(0, 6)
  const maxKilosProducto = Math.max(
    0,
    ...(data?.porProducto || []).map((producto) => Number(producto.kilos) || 0),
  )

  return (
    <>
      <PageHeader
        title="Resumen"
        description="Visión de conjunto del centro de acopio."
        actions={
          <>
            <QuickAction to="/lotes?nuevo=1" icon={Plus} primary>
              Registrar lote
            </QuickAction>
            <QuickAction to="/despachos?nuevo=1" icon={Truck}>
              Nuevo despacho
            </QuickAction>
            <QuickAction to="/pagos?nuevo=1" icon={CreditCard}>
              Registrar pago
            </QuickAction>
          </>
        }
      />

      {resumen.loading ? (
        <Card>
          <LoadingBlock label="Cargando el resumen…" />
        </Card>
      ) : resumen.error ? (
        <Card>
          <ErrorState error={resumen.error} onRetry={() => resumen.reload().catch(() => {})} />
        </Card>
      ) : data ? (
        <div className="space-y-6">
          <section
            aria-label="Indicadores principales"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              label="Lotes totales"
              value={formatNumber(data.totalLotes)}
              hint="En todos los estados"
              icon={Package}
              tone="brand"
            />
            <StatCard
              label="Kilos en almacén"
              value={formatKg(data.kilosAlmacen)}
              hint="Stock de lotes aceptados"
              icon={Boxes}
              tone="emerald"
            />
            <StatCard
              label="Deuda pendiente"
              value={formatMoney(data.deudaTotal)}
              hint="Saldo de productores"
              icon={Wallet}
              tone="amber"
            />
            <StatCard
              label="Por vencer"
              value={formatNumber(data.porVencer?.length || 0)}
              hint="En los próximos 3 días"
              icon={CalendarClock}
              tone="rose"
            />
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader title="Lotes por etapa" description="Cantidad de lotes en cada estado." />
              <CardBody>
                {data.totalLotes ? (
                  <div className="space-y-4">
                    {ESTADOS.map(({ value, label }) => (
                      <BarRow
                        key={value}
                        label={label}
                        value={data.porEstado?.[value] || 0}
                        max={data.totalLotes}
                        color={{
                          anunciado: 'bg-sky-500',
                          recibido: 'bg-amber-500',
                          en_control: 'bg-violet-500',
                          aceptado: 'bg-emerald-500',
                          rechazado: 'bg-rose-500',
                          cancelado: 'bg-stone-400',
                        }[value]}
                        to={`/lotes?estado=${value}`}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Package}
                    title="Todavía no hay lotes"
                    description="Cuando registres lotes, aquí verás su distribución por etapa."
                    action={<Link to="/lotes?nuevo=1" className={linkClass}>Registrar el primer lote</Link>}
                  />
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Kilos por producto" description="Stock disponible de lotes aceptados." />
              <CardBody>
                {data.porProducto?.length ? (
                  <div className="space-y-5">
                    {data.porProducto.map((item) => (
                      <BarRow
                        key={item.producto?.id || item.producto?.nombre}
                        label={item.producto?.nombre || 'Producto sin nombre'}
                        value={item.kilos}
                        max={maxKilosProducto}
                        suffix="kg"
                        color="bg-emerald-500"
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Boxes}
                    title="Sin producto en almacén"
                    description="Los kilos aparecerán aquí cuando se acepten lotes."
                  />
                )}
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Vencimientos"
              description="Lotes vencidos y próximos a vencer."
              actions={
                <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                  <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
                  Revisa el stock a tiempo
                </span>
              }
            />
            <CardBody className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <EstadoSection title="Vencidos" items={data.vencidos || []} vencido />
              <EstadoSection title="Por vencer" items={data.porVencer || []} vencido={false} />
            </CardBody>
          </Card>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader
                title="Cuentas pendientes"
                description="Productores con saldo por pagar."
                actions={
                  <Link
                    to="/productores"
                    className={`${linkClass} inline-flex items-center gap-1 text-sm`}
                  >
                    Ver productores
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                }
              />
              <CardBody>
                {cuentasVisibles.length ? (
                  <div className="divide-y divide-stone-100">
                    {cuentasVisibles.map((cuenta) => (
                      <div
                        key={cuenta.productor.id}
                        className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/productores/${cuenta.productor.id}`}
                            className={`${linkClass} block truncate text-sm`}
                          >
                            {cuenta.productor.nombre || cuenta.productor.codigo || 'Productor'}
                          </Link>
                          <p className="mt-0.5 text-xs text-stone-500">
                            {formatNumber(cuenta.lotesAceptados)}{' '}
                            {cuenta.lotesAceptados === 1 ? 'lote' : 'lotes'} aceptados
                            <span className="mx-1.5 text-stone-300">·</span>
                            {formatKg(cuenta.kilosAceptados)}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-semibold tabular-nums text-stone-900">
                          {formatMoney(cuenta.saldo)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Wallet}
                    title="Sin cuentas para mostrar"
                    description="Las cuentas de productores aparecerán aquí."
                    action={<Link to="/productores" className={linkClass}>Ver productores</Link>}
                  />
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Actividad reciente" description="Últimos cambios de estado registrados." />
              <CardBody>
                {data.eventosRecientes?.length ? (
                  <ul className="divide-y divide-stone-100">
                    {data.eventosRecientes.slice(0, 6).map((evento) => (
                      <Actividad key={evento.id} evento={evento} />
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={Activity}
                    title="Sin actividad reciente"
                    description="Los cambios de estado de los lotes aparecerán aquí."
                  />
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      ) : null}
    </>
  )
}
