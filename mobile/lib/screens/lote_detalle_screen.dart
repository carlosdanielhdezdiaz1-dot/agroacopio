import 'dart:async';

import 'package:flutter/material.dart';
import 'package:pocketbase/pocketbase.dart';
import 'package:provider/provider.dart';

import '../models/despacho.dart';
import '../models/evento.dart';
import '../models/lote.dart';
import '../providers/lotes_provider.dart';
import '../providers/session_provider.dart';
import '../services/pb_service.dart';
import '../utils/formatters.dart';
import '../widgets/estado_chip.dart';
import '../widgets/timeline_eventos.dart';

class LoteDetalleScreen extends StatefulWidget {
  const LoteDetalleScreen({super.key, required this.lote});

  final Lote lote;

  @override
  State<LoteDetalleScreen> createState() => _LoteDetalleScreenState();
}

class _LoteDetalleScreenState extends State<LoteDetalleScreen> {
  late Future<List<Evento>> _eventosFuture;
  late Future<List<Despacho>> _despachosFuture;
  Future<void> Function()? _unsubscribeEventos;
  Future<void> Function()? _unsubscribeDespachos;
  bool _cancelando = false;

  @override
  void initState() {
    super.initState();
    _loadExtras();
    WidgetsBinding.instance.addPostFrameCallback((_) => _subscribeExtras());
  }

  void _loadExtras() {
    _eventosFuture = PbService.instance.eventosLote(widget.lote.id);
    _despachosFuture = PbService.instance.despachosLote(widget.lote.id);
  }

  Future<void> _refreshExtras() async {
    if (!mounted) return;
    setState(_loadExtras);
    try {
      await _eventosFuture;
    } catch (_) {}
    try {
      await _despachosFuture;
    } catch (_) {}
  }

  Future<void> _subscribeExtras() async {
    if (!mounted || !context.read<SessionProvider>().isOnline) return;
    try {
      _unsubscribeEventos = await pb.collection('eventos').subscribe(
        '*',
        (event) {
          if (_relationId(event.record?.get<dynamic>('lote')) == widget.lote.id) {
            unawaited(_refreshExtras());
          }
        },
        filter: 'lote = "${widget.lote.id}"',
      );
      _unsubscribeDespachos = await pb.collection('despachos').subscribe(
        '*',
        (event) {
          if (_relationId(event.record?.get<dynamic>('lote')) == widget.lote.id) {
            unawaited(_refreshExtras());
          }
        },
        filter: 'lote = "${widget.lote.id}"',
      );
    } catch (_) {
      // El detalle sigue disponible con los datos cargados y cacheados.
    }
  }

  @override
  void dispose() {
    unawaited(_unsubscribeEventos?.call() ?? Future<void>.value());
    unawaited(_unsubscribeDespachos?.call() ?? Future<void>.value());
    super.dispose();
  }

  Future<void> _cancelar(Lote lote) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        icon: const Icon(Icons.warning_amber_rounded),
        title: const Text('Cancelar anuncio'),
        content: Text('¿Deseas cancelar el anuncio ${lote.codigo}? Esta acción no se puede deshacer.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Volver')),
          FilledButton.tonal(
            style: FilledButton.styleFrom(foregroundColor: Theme.of(context).colorScheme.error),
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Cancelar anuncio'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    setState(() => _cancelando = true);
    try {
      await context.read<LotesProvider>().cancelar(lote.id);
      await _refreshExtras();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Anuncio cancelado.')));
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(handleError(error))));
    } finally {
      if (mounted) setState(() => _cancelando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<LotesProvider>(
      builder: (context, provider, _) {
        final lote = provider.lotes.where((item) => item.id == widget.lote.id).firstOrNull ?? widget.lote;
        final isOnline = context.watch<SessionProvider>().isOnline;
        return Scaffold(
          appBar: AppBar(title: Text(lote.codigo)),
          body: RefreshIndicator(
            onRefresh: () async {
              await provider.load();
              await _refreshExtras();
            },
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
              children: [
                _HeaderCard(lote: lote),
                const SizedBox(height: 12),
                _DatosCard(lote: lote),
                if (lote.estado == 'aceptado') ...[
                  const SizedBox(height: 12),
                  _ValoracionCard(lote: lote, despachosFuture: _despachosFuture),
                ],
                if (lote.estado == 'rechazado') ...[
                  const SizedBox(height: 12),
                  Card(
                    color: Theme.of(context).colorScheme.errorContainer.withValues(alpha: 0.5),
                    child: ListTile(
                      leading: Icon(Icons.info_outline, color: Theme.of(context).colorScheme.error),
                      title: const Text('Motivo del rechazo'),
                      subtitle: Text(lote.motivoRechazo.isEmpty ? 'No se indicó un motivo.' : lote.motivoRechazo),
                    ),
                  ),
                ],
                if (lote.estado == 'recibido' || lote.estado == 'en_control') ...[
                  const SizedBox(height: 12),
                  const Card(
                    child: ListTile(
                      leading: Icon(Icons.hourglass_top_rounded),
                      title: Text('El centro está procesando tu lote'),
                      subtitle: Text('El estado y los datos se actualizarán cuando avance el control.'),
                    ),
                  ),
                ],
                if (lote.fotos.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  _FotosCard(lote: lote),
                ],
                const SizedBox(height: 12),
                _TimelineCard(eventosFuture: _eventosFuture),
                if (lote.estado == 'anunciado') ...[
                  const SizedBox(height: 14),
                  FilledButton.icon(
                    onPressed: isOnline && !_cancelando ? () => _cancelar(lote) : null,
                    icon: _cancelando
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Icon(Icons.cancel_outlined),
                    label: Text(_cancelando ? 'Cancelando…' : 'Cancelar anuncio'),
                    style: FilledButton.styleFrom(
                      backgroundColor: Theme.of(context).colorScheme.error,
                      foregroundColor: Theme.of(context).colorScheme.onError,
                    ),
                  ),
                  if (!isOnline)
                    const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: Text('Conéctate para cancelar el anuncio.', textAlign: TextAlign.center),
                    ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}

class _HeaderCard extends StatelessWidget {
  const _HeaderCard({required this.lote});

  final Lote lote;

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              EstadoChip(estado: lote.estado),
              const SizedBox(height: 12),
              Text(lote.producto?.nombre ?? 'Producto', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text('Código ${lote.codigo}', style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Colors.blueGrey)),
            ],
          ),
        ),
      );
}

class _DatosCard extends StatelessWidget {
  const _DatosCard({required this.lote});

  final Lote lote;

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Datos de la entrega', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              const SizedBox(height: 12),
              _InfoRow(label: 'Cantidad estimada', value: formatKg(lote.cantidadEstimada)),
              _InfoRow(label: 'Fecha prevista', value: formatDate(lote.fechaPrevista)),
              if (lote.fechaRecepcion != null) _InfoRow(label: 'Fecha de recepción', value: formatDate(lote.fechaRecepcion)),
              if (lote.pesoBruto > 0) _InfoRow(label: 'Peso neto', value: formatKg(lote.pesoNeto)),
            ],
          ),
        ),
      );
}

class _ValoracionCard extends StatelessWidget {
  const _ValoracionCard({required this.lote, required this.despachosFuture});

  final Lote lote;
  final Future<List<Despacho>> despachosFuture;

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Resultado del control', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              const SizedBox(height: 12),
              _InfoRow(label: 'Peso neto', value: formatKg(lote.pesoNeto)),
              _InfoRow(label: 'Calidad', value: lote.calidad),
              _InfoRow(label: 'Precio por kilo', value: formatMoney(lote.precioKilo)),
              _InfoRow(label: 'Valor del lote', value: formatMoney(lote.valor), emphasized: true),
              _InfoRow(label: 'Vencimiento', value: formatDate(lote.vencimiento)),
              FutureBuilder<List<Despacho>>(
                future: despachosFuture,
                builder: (context, snapshot) {
                  if (!snapshot.hasData) return const _InfoRow(label: 'Existencia restante', value: 'Calculando…');
                  final sent = snapshot.data!.fold<double>(0, (sum, item) => sum + item.cantidad);
                  return _InfoRow(label: 'Existencia restante', value: formatKg((lote.pesoNeto - sent).clamp(0, double.infinity)));
                },
              ),
            ],
          ),
        ),
      );
}

class _TimelineCard extends StatelessWidget {
  const _TimelineCard({required this.eventosFuture});

  final Future<List<Evento>> eventosFuture;

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Historial del lote', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              const SizedBox(height: 14),
              FutureBuilder<List<Evento>>(
                future: eventosFuture,
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const Center(child: Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator(strokeWidth: 2)));
                  }
                  if (snapshot.hasError) return const Text('El historial estará disponible al recuperar la conexión.');
                  return TimelineEventos(eventos: snapshot.data ?? const []);
                },
              ),
            ],
          ),
        ),
      );
}

class _FotosCard extends StatelessWidget {
  const _FotosCard({required this.lote});

  final Lote lote;

  @override
  Widget build(BuildContext context) {
    final record = RecordModel.fromJson(lote.raw);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Fotos de la entrega', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
            const SizedBox(height: 12),
            SizedBox(
              height: 112,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: lote.fotos.length,
                separatorBuilder: (_, _) => const SizedBox(width: 10),
                itemBuilder: (context, index) {
                  final url = pb.files.getURL(record, lote.fotos[index], thumb: '400x300').toString();
                  return ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.network(
                      url,
                      width: 150,
                      fit: BoxFit.cover,
                      errorBuilder: (_, _, _) => Container(
                        width: 150,
                        color: Theme.of(context).colorScheme.surfaceContainerHighest,
                        child: const Icon(Icons.broken_image_outlined),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value, this.emphasized = false});

  final String label;
  final String value;
  final bool emphasized;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(child: Text(label, style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Colors.blueGrey))),
            const SizedBox(width: 12),
            Flexible(
              child: Text(
                value,
                textAlign: TextAlign.end,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontWeight: emphasized ? FontWeight.w800 : FontWeight.w600),
              ),
            ),
          ],
        ),
      );
}

String _relationId(dynamic value) {
  if (value is List && value.isNotEmpty) return value.first.toString();
  if (value is Map) return value['id']?.toString() ?? '';
  return value?.toString() ?? '';
}
