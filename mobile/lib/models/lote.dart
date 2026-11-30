import 'model_utils.dart';
import 'producto.dart';

class Lote {
  const Lote({
    required this.id,
    required this.codigo,
    required this.productorId,
    required this.productoId,
    required this.estado,
    required this.cantidadEstimada,
    required this.fechaPrevista,
    required this.pesoBruto,
    required this.pesoRecipiente,
    required this.fechaRecepcion,
    required this.calidad,
    required this.precioKilo,
    required this.motivoRechazo,
    required this.fotos,
    required this.created,
    required this.producto,
    required this.raw,
  });

  final String id;
  final String codigo;
  final String productorId;
  final String productoId;
  final String estado;
  final double cantidadEstimada;
  final DateTime? fechaPrevista;
  final double pesoBruto;
  final double pesoRecipiente;
  final DateTime? fechaRecepcion;
  final String calidad;
  final double precioKilo;
  final String motivoRechazo;
  final List<String> fotos;
  final DateTime? created;
  final Producto? producto;
  final Map<String, dynamic> raw;

  double get pesoNeto => (pesoBruto - pesoRecipiente).clamp(0, double.infinity);

  double get factorCalidad => switch (calidad) {
        'A' => 1,
        'B' => 0.7,
        'C' => 0.4,
        _ => 0,
      };

  double get valor => pesoNeto * precioKilo * factorCalidad;

  DateTime? get vencimiento {
    final base = fechaRecepcion ?? created;
    final dias = producto?.vidaUtilDias;
    if (base == null || dias == null) return null;
    return base.add(Duration(days: dias));
  }

  factory Lote.fromMap(Map<String, dynamic> map) {
    final expanded = asMap(map['expand']);
    final expandedProduct = asMap(expanded['producto']);
    return Lote(
      id: asString(map['id']),
      codigo: asString(map['codigo']),
      productorId: relationId(map['productor']),
      productoId: relationId(map['producto']),
      estado: asString(map['estado'], 'anunciado'),
      cantidadEstimada: asDouble(map['cantidad_estimada']),
      fechaPrevista: asDate(map['fecha_prevista']),
      pesoBruto: asDouble(map['peso_bruto']),
      pesoRecipiente: asDouble(map['peso_recipiente']),
      fechaRecepcion: asDate(map['fecha_recepcion']),
      calidad: asString(map['calidad']),
      precioKilo: asDouble(map['precio_kilo']),
      motivoRechazo: asString(map['motivo_rechazo']),
      fotos: asStringList(map['fotos']),
      created: asDate(map['created']),
      producto: expandedProduct.isEmpty ? null : Producto.fromMap(expandedProduct),
      raw: Map<String, dynamic>.from(map),
    );
  }

  Map<String, dynamic> toMap() => {
        ...raw,
        'id': id,
        'codigo': codigo,
        'productor': productorId,
        'producto': productoId,
        'estado': estado,
        'cantidad_estimada': cantidadEstimada,
        'fecha_prevista': fechaPrevista?.toIso8601String(),
        'peso_bruto': pesoBruto,
        'peso_recipiente': pesoRecipiente,
        'fecha_recepcion': fechaRecepcion?.toIso8601String(),
        'calidad': calidad,
        'precio_kilo': precioKilo,
        'motivo_rechazo': motivoRechazo,
        'fotos': fotos,
        'created': created?.toIso8601String(),
        'expand': producto == null ? null : {'producto': producto!.toMap()},
      };
}
