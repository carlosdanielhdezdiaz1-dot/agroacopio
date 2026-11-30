import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/precios_provider.dart';
import '../utils/formatters.dart';
import '../widgets/empty_state.dart';

class PreciosScreen extends StatelessWidget {
  const PreciosScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Consumer<PreciosProvider>(
      builder: (context, precios, _) => RefreshIndicator(
        onRefresh: precios.load,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          children: [
            Text('Precios vigentes', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text('Consulta los precios base y cómo influye la calidad.', style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            const SizedBox(height: 16),
            Card(
              color: Theme.of(context).colorScheme.primaryContainer.withValues(alpha: 0.45),
              child: const Padding(
                padding: EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [Icon(Icons.info_outline_rounded), SizedBox(width: 8), Text('Factores de calidad', style: TextStyle(fontWeight: FontWeight.w800))]),
                    SizedBox(height: 10),
                    Text('Calidad A = 100%   ·   Calidad B = 70%   ·   Calidad C = 40%'),
                    SizedBox(height: 4),
                    Text('El valor final se calcula con el peso neto del lote y el precio vigente al aceptarlo.'),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            if (precios.loading && precios.productos.isEmpty)
              const Padding(padding: EdgeInsets.all(36), child: Center(child: CircularProgressIndicator()))
            else if (precios.error != null && precios.productos.isEmpty)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    children: [
                      Text(precios.error!, textAlign: TextAlign.center),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(onPressed: precios.load, icon: const Icon(Icons.refresh_rounded), label: const Text('Reintentar')),
                    ],
                  ),
                ),
              )
            else if (precios.productos.isEmpty)
              const Card(child: EmptyState(icon: Icons.sell_outlined, title: 'Sin productos', message: 'El centro todavía no ha publicado precios.'))
            else ...[
              if (precios.isStale)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Text('Precios guardados en este dispositivo; pueden estar desactualizados.', style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Colors.blueGrey)),
                ),
              for (final producto in precios.productos)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(child: Text(producto.nombre, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800))),
                              Text('${formatMoney(producto.precioKilo)} / kg', style: Theme.of(context).textTheme.titleSmall?.copyWith(color: Theme.of(context).colorScheme.primary, fontWeight: FontWeight.w800)),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text('Vida útil estimada: ${producto.vidaUtilDias} días', style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Colors.blueGrey)),
                          const Divider(height: 22),
                          _CalidadPrecio(label: 'Calidad A · 100%', value: producto.precioKilo),
                          _CalidadPrecio(label: 'Calidad B · 70%', value: producto.precioKilo * 0.7),
                          _CalidadPrecio(label: 'Calidad C · 40%', value: producto.precioKilo * 0.4),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

class _CalidadPrecio extends StatelessWidget {
  const _CalidadPrecio({required this.label, required this.value});

  final String label;
  final double value;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(
          children: [
            Expanded(child: Text(label, style: Theme.of(context).textTheme.bodySmall)),
            Text('${formatMoney(value)} / kg', style: Theme.of(context).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700)),
          ],
        ),
      );
}
