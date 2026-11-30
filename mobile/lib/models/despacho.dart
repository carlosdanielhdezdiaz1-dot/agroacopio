import 'model_utils.dart';

class Despacho {
  const Despacho({
    required this.id,
    required this.loteId,
    required this.cantidad,
    required this.fecha,
  });

  final String id;
  final String loteId;
  final double cantidad;
  final DateTime? fecha;

  factory Despacho.fromMap(Map<String, dynamic> map) => Despacho(
        id: asString(map['id']),
        loteId: relationId(map['lote']),
        cantidad: asDouble(map['cantidad']),
        fecha: asDate(map['fecha'] ?? map['created']),
      );

  Map<String, dynamic> toMap() => {
        'id': id,
        'lote': loteId,
        'cantidad': cantidad,
        'fecha': fecha?.toIso8601String(),
      };
}
