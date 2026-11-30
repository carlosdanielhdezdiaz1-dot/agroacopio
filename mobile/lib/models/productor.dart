import 'model_utils.dart';

class Productor {
  const Productor({
    required this.id,
    required this.codigo,
    required this.nombre,
    required this.telefono,
  });

  final String id;
  final String codigo;
  final String nombre;
  final String telefono;

  factory Productor.fromMap(Map<String, dynamic> map) => Productor(
        id: asString(map['id']),
        codigo: asString(map['codigo']),
        nombre: asString(map['nombre']),
        telefono: asString(map['telefono']),
      );

  Map<String, dynamic> toMap() => {
        'id': id,
        'codigo': codigo,
        'nombre': nombre,
        'telefono': telefono,
      };
}
