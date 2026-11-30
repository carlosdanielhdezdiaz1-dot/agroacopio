import 'model_utils.dart';

class Producto {
  const Producto({
    required this.id,
    required this.nombre,
    required this.precioKilo,
    required this.vidaUtilDias,
  });

  final String id;
  final String nombre;
  final double precioKilo;
  final int vidaUtilDias;

  factory Producto.fromMap(Map<String, dynamic> map) => Producto(
        id: asString(map['id']),
        nombre: asString(map['nombre']),
        precioKilo: asDouble(map['precio_kilo']),
        vidaUtilDias: asDouble(map['vida_util_dias']).round(),
      );

  Map<String, dynamic> toMap() => {
        'id': id,
        'nombre': nombre,
        'precio_kilo': precioKilo,
        'vida_util_dias': vidaUtilDias,
      };
}
