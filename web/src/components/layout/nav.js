import {
  LayoutDashboard,
  Package,
  Store,
  Truck,
  Users,
  Wallet,
  Warehouse,
  Wheat,
} from 'lucide-react'

export const navGroups = [
  {
    label: 'Operación',
    items: [
      { to: '/', label: 'Resumen', icon: LayoutDashboard, end: true },
      { to: '/lotes', label: 'Lotes', icon: Package },
      { to: '/inventario', label: 'Inventario', icon: Warehouse },
      { to: '/despachos', label: 'Despachos', icon: Truck },
    ],
  },
  {
    label: 'Personas',
    items: [
      { to: '/productores', label: 'Productores', icon: Users },
      { to: '/pagos', label: 'Pagos', icon: Wallet },
    ],
  },
  {
    label: 'Catálogos',
    items: [
      { to: '/productos', label: 'Productos', icon: Wheat },
      { to: '/puntos-venta', label: 'Puntos de venta', icon: Store },
    ],
  },
]
