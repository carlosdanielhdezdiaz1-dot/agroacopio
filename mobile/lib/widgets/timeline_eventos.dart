import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../models/evento.dart';
import 'estado_chip.dart';

class TimelineEventos extends StatelessWidget {
  const TimelineEventos({super.key, required this.eventos});

  final List<Evento> eventos;

  @override
  Widget build(BuildContext context) {
    if (eventos.isEmpty) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 12),
        child: Text('Aún no hay cambios registrados.'),
      );
    }

    final ordered = [...eventos]..sort((a, b) {
        final first = a.fecha ?? DateTime.fromMillisecondsSinceEpoch(0);
        final second = b.fecha ?? DateTime.fromMillisecondsSinceEpoch(0);
        return first.compareTo(second);
      });

    return Column(
      children: [
        for (var index = 0; index < ordered.length; index++)
          _TimelineRow(
            evento: ordered[index],
            isLast: index == ordered.length - 1,
          ),
      ],
    );
  }
}

class _TimelineRow extends StatelessWidget {
  const _TimelineRow({required this.evento, required this.isLast});

  final Evento evento;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    final color = _colorFor(evento.estadoNuevo);
    final date = evento.fecha == null
        ? 'Fecha no disponible'
        : DateFormat('d MMM yyyy · HH:mm', 'es').format(evento.fecha!.toLocal());
    final previous = evento.estadoAnterior.isEmpty ? 'Inicio' : _labelFor(evento.estadoAnterior);

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 34,
            child: Column(
              children: [
                Container(
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(color: color.withValues(alpha: 0.12), shape: BoxShape.circle),
                  child: Icon(_iconFor(evento.estadoNuevo), size: 15, color: color),
                ),
                if (!isLast)
                  Expanded(
                    child: Container(width: 1.5, color: const Color(0xFFE1E7E1)),
                  ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 20, top: 3),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 6,
                    children: [
                      Text(previous, style: Theme.of(context).textTheme.bodySmall),
                      const Icon(Icons.arrow_forward_rounded, size: 14),
                      EstadoChip(estado: evento.estadoNuevo, compact: true),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(date, style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Colors.blueGrey)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  static String _labelFor(String state) => switch (state) {
        'anunciado' => 'Anunciado',
        'recibido' => 'Recibido',
        'en_control' => 'En control',
        'aceptado' => 'Aceptado',
        'rechazado' => 'Rechazado',
        'cancelado' => 'Cancelado',
        _ => state,
      };

  static Color _colorFor(String state) => switch (state) {
        'anunciado' => const Color(0xFF64748B),
        'recibido' => const Color(0xFF2563EB),
        'en_control' => const Color(0xFFEA580C),
        'aceptado' => const Color(0xFF15803D),
        'rechazado' => const Color(0xFFDC2626),
        'cancelado' => const Color(0xFF475569),
        _ => Colors.blueGrey,
      };

  static IconData _iconFor(String state) => switch (state) {
        'anunciado' => Icons.campaign_outlined,
        'recibido' => Icons.inventory_2_outlined,
        'en_control' => Icons.fact_check_outlined,
        'aceptado' => Icons.check_circle_outline,
        'rechazado' => Icons.highlight_off_outlined,
        'cancelado' => Icons.do_not_disturb_on_outlined,
        _ => Icons.circle_outlined,
      };
}
