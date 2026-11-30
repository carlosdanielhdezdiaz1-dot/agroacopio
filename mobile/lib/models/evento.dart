import 'model_utils.dart';

class Evento {
  const Evento({
    required this.id,
    required this.loteId,
    required this.estadoAnterior,
    required this.estadoNuevo,
    required this.fecha,
  });

  final String id;
  final String loteId;
  final String estadoAnterior;
  final String estadoNuevo;
  final DateTime? fecha;

  factory Evento.fromMap(Map<String, dynamic> map) => Evento(
        id: asString(map['id']),
        loteId: relationId(map['lote']),
        estadoAnterior: asString(map['estado_anterior']),
        estadoNuevo: asString(map['estado_nuevo']),
        fecha: asDate(map['fecha']),
      );

  Map<String, dynamic> toMap() => {
        'id': id,
        'lote': loteId,
        'estado_anterior': estadoAnterior,
        'estado_nuevo': estadoNuevo,
        'fecha': fecha?.toIso8601String(),
      };
}
