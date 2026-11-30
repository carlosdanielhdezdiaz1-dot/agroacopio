import 'package:hive_flutter/hive_flutter.dart';

import '../models/lote.dart';
import '../models/pago.dart';
import '../models/producto.dart';
import '../models/productor.dart';

class CacheService {
  static const lotesBoxName = 'lotes_box';
  static const cuentaBoxName = 'cuenta_box';
  static const preciosBoxName = 'precios_box';
  static const sessionBoxName = 'session_box';

  static Future<void> init() async {
    await Hive.initFlutter();
    await Future.wait([
      Hive.openBox<dynamic>(lotesBoxName),
      Hive.openBox<dynamic>(cuentaBoxName),
      Hive.openBox<dynamic>(preciosBoxName),
      Hive.openBox<dynamic>(sessionBoxName),
    ]);
  }

  Future<void> saveLotes(String productorId, List<Lote> lotes) async {
    await Hive.box<dynamic>(lotesBoxName).put(
      productorId,
      lotes.map((lote) => lote.toMap()).toList(),
    );
  }

  List<Lote> getLotes(String productorId) {
    final value = Hive.box<dynamic>(lotesBoxName).get(productorId);
    if (value is! List) return const [];
    return value
        .whereType<Map>()
        .map((item) => Lote.fromMap(Map<String, dynamic>.from(item)))
        .toList();
  }

  Future<void> saveCuenta(String productorId, Map<String, dynamic> data) async {
    await Hive.box<dynamic>(cuentaBoxName).put(productorId, data);
  }

  Map<String, dynamic>? getCuenta(String productorId) {
    final value = Hive.box<dynamic>(cuentaBoxName).get(productorId);
    return value is Map ? Map<String, dynamic>.from(value) : null;
  }

  Future<void> savePrecios(List<Producto> productos) async {
    await Hive.box<dynamic>(preciosBoxName).put(
      'productos',
      productos.map((producto) => producto.toMap()).toList(),
    );
  }

  List<Producto> getPrecios() {
    final value = Hive.box<dynamic>(preciosBoxName).get('productos');
    if (value is! List) return const [];
    return value
        .whereType<Map>()
        .map((item) => Producto.fromMap(Map<String, dynamic>.from(item)))
        .toList();
  }

  Future<void> saveProductor(Productor productor) async {
    await Hive.box<dynamic>(sessionBoxName).put(productor.codigo, productor.toMap());
  }

  Productor? getProductor(String codigo) {
    final value = Hive.box<dynamic>(sessionBoxName).get(codigo);
    return value is Map ? Productor.fromMap(Map<String, dynamic>.from(value)) : null;
  }

  Map<String, dynamic> cuentaToMap({
    required double acreditado,
    required double pagado,
    required double saldo,
    required List<Pago> pagos,
  }) => {
        'acreditado': acreditado,
        'pagado': pagado,
        'saldo': saldo,
        'pagos': pagos.map((pago) => pago.toMap()).toList(),
      };
}
