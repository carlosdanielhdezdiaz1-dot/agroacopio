import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/lote.dart';
import '../providers/lotes_provider.dart';
import '../utils/formatters.dart';
import '../widgets/empty_state.dart';
import '../widgets/estado_chip.dart';
import 'lote_detalle_screen.dart';

const _filters = <(String, String)>[
  ('todos', 'Todos'),
  ('anunciado', 'Anunciado'),
  ('recibido', 'Recibido'),
  ('en_control', 'En control'),
  ('aceptado', 'Aceptado'),
  ('rechazado', 'Rechazado'),
  ('cancelado', 'Cancelado'),
];

class LotesScreen extends StatelessWidget {
  const LotesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Consumer<LotesProvider>(
      builder: (context, provider, _) => RefreshIndicator(
        onRefresh: () => provider.load(),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          children: [
            Text('Mis entregas', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text('Consulta el avance de cada lote que has anunciado.', style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            const SizedBox(height: 16),
            SizedBox(
              height: 42,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _filters.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (context, index) {
                  final (value, label) = _filters[index];
                  return ChoiceChip(
                    label: Text(label),
                    selected: provider.filtroEstado == value,
                    onSelected: (_) => provider.setFiltroEstado(value),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),
            if (provider.loading && provider.lotes.isEmpty)
              const Padding(
                padding: EdgeInsets.only(top: 60),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (provider.error != null && provider.lotes.isEmpty)
              _LoadError(message: provider.error!, onRetry: () => provider.load())
            else if (provider.lotesFiltrados.isEmpty)
              EmptyState(
                icon: Icons.inventory_2_outlined,
                title: provider.filtroEstado == 'todos' ? 'Aún no tienes lotes' : 'No hay lotes en esta etapa',
                message: provider.filtroEstado == 'todos'
                    ? 'Anuncia tu primera entrega para empezar a seguirla desde aquí.'
                    : 'Prueba con otro filtro o anuncia una nueva entrega.',
              )
            else ...[
              if (provider.isStale)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Text('Mostrando los últimos datos guardados.', style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Colors.blueGrey)),
                ),
              for (final lote in provider.lotesFiltrados)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _LoteCard(lote: lote),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

class _LoteCard extends StatelessWidget {
  const _LoteCard({required this.lote});

  final Lote lote;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(builder: (_) => LoteDetalleScreen(lote: lote)),
        ),
        child: Padding(
          padding: const EdgeInsets.all(15),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      lote.codigo,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800),
                    ),
                  ),
                  EstadoChip(estado: lote.estado, compact: true),
                ],
              ),
              const SizedBox(height: 5),
              Text(lote.producto?.nombre ?? 'Producto', style: Theme.of(context).textTheme.bodyLarge?.copyWith(color: colors.primary, fontWeight: FontWeight.w600)),
              const Divider(height: 22),
              Row(
                children: [
                  Expanded(child: _LoteInfo(icon: Icons.scale_outlined, label: 'Estimado', value: formatKg(lote.cantidadEstimada))),
                  Expanded(child: _LoteInfo(icon: Icons.calendar_today_outlined, label: 'Fecha prevista', value: formatDate(lote.fechaPrevista))),
                  const Icon(Icons.chevron_right_rounded, color: Colors.blueGrey),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LoteInfo extends StatelessWidget {
  const _LoteInfo({required this.icon, required this.label, required this.value});

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(children: [Icon(icon, size: 14, color: Colors.blueGrey), const SizedBox(width: 5), Text(label, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Colors.blueGrey))]),
        const SizedBox(height: 4),
        Text(value, style: Theme.of(context).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w700)),
      ],
    );
  }
}

class _LoadError extends StatelessWidget {
  const _LoadError({required this.message, required this.onRetry});

  final String message;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) => EmptyState(
        icon: Icons.cloud_off_outlined,
        title: 'No se pudieron cargar los lotes',
        message: message,
        action: OutlinedButton.icon(
          onPressed: onRetry,
          icon: const Icon(Icons.refresh_rounded),
          label: const Text('Reintentar'),
        ),
      );
}
