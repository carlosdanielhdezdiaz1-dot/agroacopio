import 'package:http/http.dart' as http;
import 'package:pocketbase/pocketbase.dart';

import '../config.dart';
import '../models/despacho.dart';
import '../models/evento.dart';
import '../models/lote.dart';
import '../models/pago.dart';
import '../models/producto.dart';
import '../models/productor.dart';

final PocketBase pb = PocketBase(pbUrl);

String handleError(Object error) {
  if (error is ClientException) {
    final message = error.response['message'];
    if (message is String && message.trim().isNotEmpty) return message;
    if (error.statusCode == 0) {
      return 'No se pudo conectar con el servidor. Comprueba tu conexión.';
    }
    return 'No se pudo completar la operación. (${error.statusCode})';
  }

  final text = error.toString();
  if (text.contains('SocketException') || text.contains('Failed host lookup')) {
    return 'No se pudo conectar con el servidor. Comprueba tu conexión.';
  }
  return text.replaceFirst('Exception: ', '');
}

class PbService {
  const PbService._();

  static final PbService instance = PbService._();

  Future<Productor> productorPorCodigo(String codigo) async {
    try {
      final record = await pb.collection('productores').getFirstListItem(
            'codigo = "${_escapeFilter(codigo)}"',
          );
      return Productor.fromMap(record.toJson());
    } on ClientException catch (exception) {
      if (exception.statusCode == 404) throw StateError('Código no encontrado.');
      rethrow;
    }
  }

  Future<List<Lote>> lotesProductor(String productorId) async {
    final records = await pb.collection('lotes').getFullList(
          filter: 'productor = "${_escapeFilter(productorId)}"',
          sort: '-created',
          expand: 'producto',
        );
    return records.map((record) => Lote.fromMap(record.toJson())).toList();
  }

  Future<Lote> anunciarLote({
    required String productorId,
    required String productoId,
    required double cantidad,
    required DateTime fechaPrevista,
    List<String> fotos = const [],
  }) async {
    final files = <http.MultipartFile>[];
    for (final path in fotos.take(3)) {
      files.add(await http.MultipartFile.fromPath('fotos', path));
    }

    final record = await pb.collection('lotes').create(
      body: {
        'productor': productorId,
        'producto': productoId,
        'cantidad_estimada': cantidad,
        'fecha_prevista': _pocketBaseDate(fechaPrevista),
      },
      files: files,
      expand: 'producto',
    );
    return Lote.fromMap(record.toJson());
  }

  Future<Lote> cancelarLote(String loteId) async {
    final record = await pb.collection('lotes').update(
          loteId,
          body: {'estado': 'cancelado'},
          expand: 'producto',
        );
    return Lote.fromMap(record.toJson());
  }

  Future<List<Evento>> eventosLote(String loteId) async {
    final records = await pb.collection('eventos').getFullList(
          filter: 'lote = "${_escapeFilter(loteId)}"',
          sort: 'fecha,created',
        );
    return records.map((record) => Evento.fromMap(record.toJson())).toList();
  }

  Future<List<Pago>> pagosProductor(String productorId) async {
    final records = await pb.collection('pagos').getFullList(
          filter: 'productor = "${_escapeFilter(productorId)}"',
          sort: '-fecha,-created',
        );
    return records.map((record) => Pago.fromMap(record.toJson())).toList();
  }

  Future<List<Producto>> productos() async {
    final records = await pb.collection('productos').getFullList(sort: 'nombre');
    return records.map((record) => Producto.fromMap(record.toJson())).toList();
  }

  Future<List<Despacho>> despachosLote(String loteId) async {
    final records = await pb.collection('despachos').getFullList(
          filter: 'lote = "${_escapeFilter(loteId)}"',
        );
    return records.map((record) => Despacho.fromMap(record.toJson())).toList();
  }

  static String _escapeFilter(String value) =>
      value.replaceAll(r'\', r'\\').replaceAll('"', r'\"');

  static String _pocketBaseDate(DateTime date) => date.toUtc().toIso8601String();
}
