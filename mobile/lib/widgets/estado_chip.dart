import 'package:flutter/material.dart';

class EstadoChip extends StatelessWidget {
  const EstadoChip({super.key, required this.estado, this.compact = false});

  final String estado;
  final bool compact;

  static const _labels = {
    'anunciado': 'Anunciado',
    'recibido': 'Recibido',
    'en_control': 'En control',
    'aceptado': 'Aceptado',
    'rechazado': 'Rechazado',
    'cancelado': 'Cancelado',
  };

  static const _colors = {
    'anunciado': Color(0xFF64748B),
    'recibido': Color(0xFF2563EB),
    'en_control': Color(0xFFEA580C),
    'aceptado': Color(0xFF15803D),
    'rechazado': Color(0xFFDC2626),
    'cancelado': Color(0xFF475569),
  };

  static const _icons = {
    'anunciado': Icons.campaign_outlined,
    'recibido': Icons.inventory_2_outlined,
    'en_control': Icons.fact_check_outlined,
    'aceptado': Icons.check_circle_outline,
    'rechazado': Icons.highlight_off_outlined,
    'cancelado': Icons.do_not_disturb_on_outlined,
  };

  @override
  Widget build(BuildContext context) {
    final color = _colors[estado] ?? Colors.blueGrey;
    return Chip(
      avatar: Icon(_icons[estado] ?? Icons.circle_outlined, size: compact ? 15 : 17, color: color),
      label: Text(_labels[estado] ?? estado),
      labelStyle: TextStyle(
        color: color,
        fontSize: compact ? 11 : 12,
        fontWeight: FontWeight.w600,
      ),
      backgroundColor: color.withValues(alpha: 0.09),
      side: BorderSide(color: color.withValues(alpha: 0.18)),
      visualDensity: VisualDensity.compact,
      padding: EdgeInsets.symmetric(horizontal: compact ? 5 : 8),
    );
  }
}
