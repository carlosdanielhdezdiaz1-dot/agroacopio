import 'model_utils.dart';

class Pago {
  const Pago({
    required this.id,
    required this.productorId,
    required this.monto,
    required this.fecha,
    required this.nota,
  });

  final String id;
  final String productorId;
  final double monto;
  final DateTime? fecha;
  final String nota;

  factory Pago.fromMap(Map<String, dynamic> map) => Pago(
        id: asString(map['id']),
        productorId: relationId(map['productor']),
        monto: asDouble(map['monto']),
        fecha: asDate(map['fecha'] ?? map['created']),
        nota: asString(map['nota']),
      );

  Map<String, dynamic> toMap() => {
        'id': id,
        'productor': productorId,
        'monto': monto,
        'fecha': fecha?.toIso8601String(),
        'nota': nota,
      };
}
