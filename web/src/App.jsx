import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import { ToastProvider } from './components/ui/Toast'
import Dashboard from './pages/Dashboard'
import Despachos from './pages/Despachos'
import Inventario from './pages/Inventario'
import LoteDetalle from './pages/LoteDetalle'
import Lotes from './pages/Lotes'
import NoEncontrado from './pages/NoEncontrado'
import Pagos from './pages/Pagos'
import ProductorDetalle from './pages/ProductorDetalle'
import Productores from './pages/Productores'
import Productos from './pages/Productos'
import PuntosVenta from './pages/PuntosVenta'

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="lotes" element={<Lotes />} />
          <Route path="lotes/:id" element={<LoteDetalle />} />
          <Route path="inventario" element={<Inventario />} />
          <Route path="despachos" element={<Despachos />} />
          <Route path="productores" element={<Productores />} />
          <Route path="productores/:id" element={<ProductorDetalle />} />
          <Route path="pagos" element={<Pagos />} />
          <Route path="productos" element={<Productos />} />
          <Route path="puntos-venta" element={<PuntosVenta />} />
          <Route path="*" element={<NoEncontrado />} />
        </Route>
      </Routes>
    </ToastProvider>
  )
}
